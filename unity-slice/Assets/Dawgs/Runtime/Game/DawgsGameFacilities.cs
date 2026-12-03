// Dawgs Uprising -> Unity: base building (27.29), the web game's facilities (sim.js: FACILITIES, plots, buyFac, place,
// updateFacilities, canRecruit, zoneYield, captureZone, aiThink's construction). Data: game_data "build" (probe_build.js).
//
//   buildings    every base (not a ring farm) has Military, Economic and Fortification slots. Military and Economic buildings
//                are bought from the base's Build tab (1 of each Military, 2 of each Economic) and put themselves up, at the
//                walled base's fixed inner slots or the pads laid out round it. Fortifications (Pillbox, Watchtower, Radar
//                Station, Flamethrower and AA Emplacements) are placed by Construction Rovers outside the base, inside its
//                build ring, up to the base's budget; the rovers have to stand at the site to build (more rovers, faster:
//                n^0.6). Nothing is built while the base is contested or was attacked in the last 6 s.
//   production   a finished Military building turns out its units in turn by itself (free, slowly: each unit's build time,
//                35% faster upgraded), up to the base's field cap (its type's cap + 2 + level per production building);
//                you can also train any of its units at once for their price (the training queue: one lane per building).
//                A unit needs one of the buildings that train it at the base (riflemen, machine gunners and rovers don't).
//   economy      Supply Depots, Markets, Factories and Housing add income and manpower (x level x the base's ecoMult);
//                a Port's trade (and its Markets) pays more.
//   damage       a building has hit points (260 + 2.2 x its cost, x1.4 upgraded): destroyed, it falls and its pad is free
//                again. Defences are units (pillbox, aagun, flamer) and go with their emplacement.
//   capture      the new holder gets the finished Military and Economic buildings; sites, upgrades and defences are lost.
//   upgrades     buildings go to level II (AA Emplacements to III) for 80% of their price; the base's own upgrades are
//                Garrison Drill (II, III) and the hospital (Field Hospital, Medical Center, a Town's Hospital Tower).
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using Random = UnityEngine.Random;

public partial class DawgsGame
{
    public class Fac
    {
        public string type, state = "building", next, pstate = "idle", mode = "cycle";
        public int level = 1, prodI, crew; public float t, T, prodT; public bool selfBuild; public DawgsUnit unit;
    }
    public class Spot { public Vector3 pos; public float ang; public string kind; public bool portSy, used, hasWater; public Vector3 water; }
    public class Plot
    {
        public int i; public Zone z; public Vector3 pos; public float ang; public string kind; public Fac fac;
        public bool staticHangar, inBase, portSy, compact, hasWater, prep, gone; public Vector3 water; public float hangarB;
        public DawgsUnit body; public DawgsFacilityVis vis; public Spot spot; public readonly List<int> blocked = new List<int>();
        public bool seenP;   // (27.29) you have seen it (fog of war: it stays drawn as last seen)
        public DGFac D => fac != null ? Game.FacDef(fac.type) : null;
        internal DawgsGame Game;
    }
    public class BaseUp { public float t, T; public int lvl; }

    // ---------------------------------------------------------------- rules
    public bool Building => R.D.build != null && R.D.build.rules != null && R.D.build.rules.facs != null && R.D.build.rules.facs.Length > 0;
    public DGBuildRules BR => R.D.build.rules;
    Dictionary<string, DGFac> facDefs; Dictionary<string, DGBZType> bzTypes; Dictionary<string, Vector2> footOf;
    byte[] fortMask, prepMask; int plotSeq = 1; float facT;
    public static readonly string[] FacOrder = { "barracks", "motorpool", "foundry", "helipad", "hangar", "dockyard", "depot", "market", "plant", "housing", "pillbox", "watchtower", "radar", "flamer", "aa" };
    public DGFac FacDef(string type) => type != null && facDefs != null && facDefs.TryGetValue(type, out var f) ? f : null;
    public DGBZType BZT(Zone z) => z != null && bzTypes != null && bzTypes.TryGetValue(z.d.type, out var t) ? t : null;
    public static bool IsDefence(string t) => t == "pillbox" || t == "aa" || t == "flamer";
    public static string DefenceUnit(string t) => t == "aa" ? "aagun" : t == "flamer" ? "flamer" : "pillbox";
    public static int MaxLevel(string t) => t == "aa" ? 3 : 2;
    static readonly Dictionary<string, string> Short = new Dictionary<string, string>
    { { "foundry", "Foundry" }, { "dockyard", "Shipyard" }, { "watchtower", "Watchtower" }, { "radar", "Radar" }, { "flamer", "Flamethrower" }, { "aa", "AA Emplacement" }, { "plant", "Factory" }, { "depot", "Supply Depot" } };
    public string FacName(string t, bool shortName = false) => shortName && Short.TryGetValue(t, out var s) ? s : FacDef(t)?.name ?? t;
    /// the web game's angle (atan2 of z over x, game axes) as a direction in Unity, and back
    public static Vector3 WDir(float a) => new Vector3(Mathf.Cos(a), 0f, -Mathf.Sin(a));
    public static float WAng(Vector3 d) => Mathf.Atan2(-d.z, d.x);
    static Vector3 WPos(float x, float z) => new Vector3(x, 0f, -z);

    // ---------------------------------------------------------------- setup
    void SetupFacilities()
    {
        if (!Building) return;
        facDefs = BR.facs.ToDictionary(f => f.key);
        bzTypes = BR.ztypes.ToDictionary(t => t.key);
        footOf = (BR.plotFoot ?? new DGFoot[0]).ToDictionary(f => f.key, f => new Vector2(f.d, f.w));
        fortMask = string.IsNullOrEmpty(R.D.build.mask?.fort) ? null : Convert.FromBase64String(R.D.build.mask.fort);
        prepMask = string.IsNullOrEmpty(R.D.build.mask?.prep) ? null : Convert.FromBase64String(R.D.build.mask.prep);
        plotSeq = 1;
        foreach (var zb in R.D.build.zones)
        {
            if (zb.id < 0 || zb.id >= zones.Count) continue;
            var z = zones[zb.id]; if (z.name != zb.name) z = zones.FirstOrDefault(q => q.name == zb.name); if (z == null) continue;
            z.budget = zb.budget; z.slots = zb.slots; z.inner = zb.inner ?? new DGInner[0]; z.hangarSpot = zb.hangar != null && zb.hangar.b > 0f ? zb.hangar : null;
            z.plots.Clear(); z.spots.Clear();
            foreach (var s in zb.spots ?? new DGSpot[0])
            {
                var sp = new Spot { pos = Ground(WPos(s.x, s.z)), ang = s.ang, kind = s.kind, portSy = s.portSy };
                if (s.water != null && s.water.Length >= 2) { sp.hasWater = true; sp.water = WPos(s.water[0], s.water[1]); }
                z.spots.Add(sp);
            }
            foreach (var p0 in zb.plots ?? new DGPlot0[0])
            {
                var D = FacDef(p0.type); if (D == null) continue;
                var p = NewPlot(z, WPos(p0.x, p0.z), p0.ang, p0.type);
                p.staticHangar = p0.staticHangar; p.inBase = p0.inBase; p.portSy = p0.portSy; p.compact = p0.compact; p.hangarB = p0.hangarB;
                if (p0.water != null && p0.water.Length >= 2) { p.hasWater = true; p.water = WPos(p0.water[0], p0.water[1]); }
                foreach (var s in z.spots) if (Flat(s.pos, p.pos) < 2f) s.used = true;
                p.fac = new Fac { type = p0.type, level = Mathf.Max(1, p0.level), state = "ready", selfBuild = true };
                p.fac.prodT = FirstProdT(p.fac, R.D.start.facilityFirst + Random.value * R.D.start.facilityStagger);
                if (!p.staticHangar && p0.type != "dockyard") BlockPlot(p, true, true);
                if (z.owner >= 0) AttachBody(z, p);
                if (IsDefence(p.fac.type) && z.owner >= 0) MakeDefence(z, p);
                MakeVis(p);
            }
        }
    }
    float FirstProdT(Fac f, float t) { var D = FacDef(f.type); return D != null && D.seq != null && D.seq.Length > 0 ? t : 0f; }
    Vector3 Ground(Vector3 p) { p.y = GroundY(p); return p; }

    Plot NewPlot(Zone z, Vector3 pos, float ang, string type)
    {
        var D = FacDef(type);
        var p = new Plot { Game = this, i = plotSeq++, z = z, pos = Ground(pos), ang = ang, kind = D != null ? D.slot : "mil" };
        z.plots.Add(p); return p;
    }

    // ---------------------------------------------------------------- footprints (BALANCE.lots / plotFoot)
    /// the building's body box: half-depth along its facing, half-width across
    public Vector2 FootOf(string type)
    {
        if (type != null && footOf != null && footOf.TryGetValue(type, out var f)) return f;
        var L = BR.lots; bool small = L.smallT != null && L.smallT.Contains(type);
        var a = small ? L.small : L.def; return new Vector2(a[0], a[1]);
    }
    /// is point q inside this plot's footprint (pad metres more all round)?
    public bool InFoot(Plot p, Vector3 q, float pad)
    {
        var f = FootOf(p.fac?.type ?? (p.kind == "fort" ? "pillbox" : "motorpool"));
        if (p.staticHangar) f = new Vector2(9f, 9f);
        var u = WDir(p.ang); var v = new Vector3(-u.z, 0f, u.x); var d = q - p.pos; d.y = 0f;
        float k = p.compact ? .78f : 1f;
        return Mathf.Abs(Vector3.Dot(d, u)) < f.x * k + pad && Mathf.Abs(Vector3.Dot(d, v)) < f.y * k + pad;
    }
    /// close (or open again) the grid cells under a building; adopt: a starting building, whose cells the export already closed
    void BlockPlot(Plot p, bool on, bool adopt = false)
    {
        if (!on) { foreach (var c in p.blocked) Grid.SetPass(c, true); p.blocked.Clear(); return; }
        if (p.blocked.Count > 0) return;
        var f = FootOf(p.fac?.type); float r = Mathf.Max(f.x, f.y) + 1f;
        int i0 = Grid.CellOf(p.pos + new Vector3(-r, 0f, r)), i1 = Grid.CellOf(p.pos + new Vector3(r, 0f, -r));
        if (i0 < 0 || i1 < 0) return;
        int ci0 = i0 % Grid.GW, cj0 = i0 / Grid.GW, ci1 = i1 % Grid.GW, cj1 = i1 / Grid.GW;
        for (int j = Mathf.Min(cj0, cj1); j <= Mathf.Max(cj0, cj1); j++)
            for (int i = Mathf.Min(ci0, ci1); i <= Mathf.Max(ci0, ci1); i++)
            {
                int c = j * Grid.GW + i; if (!InFoot(p, Grid.Center(c), -0.4f)) continue;
                if (!Grid.Raw(c) && !adopt) continue;   // a wall or cliff: not ours to open again later
                Grid.SetPass(c, false); p.blocked.Add(c);
            }
    }

    // ---------------------------------------------------------------- queries
    public int FacCount(Zone z, string type) => z.plots.Count(p => p.fac != null && p.fac.type == type);
    public int FortCount(Zone z) => z.plots.Count(p => p.fac != null && p.kind == "fort");
    /// the best level of a finished building of this type at the base (0: none)
    public int HasFac(Zone z, string type) { int n = 0; foreach (var p in z.plots) if (p.fac != null && p.fac.type == type && p.fac.state == "ready") n = Mathf.Max(n, p.fac.level); return n; }
    public bool FacAllowed(Zone z, string type)
    {
        var D = FacDef(type); if (z == null || IsFarm(z) || D == null) return false;
        if (D.only != null && D.only.Length > 0 && !D.only.Contains(z.d.type)) return false;
        if (D.not != null && D.not.Contains(z.d.type)) return false;
        if (D.port && z.d.type != "port") return false;
        if (z.d.type == "port" && D.slot == "mil" && type != "barracks" && type != "dockyard") return false;
        return true;
    }
    public int FacCap(Zone z, string type) { if (!FacAllowed(z, type)) return 0; var D = FacDef(type); return D.slot == "mil" ? 1 : D.slot == "eco" ? 2 : z.budget; }
    public bool Busy(Zone z) => z.contested || time - z.threatT < BR.threatPause;
    /// the units this base can field (its type's roster, a Port's naval list too)
    public bool CanField(Zone z, string t)
    {
        var T = BZT(z); if (T == null) return true;
        return (T.roster != null && T.roster.Contains(t)) || (z.d.type == "port" && T.naval != null && T.naval.Contains(t));
    }
    /// the buildings that train a unit (riflemen, machine gunners and rovers need none)
    public List<string> FacsFor(string t)
    {
        var res = new List<string>(); if (!Building) return res;
        if ((BR.drill.militia != null && BR.drill.militia.Contains(t)) || (R.unit.TryGetValue(t, out var d) && d.builder)) return res;
        foreach (var f in BR.facs) if (f.key != "hangar" && f.seq != null && f.seq.Length > 0 && (f.seq.Contains(t) || (f.manual != null && f.manual.Contains(t)))) res.Add(f.key);
        if (t == "intc" || t == "cas" || t == "bomb") res.Add("hangar");
        return res;
    }
    public string[] TrainsOf(Plot p)
    {
        var D = p.D; if (D == null) return new string[0];
        return (D.seq ?? new string[0]).Concat(D.manual ?? new string[0]).Distinct().Where(t => R.unit.ContainsKey(t) && CanField(p.z, t)).ToArray();
    }
    public bool IsProduction(Plot p) => p.D != null && p.D.seq != null && p.D.seq.Length > 0;
    public int FieldCap(Zone z)
    {
        int n = BZT(z)?.prodCap ?? 3;
        foreach (var p in z.plots) if (p.fac != null && p.fac.state == "ready" && IsProduction(p)) n += Mathf.RoundToInt(BR.production.fieldPerFacility) + p.fac.level;
        return n;
    }
    public int FieldCount(Zone z) { int n = 0; foreach (var u in units) if (u.alive && u.home == z && !u.structure) n++; return n; }
    public Plot PlotAt(Vector3 q, float pad = 0.6f)
    {
        foreach (var z in zones)
        {
            if (Flat(z.pos, q) > z.r + (Building ? BR.build.radius : 32f) + 12f) continue;
            foreach (var p in z.plots) if (p.fac != null && !p.gone && Flat(p.pos, q) < 12f && InFoot(p, q, pad)) return p;
        }
        return null;
    }
    public int UpgradeCost(Plot p) => Mathf.RoundToInt(p.D.cost * BR.upgradeCost * (p.fac.level >= 2 ? BR.aaL3.costK : 1f));
    public float BuildRate(Plot p)
    {
        var f = p.fac; if (f == null || f.state == "ready" || p.z.owner < 0 || Busy(p.z)) return 0f;
        if (f.state != "building" || f.selfBuild) return 1f;
        int n = Builders(p); return n > 0 ? Mathf.Pow(n, BR.build.stack) : 0f;
    }
    public int Builders(Plot p) { int n = 0; foreach (var u in units) if (u.alive && u.building && u.job == p) n++; return n; }

    // ---------------------------------------------------------------- buying Military and Economic buildings (the base's Build tab)
    public string CanBuyFac(int army, Zone z, string type)
    {
        var D = FacDef(type);
        if (z == null || z.owner != army || IsFarm(z)) return "Select a base you own.";
        if (D == null) return "Unknown building.";
        if (D.slot != "mil" && D.slot != "eco") return "Use a Construction Rover to place fortifications outside the base.";
        if (!FacAllowed(z, type)) return $"{D.name} cannot be built at this base.";
        if (z.contested) return "Cannot build while the base is under attack.";
        int cap = FacCap(z, type), have = FacCount(z, type);
        if (have >= cap) return $"Limit reached ({have}/{cap} at {z.name}).";
        if (armies[army].money < D.cost) return $"Need ${D.cost:0}.";
        if (FindBaseSpot(z, type) == null) return $"No clear room left around {z.name}.";
        return null;
    }
    class SiteSpot { public Vector3 pos; public float ang; public bool inBase, compact, staticHangar, portSy; public float hangarB; public Spot spot; public bool hasWater; public Vector3 water; }
    SiteSpot FindBaseSpot(Zone z, string type)
    {
        var D = FacDef(type); if (D == null) return null;
        if (type == "hangar" && z.d.type == "airbase" && z.hangarSpot != null)
        {
            var hp = WPos(z.hangarSpot.x, z.hangarSpot.z); if (z.plots.Any(p => p.staticHangar)) return null;
            return new SiteSpot { pos = hp, ang = z.hangarSpot.ang, staticHangar = true, hangarB = z.hangarSpot.b };
        }
        if (D.coastal)
        {
            foreach (var s in z.spots) if (s.hasWater && !s.used && !z.plots.Any(p => Flat(p.pos, s.pos) < 2f))
                    return new SiteSpot { pos = s.pos, ang = WAng(s.water - s.pos), spot = s, portSy = s.portSy, hasWater = true, water = s.water };
            return null;
        }
        if (D.slot == "mil" && z.inner != null && z.inner.Length > 0)
            foreach (var s in z.inner.Where(s => s.type == type).Concat(z.inner.Where(s => s.type != type)))
            {
                var at = WPos(s.x, s.z); if (z.plots.Any(p => !p.staticHangar && Flat(p.pos, at) < 4.5f)) continue;
                return new SiteSpot { pos = at, ang = s.ang, inBase = true, compact = s.compact };
            }
        foreach (bool wantKind in new[] { true, false })
            foreach (var s in z.spots)
            {
                if (s.portSy || s.used || (wantKind && s.kind != D.slot) || (!wantKind && s.kind == "fort" && z.spots.Any(o => o.kind == D.slot && !o.used))) continue;
                if (z.plots.Any(p => !p.staticHangar && Flat(p.pos, s.pos) < BR.build.spacing)) continue;
                return new SiteSpot { pos = s.pos, ang = s.ang, spot = s };
            }
        return null;
    }
    public bool BuyFac(int army, Zone z, string type)
    {
        string err = CanBuyFac(army, z, type);
        if (err != null) { if (army == player) Toast(err, true); return false; }
        var D = FacDef(type); var sp = FindBaseSpot(z, type); if (sp == null) return false;
        armies[army].money -= D.cost;
        if (sp.spot != null) sp.spot.used = true;
        var p = NewPlot(z, sp.pos, sp.ang, type);
        p.inBase = sp.inBase; p.compact = sp.compact; p.staticHangar = sp.staticHangar; p.hangarB = sp.hangarB; p.portSy = sp.portSy; p.spot = sp.spot;
        if (sp.hasWater) { p.hasWater = true; p.water = sp.water; }
        p.fac = new Fac { type = type, level = 1, state = "building", T = D.time, selfBuild = true };
        if (!p.staticHangar) BlockPlot(p, true);
        AttachBody(z, p); MakeVis(p);
        if (army == player) Toast($"{D.name} going up at {z.name} ({D.time:0} s)");
        return true;
    }

    // ---------------------------------------------------------------- fortifications (Construction Rovers)
    bool FortCell(int c) => fortMask != null && c >= 0 && (c >> 3) < fortMask.Length && (fortMask[c >> 3] & (1 << (c & 7))) != 0;
    bool PrepCell(int c) => prepMask != null && c >= 0 && (c >> 3) < prepMask.Length && (prepMask[c >> 3] & (1 << (c & 7))) != 0;
    public string CanPlaceType(int army, Zone z, string type)
    {
        var D = FacDef(type);
        if (z == null || z.owner != army || IsFarm(z)) return "Build near a base you own.";
        if (D == null) return "Unknown building.";
        if (D.slot != "fort") return "Construction Rovers can only build fortifications outside the base.";
        if (!FacAllowed(z, type)) return $"{D.name} cannot be built at {z.d.type}.";
        if (z.contested) return "Cannot build while the base is under attack.";
        if (FortCount(z) >= z.budget) return $"{z.name} fortification limit reached ({z.budget}).";
        if (armies[army].money < D.cost) return $"Need ${D.cost:0}.";
        return null;
    }
    /// can a fortification go here (the web game's canPlace: siteErr's checks, baked into the export's mask, plus the other buildings)
    public string CanPlace(int army, Zone z, string type, Vector3 at, float ang)
    {
        string e = CanPlaceType(army, z, type); if (e != null) return e;
        float d = Flat(at, z.pos);
        if (d > z.r + BR.build.radius) return $"Too far from {z.name}. Build within the dashed ring.";
        if (d < z.r + BR.build.minFromCentre) return "Too close to the base itself.";
        // the export tested the whole site (siteErr) at every cell centre: one bit per cell
        if (!FortCell(Grid.CellOf(at))) return "Needs dry, open ground clear of roads, walls and the airfield.";
        foreach (var o in zones)
            foreach (var p in o.plots)
                if (!p.staticHangar && p.fac != null && Flat(p.pos, at) < BR.build.spacing) return "Too close to another building: leave its yard clear.";
        return null;
    }
    /// the base a rover builds for: the one whose build ring it is in, else the nearest of yours
    public Zone RoverBase(IEnumerable<DawgsUnit> rovers)
    {
        var rs = rovers.Where(r => r && r.alive).ToList(); if (rs.Count == 0) return null;
        Vector3 c = Vector3.zero; foreach (var r in rs) c += r.Pos; c /= rs.Count;
        Zone best = null; float bd = 1e9f;
        foreach (var z in zones) { if (z.owner != rs[0].army || IsFarm(z)) continue; float d = Flat(z.pos, c) - (z.r + BR.build.radius); if (d < bd) { bd = d; best = z; } }
        return best;
    }
    public bool Place(int army, Zone z, string type, Vector3 at, float ang, List<DawgsUnit> rovers)
    {
        string err = CanPlace(army, z, type, at, ang);
        if (err != null) { if (army == player) Toast(err, true); return false; }
        var D = FacDef(type); armies[army].money -= D.cost;
        var p = NewPlot(z, at, ang, type); p.prep = PrepCell(Grid.CellOf(at));
        p.fac = new Fac { type = type, level = 1, state = "building", T = D.time * (p.prep ? 1.3f : 1f) };
        BlockPlot(p, true); AttachBody(z, p); MakeVis(p);
        AssignBuilders(rovers, p);
        if (army == player) Toast($"{D.name} site marked: {(rovers != null && rovers.Count > 0 ? "rovers on their way" : "send a Construction Rover")}");
        return true;
    }
    public int AssignBuilders(List<DawgsUnit> rovers, Plot p)
    {
        if (rovers == null) return 0; int n = 0; var rs = rovers.Where(r => r && r.alive && r.def.builder && r.army == p.z.owner).ToList();
        for (int k = 0; k < rs.Count; k++)
        {
            var u = rs[k]; u.job = p; u.building = false;
            float a = Mathf.Atan2(u.Pos.z - p.pos.z, u.Pos.x - p.pos.x) + (k - (rs.Count - 1) * .5f) * .9f;
            var to = p.pos + new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a)) * (BR.build.reach - 1.5f);
            Grid.asArmy = u.army; to = Grid.Snap(to, 8);
            u.OrderMove(to, false, Grid.FindPath(u.Pos, to)); u.job = p; n++;
        }
        return n;
    }

    /// the building a unit trains at (one training lane each): a ship at the Shipyard, the one asked for, else the first that trains it
    public Plot TrainSrc(Zone z, string type, Plot want)
    {
        if (!Building || z == null) return null;
        bool Ok(Plot p) => p != null && !p.gone && p.fac != null && p.fac.state == "ready" && p.fac.type != "hangar" && p.D.seq != null && (p.D.seq.Contains(type) || (p.D.manual != null && p.D.manual.Contains(type)));
        if (R.unit.TryGetValue(type, out var d) && d.naval) { var dy = z.plots.FirstOrDefault(p => p.fac != null && p.fac.type == "dockyard" && p.fac.state == "ready"); if (dy != null) return dy; }
        if (want != null && Ok(want)) return want;
        return z.plots.FirstOrDefault(Ok);
    }

    // ---------------------------------------------------------------- upgrade, demolish
    public string CanUpgrade(int army, Plot p)
    {
        if (p == null || p.fac == null || p.z.owner != army) return "Nothing to upgrade.";
        if (p.fac.state != "ready") return "Still under construction.";
        if (p.fac.level >= MaxLevel(p.fac.type)) return "Fully upgraded.";
        if (p.z.contested) return "Cannot build while the zone is under attack.";
        if (armies[army].money < UpgradeCost(p)) return $"Need ${UpgradeCost(p)}.";
        return null;
    }
    public bool Upgrade(int army, Plot p)
    {
        string e = CanUpgrade(army, p); if (e != null) { if (army == player) Toast(e, true); return false; }
        armies[army].money -= UpgradeCost(p);
        p.fac.level = Mathf.Min(MaxLevel(p.fac.type), p.fac.level + 1); p.fac.state = "upgrading"; p.fac.t = 0f; p.fac.T = p.D.time * BR.upgradeTime;
        if (p.vis) p.vis.Refresh();
        return true;
    }
    public int Demolish(int army, Plot p)
    {
        if (p == null || p.fac == null || p.z.owner != army) return -1;
        int refund = Mathf.RoundToInt(p.D.cost * (p.fac.state == "building" ? BR.demolishRefund.building : BR.demolishRefund.built));
        armies[army].money += refund; RemovePlot(p, false); return refund;
    }
    void RemovePlot(Plot p, bool destroyed)
    {
        var z = p.z; if (p.gone) return; p.gone = true;
        if (p.body && p.body.alive) { p.body.alive = false; p.body.gone = true; }
        if (p.fac != null && p.fac.unit && p.fac.unit.alive) { p.fac.unit.hp = 0f; p.fac.unit.Die(); }
        BlockPlot(p, false);
        if (p.spot != null) p.spot.used = false;
        foreach (var s in z.spots) if (s.used && Flat(s.pos, p.pos) < 2f) s.used = false;
        z.plots.Remove(p);
        foreach (var u in units) if (u.job == p) { u.job = null; u.building = false; }
        foreach (var q in z.queue) if (q.src == p) q.src = null;
        if (p.vis) { if (destroyed) p.vis.Collapse(); else Destroy(p.vis.gameObject); }
        PlotsChanged?.Invoke();
    }
    public event Action PlotsChanged;

    // ---------------------------------------------------------------- hit points, defences, pictures
    void AttachBody(Zone z, Plot p)
    {
        if (p.fac == null || IsDefence(p.fac.type) || p.fac.type == "dockyard" || z.owner < 0) return;
        if (p.body && p.body.alive) { p.body.army = z.owner; return; }
        var H = BR.buildingHp; float hp = Mathf.Round((H.@base + p.D.cost * H.perCost) * (p.fac.level > 1 ? H.lvl2 : 1f));
        var f = FootOf(p.fac.type);
        p.body = SpawnStructure(z.owner, p.pos + Vector3.up * 1.2f, hp, p.staticHangar ? 8f : Mathf.Max(f.x, f.y) * .9f, $"{p.D.name} ({z.name})");
    }
    void MakeDefence(Zone z, Plot p)
    {
        if (z.owner < 0) return;
        string ut = DefenceUnit(p.fac.type); if (!R.unit.ContainsKey(ut)) return;
        var u = Spawn(ut, z.owner, p.pos, WAng(p.pos - z.pos)); if (u == null) return;
        if (p.fac.level > 1) { u.maxHp = u.hp = u.def.hp * BR.upgradedDefenceHp * (p.fac.level > 2 ? BR.aaL3.hpK : 1f); u.rangeK = BR.upgradedDefenceRange; }
        u.home = null; p.fac.unit = u;
    }
    void MakeVis(Plot p)
    {
        if (p.fac == null || p.fac.type == "dockyard") return;   // a Port's Shipyard is part of the map (DawgsPortVis)
        var go = new GameObject($"{p.D.name} ({p.z.name})"); go.transform.SetParent(portsRoot, false);
        p.vis = go.AddComponent<DawgsFacilityVis>(); p.vis.Init(this, p);
    }

    // ---------------------------------------------------------------- every 0.25 s
    void FacilitiesTick(float dt)
    {
        if (!Building) return;
        foreach (var z in zones)
        {
            foreach (var p in z.plots.ToList())
            {
                var f = p.fac; if (f == null) continue;
                // destroyed: the building's body (or the defence's gun) is gone
                if (z.owner >= 0 && ((p.body != null && !p.body.alive) || (IsDefence(f.type) && f.state == "ready" && f.unit != null && !f.unit.alive)))
                {
                    if (z.owner == player) Msg($"{p.D.name} destroyed at {z.name}.", player, true);
                    Fx.Blast(p.pos + Vector3.up, 4f, true); Fx.Play("boom", p.pos, 0.8f);
                    RemovePlot(p, true); continue;
                }
                if (z.owner < 0) continue;
                bool busy = Busy(z);
                if (f.state != "ready")
                {
                    if (busy) continue;
                    if (f.state == "building" && !f.selfBuild) { int n = Builders(p); f.crew = n; if (n == 0) continue; f.t += dt * Mathf.Pow(n, BR.build.stack); }
                    else f.t += dt;
                    if (p.vis) p.vis.Progress(f.t / Mathf.Max(0.01f, f.T));
                    if (f.t < f.T) continue;
                    string was = f.state; f.state = "ready"; f.t = 0f;
                    if (was == "building" && IsDefence(f.type)) MakeDefence(z, p);
                    if (IsDefence(f.type) && f.unit && f.unit.alive) { f.unit.maxHp = f.unit.hp = f.unit.def.hp * (f.level > 1 ? BR.upgradedDefenceHp : 1f) * (f.level > 2 ? BR.aaL3.hpK : 1f); f.unit.rangeK = f.level > 1 ? BR.upgradedDefenceRange : 1f; }
                    if (p.body && p.body.alive && f.level > 1 && was == "upgrading") { float k = p.body.hp / p.body.maxHp; p.body.maxHp = Mathf.Round(p.body.maxHp * BR.buildingHp.lvl2); p.body.hp = p.body.maxHp * k; }
                    f.prodT = IsProduction(p) && R.unit.TryGetValue(p.D.seq[0], out var sd) ? sd.build * BR.production.afterBuild : 0f;
                    foreach (var u in units) if (u.job == p) { u.job = null; u.building = false; }
                    if (p.vis) p.vis.Refresh();
                    if (z.owner == player) Msg($"{p.D.name}{(f.level > 1 ? " upgrade" : "")} finished at {z.name}.", player);
                    PlotsChanged?.Invoke();
                    continue;
                }
                // production: a finished Military building turns out its units in turn (the Hangar's aircraft are trained by hand here)
                if (!IsProduction(p) || f.type == "hangar") continue;
                if (busy) { f.pstate = "paused"; continue; }
                if (FieldCount(z) >= FieldCap(z) || AtCap(z.owner)) { f.pstate = "full"; continue; }
                var D = p.D; string type = null;
                for (int k = 0; k < D.seq.Length; k++) { string t = D.seq[(f.prodI + k) % D.seq.Length]; if (CanField(z, t) && R.unit.ContainsKey(t) && HasModel(t, z.owner)) { type = t; f.prodI += k; break; } }
                if (type == null) { f.pstate = "locked"; continue; }
                f.next = type; f.pstate = "building"; f.prodT -= dt; if (f.prodT > 0f) continue;
                f.prodI++;
                var nu = FacilityOut(z, p, type);
                string nx = D.seq[f.prodI % D.seq.Length]; if (!CanField(z, nx) || !R.unit.ContainsKey(nx)) nx = type;
                f.prodT = R.unit[nx].build * (f.level > 1 ? BR.upgradeSpeed : 1f) * (BR.production.jitterMin + Random.value * BR.production.jitterSpread);
            }
        }
        // rovers at their sites: building while they stand within reach of it
        foreach (var u in units)
        {
            if (!u.alive || u.job == null) continue;
            var p = u.job; if (p.gone || p.fac == null || p.fac.state == "ready") { u.job = null; u.building = false; continue; }
            float d = Flat(u.Pos, p.pos);
            u.building = d <= BR.build.reach + 0.5f && u.order != DOrder.Move;
            if (!u.building && u.order == DOrder.Idle && d > BR.build.reach + 0.5f) AssignBuilders(new List<DawgsUnit> { u }, p);
        }
        BaseUpTick(dt);
    }
    public bool AtCap(int army) => units.Count(u => u.alive && u.army == army && !u.structure) + zones.Sum(z => z.queue.Count(q => q.army == army)) >= (army == player ? BR.unitCap : aiUnitCap);

    /// a unit a building turned out: at its door (a boat from the Shipyard), then out to the base's rally point or its edge
    DawgsUnit FacilityOut(Zone z, Plot p, string type)
    {
        if (ShipyardBuilt(z, type)) return null;
        bool air = R.unit[type].air || R.unit[type].plane;
        Grid.asArmy = z.owner;
        var door = p.pos - WDir(p.ang) * 3f;
        var at = air ? door : Grid.Snap(door, 10);
        var u = Spawn(type, z.owner, at, WAng(-WDir(p.ang))); if (u == null) return null;
        u.home = z;
        SendOut(u, z);
        return u;
    }
    void SendOut(DawgsUnit u, Zone z)
    {
        bool air = u.Flier;
        Vector3 to; var rp = RallyOf(z);
        if (!air && !u.def.naval && !u.def.builder && !noAutoGarrison.Contains(z.owner) && GarrisonCount(z) <= GarrisonCap(z))
        {   // Garrison on: it stays to fill the base's garrison
            Grid.asArmy = u.army; var g = Grid.Snap(z.pos + Random.insideUnitSphere.WithY(0f) * z.r * 0.45f, 10);
            u.OrderMove(g, false, Grid.FindPath(u.Pos, g)); return;
        }
        if (rp.HasValue) to = rp.Value + Random.insideUnitSphere.WithY(0f) * 4f;
        else { Vector3 dirIn = -z.pos; dirIn.y = 0f; dirIn = dirIn.sqrMagnitude > 1e-4f ? dirIn.normalized : Vector3.right; float a = Mathf.Atan2(dirIn.z, dirIn.x) + (Random.value - .5f) * 1.4f; to = z.pos + new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a)) * (z.r + 5f + Random.value * 4f); }
        if (air) { AirBorn(u, z); AirMove(new List<DawgsUnit> { u }, to, true); return; }
        Grid.asArmy = u.army; to = Grid.Snap(to, 10);
        u.OrderMove(to, rp.HasValue, Grid.FindPath(u.Pos, to));
    }

    // ---------------------------------------------------------------- the base's own upgrades: Garrison Drill, the hospital
    public int DrillCost(Zone z) => Mathf.RoundToInt(BR.drill.costs[Mathf.Clamp(z.drill - 1, 0, BR.drill.costs.Length - 1)]);
    public string CanDrill(int army, Zone z)
    {
        if (z == null || z.owner != army) return "Not your base."; if (z.drill >= 3) return "Fully drilled."; if (z.drillUp != null) return "Already upgrading.";
        if (z.contested) return "Cannot upgrade while the base is under attack."; if (armies[army].money < DrillCost(z)) return $"Need ${DrillCost(z)}."; return null;
    }
    public bool Drill(int army, Zone z)
    {
        string e = CanDrill(army, z); if (e != null) { if (army == player) Toast(e, true); return false; }
        armies[army].money -= DrillCost(z); z.drillUp = new BaseUp { T = BR.drill.time[Mathf.Clamp(z.drill - 1, 0, BR.drill.time.Length - 1)] }; return true;
    }
    public int HospLvl(Zone z) => z.hosp;
    public int HospMax(Zone z) => z.d.type == "town" ? BR.heal.hospitalLevels : Mathf.Min(2, BR.heal.hospitalLevels);
    public int HospCost(Zone z) => Mathf.RoundToInt(BR.heal.hospitalCost * BR.heal.levelCost[Mathf.Min(2, z.hosp)]);
    public string CanHosp(int army, Zone z)
    {
        if (z == null || z.owner != army) return "Not your base.";
        if (z.hosp >= HospMax(z)) return z.hosp >= BR.heal.hospitalLevels ? "Hospital fully upgraded." : "Only Towns can raise a Hospital Tower.";
        if (z.hospUp != null) return "Already being set up."; if (z.contested) return "Cannot upgrade while the base is under attack.";
        if (armies[army].money < HospCost(z)) return $"Need ${HospCost(z)}."; return null;
    }
    public bool Hospital(int army, Zone z)
    {
        string e = CanHosp(army, z); if (e != null) { if (army == player) Toast(e, true); return false; }
        armies[army].money -= HospCost(z); z.hospUp = new BaseUp { T = BR.heal.hospitalTime * BR.heal.levelTime[Mathf.Min(2, z.hosp)], lvl = z.hosp + 1 }; return true;
    }
    public static readonly string[] HospNames = { "", "Field Hospital", "Medical Center", "Hospital Tower" };
    void BaseUpTick(float dt)
    {
        foreach (var z in zones)
        {
            if (z.drillUp != null) { if (z.owner < 0) z.drillUp = null; else if (!z.contested && (z.drillUp.t += dt) >= z.drillUp.T) { z.drill++; z.drillUp = null; if (z.owner == player) Msg($"{z.name}: Garrison Drill {(z.drill == 2 ? "II" : "III")} complete.", player); } }
            if (z.hospUp != null) { if (z.owner < 0) z.hospUp = null; else if (!z.contested && (z.hospUp.t += dt) >= z.hospUp.T) { z.hosp = z.hospUp.lvl; z.hospUp = null; if (z.owner == player) Msg($"{z.name}: {HospNames[z.hosp]} open.", player); } }
        }
    }
    /// how fast a base's own troops come (Garrison Drill speeds it up) and how many it keeps
    public float DrillSpeed(Zone z) => Building ? BR.drill.speed[Mathf.Clamp(z.drill - 1, 0, 2)] / BR.drill.slow : 1f;
    /// healing at a base: x3 with a Field Hospital, x6 above, and a wider reach
    public float HospK(Zone z) => z.hosp <= 0 ? 1f : z.hosp == 1 ? 3f : 6f;

    // ---------------------------------------------------------------- economy, capture
    /// a base's income and manpower per economy divisor: its type's, a Port's trade, and its economic buildings
    public (float inc, float mp) ZoneYield(Zone z)
    {
        float inc = 0f, mp = 0f;
        if (R.ztype.TryGetValue(z.d.type, out var T)) { inc = T.income; mp = T.mp; }
        if (!Building) return (inc, mp);
        float trade = z.d.type == "port" ? BR.portTrade : 1f; inc *= trade;
        var B = BZT(z); float eco = B != null ? B.ecoMult : 1f;
        foreach (var p in z.plots)
        {
            var f = p.fac; if (f == null || f.state != "ready") continue; var D = p.D;
            if (D.income > 0f) inc += D.income * f.level * eco * (D.trade ? trade : 1f);
            if (D.manpower > 0f) mp += D.manpower * f.level * eco;
        }
        return (inc, mp);
    }
    void FacilitiesCaptured(Zone z, int prev)
    {
        if (!Building) return;
        z.drill = 1; z.drillUp = null; z.hospUp = null; z.rally = null;
        ExtrasCaptured(z);
        foreach (var p in z.plots.ToList())
        {
            if (p.fac == null) continue;
            if (IsDefence(p.fac.type) || p.fac.state == "building") { RemovePlot(p, false); continue; }
            p.fac.state = "ready";
            p.fac.prodT = IsProduction(p) && R.unit.TryGetValue(p.D.seq[0], out var sd) ? sd.build * BR.production.afterCapture : 0f;
            if (z.owner < 0) { if (p.body) { p.body.alive = false; p.body.gone = true; p.body = null; } }
            else if (p.body && p.body.alive) p.body.army = z.owner; else AttachBody(z, p);
            if (p.vis) p.vis.Refresh();
        }
        foreach (var u in units) if (u.job != null && u.job.z == z && u.army != z.owner) { u.job = null; u.building = false; }
        // the first army to secure an Airbase finds its AA Emplacement manned and ready (BALANCE.start.airbaseAA)
        if (prev < 0 && z.owner >= 0 && z.d.type == "airbase" && R.D.start.airbaseAA > 0 && FacCount(z, "aa") == 0)
        {
            var s = z.spots.FirstOrDefault(q => q.kind == "fort" && !q.used);
            if (s != null) { s.used = true; var p = NewPlot(z, s.pos, s.ang, "aa"); p.spot = s; p.fac = new Fac { type = "aa", state = "ready" }; BlockPlot(p, true); MakeDefence(z, p); MakeVis(p); }
        }
        PlotsChanged?.Invoke();
    }

    // ---------------------------------------------------------------- the AI's construction (aiThink: buyFac, place)
    static readonly Dictionary<string, float> AiBuildW = new Dictionary<string, float>
    { { "depot", .12f }, { "market", .12f }, { "plant", .06f }, { "housing", .08f } };
    void AiBuild(int me)
    {
        if (!Building) return;
        var A = armies[me]; const float buildMoney = 420f, buildChance = .3f;
        var myRovers = units.Where(u => u.alive && u.army == me && u.def.builder).ToList();
        // idle rovers help at sites nobody is building
        foreach (var u in myRovers.Where(u => u.job == null && u.order == DOrder.Idle))
        {
            Plot best = null; float bd = 1e9f;
            foreach (var z in zones) if (z.owner == me) foreach (var p in z.plots) if (p.fac != null && p.fac.state == "building" && !p.fac.selfBuild && Builders(p) == 0) { float d = Flat(p.pos, u.Pos); if (d < bd) { bd = d; best = p; } }
            if (best != null) AssignBuilders(new List<DawgsUnit> { u }, best);
        }
        if (A.money > buildMoney && Random.value < buildChance)
        {
            var zs = zones.Where(z => z.owner == me && !IsFarm(z) && !z.contested).ToList();
            if (zs.Count > 0)
            {
                var z = zs[Random.Range(0, zs.Count)]; float eco = z.d.type == "town" ? 1.5f : 1f;
                int N(string t) => FacCount(z, t);
                var W = new Dictionary<string, float>
                {
                    { "barracks", .28f + .16f * .5f + .10f + .054f }, { "motorpool", .04f + .04f + .03f + .08f + .14f + .03f }, { "foundry", .08f },
                    { "helipad", .08f + (N("helipad") > 0 ? 0f : .08f) }, { "hangar", N("hangar") < 2 ? .24f * (N("hangar") > 0 ? 1f : 2.5f) : 0f },
                    { "dockyard", N("dockyard") > 0 ? 0f : .04f * 2f },
                };
                foreach (var kv in AiBuildW) W[kv.Key] = kv.Value * eco;
                var opts = new List<(string, float)>(); float tot = 0f;
                foreach (var kv in W)
                {
                    if (kv.Value <= 0f || CanBuyFac(me, z, kv.Key) != null) continue;
                    float w = kv.Value * (N(kv.Key) > 0 ? (FacDef(kv.Key).slot == "eco" ? .6f : .35f) : 1f); opts.Add((kv.Key, w)); tot += w;
                }
                float r = Random.value * tot; foreach (var (k, w) in opts) { r -= w; if (r <= 0f) { BuyFac(me, z, k); break; } }
            }
        }
        var freeR = myRovers.Where(u => u.job == null).ToList();
        if (freeR.Count > 0 && A.money > buildMoney && Random.value < buildChance * .7f)
        {
            var zs = zones.Where(z => z.owner == me && !IsFarm(z) && !z.contested && FortCount(z) < z.budget).ToList();
            if (zs.Count > 0)
            {
                var z = zs[Random.Range(0, zs.Count)]; bool hot = time - z.threatT < 60f;
                bool enemyAir = units.Any(o => o.alive && o.Flier && o.army != me && !IsLocals(o.army));
                var W = new Dictionary<string, float> { { "flamer", (hot ? .6f : .12f) * .6f }, { "pillbox", hot ? .6f : .12f }, { "aa", (enemyAir ? .9f : 0f) + (z.d.type == "airbase" ? 1.6f : 0f) } };
                var opts = new List<(string, Vector3, float, float)>(); float tot = 0f;
                foreach (var kv in W)
                {
                    if (kv.Value <= 0f || CanPlaceType(me, z, kv.Key) != null) continue;
                    var sp = z.spots.Where(s => s.kind == "fort" && !s.used && CanPlace(me, z, kv.Key, s.pos, s.ang) == null).ToList();
                    if (sp.Count == 0) continue; var s0 = sp[Random.Range(0, sp.Count)];
                    opts.Add((kv.Key, s0.pos, s0.ang, kv.Value)); tot += kv.Value;
                }
                float r = Random.value * tot;
                foreach (var (k, at, ang, w) in opts)
                {
                    r -= w; if (r > 0f) continue;
                    var ro = freeR.OrderBy(u => Flat(u.Pos, at)).First();
                    if (Place(me, z, k, at, ang, new List<DawgsUnit> { ro }))
                    {
                        var pl = z.plots.LastOrDefault(); var sp = z.spots.FirstOrDefault(s => Flat(s.pos, at) < 1f); if (sp != null) { sp.used = true; if (pl != null) pl.spot = sp; }
                    }
                    break;
                }
            }
        }
    }
}

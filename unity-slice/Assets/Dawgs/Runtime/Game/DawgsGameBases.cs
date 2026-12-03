// Dawgs Uprising -> Unity: the web game's bases beyond the walls' shape (27.28), on top of DawgsGame:
//   walled bases  each HQ, Fortress, Town and Airbase wall has a gate (a building: 1350-4800 hp). Its road is locked to everyone but
//                 the base's holder (the Locals while they still stand in a neutral one), and its leaf sinks into its slot while the
//                 holder's troops are at it (7 m, held 1.2 s). Shot down, the base lies open until its holder rebuilds it (45 s after,
//                 10 s without enemies). Unlike a farm's hub, a gate is shot at on sight by anyone it keeps out.
//   wall posts    idle infantry of the holder in the base climb to its wall-top posts (Man walls sends the selected ones), up to the
//                 base's cap: damage taken, chance to be hit and reach by base type (BALANCE.manning.types)
//   garrisons     every base an army holds at the start has its garrison (ZTYPES garrisonSeq, at garrisonHp); each held base then
//                 raises a unit of its own every so often (prod: every, cap, seq), who stays home to defend it
//   healing       infantry heal in their own bases (ZTYPES heal, 12 s after their last hit); vehicles too where the base repairs;
//                 ships repair by their own port's water
//   Locals        on a skirmish map every neutral base is held by the Locals' militia (BALANCE.locals.pts): they man its walls,
//                 hold its gate shut and must be cleared before it can be taken. They never take a base themselves.
//   Flag Bearer   friendly units within 14 m of one fire 15% faster and take 15% less; Wave the Flag: he stands and waves it, and
//                 the troops round him capture 1.5x as fast
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using Random = UnityEngine.Random;

public partial class DawgsGame
{
    public class ZoneRules { public float heal; public bool repairs; public string[] garrison, prodSeq; public float garrisonHp = 1f, prodEvery = 1e9f; public int prodCap; public int localsPts; }
    // BALANCE.zones (sim.js 27.28; "moo": the standalone Port, and the Airbase raises rifle, mg, rifle)
    static readonly Dictionary<string, ZoneRules> ZR = new Dictionary<string, ZoneRules>
    {
        { "hq", new ZoneRules { heal = .06f, repairs = true, garrison = new[] { "rifle", "mg", "at", "rifle", "mg", "at" }, garrisonHp = 1.6f, prodEvery = 28, prodCap = 5, prodSeq = new[] { "rifle", "mg", "rifle", "at" }, localsPts = 7 } },
        { "fortress", new ZoneRules { heal = .06f, repairs = true, garrison = new[] { "rifle", "mg", "at", "rifle", "mg", "at" }, garrisonHp = 1.5f, prodEvery = 48, prodCap = 4, prodSeq = new[] { "rifle", "mg", "at", "ltank" }, localsPts = 6 } },
        { "town", new ZoneRules { heal = .035f, repairs = false, garrison = new[] { "rifle", "mg", "rifle" }, garrisonHp = 1f, prodEvery = 35, prodCap = 3, prodSeq = new[] { "rifle", "rifle", "mg" }, localsPts = 4 } },
        { "airbase", new ZoneRules { heal = .045f, repairs = true, garrison = new[] { "rifle", "mg", "rifle", "at", "mg" }, garrisonHp = 1.25f, prodEvery = 45, prodCap = 2, prodSeq = new[] { "rifle", "mg", "rifle" }, localsPts = 5 } },
        { "port", new ZoneRules { heal = .045f, repairs = true, garrison = new[] { "rifle", "mg", "at", "rifle", "mg" }, garrisonHp = 1.25f, prodEvery = 38, prodCap = 3, prodSeq = new[] { "rifle", "mg", "at" }, localsPts = 5 } },
        { "farm", new ZoneRules { heal = .04f, repairs = false, garrison = new string[0], prodSeq = new string[0], localsPts = 3 } },
        { "farmc", new ZoneRules { heal = .04f, repairs = false, garrison = new string[0], prodSeq = new string[0], localsPts = 3 } },
    };
    public static ZoneRules RulesOf(Zone z) => z != null && ZR.TryGetValue(z.d.type, out var r) ? r : ZR["town"];
    static readonly Dictionary<string, (float armor, float cover, float range)> ManK = new Dictionary<string, (float, float, float)>
    { { "fortress", (.6f, .75f, 1.15f) }, { "hq", (.6f, .75f, 1.15f) }, { "airbase", (.72f, .82f, 1.08f) }, { "town", (.8f, .85f, 1.05f) }, { "port", (.72f, .80f, 1.10f) } };
    const float GateOpenR = 7f, GateHold = 1.2f, HealDelay = 12f, HealReach = 6f, FlagR = 14f;

    public class Wall
    {
        public Zone z; public DGWall d; public DawgsUnit gateU; public bool breached; public float breachT = -1e9f, holdT = -1e9f;
        public int lockedFor = -2, cap; public List<Post> posts = new List<Post>(); public DawgsGateVis vis;
        public bool Open(float now) => breached || now - holdT < GateHold;
    }

    // ---- the Locals: one more army on a skirmish map, holding the neutral bases
    public int localsArmy = -1;
    public bool IsLocals(int army) => army >= 0 && army < armies.Count && armies[army].locals;
    float baseT, healT, flagT;

    /// who holds a base: its owner, else the Locals while any of them still stand in it
    public int Holder(Zone z)
    {
        if (z.owner >= 0) return z.owner;
        if (localsArmy >= 0 && z.count != null && localsArmy < z.count.Length && z.count[localsArmy] > 0) return localsArmy;
        return -1;
    }

    // ================================================================ setup (after the zones exist)
    void SetupBases()
    {
        foreach (var z in zones)
        {
            if (!z.d.HasWall) continue;
            var W = new Wall { z = z, d = z.d.wall2, cap = Mathf.Max(1, z.d.wall2.cap) };
            var mk = ManK.TryGetValue(z.d.type, out var m) ? m : (.8f, .85f, 1.05f);
            if (z.d.wall2.posts != null)
                foreach (var p in z.d.wall2.posts)
                {
                    var at = new Vector3(p.x, p.y, -p.z); Vector3 dir = at - z.pos; dir.y = 0f; dir = dir.sqrMagnitude > 1e-4f ? dir.normalized : Vector3.right;
                    Grid.asArmy = -1; var foot = Grid.Snap(new Vector3(p.fx, 0f, -p.fz), 6);
                    W.posts.Add(new Post { z = z, at = at, foot = foot, face = Mathf.Atan2(-dir.z, dir.x), lv = 0, armor = mk.Item1, cover = mk.Item2, range = mk.Item3 });
                }
            if (z.d.wall2.leafPos != null && z.d.wall2.leafPos.Length >= 9)
            {
                W.vis = new GameObject("Gate " + z.name).AddComponent<DawgsGateVis>();
                W.vis.transform.SetParent(portsRoot, false); W.vis.Init(this, W);
            }
            z.wall = W;
        }
        // garrisons of the bases each army starts with, the Locals in the neutral ones
        foreach (var z in zones)
        {
            var Rz = RulesOf(z);
            z.prodT = Rz.prodEvery * (0.5f + Random.value * 0.3f);
            if (z.owner >= 0) Garrison(z, z.owner, Rz.garrison, Rz.garrisonHp);
        }
        if (localsArmy >= 0)
            foreach (var z in zones.Where(q => q.owner < 0 && (q.farm == null || !q.farm.dead)))
            {
                int n = RulesOf(z).localsPts; if (n <= 0) continue;
                var mix = new List<string>();
                for (int i = 0; i < n; i++) mix.Add(i == 1 ? "mg" : i == 4 ? "at" : i == 5 ? "tech" : i == 6 ? "mg" : "rifle");
                Garrison(z, localsArmy, mix.ToArray(), 0.85f);
            }
        foreach (var z in zones) if (z.wall != null) RefreshWallLocks(z.wall);
    }

    void Garrison(Zone z, int army, string[] types, float hpK)
    {
        if (types == null) return;
        for (int i = 0; i < types.Length; i++)
        {
            if (!R.unit.ContainsKey(types[i])) continue;
            float a = (i + 0.5f) / types.Length * Mathf.PI * 2f + Random.value * 0.4f;
            Grid.asArmy = army;
            var p = Grid.Snap(z.pos + new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a)) * z.r * (0.35f + 0.3f * Random.value), 10);
            var u = Spawn(types[i], army, p, a); if (u == null) continue;
            u.hp = u.maxHp = u.def.hp * hpK; u.home = z;
        }
    }

    // ================================================================ every frame
    void BasesTick(float dt)
    {
        baseT += dt; healT += dt; flagT += dt;
        if (baseT >= 0.25f)
        {
            float sdt = baseT; baseT = 0f;
            foreach (var z in zones) { if (z.wall != null) WallTick(z.wall); ProductionTick(z, sdt); }
            RoversTick(sdt);
            FacilitiesTick(sdt);   // (27.29) construction, production, rovers at their sites, base upgrades
            OrdersTick(sdt);       // (27.29) patrols, nukes on Auto
            ExtrasTick(sdt);       // (27.29) base turrets, the Fortress battery, Airbase aprons
            FogTick(sdt);          // (27.29) fog of war
            SquadTick(sdt);        // (27.29) squads: reinforcements, health steps
        }
        if (healT >= 1f) { HealTick(healT); healT = 0f; }
        if (flagT >= 0.5f) { flagT = 0f; FlagTick(); }
    }

    void WallTick(Wall W)
    {
        var z = W.z; int hold = Holder(z);
        if ((object)W.gateU != null && (!W.gateU || !W.gateU.alive))
        {   // the gate is down: anyone may come in till it is rebuilt
            W.gateU = null; W.breached = true; W.breachT = time;
            if (hold >= 0 && !IsLocals(hold)) Msg($"The gate of {z.name} is down!", hold, hold == player);
            if (W.vis) W.vis.Breach();
        }
        if (z.owner >= 0 && W.breached && time - W.breachT > GateRebuild && time - z.threatT > GateQuiet) { W.breached = false; Msg($"{z.name}: the gate is rebuilt", z.owner); }
        if (hold >= 0 && !W.breached)
        {
            if (W.gateU == null || !W.gateU.alive)
            {
                var p = new Vector3(W.d.gx, 0f, -W.d.gz); p.y = GroundY(p) + 1.5f;
                W.gateU = SpawnStructure(hold, p, W.d.hp, 3.5f, $"{z.name} gate"); if (W.gateU) W.gateU.autoTarget = true;
            }
            else W.gateU.army = hold;
        }
        else if (hold < 0 && W.gateU != null && W.gateU.alive) { RemoveStructure(W.gateU); W.gateU = null; }
        RefreshWallLocks(W);
        // the leaf drops while troops it lets through are at it (anyone's while nobody holds the base)
        if (!W.breached)
        {
            var g = new Vector3(W.d.ox, 0f, -W.d.oz);
            foreach (var u in units)
            {
                if (!u.alive || u.structure || u.Hidden || u.post != null || !R.IsGround(u.def)) continue;
                if (hold >= 0 && u.army != hold) continue;
                if (Flat(u.Pos, g) < GateOpenR) { W.holdT = time; break; }
            }
        }
    }

    void RefreshWallLocks(Wall W)
    {
        int hold = Holder(W.z), want = hold < 0 || W.breached ? -1 : hold;
        if (want == W.lockedFor) return;
        W.lockedFor = want; Grid.Lock(W.d.cells, want);
    }

    // (27.28 "more5") Construction Rovers can't be recruited: every base keeps one (BALANCE.build roverPerBase / roverAtHQ 1). Each
    // army's HQ starts with its rover; a base without one (it was lost, or the base was just taken) gets the next a minute
    // later (roverRespawn 60). Not for ring farms or the Locals.
    const float RoverRespawn = 60f;
    void SetupRovers()
    {
        foreach (var z in zones)
        {
            z.roverT = RoverRespawn;
            if (z.owner < 0 || IsFarm(z) || IsLocals(z.owner) || z.d.type != "hq") continue;
            SpawnBaseRover(z);
        }
    }
    DawgsUnit SpawnBaseRover(Zone z)
    {
        if (!R.unit.ContainsKey("rover")) return null;
        Grid.asArmy = z.owner;
        Vector3 dirIn = -z.pos; dirIn.y = 0f; dirIn = dirIn.sqrMagnitude > 1e-4f ? dirIn.normalized : Vector3.right;
        var p = Grid.Snap(z.pos + dirIn * z.r * 0.25f + Random.insideUnitSphere.WithY(0f) * 3f, 10);
        var u = Spawn("rover", z.owner, p, Mathf.Atan2(-dirIn.z, dirIn.x)); if (u != null) u.roverHome = z;
        z.roverT = RoverRespawn;
        return u;
    }
    void RoversTick(float dt)
    {
        foreach (var u in units)   // rovers from before this rule (or a captured base's): home at the nearest base of their army
            if (u.alive && u.def.builder && (u.roverHome == null || u.roverHome.owner != u.army))
            {
                Zone best = null; float bd = 1e9f;
                foreach (var q in zones) if (q.owner == u.army && !IsFarm(q) && !units.Any(o => o != u && o.alive && o.def.builder && o.roverHome == q)) { float d = Flat(q.pos, u.Pos); if (d < bd) { bd = d; best = q; } }
                u.roverHome = best;
            }
        foreach (var z in zones)
        {
            if (z.owner < 0 || IsFarm(z) || IsLocals(z.owner)) { z.roverT = RoverRespawn; continue; }
            if (units.Any(u => u.alive && u.def.builder && u.army == z.owner && u.roverHome == z)) { z.roverT = RoverRespawn; continue; }
            z.roverT -= dt; if (z.roverT > 0f) continue;
            if (SpawnBaseRover(z) != null && z.owner == player) Msg($"{z.name}: Construction Rover ready", player);
        }
    }

    /// a base raises a unit of its own every so often, up to its cap, who stays home
    void ProductionTick(Zone z, float dt)
    {
        if (z.owner < 0 || IsFarm(z)) return;
        var Rz = RulesOf(z); if (Rz.prodSeq == null || Rz.prodSeq.Length == 0) return;
        z.prodT -= dt; if (z.prodT > 0f) return;
        z.prodT = Rz.prodEvery / DrillSpeed(z) * (0.9f + Random.value * 0.2f);   // (27.29) Garrison Drill raises them faster
        int home = 0; foreach (var u in units) if (u.alive && u.home == z && u.army == z.owner) home++;
        if (home >= Rz.prodCap) return;
        string type = Rz.prodSeq[z.prodI++ % Rz.prodSeq.Length]; if (!R.unit.ContainsKey(type)) return;
        Grid.asArmy = z.owner;
        Vector3 dirIn = -z.pos; dirIn.y = 0f; dirIn = dirIn.sqrMagnitude > 1e-4f ? dirIn.normalized : Vector3.right;
        var p = Grid.Snap(z.pos + dirIn * z.r * 0.3f + Random.insideUnitSphere.WithY(0f) * 3f, 10);
        var nu = Spawn(type, z.owner, p, Mathf.Atan2(-dirIn.z, dirIn.x)); if (nu != null) nu.home = z;
    }

    void HealTick(float dt)
    {
        foreach (var u in units)
        {
            if (!u.alive || u.structure || u.Hidden || u.hp >= u.maxHp || time - u.hitT < HealDelay) continue;
            float rate = 0f;
            if (u.def.naval)
            {
                foreach (var z in zones) if (z.port != null && z.port.hasDock && Holder(z) == u.army && Flat(u.Pos, z.port.water) < 26f) { rate = 0.05f; break; }
            }
            else
                foreach (var z in zones)
                {
                    if (Holder(z) != u.army || Flat(u.Pos, z.pos) > z.r + HealReach) continue;
                    var Rz = RulesOf(z); if (!u.infantry && !Rz.repairs) continue;
                    rate = IsLocals(u.army) ? 0.02f : Rz.heal * HospK(z); break;   // (27.29) a hospital heals x3 / x6
                }
            if (rate > 0f) { u.hp = Mathf.Min(u.maxHp, u.hp + u.maxHp * rate * dt); u.healedAt = time; }
        }
    }

    // ---- the Flag Bearer
    void FlagTick()
    {
        var flags = units.Where(f => f.alive && f.type == "flagb" && !f.Hidden).ToList();
        foreach (var u in units)
        {
            if (!u.alive || u.structure) continue;
            bool on = false;
            foreach (var f in flags) if (f.army == u.army && f != u && Flat(f.Pos, u.Pos) < FlagR) { on = true; break; }
            u.flagAura = on;
        }
    }
    /// capture speed in a zone for an army: 1.5x with a Flag Bearer waving the flag in it
    float CaptureK(Zone z, int army)
    {
        foreach (var u in units) if (u.alive && u.waving && u.army == army && Flat(u.Pos, z.pos) < z.r + 2f) return 1.5f;
        return 1f;
    }
    public int OrderWave(List<DawgsUnit> us)
    {
        int n = 0;
        foreach (var u in Mine(us).Where(u => u.type == "flagb")) { u.Release(); u.SetIdle(); u.waving = !u.waving; n++; }
        return n;
    }
    public bool AnyWaving(List<DawgsUnit> us) => us.Any(u => u && u.alive && u.waving);

    // ---- every post a zone has: its walls' and (a standing farm's) decks
    IEnumerable<Post> PostsOf(Zone z)
    {
        if (z.farm != null && !z.farm.dead) foreach (var p in z.farm.posts) yield return p;
        if (z.wall != null) foreach (var p in z.wall.posts) yield return p;
    }
    int CapOf(Zone z) => z.wall != null ? z.wall.cap + (z.farm != null ? z.farm.posts.Count : 0) : 1000;
}

/// a walled base's gate leaf (the web game's mesh, left out of the bake): sinks into its slot while the gate is open, gone when
/// the gate is shot down
public class DawgsGateVis : MonoBehaviour
{
    static Material mat;
    DawgsGame game; DawgsGame.Wall W; Transform leaf; float open; bool broken; Vector3 home;

    public void Init(DawgsGame g, DawgsGame.Wall w)
    {
        game = g; W = w; var d = w.d;
        int n = d.leafPos.Length / 3; var v = new Vector3[n]; var c = new Color[n]; var t = new int[n]; Vector3 mid = Vector3.zero;
        for (int i = 0; i < n; i++) { v[i] = new Vector3(d.leafPos[i * 3], d.leafPos[i * 3 + 1], d.leafPos[i * 3 + 2]); mid += v[i]; }
        mid /= Mathf.Max(1, n);
        for (int i = 0; i < n; i++) { v[i] -= mid; c[i] = d.leafCol != null && d.leafCol.Length >= n * 3 ? new Color(d.leafCol[i * 3], d.leafCol[i * 3 + 1], d.leafCol[i * 3 + 2], 1f) : Color.gray; t[i] = i; }
        var m = new Mesh { name = "GateLeaf" }; if (n > 65000) m.indexFormat = UnityEngine.Rendering.IndexFormat.UInt32;
        m.vertices = v; m.colors = c; m.triangles = t; m.RecalculateNormals(); m.RecalculateBounds();
        if (!mat)
        {
            var sh = Shader.Find("Dawgs/Lit") ?? Shader.Find("Universal Render Pipeline/Lit");
            mat = new Material(sh) { name = "GateLeaf", enableInstancing = true };
            if (mat.HasProperty("_VertexColor")) mat.SetFloat("_VertexColor", 1f);
            mat.SetColor("_BaseColor", Color.white); if (mat.HasProperty("_Smoothness")) mat.SetFloat("_Smoothness", 0.2f);
        }
        var go = new GameObject("Leaf"); go.transform.SetParent(transform, false); go.transform.position = mid; home = mid;
        go.AddComponent<MeshFilter>().sharedMesh = m;
        var r = go.AddComponent<MeshRenderer>(); r.sharedMaterial = mat;
        leaf = go.transform;
    }

    public void Breach()
    {
        if (!leaf) return;
        game.Fx.Blast(home + Vector3.up * 1.5f, 6f, true); game.Fx.Play("wreck", home, 0.9f);
    }

    void Update()
    {
        if (!leaf || W == null) return;
        if (W.breached != broken) { broken = W.breached; leaf.gameObject.SetActive(!broken); open = 0f; }
        if (broken) return;
        float want = W.Open(game.time) ? 1f : 0f, sp = want > open ? 0.85f : 1.1f;
        open = Mathf.MoveTowards(open, want, Time.deltaTime * sp);
        float e = open < 0.5f ? 2f * open * open : 1f - Mathf.Pow(-2f * open + 2f, 2f) / 2f;
        leaf.position = home + Vector3.down * W.d.drop * e;
    }
}

using System;
using System.Collections.Generic;

namespace DawgsUprising.Sim
{
    /// <summary>A rover's building job: the plot it is building at a base.</summary>
    public sealed class BuildJob
    {
        public int Zid, Pi;
    }

    /// <summary>What a site needs before building: levelling, clearing props, and whether it is steep.</summary>
    public sealed class SitePrep
    {
        public bool Level, Steep;
        public int Clear;
    }

    // Construction, ported from the web SIM: buildings placed by Construction Rovers anywhere within range of a base
    // (siteErr, sitePrep, prepSite, canPlaceType, canPlace, place, assignBuilders), the old plot-based build, upgrades,
    // demolition (removePlot), defences becoming gun units (makePillbox), rovers at work (updateRover) and buildings
    // going up and finishing (updateFacilities, construction half).
    public sealed partial class Battle
    {
        Plots _plots;   // the build-plot layout, kept for levelling ground and town props

        public Plot PlotOf(Zone z, int pi) => z?.Plots.Find(p => p.I == pi);

        /// <summary>Level of the finished building of this type at a base (0 if none).</summary>
        public int HasFac(Zone z, string type)
        {
            int n = 0;
            foreach (var p in z.Plots) if (p.Fac != null && p.Fac.Type == type && p.Fac.State == "ready") n = Math.Max(n, p.Fac.Level);
            return n;
        }

        public Plot DockyardOf(Zone z) => z.Plots.Find(p => p.Fac != null && p.Fac.Type == "dockyard" && p.Fac.State == "ready" && p.Water != null);

        /// <summary>Rovers at work on a plot.</summary>
        public int Builders(Plot p)
        {
            int n = 0;
            foreach (var u in Units) if (u.Alive && u.Building && u.Job != null && u.Job.Pi == p.I) n++;
            return n;
        }

        // ---------- the unit cap ----------

        public int UnitCount(int f)
        {
            int n = 0;
            foreach (var u in Units) if (u.Alive && u.F == f && !u.Def.Struct) n++;
            return n;
        }

        int PendingDefences(int f)
        {
            int n = 0;
            foreach (var q in Zones)
                if (q.Owner == f)
                    foreach (var pl in q.Plots) if (pl.Fac != null && pl.Fac.State == "building" && IsDefence(pl.Fac.Type)) n++;
            return n;
        }

        public int Queued(int f)
        {
            int n = 0;
            foreach (var z in Zones) if (z.Rq != null) foreach (var q in z.Rq) if (q.F == f) n++;
            return n;
        }

        /// <summary>Each army's unit cap; with more than capShrink.from armies each gets a smaller one.</summary>
        public int UnitCap(int f)
        {
            var CS = Balance.Obj("capShrink");
            double capK = NF > CS.Num("from") ? Math.Max(CS.Num("min"), CS.Num("k") / NF) : 1;
            return (int)DMath.RoundJs((Factions[f].Player ? Balance.Num("unitCap") : Balance.Num("aiUnitCap")) * capK);
        }

        /// <summary>The cap counts live units plus pillbox / AA sites under construction (each will become a unit) and
        /// units in training.</summary>
        public bool AtCap(int f) => UnitCount(f) + PendingDefences(f) + Queued(f) >= UnitCap(f);

        // ---------- where a building may go ----------

        bool DryAt(double x, double zz)
        {
            int c = Terrain.CellOf(x, zz);
            return !(c >= 0 && Terrain.WaterGrid[c] != 0);
        }

        /// <summary>Why a building can't go here (level, dry, open ground in range of the base, clear of other buildings,
        /// bases and airfields), or null if it can.</summary>
        public string SiteErr(Zone z, double x, double zz)
        {
            var BL = Balance.Obj("build");
            double d = DMath.Hypot(x - z.X, zz - z.Z);
            if (d > z.R + BL.Num("radius")) return $"Too far from {z.Name}. Build within the dashed ring.";
            if (d < z.R + BL.Num("minFromCentre")) return "Too close to the base itself.";
            // steep ground and rocks or rubble in the way don't stop a build: the builders level and clear the site first
            if (Terrain.HeightAt(x, zz) < BL.Num("siteMinH") || !DryAt(x, zz)) return "Needs dry, open ground.";
            double lo = 1e9, hi = -1e9, probe = BL.Num("siteProbe"), turn = BL.Num("footTurn"), step = BL.Num("siteStep");
            for (double b = 0; b < turn; b += step)
            {
                double h = Terrain.HeightAt(x + DMath.Cos(b) * probe, zz + DMath.Sin(b) * probe);
                if (h < BL.Num("siteWaterH")) return "Too close to the water.";
                lo = Math.Min(lo, h);
                hi = Math.Max(hi, h);
            }
            if (hi - lo > BL.Num("siteMaxRise")) return "Too sheer even to level: pick a gentler spot.";
            if (WallCell != null)
            {
                bool OnWall(double px, double pz) { int c = Terrain.CellOf(px, pz); return c >= 0 && WallCell[c] != 0; }
                if (OnWall(x, zz)) return "A fortress wall is in the way.";
                for (double b = 0; b < turn; b += step) if (OnWall(x + DMath.Cos(b) * probe, zz + DMath.Sin(b) * probe)) return "A fortress wall is in the way.";
            }
            double spacing = BL.Num("spacing");
            foreach (var o in Zones)
            {
                if (o != z && DMath.Hypot(o.X - x, o.Z - zz) < o.R + BL.Num("siteZoneClear")) return $"Too close to {o.Name}.";
                foreach (var q in o.Plots) if (Math.Abs(q.X - x) < spacing && DMath.Hypot(q.X - x, q.Z - zz) < spacing) return "Too close to another building.";
            }
            if (_plots.InCorr(x, zz, BL.Num("siteCorrClear"))) return "Keep the airfield clear.";
            return null;
        }

        List<Prop> PropsAt(double x, double zz, double r) =>
            Terrain.Props.FindAll(q => q.Circles.Exists(c => DMath.Hypot(c.X - x, c.Z - zz) < c.R + r));

        /// <summary>Does this spot need levelling steep ground or clearing rocks or rubble before building? null if not.</summary>
        public SitePrep SitePrepAt(double x, double zz)
        {
            var BL = Balance.Obj("build");
            double lo = 1e9, hi = -1e9, probe = BL.Num("siteProbe");
            bool blocked = !Terrain.Passable(x, zz);
            for (double b = 0; b < BL.Num("footTurn"); b += BL.Num("siteStep"))
            {
                double px = x + DMath.Cos(b) * probe, pz = zz + DMath.Sin(b) * probe;
                if (!Terrain.Passable(px, pz)) blocked = true;
                double h = Terrain.HeightAt(px, pz);
                lo = Math.Min(lo, h);
                hi = Math.Max(hi, h);
            }
            var props = PropsAt(x, zz, BL.Num("prepR"));
            if (hi - lo <= BL.Num("prepSteep") && !blocked && props.Count == 0) return null;
            return new SitePrep { Level = hi - lo > BL.Num("prepLevel") || blocked, Clear = props.Count, Steep = hi - lo > BL.Num("prepSteep") };
        }

        /// <summary>Flatten the ground to its average height and knock down any rocks, ruins or wrecks on the site, then
        /// reopen the cells.</summary>
        void PrepSite(double x, double zz)
        {
            var BL = Balance.Obj("build");
            double probe = BL.Num("siteProbe"), R = BL.Num("prepR"), FADE = BL.Num("prepFade");
            double s = Terrain.HeightAt(x, zz);
            int n = 1;
            for (double b = 0; b < BL.Num("footTurn"); b += BL.Num("siteStep")) { s += Terrain.HeightAt(x + DMath.Cos(b) * probe, zz + DMath.Sin(b) * probe); n++; }
            double H = Math.Max(BL.Num("prepMinH"), s / n);
            _plots.Level(x - FADE, zz - FADE, x + FADE, zz + FADE, (px, pz) =>
            {
                double d = DMath.Hypot(px - x, pz - zz);
                return d > FADE ? 0 : 1 - Maps.Smooth(R, FADE, d);
            }, H);
            var t = Terrain;
            foreach (var q in PropsAt(x, zz, R))
            {
                if (!t.Props.Remove(q)) continue;
                foreach (var c in q.Circles)
                {
                    int i0 = (int)Math.Floor((c.X - c.R - t.X0) / t.Cell) - 1, i1 = (int)Math.Floor((c.X + c.R - t.X0) / t.Cell) + 1;
                    int j0 = (int)Math.Floor((c.Z - c.R - t.Z0) / t.Cell) - 1, j1 = (int)Math.Floor((c.Z + c.R - t.Z0) / t.Cell) + 1;
                    for (int j = j0; j <= j1; j++)
                        for (int i = i0; i <= i1; i++)
                            if (i >= 0 && j >= 0 && i < t.GW && j < t.GH) _plots.Touch(j * t.GW + i);
                }
                Emit("propgone", q);
            }
            int jj1 = (int)Math.Floor((zz + FADE - t.Z0) / t.Cell) + 1, ii1 = (int)Math.Floor((x + FADE - t.X0) / t.Cell) + 1;
            for (int j = (int)Math.Floor((zz - FADE - t.Z0) / t.Cell) - 1; j <= jj1; j++)
                for (int i = (int)Math.Floor((x - FADE - t.X0) / t.Cell) - 1; i <= ii1; i++)
                    if (i >= 0 && j >= 0 && i < t.GW && j < t.GH) _plots.Touch(j * t.GW + i);
            _plots.Untouch(k => _plotSave.ContainsKey(k));   // neighbouring buildings keep their footprint blocked
            _plots.Repass();
            Emit("terrain", x, zz);
        }

        /// <summary>Can this army put this building at this base at all (ignoring the exact spot)? null if it can.</summary>
        public string CanPlaceType(int f, int zid, string type)
        {
            var z = zid >= 0 && zid < Zones.Count ? Zones[zid] : null;
            if (z == null || z.Owner != f) return "Build near a base you own.";
            if (!Tables.Facilities.TryGetValue(type, out var D)) return "Unknown building.";
            if (D.Only != null && Array.IndexOf(D.Only, z.Type) < 0) return "Only at: " + string.Join(", ", Array.ConvertAll(D.Only, t => Tables.ZTypes[t].Label)) + ".";
            if (D.Port && !z.Port) return "Only Port bases can build this.";
            if (z.Contested) return "Cannot build while the base is under attack.";
            if (z.Plots.Count >= z.Budget) return $"{z.Name} is full: {z.Budget} buildings.";
            if (IsDefence(type) && AtCap(f)) return "Unit cap reached. Pillboxes and AA emplacements count toward it.";
            if (Factions[f].Money < D.Cost) return $"Need ${D.Cost}.";
            return null;
        }

        public string CanPlace(int f, int zid, string type, double x, double zz)
        {
            string e = CanPlaceType(f, zid, type);
            if (e != null) return e;
            string se = SiteErr(Zones[zid], x, zz);
            if (se != null) return se;
            if (Tables.Facilities[type].Coastal && WaterNear(x, zz) == null) return "A Dockyard must sit at the water's edge.";
            return null;
        }

        /// <summary>Puts a building at (x, zz) by base zid and sends the given rovers to build it. Returns null, or why not.</summary>
        public string Place(int f, int zid, string type, double x, double zz, double ang, IList<int> ids)
        {
            if (!IsFinite(x) || !IsFinite(zz) || !IsFinite(ang)) return "Bad spot.";
            string err = CanPlace(f, zid, type, x, zz);
            if (err != null) return err;
            var z = Zones[zid];
            var D = Tables.Facilities[type];
            var BL = Balance.Obj("build");
            Factions[f].Money -= D.Cost;
            var prep = SitePrepAt(x, zz);
            if (prep != null) PrepSite(x, zz);   // level steep ground / clear the way first: it adds to the build time
            var p = NewPlot(z, x, zz, ang, type);
            p.Fac = new FacilityState { Type = type, Level = 1, State = "building", T = 0, Dur = D.Time * (prep != null ? BL.Num("prepTimeK") : 1), Pstate = "idle" };
            p.Prepped = prep;
            AttachBody(z, p);
            Emit("facility", p, z);
            AssignBuilders(f, ids ?? new int[0], z, p);
            return null;
        }

        static bool IsFinite(double v) => !double.IsNaN(v) && !double.IsInfinity(v);

        /// <summary>Send rovers to a site: they drive to its edge and work while they stand there.</summary>
        int AssignBuilders(int f, IList<int> ids, Zone z, Plot p)
        {
            var BL = Balance.Obj("build");
            var rs = new List<Unit>();
            foreach (int id in ids)
            {
                var u = FindUnit(id);
                if (u != null && u.Alive && u.F == f && u.Def.Builder) rs.Add(u);
            }
            for (int k = 0; k < rs.Count; k++)
            {
                var u = rs[k];
                u.Job = new BuildJob { Zid = z.Id, Pi = p.I };
                u.Building = false;
                double a = DMath.Atan2(u.Z - p.Z, u.X - p.X) + (k - (rs.Count - 1) / 2.0) * BL.Num("builderSpread");
                double r = BL.Num("reach") - BL.Num("builderBack");
                OrderMove(new List<Unit> { u }, p.X + DMath.Cos(a) * r, p.Z + DMath.Sin(a) * r, false);
                u.Job = new BuildJob { Zid = z.Id, Pi = p.I };
            }
            return rs.Count;
        }

        static readonly Dictionary<string, string> SlotName = new Dictionary<string, string> { ["mil"] = "a military", ["eco"] = "an economic", ["fort"] = "a fortification" };

        /// <summary>The old plot-based build: a building on one of a base's own plots. null, or why not.</summary>
        public string CanBuild(int f, int zid, int pi, string type)
        {
            var z = zid >= 0 && zid < Zones.Count ? Zones[zid] : null;
            if (z == null || z.Owner != f) return "You do not own this zone.";
            var p = PlotOf(z, pi);
            var D = Tables.Facilities[type];
            if (p == null) return "No such plot.";
            if (p.Fac != null) return "Plot is occupied.";
            if (D.Only != null && Array.IndexOf(D.Only, z.Type) < 0) return "Only at: " + string.Join(", ", Array.ConvertAll(D.Only, t => Tables.ZTypes[t].Label)) + ".";
            if (D.Port && !z.Port) return "Only Port bases can build this.";
            if (D.Slot != p.Kind) return $"Needs {SlotName[D.Slot]} plot. This one is {SlotName[p.Kind]} plot.";
            if (z.Contested) return "Cannot build while the base is under attack.";
            if (D.Coastal && p.Water == null) return "Needs a plot by the water.";
            if (IsDefence(type) && AtCap(f)) return "Unit cap reached. Pillboxes and AA emplacements count toward it.";
            if (Factions[f].Money < D.Cost) return $"Need ${D.Cost}.";
            return null;
        }

        public string Build(int f, int zid, int pi, string type)
        {
            string err = CanBuild(f, zid, pi, type);
            if (err != null) return err;
            var z = Zones[zid];
            var p = PlotOf(z, pi);
            var D = Tables.Facilities[type];
            Factions[f].Money -= D.Cost;
            p.Fac = new FacilityState { Type = type, Level = 1, State = "building", T = 0, Dur = D.Time, Pstate = "idle" };
            Emit("facility", p, z);
            return null;
        }

        public double UpgradeCost(Plot p) => DMath.RoundJs(Tables.Facilities[p.Fac.Type].Cost * Balance.Num("upgradeCost"));

        public string CanUpgrade(int f, int zid, int pi)
        {
            var z = zid >= 0 && zid < Zones.Count ? Zones[zid] : null;
            var p = PlotOf(z, pi);
            if (z == null || z.Owner != f || p == null || p.Fac == null) return "Nothing to upgrade.";
            if (p.Fac.State != "ready") return "Still under construction.";
            if (p.Fac.Level >= 2) return "Fully upgraded.";
            if (z.Contested) return "Cannot build while the zone is under attack.";
            if (Factions[f].Money < UpgradeCost(p)) return $"Need ${UpgradeCost(p)}.";
            return null;
        }

        public string Upgrade(int f, int zid, int pi)
        {
            string err = CanUpgrade(f, zid, pi);
            if (err != null) return err;
            var z = Zones[zid];
            var p = PlotOf(z, pi);
            Factions[f].Money -= UpgradeCost(p);
            p.Fac.Level = 2;
            p.Fac.State = "upgrading";
            p.Fac.T = 0;
            p.Fac.Dur = Tables.Facilities[p.Fac.Type].Time * Balance.Num("upgradeTime");
            Emit("facility", p, z);
            return null;
        }

        /// <summary>Tears a building down for part of its cost back. Returns the refund, or null if there's nothing to demolish.</summary>
        public double? Demolish(int f, int zid, int pi)
        {
            var z = zid >= 0 && zid < Zones.Count ? Zones[zid] : null;
            var p = PlotOf(z, pi);
            if (z == null || z.Owner != f || p == null || p.Fac == null) return null;
            var DR = Balance.Obj("demolishRefund");
            double refund = DMath.RoundJs(Tables.Facilities[p.Fac.Type].Cost * (p.Fac.State == "building" ? DR.Num("building") : DR.Num("built")));
            Factions[f].Money += refund;
            RemovePlot(z, p);
            return refund;
        }

        void RemovePlot(Zone z, Plot p)
        {
            int k = z.Plots.IndexOf(p);
            if (k < 0) return;
            if (p.Body != null && p.Body.Alive) { p.Body.Plot = null; p.Body.Alive = false; Emit("death", p.Body); }
            if (p.Fac != null && p.Fac.Unit != null && p.Fac.Unit.Alive) { p.Fac.Unit.Plot = null; p.Fac.Unit.Alive = false; Emit("death", p.Fac.Unit); }
            if (p.Fac != null && p.Fac.State != "building") BlockArea(p.X, p.Z, Balance.Obj("build").Num("plotBlock"), false);
            z.Plots.RemoveAt(k);
            p.Fac = null;
            p.Gone = true;
            foreach (var u in Units) if (u.Job != null && u.Job.Pi == p.I) { u.Job = null; u.Building = false; }
            Emit("facility", p, z);
        }

        /// <summary>A finished defence becomes a gun unit on its plot.</summary>
        void MakePillbox(Zone z, Plot p)
        {
            string type = p.Fac.Type == "aa" ? "aagun" : p.Fac.Type == "flamer" ? "flamer" : "pillbox";
            var u = SpawnUnit(type, z.Owner, p.X, p.Z);
            u.X = p.X;
            u.Z = p.Z;
            u.Ang = DMath.Atan2(p.Z - z.Z, p.X - z.X);
            u.Plot = p;
            u.ZoneOf = z;
            p.Fac.Unit = u;
            if (p.Fac.Level > 1) u.MaxHp = u.Hp = Tables.UTypes[type].Hp * Balance.Num("upgradedDefenceHp");
        }

        // ---------- rovers at work (web updateRover) ----------

        void UpdateRover(Unit u, double dt)
        {
            var M = _ur.MO;
            var BL = Balance.Obj("build");
            if (u.Job != null)
            {
                var z = Zones[u.Job.Zid];
                var p = PlotOf(z, u.Job.Pi);
                if (p == null || p.Fac == null || p.Fac.State != "building" || z.Owner != u.F) { u.Job = null; u.Building = false; }
                else
                {
                    double d = DMath.Hypot(p.X - u.X, p.Z - u.Z);
                    if (d <= BL.Num("reach") + BL.Num("reachPad") && u.Mode != "move")
                    {
                        u.Building = true;
                        u.Ang = AngLerp(u.Ang, DMath.Atan2(p.Z - u.Z, p.X - u.X), dt * BL.Num("roverTurn"));
                        u.Ax = u.X;
                        u.Az = u.Z;
                        u.Cpath = null;
                        return;
                    }
                    u.Building = false;
                    if (u.Mode != "move")
                    {
                        double a = DMath.Atan2(u.Z - p.Z, u.X - p.X), r = BL.Num("reach") - BL.Num("builderBack");
                        OrderMove(new List<Unit> { u }, p.X + DMath.Cos(a) * r, p.Z + DMath.Sin(a) * r, false);
                    }
                }
            }
            else u.Building = false;
            if (u.Mode == "move") { FollowPath(u, dt); return; }
            if (DMath.Hypot(u.X - u.Ax, u.Z - u.Az) > M.Num("homeDrift")) GoToward(u, u.Ax, u.Az, dt, M.Num("homeArrive"));
            else u.Cpath = null;
        }
    }
}

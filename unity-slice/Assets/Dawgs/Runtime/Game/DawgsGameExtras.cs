// Dawgs Uprising -> Unity: a base's extras (27.29), from the web game's sim.js (turretMounts / syncTurrets / tspecDo, battery,
// apron, recallGarrison):
//   turrets     Garrison Drill II arms a walled base's walls with turrets (Auto Turrets, Twin Autocannons), Drill III adds the
//               heavy Siege Guns on its towers (how many tiers a base may have depends on its type). A destroyed turret is rebuilt,
//               one at a time and the most powerful first, once the base has been quiet for a while. Click one of yours to
//               specialise it once: Anti-Infantry, Anti-Vehicle or Anti-Air (the AI picks for what it is fighting).
//   battery     a Fortress's two gun pits: buy each Battery Gun (long-range artillery) on its own; destroyed, it is rebuilt
//               after a minute of quiet. A new holder gets nothing until they buy it again.
//   apron       an Airbase's rearm stands (3, then 5, 7, 9, 11): only that many landed aircraft rearm at once.
//   recall      a base's own troops that are away march back and rejoin its garrison.
//   rename      your bases can be renamed.
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

public partial class DawgsGame
{
    public class BatSlot { public float t, T; public DawgsUnit u; }
    public class TBuild { public int i; public float t, T; }
    // per base (kept here so Zone stays as it was): its turrets, their specialisations, the one being rebuilt, gun pits, apron
    public class Extras
    {
        public readonly List<DawgsUnit> turrets = new List<DawgsUnit>(); public readonly List<string> tspec = new List<string>();
        public TBuild tbuild; public BatSlot[] battery = new BatSlot[2]; public int apron; public BaseUp apronUp;
        public DGMount[] m2, m3; public DGPit[] pits; public bool air;
    }
    readonly Dictionary<Zone, Extras> extras = new Dictionary<Zone, Extras>();
    public Extras X(Zone z) { if (!extras.TryGetValue(z, out var e)) extras[z] = e = new Extras(); return e; }
    readonly Dictionary<DawgsUnit, (Zone z, int i)> turretOf = new Dictionary<DawgsUnit, (Zone, int)>();
    float extrasT;

    void SetupExtras()
    {
        extras.Clear(); turretOf.Clear();
        if (!Building) return;
        foreach (var zb in R.D.build.zones)
        {
            if (zb.id < 0 || zb.id >= zones.Count) continue;
            var z = zones[zb.id]; if (z.name != zb.name) z = zones.FirstOrDefault(q => q.name == zb.name); if (z == null) continue;
            var e = X(z); e.m2 = zb.mounts2 ?? new DGMount[0]; e.m3 = zb.mounts3 ?? new DGMount[0]; e.pits = zb.pits ?? new DGPit[0]; e.air = zb.air || z.d.type == "airbase";
        }
    }

    // ---------------------------------------------------------------- turrets
    DGTurrets TR => BR.turrets;
    DGMount[] MountsOf(Zone z)
    {
        var e = X(z); int h = Holder(z); if (h < 0) return new DGMount[0];
        int L = z.owner < 0 ? 1 : z.drill;
        return L >= 3 ? e.m3 ?? new DGMount[0] : L >= 2 ? e.m2 ?? new DGMount[0] : new DGMount[0];
    }
    public (Zone z, int i)? TurretSlot(DawgsUnit u) => u != null && turretOf.TryGetValue(u, out var s) ? s : ((Zone, int)?)null;
    public string TSpecOf(Zone z, int i) { var e = X(z); return i < e.tspec.Count ? e.tspec[i] : null; }
    public float TSpecCost(DawgsUnit u) => TR != null && u != null && u.def.key.Length > 2 && char.IsDigit(u.def.key[2]) ? TR.specCost[Mathf.Clamp(u.def.key[2] - '0', 0, TR.specCost.Length - 1)] : 0f;
    public string SpecName(string k) => TR?.specs?.FirstOrDefault(s => s.key == k)?.name ?? k;

    void SyncTurrets(Zone z, bool tick)
    {
        var e = X(z); var want = MountsOf(z); int ho = Holder(z);
        while (e.turrets.Count < want.Length) e.turrets.Add(null);
        while (e.tspec.Count < e.turrets.Count) e.tspec.Add(null);
        for (int i = 0; i < e.turrets.Count; i++)
        {
            var u = e.turrets[i]; bool has = !ReferenceEquals(u, null);   // (a destroyed one's object reads as null to Unity: it still counts)
            if (i >= want.Length) { if (has && u && u.alive) KillTurret(u); e.turrets[i] = null; e.tspec[i] = null; continue; }
            var m = want[i]; string type = "bt" + m.tier + (e.tspec[i] ?? "");
            if (has && u && u.alive)
            {
                if (u.army == ho && u.type == type) continue;
                float k = u.army == ho ? u.hp / u.maxHp : 1f; KillTurret(u); PlaceTurret(z, i, m, k); continue;
            }
            if (!has) PlaceTurret(z, i, m, 1f);
        }
        if (z.owner < 0) return;   // the Locals don't rebuild
        // destroyed turrets: after a quiet spell the crews rebuild them one at a time, the most powerful first
        var dead = new List<int>(); for (int i = 0; i < want.Length; i++) { var u = e.turrets[i]; if (!ReferenceEquals(u, null) && (!u || !u.alive)) dead.Add(i); }
        if (e.tbuild != null && !dead.Contains(e.tbuild.i)) e.tbuild = null;
        if (dead.Count == 0 || z.contested || time - z.threatT < TR.quiet) return;
        if (e.tbuild == null) { dead.Sort((a, b) => want[b].tier != want[a].tier ? want[b].tier - want[a].tier : a - b); int j = dead[0]; e.tbuild = new TBuild { i = j, T = TR.buildTime[Mathf.Clamp(want[j].tier, 0, TR.buildTime.Length - 1)] }; return; }
        if (!tick) return;
        e.tbuild.t += 1f;
        if (e.tbuild.t >= e.tbuild.T) { int j = e.tbuild.i; e.tbuild = null; var nu = PlaceTurret(z, j, want[j], 1f); if (nu && z.owner == player) Msg($"{z.name}: {nu.def.name} rebuilt.", player); }
    }
    DawgsUnit PlaceTurret(Zone z, int i, DGMount m, float hpK)
    {
        var e = X(z); string type = "bt" + m.tier + (e.tspec[i] ?? ""); int ho = Holder(z);
        var old = e.turrets[i]; if (!ReferenceEquals(old, null)) turretOf.Remove(old);
        if (ho < 0 || !R.unit.ContainsKey(type)) return null;
        var u = Spawn(type, ho, new Vector3(m.x, m.y, -m.z), m.ang); if (u == null) return null;
        u.mountY = m.y; u.hp = u.maxHp * Mathf.Clamp01(hpK <= 0f ? 1f : hpK); u.home = null; u.ApplyTransform(u.Pos);
        e.turrets[i] = u; turretOf[u] = (z, i);
        return u;
    }
    void KillTurret(DawgsUnit u) { if (!u) return; turretOf.Remove(u); u.alive = false; u.gone = true; }

    public string CanTSpec(int army, Zone z, int i, string spec)
    {
        if (z == null || z.owner != army) return "Not your base.";
        var e = X(z); var u = i < e.turrets.Count ? e.turrets[i] : null;
        if (!u || !u.alive) return "No turret there.";
        if (TR?.specs == null || !TR.specs.Any(s => s.key == spec)) return "Unknown specialisation.";
        if (!string.IsNullOrEmpty(e.tspec[i])) return "Already specialised.";
        float c = TSpecCost(u); if (armies[army].money < c) return $"Need ${c:0}.";
        return null;
    }
    public bool TSpec(int army, Zone z, int i, string spec)
    {
        string err = CanTSpec(army, z, i, spec); if (err != null) { if (army == player) Toast(err, true); return false; }
        var e = X(z); armies[army].money -= TSpecCost(e.turrets[i]); e.tspec[i] = spec; SyncTurrets(z, false);
        return true;
    }
    void AiTSpec(Zone z)
    {
        var A = armies[z.owner]; var e = X(z);
        for (int i = 0; i < e.turrets.Count; i++)
        {
            var u = e.turrets[i]; if (!u || !u.alive || !string.IsNullOrEmpty(e.tspec[i])) continue;
            if (A.money < TSpecCost(u) * TR.aiAt) break;
            int air = 0, veh = 0, inf = 0;
            foreach (var o in units) { if (!o.alive || o.army == z.owner || IsLocals(o.army) || o.def.isStatic || o.structure) continue; if (o.Flier) air++; else if (!o.infantry) veh++; else inf++; }
            float tot = Mathf.Max(1, air + veh + inf);
            string sp = air / tot > 0.22f && !e.tspec.Contains("aa") ? "aa" : veh / tot > 0.4f ? "av" : "ai";
            TSpec(z.owner, z, i, sp); break;
        }
    }

    // ---------------------------------------------------------------- the Fortress battery
    public string CanBattery(int army, Zone z, int i)
    {
        if (z == null || z.owner != army) return "Not your base.";
        var e = X(z); if (z.d.type != "fortress" || e.pits == null || e.pits.Length == 0) return "Only a Fortress has gun pits.";
        if (i < 0 || i >= Mathf.Min(2, e.pits.Length)) return "No such gun pit.";
        if (e.battery[i] != null) return "That pit already has its gun.";
        if (z.contested) return "Cannot build while the base is under attack.";
        if (armies[army].money < BR.battery.cost) return $"Need ${BR.battery.cost:0}.";
        return null;
    }
    public bool Battery(int army, Zone z, int i)
    {
        string err = CanBattery(army, z, i); if (err != null) { if (army == player) Toast(err, true); return false; }
        armies[army].money -= BR.battery.cost; X(z).battery[i] = new BatSlot { T = BR.battery.build }; return true;
    }
    void BatteryTick(Zone z)
    {
        var e = X(z);
        for (int i = 0; i < e.battery.Length; i++)
        {
            var b = e.battery[i]; if (b == null) continue;
            if (z.owner < 0) { if (b.u && b.u.alive) { b.u.alive = false; b.u.gone = true; } e.battery[i] = null; continue; }
            if (b.u && b.u.alive) { b.u.army = z.owner; continue; }
            if (!ReferenceEquals(b.u, null)) { b.u = null; b.t = 0f; b.T = BR.battery.rebuild; }   // destroyed: rebuilt after a while
            if (z.contested) continue;
            b.t += 1f; if (b.t < b.T) continue;
            var q = e.pits[i]; var pos = new Vector3(q.x, 0f, -q.z); pos.y = GroundY(pos);
            var u = Spawn("fbat", z.owner, pos, q.ang); if (u == null) continue;
            u.home = null; b.u = u;
            // (the web's u.zone) a dead zone round the fortress: attackers at its walls are safe from the battery
            float wr = z.r; if (z.wall != null) foreach (var pp in z.wall.posts) wr = Mathf.Max(wr, Flat(pp.at, z.pos));
            u.deadC = z.pos; u.deadR = wr + 1.4f + BR.battery.deadPad;
            if (z.owner == player) Msg($"{z.name}: battery gun {i + 1} ready.", player);
        }
    }

    // ---------------------------------------------------------------- the Airbase apron
    public int Stands(Zone z) { var A = BR?.apron; if (A == null || A.stands == null || A.stands.Length == 0) return 99; return A.stands[Mathf.Clamp(X(z).apron, 0, A.stands.Length - 1)]; }
    public string CanApron(int army, Zone z)
    {
        if (z == null || z.owner != army) return "Not your base."; var e = X(z); if (!e.air) return "Only Airbases have an apron.";
        if (e.apron >= BR.apron.cost.Length) return "Apron fully built."; if (e.apronUp != null) return "Already building.";
        if (z.contested) return "Cannot upgrade while the base is under attack.";
        float c = BR.apron.cost[e.apron]; if (armies[army].money < c) return $"Need ${c:0}."; return null;
    }
    public bool Apron(int army, Zone z)
    {
        string err = CanApron(army, z); if (err != null) { if (army == player) Toast(err, true); return false; }
        var e = X(z); armies[army].money -= BR.apron.cost[e.apron]; e.apronUp = new BaseUp { T = BR.apron.time[e.apron] }; return true;
    }
    /// may this landed aircraft rearm now: one of the first so many on its base's stands
    public bool RearmSlot(DawgsUnit u)
    {
        if (!Building || u.home == null || u.home.d.type != "airbase") return true;
        int n = Stands(u.home), ahead = 0;
        foreach (var o in units) if (o != u && o.alive && o.landed && o.home == u.home && o.rearmT > 0f && o.id < u.id) ahead++;
        return ahead < n;
    }

    // ---------------------------------------------------------------- recall, rename
    public List<DawgsUnit> GarrisonAway(Zone z)
    {
        float pad = BR?.drill != null ? BR.drill.recallPad : 6f;
        return units.Where(u => u.alive && u.home == z && u.army == z.owner && !u.def.isStatic && !u.structure && !u.Flier && u.carrier == null && !u.def.builder &&
            (Flat(u.Pos, z.pos) > z.r + pad || (u.post != null && u.post.z != z))).ToList();
    }
    public int Recall(int army, Zone z)
    {
        if (z == null || z.owner != army) return 0; var us = GarrisonAway(z); if (us.Count == 0) return 0;
        foreach (var u in us) { u.Release(); u.patrol = null; u.hasGround = false; u.job = null; u.forced = null; u.target = null; }
        Grid.asArmy = army;
        for (int i = 0; i < us.Count; i++)
        {
            var to = Grid.Snap(z.pos + Random.insideUnitSphere.WithY(0f) * z.r * 0.5f, 10);
            us[i].OrderMove(to, false, Grid.FindPath(us[i].Pos, to));
        }
        return us.Count;
    }
    public event System.Action<Zone> Renamed;
    public string Rename(int army, Zone z, string name)
    {
        if (z == null || z.owner != army) return "Not your base.";
        name = (name ?? "").Trim(); if (name.Length == 0) return "Give it a name."; if (name.Length > 24) name = name.Substring(0, 24);
        if (zones.Any(o => o != z && string.Equals(o.name, name, System.StringComparison.OrdinalIgnoreCase))) return "Another base already has that name.";
        z.name = name; Renamed?.Invoke(z); return null;
    }

    // ---------------------------------------------------------------- once a second; on capture
    void ExtrasTick(float dt)
    {
        if (!Building) return;
        extrasT -= dt; if (extrasT > 0f) return; extrasT = 1f;
        foreach (var z in zones)
        {
            if (IsFarm(z)) continue;
            var e = X(z);
            if (e.turrets.Count > 0 || Holder(z) >= 0) SyncTurrets(z, true);
            BatteryTick(z);
            if (e.apronUp != null) { if (z.owner < 0) e.apronUp = null; else if (!z.contested && (e.apronUp.t += 1f) >= e.apronUp.T) { e.apron++; e.apronUp = null; if (z.owner == player) Msg($"{z.name}: apron extended to {Stands(z)} rearm stands.", player); } }
            if (z.owner >= 0 && z.owner != player && !IsLocals(z.owner) && TR != null) AiTSpec(z);
        }
    }
    void ExtrasCaptured(Zone z)
    {
        if (!Building) return; var e = X(z);
        for (int i = 0; i < e.tspec.Count; i++) e.tspec[i] = null;   // a new holder starts with plain turrets (and Drill I: none)
        e.tbuild = null; e.apronUp = null;
        for (int i = 0; i < e.battery.Length; i++) { var b = e.battery[i]; if (b != null && b.u && b.u.alive) { b.u.alive = false; b.u.gone = true; } e.battery[i] = null; }
        SyncTurrets(z, false);
    }
}

// Dawgs Uprising -> Unity: the ports and ring farms of the web game (27.28), on top of DawgsGame:
//   Shipyard     every Port base has one (DGZone.dock). Towns launch Gunboats and train Boarding Marines; a Port Fortress or HQ
//                also builds Monitors and Landing Craft (the web's ZTYPES naval rosters). A walled port's boat is built in the
//                Shipyard's slip and sails out into the basin (recruitQ.syIn); the slip's own boat, in its holder's colours, hides
//                while it does, and a welding light flickers in the slip while one is being built.
//   ships        sail on the water grid (wpass). A held port's sea gate and the cove behind it are locked to the holder's ships;
//                the gate's doors slide open as they come (22 m, held 1.2 s). The gate is a building (2100 hp): shot down, the port
//                lies open to everyone until its holder rebuilds it (45 s after, 10 s without enemies in the base).
//   landing craft right-click one with infantry selected to board (up to 12); order it to a spot on land and it runs up to the
//                nearest shore and puts them ashore, and they walk on to that spot (or press Unload where it is).
//   ring farms   the hub is a building (2200 / 1500 hp, only shot when ordered or by splash) that slowly mends after 20 s of quiet.
//                Shot down, the farm turns to rubble: its holder loses it, the breaches open in its walls, it pays nothing and nobody
//                can take it until a Construction Rover parked on the capture pad (no enemies in the ring) rebuilds it: $90 / $60
//                and 18 / 12 s, for the rover's army. Its gate road is locked to everyone but the holder, and the door drops only
//                for the holder's troops. Idle infantry of the holder in the farm man its fighting decks (Man walls sends the
//                selected ones): damage taken x0.65, chance to be hit x0.75, reach x1.12.
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using Random = UnityEngine.Random;

public partial class DawgsGame
{
    public DawgsGrid WGrid { get; private set; }
    public const int LcvpCarry = 12, VtolCarry = 8;
    public int CarryOf(DawgsUnit b) => b != null && b.type == "vtol" ? VtolCarry : LcvpCarry;
    const float SyIn = 2.66f, SeaGateHp = 2100f, SeaOpenR = 22f, SeaHold = 1.2f, GateRebuild = 45f, GateQuiet = 10f;
    const float FarmGateR = 7.5f, FarmGateHold = 2.5f, HubRegen = 0.01f, RegenQuiet = 20f;
    static readonly string[] ShipyardTypes = { "boat", "monitor", "bmar", "lcvp" };

    public class Post
    {
        public Zone z; public Vector3 at, foot; public float face; public int lv;
        public float armor = 0.65f, cover = 0.75f, range = 1.12f;
        public DawgsUnit u; public bool up; public float climb;
    }
    public class Port
    {
        public Zone z; public bool hasDock, sy; public Vector3 dock, water, syIn;
        public DawgsUnit gateU; public bool breached; public float breachT = -1e9f, holdT = -1e9f; public int lockedFor = -2;
        public DawgsUnit launchU; public bool building;
        public DawgsUnit[] turrets = new DawgsUnit[2];   // the gate's two guns (BALANCE.turrets: base turret, tier 1)
        public DawgsPortVis vis;
        public bool GateOpen(float now) => breached || now - holdT < SeaHold;
    }
    public class Farm
    {
        public Zone z; public DGFarm d; public bool dead; public DawgsUnit hub; public DawgsRingFarm vis;
        public int lockedFor = -2; public float gateHoldT = -1e9f; public bool gateOpen = true;
        public int rbArmy = -1; public float rbT, rbIdle; public List<Post> posts = new List<Post>();
        public float hubR;
    }

    Transform portsRoot; float pfT, manT;
    static Vector3 V(float x, float z) => new Vector3(x, 0f, -z);
    float WaterLevel => DawgsWater.Instance ? DawgsWater.Instance.WaterY : 0f;

    // ================================================================ setup
    void SetupPortsAndFarms()
    {
        if (portsRoot) Destroy(portsRoot.gameObject);
        portsRoot = new GameObject("Ports (runtime)").transform; portsRoot.SetParent(transform, false);
        var farmVis = FindObjectsByType<DawgsRingFarm>(FindObjectsSortMode.None).GroupBy(f => f.zoneName ?? "").ToDictionary(g => g.Key, g => g.First());
        foreach (var z in zones)
        {
            var d = z.d;
            if (d.HasDock || d.HasSea)
            {
                var P = new Port { z = z, hasDock = d.HasDock };
                if (d.HasDock)
                {
                    P.dock = V(d.dock.x, d.dock.z); P.dock.y = GroundY(P.dock);
                    P.water = V(d.dock.wx, d.dock.wz); P.water.y = WaterLevel; P.sy = d.dock.sy;
                    Vector3 e = P.water - P.dock; e.y = 0f; float L = Mathf.Max(0.1f, e.magnitude), k = Mathf.Min(0.9f, SyIn / L);
                    P.syIn = P.dock + e * k; P.syIn.y = WaterLevel;
                }
                z.port = P;
                P.vis = new GameObject("Port " + z.name).AddComponent<DawgsPortVis>();
                P.vis.transform.SetParent(portsRoot, false);
                P.vis.Init(this, P);
                if (z.owner >= 0) SyncSeaGate(P);
                RefreshSeaLocks(P);
            }
            if (d.HasFarm)
            {
                var F = new Farm { z = z, d = d.farm2, hubR = d.farmSize == "compact" ? 6f : 9f };
                farmVis.TryGetValue(z.name, out F.vis);
                if (F.vis) F.vis.Bind(this, F);
                var c = z.pos;
                for (int i = 0; i < d.farm2.decks.Length; i++)
                {
                    var dk = d.farm2.decks[i];
                    var at = V(dk.x, dk.z);
                    at.y = F.vis != null && F.vis.deckY != null && i < F.vis.deckY.Length ? F.vis.deckY[i] : z.pos.y + dk.h;
                    Vector3 dir = at - c; dir.y = 0f; float r = dir.magnitude; dir = r > 0.01f ? dir / r : Vector3.right;
                    var foot = c + dir * (dk.lv == 0 ? r - 3.4f : r + 2.9f);
                    Grid.asArmy = -1; foot = Grid.Snap(foot, 6);
                    F.posts.Add(new Post { z = z, at = at, foot = foot, face = Mathf.Atan2(-dir.z, dir.x), lv = dk.lv });
                }
                z.farm = F;
                if (z.owner >= 0) SyncHub(F);
                RefreshFarmLocks(F);
            }
        }
    }

    // ================================================================ every frame
    void PortsFarmsTick(float dt)
    {
        pfT += dt; manT += dt;
        bool slow = pfT >= 0.25f; float sdt = pfT; if (slow) pfT = 0f;
        foreach (var z in zones)
        {
            if (z.port != null) PortTick(z.port, slow, sdt);
            if (z.farm != null && slow) FarmTick(z.farm, sdt);
        }
        if (manT >= 1f) { manT = 0f; AutoMan(); }
        BasesTick(dt);
        MissilesTick(dt);
    }

    void PortTick(Port P, bool slow, float dt)
    {
        var z = P.z;
        P.building = z.owner >= 0 && z.queue.Count > 0 && IsShipyardType(z.queue[0].type) && z.queue[0].type != "bmar";
        if (!slow || !z.d.HasSea) return;
        if ((object)P.gateU != null && (!P.gateU || !P.gateU.alive))
        {   // shot down: the port lies open until its holder rebuilds the gate
            P.gateU = null; P.breached = true; P.breachT = time;
            Msg($"The sea-gate of {z.name} is down!", z.owner, z.owner == player);
            if (P.vis) P.vis.Breach();
            SyncSeaTurrets(P); RefreshSeaLocks(P);
        }
        if (z.owner >= 0 && P.breached && time - P.breachT > GateRebuild && time - z.threatT > GateQuiet)
        {
            P.breached = false; SyncSeaGate(P); RefreshSeaLocks(P);
            Msg($"{z.name}: the sea-gate is rebuilt", z.owner);
        }
        // the doors open for ships allowed through (anyone's while nobody holds the port)
        if (!P.breached)
        {
            var g = V(z.d.sea.gx, z.d.sea.gz);
            foreach (var u in units)
            {
                if (!u.alive || !u.def.naval || u.structure) continue;
                if (z.owner >= 0 && u.army != z.owner) continue;
                if (Flat(u.Pos, g) < SeaOpenR) { P.holdT = time; break; }
            }
        }
    }

    void FarmTick(Farm F, float dt)
    {
        var z = F.z;
        if ((object)F.hub != null && (!F.hub || !F.hub.alive)) { FarmDown(F); return; }   // (a destroyed one reads as null to Unity)
        if (F.hub != null && F.hub.hp < F.hub.maxHp && time - z.threatT > RegenQuiet) F.hub.hp = Mathf.Min(F.hub.maxHp, F.hub.hp + F.hub.maxHp * HubRegen * dt);
        if (!F.dead)
        {   // the gate door: always down while nobody holds it, else only for the holder's troops close by
            if (z.owner < 0) F.gateOpen = true;
            else
            {
                var g = V(F.d.gd[0], F.d.gd[1]);
                foreach (var u in units)
                    if (u.alive && u.army == z.owner && !u.structure && u.carrier == null && u.post == null && !u.def.naval && !u.def.air && Flat(u.Pos, g) < FarmGateR) { F.gateHoldT = time; break; }
                F.gateOpen = time - F.gateHoldT < FarmGateHold;
            }
            return;
        }
        // rubble: a Construction Rover parked on the capture pad rebuilds it for its army
        F.gateOpen = true;
        var pad = V(F.d.pad[0], F.d.pad[1]); DawgsUnit rov = null;
        foreach (var u in units)
            if (u.alive && u.type == "rover" && u.order == DOrder.Idle && Flat(u.Pos, pad) < F.d.padR) { rov = u; break; }
        if (F.rbArmy >= 0 && (rov == null || rov.army != F.rbArmy)) { F.rbIdle += dt; if (F.rbIdle > 10f) { F.rbArmy = -1; if (F.vis) F.vis.Rebuilding(0f); } return; }
        if (rov == null) return;
        foreach (var u in units)
            if (u.Targetable && u.army != rov.army && u.Military && Flat(u.Pos, z.pos) < z.r) return;   // enemies in the ring hold it up
        if (F.rbArmy < 0)
        {
            var A = armies[rov.army];
            if (A.money < F.d.cost) { if (rov.army == player && Mathf.Repeat(time, 6f) < dt) Toast($"Rebuilding {z.name} needs ${F.d.cost:0}", true); return; }
            A.money -= F.d.cost; F.rbArmy = rov.army; F.rbT = 0f; F.rbIdle = 0f;
            Msg($"{A.name} starts rebuilding {z.name} (${F.d.cost:0}, {F.d.time:0} s).", rov.army);
        }
        F.rbIdle = 0f; F.rbT += dt;
        if (F.vis) F.vis.Rebuilding(F.rbT / Mathf.Max(1f, F.d.time));
        if (F.rbT >= F.d.time) FarmUp(F, F.rbArmy);
    }

    void FarmDown(Farm F)
    {
        var z = F.z; int old = z.owner;
        F.dead = true; F.hub = null; F.rbArmy = -1;
        foreach (var P in F.posts) if (P.u) Unman(P.u);
        z.owner = -1; z.capP = 0f; z.capF = -1; z.queue.Clear(); TintZone(z);
        // the breaches open, the rubble closes a little of the yard
        for (int i = 0; i < F.d.open.Length; i++) Grid.SetPass(F.d.open[i], F.d.openV != null && i < F.d.openV.Length ? F.d.openV[i] == 1 : true);
        foreach (int c in F.d.close) Grid.SetPass(c, false);
        RefreshFarmLocks(F);
        if (F.vis) F.vis.SetRubble(true);
        Fx.Blast(V(F.d.hub[0], F.d.hub[1]).WithY(z.pos.y + 3f), 12f, true); Fx.Play("wreck", z.pos, 1f);
        if (old >= 0) Msg($"{z.name} has been destroyed.", old, old == player);
        if (old == player) Toast($"{z.name} destroyed!", true);
    }

    void FarmUp(Farm F, int army)
    {
        var z = F.z;
        F.dead = false; F.rbArmy = -1;
        foreach (int c in F.d.open) Grid.SetPass(c, false);
        foreach (int c in F.d.close) Grid.SetPass(c, true);
        if (F.vis) { F.vis.SetRubble(false); F.vis.Rebuilding(0f); }
        int prev = z.owner; z.owner = army; z.capP = 0f; z.capF = -1; TintZone(z);
        OwnerChanged(z, prev);
        Msg($"{armies[army].name} rebuilt {z.name}.", army, army == player);
        if (army == player) Toast($"{z.name} rebuilt");
    }

    /// a zone changed hands (captured, or a farm rebuilt): its posts empty, its buildings go to the new holder
    void OwnerChanged(Zone z, int prev)
    {
        SiloOwnerChanged(z);
        FacilitiesCaptured(z, prev);   // (27.29) its buildings
        if (z.wall != null) { foreach (var P in z.wall.posts) if (P.u) Unman(P.u); RefreshWallLocks(z.wall); }
        z.prodT = RulesOf(z).prodEvery * 0.6f; z.prodI = 0;
        if (z.farm != null)
        {
            foreach (var P in z.farm.posts) if (P.u) Unman(P.u);
            SyncHub(z.farm); RefreshFarmLocks(z.farm);
        }
        if (z.port != null)
        {
            if (z.port.gateU != null && z.port.gateU.alive) { if (z.owner >= 0) z.port.gateU.army = z.owner; else RemoveStructure(z.port.gateU); }
            SyncSeaGate(z.port); SyncSeaTurrets(z.port); RefreshSeaLocks(z.port);
        }
    }

    /// hand a zone to an army outright (scenario set-up and tests): as if it had just been captured
    public void SetOwner(Zone z, int army)
    {
        if (z == null || (z.farm != null && z.farm.dead)) return;
        int prev = z.owner; z.owner = army; z.capP = 0f; z.capF = -1; z.queue.Clear(); TintZone(z);
        OwnerChanged(z, prev);
    }

    void SyncHub(Farm F)
    {
        if (F.dead || F.z.owner < 0) return;
        if (F.hub != null && F.hub.alive) { F.hub.army = F.z.owner; return; }
        var p = V(F.d.hub[0], F.d.hub[1]); p.y = GroundY(p);
        F.hub = SpawnStructure(F.z.owner, p, F.d.hp, F.hubR, $"{F.z.name} hub");
    }

    void SyncSeaGate(Port P)
    {
        var z = P.z;
        if (!z.d.HasSea || P.breached || z.owner < 0) return;
        if (P.gateU != null && P.gateU.alive) { P.gateU.army = z.owner; return; }
        var p = V(z.d.sea.gx, z.d.sea.gz); p.y = WaterLevel + 1.5f;
        P.gateU = SpawnStructure(z.owner, p, SeaGateHp, 7.5f, $"{z.name} sea gate"); if (P.gateU) P.gateU.autoTarget = true;
        SyncSeaTurrets(P);
    }

    /// the sea gate's two guns, on its towers 9 m either side, for whoever holds the port (gone with the gate and with the holder)
    void SyncSeaTurrets(Port P)
    {
        var z = P.z; if (!z.d.HasSea || !R.unit.ContainsKey("bt1")) return;
        bool want = z.owner >= 0 && !P.breached;
        for (int i = 0; i < 2; i++)
        {
            var t = P.turrets[i];
            if (!want) { if (t && t.alive) RemoveStructure(t); P.turrets[i] = null; continue; }
            if (t && t.alive) { t.army = z.owner; continue; }
            float sd = i == 0 ? -1f : 1f, px = -z.d.sea.uz, pz = z.d.sea.ux;
            var pos = V(z.d.sea.gx + px * sd * 9f, z.d.sea.gz + pz * sd * 9f);
            var u = Spawn("bt1", z.owner, pos, Mathf.Atan2(z.d.sea.uz, z.d.sea.ux)); if (u == null) continue;
            u.mountY = WaterLevel + 6.24f; u.ApplyTransform(u.Pos); P.turrets[i] = u;
        }
    }

    void RefreshSeaLocks(Port P)
    {
        if (!P.z.d.HasSea) return;
        int want = P.z.owner < 0 || P.breached ? -1 : P.z.owner;
        if (want == P.lockedFor) return;
        P.lockedFor = want; WGrid.Lock(P.z.d.sea.cells, want); WGrid.Lock(P.z.d.sea.cove, want);
    }

    void RefreshFarmLocks(Farm F)
    {
        int want = F.dead || F.z.owner < 0 ? -1 : F.z.owner;
        if (want == F.lockedFor) return;
        F.lockedFor = want; Grid.Lock(F.d.gate, want);
    }

    /// a building's hit points (no model: the building is part of the map): shot only when ordered, or by splash
    DawgsUnit SpawnStructure(int army, Vector3 pos, float hp, float radius, string name)
    {
        if (!R.unit.TryGetValue("bld", out var def)) return null;
        var go = new GameObject(name); go.transform.SetParent(unitsRoot, false); go.transform.position = pos;
        var u = go.AddComponent<DawgsUnit>(); u.structure = true;
        u.Init(this, nextId++, army, def, 0f);
        u.transform.position = pos;
        u.hp = u.maxHp = hp; u.radius = radius; u.rad = radius;
        units.Add(u);
        return u;
    }
    void RemoveStructure(DawgsUnit u) { if (!u) return; u.alive = false; u.gone = true; }

    /// the still water of every walled port: its basin and slip inside the sea gate (flood-filled on the water grid from the
    /// Shipyard's water, the gate as the wall), for DawgsWater to calm
    public HashSet<int> HarbourCells()
    {
        var all = new HashSet<int>();
        foreach (var z in zones)
        {
            var P = z.port; if (P == null || !P.hasDock || !z.d.HasSea) continue;
            var gate = new HashSet<int>(z.d.sea.cells);
            int s0 = WGrid.CellOf(P.water); if (s0 < 0) continue;
            var seen = new HashSet<int> { s0 }; var q = new Queue<int>(); q.Enqueue(s0); bool leaked = false;
            while (q.Count > 0)
            {
                int c = q.Dequeue(); int ci = c % WGrid.GW, cj = c / WGrid.GW;
                if (Flat(WGrid.Center(c), P.water) > 110f || seen.Count > 4000) { leaked = true; break; }
                foreach (var (di, dj) in new[] { (1, 0), (-1, 0), (0, 1), (0, -1) })
                {
                    int i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= WGrid.GW || j >= WGrid.GH) continue;
                    int k = j * WGrid.GW + i; if (seen.Contains(k)) continue;
                    if (gate.Contains(k)) { seen.Add(k); continue; }   // the gate itself: calm, but not a way out
                    if (!WGrid.Raw(k)) continue;
                    seen.Add(k); q.Enqueue(k);
                }
            }
            if (leaked) { foreach (int c in z.d.sea.cove) all.Add(c); foreach (int c in gate) all.Add(c); }
            else all.UnionWith(seen);
        }
        return all;
    }

    // ================================================================ fighting decks
    void AutoMan()
    {
        foreach (var z in zones)
        {
            int hold = Holder(z); if (hold < 0) continue;
            int manned = 0, cap = CapOf(z);
            foreach (var P in PostsOf(z)) if (P.u != null && P.u.alive && P.u.post == P) manned++;
            foreach (var P in PostsOf(z))
            {
                if (manned >= cap) break;
                if (P.u != null && P.u.alive && P.u.post == P) continue;
                P.u = null;
                DawgsUnit best = null; float bd = 1e9f;
                foreach (var u in units)
                {
                    if (u.army != hold || !u.alive || !u.infantry || !u.Military || u.order != DOrder.Idle || u.post != null || u.form != null || u.waving ||
                        u.guardOf != null || u.Hidden || u.boardTarget != null || u.forced != null || u.hasGround || u.patrol != null || u.job != null) continue;   // (27.29) not someone with orders
                    float dz = Flat(u.Pos, z.pos); if (dz > z.r + 4f) continue;
                    float d = Flat(u.Pos, P.foot); if (d < bd) { bd = d; best = u; }
                }
                if (best != null) { Man(best, P); manned++; }
            }
        }
    }

    void Man(DawgsUnit u, Post P)
    {
        if (u.post != null) Unman(u);
        u.SetIdle(); u.post = P; P.u = u; P.up = false; P.climb = 0f; u.target = null;
    }

    public void Unman(DawgsUnit u)
    {
        var P = u.post; if (P == null) return;
        u.post = null; u.armorK = u.coverK = u.rangeK = 1f;
        if (P.u == u) P.u = null;
        if (P.up || P.climb > 0f) { var f = P.foot; u.transform.position = f.WithY(GroundY(f)); u.anchor = f; }
        P.up = false; P.climb = 0f;
    }

    /// the HUD's Man walls: each selected soldier to the nearest free post (a wall, or a ring farm's deck) of one of your bases close by
    public int ManWalls(List<DawgsUnit> us)
    {
        var inf = Mine(us).Where(u => u.infantry && u.Military && !u.Hidden).ToList(); int n = 0;
        foreach (var u in inf)
        {
            Post best = null; float bd = 140f;
            foreach (var z in zones)
            {
                if (Holder(z) != u.army) continue;
                foreach (var P in PostsOf(z)) { if (P.u != null && P.u.alive && P.u != u) continue; float d = Flat(u.Pos, P.foot); if (d < bd) { bd = d; best = P; } }
            }
            if (best == null) continue;
            u.Release(); u.waving = false; Man(u, best); n++;
        }
        return n;
    }
    public bool CanManWalls(List<DawgsUnit> us) => us.Any(u => u && u.alive && u.army == player && u.infantry) && zones.Any(z => z.owner == player && PostsOf(z).Any());

    // ================================================================ the Shipyard
    public static bool IsShipyardType(string t) => System.Array.IndexOf(ShipyardTypes, t) >= 0;

    /// what this zone's Shipyard builds (the web's ZTYPES[type].naval): ("moo") only a Port has a Shipyard, and it builds all four
    public string[] NavalRoster(Zone z)
    {
        if (z == null || z.port == null || !z.port.hasDock || !IsPortBase(z)) return new string[0];
        return new[] { "boat", "monitor", "bmar", "lcvp" };
    }
    public static bool IsPortBase(Zone z) => z != null && z.d.type == "port";
    public bool HasShipyard(Zone z) => NavalRoster(z).Length > 0;

    public bool CanRecruitAt(Zone z, string type, out string why)
    {
        why = null;
        if (Building && z != null && R.unit.TryGetValue(type, out var bd))
        {   // (27.29) the web game's canRecruit: the base's roster, and a finished building that trains it
            if (bd.builder) { why = "Construction Rovers cannot be crafted. Each base starts with 1 and replaces it 60 s after loss."; return false; }
            if (!CanField(z, type)) { why = $"{z.name} is a {z.d.type}: it can't field {bd.name}s."; return false; }
            var need = FacsFor(type);
            if (need.Count > 0 && !need.Any(k => HasFac(z, k) > 0)) { why = $"Needs a finished {string.Join(" or ", need.Select(k => FacName(k)))} at {z.name}."; return false; }
            if (IsShipyardType(type) && (z.port == null || !z.port.hasDock)) { why = $"{bd.name}: built at a Port's Shipyard."; return false; }
            if (IsHelipadType(type) || IsHangarType(type)) return AirAt(z, type, out why);
            return true;
        }
        if (IsHelipadType(type) || IsHangarType(type)) return AirAt(z, type, out why);
        if (z != null && z.d.type == "airbase" && System.Array.IndexOf(RecruitGroups[1], type) > 0)
        { why = $"{(R.unit.TryGetValue(type, out var md) ? md.name : type)}: an Airbase has no Motor Pool"; return false; }
        // ("moo") a Port has a Barracks and a Shipyard, nothing else (ZTYPES.port.roster: infantry; naval: the four ships)
        if (IsPortBase(z) && System.Array.IndexOf(RecruitGroups[0], type) <= 0 && !IsShipyardType(type))
        { why = $"{(R.unit.TryGetValue(type, out var pd) ? pd.name : type)}: a Port has only a Barracks and a Shipyard"; return false; }
        if (!IsShipyardType(type)) return true;
        if (System.Array.IndexOf(NavalRoster(z), type) >= 0) return true;
        string n = R.unit.TryGetValue(type, out var d) ? d.name : type;
        why = z == null || z.port == null || !z.port.hasDock ? $"{n}: built at a port's Shipyard ({(z != null ? z.name : "this base")} has none)"
            : $"{n}: built at a Port's Shipyard";
        return false;
    }

    /// a ship or Boarding Marines done at the zone's Shipyard: launched into the water (out of the slip in a walled port)
    bool ShipyardBuilt(Zone z, string type)
    {
        var P = z.port; if (P == null || !P.hasDock || !IsShipyardType(type) || !R.unit.TryGetValue(type, out var def)) return false;
        Vector3 e = P.water - P.dock; e.y = 0f; Vector3 dir = e.sqrMagnitude > 1e-4f ? e.normalized : Vector3.right;
        float h = Mathf.Atan2(-dir.z, dir.x);
        DawgsUnit u;
        if (!def.naval)
        {   // Boarding Marines come out of the yard onto the quay
            Grid.asArmy = z.owner;
            var at = Grid.Snap(P.dock + Random.insideUnitSphere.WithY(0f) * 2f, 12);
            var rally = Grid.Snap(at - dir * 6f + Random.insideUnitSphere.WithY(0f) * 3f, 12);
            var squad = new List<DawgsUnit>();
            for (int i = 0; i < (type == "bmar" ? 4 : 1); i++)
            {   // Boarding Marines: four, the first with the shield and the breaching charge
                var s0 = Spawn(type, z.owner, Grid.Snap(at + Random.insideUnitSphere.WithY(0f) * 1.5f, 12), h); if (s0 == null) continue;
                if (type == "bmar" && i == 0) s0.breacher = true;
                squad.Add(s0);
            }
            if (squad.Count == 0) return true;
            u = squad[0]; IssueMove(squad, rally, true);
        }
        else
        {
            WGrid.asArmy = z.owner;
            var from = P.sy ? P.syIn : WGrid.Snap(P.water, 20);
            u = Spawn(type, z.owner, from.WithY(WaterLevel), h); if (u == null) return true;
            var rally = WGrid.Snap(P.water + dir * 10f + Random.insideUnitSphere.WithY(0f) * 4f, 20);
            if (P.sy)
            {   // out of the slip first, straight down it, then on the water grid
                u.launching = true; P.launchU = u;
                var path = new List<Vector3> { P.water };
                var rest = WGrid.FindPath(P.water, rally); if (rest != null) path.AddRange(rest); else path.Add(rally);
                u.OrderPath(path, rally, true);
            }
            else u.OrderPath(WGrid.FindPath(u.Pos, rally) ?? new List<Vector3> { rally }, rally, true);
        }
        if (z.owner == player) Msg($"{u.def.name} ready at {z.name}'s Shipyard.", player);
        return true;
    }

    string AiNavalPick(int me, Zone z)
    {
        var A = armies[me];
        if (units.Count(u => u.alive && u.army == me && u.def.naval) >= 6) return null;
        var opts = NavalRoster(z).Where(t => (t == "boat" || t == "monitor") && HasModel(t, me) && R.unit.TryGetValue(t, out var d) && d.cost <= A.money && d.mp <= A.manpower).ToList();
        return opts.Count == 0 ? null : opts[Random.Range(0, opts.Count)];
    }

    // ================================================================ ships on the water grid
    void NavalMove(List<DawgsUnit> ships, Vector3 to, bool fight)
    {
        if (ships.Count == 0) return;
        WGrid.asArmy = ships[0].army;
        bool land = !WGrid.Raw(WGrid.CellOf(to));
        Vector3 dest = WGrid.Snap(to, 80); dest.y = WaterLevel;
        var slots = new List<Vector3>();
        for (int i = 0; i < ships.Count; i++)
        {
            if (i == 0) { slots.Add(dest); continue; }
            float a = i * 2.4f, r = 7f * Mathf.Sqrt(i);
            slots.Add(WGrid.Snap(dest + new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a)) * r, 10).WithY(WaterLevel));
        }
        var order = ships.OrderBy(u => (u.Pos - dest).sqrMagnitude).ToList();
        for (int i = 0; i < order.Count; i++)
        {
            var u = order[i]; var q = slots[i];
            WGrid.asArmy = u.army;
            var path = u.launching ? new List<Vector3> { q } : WGrid.FindPath(u.Pos, q, 120000) ?? new List<Vector3> { q };
            u.OrderPath(path, q, fight);
            if (u.type == "lcvp" && u.cargo.Count > 0 && land) { u.hasUnload = true; u.unloadAt = to; }
        }
    }

    // ================================================================ landing craft
    public bool IsLandingCraft(DawgsUnit u) => u != null && (u.type == "lcvp" || u.type == "vtol");   // (and the VTOL: both carry infantry)

    /// infantry walk to a landing craft and climb aboard; it comes in to the shore to meet them
    public int OrderBoard(List<DawgsUnit> us, DawgsUnit b)
    {
        if (!IsLandingCraft(b) || !b.alive || b.army != player) return 0;
        int room = CarryOf(b) - Seats(b);   // (27.29) seats count men, not squads
        var inf = new List<DawgsUnit>();
        foreach (var u in Mine(us).Where(u => u.infantry && u.carrier == null && u != b)) { if (Men(u) > room) continue; inf.Add(u); room -= Men(u); }
        foreach (var u in inf) { u.Release(); u.SetIdle(); u.boardTarget = b; }
        if (inf.Count > 0 && b.order == DOrder.Idle && Flat(Centre(inf), b.Pos) > 9f) { b.Release(); if (b.Flier) AirMove(new List<DawgsUnit> { b }, Centre(inf), false); else NavalMove(new List<DawgsUnit> { b }, Centre(inf), false); }
        if (inf.Count > 0) Fx.Marker(b.Pos, GuardCol, 3f);
        return inf.Count;
    }

    public void Board(DawgsUnit u, DawgsUnit b)
    {
        u.boardTarget = null;
        if (Seats(b) + Men(u) > CarryOf(b)) { u.SetIdle(); return; }
        u.SetIdle(); u.carrier = b; b.cargo.Add(u);
        u.selected = false; if (u.ring) u.ring.SetActive(false); selection.Remove(u);
        u.gameObject.SetActive(false);
    }

    /// a loaded landing craft at a shore: everyone off, and on to where they were sent
    public void TryUnload(DawgsUnit b)
    {
        b.hasUnload = false;
        if (b.cargo.Count == 0) return;
        Grid.asArmy = b.army;
        var shore = Grid.Snap(b.Pos, 6);
        if (!Grid.Open(Grid.CellOf(shore)) || Flat(shore, b.Pos) > 13f)
        {
            if (b.army == player) Toast(b.Flier ? "Nowhere to land here" : "The landing craft is too far from the shore to unload", true);
            return;
        }
        if (b.Flier && b.altNow > 1.2f) { b.hasUnload = true; b.landT = time; return; }   // the VTOL sets down first
        var men = b.cargo.Where(c => c).ToList(); b.cargo.Clear();
        Vector3 to = b.unloadAt; if (Flat(to, shore) < 2f || !Grid.Passable(to)) to = shore + (shore - b.Pos).WithY(0f).normalized * 6f;
        foreach (var c in men)
        {
            c.carrier = null; c.gameObject.SetActive(true);
            var p = Grid.Snap((b.Flier ? b.Pos : shore) + Random.insideUnitSphere.WithY(0f) * 2.5f, 6);
            c.transform.position = p.WithY(GroundY(p)); c.anchor = c.transform.position; c.ApplyTransform(c.transform.position);
        }
        IssueMove(men, to, true);
        if (b.army == player) Msg($"{men.Count} troops put ashore.", player);
    }

    /// the HUD's Unload: every selected landing craft puts its troops ashore where it is
    public int OrderUnload(List<DawgsUnit> us)
    {
        int n = 0;
        foreach (var b in Mine(us).Where(u => IsLandingCraft(u) && u.cargo.Count > 0)) { b.unloadAt = b.Pos; TryUnload(b); n++; }
        return n;
    }
}

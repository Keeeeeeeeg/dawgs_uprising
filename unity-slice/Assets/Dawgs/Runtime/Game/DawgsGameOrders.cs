// Dawgs Uprising -> Unity: the web game's other orders and army-wide settings (27.29).
//   Patrol (E)          units walk back and forth between where they are and the spot (Shift-click adds stops to the loop),
//                       fight-moving: they take on anything they meet and carry on.
//   Attack ground       (Ctrl+right-click, or the button then a click) every unit with a ground weapon fires at the spot until
//                       it gets another order or Halt: splash weapons hurt whatever stands there (woods, walls, buildings).
//   Delete (Del)        removes the selected units for good, after asking: they count as lost, and anyone aboard goes too.
//   Air: Auto / Manual  aircraft pick their own targets, or wait for yours.
//   Rally all           one rally point for every base's new troops (a base's own rally point comes first).
//   Garrison            new troops fill their base's garrison before they gather outside.
//   Auto (nukes)        tactical nukes fire on their own at the densest enemy group with none of yours near it.
//   Idle rovers (.)     jumps to your Construction Rovers with nothing to do, one after another.
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using Random = UnityEngine.Random;

public partial class DawgsGame
{
    public readonly Dictionary<int, Vector3> globalRally = new Dictionary<int, Vector3>();
    public readonly HashSet<int> noAutoGarrison = new HashSet<int>();   // armies that turned Garrison off (it starts on)
    public readonly HashSet<int> autoMissile = new HashSet<int>();      // armies whose nukes fire by themselves
    float autoMslT, patrolT;

    /// can it attack ground: a real weapon that hurts something on the ground (not a builder, not an anti-aircraft-only gun)
    public bool AgOK(DawgsUnit u)
    {
        var d = u.def; if (!u.armed || d.builder || d.dmg <= 0f || d.range <= 0f || d.plane || d.weapon == "depth") return false;
        foreach (var t in new[] { "rifle", "mtank", "bld" }) if (R.unit.TryGetValue(t, out var td) && R.Eff(d, td) > 0f) return true;
        return false;
    }
    public bool CanPatrol(DawgsUnit u) => u && u.alive && !u.def.plane && !u.def.builder && !u.def.isStatic && !u.structure;

    /// a shot at a spot on the ground: no one in particular is hit; splash does the work
    public void ShootAt(DawgsUnit u, Vector3 p)
    {
        var C = R.D.combat;
        Vector3 from = u.Muzzle();
        float d = new Vector2(p.x - from.x, p.z - from.z).magnitude;
        var m = Random.insideUnitCircle * (C.missSpread * 0.5f + d * 0.025f);
        Vector3 at = p + new Vector3(m.x, 0f, m.y); at.y = GroundY(at) + 0.1f;
        if (u.rig && u.rig.isActiveAndEnabled) { u.rig.Fire(at); from = u.Muzzle(); }
        string w = u.def.weapon; R.weapon.TryGetValue(w, out var W);
        float flight = W != null && W.speed > 0f ? d / W.speed : 0.05f;
        impacts.Add(new Impact { t = time + flight, shooter = u, target = null, at = at, weapon = w, dmg = u.def.dmg, splash = u.def.splash, hardK = u.def.hardK, army = u.army, shooterDef = u.def });
        bool rocket = w == "rocket" || w == "hrocket" || w == "sam" || w == "aam";
        bool shell = w == "shell" || w == "apshell" || w == "artillery";
        if (rocket || shell) Fx.Projectile(from, at, flight, rocket);
        else Fx.Tracer(from, at, u.infantry ? 0.06f : 0.1f, 0.06f, u.army);
        Fx.Play(DawgsFx.SoundFor(u.type, w), from, rocket || shell ? 0.8f : 0.6f);
    }

    static Vector3 Spread(Vector3 c, int i, float gap)
    {
        if (i == 0) return c; float a = i * 2.4f, r = gap * Mathf.Sqrt(i);
        return c + new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a)) * r;
    }

    /// Patrol: from where each one is to the spot and back, fighting on the way; add: another stop on the loop
    public int OrderPatrol(List<DawgsUnit> us, Vector3 to, bool add)
    {
        var l = us.Where(u => CanPatrol(u) && u.army == player).ToList(); if (l.Count == 0) return 0;
        bool veh = l.Any(u => u.def.isVeh); float gap = veh ? R.D.orders.spacingVeh : R.D.orders.spacingInf;
        for (int i = 0; i < l.Count; i++)
        {
            var u = l[i]; var p = Spread(to, i, gap); p.y = GroundY(p);
            if (add && u.patrol != null && u.patrol.Count < 12) { u.patrol.Add(p); continue; }
            u.Release(); u.job = null; u.building = false; u.hasGround = false; u.waving = false;
            u.patrol = new List<Vector3> { u.Pos, p }; u.patI = 1;
            PatrolLeg(u);
        }
        Fx.Marker(to, new Color(0.42f, 0.84f, 1f));
        return l.Count;
    }
    void PatrolLeg(DawgsUnit u)
    {
        var to = u.patrol[u.patI];
        if (u.Flier) { AirMove(new List<DawgsUnit> { u }, to, true); return; }
        var nav = u.def.naval ? WGrid : Grid; nav.asArmy = u.army;
        u.OrderPath(nav.FindPath(u.Pos, to) ?? new List<Vector3> { to }, to, true);
    }
    void PatrolTick()
    {
        foreach (var u in units)
        {
            if (!u.alive || u.patrol == null || u.patrol.Count < 2 || u.hasGround || u.Guarding || u.order != DOrder.Idle) continue;
            u.patI = (u.patI + 1) % u.patrol.Count; PatrolLeg(u);
        }
    }

    /// Attack ground: every unit that can fires at the spot until it is given another order
    public int OrderGround(List<DawgsUnit> us, Vector3 at)
    {
        int n = 0; at.y = GroundY(at);
        foreach (var u in us)
        {
            if (!u || !u.alive || u.army != player || !AgOK(u)) continue;
            u.Release(); u.job = null; u.building = false; u.patrol = null; u.waving = false;
            u.forced = null; u.target = null; u.SetIdle(); u.hasGround = true; u.groundAt = at; n++;
        }
        if (n > 0) Fx.Marker(at + Vector3.up * 0.2f, new Color(1f, 0.35f, 0.25f), 2.6f, 1f);
        return n;
    }

    /// Delete: gone for good, counted as lost (anyone aboard goes with it)
    public int Scuttle(List<DawgsUnit> us)
    {
        int n = 0;
        foreach (var u in us.ToList()) { if (!u || !u.alive || u.army != player || u.structure) continue; Damage(u, 1e9f, null); n++; }
        return n;
    }

    public void SetAirManual(List<DawgsUnit> us, bool manual)
    {
        foreach (var u in us) if (u && u.alive && u.army == player && u.def.plane) { u.manual = manual; if (manual && u.forced == null) u.target = null; }
    }

    // ---- new troops: the garrison first (Garrison on), then a rally point ----
    public int GarrisonCap(Zone z) => BZT(z)?.garrison ?? 6;
    public int GarrisonCount(Zone z)
    {
        int n = 0;
        foreach (var u in units) if (u.alive && u.army == z.owner && !u.structure && !u.Flier && !u.def.builder && !u.def.naval && Flat(u.Pos, z.pos) <= z.r) n++;
        return n;
    }
    public Vector3? RallyOf(Zone z) => z.rally ?? (globalRally.TryGetValue(z.owner, out var g) ? g : (Vector3?)null);

    // ---- tactical nukes on Auto: the densest enemy group with none of ours near it ----
    void AutoMissileTick(float dt)
    {
        autoMslT -= dt; if (autoMslT > 0f) return; autoMslT = 2f;
        foreach (var army in autoMissile.ToList())
        {
            if (MissileStock(army) <= 0) continue;
            float R2 = MissileSplash; int best = 0; Vector3 at = Vector3.zero;
            var foes = units.Where(u => u.alive && !u.Hidden && !u.Flier && u.army != army && !IsLocals(u.army) && u.army >= 0).ToList();
            foreach (var f in foes)
            {
                int n = 0; foreach (var o in foes) if (Flat(o.Pos, f.Pos) <= R2) n += o.infantry ? 1 : 3;
                if (n <= best) continue;
                if (units.Any(o => o.alive && o.army == army && !o.structure && Flat(o.Pos, f.Pos) <= R2 + 4f)) continue;
                best = n; at = f.Pos;
            }
            if (best < 8) continue;
            if (LaunchMissile(army, at) == null && army == player) Msg("Tactical nuke launched on Auto.", player, true);
        }
    }

    /// your Construction Rovers with nothing to do
    public List<DawgsUnit> IdleRovers(int army) => units.Where(u => u.alive && u.army == army && u.def.builder && u.job == null && u.order == DOrder.Idle && !u.Hidden).ToList();

    void OrdersTick(float dt)
    {
        patrolT -= dt; if (patrolT <= 0f) { patrolT = 0.25f; PatrolTick(); }
        AutoMissileTick(dt);
    }

    /// what each unit is for (the web game's UNIT_ROLE), for the Info card
    public static readonly Dictionary<string, string> UnitRole = new Dictionary<string, string>
    {
        { "rifle", "Cheap, all-round infantry. Holds ground, takes and garrisons bases, and soaks up fire in numbers." },
        { "mg", "Suppressing infantry: a stream of bullets that shreds massed foot soldiers. Little use against armour." },
        { "flagb", "Carries your army's colours. Friendly units near him fire faster and are better armoured; waving the flag speeds up capturing and building." },
        { "sniper", "Long-range marksman. Lies down to shoot and picks off infantry from twice a rifleman's range. Almost harmless to vehicles." },
        { "at", "Anti-armour infantry. Slow rockets that wreck tanks, boats, helicopters and defences, but weak against troops." },
        { "rover", "Construction Rover. One per base (respawns at its base 60 s after loss). Builds fortifications outside your bases. Unarmed." },
        { "tech", "Fast armed pickup. Raids, scouts and chases infantry; flimsy against anything with a cannon." },
        { "ltank", "Fast electric raider drone with twin machine guns. Swarms infantry and light vehicles; outclassed by heavier armour." },
        { "bmar", "Naval assault troops in sealed armour. A shield breacher covers shotgunners, and plants breaching charges on buildings and vehicles." },
        { "mtank", "The main battle tank: quick shells with splash, solid armour and a strong front." },
        { "htank", "Slow, enormous armour with armour-piercing shells. Breaks tank lines and defences; poor against infantry." },
        { "spg", "Self-propelled gun. Deploys to shell targets from beyond most direct-fire ranges. Keep it behind your line." },
        { "how", "Long-range artillery. Huge splash from far away, but it cannot hit anything close and dies quickly if caught." },
        { "heli", "Heavy attack helicopter. Rockets against vehicles and troops from the air; needs anti-air cover against flak and SAMs." },
        { "lheli", "Light helicopter. Fast scout and harasser with a machine gun, best against infantry." },
        { "boat", "Gunboat. Shells coastal targets and other boats from the water." },
        { "monitor", "River monitor. A heavily armoured floating gun platform with very long range against the shore." },
        { "lcvp", "Landing Craft. Carries infantry across the water and puts them ashore where you click, then sails home." },
        { "qaa", "Quad anti-aircraft gun on a truck: shreds helicopters and low planes." },
        { "flak", "Flak gun: bursting shells against aircraft." },
        { "sam", "Surface-to-air missile launcher: long-range homing missiles against aircraft." },
        { "vtol", "VTOL transport. Carries infantry: right-click it with infantry to board, send it and it sets them down." },
        { "airship", "Zeppelin. Slow, tough and high up; one per army at a time." },
        { "intc", "Interceptor. Hunts aircraft; flies home to rearm." },
        { "cas", "Close air support. Strafes ground targets; flies home to rearm." },
        { "bomb", "Strategic bomber. Drops its bombs on what it is sent to attack." },
        { "pillbox", "Pillbox: a concrete machine-gun nest. Holds a line against infantry." },
        { "aagun", "AA Emplacement: anti-aircraft guns dug in round a base." },
        { "flamer", "Flamethrower emplacement: burns infantry that come close." },
    };
}

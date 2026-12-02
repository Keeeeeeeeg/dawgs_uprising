// Dawgs Uprising -> Unity: the browser game's own rules, exported from its BALANCE table (Data/game_data.json):
// unit stats, weapons and the armour model, zone types, capture / economy / start settings, and the map's walk grid.
// DawgsRules wraps them with the game's damage formula (makeCombat in the browser source) so both sides fight alike.
using System;
using System.Collections.Generic;
using UnityEngine;

[Serializable] public class DGUnitDef
{
    public string key, name, hot, weapon, armor;
    public float cost, mp, hp, speed, range, minR, dmg, rof, acc, splash, build, mag, reload, deploy, turret, arm, hardK, vision, minShare;
    public float rad = 0.4f, sight;      // collision radius and how far it spots enemies (the browser's def.rad / def.sight)
    public bool isVeh;
    public float[] burst;
    public bool semi, plane, air, naval, builder, isStatic, @struct, noRecruit, kneel, prone, snipe;
    public int guns;
}
[Serializable] public class DGWeapon { public string key; public float soft, hard, pen, speed; public bool homing, airburst; public string[] modCls; public float[] modVal; }
[Serializable] public class DGArmor { public float minShare; public string[] soft; public string[] cls; public float[] val; }
[Serializable] public class DGZType { public string key, name; public float income, mp; }
[Serializable] public class DGZone { public int id; public string name, type; public float x, z, r, y; public int owner; public bool port;
    public float gate; public string farmSize, farmBio;   // (27.26) a ring farm: its turn (rad, game axes), size (landmark/compact) and biome (temp/desert)
    public DGDock dock; public DGSea sea; public DGGateVis gateVis; public DGSlip slip;   // (27.28) a port: its Shipyard, sea gate and slip boat
    public DGFarm farm2;
    public DGWall wall2;                                                                // (27.28) a walled base's gate, leaf and wall posts
    public float[] silo;                                                                // (27.28) an HQ: where its Nuke Silo goes (game x, z)
    public bool HasWall => wall2 != null && wall2.cells != null && wall2.cells.Length > 0;                                                                // (27.28) a ring farm's breaches, gate cells, hub, pad and decks
    public bool HasDock => dock != null && (dock.x != 0f || dock.z != 0f);
    public bool HasSea => sea != null && sea.cells != null && sea.cells.Length > 0;
    public bool HasGateVis => gateVis != null && gateVis.n > 0;
    public bool HasSlip => slip != null && (slip.x != 0f || slip.z != 0f);
    public bool HasFarm => farm2 != null && farm2.decks != null && farm2.decks.Length > 0; }
// a port's Shipyard (game axes): its plot, the water it launches to (wx, wz) and whether boats are built in a walled port's slip (sy)
[Serializable] public class DGDock { public float x, z, y, ang, wx, wz; public bool sy; }
// its sea gate: where the gate stands, the way out to sea (ux, uz), the water-grid cells of the gate and of the cove behind it
[Serializable] public class DGSea { public float gx, gz, ux, uz; public int[] cells, cove; }
// the gate's doors as the web game draws them: the gate root (game axes), its turn (three.js rotation.y) and the doors' offset along it
[Serializable] public class DGGateVis { public float x, z, ry, off; public int n; }
[Serializable] public class DGSlip { public float x, y, z; }
// a ring farm when it falls: walk-grid cells that open (to openV) or close, the gate road's cells, the hub and capture pad (game x, z),
// the fighting decks [x, z, height, level 0 outer / 1 inner] and its size's hp / rebuild cost / rebuild time / pad radius
[Serializable] public class DGFarm { public int[] open, openV, close, gate; public float[] hub, pad, gd; public DGDeck[] decks; public float hp, cost, time, padR; }
[Serializable] public class DGDeck { public float x, z, h; public int lv; }
// a walled base: the gate road's walk-grid cells (locked to the holder), where the gate stands (gx, gz; ox, oz its middle), its hit
// points, its moving leaf (world triangles, Unity axes, and how far it sinks), the posts on its walls (top x, y, z and the foot of the
// stair up to it) and how many may man them
[Serializable] public class DGWall { public int[] cells; public float gx, gz, ox, oz, hp, drop; public float[] leafPos, leafCol; public DGWallPost[] posts; public int cap; }
[Serializable] public class DGWallPost { public float x, y, z, fx, fz; }
// (27.28) the harbours' working life (DawgsCranes): each quay crane (its spot in game axes, cy its deck, the way it faces out to sea,
// its scale and how many containers stand on its stack), the freighters' sea lanes (game x, z pairs; the zone at each end that
// has a quay, else -1) and the cranes' timing (one container move, moves per ship, how long a ship lies alongside)
[Serializable] public class DGTransit { public DGQuay[] quays; public DGLane[] lanes; public DGQy qy; }
[Serializable] public class DGQuay { public int zid, stack; public float cx, cy, cz, ang, top, scale, bx, bz; }
[Serializable] public class DGLane { public float[] pts; public int qA = -1, qB = -1; }
[Serializable] public class DGQy { public float move = 5f, crates = 3f, dock = 33f, scale = 0.82f; }
[Serializable] public class DGFaction { public string name, @short, css, blurb; }
[Serializable] public class DGGrid { public int GW, GH; public float CELL, X0, Z0, W, H; }
[Serializable] public class DGCapture { public float @base, perUnit, maxUnits, rivalDrain, decay, threatPause, outnumber; }
[Serializable] public class DGEconomy { public float incomeDiv, manpowerDiv; }
[Serializable] public class DGMoney { public float player, ai; }
[Serializable] public class DGStart { public DGMoney money; public float manpower; public string[] squad; public float aiThink, aiWave, aiWaveStagger; }
[Serializable] public class DGCombat { public float acquire, acquireJitter, rofJitterMin, rofJitterSpread, vsVehicleAcc, longRange, longRangeAcc, missSpread, chaseStop, hitRadius, splashFalloff, kiteAt, minRangeBackoff, turretAim; }
// BALANCE.orders: formation spacing, the formation march and personal space
[Serializable] public class DGOrders
{
    public float spacingInf = 2.2f, spacingVeh = 3.4f, sharePath = 25f, formDist = 30f, formReady = 0.85f, formWait = 5f, fileGap = 4.6f, rowGap = 5.5f,
        rankGap = 2.6f, rearGap = 5f, lagSoft = 6f, lagHard = 15f, turnRate = 0.7f, catchUp = 1.35f, pace = 0.92f, infSpace = 1.6f, vehSpace = 0.8f;
    public int formMin = 4, armourFiles = 3;
}
// BALANCE.movement: how each class of unit speeds up, brakes, turns and reverses
[Serializable] public class DGMoveClass { public float acc = 22f, dec = 26f, turn = 11f, rev, revDist, align; }
[Serializable] public class DGMovement { public DGMoveClass inf = new DGMoveClass(), light = new DGMoveClass(), tank = new DGMoveClass(), heavy = new DGMoveClass(); }
// BALANCE.guard (escorting a unit) and BALANCE.retaliate (going after whoever shot you)
[Serializable] public class DGGuard { public float every = 1f, pad = 3f, lead = 1.5f, radius = 45f, leash = 60f, slack = 5f; }
[Serializable] public class DGRetaliate { public float leash = 65f, memory = 8f, idleLeash = 20f; }
[Serializable] public class DGTargeting { public float antiVehOnVeh, antiVehOnInf, gunOnVeh, stickiness, uselessBelow, uselessPenalty; }
[Serializable] public class DGSight { public float min, pad; }
[Serializable] public class DGMapInfo { public string id, name; public int maxPlayers; }   // set on maps exported from the web game
[Serializable] public class DGData
{
    public DGMapInfo map; public DGGrid grid; public string pass, wpass;
    public DGTransit transit;                                                           // (27.28) quay cranes and freighter lanes
    public DGUnitDef[] units; public DGWeapon[] weapons; public DGArmor armor; public DGZType[] ztypes; public DGZone[] zones; public DGFaction[] factions;
    public DGCapture capture; public DGEconomy economy; public DGStart start; public DGCombat combat; public DGTargeting targeting; public DGSight sight;
    public DGOrders orders = new DGOrders(); public DGMovement movement = new DGMovement(); public DGGuard guard = new DGGuard(); public DGRetaliate retaliate = new DGRetaliate();
}

public class DawgsRules
{
    public readonly DGData D;
    public readonly Dictionary<string, DGUnitDef> unit = new Dictionary<string, DGUnitDef>();
    public readonly Dictionary<string, DGWeapon> weapon = new Dictionary<string, DGWeapon>();
    public readonly Dictionary<string, DGZType> ztype = new Dictionary<string, DGZType>();
    readonly Dictionary<string, float> classArmor = new Dictionary<string, float>();
    readonly HashSet<string> soft = new HashSet<string>();

    public DawgsRules(string json)
    {
        D = JsonUtility.FromJson<DGData>(json);
        foreach (var u in D.units) { if (u.burst == null) u.burst = new float[0]; unit[u.key] = u; }
        foreach (var w in D.weapons) weapon[w.key] = w;
        foreach (var z in D.ztypes) ztype[z.key] = z;
        for (int i = 0; i < D.armor.cls.Length; i++) classArmor[D.armor.cls[i]] = D.armor.val[i];
        foreach (var s in D.armor.soft) soft.Add(s);
    }

    /// the browser's moveClass(): infantry; light (technicals, light tanks, anti-air); tank (medium tanks, SPGs, howitzers); heavy
    public DGMoveClass MoveClass(DGUnitDef d) =>
        d.armor == "inf" ? D.movement.inf : d.armor == "hvy" ? D.movement.heavy : d.key == "mtank" || d.key == "spg" || d.key == "how" ? D.movement.tank : D.movement.light;
    /// the browser's formRole(): where a unit marches in a formation
    public static int FormRole(DGUnitDef d) =>
        d.builder || d.weapon == "artillery" || (d.deploy > 0f && !d.kneel) || d.weapon == "flak" || d.weapon == "sam" || d.key == "qaa" ? 2 : d.armor == "inf" ? 1 : 0;   // 0 armour, 1 infantry, 2 rear

    public bool IsSoft(DGUnitDef d) => soft.Contains(d.armor);
    public float ArmorOf(DGUnitDef d) => Mathf.Max(0f, d.arm >= 0 ? d.arm : classArmor.TryGetValue(d.armor, out var a) ? a : 0f);
    public bool IsInfantry(DGUnitDef d) => d.armor == "inf";
    public bool IsGround(DGUnitDef d) => !d.plane && !d.air && !d.naval && d.armor != "air" && d.armor != "plane" && d.armor != "hair" && d.armor != "ship" && d.armor != "boat";

    static float Mod(DGWeapon W, string cls)
    {
        if (W.modCls != null) for (int i = 0; i < W.modCls.Length; i++) if (W.modCls[i] == cls) return Mathf.Max(0f, W.modVal[i]);
        return 1f;
    }

    /// the browser's COMBAT.hit: damage one round of `wpn` does to a unit of type `tgt`
    public float Hit(string wpn, float dmg, DGUnitDef tgt)
    {
        if (!weapon.TryGetValue(wpn, out var W) || tgt == null || dmg <= 0f) return 0f;
        float mod = Mod(W, tgt.armor); if (mod <= 0f) return 0f;
        float atk = dmg * Mathf.Max(0f, IsSoft(tgt) ? W.soft : W.hard); if (atk <= 0f) return 0f;
        float ea = Mathf.Max(0f, ArmorOf(tgt) - Mathf.Max(0f, W.pen));
        float share = Mathf.Clamp01(tgt.minShare >= 0 ? tgt.minShare : D.armor.minShare);
        return Mathf.Max(atk * share, atk - ea) * mod;
    }

    /// share of a weapon's nominal damage that reaches this target (target choice; 0 = cannot hurt it)
    public float Eff(DGUnitDef shooter, DGUnitDef tgt)
    {
        float d = Mathf.Max(1e-6f, shooter.dmg);
        float e = Hit(shooter.weapon, d, tgt) / d;
        if (!IsSoft(tgt)) e *= shooter.hardK;
        return e;
    }
}

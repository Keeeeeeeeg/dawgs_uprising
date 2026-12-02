// Dawgs Uprising -> Unity: aircraft (27.28), on top of DawgsGame and DawgsUnit:
//   Helipad (an HQ or a Fortress)  Light and Heavy Helicopters, the VTOL transport and the Zeppelin: they rise off the base and fly
//                                  straight to where they are sent at their cruise height (BALANCE.flight.heliAlt 7.5 m; the
//                                  Zeppelin higher), hover and fight there.
//   Hangar (an Airbase)            Interceptors, Close Air Support and Strategic Bombers: they never stop in the air, circle where
//                                  they are sent (planeAlt 16 m), fight from the air, and fly home to their airbase to land and
//                                  rearm when their ammunition runs out or their sortie time is up (ammo, sortie, rearm).
//                                  A bomber drops its bombs on what it is sent to attack.
//   VTOL                           carries 8 infantry like a Landing Craft: right-click it with infantry selected and it sets down
//                                  for them; send it to a spot and it lands there and puts them down (or press Unload).
// Anti-aircraft guns, SAMs, interceptors and the gunboat's gun hit them by the web game's armour table (DawgsRules.Eff);
// ground weapons' blast does not reach them.
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using Random = UnityEngine.Random;

public partial class DawgsGame
{
    static readonly string[] HelipadTypes = { "lheli", "heli", "vtol", "airship" }, HangarTypes = { "intc", "cas", "bomb" };
    public const float HeliAlt = 7.5f, PlaneAlt = 16f, ShipAlt = 24f;

    public static bool IsHelipadType(string t) => System.Array.IndexOf(HelipadTypes, t) >= 0;
    public static bool IsHangarType(string t) => System.Array.IndexOf(HangarTypes, t) >= 0;

    /// can this zone build this aircraft (an HQ or Fortress has a Helipad; an Airbase a Hangar)?
    bool AirAt(Zone z, string type, out string why)
    {
        why = null; string n = R.unit.TryGetValue(type, out var d) ? d.name : type;
        if (IsHelipadType(type)) { if (z != null && (z.d.type == "hq" || z.d.type == "fortress" || z.d.type == "airbase")) return true; why = $"{n}: built at a Helipad (an HQ, a Fortress or an Airbase)"; return false; }
        if (IsHangarType(type)) { if (z != null && z.d.type == "airbase") return true; why = $"{n}: built at an Airbase's Hangar"; return false; }
        return true;
    }

    /// a new aircraft: it rises off its base (planes take off along the runway's direction)
    void AirBorn(DawgsUnit u, Zone z)
    {
        u.home = z; u.altNow = 0.5f;
        if (u.def.plane) { u.ammo = AmmoOf(u.def); u.anchor = z.pos; }
    }
    public static int AmmoOf(DGUnitDef d) => d.key == "intc" ? 14 : d.key == "cas" ? 4 : d.key == "bomb" ? 8 : d.key == "pbomb" ? 2 : 10;
    public static float SortieOf(DGUnitDef d) => d.key == "intc" ? 100f : d.key == "cas" ? 85f : 150f;
    public static float RearmOf(DGUnitDef d) => d.key == "intc" ? 16f : d.key == "cas" ? 24f : d.key == "bomb" ? 55f : 40f;
    public static float TurnOf(DGUnitDef d) => d.key == "intc" ? 2.2f : d.key == "cas" ? 1.6f : d.key == "bomb" ? 0.9f : 1.3f;

    /// aircraft to a point: straight there (no grid in the air), spread out a little
    void AirMove(List<DawgsUnit> us, Vector3 to, bool fight)
    {
        for (int i = 0; i < us.Count; i++)
        {
            var u = us[i];
            float a = i * 2.4f, r = i == 0 ? 0f : (u.def.plane ? 10f : 5f) * Mathf.Sqrt(i);
            var q = to + new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a)) * r;
            u.OrderPath(new List<Vector3> { q }, q, fight);
            if (u.def.plane) u.anchor = q;
            if (u.type == "vtol" && u.cargo.Count > 0 && Grid.Raw(Grid.CellOf(to))) { u.hasUnload = true; u.unloadAt = to; }
        }
    }

    /// a bomber over its mark: the bomb falls a second later onto the ground under it
    public void DropBomb(DawgsUnit u, DawgsUnit tgt)
    {
        var at = u.Pos; at.y = GroundY(at) + 0.1f;
        impacts.Add(new Impact { t = time + 1.0f, shooter = u, target = tgt != null && Flat(tgt.Pos, at) < 2.5f ? tgt : null, at = at, weapon = "bomb", dmg = u.def.dmg, splash = u.def.splash, hardK = u.def.hardK, army = u.army, shooterDef = u.def });
        Fx.Play("boom", u.Pos, 0.4f);
    }

    /// where a plane goes home to: its own airbase, else the nearest one its army holds
    public Zone PlaneBase(DawgsUnit u)
    {
        if (u.home != null && u.home.owner == u.army && u.home.d.type == "airbase") return u.home;
        Zone best = null; float bd = 1e9f;
        foreach (var z in zones) if (z.owner == u.army && z.d.type == "airbase") { float d = Flat(z.pos, u.Pos); if (d < bd) { bd = d; best = z; } }
        return best;
    }

    /// the Boarding Marines' breacher sets his charge on a building: it blows 2.2 s later (BALANCE bcharge: 160)
    public void PlantCharge(DawgsUnit u, DawgsUnit tgt)
    {
        impacts.Add(new Impact { t = time + 2.2f, shooter = u, target = tgt, at = tgt.Pos, weapon = R.weapon.ContainsKey("charge") ? "charge" : "shell", dmg = 160f, splash = 3f, hardK = 1f, army = u.army, shooterDef = u.def });
        Fx.Play("pop", u.Pos, 0.5f);
        if (u.army == player) Msg("Breaching charge set!", player);
    }

    /// a gunboat's depth charge onto a boat alongside (55, 3 m)
    public void DepthCharge(DawgsUnit u, DawgsUnit o)
    {
        impacts.Add(new Impact { t = time + 0.9f, shooter = u, target = Random.value < 0.85f ? o : null, at = o.Pos, weapon = "shell", dmg = 55f, splash = 3f, hardK = 1f, army = u.army, shooterDef = u.def });
    }

    /// AI: now and then a helicopter at a base that can build one
    string AiAirPick(int me, Zone z)
    {
        var A = armies[me];
        if (units.Count(u => u.alive && u.army == me && u.Flier) >= 4) return null;
        var opts = new[] { "lheli", "heli", "intc", "cas" }.Where(t => AirAt(z, t, out _) && HasModel(t, me) && R.unit.TryGetValue(t, out var d) && d.cost <= A.money && d.mp <= A.manpower).ToList();
        return opts.Count == 0 ? null : opts[Random.Range(0, opts.Count)];
    }
}

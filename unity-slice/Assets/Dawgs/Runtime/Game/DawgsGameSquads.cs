// Dawgs Uprising -> Unity: squads (27.29, the web game's BALANCE.squads: sqDrop / sqCan / reinforce / squadTick). Infantry come
// as squads: a Rifle Squad (four riflemen), a Machine Gun Team (gunner, loader, tripod man), a Rocket Team (rocketeer and
// loader), a Sniper Team (sniper and spotter) and a Colour Party (bearer and officer). One unit, one shared health: men drop as
// it falls past each step. A Rifle Squad fires as fast as its men can; a loader speeds the reload of the gun he feeds; a
// spotter lets the sniper see further and hit more often. Reinforce: a damaged squad near one of your bases, out of the
// fight, takes on new men, one at a time, for 60% of a man's price each. Seats aboard count men, not squads.
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

public partial class DawgsGame
{
    public class Reinf { public int n; public float t, paid; }
    DGSquads SQ => Building ? BR.squads : null;
    float squadT;

    /// a soldier's model on its own (a squad's other men): the unit's prefab without a unit on it
    public GameObject ModelFor(string type, int army, int seed)
    {
        int fac = armies[army].faction;
        var lp = Lib ? Lib.Prefab(type, fac, seed, armies[army].locals) : null;
        GameObject go = null;
        if (lp) go = Instantiate(lp, unitsRoot);
        else if (prefabOf.TryGetValue($"u_{type}_{Model(army)}", out var pf)) go = Instantiate(pf, unitsRoot);
        if (!go) return null;
        var um = go.GetComponent<DawgsUnitModel>(); if (um && Lib) um.SetArmy(Lib.TeamColor(fac), Lib.Flag(fac));
        foreach (var c in go.GetComponentsInChildren<Collider>()) Destroy(c);
        return go;
    }

    /// men a unit has (1 for anything that isn't a squad)
    public static int Men(DawgsUnit u) => u && u.def.sq != null ? Mathf.Max(1, u.sqN) : 1;
    public int Seats(DawgsUnit carrier) => carrier.cargo.Sum(p => Men(p));
    float SqStep(DawgsUnit u) => u.maxHp / Mathf.Max(1, u.def.sqN);
    public bool SqHas(DawgsUnit u, string role) => u.sqM != null && u.sqM.Contains(role);

    /// how many of its men fire (a Rifle Squad: all of them; the rest: one gun)
    public float SqFire(DawgsUnit u)
    {
        var c = u.def.sq; if (c == null || !c.fire) return 1f;
        if (c.shoot != null && c.shoot.Length > 0 && u.sqM != null) return Mathf.Max(1, u.sqM.Count(r => c.shoot.Contains(r)));
        return Mathf.Max(1, u.sqN);
    }
    public float SqReloadK(DawgsUnit u) { var c = u.def.sq; return c != null && c.reloadK > 0f && SqHas(u, "loader") ? c.reloadK : 1f; }
    public float SqAccK(DawgsUnit u) { var c = u.def.sq; return c != null && c.accK > 0f && SqHas(u, "spotter") ? c.accK : 1f; }
    public float SqSightK(DawgsUnit u) { var c = u.def.sq; return c != null && c.sightK > 0f && SqHas(u, "spotter") ? c.sightK : 1f; }

    /// a new squad: its men and their models
    void SquadSpawned(DawgsUnit u)
    {
        if (u.def.sq == null) return;
        u.sqN = u.def.sqN; u.sqM = new List<string>(u.def.sq.mem);
        var s = u.gameObject.AddComponent<DawgsSquad>(); s.Init(this, u); u.squad = s;
    }
    /// men drop as the shared health falls past each step
    void SquadDrop(DawgsUnit u)
    {
        if (u.def.sq == null || !u.alive) return;
        int n = Mathf.Max(1, Mathf.CeilToInt(u.hp / SqStep(u) - 1e-4f));
        if (n >= u.sqN) return;
        var c = u.def.sq; int lost = u.sqN - n;
        for (int i = 0; i < lost && u.sqM.Count > 1; i++)
        {
            int k = Random.Range(1, u.sqM.Count);   // the leader's model is the unit: one of the others falls (the next man takes up his weapon)
            string role = u.sqM[k]; u.sqM.RemoveAt(k); if (u.squad) u.squad.Lose(role);
        }
        if (!u.sqM.Contains(c.mem[0]) && u.sqM.Count > 0) u.sqM[0] = c.mem[0];
        u.sqN = n; u.reinf = null;
    }

    // ---- reinforcing ----
    Zone SqBase(DawgsUnit u)
    {
        float pad = SQ?.reinforce != null ? SQ.reinforce.pad : 8f;
        foreach (var z in zones) if (z.owner == u.army && !IsFarm(z) && Flat(z.pos, u.Pos) < z.r + pad) return z;
        return null;
    }
    /// why it can't reinforce now (null: it can)
    public string SqCan(DawgsUnit u)
    {
        if (!u || !u.alive || u.def.sq == null || u.sqN >= u.def.sqN || u.carrier != null) return "full";
        if (time - u.hitT < (SQ?.reinforce?.quiet ?? 5f)) return "fight";
        if (SqBase(u) == null) return "far";
        return null;
    }
    public int SqCost(DawgsUnit u) => u.def.sq == null ? 0 : Mathf.RoundToInt(u.def.one * (SQ?.reinforce?.costK ?? 0.6f) * (u.def.sqN - u.sqN));
    public string Reinforce(int army, List<DawgsUnit> us, out int n, out int cost)
    {
        n = 0; cost = 0; var R2 = SQ?.reinforce; if (R2 == null) return "No squads in this battle.";
        foreach (var u in us)
        {
            if (!u || u.army != army || u.reinf != null || SqCan(u) != null) continue;
            int c = SqCost(u); if (armies[army].money < c) return $"Not enough money (${c}).";
            armies[army].money -= c; cost += c; u.reinf = new Reinf { n = u.def.sqN - u.sqN, t = R2.t, paid = c }; n++;
        }
        return n > 0 ? null : "Only damaged squads near one of your bases, out of the fight, can reinforce.";
    }

    void SquadTick(float dt)
    {
        if (SQ == null) return;
        squadT -= dt; if (squadT > 0f) return; float st = 0.25f - squadT; squadT = 0.25f;
        var R2 = SQ.reinforce;
        foreach (var u in units)
        {
            if (!u.alive || u.def.sq == null) continue;
            float step = SqStep(u);
            if (u.hp > u.sqN * step) u.hp = u.sqN * step;   // healing tops up the men still standing, never a dead one
            // the AI tops its squads up when it can spare the money
            if (u.reinf == null && u.army != player && !IsLocals(u.army) && u.sqN < u.def.sqN && (u.id + Mathf.FloorToInt(time * 4f)) % 8 == 0 &&
                SqCan(u) == null && armies[u.army].money > SqCost(u) + R2.aiSpare)
                Reinforce(u.army, new List<DawgsUnit> { u }, out _, out _);
            var r = u.reinf; if (r == null) continue;
            if (time - u.hitT < 1f || SqBase(u) == null) { u.reinf = null; if (u.army == player) Msg($"{u.def.name}: reinforcements turned back.", player, true); continue; }   // under fire or out of reach: the men still to come are lost
            r.t -= st; if (r.t > 0f) continue;
            u.sqN++; u.hp = Mathf.Min(u.maxHp, u.hp + step); r.n--;
            var need = new List<string>(u.def.sq.mem); foreach (var q in u.sqM) need.Remove(q);
            string role = need.Count > 0 ? need[0] : u.def.sq.mem[0]; u.sqM.Add(role); if (u.squad) u.squad.Add(role);
            if (r.n <= 0 || u.sqN >= u.def.sqN) u.reinf = null; else r.t = R2.t;
        }
    }
}

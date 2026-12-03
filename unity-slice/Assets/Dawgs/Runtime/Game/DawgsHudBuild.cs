// Dawgs Uprising -> Unity: the base-building cards (27.29), as in the web game's command card.
//   no units selected   RECRUIT (train units at the base shown), BUILD (Military and Economic buildings: each one's price and
//                       how many the base has of its limit; click to buy, it puts itself up) and BASE (Garrison Drill, the
//                       hospital, the rally point for new troops). ‹ › picks the base, or click inside one of yours.
//   Construction Rovers CONSTRUCT: the fortifications (Pillbox, Watchtower, Radar Station, Flamethrower, AA Emplacement). Pick
//                       one and a hologram follows the mouse inside the base's dashed build ring: green where it can go,
//                       red where it can't; click to mark the site and the rovers go and build it (Shift: place more).
//                       Right-click a site with rovers selected to help build it.
//   click a building    its Building card: level, state and hit points, what it trains (click to train there), Upgrade
//                       and Demolish.
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

public partial class DawgsHud
{
    DawgsGame.Plot inspectPlot;
    readonly List<(VisualElement b, DawgsIcon ic, Func<string> why, Label sub, Func<string> subText)> actBtns =
        new List<(VisualElement, DawgsIcon, Func<string>, Label, Func<string>)>();

    public void InspectPlot(DawgsGame.Plot p) { inspectPlot = p; inspectZone = null; cardSig = ""; }
    bool HasRovers => cmd.OwnSelection && game.selection.Any(u => u && u.alive && u.def.builder);

    /// what the build cards show changes when a building goes up, finishes, levels up or falls
    string BuildSig(DawgsGame.Zone dz, string mode)
    {
        if (!game.Building) return "";
        if (mode == "plot" && inspectPlot != null) { var f = inspectPlot.fac; return $"|P{inspectPlot.i}|{f?.state}|{f?.level}|{inspectPlot.z.owner}"; }
        if (mode == "construct") { var z = game.RoverBase(game.selection.Where(u => u && u.def.builder)); return $"|C{z?.name}"; }
        if (dz == null || (mode != "build" && mode != "base" && mode != "recruit")) return "";
        return "|B" + string.Join(",", dz.plots.Select(p => p.fac != null ? p.fac.type[0] + p.fac.state.Substring(0, 1) + p.fac.level : ""))
            + $"|{dz.drill}|{dz.hosp}|{dz.drillUp != null}|{dz.hospUp != null}|{dz.rally.HasValue}";
    }

    /// a card button that is always there: greyed out (and saying why when clicked) while it can't be done
    void ActButton(string name, Func<string> sub, DawgsIcon.Kind kind, Func<string> why, Action click)
    {
        var b = E("cb", cardGrid);
        var ic = new DawgsIcon(kind); b.Add(ic);
        L(name, "cb-n", b, F.Display);
        var s = L(sub != null ? sub() : "", "cb-k", b, F.Mono);
        foreach (var c in b.Children()) c.pickingMode = PickingMode.Ignore;
        Btn(b, _ => { string w = why(); if (w != null) Toast(w, true); else click(); cardSig = ""; });
        actBtns.Add((b, ic, why, s, sub));
    }
    void UpdateActButtons()
    {
        foreach (var (b, ic, why, sub, subText) in actBtns)
        {
            bool off = why() != null; b.EnableInClassList("off", off); ic.SetColor(off ? Dim : Militia);
            if (subText != null) { string t = subText(); if (sub.text != t) sub.text = t; }
        }
    }

    void DeployPicker(DawgsGame.Zone dz, string label)
    {
        if (cardTop != null) cardTop.RemoveFromHierarchy();
        cardTop = E("card-top", cardTabs);
        L(label, "card-top-l", cardTop, F.Display);
        Btn(L("‹", "arrow-btn", cardTop, F.Display), _ => { deployIdx--; cardSig = ""; });
        L(dz != null ? dz.name : "No base", "card-top-b", cardTop, F.Display);
        Btn(L("›", "arrow-btn", cardTop, F.Display), _ => { deployIdx++; cardSig = ""; });
    }

    static string Roman(int l) => l >= 3 ? "III" : l == 2 ? "II" : "I";
    string PlotLabel(DawgsGame.Plot p)
    {
        var f = p.fac; string n = game.FacName(f.type, true) + (f.level > 1 ? " " + Roman(f.level) : "");
        if (f.state == "building") return $"{n} {Mathf.FloorToInt(f.t / Mathf.Max(0.01f, f.T) * 100f)}%{(!f.selfBuild && f.crew == 0 ? " (no rover)" : "")}";
        if (f.state == "upgrading") return $"{n} upgrading {Mathf.FloorToInt(f.t / Mathf.Max(0.01f, f.T) * 100f)}%";
        return n;
    }

    // ---------------------------------------------------------------- BUILD
    void BuildBuild(DawgsGame.Zone dz)
    {
        DeployPicker(dz, "BUILD AT");
        if (dz == null) return;
        if (DawgsGame.IsFarm(dz)) return;
        foreach (var D in game.BR.facs)
        {
            if (D.slot != "mil" && D.slot != "eco") continue;
            if (!game.FacAllowed(dz, D.key)) continue;
            string type = D.key; var z = dz;
            ActButton(game.FacName(type, true), () => $"${D.cost:0} · {game.FacCount(z, type)}/{game.FacCap(z, type)}", D.slot == "mil" ? DawgsIcon.Kind.Build : DawgsIcon.Kind.Upgrade,
                () => game.CanBuyFac(game.player, z, type), () => game.BuyFac(game.player, z, type));
        }
    }
    string BuildHint(DawgsGame.Zone dz)
    {
        if (dz == null) return "You hold no bases.";
        if (DawgsGame.IsFarm(dz)) return $"{dz.name} is a farm: nothing can be built on its rings.";
        var have = dz.plots.Where(p => p.fac != null && p.kind != "fort").Select(PlotLabel).ToList();
        int forts = game.FortCount(dz);
        var y = game.ZoneYield(dz);
        return (have.Count > 0 ? $"{dz.name}: {string.Join(", ", have)}." : $"{dz.name} has no buildings yet.")
            + $" Fortifications {forts}/{dz.budget} (Construction Rovers build them). Yield ${y.inc:0.#} and {y.mp:0.#} manpower a tick."
            + (dz.contested ? " Building paused: the base is under attack." : "");
    }

    // ---------------------------------------------------------------- BASE
    void BuildBase(DawgsGame.Zone dz)
    {
        DeployPicker(dz, "BASE");
        if (dz == null || DawgsGame.IsFarm(dz)) return;
        var z = dz;
        ActButton(z.drill >= 3 ? "Drill III" : $"Drill {Roman(z.drill + 1)}", () => z.drillUp != null ? $"{Mathf.FloorToInt(z.drillUp.t / z.drillUp.T * 100f)}%" : z.drill >= 3 ? "max" : $"${game.DrillCost(z)}",
            DawgsIcon.Kind.Drill, () => game.CanDrill(game.player, z), () => game.Drill(game.player, z));
        int hn = Mathf.Min(3, z.hosp + 1);
        ActButton(z.hosp >= game.HospMax(z) ? DawgsGame.HospNames[Mathf.Max(1, z.hosp)] : DawgsGame.HospNames[hn], () => z.hospUp != null ? $"{Mathf.FloorToInt(z.hospUp.t / z.hospUp.T * 100f)}%" : z.hosp >= game.HospMax(z) ? "max" : $"${game.HospCost(z)}",
            DawgsIcon.Kind.Hospital, () => game.CanHosp(game.player, z), () => game.Hospital(game.player, z));
        ActButton("Set rally", () => z.rally.HasValue ? "set" : "", DawgsIcon.Kind.Rally, () => z.owner == game.player ? null : "Not your base.", () => cmd.ArmRally(z));
        ActButton("Clear rally", null, DawgsIcon.Kind.Demolish, () => z.rally.HasValue ? null : "No rally point set.", () => { z.rally = null; Toast($"{z.name}: new troops gather at the base"); });
        // (27.29) the rest of the web game's Base tab
        ActButton("All here", null, DawgsIcon.Kind.Rally, () => z.rally.HasValue ? null : "Set this base's rally point first.", () => { game.globalRally[game.player] = z.rally.Value; Toast("Every base sends its new troops to this rally point"); });
        ActButton("Recall garrison", () => { int n = game.GarrisonAway(z).Count; return n > 0 ? $"{n} away" : "all home"; }, DawgsIcon.Kind.Guard,
            () => game.GarrisonAway(z).Count > 0 ? null : "All its troops are home.", () => { int n = game.Recall(game.player, z); Toast($"{n} soldier{(n == 1 ? "" : "s")} marching back to {z.name}"); });
        ActButton("Zoom in", null, DawgsIcon.Kind.Fight, () => null, () => cmd.ZoomTo(z.pos));
        ActButton("Rename", null, DawgsIcon.Kind.Flag, () => z.owner == game.player ? null : "Not your base.", () => OpenRename(z));
        if (z.d.type == "fortress" && game.X(z).pits != null && game.X(z).pits.Length > 0)
            for (int i = 0; i < Mathf.Min(2, game.X(z).pits.Length); i++)
            {
                int k = i;
                ActButton($"Battery gun {k + 1}", () => { var b = game.X(z).battery[k]; return b == null ? $"${game.BR.battery.cost:0}" : b.u && b.u.alive ? "ready" : z.contested ? "on hold" : $"{Mathf.CeilToInt(b.T - b.t)}s"; },
                    DawgsIcon.Kind.Nuke, () => game.CanBattery(game.player, z, k), () => game.Battery(game.player, z, k));
            }
        if (game.X(z).air)
            ActButton("Apron", () => { var e = game.X(z); var A = game.BR.apron; return e.apronUp != null ? $"{Mathf.FloorToInt(e.apronUp.t / e.apronUp.T * 100f)}%" : e.apron >= A.cost.Length ? $"{game.Stands(z)} stands" : $"${A.cost[e.apron]:0} · {A.stands[e.apron + 1]}"; },
                DawgsIcon.Kind.Build, () => game.CanApron(game.player, z), () => game.Apron(game.player, z));
    }
    string BaseHint(DawgsGame.Zone dz)
    {
        if (dz == null) return "You hold no bases.";
        if (DawgsGame.IsFarm(dz)) return $"{dz.name} is a farm.";
        string drill = dz.drillUp != null ? $"Garrison Drill {Roman(dz.drill + 1)} under way ({Mathf.CeilToInt(dz.drillUp.T - dz.drillUp.t)}s)."
            : dz.drill >= 3 ? "Garrison Drill III: its own troops come fast." : $"Garrison Drill {Roman(dz.drill)}: drill harder and the base raises its own troops faster.";
        string hosp = dz.hospUp != null ? $"{DawgsGame.HospNames[dz.hospUp.lvl]} going up ({Mathf.CeilToInt(dz.hospUp.T - dz.hospUp.t)}s)."
            : dz.hosp > 0 ? $"{DawgsGame.HospNames[dz.hosp]}: wounded troops in the base heal x{game.HospK(dz):0}." : "No hospital: troops in the base heal slowly.";
        var X = game.X(dz); int tn = X.turrets.Count(u => u && u.alive);
        string tur = X.m2 != null && X.m2.Length > 0 ? (tn > 0 ? $" {tn} turret{(tn == 1 ? "" : "s")} on the walls (click one to specialise it)." : " Garrison Drill II arms its walls with turrets.") : "";
        string apr = X.air ? $" Apron: {game.Stands(dz)} rearm stands." : "";
        return $"{drill} {hosp}{tur}{apr} " + (dz.rally.HasValue ? "New troops gather at the rally point." : "Set a rally point and new troops walk there.");
    }

    // ---------------------------------------------------------------- CONSTRUCT (rovers)
    void BuildConstruct()
    {
        var rov = game.selection.Where(u => u && u.alive && u.def.builder).ToList();
        var z = game.RoverBase(rov);
        if (cardTop != null) cardTop.RemoveFromHierarchy();
        cardTop = E("card-top", cardTabs); L("FORTIFY", "card-top-l", cardTop, F.Display); L(z != null ? z.name : "No base", "card-top-b", cardTop, F.Display);
        if (z == null) return;
        foreach (var D in game.BR.facs)
        {
            if (D.slot != "fort" || !game.FacAllowed(z, D.key)) continue;
            string type = D.key;
            ActButton(game.FacName(type, true), () => $"${D.cost:0}", DawgsIcon.Kind.Fort,
                () => game.CanPlaceType(game.player, game.RoverBase(game.selection.Where(u => u && u.def.builder)), type), () => cmd.ArmBuild(type));
        }
    }
    string ConstructHint()
    {
        var rov = game.selection.Where(u => u && u.alive && u.def.builder).ToList();
        var z = game.RoverBase(rov);
        if (z == null) return "Construction Rovers build fortifications round a base you own.";
        if (cmd.armed == DawgsCommand.Armed.Build) return $"{game.FacName(cmd.buildType)}: click inside {z.name}'s dashed ring to mark the site (Shift: place more, Esc cancels).";
        var site = z.plots.FirstOrDefault(p => p.fac != null && p.fac.state == "building" && !p.fac.selfBuild);
        return $"{z.name}: fortifications {game.FortCount(z)}/{z.budget}. Pick one, then click where it goes outside the walls."
            + (site != null ? $" Right-click a site to help build it ({PlotLabel(site)})." : "") + " More rovers build faster.";
    }

    // ---------------------------------------------------------------- a building's card
    void BuildPlotCard(DawgsGame.Plot p)
    {
        var f = p.fac; var D = p.D;
        var tag = E("hi-tag ally", cardTabs);
        L($"{(D.slot == "mil" ? "MILITARY" : D.slot == "eco" ? "ECONOMIC" : "FORTIFICATION")} · {D.name.ToUpperInvariant()}{(f.level > 1 ? " " + Roman(f.level) : "")} · {p.z.name.ToUpperInvariant()}", "hi-tag-t", tag, F.Display);
        Btn(L("×", "arrow-btn", cardTabs, F.Display), _ => { inspectPlot = null; cardSig = ""; });
        var pl = p;
        if (f.state == "ready")
            ActButton(f.level >= DawgsGame.MaxLevel(f.type) ? "Upgraded" : $"Upgrade {Roman(f.level + 1)}", () => f.level >= DawgsGame.MaxLevel(f.type) ? "max" : $"${game.UpgradeCost(pl)}",
                DawgsIcon.Kind.Upgrade, () => game.CanUpgrade(game.player, pl), () => game.Upgrade(game.player, pl));
        ActButton("Demolish", () => $"+${Mathf.RoundToInt(D.cost * (f.state == "building" ? game.BR.demolishRefund.building : game.BR.demolishRefund.built))}", DawgsIcon.Kind.Demolish,
            () => pl.z.owner == game.player ? null : "Not yours.", () => { int r = game.Demolish(game.player, pl); if (r >= 0) Toast($"{D.name} demolished (+${r})"); inspectPlot = null; });
        if (f.state != "ready") return;
        foreach (var t in game.TrainsOf(p))
        {
            if (!game.R.unit.TryGetValue(t, out var d)) continue; string type = t;
            var tile = Btn(E("rt", cardGrid), _ => { if (game.Recruit(game.player, type, pl.z, pl)) Toast($"{d.name} queued at the {game.FacName(pl.fac.type, true)}"); });
            var th = game.ThumbOf(type); if (th) tile.style.backgroundImage = new StyleBackground(th);
            L(d.hot, "rt-k", tile, F.Mono); L(d.name, "rt-n", tile, F.Display); L($"${d.cost:0}·{d.mp:0}", "rt-c", tile, F.Mono);
            var q = L("", "rt-q", tile, F.Mono); var pb = E("rt-pb", tile);
            foreach (var c in tile.Children()) c.pickingMode = PickingMode.Ignore;
            recruitTiles.Add((type, tile, q, pb));
        }
    }
    string PlotHint(DawgsGame.Plot p)
    {
        var f = p.fac; var D = p.D; var b = p.body;
        string hp = b ? $" {Mathf.CeilToInt(b.hp)}/{Mathf.CeilToInt(b.maxHp)} hp." : f.unit ? $" {Mathf.CeilToInt(f.unit.hp)}/{Mathf.CeilToInt(f.unit.maxHp)} hp." : "";
        if (f.state == "building") return $"{PlotLabel(p)}: {(f.selfBuild ? "it puts itself up" : f.crew > 0 ? $"{f.crew} rover{(f.crew == 1 ? "" : "s")} at work" : "waiting for a Construction Rover (select one, right-click the site)")}.{hp}";
        if (f.state == "upgrading") return $"{PlotLabel(p)}.{hp}";
        string what = D.desc ?? "";
        if (game.IsProduction(p) && f.type != "hangar")
        {
            int n = game.FieldCount(p.z), cap = game.FieldCap(p.z);
            string ps = f.pstate == "full" ? $"the base is full ({n}/{cap})" : f.pstate == "paused" ? "paused: under attack" : f.pstate == "locked" ? "nothing it can field here"
                : f.next != null && game.R.unit.TryGetValue(f.next, out var nd) ? $"next {nd.name} in {Mathf.CeilToInt(Mathf.Max(0f, f.prodT))}s ({n}/{cap})" : "idle";
            what = $"Turns out its units by itself: {ps}. Click a unit to train it now for its price.";
        }
        return $"{what}{hp}";
    }

    /// the card's live hint and buttons for the build modes (called every frame from RefreshCard)
    bool UpdateBuildCard(string mode, DawgsGame.Zone dz)
    {
        UpdateActButtons();
        switch (mode)
        {
            case "build": cardHint.text = BuildHint(dz); return true;
            case "base": cardHint.text = BaseHint(dz); return true;
            case "construct": cardHint.text = ConstructHint(); return true;
            case "plot":
                if (inspectPlot != null)
                {
                    cardHint.text = PlotHint(inspectPlot);
                    foreach (var (type, tile, q, pb) in recruitTiles)
                    {
                        tile.EnableInClassList("off", !game.CanRecruit(game.player, type, out _));
                        var z = inspectPlot.z; int n = z.queue.Count(x => x.type == type && x.src == inspectPlot);
                        q.text = n > 0 ? $"×{n}" : "";
                        var head = z.queue.FirstOrDefault(x => x.type == type && x.src == inspectPlot && x.left < x.total);
                        pb.style.width = Length.Percent(head != null ? (1f - head.left / head.total) * 100f : 0f);
                    }
                }
                return true;
        }
        return false;
    }
}

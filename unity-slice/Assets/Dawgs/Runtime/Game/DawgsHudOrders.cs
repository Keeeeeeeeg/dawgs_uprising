// Dawgs Uprising -> Unity: more of the web game's HUD (27.29).
//   Overview (T)        your bases, one card each: garrison, defence, income, fortifications, what it is training, its
//                       buildings and their state; "Go to" jumps there. Your army's totals along the top.
//   Info cards          select an enemy unit (or click someone else's building) to see what it is and what it is for;
//                       you can look, but not give it orders.
//   command bar         Tactical nuke (stock, the next one, Q) and Auto, Rally all (× clears it), All military, All builders,
//                       Idle rovers (with how many), All aircraft, and Garrison (new troops fill their base first).
//   name plates         click a base's name plate to pick that base (yours: train or build there; anyone else's: its Intel).
//   Delete              asks first.
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

public partial class DawgsHud
{
    // ---------------------------------------------------------------- Delete
    public void ConfirmScuttle()
    {
        var us = game.selection.Where(u => u && u.alive && u.army == game.player && !u.structure).ToList();
        if (us.Count == 0 || modalOpen) return;
        int aboard = us.Sum(u => u.cargo.Count);
        string what = us.Count == 1 ? $"this {us[0].def.name}" : $"these {us.Count} units";
        OpenModal("DELETE", $"Delete {what}?", $"They are removed for good and count as lost{(aboard > 0 ? $", with the {aboard} aboard" : "")}.",
            new (string, Action, bool)[]
            {
                ("DELETE", (Action)(() => { CloseModal(); int n = game.Scuttle(us); Toast($"{n} unit{(n == 1 ? "" : "s")} deleted"); }), true),
                ("CANCEL", (Action)CloseModal, false),
            }, false);
    }

    // ---------------------------------------------------------------- name plates
    void ZoneLabelClick(DawgsGame.Zone z)
    {
        cmd.Select(new List<DawgsUnit>());
        if (z.owner == game.player) SetDeployZone(z); else InspectZone(z);
    }

    // ---------------------------------------------------------------- Info cards
    void BuildInfo(DawgsUnit u)
    {
        if (u == null) return;
        var A = u.army >= 0 && u.army < game.armies.Count ? game.armies[u.army] : null;
        var tag = E("hi-tag " + (A != null && A.locals ? "loc" : "foe"), cardTabs);
        L($"INFO · {u.def.name.ToUpperInvariant()} · {(A != null ? A.name.ToUpperInvariant() : "")}", "hi-tag-t", tag, F.Display);
        var wrap = E("hi-wrap", cardGrid); var left = E("hi-col hi-left", wrap); var right = E("hi-col hi-right", wrap);
        L("STATUS", "hi-hdr", left, F.Display);
        HiBar(left, "HEALTH", $"{Mathf.CeilToInt(u.hp):N0} / {u.maxHp:N0}", u.hp / Mathf.Max(1f, u.maxHp), "def");
        var specs = E("hi-specs", left);
        void Spec(string k, string v) { var s = E("hi-spec", specs); L(k, "hi-spec-k", s, F.Mono); L(v, "hi-spec-v", s, F.Mono); }
        var d = u.def;
        if (d.dmg > 0f) Spec("Weapon", $"{d.weapon} · {d.dmg:0} dmg · {d.range:0} m");
        Spec("Armour", d.armor); Spec("Speed", $"{d.speed:0.#} m/s"); Spec("Cost", $"${d.cost:0} · {d.mp:0} mp");
        L("ROLE", "hi-hdr", right, F.Display);
        L(DawgsGame.UnitRole.TryGetValue(u.type, out var role) ? role : d.name, "hi-empty", right);
        cardHint.text = $"{(A != null && A.locals ? "A Locals unit" : "An enemy unit")}: you can look, but not give it orders. Right-click it with your units to attack.";
    }
    void BuildInfoB(DawgsGame.Plot p)
    {
        var D = p.D; var f = p.fac; if (D == null) return;
        var A = game.armies[p.z.owner];
        var tag = E("hi-tag " + (A.locals ? "loc" : "foe"), cardTabs);
        L($"INFO · {D.name.ToUpperInvariant()}{(f.level > 1 ? " " + (f.level >= 3 ? "III" : "II") : "")} · {p.z.name.ToUpperInvariant()}", "hi-tag-t", tag, F.Display);
        Btn(L("‹ BASE INTEL", "arrow-btn", cardTabs, F.Display), _ => InspectZone(p.z));
        var wrap = E("hi-wrap", cardGrid); var left = E("hi-col hi-left", wrap); var right = E("hi-col hi-right", wrap);
        L("STATUS", "hi-hdr", left, F.Display);
        var b = p.body != null && p.body.alive ? p.body : f.unit != null && f.unit.alive ? f.unit : null;
        if (b) HiBar(left, "HEALTH", $"{Mathf.CeilToInt(b.hp):N0} / {b.maxHp:N0}", b.hp / Mathf.Max(1f, b.maxHp), "def");
        var specs = E("hi-specs", left);
        void Spec(string k, string v) { var s = E("hi-spec", specs); L(k, "hi-spec-k", s, F.Mono); L(v, "hi-spec-v", s, F.Mono); }
        Spec("State", f.state == "ready" ? "ready" : f.state == "building" ? "under construction" : "upgrading");
        Spec("Holder", A.name);
        L("WHAT IT DOES", "hi-hdr", right, F.Display);
        L(D.desc ?? D.name, "hi-empty", right);
        cardHint.text = $"{(A.locals ? "A Locals building" : "An enemy building")}: you can look, but not use it. Right-click it with your units to attack it.";
    }

    // ---------------------------------------------------------------- the Overview
    VisualElement empBody; Label empStats; string empSig = "";
    public void ToggleOverview() { if (overlay == "overview") CloseOverlays(); else OpenOverlay("overview"); }
    void BuildOverview(VisualElement box, VisualElement head)
    {
        empStats = L("", "ov-stats", head, F.Mono);
        var sv = new ScrollView(ScrollViewMode.Vertical); sv.AddToClassList("emp-scroll"); box.Add(sv);
        empBody = E("emp-list", sv.contentContainer);
        L("T or Esc closes · Go to jumps to the base", "ov-foot", box);
        empSig = ""; FillOverview();
    }
    void FillOverview()
    {
        if (empBody == null) return;
        var P = game.armies[game.player];
        var mine = game.zones.Where(z => z.owner == game.player && !DawgsGame.IsFarm(z)).ToList();
        int major = game.zones.Count(z => !DawgsGame.IsFarm(z));
        var units = game.units.Where(u => u.alive && u.army == game.player && !u.structure).ToList();
        int blds = mine.Sum(z => z.plots.Count(p => p.fac != null));
        empStats.text = $"Bases {mine.Count} / {major}   ·   Income +${P.incomeSec:0.0}/s   ·   Manpower {Mathf.FloorToInt(P.manpower)}   ·   Funds ${Mathf.FloorToInt(P.money)}   ·   Army {units.Count}   ·   Buildings {blds}   ·   Kills / losses {P.kills} / {P.losses}   ·   {Clock(game.time)}";
        // rebuilt when what it shows changes (cheap enough at this size)
        string sig = string.Join(";", mine.Select(z => $"{z.name}|{game.GarrisonCount(z)}|{z.contested}|{z.drill}|{z.rally.HasValue}|{game.FortCount(z)}|{z.queue.Count}|" +
            string.Join(",", z.plots.Where(p => p.fac != null).Select(p => p.fac.type + p.fac.state[0] + p.fac.level + (p.fac.state != "ready" ? ((int)(p.fac.t / Mathf.Max(0.01f, p.fac.T) * 10f)).ToString() : "")))));
        if (sig == empSig) return; empSig = sig;
        empBody.Clear();
        if (mine.Count == 0) { L("You hold no bases.", "emp-empty", empBody); return; }
        foreach (var z in mine)
        {
            var card = new DawgsPanel(); card.AddToClassList("emp-card"); empBody.Add(card);
            var h = E("emp-h", card); var sq = E("emp-sq", h); sq.style.backgroundColor = P.color;
            L(z.name, "emp-name", h, F.Display);
            var tags = new List<string> { z.d.type == "hq" ? "HQ" : char.ToUpper(z.d.type[0]) + z.d.type.Substring(1) };
            if (z.drill > 1) tags.Add("Drill " + (z.drill >= 3 ? "III" : "II")); if (z.hosp > 0) tags.Add(DawgsGame.HospNames[z.hosp]);
            if (z.rally.HasValue) tags.Add("rally point set"); if (z.contested) tags.Add("UNDER ATTACK");
            L(string.Join(" · ", tags), z.contested ? "emp-tags warn" : "emp-tags", h, F.Mono);
            var y = game.ZoneYield(z); float div = game.R.D.economy != null && game.R.D.economy.incomeDiv > 0f ? game.R.D.economy.incomeDiv : 1f;
            var meta = E("emp-meta", card);
            void M(string k, string v) { var m = E("emp-m", meta); L(k, "emp-mk", m, F.Mono); L(v, "emp-mv", m, F.Mono); }
            M("Garrison", $"{game.GarrisonCount(z)}/{game.GarrisonCap(z)}"); M("Income", $"+${y.inc / div:0.0}/s");
            M("Field", $"{game.FieldCount(z)}/{game.FieldCap(z)}"); M("Forts", $"{game.FortCount(z)}/{z.budget}");
            var q = z.queue.FirstOrDefault(x => x.left < x.total);
            L(q != null && game.R.unit.TryGetValue(q.type, out var qd) ? $"Training {qd.name} · {Mathf.CeilToInt(q.left)}s{(z.queue.Count > 1 ? $" (+{z.queue.Count - 1} queued)" : "")}" : "Training queue empty", "emp-prod", card, F.Mono);
            var list = E("emp-facs", card);
            var ps = z.plots.Where(p => p.fac != null).ToList();
            if (ps.Count == 0) L("No buildings yet. Buy Military or Economic buildings from its Build tab, or fortify it with a Construction Rover.", "emp-none", list);
            foreach (var p in ps)
            {
                var f = p.fac; var row = E("emp-fac", list);
                L(game.FacName(f.type, true) + (f.level > 1 ? (f.level >= 3 ? " III" : " II") : ""), "emp-fn", row, F.Display);
                string st = f.state == "building" ? $"building {Mathf.FloorToInt(f.t / Mathf.Max(0.01f, f.T) * 100f)}%" : f.state == "upgrading" ? $"upgrading {Mathf.FloorToInt(f.t / Mathf.Max(0.01f, f.T) * 100f)}%"
                    : game.IsProduction(p) && f.type != "hangar" ? (f.pstate == "building" && f.next != null && game.R.unit.TryGetValue(f.next, out var nd) ? $"next {nd.name}" : f.pstate == "full" ? "base full" : f.pstate == "paused" ? "paused" : "ready") : "ready";
                L(st, "emp-fs", row, F.Mono);
            }
            var zz = z;
            var go = Btn(E("emp-go", card), _ => { CloseOverlays(); cmd.JumpTo(zz.pos); SetDeployZone(zz); });
            L($"GO TO {z.name.ToUpperInvariant()}", null, go, F.Display);
        }
    }

    // ---------------------------------------------------------------- the command bar
    Label stripMslN, stripMslT, stripIdleN; VisualElement stripMsl, stripAutoM, stripAutoG, stripRally, stripRallyX, stripIdle;
    void BuildStrip()
    {
        stripMsl = Btn(E("gs-btn", gstrip), _ => cmd.ArmMissile());
        L("TACTICAL NUKE", null, stripMsl, F.Display); stripMslN = L("0", "gs-b", stripMsl, F.Mono); stripMslT = L("", "gs-b", stripMsl, F.Mono); L("Q", "gs-b", stripMsl, F.Mono);
        stripAutoM = Btn(E("gs-auto", gstrip), _ =>
        {
            int me = game.player; bool on = !game.autoMissile.Contains(me);
            if (on) game.autoMissile.Add(me); else game.autoMissile.Remove(me);
            Toast(on ? "Tactical nukes fire on their own at the juiciest target" : "Tactical nukes wait for your order");
        });
        E("gs-chk", stripAutoM); L("Auto", "sel-dim", stripAutoM);
        stripRally = Btn(E("gs-btn", gstrip), _ => cmd.ArmRally(null)); stripRally.Add(L("RALLY ALL", null, null, F.Display));
        stripRallyX = Btn(E("gs-btn gs-x", gstrip), _ => { game.globalRally.Remove(game.player); Toast("Global rally cleared. New troops muster at their own base."); }); stripRallyX.Add(L("×", null, null, F.Display));
        Btn(E("gs-btn", gstrip), _ => cmd.SelectAllMilitary()).Add(L("ALL MILITARY", null, null, F.Display));
        Btn(E("gs-btn", gstrip), _ => cmd.SelectAllBuilders()).Add(L("ALL BUILDERS", null, null, F.Display));
        stripIdle = Btn(E("gs-btn", gstrip), _ => cmd.NextIdleRover()); L("IDLE ROVERS", null, stripIdle, F.Display); stripIdleN = L("0", "gs-b", stripIdle, F.Mono);
        Btn(E("gs-btn", gstrip), _ => cmd.SelectAllAircraft()).Add(L("ALL AIRCRAFT", null, null, F.Display));
        stripAutoG = Btn(E("gs-auto", gstrip), _ =>
        {
            int me = game.player; bool on = game.noAutoGarrison.Contains(me);
            if (on) game.noAutoGarrison.Remove(me); else game.noAutoGarrison.Add(me);
            Toast(on ? "New troops fill each base's garrison before they gather outside" : "New troops go straight out to the rally point");
        });
        E("gs-chk", stripAutoG); L("Garrison", "sel-dim", stripAutoG);
        foreach (var b in new[] { stripMsl, stripAutoM, stripRally, stripRallyX, stripIdle, stripAutoG }) foreach (var c in b.Children()) c.pickingMode = PickingMode.Ignore;
        foreach (var b in gstrip.Children()) foreach (var c in b.Children()) c.pickingMode = PickingMode.Ignore;
    }
    void UpdateStrip()
    {
        if (stripMsl == null) return;
        int me = game.player, n = game.MissileStock(me); float nx = game.MissileNext(me); bool silo = game.HasSilo(me);
        stripMslN.text = n.ToString();
        stripMslT.text = !silo ? "NO SILO" : n > 0 ? "READY" : nx >= 0f ? $"{Mathf.FloorToInt(nx / 60f)}:{Mathf.FloorToInt(nx % 60f):00}" : "";
        stripMsl.EnableInClassList("off", n <= 0);
        stripMsl.EnableInClassList("on", cmd.armed == DawgsCommand.Armed.Missile);
        bool am = game.autoMissile.Contains(me); stripAutoM.EnableInClassList("on", am); stripAutoM.Q(className: "gs-chk")?.EnableInClassList("on", am);
        bool ag = !game.noAutoGarrison.Contains(me); stripAutoG.EnableInClassList("on", ag); stripAutoG.Q(className: "gs-chk")?.EnableInClassList("on", ag);
        stripRally.EnableInClassList("on", cmd.armed == DawgsCommand.Armed.Rally);
        Show(stripRallyX, game.globalRally.ContainsKey(me));
        int idle = game.IdleRovers(me).Count; stripIdleN.text = idle.ToString(); stripIdle.EnableInClassList("off", idle == 0);
    }

    // ---------------------------------------------------------------- (27.29) a base turret: specialise it once
    void BuildTurret(DawgsUnit u)
    {
        var slot = game.TurretSlot(u); if (!slot.HasValue) return; var (z, i) = slot.Value;
        var tag = E("hi-tag ally", cardTabs); L($"{u.def.name.ToUpperInvariant()} · {z.name.ToUpperInvariant()}", "hi-tag-t", tag, F.Display);
        foreach (var (k, kind, what) in new[] { ("ai", DawgsIcon.Kind.Aggressive, "machine guns behind a gun shield: shreds infantry"),
                                                ("av", DawgsIcon.Kind.Ground, "rockets or a long armour-piercing gun: cracks tanks and boats"),
                                                ("aa", DawgsIcon.Kind.Auto, "missiles and a search radar: fires only at aircraft, but hits them hard") })
        {
            string key = k; var zz = z; int ii = i;
            ActButton(game.SpecName(key), () => game.TSpecOf(zz, ii) == key ? "fitted" : string.IsNullOrEmpty(game.TSpecOf(zz, ii)) ? $"${game.TSpecCost(u):0}" : "",
                kind, () => game.TSpecOf(zz, ii) == key ? null : game.CanTSpec(game.player, zz, ii, key), () => { if (game.TSpecOf(zz, ii) != key && game.TSpec(game.player, zz, ii, key)) Toast($"{game.SpecName(key)} fitted"); });
        }
    }
    string TurretHint(DawgsUnit u)
    {
        var slot = game.TurretSlot(u); if (!slot.HasValue || u == null) return "";
        string sp = game.TSpecOf(slot.Value.z, slot.Value.i);
        return $"{u.def.name}: {(string.IsNullOrEmpty(sp) ? "pick a specialisation for this turret (once)." : game.SpecName(sp) + ".")} Range {u.def.range:0} m, {Mathf.CeilToInt(u.hp)}/{Mathf.CeilToInt(u.maxHp)} hp. Garrison Drill raises more and heavier turrets.";
    }

    // ---------------------------------------------------------------- (27.29) rename a base
    void OpenRename(DawgsGame.Zone z)
    {
        if (modalOpen || z == null) return;
        modalBg.Clear();
        var m = new DawgsPanel(); m.AddToClassList("modal"); modalBg.Add(m);
        L("RENAME", "modal-kick", m, F.Display); L(z.name, "modal-title", m, F.Display); L("Everyone sees the new name.", "modal-sub", m);
        var tf = new TextField { value = z.name, maxLength = 24 }; tf.AddToClassList("rename-in"); m.Add(tf);
        void Ok() { string err = game.Rename(game.player, z, tf.value); if (err != null) { Toast(err, true); return; } CloseModal(); Toast("Base renamed"); }
        tf.RegisterCallback<KeyDownEvent>(e => { if (e.keyCode == KeyCode.Return || e.keyCode == KeyCode.KeypadEnter) { Ok(); e.StopPropagation(); } });
        Btn(L("RENAME", "mbtn mbtn-main", m, F.Display), _ => Ok());
        Btn(L("CANCEL", "mbtn", m, F.Display), _ => CloseModal());
        Show(modalBg, true); modalOpen = true; Time.timeScale = 0f;
        tf.schedule.Execute(() => { tf.Focus(); tf.SelectAll(); });
    }

    // ---------------------------------------------------------------- (27.29) squad Reinforce (the web game's reinforce button)
    (List<DawgsUnit> ok, int cost, string why, string tag) SquadState(List<DawgsUnit> sel)
    {
        var sq = sel.Where(u => u && u.alive && u.army == game.player && u.def.sq != null).ToList();
        if (sq.Count == 0) return (null, 0, null, null);
        var ok = sq.Where(u => u.reinf == null && game.SqCan(u) == null).ToList();
        if (ok.Count > 0) return (ok, ok.Sum(game.SqCost), null, null);
        if (sq.Any(u => u.reinf != null)) return (ok, 0, "Reinforcements are on their way", "ON WAY");
        if (sq.All(u => game.SqCan(u) == "full")) return (ok, 0, "Every squad selected is at full strength", "FULL");
        if (sq.Any(u => game.SqCan(u) == "fight")) return (ok, 0, "Squads under fire cannot take on new men", "UNDER FIRE");
        return (ok, 0, "Bring the squad near one of your bases", "TOO FAR");
    }
    string SquadSig()
    {
        if (!game.Building) return "";
        var (ok, cost, _, tag) = SquadState(game.selection);
        return ok == null ? "" : $"|SQ{ok.Count}:{cost}:{tag}:{game.armies[game.player].money >= cost}";
    }
    void ReinforceButton(List<DawgsUnit> sel)
    {
        if (!game.Building) return;
        var (ok, cost, why, tag) = SquadState(sel);
        if (ok == null) return;
        OrderButton(ok.Count > 0 ? $"Reinforce ${cost}" : "Reinforce", tag ?? "", DawgsIcon.Kind.Hospital, () => false, () =>
        {
            if (why != null) { Toast(why, true); return; }
            string err = game.Reinforce(game.player, game.selection, out int n, out int c);
            if (err != null) Toast(err, true); else Toast($"{n} squad{(n == 1 ? "" : "s")} reinforcing (${c})");
            cardSig = "";
        });
    }
}

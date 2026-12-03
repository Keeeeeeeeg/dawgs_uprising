// Dawgs Uprising -> Unity: the browser game's battle HUD in UI Toolkit, laid out and styled after its HTML / CSS
// (UI/DawgsHud.uss holds the CSS port; the panels' cut corners are drawn by DawgsPanel).
//   top bar: brand, funds, manpower, zones held, clock, menu, speed · right: armies · left: messages
//   bottom bar: ping/draw/erase + minimap | the selection | the command card (orders or recruit) + the footer strip
//   over the battlefield: health bars, zone banners, the drag box, toasts; Esc opens the pause menu
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using UnityEngine.TextCore.Text;
using UnityEngine.UIElements;

[RequireComponent(typeof(UIDocument))]
public partial class DawgsHud : MonoBehaviour
{
    public DawgsGame game;
    public DawgsCommand cmd;
    public StyleSheet style;

    UIDocument doc; VisualElement root; Camera cam;
    FontDefinition fBody, fDisplay, fMono;
    bool built;

    // top bar
    Label funds, fundsEm, manp, manpEm, zonesN, zonesSub, clock; readonly List<VisualElement> speedBtns = new List<VisualElement>();
    static readonly float[] Speeds = { 0f, 1f, 2f, 3f };
    int speedIdx = 1, lastSpeedIdx = 1;
    // armies / messages
    VisualElement facList, logBody; readonly List<(VisualElement row, Label ct, Label sub)> facRows = new List<(VisualElement, Label, Label)>();
    int logShown = -1;
    // bottom bar
    DawgsMinimap mini; VisualElement selHead, selBody, cardTabs, cardTop, cardGrid, gstrip, pingBtn; Label cardHint;
    string selSig = "", cardSig = ""; string cardMode = "";   // "orders" / "recruit"
    bool cardForced;
    int deployIdx, recruitFac;
    readonly List<(string type, VisualElement tile, Label q, VisualElement pb)> recruitTiles = new List<(string, VisualElement, Label, VisualElement)>();
    readonly List<(DawgsIcon ic, VisualElement btn, Func<bool> on)> orderBtns = new List<(DawgsIcon, VisualElement, Func<bool>)>();
    VisualElement ucHpFill; Label ucHpText, ucStatus;
    readonly List<(VisualElement fill, string type)> tileHp = new List<(VisualElement, string)>();
    // overlays
    VisualElement hpLayer, zoneLayer, selRect; Label toast; float toastUntil;
    readonly List<DawgsHpBar> hpPool = new List<DawgsHpBar>();
    readonly Dictionary<DawgsUnit, float> hpTrail = new Dictionary<DawgsUnit, float>();   // the drained-health trail behind each bar
    readonly Dictionary<DawgsGame.Zone, (VisualElement box, Label kick, VisualElement sq, Label nm, VisualElement capF, Label sub, VisualElement nbox)> zoneTags = new Dictionary<DawgsGame.Zone, (VisualElement, Label, VisualElement, Label, VisualElement, Label, VisualElement)>();
    // menus
    VisualElement modalBg; bool modalOpen, endShown;
    // overlays that don't pause the battle: the scoreboard (Tab) and the full-screen map (M)
    VisualElement overlayBg, scoreBody; string overlay = ""; DawgsMinimap bigMap; Label scoreStats;
    public bool OverlayOpen => overlay != "";
    public bool ModalOpen => modalOpen;
    float refreshT, miniT;

    static Color Hex(string h) { ColorUtility.TryParseHtmlString(h, out var c); return c; }
    static readonly Color Militia = Hex("#7cc94f"), Dim = Hex("#a39c84"), Text = Hex("#ece6d2"), Bad = Hex("#ff5a40"), Warn = Hex("#ffd25a"), Ink = Hex("#12150e");

    void Start()
    {
        doc = GetComponent<UIDocument>(); cam = Camera.main;
        if (!game) game = FindFirstObjectByType<DawgsGame>();
        if (!cmd) cmd = FindFirstObjectByType<DawgsCommand>();
        LoadFonts();
        Build();
        game.OnToast += Toast;
        game.OnPing += Ping;   // (27.29) the radar's air raid warning
        game.Renamed += z => { if (zoneTags.TryGetValue(z, out var t)) t.nm.text = z.name.ToUpperInvariant(); cardSig = ""; selSig = ""; };   // (27.29)
        DawgsRtsCamera.PointerBlocked = OverUI;   // the wheel over the HUD doesn't zoom the map
    }

    void OnDestroy() { if (DawgsRtsCamera.PointerBlocked == (Func<Vector2, bool>)OverUI) DawgsRtsCamera.PointerBlocked = null; }

    void LoadFonts()
    {
        fDisplay = DawgsFonts.Display; fBody = fDisplay; fMono = DawgsFonts.Mono;   // made once, kept across scene loads
    }

    // ---------------------------------------------------------------- building blocks
    enum F { Body, Display, Mono }
    Label L(string text, string cls, VisualElement parent = null, F font = F.Body)
    {
        var l = new Label(text);
        if (!string.IsNullOrEmpty(cls)) foreach (var c in cls.Split(' ')) l.AddToClassList(c);
        if (font == F.Display) l.style.unityFontDefinition = fDisplay; else if (font == F.Mono) l.style.unityFontDefinition = fMono;
        parent?.Add(l); return l;
    }
    static VisualElement E(string cls = null, VisualElement parent = null, string name = null)
    {
        var e = new VisualElement(); if (name != null) e.name = name;
        if (!string.IsNullOrEmpty(cls)) foreach (var c in cls.Split(' ')) e.AddToClassList(c);
        parent?.Add(e); return e;
    }
    static VisualElement Btn(VisualElement el, Action<bool> click)
    {
        el.pickingMode = PickingMode.Position;
        el.RegisterCallback<ClickEvent>(e => { click(e.shiftKey); e.StopPropagation(); });
        return el;
    }
    static void Show(VisualElement e, bool on) { e.style.display = on ? DisplayStyle.Flex : DisplayStyle.None; }

    // ---------------------------------------------------------------- the HUD
    void Build()
    {
        speedBtns.Clear(); facRows.Clear(); hpPool.Clear(); hpTrail.Clear(); zoneTags.Clear(); recruitTiles.Clear(); orderBtns.Clear(); tileHp.Clear();
        selSig = ""; cardSig = ""; logShown = -1; cardTop = null;
        root = doc.rootVisualElement; root.Clear();
        if (style) root.styleSheets.Add(style);
        root.AddToClassList("hud-root"); root.pickingMode = PickingMode.Ignore;
        root.style.unityFontDefinition = fBody;

        zoneLayer = E("layer", root); zoneLayer.pickingMode = PickingMode.Ignore;
        hpLayer = E("layer", root); hpLayer.pickingMode = PickingMode.Ignore;

        BuildTop(); BuildArmies(); BuildLog(); BuildBottom();

        selRect = E(null, root, "selRect"); selRect.pickingMode = PickingMode.Ignore; Show(selRect, false);
        toast = L("", null, root, F.Display); toast.name = "toast"; toast.pickingMode = PickingMode.Ignore;

        overlayBg = E("overlay-bg", root); Show(overlayBg, false); overlay = "";
        modalBg = E("modal-bg", root); Show(modalBg, false);
        foreach (var z in game.zones) MakeZoneTag(z);
        built = true; refreshT = 0f;
    }

    void BuildTop()
    {
        var top = new DawgsPanel { name = "top" }; root.Add(top);
        var c0 = E("cell", top); L("DAWGS", "brand", c0, F.Display); L("UPRISING", "brand-small", c0, F.Display);
        VisualElement Stat(string head, out Label v, out Label em)
        {
            var c = E("cell", top); L(head, "cell-head", c, F.Display);
            var r = E("stat-row", c); v = L("", "stat", r, F.Mono); em = L("", "stat-em", r, F.Mono); return c;
        }
        Stat("FUNDS", out funds, out fundsEm);
        Stat("MANPOWER", out manp, out manpEm);
        Stat("ZONES HELD", out zonesN, out zonesSub); zonesSub.RemoveFromClassList("stat-em"); zonesSub.AddToClassList("stat-dim");
        Stat("CLOCK", out clock, out var _);
        var cm = E("cell", top);
        var mb = Btn(E("btn-outline", cm), _ => TogglePause()); L("MENU", "btn-label", mb, F.Display); L("ESC", "kbd", mb, F.Mono);
        var cs = E("cell cell-last", top); L("SPEED", "cell-head", cs, F.Display);
        var row = E("ctl-row", cs);
        string[] lab = { "II", "1×", "2×", "3×" };
        for (int i = 0; i < 4; i++) { int k = i; var b = Btn(L(lab[i], "ctl-btn", row, F.Mono), _ => SetSpeed(k)); speedBtns.Add(b); }
    }

    void BuildArmies()
    {
        var right = new DawgsPanel { name = "right" }; root.Add(right);
        var head = Btn(E("panel-head", right), _ => Show(facList, facList.resolvedStyle.display == DisplayStyle.None));
        L("ARMIES", "panel-title", head, F.Display); L("▾", "fold", head);
        facList = E(null, right);
        for (int i = 0; i < game.armies.Count; i++)
        {
            var A = game.armies[i];
            var row = E(i == 0 ? "fac fac-first" : "fac", facList);
            var sw = new DawgsFlag(A.color); sw.AddToClassList("fac-sw"); row.Add(sw);
            var main = E("fac-main", row);
            var r1 = E("fac-row", main); var nm = L(A.name, "fac-nm", r1, F.Display); nm.style.color = A.color; var ct = L("", "fac-ct", r1, F.Mono);
            var r2 = E("fac-row", main); var sub = L("", "fac-sub", r2);
            if (i != game.player) L("vs you", "fac-vs", r2);
            facRows.Add((row, ct, sub));
        }
    }

    void BuildLog()
    {
        var log = new DawgsPanel { name = "log" }; root.Add(log);
        var head = Btn(E("panel-head", log), _ => Show(logBody, logBody.resolvedStyle.display == DisplayStyle.None));
        L("MESSAGES", "panel-title", head, F.Display); L("▾", "fold", head);
        logBody = E(null, log);
    }

    void BuildBottom()
    {
        var bar = new DawgsPanel { name = "cmd" }; root.Add(bar);
        // minimap and the map tools
        var mapBox = E(null, bar, "mapBox");
        var mbtn = E("map-btns", mapBox);
        pingBtn = Btn(E("tool-btn tool-ping", mbtn), _ => cmd.SetArmed(cmd.armed == DawgsCommand.Armed.Ping ? DawgsCommand.Armed.None : DawgsCommand.Armed.Ping));
        L("PING", null, pingBtn, F.Display); L(" I", null, pingBtn, F.Mono); pingBtn.style.flexDirection = FlexDirection.Row;
        var draw = E("tool-btn tool-draw off", mbtn); draw.style.flexDirection = FlexDirection.Row; L("DRAW", null, draw, F.Display); L(" `", null, draw, F.Mono);
        var erase = E("tool-btn tool-erase off", mbtn); L("ERASE", null, erase, F.Display);
        var wrap = E("mini-wrap", mapBox);
        mini = new DawgsMinimap(game) { cam = cam }; mini.style.overflow = Overflow.Hidden;
        mini.onJump = w => { cmd.JumpTo(w); return true; };
        wrap.Add(mini);
        // selection
        var selBox = E(null, bar, "selBox");
        selHead = E("sel-head", selBox); selBody = E(null, selBox);
        // command card
        var card = E(null, bar, "card");
        cardTabs = E(null, card, "cardTabs");
        cardGrid = E(null, card, "cardGrid");
        cardGrid.RegisterCallback<GeometryChangedEvent>(_ => FitCardGrid());   // a resized window or panel refits the tiles
        cardHint = L("", null, card); cardHint.name = "cardHint";
        gstrip = E("gstrip", card);
        BuildStrip();   // (27.29) the web game's command bar, all of it live
    }

    void MakeZoneTag(DawgsGame.Zone z)
    {
        var box = E("zl", zoneLayer); box.pickingMode = PickingMode.Ignore;
        var kick = L("", "zl-k", box, F.Display);
        var nbox = E("zl-n", box); var sq = E("zl-sq", nbox); var nm = L(z.name.ToUpperInvariant(), "zl-nt", nbox, F.Display);
        var cap = E("zl-cap", box); var capF = E("zl-capf", cap);
        var sub = L("", "zl-sub", box, F.Display);
        foreach (var e in box.Query<VisualElement>().ToList()) e.pickingMode = PickingMode.Ignore;
        if (z.farm == null) Btn(nbox, _ => ZoneLabelClick(z));   // (27.29, the web's zoneLabelAtScreen) the name plate selects its base
        zoneTags[z] = (box, kick, sq, nm, capF, sub, nbox);
    }

    // ---------------------------------------------------------------- per frame
    void Update()
    {
        if (!built || !game || game.R == null) return;                     // (after a script reload in Play mode the battle has stopped)
        if (doc.rootVisualElement != root) { built = false; Build(); }
        if (!cam) { cam = Camera.main; mini.cam = cam; }
        UpdateHpBars();
        UpdateZoneTags();
        if (Time.unscaledTime > toastUntil && toast.ClassListContains("on")) toast.RemoveFromClassList("on");
        miniT -= Time.unscaledDeltaTime; if (miniT <= 0f) { miniT = 0.1f; mini.MarkDirtyRepaint(); if (bigMap != null) { bigMap.cam = cam; bigMap.MarkDirtyRepaint(); } }
        refreshT -= Time.unscaledDeltaTime;
        if (refreshT <= 0f)
        {
            refreshT = 0.15f;
            RefreshTop(); RefreshArmies(); RefreshLog(); RefreshSelection(); RefreshCard();
            if (overlay == "score") FillScore();
            if (overlay == "overview") FillOverview();
            UpdateStrip();
            pingBtn.EnableInClassList("on", cmd.armed == DawgsCommand.Armed.Ping);
        }
        if (game.over && !endShown) ShowEnd();
    }

    static string Clock(float t) { int s = Mathf.FloorToInt(t); return $"{s / 60:00}:{s % 60:00}"; }

    void RefreshTop()
    {
        var A = game.armies[game.player];
        funds.text = $"${Mathf.FloorToInt(A.money)}"; fundsEm.text = $"+{A.incomeSec:0.0}/s";
        manp.text = $"{Mathf.FloorToInt(A.manpower)}"; manpEm.text = $"+{A.mpMin:0}/min";
        zonesN.text = game.zones.Count(z => z.owner == game.player).ToString(); zonesSub.text = $"/ {game.zones.Count} to win";
        clock.text = Clock(game.time);
        for (int i = 0; i < speedBtns.Count; i++) speedBtns[i].EnableInClassList("on", i == speedIdx);
    }

    void RefreshArmies()
    {
        for (int i = 0; i < facRows.Count; i++)
        {
            var A = game.armies[i]; var (row, ct, sub) = facRows[i];
            int zn = game.zones.Count(z => z.owner == i), un = game.units.Count(u => u.alive && u.army == i);
            ct.text = $"{zn}z · {un}u"; sub.text = $"{A.kills} kills · {A.losses} lost";
            row.EnableInClassList("dead", !A.alive);
        }
    }

    void RefreshLog()
    {
        if (logShown == game.messages.Count && game.messages.Count > 0) return;
        logShown = game.messages.Count; logBody.Clear();
        foreach (var m in game.messages.Skip(Math.Max(0, game.messages.Count - 7)))
        {
            var row = E("log-line", logBody);
            L(Clock(m.t), "log-t", row, F.Mono);
            var x = L(m.text, m.alert ? "log-x log-alert" : "log-x", row);
            if (!m.alert && m.army >= 0) x.style.color = game.armies[m.army].color;
        }
    }

    // ---------------------------------------------------------------- the selection box
    public void SelectionChanged()
    {
        selSig = ""; cardSig = "";
        bool keepBase = game.selection.Count == 0 && (cardMode == "build" || cardMode == "base");   // (27.29) clicking about a base keeps its tab
        if (!cardForced && !keepBase) cardMode = "";
        if (game.selection.Count > 0) { inspectZone = null; inspectPlot = null; }
    }

    void RefreshSelection()
    {
        var sel = game.selection;
        string sig = sel.Count + ":" + string.Join(",", sel.Take(40).Select(u => u.id));
        if (sig == selSig) { UpdateSelectionLive(); return; }
        selSig = sig; selHead.Clear(); selBody.Clear(); tileHp.Clear(); ucHpFill = null;
        if (sel.Count == 0)
        {
            L("Command", "sel-b", selHead, F.Display); L("Nothing selected", "sel-dim", selHead);
            L("Drag a box around your units, or click one. Recruit at your bases on the right.", "hint", selBody);
            void Tip(string k, string v) { var r = E("tip-row", selBody); L(k, "tip-k", r, F.Mono); L(v, "tip-v", r); }
            Tip("Right-click", "move / attack · right-drag to spread along a line");
            Tip("F", "fight-move"); Tip("H", "halt"); Tip("G", "guard one of your units");
            Tip("Shift+1–9", "save a control group, 1–9 to recall it");
            Tip("Space", "jump home");
            Tip("Middle drag", DawgsPrefs.MidPan ? "pan the camera (Shift: orbit)" : "orbit the camera (Shift: pan)");
            Tip("Tab", "scoreboard"); Tip("M", "full-screen map"); Tip("Ctrl+A", "all military units");
            return;
        }
        if (sel.Count == 1)
        {
            var u = sel[0]; var A = game.armies[u.army];
            var nm = L(u.def.name, "sel-b", selHead, F.Display); nm.style.color = A.color;
            L(u.army == game.player ? "" : A.name, "sel-dim", selHead);
            L(ClassName(u.def).ToUpperInvariant(), "uc-cls", selBody, F.Display);
            var hp = E("uc-hp", selBody); ucHpFill = E("uc-hpf", hp); ucHpText = L("", "uc-hpt", hp, F.Mono);
            var sx = E("sx-row", selBody);
            void Sx(string v, string s) { var b = E("sx", sx); L(v, "sx-b", b, F.Mono); L(s, "sx-s", b, F.Display); }
            Sx($"{u.def.dmg:0.#}", "DAMAGE"); Sx($"{u.def.range:0}", "RANGE"); Sx($"{u.def.speed:0.#}", "SPEED"); Sx($"{game.R.ArmorOf(u.def):0}", "ARMOUR");
            ucStatus = L("", "hint", selBody);
            UpdateSelectionLive();
            return;
        }
        L($"× {sel.Count}", "sel-b", selHead, F.Display); L("units selected", "sel-txt", selHead);
        L("Click a type to keep only those · Shift-click to drop them", "hint", selBody);
        var tiles = E("tiles", selBody);
        foreach (var g in sel.GroupBy(u => u.type).OrderByDescending(g => g.Count()))
        {
            string type = g.Key;
            var t = Btn(E("utile", tiles), shift =>
            {
                var keep = shift ? game.selection.Where(u => u.type != type).ToList() : game.selection.Where(u => u.type == type).ToList();
                cmd.Select(keep);
            });
            var th = game.ThumbOf(type); if (th) t.style.backgroundImage = new StyleBackground(th);
            L(g.First().def.name, "utile-n", t, F.Display); L($"× {g.Count()}", "utile-c", t, F.Mono);
            var hpb = E("utile-hp", t); var f = E("utile-hpf", hpb); tileHp.Add((f, type));
            foreach (var c in t.Children()) c.pickingMode = PickingMode.Ignore;
        }
        UpdateSelectionLive();
    }

    static string ClassName(DGUnitDef d) => d.armor == "inf" ? "Infantry" : d.armor == "hvy" ? "Heavy armour" : d.armor == "veh" ? "Vehicle" : d.armor;

    void UpdateSelectionLive()
    {
        var sel = game.selection;
        if (ucHpFill != null && sel.Count == 1)
        {
            var u = sel[0]; float k = Mathf.Clamp01(u.hp / u.maxHp);
            ucHpFill.style.width = Length.Percent(k * 100f); ucHpText.text = $"{Mathf.CeilToInt(u.hp)} / {u.maxHp:0}";
            ucHpFill.style.backgroundColor = k > 0.5f ? new Color(0.31f, 0.54f, 0.2f) : k > 0.25f ? new Color(0.6f, 0.5f, 0.15f) : new Color(0.6f, 0.2f, 0.12f);
            if (ucStatus != null)
            {
                string o = u.Guarding ? $"Guarding the {u.guardOf.def.name}" : u.hasArea ? "Attacking the area" : u.form != null ? (u.form.marching ? "Marching in formation" : "Forming up")
                    : u.order == DOrder.Move ? "Moving" : u.order == DOrder.Fight ? "Fight-moving" : u.order == DOrder.Attack ? "Attacking" : u.target ? "Engaging" : "Idle";
                string s = u.stance == DStance.Aggressive ? "Aggressive" : u.stance == DStance.Hold ? "Hold ground" : "Return fire";
                ucStatus.text = u.army == game.player ? $"{o} · {s}" : "Enemy unit";
            }
        }
        foreach (var (fill, type) in tileHp)
        {
            var us = sel.Where(u => u.type == type).ToList(); if (us.Count == 0) continue;
            float k = us.Sum(u => u.hp) / us.Sum(u => u.maxHp);
            fill.style.width = Length.Percent(k * 100f);
        }
    }

    // ---------------------------------------------------------------- the command card
    DawgsGame.Zone DeployZone()
    {
        var own = game.zones.Where(z => z.owner == game.player).ToList();
        if (own.Count == 0) return null;
        deployIdx = ((deployIdx % own.Count) + own.Count) % own.Count;
        return own[deployIdx];
    }

    // what the Silo tab shows changes when a silo is started or finished, or a nuke is made or fired
    string SiloSig(DawgsGame.Zone dz) =>
        $"{game.MissileStock(game.player)}|{game.HasSilo(game.player)}|{(dz != null ? dz.silo + "" + (dz.siloUp >= 0f) + (game.CanSilo(game.player, dz) == null) : "")}";

    void RefreshCard()
    {
        bool own = cmd.OwnSelection;
        if (inspectZone != null && (own || inspectZone.owner == game.player)) inspectZone = null;
        if (inspectPlot != null && (own || inspectPlot.gone || inspectPlot.fac == null || inspectPlot.z.owner < 0)) inspectPlot = null;
        var foe = !own && game.selection.Count > 0 && game.selection[0] && game.selection[0].alive ? game.selection[0] : null;   // (27.29) an enemy unit: its Info card
        bool intel = inspectZone != null, plot = !intel && inspectPlot != null, bld = game.Building, rov = bld && HasRovers;
        var tur = own && game.selection.Count == 1 && game.TurretSlot(game.selection[0]).HasValue ? game.selection[0] : null;   // (27.29) a base turret: its specialisation
        string mode = intel ? "intel" : plot ? (inspectPlot.z.owner == game.player ? "plot" : "infoB") : foe != null ? "info" : tur != null ? "turret" : cardMode != "" ? cardMode : own ? (rov && !game.selection.Any(u => u && u.alive && u.Military && !u.def.builder) ? "construct" : "orders") : "recruit";
        if (!own && (mode == "orders" || mode == "construct")) mode = "recruit";
        if (own && (mode == "build" || mode == "base")) mode = "orders";
        if (mode == "construct" && !rov) mode = "orders";
        var dz = DeployZone();
        string sig = mode + "|" + selSig + "|" + (foe != null ? foe.id.ToString() : "") + (tur != null ? "T" + tur.type : "") + "|" + (dz != null ? dz.name : "-") + "|" + cmd.armed + "|" + SiloSig(dz) + (intel ? IntelSig(inspectZone) : "") + BuildSig(dz, mode) + SquadSig();
        if (sig != cardSig)
        {
            cardSig = sig; cardTabs.Clear(); cardGrid.Clear(); recruitTiles.Clear(); orderBtns.Clear(); actBtns.Clear(); cardTop = null;
            cardGrid.EnableInClassList("intel-mode", intel);
            if (intel) BuildIntel(inspectZone);
            else if (mode == "info") BuildInfo(foe);
            else if (mode == "turret") BuildTurret(tur);
            else if (mode == "infoB") BuildInfoB(inspectPlot);
            else if (plot) BuildPlotCard(inspectPlot);
            else
            {
                if (own) Btn(L("ORDERS", mode == "orders" ? "tab on" : "tab", cardTabs, F.Display), _ => { cardMode = "orders"; cardForced = true; cardSig = ""; });
                if (rov) Btn(L("CONSTRUCT", mode == "construct" ? "tab on" : "tab", cardTabs, F.Display), _ => { cardMode = "construct"; cardForced = true; cardSig = ""; });
                Btn(L(bld ? "TRAIN" : "RECRUIT", mode == "recruit" ? "tab on" : "tab", cardTabs, F.Display), _ => { inspectZone = null; cardMode = "recruit"; cardForced = own; cardSig = ""; });
                if (bld && !own)
                {
                    Btn(L("BUILD", mode == "build" ? "tab on" : "tab", cardTabs, F.Display), _ => { cardMode = "build"; cardForced = false; cardSig = ""; });
                    Btn(L("BASE", mode == "base" ? "tab on" : "tab", cardTabs, F.Display), _ => { cardMode = "base"; cardForced = false; cardSig = ""; });
                }
                if (mode == "orders") BuildOrders();
                else if (mode == "construct") BuildConstruct();
                else if (mode == "build") BuildBuild(dz);
                else if (mode == "base") BuildBase(dz);
                else BuildRecruit(dz);
            }
            cardGrid.schedule.Execute(FitCardGrid);                          // once the new tiles have been laid out
        }
        // live state
        foreach (var (ic, btn, on) in orderBtns) { bool o = on(); btn.EnableInClassList("on", o); ic.SetColor(o ? Ink : Militia); }
        if (intel) cardHint.text = IntelHint(inspectZone);
        else if (mode == "info" || mode == "infoB") { }
        else if (mode == "turret") { UpdateActButtons(); cardHint.text = TurretHint(tur); }
        else if (UpdateBuildCard(mode, dz)) { }
        else if (mode == "recruit") UpdateRecruit(dz);
        else
        {
            int n = game.selection.Count(u => u.alive && u.army == game.player && u.Military);
            cardHint.text = cmd.armed == DawgsCommand.Armed.Fight ? "Fight-move: click where to go. Units stop for anything they meet on the way."
                : cmd.armed == DawgsCommand.Armed.Guard ? "Guard: click one of your units. The selection follows it and fights off whatever threatens it."
                : $"Stance applies to {n} ground unit{(n == 1 ? "" : "s")}. Right-click to move or attack.";
        }
    }

    // ---------------------------------------------------------------- base intel (27.28 "more5")
    // Click inside a base that is not yours (or on its gate) and the card becomes its Intel dossier, as in the web game:
    // a tag (HOSTILE / LOCALS / NEUTRAL, its type and name) and recon state, then two columns. Fortifications: its gate's hp
    // (sealed, breached or unwalled), its sea gate, the strength of everything defending it, and what else it has (wall posts
    // manned, sea-gate guns, parked aircraft, a Nuke Silo). Defenders: a tile per unit type with how many and their health.
    // (The web game lists the base's buildings there; these bases raise defenders instead.) Click inside one of your own
    // bases instead and it becomes the base you recruit at.
    DawgsGame.Zone inspectZone;
    public void InspectZone(DawgsGame.Zone z) { inspectZone = z; inspectPlot = null; cardSig = ""; }
    public void SetDeployZone(DawgsGame.Zone z)
    {
        inspectZone = null; inspectPlot = null;
        var own = game.zones.Where(q => q.owner == game.player).ToList(); int i = own.IndexOf(z); if (i < 0) return;
        deployIdx = i; if (cardMode != "build" && cardMode != "base") cardMode = "recruit"; cardForced = false; cardSig = "";
    }

    List<DawgsUnit> Defenders(DawgsGame.Zone z, int army)
    {
        var L = new List<DawgsUnit>(); if (army < 0) return L;
        foreach (var u in game.units)
        {
            if (!u.alive || u.army != army || u.structure || u.Flier) continue;
            bool onWall = u.post != null && u.post.z == z;
            if (onWall || (!u.Hidden && new Vector2(u.Pos.x - z.pos.x, u.Pos.z - z.pos.z).magnitude <= z.r + 4f)) L.Add(u);
        }
        return L;
    }
    int ParkedAt(DawgsGame.Zone z) => game.units.Count(u => u.alive && u.Flier && u.home == z && u.landed);
    DawgsUnit SeaGate(DawgsGame.Zone z) => z.port != null && z.port.gateU && z.port.gateU.alive ? z.port.gateU : null;
    DawgsUnit Gate(DawgsGame.Zone z) => z.wall != null && z.wall.gateU && z.wall.gateU.alive ? z.wall.gateU : null;

    string IntelSig(DawgsGame.Zone z)
    {
        int h = game.Holder(z); var d = Defenders(z, h); var g = Gate(z); var sg = SeaGate(z);
        return $"|I{z.name}|{z.owner}|{h}|{(g ? Mathf.CeilToInt(g.hp / 50f) : -1)}|{(sg ? Mathf.CeilToInt(sg.hp / 50f) : -1)}|{z.wall?.breached}|{d.Count}|{Mathf.CeilToInt(d.Sum(u => u.hp) / 25f)}|{ParkedAt(z)}|{z.silo}";
    }

    VisualElement HiBar(VisualElement parent, string label, string value, float k, string cls)
    {
        var lb = E("hi-bar-lbl", parent); L(label, "hi-bar-k", lb, F.Display); L(value, "hi-bar-v", lb, F.Mono);
        var bar = E("hi-bar " + cls, parent); var f = E("hi-bar-f", bar); f.style.width = Length.Percent(Mathf.Clamp01(k) * 100f);
        return bar;
    }

    void BuildIntel(DawgsGame.Zone z)
    {
        int h = game.Holder(z);
        bool locals = h >= 0 && game.IsLocals(h);
        string who = z.owner >= 0 ? "HOSTILE" : locals ? "LOCALS" : h >= 0 ? "HOSTILE" : "NEUTRAL";
        string kind = z.d.type == "hq" ? "HQ" : char.ToUpper(z.d.type[0]) + z.d.type.Substring(1);
        var tag = E("hi-tag " + (locals ? "loc" : who == "NEUTRAL" ? "neu" : "foe"), cardTabs);
        L($"{who} {kind.ToUpperInvariant()} · {z.name.ToUpperInvariant()}", "hi-tag-t", tag, F.Display);
        var rec = E("hi-recon", cardTabs); E("hi-recon-dot", rec); L("LIVE", "hi-recon-t", rec, F.Display);

        var wrap = E("hi-wrap", cardGrid);
        var left = E("hi-col hi-left", wrap); var right = E("hi-col hi-right", wrap);
        // fortifications
        L("FORTIFICATIONS", "hi-hdr", left, F.Display);
        var g = Gate(z);
        if (z.wall != null)
        {
            bool br = z.wall.breached || !g; float max = g ? g.maxHp : z.d.wall2 != null ? z.d.wall2.hp : 0f;
            HiBar(left, "GATE HP", br ? "BREACHED" : $"{Mathf.CeilToInt(g.hp):N0} / {max:N0}", br ? 0f : g.hp / Mathf.Max(1f, max), "gate");
        }
        else HiBar(left, "PERIMETER", "UNWALLED", 1f, "open");
        var sg = SeaGate(z);
        if (z.port != null && (sg || z.port.breached))
            HiBar(left, "SEA GATE", !sg || z.port.breached ? "BREACHED" : $"{Mathf.CeilToInt(sg.hp):N0} / {sg.maxHp:N0}", sg && !z.port.breached ? sg.hp / sg.maxHp : 0f, "sea");
        var def = Defenders(z, h); float now = def.Sum(u => u.hp), mx = def.Sum(u => u.maxHp);
        HiBar(left, "DEFENCE", def.Count == 0 ? "NONE" : $"{Mathf.CeilToInt(now):N0} / {mx:N0}", mx > 0f ? now / mx : 0f, "def");
        var specs = E("hi-specs", left);
        void Spec(string k, string v) { var s = E("hi-spec", specs); L(k, "hi-spec-k", s, F.Mono); L(v, "hi-spec-v", s, F.Mono); }
        if (z.wall != null) Spec("Wall posts", $"{z.wall.posts.Count(p => p.u && p.u.alive)}/{z.wall.posts.Count}");
        if (z.port != null) Spec("Sea guns", $"{z.port.turrets.Count(t => t && t.alive)}");
        int parked = ParkedAt(z); if (parked > 0 || z.d.type == "airbase") Spec("Aircraft", $"{parked}");
        if (z.d.type == "hq") Spec("Nuke Silo", z.silo ? "YES" : z.siloUp >= 0f ? "BUILDING" : "no");
        // defenders, a tile per type
        L(def.Count == 0 ? "DEFENDERS" : $"DEFENDERS · {def.Count}", "hi-hdr", right, F.Display);
        var grid = E("hi-grid", right);
        if (def.Count == 0) L(h < 0 ? "No one holds it. Move troops in to take it." : "No defenders in sight.", "hi-empty", grid, F.Mono);
        foreach (var grp in def.GroupBy(u => u.type).OrderByDescending(q => q.Sum(u => u.maxHp)))
        {
            var t = E("hi-tile" + (h == game.player ? " ally" : ""), grid);
            var th = game.ThumbOf(grp.Key); if (th) { var im = E("hi-thumb", t); im.style.backgroundImage = new StyleBackground(th); }
            L(grp.Count() > 1 ? $"×{grp.Count()}" : "", "hi-n", t, F.Mono);
            L(grp.First().def.name, "hi-name", t, F.Display);
            var hp = E("hi-tile-hp", t); var f = E("hi-tile-hp-f", hp); f.style.width = Length.Percent(Mathf.Max(4f, grp.Sum(u => u.hp) / grp.Sum(u => u.maxHp) * 100f));
            foreach (var c in t.Children()) c.pickingMode = PickingMode.Ignore;
        }
    }

    string IntelHint(DawgsGame.Zone z)
    {
        int h = game.Holder(z);
        if (h < 0) return $"{z.name} is empty: the first army with troops inside takes it.";
        if (z.wall != null && !z.wall.breached && Gate(z)) return "Break the gate (or bring Boarding Marines' breaching charge), or wait for the holders to open it. Its walls are manned from the posts.";
        return z.wall != null ? "The gate is down: the base lies open until its holders rebuild it." : "No walls: clear the defenders and hold the ground.";
    }

    // ---------------------------------------------------------------- tiles that fill the card
    // like the browser's fitCardGrid: when the card has room to spare (a few units or orders on a wide screen) its tiles
    // grow to fill it, pictures, icons and text with them; with many tiles they keep their usual size
    const float CbGap = 4f, CbMaxH = 230f, CbMinAspect = 0.95f, CbMaxAspect = 2.3f;
    static readonly Dictionary<string, float> CbFont = new Dictionary<string, float>
    { { "rt-n", 9.5f }, { "rt-k", 10.5f }, { "rt-c", 10f }, { "rt-q", 11f }, { "cb-n", 13f }, { "cb-k", 9.5f } };

    void FitCardGrid()
    {
        var g = cardGrid; if (g == null || g.panel == null) return;
        var tiles = g.Children().Where(e => e.ClassListContains("rt") || e.ClassListContains("cb")).ToList();
        foreach (var t in tiles) SizeTile(t, -1f, -1f, 1f, 1f);
        float W = g.contentRect.width, H = g.contentRect.height;
        if (tiles.Count == 0 || float.IsNaN(W) || float.IsNaN(H) || W < 60f || H < 40f) return;
        bool rt = tiles[0].ClassListContains("rt");
        float bw = 104f, bh = rt ? 66f : 70f;
        float fixedH = 0f;
        foreach (var e in g.Children()) if (!tiles.Contains(e)) fixedH += e.layout.height + e.resolvedStyle.marginTop + e.resolvedStyle.marginBottom;
        int n = tiles.Count; float Ha = H - fixedH, bestW = 0f, bestH = 0f, bestA = 0f;
        for (int cols = 1; cols <= n; cols++)
        {
            int rows = Mathf.CeilToInt(n / (float)cols);
            float colW = (W - cols * CbGap) / cols - 0.5f; if (colW < bw) break;
            float h = Mathf.Min((Ha - rows * CbGap) / rows, colW / CbMinAspect, CbMaxH); if (h < bh) continue;
            float w = Mathf.Min(colW, h * (rt ? 1.9f : CbMaxAspect)), a = w * h;   // unit pictures fill their tile, so don't let it get too wide
            if (a > bestA + 1f) { bestA = a; bestW = w; bestH = h; }
        }
        if (bestA <= 0f || (bestH < bh * 1.08f && bestW < bw * 1.25f)) return;
        float k = Mathf.Min(2.6f, bestH / bh), f = 1f + (k - 1f) * 0.45f;
        foreach (var t in tiles) SizeTile(t, Mathf.Floor(bestW), Mathf.Floor(bestH), k, f);
    }

    /// w < 0: back to the stylesheet's size
    static void SizeTile(VisualElement t, float w, float h, float k, float f)
    {
        t.style.width = w < 0f ? new StyleLength(StyleKeyword.Null) : new StyleLength(w);
        t.style.height = h < 0f ? new StyleLength(StyleKeyword.Null) : new StyleLength(h);
        foreach (var c in t.Children())
        {
            if (c is DawgsIcon)
            {
                c.style.width = w < 0f ? new StyleLength(StyleKeyword.Null) : new StyleLength(30f * k);
                c.style.height = w < 0f ? new StyleLength(StyleKeyword.Null) : new StyleLength(20f * k);
                c.MarkDirtyRepaint();
                continue;
            }
            foreach (var kv in CbFont)
                if (c.ClassListContains(kv.Key)) { c.style.fontSize = w < 0f ? new StyleLength(StyleKeyword.Null) : new StyleLength(kv.Value * f); break; }
            if (c.ClassListContains("rt-pb")) c.style.height = w < 0f ? new StyleLength(StyleKeyword.Null) : new StyleLength(4f * f);
        }
    }

    void OrderButton(string name, string key, DawgsIcon.Kind kind, Func<bool> on, Action click, bool enabled = true)
    {
        var b = E(enabled ? "cb" : "cb off", cardGrid);
        var ic = new DawgsIcon(kind); b.Add(ic);
        L(name, "cb-n", b, F.Display);
        if (!string.IsNullOrEmpty(key)) L(key, "cb-k", b, F.Mono);
        foreach (var c in b.Children()) c.pickingMode = PickingMode.Ignore;
        if (enabled) { Btn(b, _ => click()); orderBtns.Add((ic, b, on)); }
        else ic.SetColor(Dim);
    }

    void BuildOrders()
    {
        var sel = game.selection;
        bool All(DStance s) => sel.Count > 0 && sel.All(u => u.stance == s);
        if (sel.All(u => !u || u.def.builder))
        {   // (27.29) Construction Rovers don't fight: Halt only
            OrderButton("Halt", "H", DawgsIcon.Kind.Halt, () => false, () => { game.OrderHalt(game.selection); Toast("Halt"); });
            return;
        }
        OrderButton("Fight", "F", DawgsIcon.Kind.Fight, () => cmd.armed == DawgsCommand.Armed.Fight, () => cmd.SetArmed(cmd.armed == DawgsCommand.Armed.Fight ? DawgsCommand.Armed.None : DawgsCommand.Armed.Fight));
        OrderButton("Halt", "H", DawgsIcon.Kind.Halt, () => false, () => { game.OrderHalt(game.selection); Toast("Halt"); });
        OrderButton("Guard", "G", DawgsIcon.Kind.Guard, () => cmd.armed == DawgsCommand.Armed.Guard, () => cmd.SetArmed(cmd.armed == DawgsCommand.Armed.Guard ? DawgsCommand.Armed.None : DawgsCommand.Armed.Guard));
        OrderButton("Aggressive", "", DawgsIcon.Kind.Aggressive, () => All(DStance.Aggressive), () => game.SetStance(game.selection, DStance.Aggressive));
        OrderButton("Hold ground", "", DawgsIcon.Kind.Hold, () => All(DStance.Hold), () => game.SetStance(game.selection, DStance.Hold));
        OrderButton("Return fire", "", DawgsIcon.Kind.ReturnFire, () => All(DStance.ReturnFire), () => game.SetStance(game.selection, DStance.ReturnFire));
        bool fl = sel.Any(u => u && u.alive && u.type == "flagb");
        OrderButton("Wave the flag", "Y", DawgsIcon.Kind.Flag, () => game.AnyWaving(game.selection), () => { int n = game.OrderWave(game.selection); if (n > 0) Toast(game.AnyWaving(game.selection) ? "Waving the flag: troops round him capture faster" : "Flag down"); }, fl);
        bool lc = sel.Any(u => u && u.alive && game.IsLandingCraft(u));
        OrderButton("Unload", "", DawgsIcon.Kind.Unload, () => false, () => { int n = game.OrderUnload(game.selection); Toast(n > 0 ? "Unloading" : "Nobody aboard to unload", n == 0); }, lc);
        OrderButton("Man walls", "", DawgsIcon.Kind.Walls, () => false, () => { int n = game.ManWalls(game.selection); Toast(n > 0 ? $"{n} soldier{(n == 1 ? "" : "s")} to the farm's fighting decks" : "No free fighting deck on a farm of yours nearby", n == 0); }, game.CanManWalls(sel));
        // (27.29) the web game's other orders
        OrderButton("Patrol", "E", DawgsIcon.Kind.Patrol, () => cmd.armed == DawgsCommand.Armed.Patrol, () => cmd.SetArmed(cmd.armed == DawgsCommand.Armed.Patrol ? DawgsCommand.Armed.None : DawgsCommand.Armed.Patrol), sel.Any(game.CanPatrol));
        OrderButton("Attack ground", "Ctrl", DawgsIcon.Kind.Ground, () => cmd.armed == DawgsCommand.Armed.Ground, () => cmd.SetArmed(cmd.armed == DawgsCommand.Armed.Ground ? DawgsCommand.Armed.None : DawgsCommand.Armed.Ground), sel.Any(u => u && game.AgOK(u)));
        if (sel.Any(u => u && u.def.plane))
        {
            var planes = sel.Where(u => u && u.def.plane).ToList();
            OrderButton("Air: Auto", "", DawgsIcon.Kind.Auto, () => planes.All(u => !u.manual), () => { game.SetAirManual(game.selection, false); Toast("Aircraft pick their own targets"); });
            OrderButton("Air: Manual", "", DawgsIcon.Kind.Manual, () => planes.All(u => u.manual), () => { game.SetAirManual(game.selection, true); Toast("Aircraft wait for your orders: right-click a target"); });
        }
        ReinforceButton(sel);   // (27.29) squads take on new men near a base
        OrderButton("Delete", "Del", DawgsIcon.Kind.Demolish, () => false, ConfirmScuttle);
    }

    void BuildRecruit(DawgsGame.Zone dz)
    {
        if (cardTop != null) cardTop.RemoveFromHierarchy();
        cardTop = E("card-top", cardTabs);
        L("DEPLOY AT", "card-top-l", cardTop, F.Display);
        Btn(L("‹", "arrow-btn", cardTop, F.Display), _ => { deployIdx--; cardSig = ""; });
        L(dz != null ? dz.name : "No base", "card-top-b", cardTop, F.Display);
        Btn(L("›", "arrow-btn", cardTop, F.Display), _ => { deployIdx++; cardSig = ""; });
        // the browser lists units by the building that trains them: one building's units at a time
        var tabs = E("fac-tabs", cardGrid);
        for (int fi = 0; fi < DawgsGame.RecruitGroups.Length; fi++)
        {
            int k = fi; var g = DawgsGame.RecruitGroups[fi];
            var tb = Btn(E(fi == recruitFac ? "fac-tab on" : "fac-tab", tabs), _ => { recruitFac = k; cardSig = ""; });
            // ("moo") every building counts what this base can really train: a Port has only a Barracks and a Shipyard
            int nU = g[0] == "Shipyard" ? game.NavalRoster(dz).Length : g.Skip(1).Count(t => game.CanRecruitAt(dz, t, out _));
            L(g[0].ToUpperInvariant(), null, tb, F.Display); L(nU == 0 ? "none here" : $"{nU} units", "fac-tab-n", tb);
            foreach (var c in tb.Children()) c.pickingMode = PickingMode.Ignore;
        }
        {   // (27.28) the HQ's Nuke Silo and the tactical nuke
            int k = DawgsGame.RecruitGroups.Length; var tb = Btn(E(recruitFac == k ? "fac-tab on" : "fac-tab", tabs), _ => { recruitFac = k; cardSig = ""; });
            int stock = game.MissileStock(game.player);
            L("SILO", null, tb, F.Display); L(stock > 0 ? $"{stock} nuke{(stock == 1 ? "" : "s")} ready" : dz != null && dz.d.type == "hq" ? "HQ upgrade" : "at an HQ", "fac-tab-n", tb);
            foreach (var c in tb.Children()) c.pickingMode = PickingMode.Ignore;
        }
        if (recruitFac == DawgsGame.RecruitGroups.Length)
        {
            bool hq = dz != null && dz.d.type == "hq";
            string why = hq ? game.CanSilo(game.player, dz) : "Select an HQ (‹ ›)";
            OrderButton(hq && dz.silo ? "Nuke Silo: built" : hq && dz.siloUp >= 0f ? "Nuke Silo: building" : $"Nuke Silo ${DawgsGame.SiloCost:0}", "", DawgsIcon.Kind.Silo,
                () => hq && dz.silo, () => { if (game.BuildSilo(game.player, dz)) Toast("Nuke Silo under construction"); else Toast(game.CanSilo(game.player, dz) ?? "", true); }, why == null);
            OrderButton($"Tactical nuke ({game.MissileStock(game.player)})", "Q", DawgsIcon.Kind.Nuke, () => cmd.armed == DawgsCommand.Armed.Missile, () => cmd.ArmMissile(), game.HasSilo(game.player));
        }
        else
        {
            var grp = DawgsGame.RecruitGroups[Mathf.Clamp(recruitFac, 0, DawgsGame.RecruitGroups.Length - 1)];
            for (int i = 1; i < grp.Length; i++)
            {
                string type = grp[i]; if (!game.R.unit.TryGetValue(type, out var d)) continue;
                var t = Btn(E("rt", cardGrid), _ => TrainHere(type));
                var th = game.ThumbOf(type); if (th) t.style.backgroundImage = new StyleBackground(th);
                L(d.hot, "rt-k", t, F.Mono); L(d.name, "rt-n", t, F.Display); L($"${d.cost:0}·{d.mp:0}", "rt-c", t, F.Mono);
                var q = L("", "rt-q", t, F.Mono); var pb = E("rt-pb", t);
                foreach (var c in t.Children()) c.pickingMode = PickingMode.Ignore;
                recruitTiles.Add((type, t, q, pb));
            }
        }
    }

    void UpdateRecruit(DawgsGame.Zone dz)
    {
        foreach (var (type, tile, q, pb) in recruitTiles)
        {
            tile.EnableInClassList("off", !game.CanRecruit(game.player, type, out _) || !game.CanRecruitAt(dz, type, out _));
            int n = dz != null ? dz.queue.Count(x => x.type == type) : 0;
            q.text = n > 0 ? $"×{n}" : "";
            var head = dz != null ? dz.queue.FirstOrDefault(x => x.type == type && x.left < x.total) : null;   // (27.29) its lane's head
            pb.style.width = Length.Percent(head != null ? (1f - head.left / head.total) * 100f : 0f);
        }
        if (dz == null) { cardHint.text = "You hold no bases to recruit at."; return; }
        if (recruitFac == DawgsGame.RecruitGroups.Length)
        {
            int n = game.MissileStock(game.player); float nx = game.MissileNext(game.player);
            string next = nx < 0f ? "" : $" Next one in {Mathf.FloorToInt(nx / 60f)}:{Mathf.FloorToInt(nx % 60f):00}.";
            cardHint.text = dz.d.type != "hq" ? $"A Nuke Silo is sunk into an HQ. {(game.HasSilo(game.player) ? $"Yours: {n} tactical nuke{(n == 1 ? "" : "s")} ready.{next} Press Q to fire." : "Use ‹ › to pick one of your HQs.")}"
                : dz.siloUp >= 0f ? $"Nuke Silo going in at {dz.name}: {Mathf.CeilToInt(DawgsGame.SiloTime - dz.siloUp)}s left{(dz.contested ? " (paused: the base is under attack)" : "")}."
                : dz.silo ? $"{n} tactical nuke{(n == 1 ? "" : "s")} ready (at most {DawgsGame.MslMax} per silo).{next} Press Q, then click: everything within 13 m is flattened, your own troops too."
                : $"Nuke Silo (endgame): an ICBM silo sunk into {dz.name}. It makes a tactical nuke every {Mathf.RoundToInt(DawgsGame.MslEvery / 60f)} minutes (up to {DawgsGame.MslMax}) that flattens everything in 13 m. ${DawgsGame.SiloCost:0}, {DawgsGame.SiloTime:0}s to build.";
            return;
        }
        string tab = DawgsGame.RecruitGroups[Mathf.Clamp(recruitFac, 0, DawgsGame.RecruitGroups.Length - 1)][0];
        if ((tab == "Helipad" || tab == "Hangar") && dz.queue.Count == 0)
        {
            bool here = tab == "Helipad" ? dz.d.type == "hq" || dz.d.type == "fortress" : dz.d.type == "airbase";
            var where = game.zones.Where(z => z.owner == game.player && (tab == "Helipad" ? z.d.type == "hq" || z.d.type == "fortress" : z.d.type == "airbase")).Select(z => z.name).ToList();
            cardHint.text = here
                ? (tab == "Helipad" ? $"{dz.name}'s Helipad: helicopters, the VTOL (right-click it with infantry to board) and the Zeppelin." : $"{dz.name}'s Hangar: planes fly sorties from here and come home to rearm.")
                : where.Count > 0 ? $"{dz.name} has no {tab}. Yours: {string.Join(", ", where)} (use ‹ › to deploy there)." : $"You hold no base with a {tab} ({(tab == "Helipad" ? "an HQ or a Fortress" : "an Airbase")}).";
            return;
        }
        if (tab == "Shipyard" && dz.queue.Count == 0)
        {
            var ports = game.zones.Where(z => z.owner == game.player && game.HasShipyard(z)).Select(z => z.name).ToList();
            cardHint.text = game.HasShipyard(dz)
                ? $"{dz.name}'s Shipyard launches boats into the harbour{(game.NavalRoster(dz).Length < 4 ? " (Monitors and Landing Craft: a Port Fortress or HQ)" : "")}. Right-click a Landing Craft with infantry selected to board it."
                : ports.Count > 0 ? $"{dz.name} has no Shipyard. Your ports: {string.Join(", ", ports)} (use ‹ › to deploy there)." : "You hold no port with a Shipyard.";
            return;
        }
        cardHint.text = dz.queue.Count == 0
            ? $"Units train at {dz.name} and walk out to the front. Hotkeys train from anywhere."
            : $"Training at {dz.name}: " + string.Join(", ", dz.queue.Select(x => x.left < x.total ? $"{game.R.unit[x.type].name} {Mathf.CeilToInt(x.left)}s" : game.R.unit[x.type].name));
    }

    public void TrainHere(string type)
    {
        var dz = DeployZone();
        if (dz == null) { Toast("You hold no bases to recruit at", true); return; }
        if (game.Recruit(game.player, type, dz)) Toast($"{game.R.unit[type].name} queued at {dz.name}");
    }

    // ---------------------------------------------------------------- overlays
    // Health bars (27.28 "more5": the web game's Concept 3, DawgsHpBar): over every unit (Settings: "Always show unit health
    // bars"), or only over selected and damaged ones. Sized to the unit and the zoom (14 to 70 px across); heavy armour gets a
    // thicker bar with a capped end, infantry a thinner one. Enemy bars are red; yours go green, amber, then a pulsing red.
    readonly Dictionary<string, float> modelTop = new Dictionary<string, float>();

    DawgsHpBar HpBar() { var b = new DawgsHpBar(); hpLayer.Add(b); hpPool.Add(b); return b; }

    // height of a unit type's model above its feet (from its renderers, once), so bars sit just over the model
    float TopOf(DawgsUnit u)
    {
        if (modelTop.TryGetValue(u.type, out float t)) return t;
        float top = 0f; bool any = false;
        foreach (var r in u.GetComponentsInChildren<Renderer>())
        {
            if (u.ring && r.transform.IsChildOf(u.ring.transform)) continue;
            top = Mathf.Max(top, r.bounds.max.y - u.transform.position.y); any = true;
        }
        if (!any) return u.infantry ? 0.9f : 1.6f;
        return modelTop[u.type] = top;
    }

    void UpdateHpBars()
    {
        int k = 0;
        var rc = cam ? cam.GetComponent<DawgsRtsCamera>() : null;
        float HS = Mathf.Clamp(110f / Mathf.Max(1f, rc ? rc.distance : 110f), 0.85f, 2.6f), now = Time.unscaledTime, dt = Mathf.Min(.1f, Time.unscaledDeltaTime);
        float pulse = .5f + .5f * Mathf.Sin(now * 9f);
        bool always = DawgsPrefs.HpAlways;
        if (cam && root.panel != null)
            foreach (var u in game.units)
            {
                if (!u.alive || u.Hidden || !game.Shown(u)) { hpTrail.Remove(u); continue; }   // (27.29) not under the fog
                float kk = Mathf.Clamp01(u.hp / u.maxHp);
                // the trail: jumps up with healing, drains after damage at 1.35 of the bar a second
                if (!hpTrail.TryGetValue(u, out float tr) || kk >= tr) tr = kk; else tr = Mathf.Max(kk, tr - dt * 1.35f);
                hpTrail[u] = tr;
                bool hurt = u.hp < u.maxHp - 0.01f;
                if (!(u.selected || hurt || (always && !u.def.isStatic))) continue;
                // the browser's heights over the feet (infantry 1.65, vehicles 2, buildings 3.6), never inside a taller model
                float over = u.def.@struct ? 3.6f : u.def.builder || u.def.naval ? 2.8f : u.def.air ? 2f : u.infantry ? 1.65f : 2f;
                over = Mathf.Max(over, TopOf(u) + (u.infantry ? 0.45f : 0.35f));
                Vector3 sp = cam.WorldToScreenPoint(u.Pos + Vector3.up * over);
                if (sp.z <= 0f || sp.x < -60 || sp.x > cam.pixelWidth + 60 || sp.y < -30 || sp.y > cam.pixelHeight + 30) continue;
                var p = ToPanel(sp);
                var bar = k < hpPool.Count ? hpPool[k] : HpBar(); k++; Show(bar, true);
                bar.style.left = p.x; bar.style.top = p.y;
                string ar = u.def.armor;
                bool heavy = ar == "hvy" || ar == "hair" || ar == "boat" || ar == "ship", inf = ar == "inf";
                float w = Mathf.Clamp((u.def.@struct ? 46f : !u.infantry ? 26f : 16f) * HS, 14f, 70f), s = Mathf.Clamp(w / 36f, .55f, 1.55f);
                bar.w = w; bar.k = kk; bar.trail = tr; bar.maxHp = u.maxHp; bar.pulse = pulse;
                bar.h = heavy ? Mathf.Clamp(Mathf.Round(5.6f * s), 5f, 9.5f) : inf ? Mathf.Clamp(Mathf.Round(3.6f * s), 3.2f, 6.2f) : Mathf.Clamp(Mathf.Round(4.6f * s), 4f, 7.8f);
                bar.heavy = heavy; bar.med = !heavy && !inf; bar.sel = u.selected;
                bar.foe = u.army != game.player; bar.team = game.armies[u.army].color;
                bar.healing = game.time - u.healedAt < 1.5f && hurt;
                bar.builder = u.def.builder;
                bar.pennant = u.home != null && !u.Flier && !u.def.naval && !u.def.builder;
                bar.rank = 0; bar.sqN = 0;
                bar.Commit();
            }
        for (int i = k; i < hpPool.Count; i++) Show(hpPool[i], false);
        if (hpTrail.Count > game.units.Count + 64) { var dead = new List<DawgsUnit>(); foreach (var kv in hpTrail) if (!kv.Key || !kv.Key.alive) dead.Add(kv.Key); foreach (var d in dead) hpTrail.Remove(d); }
    }

    void UpdateZoneTags()
    {
        if (!cam || root.panel == null) return;
        var rc = cam.GetComponent<DawgsRtsCamera>(); bool far = rc && rc.distance > 420f;
        foreach (var kv in zoneTags)
        {
            var z = kv.Key; var t = kv.Value;
            Vector3 w = z.pos + Vector3.up * 14f; Vector3 sp = cam.WorldToScreenPoint(w);
            bool vis = !far && sp.z > 0f && sp.x > -100 && sp.x < cam.pixelWidth + 100 && sp.y > 0 && sp.y < cam.pixelHeight;
            Show(t.box, vis); if (!vis) continue;
            var pp = ToPanel(sp);
            t.box.style.left = pp.x; t.box.style.top = pp.y;
            var col = z.owner >= 0 ? game.armies[z.owner].color : Text;
            string kind = z.d.type == "hq" ? "HQ" : z.d.type.ToUpperInvariant();
            t.kick.text = $"{kind} · {(z.owner >= 0 ? game.armies[z.owner].shortName.ToUpperInvariant() : "NEUTRAL")}";
            t.kick.style.color = col; t.sq.style.backgroundColor = col; t.nbox.style.borderTopColor = t.nbox.style.borderBottomColor = t.nbox.style.borderLeftColor = t.nbox.style.borderRightColor = col;
            bool cap = z.capF >= 0 && z.capP > 0f;
            Show(t.capF.parent, cap);
            if (cap) { t.capF.style.width = Length.Percent(z.capP); t.capF.style.backgroundColor = game.armies[z.capF].color; }
            t.sub.text = z.contested ? "CONTESTED" : cap ? $"{game.armies[z.capF].shortName.ToUpperInvariant()} TAKING IT · {z.capP:0}%" : z.queue.Count > 0 && z.owner == game.player ? $"TRAINING {z.queue.Count}" : "";
            Show(t.sub, t.sub.text.Length > 0);
        }
    }

    // a camera pixel (origin bottom-left) to panel coordinates
    Vector2 ToPanel(Vector3 sp) => RuntimePanelUtils.ScreenToPanel(root.panel, new Vector2(sp.x, cam.pixelHeight - sp.y));

    public bool OverUI(Vector2 screenPos)
    {
        if (root == null || root.panel == null) return false;
        if (modalOpen) return true;
        var pp = RuntimePanelUtils.ScreenToPanel(root.panel, new Vector2(screenPos.x, Screen.height - screenPos.y));
        return root.panel.Pick(pp) != null;
    }

    public void ShowBox(Vector2 a, Vector2 b)
    {
        var pa = RuntimePanelUtils.ScreenToPanel(root.panel, new Vector2(a.x, Screen.height - a.y));
        var pb = RuntimePanelUtils.ScreenToPanel(root.panel, new Vector2(b.x, Screen.height - b.y));
        selRect.style.left = Mathf.Min(pa.x, pb.x); selRect.style.top = Mathf.Min(pa.y, pb.y);
        selRect.style.width = Mathf.Abs(pa.x - pb.x); selRect.style.height = Mathf.Abs(pa.y - pb.y);
        Show(selRect, true);
    }
    public void HideBox() { if (selRect != null) Show(selRect, false); }

    public void Toast(string text) => Toast(text, false);
    public void Toast(string text, bool bad)
    {
        if (toast == null) return;
        toast.text = text; toast.EnableInClassList("bad", bad); toast.AddToClassList("on");
        toastUntil = Time.unscaledTime + (bad ? 2.4f : 1.6f);
    }

    public void Ping(Vector3 at)
    {
        mini.pings.Add((at, Time.unscaledTime));
        game.Fx.Marker(at, Warn, 7f, 2.5f);
        game.Fx.Alert("ping", 0.8f);
        game.Msg("You pinged the map.", game.player);
    }

    // ---------------------------------------------------------------- scoreboard (Tab) and full-screen map (M)
    public void CloseOverlays() { overlay = ""; if (overlayBg != null) { overlayBg.Clear(); Show(overlayBg, false); } bigMap = null; scoreBody = null; empBody = null; }
    public void ToggleScore() { if (overlay == "score") CloseOverlays(); else OpenOverlay("score"); }
    public void ToggleBigMap() { if (overlay == "map") CloseOverlays(); else OpenOverlay("map"); }

    void OpenOverlay(string which)
    {
        if (modalOpen || endShown) return;
        CloseOverlays(); overlay = which; Show(overlayBg, true);
        var box = new DawgsPanel(); box.AddToClassList(which == "score" ? "score" : which == "overview" ? "empire" : "bigmap"); overlayBg.Add(box);
        var head = E("ov-head", box); var hl = E(null, head);
        L(which == "score" ? "SCOREBOARD" : which == "overview" ? "OVERVIEW" : "MAP", "modal-kick", hl, F.Display);
        L(which == "score" ? "Armies" : which == "overview" ? "Your bases" : game.zones.Count > 0 ? game.MapName : "Map", "ov-title", hl, F.Display);
        if (which == "overview") { BuildOverview(box, head); return; }
        if (which == "score")
        {
            scoreStats = L("", "ov-stats", head, F.Mono);
            scoreBody = E(null, box);
            FillScore();
            L("Tab or Esc closes", "ov-foot", box);
        }
        else
        {
            L("Click or drag to move the camera · M or Esc closes", "ov-stats", head);
            bigMap = new DawgsMinimap(game) { cam = cam, name = "bigMini" };
            bigMap.onJump = w => { cmd.JumpTo(w); return true; };
            box.Add(bigMap);
        }
    }

    void FillScore()
    {
        if (scoreBody == null) return;
        var me = game.armies[game.player];
        scoreStats.text = $"Your funds ${Mathf.FloorToInt(me.money)}   ·   Your zones {game.zones.Count(z => z.owner == game.player)} / {game.zones.Count}   ·   Time {Clock(game.time)}";
        scoreBody.Clear();
        foreach (bool mine in new[] { true, false })
        {
            L(mine ? "YOU" : "ENEMY", mine ? "sc-team sc-me" : "sc-team", scoreBody, F.Display);
            var hd = E("sc-row sc-hd", scoreBody);
            foreach (var h in new[] { "Army", "Zones", "Units", "Kills", "Lost", "Income", "Funds" }) L(h, h == "Army" ? "sc-c sc-name" : "sc-c", hd, F.Display);
            foreach (var A in game.armies.Where(a => (a.id == game.player) == mine))
            {
                var row = E(A.alive ? "sc-row" : "sc-row dead", scoreBody);
                var nm = E("sc-c sc-name", row); nm.style.flexDirection = FlexDirection.Row; nm.style.alignItems = Align.Center;
                var sw = new DawgsFlag(A.color); sw.AddToClassList("sc-flag"); nm.Add(sw);
                var nl = L(A.name, "sc-army", nm, F.Display); nl.style.color = A.color;
                L(game.zones.Count(z => z.owner == A.id).ToString(), "sc-c", row, F.Mono);
                L(game.units.Count(u => u.alive && u.army == A.id).ToString(), "sc-c", row, F.Mono);
                L(A.kills.ToString(), "sc-c", row, F.Mono); L(A.losses.ToString(), "sc-c", row, F.Mono);
                L($"+${A.incomeSec:0.0}/s", "sc-c", row, F.Mono);
                L(mine ? $"${Mathf.FloorToInt(A.money)}" : "—", "sc-c", row, F.Mono);
            }
        }
    }

    // ---------------------------------------------------------------- speed, pause and the menus
    public void SetSpeed(int i)
    {
        if (game.over) return;
        speedIdx = Mathf.Clamp(i, 0, Speeds.Length - 1); if (speedIdx > 0) lastSpeedIdx = speedIdx;
        if (!modalOpen) Time.timeScale = Speeds[speedIdx];
    }
    public void TogglePauseSpeed() => SetSpeed(speedIdx == 0 ? lastSpeedIdx : 0);

    public void TogglePause()
    {
        if (endShown) return;
        if (modalOpen) { CloseModal(); return; }
        CloseOverlays();
        OpenModal("PAUSED", "Battle paused", "", new (string, Action, bool)[]
        {
            ("RESUME", (Action)CloseModal, true), ("RESTART", (Action)(() => { CloseModal(); Restart(); }), false),
            DawgsLaunch.HasMenu ? ("MAIN MENU", (Action)ToMenu, false) : ("QUIT", (Action)Quit, false)
        }, true, true);
    }

    // the browser's pause screen: sound settings, then the buttons, then the controls
    void OpenModal(string kick, string title, string sub, (string label, Action act, bool main)[] buttons, bool keys, bool audio = false)
    {
        modalBg.Clear();
        var m = new DawgsPanel(); m.AddToClassList("modal"); modalBg.Add(m);
        L(kick, "modal-kick", m, F.Display); L(title, "modal-title", m, F.Display);
        if (!string.IsNullOrEmpty(sub)) L(sub, "modal-sub", m);
        if (audio) { BuildAudio(m); BuildInterface(m); }
        foreach (var (label, act, main) in buttons) Btn(L(label, main ? "mbtn mbtn-main" : "mbtn", m, F.Display), _ => act());
        if (keys)
        {
            var k = E("keys", m);
            void Tip(string a, string b) { var r = E("tip-row", k); L(a, "tip-k", r, F.Mono); L(b, "tip-v", r); }
            Tip("WASD / arrows", "pan the map"); Tip("Mouse wheel", "zoom in and out (+ / - too)");
            Tip("Middle drag", DawgsPrefs.MidPan ? "pan the camera (Shift: orbit)" : "orbit the camera (Shift: pan)"); Tip("Home", "reset the camera view");
            Tip("Right-drag", "spread along a line · on an enemy: attack an area");
            Tip("Tab / M", "scoreboard / full-screen map"); Tip("P", "pause · speed on the top bar"); Tip("Shift+M", "mute the music");
        }
        Show(modalBg, true); modalOpen = true; Time.timeScale = 0f;
    }
    // Music volume (+ Mute music), Alerts volume, Unit sounds: the game's sliders, its wording and its defaults
    Label muteBox;
    void BuildAudio(VisualElement m)
    {
        var box = E("volrow", m);
        L("SOUND", "modal-sec", box, F.Display);
        void Row(string name, string small, Func<float> get, Action<float> set)
        {
            var r = E("set-row", box);
            var left = E("set-left", r); L(name, "set-name", left); L(small, "set-small", left);
            var outL = L($"{Mathf.RoundToInt(get() * 100f)}%", "set-out", r, F.Mono);
            var s = new DawgsSlider(get(), v => { set(v); outL.text = $"{Mathf.RoundToInt(v * 100f)}%"; });
            box.Add(s);
        }
        string now = game.NowPlaying;
        Row("Music volume", string.IsNullOrEmpty(now) ? "" : TrackName(now), () => DawgsAudio.Music, v => DawgsAudio.Music = v);
        var tog = Btn(E("tog", box), _ => SetMute(!DawgsAudio.MusicMuted));
        muteBox = L("", DawgsAudio.MusicMuted ? "tog-box on" : "tog-box", tog, F.Mono); L("Mute music", "tog-l", tog); L("Shift+M", "kbd", tog, F.Mono);
        foreach (var c in tog.Children()) c.pickingMode = PickingMode.Ignore;
        Row("Alerts volume", "missile sirens, air raid alarm, pings", () => DawgsAudio.Alerts, v => { DawgsAudio.Alerts = v; game.Fx.Alert("ping", 0.8f, 0.4f); });
        Row("Unit sounds", "gunfire, rockets, explosions", () => DawgsAudio.Units, v => DawgsAudio.Units = v);
    }

    // Interface: the browser's "Always show unit health bars" and "Middle mouse drag" settings
    void BuildInterface(VisualElement m)
    {
        var box = E("volrow", m);
        L("INTERFACE", "modal-sec", box, F.Display);
        Label hpBox = null;
        var tog = Btn(E("tog", box), _ =>
        {
            DawgsPrefs.HpAlways = !DawgsPrefs.HpAlways; hpBox.EnableInClassList("on", DawgsPrefs.HpAlways);
            Toast(DawgsPrefs.HpAlways ? "Health bars on every unit" : "Health bars on selected and damaged units only");
        });
        hpBox = L("", DawgsPrefs.HpAlways ? "tog-box on" : "tog-box", tog, F.Mono);
        L("Always show unit health bars", "tog-l", tog); L("otherwise only selected or damaged units", "set-small", tog);
        foreach (var c in tog.Children()) c.pickingMode = PickingMode.Ignore;

        var r = E("set-row", box); var left = E("set-left", r);
        L("Middle mouse drag", "set-name", left); L("hold Shift while dragging for the other one", "set-small", left);
        var seg = E("seg", box);
        Label a = null, b = null;
        void Paint() { a.EnableInClassList("on", !DawgsPrefs.MidPan); b.EnableInClassList("on", DawgsPrefs.MidPan); }
        a = (Label)Btn(L("ORBIT · SHIFT PANS", "seg-btn", seg, F.Display), _ => { DawgsPrefs.MidPan = false; Paint(); selSig = ""; });
        b = (Label)Btn(L("PAN · SHIFT ORBITS", "seg-btn seg-btn-r", seg, F.Display), _ => { DawgsPrefs.MidPan = true; Paint(); selSig = ""; });
        Paint();
    }

    static string TrackName(string clip) => clip.StartsWith("battle") ? "Battle theme" : clip == "purity" ? "Purity" : clip;

    public void SetMute(bool on)
    {
        DawgsAudio.MusicMuted = on;
        if (muteBox != null) muteBox.EnableInClassList("on", on);
        Toast(on ? "Music muted" : "Music on");
    }

    void CloseModal() { Show(modalBg, false); modalOpen = false; Time.timeScale = game.over ? 1f : Speeds[speedIdx]; }

    void ShowEnd()
    {
        CloseOverlays(); endShown = true;
        bool won = game.winner == game.player; var A = game.armies[game.player];
        OpenModal($"{game.MapName.ToUpperInvariant()} · {Clock(game.time)}", won ? "VICTORY" : "DEFEAT",
            $"{(won ? "Every zone flies your flag." : $"{game.armies[Mathf.Max(0, game.winner)].name} holds the field.")} {A.kills} kills, {A.losses} lost.",
            DawgsLaunch.HasMenu
                ? new (string, Action, bool)[] { ("PLAY AGAIN", (Action)(() => { endShown = false; CloseModal(); Restart(); }), true), ("MAIN MENU", (Action)ToMenu, false), ("QUIT", (Action)Quit, false) }
                : new (string, Action, bool)[] { ("PLAY AGAIN", (Action)(() => { endShown = false; CloseModal(); Restart(); }), true), ("QUIT", (Action)Quit, false) }, false);
        Time.timeScale = 1f;
    }

    void Restart()
    {
        game.NewGame(); cmd.Select(new List<DawgsUnit>());
        foreach (var kv in zoneTags) kv.Value.box.RemoveFromHierarchy();
        zoneTags.Clear(); foreach (var z in game.zones) MakeZoneTag(z);
        logShown = -1; SetSpeed(1);
    }

    void ToMenu() { Time.timeScale = 1f; DawgsLaunch.ToMenu(); }

    void Quit()
    {
#if UNITY_EDITOR
        UnityEditor.EditorApplication.isPlaying = false;
#else
        Application.Quit();
#endif
    }
}

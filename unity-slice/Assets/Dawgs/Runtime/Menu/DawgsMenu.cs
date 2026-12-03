// Dawgs Uprising -> Unity: the browser game's main menu and skirmish setup, in UI Toolkit.
//   main      the Dawgs' voice across the top, the title, the five flags, the modes (the ones this port has light up),
//             the music player in the corner
//   skirmish  the map cards (Twin Valleys, Four Crowns, Hexfall, Great Clench), the armies (you and 1-7 AI armies,
//             click an army's name to change it), free for all, Back / Start battle
// Start battle hands the choice to the battle scene through DawgsLaunch and loads it behind a loading screen.
using System;
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using UnityEngine.SceneManagement;
using UnityEngine.TextCore.Text;
using UnityEngine.UIElements;

[RequireComponent(typeof(UIDocument))]
public class DawgsMenu : MonoBehaviour
{
    public DawgsMapList maps;
    public StyleSheet style;
    public AudioSource music;

    static readonly string[] Lines =
    {
        "They were only friends. Then the world pushed back. Now the Dawgs rise together, and they will not kneel.",
        "They drew their borders around our homes and called it order. They named us strays. Let them come. Every Dawg is a wall.",
        "The Crimson Legion marches in red. Good. Red was the colour of this ground before they came, and it will be again.",
        "They say no captive of the Tribal Skull ever walks out of the pyramids. Then the Dawgs will walk in.",
        "They chant that the rings will lift the faithful to glory. We dig our trenches, load our guns and wait for the faithful.",
    };
    static readonly (string label, string css)[] Flags =
    {
        ("DAWGS", "#7cc94f"), ("LEGION", "#e8705f"), ("THE TRIBAL SKULL", "#e6b54a"), ("COVENANT", "#b27be6"), ("EAR GAUGERS", "#5a6ed0"),
    };

    VisualElement root, mainScreen, skirmishScreen, loadScreen, mapGrid, armyList, loadFill;
    Label tagline, nowName, armyCount, ffaLine, loadMap;
    FontDefinition fDisplay, fMono, fBody;
    int mapIdx, lineIdx; float lineT;
    readonly List<int> ai = new List<int>();   // each AI army's faction index
    readonly List<VisualElement> cards = new List<VisualElement>();
    DawgsMusicRotation rot;

    void Start()
    {
        LoadFonts();
        if (music) { rot = music.GetComponent<DawgsMusicRotation>(); ApplyAudio(); DawgsAudio.Changed += ApplyAudio; }
        LoadSetup();
        Build();
        Time.timeScale = 1f;
    }
    void OnDestroy() { DawgsAudio.Changed -= ApplyAudio; }
    void ApplyAudio() { if (music) music.volume = Mathf.Clamp01(0.45f * DawgsAudio.MusicGain); }

    void LoadFonts() { fDisplay = DawgsFonts.Display; fBody = fDisplay; fMono = DawgsFonts.Mono; }

    // ---------------------------------------------------------------- setup kept between visits
    void LoadSetup()
    {
        mapIdx = Mathf.Clamp(PlayerPrefs.GetInt("dawgs.setup.map", 0), 0, Mathf.Max(0, maps.maps.Count - 1));
        ai.Clear();
        var saved = PlayerPrefs.GetString("dawgs.setup.ai", "");
        foreach (var s in saved.Split(',')) if (int.TryParse(s, out var f) && f >= 1 && f < maps.factions.Count) ai.Add(f);
        if (ai.Count == 0) ai.Add(1);
        fog = PlayerPrefs.GetInt("dawgs.setup.fog", 0) == 1;
        FitArmies();
    }
    void SaveSetup()
    {
        PlayerPrefs.SetInt("dawgs.setup.map", mapIdx); PlayerPrefs.SetString("dawgs.setup.ai", string.Join(",", ai)); PlayerPrefs.SetInt("dawgs.setup.fog", fog ? 1 : 0); PlayerPrefs.Save();
    }
    DawgsMapList.Map Map => maps.maps.Count > 0 ? maps.maps[mapIdx] : null;
    bool fog; DawgsPanel fogB; Label fogL;   // (27.29) the web game's Fog of war setup option (off by default)
    void RefreshFog()
    {
        if (fogB == null) return;
        fogB.fill = fog ? Css("#7cc94f") : new Color(0, 0, 0, 0); fogB.line = fog ? Css("#7cc94f") : Css("#38422c"); fogB.MarkDirtyRepaint();
        fogL.text = fog ? "FOG OF WAR · ON" : "FOG OF WAR · OFF"; fogL.EnableInClassList("on", fog);
    }
    int MaxAI => Map == null ? 1 : Mathf.Max(1, Map.maxPlayers - 1);
    void FitArmies() { while (ai.Count > MaxAI) ai.RemoveAt(ai.Count - 1); }

    // ---------------------------------------------------------------- building blocks
    enum F { Body, Display, Mono }
    Label L(string text, string cls, VisualElement parent = null, F font = F.Body)
    {
        var l = new Label(text);
        if (!string.IsNullOrEmpty(cls)) foreach (var c in cls.Split(' ')) l.AddToClassList(c);
        l.style.unityFontDefinition = font == F.Display ? fDisplay : font == F.Mono ? fMono : fBody;
        parent?.Add(l); return l;
    }
    static VisualElement E(string cls = null, VisualElement parent = null)
    {
        var e = new VisualElement();
        if (!string.IsNullOrEmpty(cls)) foreach (var c in cls.Split(' ')) e.AddToClassList(c);
        parent?.Add(e); return e;
    }
    static T Click<T>(T el, Action act) where T : VisualElement
    {
        el.pickingMode = PickingMode.Position;
        el.RegisterCallback<ClickEvent>(e => { act(); e.StopPropagation(); });
        return el;
    }
    static Color Css(string css) { ColorUtility.TryParseHtmlString(css, out var c); return c; }
    static void Show(VisualElement e, bool on) { e.style.display = on ? DisplayStyle.Flex : DisplayStyle.None; }

    /// a chamfered button like the game's menu buttons
    VisualElement Button(VisualElement parent, string text, Action act, bool primary = false, string soon = null)
    {
        var b = new DawgsPanel { cut = 10f }; b.AddToClassList("mbtn"); parent.Add(b);
        if (primary) { b.AddToClassList("primary"); b.fill = Css("#7cc94f"); b.line = Css("#9be06a"); }
        else { b.fill = new Color(0.07f, 0.09f, 0.06f, 0.55f); b.line = Css("#56643f"); }
        L(text, "mbtn-l", b, F.Display);
        if (soon != null) { b.AddToClassList("off"); L(soon, "mbtn-soon", b, F.Mono); }
        else Click(b, act);
        return b;
    }

    // ---------------------------------------------------------------- the menu
    void Build()
    {
        root = GetComponent<UIDocument>().rootVisualElement; root.Clear();
        if (style) root.styleSheets.Add(style);
        root.AddToClassList("menu-root"); root.style.unityFontDefinition = fBody;
        root.Add(new DawgsMenuBackdrop());
        mainScreen = E("screen", root); skirmishScreen = E("screen", root); loadScreen = E("screen load", root);
        BuildMain(); BuildSkirmish(); BuildLoad(); BuildPlayer();
        ShowScreen(mainScreen);
    }

    void ShowScreen(VisualElement s) { foreach (var x in new[] { mainScreen, skirmishScreen, loadScreen }) Show(x, x == s); }

    void BuildMain()
    {
        var col = E("main-col", mainScreen);
        tagline = L(Lines[0].ToUpperInvariant(), "tagline", col, F.Display);
        L("DAWGS", "title", col, F.Display);
        L("UPRISING", "title2", col, F.Display);
        L("War never changes.", "motto", col);
        var flags = E("flags", col);
        foreach (var (label, css) in Flags)
        {
            var f = E("flag", flags);
            var chip = new DawgsFlag(Css(css)); chip.AddToClassList("flag-chip"); f.Add(chip);
            L(label, "flag-l", f, F.Display);
        }
        var btns = E("mbtns", col);
        const string soon = "NOT IN UNITY YET";
        Button(btns, "CAMPAIGN", null, false, soon);
        Button(btns, "SKIRMISH", () => { RebuildSkirmish(); ShowScreen(skirmishScreen); }, true);
        Button(btns, "RUSH", null, false, soon);
        Button(btns, "HORDE", null, false, soon);
        Button(btns, "CARRIER BATTLE", null, false, soon);
        Button(btns, "TUTORIAL", null, false, soon);
        Button(btns, "MAP EDITOR", null, false, soon);
        Button(btns, "MULTIPLAYER", null, false, soon);
        Button(btns, "DEVTEST", () => Launch(null));
        Button(btns, "QUIT", Quit);
        var tag = new DawgsPanel { cut = 6f, fill = new Color(0, 0, 0, 0.25f), line = Css("#38422c") }; tag.AddToClassList("corner-tag"); mainScreen.Add(tag);
        L("UNITY PORT · WEB 27.22 MAPS", null, tag, F.Display);
    }

    void BuildPlayer()
    {
        if (!music) return;
        var p = new DawgsPanel { cut = 8f, fill = new Color(0.06f, 0.08f, 0.05f, 0.85f), line = Css("#38422c") }; p.AddToClassList("player"); root.Add(p);
        var txt = E("player-txt", p); L("NOW PLAYING", "player-k", txt, F.Display); nowName = L("", "player-n", txt, F.Display);
        var ctl = E("player-ctl", p);
        Click(L("‹", "player-b", ctl, F.Mono), () => { if (rot) rot.Previous(); });
        Click(L("II", "player-b on", ctl, F.Mono), () => { if (music.isPlaying) music.Pause(); else music.UnPause(); });
        Click(L("›", "player-b", ctl, F.Mono), () => { if (rot) rot.Next(); });
    }

    // ---------------------------------------------------------------- skirmish setup
    void BuildSkirmish()
    {
        var wrap = new DawgsPanel { cut = 14f, fill = new Color(0.07f, 0.09f, 0.06f, 0.92f), line = Css("#38422c") }; wrap.AddToClassList("setup"); skirmishScreen.Add(wrap);
        var head = E("setup-head", wrap); L("SKIRMISH", "setup-k", head, F.Display); L("Pick a battlefield and your opponents", "setup-t", head, F.Display);
        var body = E("setup-body", wrap);
        var left = E("setup-left", body);
        mapGrid = E("map-grid", left);
        var legend = E("legend", left);
        foreach (var (g, t) in new[] { ("★", "HQ"), ("■", "Fortress"), ("▲", "Town"), ("+", "Airbase") }) { L(g, "lg-g", legend, F.Mono); L(t, "lg-t", legend); }
        L("MODE", "sect", left, F.Display);
        var mode = E("mode", left);
        var ffa = new DawgsPanel { cut = 0f, fill = Css("#7cc94f"), line = Css("#7cc94f") }; ffa.AddToClassList("mode-b"); mode.Add(ffa); L("FREE FOR ALL", "mode-l on", ffa, F.Display);
        var tb = new DawgsPanel { cut = 0f, fill = new Color(0, 0, 0, 0), line = Css("#38422c") }; tb.AddToClassList("mode-b"); tb.AddToClassList("off"); mode.Add(tb); L("TEAM BATTLE · NOT IN UNITY YET", "mode-l", tb, F.Display);
        L("OPTIONS", "sect", left, F.Display);
        var opts = E("mode", left);
        fogB = new DawgsPanel { cut = 0f }; fogB.AddToClassList("mode-b"); opts.Add(fogB); fogL = L("", "mode-l", fogB, F.Display);
        fogB.tooltip = "Armies see only what their units, bases and Watchtowers see; Radar Stations show enemy units under it on the minimap";
        Click(fogB, () => { fog = !fog; RefreshFog(); SaveSetup(); });
        RefreshFog();
        var foot = E("setup-foot", left);
        Button(foot, "BACK", () => ShowScreen(mainScreen));
        Button(foot, "START BATTLE", () => Launch(Map), true);

        var right = E("setup-right", body);
        L("ARMIES", "sect", right, F.Display);
        armyList = E("army-list", right);
        armyCount = L("", "army-count", right, F.Mono);
        ffaLine = L("", "ffa-line", right);
        L("WIN: HOLD EVERY ZONE, OR WIPE OUT EVERY OTHER ARMY. LOSE: YOUR ARMY IS WIPED OUT.", "rules", right, F.Display);
        L("Every army fields the web game's kit in its own colours.", "note", right);
    }

    void RebuildSkirmish()
    {
        mapGrid.Clear(); cards.Clear();
        for (int i = 0; i < maps.maps.Count; i++)
        {
            int k = i; var m = maps.maps[i];
            var c = new DawgsPanel { cut = 8f, fill = new Color(0.05f, 0.07f, 0.04f, 0.8f), line = Css("#38422c") }; c.AddToClassList("map-card"); mapGrid.Add(c);
            var pv = E("map-pv", c);
            if (m.preview)
            {
                pv.style.backgroundImage = new StyleBackground(m.preview);
                float ar = m.width > 0 && m.height > 0 ? m.width / m.height : 1.5f;   // fit the picture's own shape in the box
                float w = 300f, h = 170f; if (ar > w / h) h = w / ar; else w = h * ar;
                pv.style.width = w; pv.style.height = h;
            }
            L(m.name, "map-n", c, F.Display);
            L($"{m.zones} zones · up to {m.maxPlayers} armies", "map-s", c, F.Mono);
            Click(c, () => { mapIdx = k; FitArmies(); RefreshSkirmish(); });
            cards.Add(c);
        }
        RefreshSkirmish();
    }

    void RefreshSkirmish()
    {
        for (int i = 0; i < cards.Count; i++)
        {
            var c = (DawgsPanel)cards[i]; bool on = i == mapIdx;
            c.line = on ? Css("#7cc94f") : Css("#38422c"); c.EnableInClassList("on", on); c.MarkDirtyRepaint();
        }
        armyList.Clear();
        Row(maps.factions.Count > 0 ? maps.factions[0] : null, "YOU", -1);
        for (int i = 0; i < ai.Count; i++) Row(maps.factions[ai[i]], "NORMAL", i);
        if (ai.Count < MaxAI)
        {
            var add = new DawgsPanel { cut = 6f, fill = new Color(0, 0, 0, 0), line = Css("#56643f") }; add.AddToClassList("add-ai"); armyList.Add(add);
            L("+ ADD AI PLAYER", null, add, F.Display);
            Click(add, () => { ai.Add(NextFaction(0)); RefreshSkirmish(); });
        }
        var m = Map;
        armyCount.text = m == null ? "" : $"{ai.Count} of {MaxAI} AI armies" + (ai.Count >= MaxAI ? $" · {m.name} is full" : "");
        ffaLine.text = $"Free for all · {ai.Count + 1} armies, every one hostile.";
        SaveSetup();
    }

    void Row(DawgsMapList.Faction f, string tag, int slot)
    {
        var r = E("army", armyList);
        var chip = new DawgsFlag(f != null ? Css(f.css) : Color.green); chip.AddToClassList("army-chip"); r.Add(chip);
        var name = L(f != null ? f.name : "Free Militia", "army-n" + (slot >= 0 ? " pick" : ""), r, F.Display);
        if (slot >= 0) Click(name, () => { ai[slot] = NextFaction(ai[slot]); RefreshSkirmish(); });
        L(tag, "army-tag", r, F.Display);
        if (slot >= 0 && ai.Count > 1) Click(L("×", "army-x", r, F.Mono), () => { ai.RemoveAt(slot); RefreshSkirmish(); });
    }

    /// the next AI army after `from` that nobody else is fielding
    int NextFaction(int from)
    {
        int n = maps.factions.Count;
        for (int s = 1; s < n; s++) { int f = 1 + (from - 1 + s + n - 1) % (n - 1); if (!ai.Contains(f)) return f; }
        return Mathf.Clamp(from, 1, n - 1);
    }

    // ---------------------------------------------------------------- loading and launching
    void BuildLoad()
    {
        var box = E("load-box", loadScreen);
        L("LOADING", "load-k", box, F.Display); L("SKIRMISH", "load-t", box, F.Display); loadMap = L("", "load-m", box, F.Display);
        var bar = E("load-bar", box); loadFill = E("load-fill", bar);
    }

    void Launch(DawgsMapList.Map m)
    {
        DawgsLaunch.mapId = m != null ? m.id : "";
        DawgsLaunch.aiCount = m != null ? ai.Count : -1;
        DawgsLaunch.aiFactions = m != null ? new List<int>(ai) : null;
        DawgsLaunch.fog = m != null && fog;
        loadMap.text = m != null ? m.name.ToUpperInvariant() : "DEVTEST · TEST TOWN";
        ShowScreen(loadScreen);
        StartCoroutine(LoadScene(m != null ? m.scene : maps.devtestScene));
    }

    IEnumerator LoadScene(string scene)
    {
        yield return null;
        var op = SceneManager.LoadSceneAsync(scene);
        if (op == null) { Debug.LogError("[Dawgs] scene not in the build: " + scene); ShowScreen(mainScreen); yield break; }
        while (!op.isDone) { loadFill.style.width = Length.Percent(Mathf.Clamp01(op.progress / 0.9f) * 100f); yield return null; }
    }

    void Quit()
    {
#if UNITY_EDITOR
        UnityEditor.EditorApplication.isPlaying = false;
#else
        Application.Quit();
#endif
    }

    void Update()
    {
        lineT += Time.unscaledDeltaTime;
        if (lineT > 9f && tagline != null) { lineT = 0f; lineIdx = (lineIdx + 1) % Lines.Length; tagline.text = Lines[lineIdx].ToUpperInvariant(); }
        if (nowName != null) nowName.text = rot && rot.CurrentName.Length > 0 ? rot.CurrentName : music && music.clip ? music.clip.name : "";
        if (UnityEngine.InputSystem.Keyboard.current != null && UnityEngine.InputSystem.Keyboard.current.escapeKey.wasPressedThisFrame && skirmishScreen.style.display == DisplayStyle.Flex)
            ShowScreen(mainScreen);
    }
}

/// the menu's backdrop: the game's dark green with a soft glow and faint rings round it
public class DawgsMenuBackdrop : VisualElement
{
    public DawgsMenuBackdrop()
    {
        pickingMode = PickingMode.Ignore; style.position = Position.Absolute; style.left = 0; style.top = 0; style.right = 0; style.bottom = 0;
        generateVisualContent += Draw;
    }
    void Draw(MeshGenerationContext ctx)
    {
        float w = layout.width, h = layout.height; if (w < 2f) return;
        var p = ctx.painter2D; var c = new Vector2(w * 0.72f, h * 0.58f);
        p.fillColor = new Color(0.07f, 0.09f, 0.06f, 1f);
        p.BeginPath(); p.MoveTo(Vector2.zero); p.LineTo(new Vector2(w, 0)); p.LineTo(new Vector2(w, h)); p.LineTo(new Vector2(0, h)); p.ClosePath(); p.Fill();
        // the glow: stacked translucent discs
        for (int i = 14; i >= 1; i--)
        {
            float r = i / 14f * w * 0.55f;
            p.fillColor = new Color(0.16f, 0.24f, 0.10f, 0.05f);
            p.BeginPath(); p.Arc(c, r, Angle.Degrees(0f), Angle.Degrees(360f)); p.Fill();
        }
        p.lineWidth = 1f; p.strokeColor = new Color(0.45f, 0.55f, 0.35f, 0.06f);
        for (float r = 22f; r < w * 1.1f; r += 22f) { p.BeginPath(); p.Arc(c, r, Angle.Degrees(0f), Angle.Degrees(360f)); p.Stroke(); }
    }
}

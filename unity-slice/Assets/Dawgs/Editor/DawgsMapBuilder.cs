// Dawgs Uprising -> Unity: the skirmish maps and the main menu.
//   Dawgs > Build Skirmish Maps     every map exported to MapData/<id> (tools/unity_export in the repo): the world, props,
//                                   terrain, ground and grass (the slice builder, pointed at the map by DawgsMapCtx), then
//                                   the game, HUD, music and effects copied from the Test Town skirmish, into
//                                   Scenes/Maps/<id>.unity, plus the map list the menu reads (Data/DawgsMaps.asset)
//   Dawgs > Build Main Menu         Scenes/DawgsMainMenu.unity: the title screen and skirmish setup (DawgsMenu)
// Both keep the build's scene list in order: the menu first, then Test Town, then the maps.
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.UIElements;

public static class DawgsMapBuilder
{
    const string Root = DawgsMapCtx.Root;
    const string SkirmishScene = Root + "/Scenes/DawgsSkirmish.unity";
    const string MenuScene = Root + "/Scenes/DawgsMainMenu.unity";
    const string ListPath = Root + "/Data/DawgsMaps.asset";

    [Serializable] class MapJson { public DGMapInfo map; public DGGrid grid; public DGZone[] zones; public DGFaction[] factions; }

    // what every map's battle shares with the Test Town skirmish (read from its scene)
    class Shared
    {
        public List<DawgsGame.UnitPrefab> prefabs; public List<DawgsFx.Sfx> sounds; public List<DawgsGame.Thumb> thumbs;
        public Material tracer, ring; public StyleSheet hudStyle; public PanelSettings panel;
        public List<DawgsMusicRotation.Track> tracks; public AudioClip wind, birds, gust; public Shader xShader; public List<DawgsExplosions.Kind> xKinds;
    }

    static void Dir(string p) { if (!AssetDatabase.IsValidFolder(p)) { var parent = Path.GetDirectoryName(p).Replace('\\', '/'); Dir(parent); AssetDatabase.CreateFolder(parent, Path.GetFileName(p)); } }
    static string ProjectDir => Path.GetDirectoryName(Application.dataPath);

    /// the maps waiting in MapData/ (each a folder with game_data.json)
    public static List<string> Exported()
    {
        string d = Path.Combine(ProjectDir, "MapData");
        if (!Directory.Exists(d)) return new List<string>();
        return Directory.GetDirectories(d).Select(Path.GetFileName).Where(id => DawgsMapCtx.Exists("MapData/" + id + "/game_data.json")).OrderBy(Order).ToList();
    }
    static int Order(string id) => Array.IndexOf(new[] { "twinvalleys", "fourcrowns", "hexfall", "isthmus" }, id) is int i && i >= 0 ? i : 99;

    [MenuItem("Dawgs/Build Skirmish Maps")]
    public static void BuildMenu()
    {
        if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
        Debug.Log("[Dawgs] " + BuildAll());
    }

    public static string BuildAll()
    {
        var log = new StringBuilder();
        foreach (var id in Exported()) log.AppendLine(BuildMap(id));
        log.AppendLine(BuildMainMenu());
        return log.ToString();
    }

    public static string BuildMap(string id)
    {
        var log = new StringBuilder($"== {id}\n");
        var t0 = DateTime.Now;
        try
        {
            var shared = ReadShared(log);
            DawgsMapCtx.UseMap(id);
            Dir(DawgsMapCtx.Gen); Dir(DawgsMapCtx.Baked); Dir(Root + "/Scenes/Maps"); Dir(Root + "/Data/Maps");
            CopyTextures(log);
            // the game's data as a TextAsset the battle reads
            string dataAsset = $"{Root}/Data/Maps/{id}.json";
            File.WriteAllText(Path.Combine(ProjectDir, dataAsset), DawgsMapCtx.ReadText(DawgsMapCtx.Data + "/game_data.json"));
            AssetDatabase.ImportAsset(dataAsset);
            var mj = JsonUtility.FromJson<MapJson>(DawgsMapCtx.ReadText(DawgsMapCtx.Data + "/game_data.json"));

            log.Append(DawgsSliceBuilder.Build());   // world, props, terrain, light, camera, water, ground, grass: saved to Scenes/Maps/<id>
            var scene = EditorSceneManager.OpenScene(DawgsMapCtx.Scene, OpenSceneMode.Single);
            log.AppendLine(DawgsRingFarmBuilder.PlaceOnOpenScene(mj.zones));   // (27.26) Keegan's Colony Ring Farms on their zones

            // the minimap picture, in the map's own shape
            int mw = 1024, mh = Mathf.Max(64, Mathf.RoundToInt(1024f * mj.grid.H / mj.grid.W));
            bool fog = RenderSettings.fog; RenderSettings.fog = false;
            string mp = DawgsMapCtx.Gen + "/minimap.png";
            File.WriteAllBytes(Path.Combine(ProjectDir, mp), DawgsPlayBuilder.RenderMinimap(mw, mh).EncodeToPNG());
            RenderSettings.fog = fog;
            AssetDatabase.ImportAsset(mp); DawgsPlayBuilder.UiTexture(mp);
            var minimap = AssetDatabase.LoadAssetAtPath<Texture2D>(mp);

            AddGame(shared, AssetDatabase.LoadAssetAtPath<TextAsset>(dataAsset), minimap);
            EditorSceneManager.MarkSceneDirty(scene);
            EditorSceneManager.SaveScene(scene, DawgsMapCtx.Scene);

            // the menu's entry for this map
            var list = MapList(mj.factions);
            list.maps.RemoveAll(m => m.id == id);
            list.maps.Add(new DawgsMapList.Map
            {
                id = id, name = mj.map != null && !string.IsNullOrEmpty(mj.map.name) ? mj.map.name : id, scene = Path.GetFileNameWithoutExtension(DawgsMapCtx.Scene),
                maxPlayers = mj.map != null && mj.map.maxPlayers > 0 ? mj.map.maxPlayers : 2, zones = mj.zones.Length, width = mj.grid.W, height = mj.grid.H, preview = minimap,
            });
            list.maps.Sort((a, b) => Order(a.id).CompareTo(Order(b.id)));
            EditorUtility.SetDirty(list);
            AssetDatabase.SaveAssets();
            UpdateBuildScenes();
            log.AppendLine($"done: {DawgsMapCtx.Scene} in {(DateTime.Now - t0).TotalSeconds:0} s");
        }
        catch (Exception e) { log.AppendLine("FAILED: " + e); Debug.LogException(e); }
        finally { DawgsMapCtx.UseSlice(); EditorUtility.ClearProgressBar(); }
        return log.ToString();
    }

    static Shared ReadShared(StringBuilder log)
    {
        EditorSceneManager.OpenScene(SkirmishScene, OpenSceneMode.Single);
        var g = UnityEngine.Object.FindFirstObjectByType<DawgsGame>();
        if (!g) throw new Exception("DawgsSkirmish.unity has no DawgsGame: run Dawgs > Build Playable Skirmish first");
        var s = new Shared
        {
            prefabs = new List<DawgsGame.UnitPrefab>(g.unitPrefabs), sounds = new List<DawgsFx.Sfx>(g.sounds), thumbs = new List<DawgsGame.Thumb>(g.thumbs),
            tracer = g.tracerMaterial, ring = g.ringMaterial,
        };
        var hud = UnityEngine.Object.FindFirstObjectByType<DawgsHud>(); if (hud) { s.hudStyle = hud.style; s.panel = hud.GetComponent<UIDocument>().panelSettings; }
        var psAsset = AssetDatabase.LoadAssetAtPath<PanelSettings>(Root + "/UI/DawgsPanelSettings.asset"); if (psAsset) s.panel = psAsset;   // the project's HUD panel, never an empty one from the open scene
        if (!s.hudStyle) s.hudStyle = AssetDatabase.LoadAssetAtPath<StyleSheet>(Root + "/UI/DawgsHud.uss");
        var rot = UnityEngine.Object.FindFirstObjectByType<DawgsMusicRotation>(); if (rot) s.tracks = new List<DawgsMusicRotation.Track>(rot.tracks);
        var amb = UnityEngine.Object.FindFirstObjectByType<DawgsAmbience>(); if (amb) { s.wind = amb.wind; s.birds = amb.birds; s.gust = amb.gust; }
        var xe = g.GetComponent<DawgsExplosions>(); if (xe) { s.xShader = xe.shader; s.xKinds = new List<DawgsExplosions.Kind>(xe.kinds); }
        log.AppendLine($"shared from the Test Town skirmish: {s.prefabs.Count} unit models, {s.sounds.Count} sounds, {s.thumbs.Count} thumbnails");
        return s;
    }

    static void CopyTextures(StringBuilder log)
    {
        string src = Path.Combine(ProjectDir, DawgsMapCtx.Data, "Baked"), dst = Path.Combine(ProjectDir, DawgsMapCtx.Baked);
        if (!Directory.Exists(src)) return;
        int n = 0;
        foreach (var f in Directory.GetFiles(src))
        {
            string o = Path.Combine(dst, Path.GetFileName(f));
            // compare contents, not just sizes: a re-export renumbers its textures, and a different texture can have the same size
            if (File.Exists(o) && new FileInfo(o).Length == new FileInfo(f).Length && System.Linq.Enumerable.SequenceEqual(File.ReadAllBytes(o), File.ReadAllBytes(f))) continue;
            File.Copy(f, o, true); n++;
        }
        AssetDatabase.Refresh();
        foreach (var guid in AssetDatabase.FindAssets("t:Texture2D", new[] { DawgsMapCtx.Baked }))
        {
            var ti = AssetImporter.GetAtPath(AssetDatabase.GUIDToAssetPath(guid)) as TextureImporter; if (ti == null) continue;
            if (ti.maxTextureSize != 4096) { ti.maxTextureSize = 4096; ti.SaveAndReimport(); }
        }
        log.AppendLine($"textures: {n} copied");
    }

    static void AddGame(Shared s, TextAsset data, Texture2D minimap)
    {
        var gameGo = new GameObject("Dawgs Game");
        var game = gameGo.AddComponent<DawgsGame>();
        game.dataJson = data; game.unitPrefabs = s.prefabs; game.sounds = s.sounds; game.thumbs = s.thumbs;
        game.tracerMaterial = s.tracer; game.ringMaterial = s.ring; game.minimap = minimap;
        var cmd = gameGo.AddComponent<DawgsCommand>(); cmd.game = game;
        DawgsGraphicsSetup.AttachDecals(gameGo);           // craters, scorch marks and tank tracks
        if (s.xShader)
        {
            var xe = gameGo.AddComponent<DawgsExplosions>(); xe.shader = s.xShader;
            xe.kinds = s.xKinds.Select(k => new DawgsExplosions.Kind { key = k.key, colour = k.colour, glow = k.glow, flow = k.flow, cols = k.cols, frames = k.frames, life = k.life, hold = k.hold, fade = k.fade, size = k.size, v0 = k.v0, flowRange = k.flowRange, lift = k.lift, noRot = k.noRot }).ToList();
        }
        var hudGo = new GameObject("HUD");
        var docu = hudGo.AddComponent<UIDocument>();
        // loaded here, not kept from ReadShared: opening the map's scenes unloads assets nothing holds, and a panel settings unloaded
        // in between is saved as an empty slot (the battle then has no HUD)
        docu.panelSettings = AssetDatabase.LoadAssetAtPath<PanelSettings>(Root + "/UI/DawgsPanelSettings.asset") ?? s.panel;
        var hud = hudGo.AddComponent<DawgsHud>(); hud.game = game; hud.cmd = cmd; hud.style = AssetDatabase.LoadAssetAtPath<StyleSheet>(Root + "/UI/DawgsHud.uss") ?? s.hudStyle;
        cmd.hud = hud;
        var es = new GameObject("EventSystem");
        es.AddComponent<UnityEngine.EventSystems.EventSystem>();
        es.AddComponent<UnityEngine.InputSystem.UI.InputSystemUIInputModule>();
        var rts = UnityEngine.Object.FindFirstObjectByType<DawgsRtsCamera>();
        if (rts) { rts.keyTurn = false; rts.dragTilt = false; rts.minDistance = 14f; EditorUtility.SetDirty(rts); }
        // the music rotation and the ambience, as in the Test Town skirmish
        var music = GameObject.Find("Music");
        if (music && s.tracks != null && s.tracks.Count > 0)
        {
            var src = music.GetComponent<AudioSource>(); src.loop = false; src.clip = s.tracks[0].clip;
            var rot = music.AddComponent<DawgsMusicRotation>(); rot.tracks = new List<DawgsMusicRotation.Track>(s.tracks);
        }
        if (s.wind)
        {
            var amb = new GameObject("Ambience").AddComponent<DawgsAmbience>();
            amb.wind = s.wind; amb.birds = s.birds; amb.gust = s.gust;
        }
    }

    static DawgsMapList MapList(DGFaction[] factions)
    {
        var list = AssetDatabase.LoadAssetAtPath<DawgsMapList>(ListPath);
        if (!list && File.Exists(Path.Combine(ProjectDir, ListPath))) AssetDatabase.DeleteAsset(ListPath);   // made before its script had its own file
        if (!list) { list = ScriptableObject.CreateInstance<DawgsMapList>(); AssetDatabase.CreateAsset(list, ListPath); }
        if (factions != null && factions.Length > 1)
            list.factions = factions.Select(f => new DawgsMapList.Faction { name = f.name, shortName = f.@short, css = f.css }).ToList();
        list.maps.RemoveAll(m => m == null || string.IsNullOrEmpty(m.id) || !File.Exists(Path.Combine(ProjectDir, Root + "/Scenes/Maps/" + m.scene + ".unity")));
        return list;
    }

    // ------------------------------------------------------------------ the main menu
    [MenuItem("Dawgs/Build Main Menu")]
    public static void MainMenuItem() { if (EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) Debug.Log("[Dawgs] " + BuildMainMenu()); }

    public static string BuildMainMenu()
    {
        var shared = ReadShared(new StringBuilder());
        var list = MapList(null);
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        var camGo = new GameObject("Menu Camera"); camGo.tag = "MainCamera";
        var cam = camGo.AddComponent<Camera>(); cam.clearFlags = CameraClearFlags.SolidColor; cam.backgroundColor = new Color(0.07f, 0.09f, 0.06f);
        camGo.AddComponent<AudioListener>();
        // the main theme first, then the rest of the rotation
        var music = new GameObject("Music").AddComponent<AudioSource>();
        music.playOnAwake = false; music.loop = false; music.spatialBlend = 0f; music.volume = 0.45f;
        if (shared.tracks != null && shared.tracks.Count > 0)
        {
            var rot = music.gameObject.AddComponent<DawgsMusicRotation>();
            rot.tracks = shared.tracks.OrderBy(t => t.id == "theme" ? 0 : 1).ToList();
            music.clip = rot.tracks[0].clip;
        }
        var ui = new GameObject("Menu");
        var docu = ui.AddComponent<UIDocument>(); docu.panelSettings = shared.panel;
        var menu = ui.AddComponent<DawgsMenu>(); menu.maps = list; menu.music = music;
        menu.style = AssetDatabase.LoadAssetAtPath<StyleSheet>(Root + "/UI/DawgsMenu.uss");
        var es = new GameObject("EventSystem");
        es.AddComponent<UnityEngine.EventSystems.EventSystem>();
        es.AddComponent<UnityEngine.InputSystem.UI.InputSystemUIInputModule>();
        RenderSettings.fog = false; RenderSettings.skybox = null;
        EditorSceneManager.SaveScene(scene, MenuScene);
        UpdateBuildScenes();
        return $"main menu: {list.maps.Count} maps, {list.factions.Count} armies -> {MenuScene}";
    }

    /// the build's scenes: the menu first (it opens the game), Test Town, then every map
    public static void UpdateBuildScenes()
    {
        var want = new List<string>();
        if (File.Exists(Path.Combine(ProjectDir, MenuScene))) want.Add(MenuScene);
        if (File.Exists(Path.Combine(ProjectDir, SkirmishScene))) want.Add(SkirmishScene);
        string md = Path.Combine(ProjectDir, Root + "/Scenes/Maps");
        if (Directory.Exists(md)) want.AddRange(Directory.GetFiles(md, "*.unity").Select(f => Root + "/Scenes/Maps/" + Path.GetFileName(f)).OrderBy(p => Order(Path.GetFileNameWithoutExtension(p))));
        var rest = EditorBuildSettings.scenes.Where(s => !want.Contains(s.path) && s.path != Root + "/Scenes/DawgsTestTown.unity");
        EditorBuildSettings.scenes = want.Select(p => new EditorBuildSettingsScene(p, true)).Concat(rest).ToArray();
    }
}

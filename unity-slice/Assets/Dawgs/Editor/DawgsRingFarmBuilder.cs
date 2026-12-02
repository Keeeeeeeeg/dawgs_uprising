// Dawgs Uprising -> Unity: Keegan's Colony Ring Farm v11 (blender/ring_farm on the repo's unity-switch branch), the walled farm
// compounds the web game lays on its skirmish maps since 27.26. Their FBX models and 2K baked PBR maps are in Env/RingFarm.
//   Setup()             texture import settings (per Keegan's CLAUDE_IMPLEMENTATION.md), the materials (URP Lit with his
//                       Unity mask map for the buildings; see-through ground decal and canal; alpha-cut crop cards in Dawgs/Lit
//                       like the ground plants; additive scan cone; team glow tinted at runtime) and one prefab per variant
//                       (RingFarm_<size>_<biome>_intact) with its floodlights and a DawgsRingFarm to run it
//   PlaceOnOpenScene()  one farm per ring-farm zone of the map (exported with its size, biome and turn): centred on the zone,
//                       turned like the web game's, the ground decal's rim draped over the land past the wall as the web game
//                       does. Called by Dawgs > Build Skirmish Maps; Dawgs > Ring Farms > Place On Open Map redoes the open map.
// Axes: the web game turns a farm by -gate about y (three.js) and the map export mirrors z; the FBX import mirrors x. Together:
// a Unity yaw of 180 deg + gate.
// (27.28) each prefab also carries the variant's rubble model (hidden; DawgsRingFarm swaps to it when the farm is shot down), the
// wheat uses a card with separate stalks and ears (tex/crop_wheat2_*), and placing a farm measures each fighting deck's floor
// (a ray down onto the model) for the soldiers who man it.
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;

public static class DawgsRingFarmBuilder
{
    public const string Dir = "Assets/Dawgs/Env/RingFarm";
    static readonly string[] Tags = { "landmark_temp_intact", "landmark_desert_intact", "compact_temp_intact", "compact_desert_intact" };
    static readonly string[] RubbleTags = { "landmark_temp_rubble", "landmark_desert_rubble", "compact_temp_rubble", "compact_desert_rubble" };
    // outer wall radius and ground decal radius (m), from Keegan's meta files
    static readonly Dictionary<string, (float Ro, float dr)> Size = new Dictionary<string, (float, float)> { { "landmark", (28.8f, 39.3f) }, { "compact", (19.0f, 29.5f) } };
    static readonly Color Warm = new Color(1f, 0.89f, 0.78f);   // ~4800 K

    [System.Serializable] class MapJson { public DGZone[] zones; }

    [MenuItem("Dawgs/Ring Farms/Rebuild Prefabs")]
    public static void SetupMenu() => Debug.Log("[Dawgs] " + Setup());

    [MenuItem("Dawgs/Ring Farms/Place On Open Map")]
    public static void PlaceMenu()
    {
        var g = Object.FindFirstObjectByType<DawgsGame>();
        if (!g || !g.dataJson) { Debug.LogWarning("[Dawgs] open a skirmish map first"); return; }
        Debug.Log("[Dawgs] " + PlaceOnOpenScene(JsonUtility.FromJson<MapJson>(g.dataJson.text).zones));
        EditorSceneManager.MarkSceneDirty(EditorSceneManager.GetActiveScene());
    }

    // ------------------------------------------------------------------ textures, materials, prefabs
    public static string Setup()
    {
        var log = new StringBuilder();
        int n = 0;
        foreach (var guid in AssetDatabase.FindAssets("t:Texture2D", new[] { Dir + "/tex" }))
        {
            string p = AssetDatabase.GUIDToAssetPath(guid), f = Path.GetFileNameWithoutExtension(p);
            var ti = AssetImporter.GetAtPath(p) as TextureImporter; if (!ti) continue;
            bool normal = f.EndsWith("_n"), linear = f.EndsWith("_maskmap") || f.EndsWith("_orm") || f.EndsWith("_mask"), crop = f.StartsWith("crop_");
            ti.textureType = normal ? TextureImporterType.NormalMap : TextureImporterType.Default;
            ti.sRGBTexture = !normal && !linear;
            ti.alphaSource = f.EndsWith("_rgba") ? TextureImporterAlphaSource.FromInput : (linear ? TextureImporterAlphaSource.FromInput : TextureImporterAlphaSource.None);
            ti.alphaIsTransparency = f.EndsWith("_rgba");
            ti.mipmapEnabled = true; ti.anisoLevel = 8;
            ti.maxTextureSize = crop ? 1024 : 2048;
            ti.textureCompression = TextureImporterCompression.CompressedHQ;
            if (crop && f.EndsWith("_rgba")) { ti.mipMapsPreserveCoverage = true; ti.alphaTestReferenceValue = 0.45f; }
            ti.wrapModeU = crop ? TextureWrapMode.Repeat : TextureWrapMode.Clamp; ti.wrapModeV = TextureWrapMode.Clamp;
            ti.SaveAndReimport(); n++;
        }
        log.AppendLine($"ring farm textures: {n} set up");
        foreach (var p in Directory.GetFiles(Dir + "/fbx", "*.fbx"))
        {
            var mi = AssetImporter.GetAtPath(p.Replace('\\', '/')) as ModelImporter; if (!mi) continue;
            if (mi.materialImportMode != ModelImporterMaterialImportMode.None || mi.importCameras || mi.importLights || mi.importAnimation)
            { mi.materialImportMode = ModelImporterMaterialImportMode.None; mi.importCameras = false; mi.importLights = false; mi.importAnimation = false; mi.SaveAndReimport(); }
        }
        if (!AssetDatabase.IsValidFolder(Dir + "/Materials")) AssetDatabase.CreateFolder(Dir, "Materials");
        foreach (var tag in Tags)
        {
            if (!File.Exists($"{Dir}/fbx/ring_farm_{tag}.fbx")) { log.AppendLine($"  {tag}: no model"); continue; }
            var go = BuildPrefab(tag, out string info); log.AppendLine($"  {tag}: {info}");
        }
        AssetDatabase.SaveAssets();
        return log.ToString();
    }

    static Texture2D T(string name) => AssetDatabase.LoadAssetAtPath<Texture2D>($"{Dir}/tex/{name}.png");

    static Material MatAsset(string name, string shader)
    {
        string p = $"{Dir}/Materials/{name}.mat";
        var m = AssetDatabase.LoadAssetAtPath<Material>(p);
        if (!m) { m = new Material(Shader.Find(shader)); AssetDatabase.CreateAsset(m, p); }
        m.shader = Shader.Find(shader);
        m.shaderKeywords = new string[0];
        return m;
    }

    static void Opaque(Material m, bool twoSided)
    {
        m.SetFloat("_Surface", 0f); m.SetFloat("_Blend", 0f); m.SetFloat("_AlphaClip", 0f);
        m.SetFloat("_SrcBlend", 1f); m.SetFloat("_DstBlend", 0f); m.SetFloat("_SrcBlendAlpha", 1f); m.SetFloat("_DstBlendAlpha", 0f); m.SetFloat("_ZWrite", 1f);
        m.SetFloat("_Cull", twoSided ? 0f : 2f); m.doubleSidedGI = twoSided;
        m.SetOverrideTag("RenderType", "Opaque"); m.renderQueue = -1;
        m.SetShaderPassEnabled("ShadowCaster", true); m.SetShaderPassEnabled("DepthOnly", true); m.SetShaderPassEnabled("DepthNormals", true);
    }
    static void Transparent(Material m, bool additive, int queue, bool twoSided)
    {
        m.SetFloat("_Surface", 1f); m.SetFloat("_Blend", additive ? 2f : 0f); m.SetFloat("_AlphaClip", 0f);
        m.SetFloat("_SrcBlend", (float)BlendMode.SrcAlpha); m.SetFloat("_DstBlend", additive ? (float)BlendMode.One : (float)BlendMode.OneMinusSrcAlpha);
        m.SetFloat("_SrcBlendAlpha", 1f); m.SetFloat("_DstBlendAlpha", additive ? 1f : (float)BlendMode.OneMinusSrcAlpha); m.SetFloat("_ZWrite", 0f);
        m.SetFloat("_Cull", twoSided ? 0f : 2f);
        m.EnableKeyword("_SURFACE_TYPE_TRANSPARENT"); m.SetOverrideTag("RenderType", "Transparent"); m.renderQueue = queue;
        m.SetShaderPassEnabled("ShadowCaster", false); m.SetShaderPassEnabled("DepthOnly", false); m.SetShaderPassEnabled("DepthNormals", false);
    }
    static void Normal(Material m, Texture2D n, float scale = 1f) { if (!n) return; m.SetTexture("_BumpMap", n); m.SetFloat("_BumpScale", scale); m.EnableKeyword("_NORMALMAP"); }

    static Dictionary<string, Material> Materials(string tag)
    {
        var M = new Dictionary<string, Material>();
        string lit = "Universal Render Pipeline/Lit";

        var arch = MatAsset("MAT_Arch_" + tag, lit); Opaque(arch, true);
        arch.SetTexture("_BaseMap", T(tag + "_arch_c")); arch.SetColor("_BaseColor", Color.white);
        var mask = T(tag + "_arch_maskmap");   // R metallic, G occlusion, A smoothness
        arch.SetTexture("_MetallicGlossMap", mask); arch.SetFloat("_SmoothnessTextureChannel", 0f); arch.SetFloat("_Smoothness", 1f); arch.SetFloat("_Metallic", 1f);
        arch.EnableKeyword("_METALLICSPECGLOSSMAP");
        arch.SetTexture("_OcclusionMap", mask); arch.SetFloat("_OcclusionStrength", 1f); arch.EnableKeyword("_OCCLUSIONMAP");
        Normal(arch, T(tag + "_arch_n"));
        arch.SetTexture("_EmissionMap", T(tag + "_arch_e")); arch.SetColor("_EmissionColor", Color.white * 1.6f); arch.EnableKeyword("_EMISSION");
        arch.globalIlluminationFlags = MaterialGlobalIlluminationFlags.RealtimeEmissive;
        arch.enableInstancing = true; M["arch"] = arch;

        var ground = MatAsset("MAT_Ground_" + tag, lit); Transparent(ground, false, 2510, false);
        ground.SetTexture("_BaseMap", T(tag + "_ground_rgba")); ground.SetColor("_BaseColor", Color.white);
        Normal(ground, T(tag + "_ground_n")); ground.SetFloat("_Smoothness", 0.15f); ground.SetFloat("_Metallic", 0f);
        ground.SetFloat("_ReceiveShadows", 1f); M["ground"] = ground;

        var water = MatAsset("MAT_Water_" + tag, lit); Transparent(water, false, 2520, true);
        water.SetColor("_BaseColor", new Color(0.04f, 0.16f, 0.20f, 0.86f)); water.SetFloat("_Smoothness", 0.92f); water.SetFloat("_Metallic", 0f);
        M["water"] = water;

        var glow = MatAsset("MAT_TeamGlow_" + tag, lit); Opaque(glow, true);
        glow.SetColor("_BaseColor", DawgsRingFarm.Neutral); glow.SetFloat("_Smoothness", 0.6f);
        glow.SetColor("_EmissionColor", DawgsRingFarm.Neutral * 0.8f); glow.EnableKeyword("_EMISSION");
        glow.globalIlluminationFlags = MaterialGlobalIlluminationFlags.RealtimeEmissive; M["team"] = glow;

        var cone = MatAsset("MAT_ScanCone", "Universal Render Pipeline/Unlit"); Transparent(cone, true, 3010, true);
        cone.SetColor("_BaseColor", new Color(0.10f, 0.82f, 0.96f, 0.22f)); M["cone"] = cone;

        foreach (var crop in new[] { ("wheat", 0.26f), ("soy", 0.38f) })
        {   // alpha-cut, two-sided cards: Dawgs/Lit, lit softly like the ground plants
            var c = MatAsset("MAT_Crop_" + crop.Item1, "Dawgs/Lit");
            var ct = T("crop_" + crop.Item1 + "2_rgba") ?? T("crop_" + crop.Item1 + "_rgba");
            c.SetTexture("_BaseMap", ct); c.SetColor("_BaseColor", Color.white);
            c.SetFloat("_VertexColor", 0f); c.SetFloat("_Cutoff", 0.45f); c.SetFloat("_Cull", 0f);
            c.SetFloat("_Smoothness", crop.Item2 * 0.5f); c.SetFloat("_Metallic", 0f);
            if (c.HasProperty("_CardUp")) c.SetFloat("_CardUp", 0.4f);
            c.renderQueue = 2450; c.enableInstancing = true; M[crop.Item1] = c;
        }
        foreach (var m in M.Values) EditorUtility.SetDirty(m);
        return M;
    }

    static float[][] Floodlights(string tag)
    {   // the floodlight sockets (y-up, glTF axes) from Keegan's meta file
        string p = $"{Dir}/meta/{tag}.json"; if (!File.Exists(p)) return new float[0][];
        string s = File.ReadAllText(p); int i = s.IndexOf("\"floodlights\""); if (i < 0) return new float[0][];
        int a = s.IndexOf('[', i), depth = 0, b = a;
        for (; b < s.Length; b++) { if (s[b] == '[') depth++; else if (s[b] == ']' && --depth == 0) break; }
        var nums = System.Text.RegularExpressions.Regex.Matches(s.Substring(a, b - a), @"-?\d+(\.\d+)?").Cast<System.Text.RegularExpressions.Match>().Select(m => float.Parse(m.Value, System.Globalization.CultureInfo.InvariantCulture)).ToArray();
        var res = new List<float[]>(); for (int k = 0; k + 2 < nums.Length; k += 3) res.Add(new[] { nums[k], nums[k + 1], nums[k + 2] });
        return res.ToArray();
    }
    static float[] Socket(string tag, string key)
    {
        string p = $"{Dir}/meta/{tag}.json"; if (!File.Exists(p)) return null;
        string s = File.ReadAllText(p); int i = s.IndexOf("\"" + key + "\""); if (i < 0) return null;
        int a = s.IndexOf('[', i), b = s.IndexOf(']', a);
        return s.Substring(a + 1, b - a - 1).Split(',').Select(v => float.Parse(v.Trim(), System.Globalization.CultureInfo.InvariantCulture)).ToArray();
    }

    static GameObject BuildPrefab(string tag, out string info)
    {
        var fbx = AssetDatabase.LoadAssetAtPath<GameObject>($"{Dir}/fbx/ring_farm_{tag}.fbx");
        var M = Materials(tag);
        var root = new GameObject("RingFarm_" + tag);
        var model = Object.Instantiate(fbx, root.transform, false); model.name = "Model";
        var so = model.transform.Find("Sockets"); if (so) Object.DestroyImmediate(so.gameObject);
        int tris = 0;
        Paint(model, M, ref tris);
        // the rubble it becomes when shot down
        string rtag = tag.Replace("_intact", "_rubble");
        var rfbx = AssetDatabase.LoadAssetAtPath<GameObject>($"{Dir}/fbx/ring_farm_{rtag}.fbx");
        GameObject rubble = null;
        if (rfbx)
        {
            rubble = Object.Instantiate(rfbx, root.transform, false); rubble.name = "Rubble";
            var rso = rubble.transform.Find("Sockets"); if (rso) Object.DestroyImmediate(rso.gameObject);
            int rt = 0; Paint(rubble, Materials(rtag), ref rt);
            foreach (var r in rubble.GetComponentsInChildren<MeshRenderer>(true)) if (r.name.StartsWith("Agri_Drone") || r.name.StartsWith("Capture_TeamGlow") || r.name.StartsWith("Gate_SW_Door_Team")) r.enabled = false;
            rubble.SetActive(false);
        }
        var lights = Lights(tag, root);
        var rf = root.AddComponent<DawgsRingFarm>();
        rf.intact = model; rf.rubble = rubble;
        rf.size = tag.StartsWith("landmark") ? "landmark" : "compact";
        var mt = model.transform;
        rf.gateDoor = mt.Find("Gate_SW_Door"); rf.drone = mt.Find("Agri_Drone_Air"); rf.scanCone = rf.drone ? rf.drone.Find("Agri_Drone_ScanCone") : null;
        rf.teamGlow = model.GetComponentsInChildren<MeshRenderer>(true).Where(r => r.name.StartsWith("Capture_TeamGlow") || r.name.StartsWith("Gate_SW_Door_Team")).Cast<Renderer>().ToArray();
        rf.floodlights = lights.ToArray();
        var gs = Socket(tag, "gate_sw"); if (gs != null) rf.gateLocal = new Vector3(-gs[0], 0f, gs[2]);
        string path = $"{Dir}/RingFarm_{tag}.prefab";
        var prefab = PrefabUtility.SaveAsPrefabAsset(root, path);
        Object.DestroyImmediate(root);
        info = $"{tris} tris, rubble {(rubble ? "yes" : "no")}, {lights.Count} floodlights, gate {(rf.gateDoor ? "yes" : "no")}, drone {(rf.drone ? "yes" : "no")}, glow strips {rf.teamGlow.Length} -> {path}";
        return prefab;
    }

    static void Paint(GameObject model, Dictionary<string, Material> M, ref int tris)
    {
        foreach (var r in model.GetComponentsInChildren<MeshRenderer>(true))
        {
            string n = r.name; Material m; bool shadow = true;
            if (n.StartsWith("Ground_Decal")) { m = M["ground"]; shadow = false; }
            else if (n.StartsWith("Canal_Water")) { m = M["water"]; shadow = false; }
            else if (n.StartsWith("Agri_Drone_ScanCone")) { m = M["cone"]; shadow = false; }
            else if (n.StartsWith("Capture_TeamGlow") || n.StartsWith("Gate_SW_Door_Team")) { m = M["team"]; shadow = false; }
            else if (n.StartsWith("Crop_Wheat")) m = M["wheat"];
            else if (n.StartsWith("Crop_Soy")) m = M["soy"];
            else m = M["arch"];
            r.sharedMaterial = m;
            r.shadowCastingMode = shadow ? ShadowCastingMode.On : ShadowCastingMode.Off;
            r.receiveShadows = !n.StartsWith("Agri_Drone_ScanCone");
            r.lightProbeUsage = LightProbeUsage.Off; r.reflectionProbeUsage = ReflectionProbeUsage.BlendProbes;
            var mf = r.GetComponent<MeshFilter>(); if (mf && mf.sharedMesh) tris += (int)mf.sharedMesh.GetIndexCount(0) / 3;
        }
    }

    static List<Light> Lights(string tag, GameObject root)
    {   // floodlights: warm spots on the tower heads, aimed in at the centre and down
        var lights = new List<Light>();
        var lg = new GameObject("Floodlights"); lg.transform.SetParent(root.transform, false);
        foreach (var f in Floodlights(tag))
        {
            var p = new Vector3(-f[0], f[1], f[2]);   // glTF -> this import (x mirrored)
            var flat = new Vector3(-p.x, 0f, -p.z).normalized;
            var dir = flat * Mathf.Cos(52f * Mathf.Deg2Rad) + Vector3.down * Mathf.Sin(52f * Mathf.Deg2Rad);
            var go = new GameObject("Floodlight"); go.transform.SetParent(lg.transform, false);
            go.transform.localPosition = p - flat * 0.4f; go.transform.localRotation = Quaternion.LookRotation(dir);
            var L = go.AddComponent<Light>(); L.type = LightType.Spot; L.color = Warm; L.intensity = 4f; L.range = tag.StartsWith("landmark") ? 46f : 32f;
            L.spotAngle = 68f; L.innerSpotAngle = 38f; L.shadows = LightShadows.None; L.renderMode = LightRenderMode.Auto;
            lights.Add(L);
        }
        return lights;
    }

    // ------------------------------------------------------------------ placing them on a map
    public static string PlaceOnOpenScene(DGZone[] zones)
    {
        var farms = (zones ?? new DGZone[0]).Where(z => !string.IsNullOrEmpty(z.farmSize)).ToList();
        var old = GameObject.Find("Ring Farms"); if (old) Object.DestroyImmediate(old);
        if (farms.Count == 0) return "ring farms: none on this map";
        if (Tags.Any(t => !File.Exists($"{Dir}/RingFarm_{t}.prefab"))) Setup();
        var terrain = Terrain.activeTerrain;
        string scene = EditorSceneManager.GetActiveScene().name, gen = $"Assets/Dawgs/Generated/Maps/{scene}/RingFarm";
        if (!AssetDatabase.IsValidFolder(gen)) { var parent = Path.GetDirectoryName(gen).Replace('\\', '/'); if (AssetDatabase.IsValidFolder(parent)) AssetDatabase.CreateFolder(parent, "RingFarm"); else gen = Dir + "/Generated"; }
        if (!AssetDatabase.IsValidFolder(gen)) AssetDatabase.CreateFolder(Path.GetDirectoryName(gen).Replace('\\', '/'), Path.GetFileName(gen));
        var parentGo = new GameObject("Ring Farms");
        var log = new StringBuilder($"ring farms: {farms.Count}:");
        foreach (var z in farms)
        {
            string bio = z.farmBio == "desert" ? "desert" : "temp", size = z.farmSize == "compact" ? "compact" : "landmark", tag = $"{size}_{bio}_intact";
            var prefab = AssetDatabase.LoadAssetAtPath<GameObject>($"{Dir}/RingFarm_{tag}.prefab");
            if (!prefab) { log.Append($" {z.name} (no {tag})"); continue; }
            var go = (GameObject)PrefabUtility.InstantiatePrefab(prefab, parentGo.transform);
            go.name = "Ring Farm " + z.name;
            var c = new Vector3(z.x, 0f, -z.z);
            c.y = terrain ? terrain.SampleHeight(c) + terrain.transform.position.y : z.y;
            go.transform.SetPositionAndRotation(c, Quaternion.Euler(0f, 180f + z.gate * Mathf.Rad2Deg, 0f));
            var rf = go.GetComponent<DawgsRingFarm>(); rf.zoneName = z.name;
            Drape(go, size, terrain, $"{gen}/{Safe(z.name)}_decal.asset");
            if (z.HasFarm) rf.deckY = DeckFloors(go, z.farm2, c.y);
            PrefabUtility.RecordPrefabInstancePropertyModifications(rf); EditorUtility.SetDirty(rf);   // keep the per-farm fields in the scene
            log.Append($" {z.name} ({size}, {bio})");
        }
        return log.ToString();
    }

    /// each fighting deck's floor: rays down onto the farm's walls (temporary colliders), the middle of five
    static float[] DeckFloors(GameObject farm, DGFarm F, float baseY)
    {
        var tmp = new List<MeshCollider>();
        var model = farm.GetComponent<DawgsRingFarm>().intact ?? farm;
        foreach (var mf in model.GetComponentsInChildren<MeshFilter>(true))
        {
            string n = mf.name;
            if (!mf.sharedMesh || n.StartsWith("Ground_Decal") || n.StartsWith("Canal_Water") || n.StartsWith("Crop_") || n.StartsWith("Agri_Drone") || n.StartsWith("Capture_TeamGlow")) continue;
            var mc = mf.gameObject.AddComponent<MeshCollider>(); mc.sharedMesh = mf.sharedMesh; tmp.Add(mc);
        }
        Physics.SyncTransforms();
        var res = new float[F.decks.Length];
        for (int i = 0; i < F.decks.Length; i++)
        {
            var d = F.decks[i]; var p = new Vector3(d.x, 0f, -d.z); var ys = new List<float>();
            foreach (var o in new[] { Vector2.zero, new Vector2(0.45f, 0f), new Vector2(-0.45f, 0f), new Vector2(0f, 0.45f), new Vector2(0f, -0.45f) })
            {
                var from = new Vector3(p.x + o.x, baseY + 25f, p.z + o.y);
                foreach (var h in Physics.RaycastAll(from, Vector3.down, 40f).OrderBy(h => h.distance))
                    if (h.collider is MeshCollider m && tmp.Contains(m)) { ys.Add(h.point.y); break; }
            }
            ys.Sort();
            res[i] = ys.Count > 0 ? ys[ys.Count / 2] + 0.02f : baseY + (d.lv == 0 ? 4.5f : 3f);
        }
        foreach (var mc in tmp) Object.DestroyImmediate(mc);
        return res;
    }

    static string Safe(string s) => new string(s.Select(ch => char.IsLetterOrDigit(ch) ? ch : '_').ToArray());

    /// the ground decal: level (and lifted a little off the pad) inside the wall, following the land beyond it
    static void Drape(GameObject farm, string size, Terrain terrain, string path)
    {   // the intact model's decal and the rubble's (each in its own asset)
        int k = 0;
        foreach (var mf in farm.GetComponentsInChildren<MeshFilter>(true).Where(f => f.name.StartsWith("Ground_Decal")).ToList())
        {
            var top = mf.transform; while (top.parent && top.parent != farm.transform) top = top.parent;
            DrapeOne(mf, top, size, terrain, k == 0 ? path : path.Replace("_decal.asset", $"_decal{k}.asset")); k++;
        }
    }
    static void DrapeOne(MeshFilter mf, Transform model, string size, Terrain terrain, string path)
    {
        if (!mf || !mf.sharedMesh) return;
        var src = mf.sharedMesh; var mesh = Object.Instantiate(src); mesh.name = Path.GetFileNameWithoutExtension(path);
        var v = mesh.vertices; var tr = mf.transform; float Ro = Size[size].Ro;
        for (int i = 0; i < v.Length; i++)
        {
            Vector3 w = tr.TransformPoint(v[i]);
            Vector3 l = model ? model.InverseTransformPoint(w) : v[i];
            float r = new Vector2(l.x, l.z).magnitude;
            if (r < Ro + 1f || !terrain) { v[i].y += 0.05f; continue; }
            float h = terrain.SampleHeight(w) + terrain.transform.position.y + 0.08f;
            float k = Mathf.Clamp01((r - (Ro + 1f)) / 3f);   // ease from the pad onto the land over 3 m
            v[i] = tr.InverseTransformPoint(new Vector3(w.x, Mathf.Lerp(w.y + 0.05f, h, k), w.z));
        }
        mesh.vertices = v; mesh.RecalculateBounds();
        var existing = AssetDatabase.LoadAssetAtPath<Mesh>(path);
        if (existing) { EditorUtility.CopySerialized(mesh, existing); Object.DestroyImmediate(mesh); mesh = existing; }
        else AssetDatabase.CreateAsset(mesh, path);
        mf.sharedMesh = mesh;
    }
}

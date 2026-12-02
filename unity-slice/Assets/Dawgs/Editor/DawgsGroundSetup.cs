// Dawgs Uprising -> Unity: the realistic "Rugged" ground.
//   Dawgs > Install Realistic Ground
//     layers    grass  = ambientCG Grass004 (CC0), 7 m tile        (was the web game's procedural grass)
//               meadow = Poly Haven aerial_grass_rock (CC0), 14 m  (was the procedural meadow): grassy rock
//               dirt and sand stay as they were
//     shader    Dawgs/Terrain Lit (URP Terrain Lit + anti-tiling, slope rock and macro colour), on the shared
//               DawgsTerrain material every map uses
//     grass     the 3D grass tufts on every map tinted to sit on the new grass
// The layers and the material are shared assets, so one install covers every map; DawgsSurfaceBuilder and
// DawgsEnvBuilder call Apply / TintGrass when they rebuild a map.
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

public static class DawgsGroundSetup
{
    const string Real = "Assets/Dawgs/Textures/Surface/Real";
    const string Gen = "Assets/Dawgs/Generated/Surface";
    public const string ShaderName = "Dawgs/Terrain Lit";

    // layer name -> texture set, tile (m), normal strength, smoothness
    static readonly (string layer, string tex, float tile, float normal, float smooth)[] Sets =
    {
        ("grass",  "grass_real", 7f,  1.0f, 0.1f),
        ("meadow", "rock_real",  14f, 1.0f, 0.15f),
    };

    [MenuItem("Dawgs/Install Realistic Ground")]
    public static void Menu() { Debug.Log("[Dawgs] " + InstallAll()); }

    public static string InstallAll()
    {
        string log = Apply();
        var cur = EditorSceneManager.GetActiveScene().path;
        foreach (var s in EditorBuildSettings.scenes)
        {
            if (!s.enabled || !File.Exists(s.path)) continue;
            EditorSceneManager.OpenScene(s.path, OpenSceneMode.Single);
            var t = Terrain.activeTerrain;
            if (!t) continue;
            t.materialTemplate = AssetDatabase.LoadAssetAtPath<Material>(Gen + "/DawgsTerrain.mat") ?? t.materialTemplate;
            TintGrass(t.terrainData);
            EditorUtility.SetDirty(t);
            EditorSceneManager.MarkSceneDirty(t.gameObject.scene);
            EditorSceneManager.SaveScene(t.gameObject.scene);
            log += " " + Path.GetFileNameWithoutExtension(s.path);
        }
        if (!string.IsNullOrEmpty(cur)) EditorSceneManager.OpenScene(cur, OpenSceneMode.Single);
        AssetDatabase.SaveAssets();
        return log;
    }

    /// point the shared grass and meadow layers at the real textures and the terrain material at the Dawgs shader
    public static string Apply()
    {
        if (!File.Exists($"{Real}/grass_real_a.png")) return "ground: real textures not imported";
        ConfigureTextures();
        foreach (var s in Sets)
        {
            var tl = AssetDatabase.LoadAssetAtPath<TerrainLayer>($"{Gen}/{s.layer}.terrainlayer");
            if (!tl) continue;
            tl.diffuseTexture = AssetDatabase.LoadAssetAtPath<Texture2D>($"{Real}/{s.tex}_a.png");
            tl.normalMapTexture = AssetDatabase.LoadAssetAtPath<Texture2D>($"{Real}/{s.tex}_n.png");
            tl.maskMapTexture = AssetDatabase.LoadAssetAtPath<Texture2D>($"{Real}/{s.tex}_m.png");
            tl.tileSize = new Vector2(s.tile, s.tile); tl.tileOffset = Vector2.zero;
            tl.normalScale = s.normal; tl.smoothness = s.smooth; tl.metallic = 0f;
            tl.diffuseRemapMin = Vector4.zero; tl.diffuseRemapMax = Vector4.one;
            tl.maskMapRemapMin = Vector4.zero; tl.maskMapRemapMax = Vector4.one;
            EditorUtility.SetDirty(tl);
        }
        var m = AssetDatabase.LoadAssetAtPath<Material>(Gen + "/DawgsTerrain.mat");
        var sh = Shader.Find(ShaderName);
        if (m && sh)
        {
            m.shader = sh;
            m.SetFloat("_EnableHeightBlend", 1f); m.EnableKeyword("_TERRAIN_BLEND_HEIGHT");
            m.SetFloat("_HeightTransition", 0.3f);
            m.SetFloat("_EnableInstancedPerPixelNormal", 1f); m.EnableKeyword("_TERRAIN_INSTANCED_PERPIXEL_NORMAL");
            m.EnableKeyword("_NORMALMAP"); m.EnableKeyword("_MASKMAP");
            m.SetFloat("_DawgsBreakup", 0.03f);                              // anti-tiling patches ~33 m across
            m.SetFloat("_DawgsTileB", 0.43f);                                // second sampling 2.3x larger, rotated
            m.SetVector("_DawgsSlope", new Vector4(0.07f, 0.24f, 1f, 0f));   // rock from ~21 deg, solid by ~40 deg
            m.SetVector("_DawgsMacro", new Vector4(0.55f, 0.1f, 0.006f, 0f)); // lush/dry patches ~170 m across
            m.SetFloat("_DawgsWarp", 7f);                                    // organic edges on the old blocky splat paint
            m.enableInstancing = true;
            EditorUtility.SetDirty(m);
        }
        int cards = BendCards();
        return $"ground: grass Grass004 / meadow aerial_grass_rock, shader {(sh ? sh.name : "missing")}, {cards} plant-card materials lit as ground cover";
    }

    /// the web maps' plant cards (weeds, grass clumps, flowers: cut-out, two-sided Dawgs/Lit quads) were lit as upright
    /// walls, so the side away from the sun went black against the real grass; light them as ground cover instead
    public static int BendCards()
    {
        int n = 0;
        foreach (var g in AssetDatabase.FindAssets("t:Material", new[] { "Assets/Dawgs/Generated/Maps" }))
        {
            var m = AssetDatabase.LoadAssetAtPath<Material>(AssetDatabase.GUIDToAssetPath(g));
            if (!m || !m.shader || m.shader.name != "Dawgs/Lit" || !m.HasProperty("_CardUp")) continue;
            bool card = m.GetFloat("_Cutoff") > 0.001f && m.GetFloat("_Cull") < 0.5f;
            float want = card ? 0.8f : 0f;
            if (Mathf.Abs(m.GetFloat("_CardUp") - want) < 0.001f) { if (card) n++; continue; }
            m.SetFloat("_CardUp", want); EditorUtility.SetDirty(m); if (card) n++;
        }
        return n;
    }

    /// the 3D grass tufts: a yellow-green to match Grass004 (healthy) and a straw tint (dry)
    public static void TintGrass(TerrainData td)
    {
        if (!td) return;
        var ps = td.detailPrototypes;
        for (int i = 0; i < ps.Length; i++)
        {
            ps[i].healthyColor = new Color(0.9f, 1f, 0.7f);
            ps[i].dryColor = new Color(1.05f, 0.95f, 0.62f);
        }
        td.detailPrototypes = ps;
        EditorUtility.SetDirty(td);
    }

    static void ConfigureTextures()
    {
        foreach (var s in Sets)
        {
            Set($"{Real}/{s.tex}_a.png", TextureImporterType.Default, true);
            Set($"{Real}/{s.tex}_n.png", TextureImporterType.NormalMap, false);
            Set($"{Real}/{s.tex}_m.png", TextureImporterType.Default, false);
        }
    }

    static void Set(string p, TextureImporterType type, bool srgb)
    {
        var ti = AssetImporter.GetAtPath(p) as TextureImporter;
        if (!ti) return;
        if (ti.textureType == type && ti.sRGBTexture == srgb && ti.anisoLevel == 8 && ti.maxTextureSize == 2048) return;
        ti.textureType = type; ti.sRGBTexture = srgb; ti.mipmapEnabled = true; ti.anisoLevel = 8;
        ti.wrapMode = TextureWrapMode.Repeat; ti.filterMode = FilterMode.Trilinear; ti.maxTextureSize = 2048;
        ti.textureCompression = TextureImporterCompression.CompressedHQ;
        ti.alphaSource = TextureImporterAlphaSource.FromInput;
        ti.SaveAndReimport();
    }
}

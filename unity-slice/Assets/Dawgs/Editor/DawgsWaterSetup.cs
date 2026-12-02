// Dawgs Uprising -> Unity: puts the realistic water (DawgsWater + Dawgs/Water) on every battle scene.
//   Dawgs > Install Water   opens each scene in the build list that has a "Water" object, adds DawgsWater to it with its
//                           textures and material, and saves the scene; also sets the URP asset up for it (full-resolution
//                           opaque texture for the refraction). DawgsSliceBuilder calls Attach() when it builds a scene.
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

public static class DawgsWaterSetup
{
    const string Tex = "Assets/Dawgs/Textures/Water";
    const string MatPath = "Assets/Dawgs/Generated/Materials/DawgsWater.mat";

    [MenuItem("Dawgs/Install Water")]
    public static void Menu() { Debug.Log("[Dawgs] " + InstallAll()); }

    public static string InstallAll()
    {
        ConfigureTextures();
        ConfigureUrp();
        string log = "";
        var cur = EditorSceneManager.GetActiveScene().path;
        foreach (var s in EditorBuildSettings.scenes)
        {
            if (!s.enabled || !File.Exists(s.path)) continue;
            var sc = EditorSceneManager.OpenScene(s.path, OpenSceneMode.Single);
            var w = GameObject.Find("Water");
            if (!w) continue;
            Attach(w);
            int hid = DawgsWater.HideBakedSea(w.transform.position.y);   // the web's sea plane, baked into World: white without its shader
            EditorSceneManager.MarkSceneDirty(sc); EditorSceneManager.SaveScene(sc);
            log += Path.GetFileNameWithoutExtension(s.path) + (hid > 0 ? $" (hid {hid} baked sea tiles)" : "") + " ";
        }
        if (!string.IsNullOrEmpty(cur)) EditorSceneManager.OpenScene(cur, OpenSceneMode.Single);
        return "water installed in: " + log;
    }

    public static void Attach(GameObject water)
    {
        var dw = water.GetComponent<DawgsWater>() ?? water.AddComponent<DawgsWater>();
        dw.waterMaterial = Material();
        dw.normalSwell = AssetDatabase.LoadAssetAtPath<Texture2D>(Tex + "/water_swell_n.jpg");
        dw.normalChop = AssetDatabase.LoadAssetAtPath<Texture2D>(Tex + "/water_n.jpg");
        dw.normalRipple = AssetDatabase.LoadAssetAtPath<Texture2D>(Tex + "/water_ripple_n.jpg");
        dw.foamTex = AssetDatabase.LoadAssetAtPath<Texture2D>(Tex + "/water_foam.png");
        dw.dropTex = AssetDatabase.LoadAssetAtPath<Texture2D>(Tex + "/water_drop.png");
        dw.sprayTex = AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Dawgs/Textures/Fx/spray_c.png");
        water.layer = 4;
        EditorUtility.SetDirty(dw);
    }

    static Material Material()
    {
        var m = AssetDatabase.LoadAssetAtPath<Material>(MatPath);
        var sh = Shader.Find("Dawgs/Water");
        if (!m) { m = new Material(sh) { name = "DawgsWater" }; AssetDatabase.CreateAsset(m, MatPath); }
        m.shader = sh;
        m.SetTexture("_NormalA", AssetDatabase.LoadAssetAtPath<Texture2D>(Tex + "/water_swell_n.jpg"));
        m.SetTexture("_NormalB", AssetDatabase.LoadAssetAtPath<Texture2D>(Tex + "/water_n.jpg"));
        m.SetTexture("_NormalC", AssetDatabase.LoadAssetAtPath<Texture2D>(Tex + "/water_ripple_n.jpg"));
        m.SetTexture("_FoamTex", AssetDatabase.LoadAssetAtPath<Texture2D>(Tex + "/water_foam.png"));
        EditorUtility.SetDirty(m);
        return m;
    }

    static void ConfigureTextures()
    {
        foreach (var n in new[] { "water_swell_n.jpg", "water_ripple_n.jpg", "water_n.jpg" })
        {
            var ti = AssetImporter.GetAtPath(Tex + "/" + n) as TextureImporter; if (!ti) continue;
            if (ti.textureType != TextureImporterType.NormalMap || ti.wrapMode != TextureWrapMode.Repeat)
            { ti.textureType = TextureImporterType.NormalMap; ti.wrapMode = TextureWrapMode.Repeat; ti.anisoLevel = 8; ti.SaveAndReimport(); }
        }
        var f = AssetImporter.GetAtPath(Tex + "/water_foam.png") as TextureImporter;
        if (f && (f.sRGBTexture || f.wrapMode != TextureWrapMode.Repeat)) { f.sRGBTexture = false; f.wrapMode = TextureWrapMode.Repeat; f.anisoLevel = 8; f.SaveAndReimport(); }
        var d = AssetImporter.GetAtPath(Tex + "/water_drop.png") as TextureImporter;
        if (d && (d.wrapMode != TextureWrapMode.Clamp || !d.alphaIsTransparency)) { d.wrapMode = TextureWrapMode.Clamp; d.alphaIsTransparency = true; d.SaveAndReimport(); }
    }

    static void ConfigureUrp()
    {
        for (int i = 0; i < QualitySettings.names.Length; i++)
        {
            var a = QualitySettings.GetRenderPipelineAssetAt(i) as UniversalRenderPipelineAsset ?? GraphicsSettings.defaultRenderPipeline as UniversalRenderPipelineAsset;
            if (!a) continue;
            var so = new SerializedObject(a);
            var dt = so.FindProperty("m_RequireDepthTexture"); if (dt != null) dt.boolValue = true;
            var ot = so.FindProperty("m_RequireOpaqueTexture"); if (ot != null) ot.boolValue = true;
            var od = so.FindProperty("m_OpaqueDownsampling"); if (od != null) od.intValue = 0;   // None: a sharp view through the water
            so.ApplyModifiedPropertiesWithoutUndo();
        }
    }
}

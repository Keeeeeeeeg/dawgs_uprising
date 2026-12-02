// Dawgs Uprising -> Unity: the graphics upgrade over the browser look.
//   Dawgs > Install Graphics Upgrade
//     renderer   ambient occlusion sized for an RTS camera (the URP template's 0.3 m radius, faded out by 100 m, never
//                showed from 150 m up), and the Decal feature (DBuffer: only the terrain takes decals)
//     URP asset  HDR colour grading, 4096 sun shadow map, high-quality soft shadows
//     profiles   every battle scene's post-processing: neutral tonemapping graded in HDR, bloom on fire and muzzle
//                flashes, a touch more contrast and colour, cool shadows and warm highlights, a soft vignette
//     scenes     DawgsDecals on the game (craters, scorch marks, tank tracks) and DawgsPostFx on the global volume
//                (depth of field when the camera is zoomed in close)
// DawgsSliceBuilder and DawgsMapBuilder call ConfigureProfile / AttachDecals when they build a scene.
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

public static class DawgsGraphicsSetup
{
    const string Tex = "Assets/Dawgs/Textures/Decals";
    const string MatDir = "Assets/Dawgs/Generated/Materials";

    [MenuItem("Dawgs/Install Graphics Upgrade")]
    public static void Menu() { Debug.Log("[Dawgs] " + InstallAll()); }

    public static string InstallAll()
    {
        string log = ConfigureRenderer() + " | " + ConfigureUrp() + " | ";
        ConfigureTextures();
        foreach (var g in AssetDatabase.FindAssets("TestTownPost t:VolumeProfile", new[] { "Assets/Dawgs/Generated" }))
            ConfigureProfile(AssetDatabase.LoadAssetAtPath<VolumeProfile>(AssetDatabase.GUIDToAssetPath(g)));
        var cur = EditorSceneManager.GetActiveScene().path;
        foreach (var s in EditorBuildSettings.scenes)
        {
            if (!s.enabled || !File.Exists(s.path)) continue;
            var sc = EditorSceneManager.OpenScene(s.path, OpenSceneMode.Single);
            var game = Object.FindFirstObjectByType<DawgsGame>();
            if (!game) continue;
            AttachDecals(game.gameObject);
            var vol = Object.FindObjectsByType<Volume>(FindObjectsSortMode.None).FirstOrDefault(v => v.isGlobal);
            if (vol)
            {
                if (vol.sharedProfile) ConfigureProfile(vol.sharedProfile);
                if (!vol.GetComponent<DawgsPostFx>()) vol.gameObject.AddComponent<DawgsPostFx>();
            }
            var cam = Camera.main;
            if (cam) { var ad = cam.GetUniversalAdditionalCameraData(); ad.renderPostProcessing = true; EditorUtility.SetDirty(ad); }
            EditorSceneManager.MarkSceneDirty(sc); EditorSceneManager.SaveScene(sc);
            log += Path.GetFileNameWithoutExtension(s.path) + (vol ? "" : " (no volume)") + " ";
        }
        if (!string.IsNullOrEmpty(cur)) EditorSceneManager.OpenScene(cur, OpenSceneMode.Single);
        AssetDatabase.SaveAssets();
        return log;
    }

    // ------------------------------------------------------------------ renderer: AO and decals
    static string ConfigureRenderer()
    {
        var urp = GraphicsSettings.currentRenderPipeline as UniversalRenderPipelineAsset;
        if (!urp) return "no URP asset";
        var rso = new SerializedObject(urp);
        var list = rso.FindProperty("m_RendererDataList");
        var rd = list != null && list.arraySize > 0 ? list.GetArrayElementAtIndex(0).objectReferenceValue as UniversalRendererData : null;
        if (!rd) return "no renderer data";
        string log = AssetDatabase.GetAssetPath(rd) + ":";

        var ao = rd.rendererFeatures.FirstOrDefault(f => f && f.GetType().Name == "ScreenSpaceAmbientOcclusion");
        if (!ao)
        {
            var t = typeof(UniversalRendererData).Assembly.GetType("UnityEngine.Rendering.Universal.ScreenSpaceAmbientOcclusion");
            ao = (ScriptableRendererFeature)ScriptableObject.CreateInstance(t); ao.name = "ScreenSpaceAmbientOcclusion";
            AddFeature(rd, ao);
        }
        var so = new SerializedObject(ao);
        Set(so, "m_Settings.Intensity", 2.0f);
        Set(so, "m_Settings.DirectLightingStrength", 0.4f);
        Set(so, "m_Settings.Radius", 2.2f);           // metres: the contact shade round a unit, a wall's foot, a crater lip
        Set(so, "m_Settings.Falloff", 900f);          // the template stops it at 100 m, under the camera's usual height
        SetEnum(so, "m_Settings.Samples", "Medium");
        SetEnum(so, "m_Settings.BlurQuality", "High");
        var ds = so.FindProperty("m_Settings.Downsample"); if (ds != null) ds.boolValue = false;
        var aft = so.FindProperty("m_Settings.AfterOpaque"); if (aft != null) aft.boolValue = false;
        so.ApplyModifiedPropertiesWithoutUndo();
        ao.SetActive(true);
        log += " AO";

        var dec = rd.rendererFeatures.FirstOrDefault(f => f is DecalRendererFeature) as DecalRendererFeature;
        if (!dec) { dec = ScriptableObject.CreateInstance<DecalRendererFeature>(); dec.name = "Decals"; AddFeature(rd, dec); log += " +Decals"; }
        var dso = new SerializedObject(dec);
        SetEnum(dso, "m_Settings.technique", "DBuffer");
        SetEnum(dso, "m_Settings.dBufferSettings.surfaceData", "AlbedoNormal");
        Set(dso, "m_Settings.maxDrawDistance", 1200f);
        dso.ApplyModifiedPropertiesWithoutUndo();
        dec.SetActive(true);
        EditorUtility.SetDirty(rd);
        return log;
    }

    static void AddFeature(ScriptableRendererData rd, ScriptableRendererFeature f)
    {
        AssetDatabase.AddObjectToAsset(f, rd);
        AssetDatabase.TryGetGUIDAndLocalFileIdentifier(f, out _, out long id);
        var so = new SerializedObject(rd);
        var feats = so.FindProperty("m_RendererFeatures"); var map = so.FindProperty("m_RendererFeatureMap");
        feats.arraySize++; feats.GetArrayElementAtIndex(feats.arraySize - 1).objectReferenceValue = f;
        map.arraySize++; map.GetArrayElementAtIndex(map.arraySize - 1).longValue = id;
        so.ApplyModifiedPropertiesWithoutUndo();
    }

    static string ConfigureUrp()
    {
        var urp = GraphicsSettings.currentRenderPipeline as UniversalRenderPipelineAsset;
        if (!urp) return "";
        var so = new SerializedObject(urp); string log = "URP:";
        if (SetEnum(so, "m_ColorGradingMode", "HighDynamicRange")) log += " HDR grading";
        var res = so.FindProperty("m_MainLightShadowmapResolution"); if (res != null) { res.intValue = 4096; log += " 4096 shadows"; }
        if (SetEnum(so, "m_SoftShadowQuality", "High")) log += " soft shadows high";
        var hdr = so.FindProperty("m_SupportsHDR"); if (hdr != null) hdr.boolValue = true;
        so.ApplyModifiedPropertiesWithoutUndo();
        EditorUtility.SetDirty(urp);
        return log;
    }

    static void Set(SerializedObject so, string path, float v) { var p = so.FindProperty(path); if (p != null) p.floatValue = v; }
    static bool SetEnum(SerializedObject so, string path, string name)
    {
        var p = so.FindProperty(path); if (p == null) return false;
        int i = System.Array.IndexOf(p.enumNames, name); if (i < 0) return false;
        p.enumValueIndex = i; return true;
    }

    // ------------------------------------------------------------------ post-processing
    public static void ConfigureProfile(VolumeProfile prof)
    {
        if (!prof) return;
        T Get<T>() where T : VolumeComponent
        {
            if (!prof.TryGet(out T c))
            {
                c = prof.Add<T>(true);
                if (AssetDatabase.Contains(prof)) AssetDatabase.AddObjectToAsset(c, prof);
            }
            c.active = true;
            return c;
        }
        var tm = Get<Tonemapping>(); tm.mode.Override(TonemappingMode.Neutral);          // ACES crushes the game's colours; Neutral keeps them
        var bl = Get<Bloom>(); bl.threshold.Override(0.95f); bl.intensity.Override(0.55f); bl.scatter.Override(0.68f); bl.highQualityFiltering.Override(true);
        var ca = Get<ColorAdjustments>(); ca.postExposure.Override(0.3f); ca.contrast.Override(12f); ca.saturation.Override(6f);
        var wb = Get<WhiteBalance>(); wb.temperature.Override(5f); wb.tint.Override(0f);
        var smh = Get<ShadowsMidtonesHighlights>();
        smh.shadows.Override(new Vector4(0.96f, 0.99f, 1.06f, -0.02f));                  // cool, slightly deeper shade
        smh.midtones.Override(new Vector4(1f, 1f, 1f, 0f));
        smh.highlights.Override(new Vector4(1.04f, 1.02f, 0.97f, 0f));                  // warm sunlit tops
        var vg = Get<Vignette>(); vg.intensity.Override(0.24f); vg.smoothness.Override(0.45f);
        var dof = Get<DepthOfField>(); dof.mode.Override(DepthOfFieldMode.Gaussian); dof.active = false;   // DawgsPostFx turns it on when zoomed in
        EditorUtility.SetDirty(prof);
    }

    // ------------------------------------------------------------------ decals
    public static void AttachDecals(GameObject gameGo)
    {
        ConfigureTextures();
        var d = gameGo.GetComponent<DawgsDecals>() ?? gameGo.AddComponent<DawgsDecals>();
        d.scorchMaterial = DecalMaterial("DecalScorch", "decal_scorch", 2, 0.75f);
        d.trackMaterial = DecalMaterial("DecalTracks", "decal_tracks", 0, 0.6f);
        EditorUtility.SetDirty(d);
    }

    static Material DecalMaterial(string name, string tex, int order, float normalBlend)
    {
        Directory.CreateDirectory(MatDir);
        string p = $"{MatDir}/{name}.mat";
        var sh = Shader.Find("Shader Graphs/Decal");
        var m = AssetDatabase.LoadAssetAtPath<Material>(p);
        if (!m) { m = new Material(sh) { name = name }; AssetDatabase.CreateAsset(m, p); }
        m.shader = sh;
        m.SetTexture("Base_Map", AssetDatabase.LoadAssetAtPath<Texture2D>($"{Tex}/{tex}.png"));
        m.SetTexture("Normal_Map", AssetDatabase.LoadAssetAtPath<Texture2D>($"{Tex}/{tex}_n.png"));
        m.SetFloat("Normal_Blend", normalBlend);
        m.SetFloat("_DrawOrder", order);
        m.enableInstancing = true;
        EditorUtility.SetDirty(m);
        return m;
    }

    static void ConfigureTextures()
    {
        foreach (var n in new[] { "decal_scorch", "decal_tracks" })
        {
            var c = AssetImporter.GetAtPath($"{Tex}/{n}.png") as TextureImporter;
            if (c && (!c.alphaIsTransparency || c.anisoLevel != 8))
            {
                c.sRGBTexture = true; c.alphaIsTransparency = true; c.mipmapEnabled = true; c.anisoLevel = 8;
                c.wrapModeU = TextureWrapMode.Clamp; c.wrapModeV = n == "decal_tracks" ? TextureWrapMode.Repeat : TextureWrapMode.Clamp;
                c.SaveAndReimport();
            }
            var nm = AssetImporter.GetAtPath($"{Tex}/{n}_n.png") as TextureImporter;
            if (nm && nm.textureType != TextureImporterType.NormalMap)
            {
                nm.textureType = TextureImporterType.NormalMap; nm.anisoLevel = 8;
                nm.wrapModeU = TextureWrapMode.Clamp; nm.wrapModeV = n == "decal_tracks" ? TextureWrapMode.Repeat : TextureWrapMode.Clamp;
                nm.SaveAndReimport();
            }
        }
    }
}

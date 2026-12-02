// Dawgs Uprising -> Unity: previewing Poly Haven ground plants (CC0) in place of the web maps' flat plant cards.
// Import() sets up the simplified models in Assets/Dawgs/Env/Plants/<plant>/ (OBJ variants + RGBA colour, made by the
// conversion script) with a cut-out, two-sided Dawgs/Lit material each. In Play mode, Swap() hides the old cards and
// scatters the chosen plants where the cards were, around a point, so a concept can be rendered from any view.
// Install() (menu Dawgs/Install Real Plants) makes Resources/DawgsPlantSet from this table: DawgsPropInstancer then
// draws the mix in place of the cards on every map.
using System.Collections.Generic;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEngine;

public static class DawgsPlantPreview
{
    public const string Root = "Assets/Dawgs/Env/Plants";

    // id, size multiplier (the scans are true-size and tiny from an RTS camera), plants per old card, scatter radius (m),
    // share of the cards in the installed mix (grass 3 : 1 each other), and how far away it is still drawn (0: always)
    public static readonly (string id, float scale, int per, float spread, float weight, float maxDistance)[] Plants =
    {
        ("grass_medium_02", 2.4f, 5, 1.0f, 3f, 100f),
        ("dandelion_01", 2.6f, 2, 0.7f, 1f, 0f),
        ("flower_gazania", 2.6f, 2, 0.7f, 1f, 0f),
        ("weed_plant_02", 4.0f, 2, 0.8f, 1f, 0f),
        ("nettle_plant", 4.0f, 2, 0.6f, 1f, 0f),
        ("fern_02", 1.4f, 1, 0.5f, 1f, 0f),
    };
    public const string SetPath = "Assets/Dawgs/Resources/DawgsPlantSet.asset";

    [MenuItem("Dawgs/Install Real Plants")]
    public static void InstallMenu() { Debug.Log(Install()); }

    /// import the plants and (re)make the plant set the prop instancer loads; rebuilds the open map's instancer
    public static string Install()
    {
        string log = Import();
        Directory.CreateDirectory(Path.GetDirectoryName(SetPath));
        var set = AssetDatabase.LoadAssetAtPath<DawgsPlantSet>(SetPath);
        if (!set) { set = ScriptableObject.CreateInstance<DawgsPlantSet>(); AssetDatabase.CreateAsset(set, SetPath); }
        set.plants = Plants.Select(p => new DawgsPlantSet.Plant
        {
            id = p.id, meshes = Meshes(p.id).ToArray(), far = FarMeshes(p.id), material = Mat(p.id), scale = p.scale, per = p.per, spread = p.spread, weight = p.weight, maxDistance = p.maxDistance
        }).Where(p => p.meshes.Length > 0 && p.material).ToArray();
        set.drawDistance = 240f; set.thinDistance = 120f; set.lodDistance = 45f; set.shadowDistance = 70f;
        EditorUtility.SetDirty(set); AssetDatabase.SaveAssets();
        int plants = 0, cards = 0;
        foreach (var pi in Object.FindObjectsByType<DawgsPropInstancer>(FindObjectsSortMode.None)) { pi.Build(); plants += pi.Plants; cards += pi.PlantCards; }
        return log + $"\nplant set: {set.plants.Length} plants, {set.plants.Sum(p => p.meshes.Length)} variants; near/far triangles per plant: {string.Join(", ", set.plants.Select(p => $"{p.id} {p.meshes.Average(Tris):0}/{p.far.Average(Tris):0}"))}; open map: {cards} cards -> {plants} plants";
    }

    public static string Import()
    {
        string log = "";
        foreach (var p in Plants)
        {
            string dir = $"{Root}/{p.id}";
            var ti = AssetImporter.GetAtPath($"{dir}/{p.id}_a.png") as TextureImporter;
            if (ti)
            {
                ti.sRGBTexture = true; ti.alphaIsTransparency = true; ti.mipmapEnabled = true; ti.anisoLevel = 4;
                ti.mipMapsPreserveCoverage = true; ti.alphaTestReferenceValue = 0.45f; ti.wrapMode = TextureWrapMode.Clamp;
                ti.maxTextureSize = 1024; ti.textureCompression = TextureImporterCompression.CompressedHQ; ti.SaveAndReimport();
            }
            var objs = Directory.GetFiles(dir, "*.obj").ToList();
            if (Directory.Exists(dir + "/lod1")) objs.AddRange(Directory.GetFiles(dir + "/lod1", "*.obj"));
            foreach (var obj in objs)
            {
                var mi = AssetImporter.GetAtPath(obj.Replace('\\', '/')) as ModelImporter;
                if (!mi) continue;
                mi.materialImportMode = ModelImporterMaterialImportMode.None; mi.importNormals = ModelImporterNormals.Import;
                mi.importCameras = false; mi.importLights = false; mi.isReadable = false; mi.SaveAndReimport();
            }
            var m = Mat(p.id);
            log += $"{p.id}: {Meshes(p.id).Count} variants, {(m ? m.name : "no material")}; ";
        }
        AssetDatabase.SaveAssets();
        return log;
    }

    public static Material Mat(string id)
    {
        string mp = $"{Root}/{id}/{id}.mat";
        var m = AssetDatabase.LoadAssetAtPath<Material>(mp);
        if (!m) { m = new Material(Shader.Find("Dawgs/Lit")); AssetDatabase.CreateAsset(m, mp); }
        m.shader = Shader.Find("Dawgs/Lit");
        m.SetTexture("_BaseMap", AssetDatabase.LoadAssetAtPath<Texture2D>($"{Root}/{id}/{id}_a.png"));
        m.SetColor("_BaseColor", Color.white);
        m.SetFloat("_VertexColor", 0f); m.SetFloat("_Cutoff", 0.45f); m.SetFloat("_Cull", 0f);
        m.SetFloat("_Smoothness", 0.12f); m.SetFloat("_Metallic", 0f);
        if (m.HasProperty("_CardUp")) m.SetFloat("_CardUp", 0.45f);   // soft, ground-cover lighting on thin leaves
        m.renderQueue = 2450; m.enableInstancing = true;
        EditorUtility.SetDirty(m);
        return m;
    }

    /// the far version of each variant (Meshes order): its own lod1 if that came out well under the near triangle
    /// count, else (variants of many tiny parts that won't simplify) the cheapest good lod1 of the same plant
    public static Mesh[] FarMeshes(string id)
    {
        var near = Meshes(id); var far = new Mesh[near.Count];
        var own = new Mesh[near.Count];
        for (int i = 0; i < near.Count; i++)
        {
            string p = $"{Root}/{id}/lod1/{Path.GetFileName(AssetDatabase.GetAssetPath(near[i]))}";   // OBJ meshes are often just "default"
            foreach (var a in AssetDatabase.LoadAllAssetsAtPath(p)) if (a is Mesh me) own[i] = me;
        }
        bool Good(int i) => own[i] && Tris(own[i]) <= 0.45f * Tris(near[i]);
        for (int i = 0; i < near.Count; i++)
        {
            if (Good(i)) { far[i] = own[i]; continue; }
            // borrow the good far mesh of the same plant closest in size (within 40%), or keep full detail
            far[i] = near[i]; float best = 0.4f, h = near[i].bounds.size.magnitude;
            for (int j = 0; j < near.Count; j++)
            {
                if (!Good(j)) continue;
                float d = Mathf.Abs(own[j].bounds.size.magnitude / h - 1f);
                if (d < best) { best = d; far[i] = own[j]; }
            }
        }
        return far;
    }
    static int Tris(Mesh m) { int t = 0; for (int s = 0; s < m.subMeshCount; s++) t += (int)m.GetIndexCount(s) / 3; return t; }

    public static List<Mesh> Meshes(string id)
    {
        var list = new List<Mesh>();
        foreach (var obj in Directory.GetFiles($"{Root}/{id}", "*.obj").OrderBy(x => x))
            foreach (var a in AssetDatabase.LoadAllAssetsAtPath(obj.Replace('\\', '/'))) if (a is Mesh me) list.Add(me);
        return list;
    }

    // ---------------------------------------------------------------- the old cards
    static bool IsCard(DawgsPropInstancer.Proto P) => DawgsPlantSet.IsCard(P.meshes, P.materials);

    /// hide (or show again) every plant-card prototype in the instancer
    public static int HideCards(bool hide)
    {
        var p = Object.FindFirstObjectByType<DawgsPropInstancer>(); if (!p) return 0;
        int n = 0;
        foreach (var P in p.protos)
        {
            if (hide && IsCard(P) && !P.key.StartsWith("x_")) { P.key = "x_" + P.key; n++; }
            if (!hide && P.key.StartsWith("x_")) { P.key = P.key.Substring(2); n++; }
        }
        p.Build();
        return n;
    }

    /// where the old cards stood, within r of c
    public static List<(Vector3 pos, float scale)> CardPoints(Vector3 c, float r)
    {
        var res = new List<(Vector3, float)>();
        var p = Object.FindFirstObjectByType<DawgsPropInstancer>(); if (!p || !p.data) return res;
        var cards = new HashSet<string>();
        foreach (var P in p.protos) if (IsCard(P)) cards.Add(P.key.StartsWith("x_") ? P.key.Substring(2) : P.key);
        var b = p.data.bytes; int o = 0; int nP = System.BitConverter.ToInt32(b, o); o += 4;
        for (int pi = 0; pi < nP; pi++)
        {
            int kl = System.BitConverter.ToInt32(b, o); o += 4; string key = System.Text.Encoding.UTF8.GetString(b, o, kl); o += kl;
            int n = System.BitConverter.ToInt32(b, o); o += 4;
            if (cards.Contains(key))
                for (int i = 0; i < n; i++)
                {
                    int q = o + i * 52;
                    var pos = new Vector3(System.BitConverter.ToSingle(b, q), System.BitConverter.ToSingle(b, q + 4), System.BitConverter.ToSingle(b, q + 8));
                    if ((pos - c).sqrMagnitude > r * r) continue;
                    res.Add((pos, System.BitConverter.ToSingle(b, q + 28)));
                }
            o += n * 52;
        }
        return res;
    }

    /// scatter the given plants where the cards were; returns the parent (destroy it to clear)
    public static GameObject Swap(string[] ids, Vector3 c, float r, int seed)
    {
        var root = new GameObject("__plants " + string.Join("+", ids));
        var game = Object.FindFirstObjectByType<DawgsGame>();
        var rng = new System.Random(seed);
        var sets = ids.Select(id => (P: Plants.First(x => x.id == id), meshes: Meshes(id), mat: Mat(id))).Where(s => s.meshes.Count > 0).ToArray();
        if (sets.Length == 0) return root;
        foreach (var (pos, sc) in CardPoints(c, r))
        {
            var s = sets[rng.Next(sets.Length)];
            for (int k = 0; k < s.P.per; k++)
            {
                float a = (float)rng.NextDouble() * Mathf.PI * 2f, d = Mathf.Sqrt((float)rng.NextDouble()) * s.P.spread;
                var q = pos + new Vector3(Mathf.Cos(a) * d, 0, Mathf.Sin(a) * d);
                q.y = game ? game.GroundY(q) : q.y;
                var go = new GameObject("plant"); go.transform.SetParent(root.transform, false);
                go.transform.SetPositionAndRotation(q, Quaternion.Euler(0, (float)rng.NextDouble() * 360f, 0));
                go.transform.localScale = Vector3.one * s.P.scale * (0.75f + 0.5f * (float)rng.NextDouble());
                go.AddComponent<MeshFilter>().sharedMesh = s.meshes[rng.Next(s.meshes.Count)];
                var mr = go.AddComponent<MeshRenderer>(); mr.sharedMaterial = s.mat;
            }
        }
        return root;
    }

    /// every variant of every plant in rows on the ground, for a close look
    public static GameObject Lineup(Vector3 c)
    {
        var root = new GameObject("__plant lineup");
        var game = Object.FindFirstObjectByType<DawgsGame>();
        for (int r = 0; r < Plants.Length; r++)
        {
            var P = Plants[r]; var ms = Meshes(P.id); var mat = Mat(P.id);
            for (int i = 0; i < ms.Count; i++)
            {
                var q = c + new Vector3((i - (ms.Count - 1) * 0.5f) * 1.25f, 0, (r - 2.5f) * 1.5f);
                q.y = game ? game.GroundY(q) : q.y;
                var go = new GameObject(P.id); go.transform.SetParent(root.transform, false);
                go.transform.SetPositionAndRotation(q, Quaternion.Euler(0, 30f * i, 0)); go.transform.localScale = Vector3.one * P.scale;
                go.AddComponent<MeshFilter>().sharedMesh = ms[i]; go.AddComponent<MeshRenderer>().sharedMaterial = mat;
            }
        }
        return root;
    }

    /// render the main camera from a point/target into a texture (Play mode: it moves the game camera)
    public static Texture2D Shot(Vector3 from, Vector3 to, int W, int H)
    {
        if (!Application.isPlaying) { Debug.LogWarning("DawgsPlantPreview.Shot: Play mode only (it moves the game camera)"); return null; }
        var cam = Camera.main; var rts = Object.FindFirstObjectByType<DawgsRtsCamera>(); if (rts) rts.enabled = false;
        cam.transform.position = from; cam.transform.LookAt(to);
        if (DawgsWater.Instance) DawgsWater.Instance.RefreshReflection(cam);
        // instanced props are queued per frame: queue them for this camera and pose, or the capture may miss them
        foreach (var pi in Object.FindObjectsByType<DawgsPropInstancer>(FindObjectsSortMode.None)) pi.Submit(cam, cam);
        var rt = new RenderTexture(W, H, 24, RenderTextureFormat.ARGB32); cam.targetTexture = rt; cam.Render(); cam.targetTexture = null;
        RenderTexture.active = rt; var t = new Texture2D(W, H, TextureFormat.RGB24, false); t.ReadPixels(new Rect(0, 0, W, H), 0, 0); t.Apply();
        RenderTexture.active = null; Object.Destroy(rt);
        return t;
    }
}

// Dawgs Uprising -> Unity: imports every unit model of the web game, with its textures and the infantry's animations.
//   Dawgs > Import Web Units
// Source (outside Assets, written by tools/unity_export/units): <project>/UnitData/
//   models/<key>.dwu[.gz]   one model each: the three.js scene graph js/battle.js builds for that unit (makeUnitMesh /
//                           mkSkin / vkMesh), in Unity axes: nodes (named by the role the game gives them: tur, muz[0],
//                           wheels[3].sp, sk.by.chest ...), meshes (vertex colours with their response to the army colour,
//                           skin weights), materials (maps, team masks, detail grain)
//   anim/<kit>.dwa[.gz]     every situation a skinned marine kit was posed in by the game's own skinTick, sampled bone by
//                           bone: idle, aim, walk / run / sprint (relaxed and aiming), kneel, reloads, idle moves, hit
//                           reactions, prone, the captured deaths
//   tex/...                 the game's texture files (tex/veh, tex/marine, generated canvases, the armies' flags)
//   units_meta.json         vehicle rigs (recoil, trunnions, spades, tread strips), unit scale, the Colour Party's flag
// Output: Assets/Dawgs/Units/{Textures,Meshes,Materials,Anim,Prefabs} and Assets/Dawgs/Resources/DawgsUnits.asset
// (DawgsUnitLibrary: unit type -> prefab variants, the armies' paint and flags), which the game loads at run time.
using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;
using UnityEditor;
using UnityEditor.Animations;
using UnityEngine;
using UnityEngine.Rendering;
using O = System.Collections.Generic.Dictionary<string, object>;

public static class DawgsUnitImporter
{
    public const string Out = "Assets/Dawgs/Units";
    const string LibPath = "Assets/Dawgs/Resources/DawgsUnits.asset";
    static string Src => Path.Combine(Directory.GetParent(Application.dataPath).FullName, "UnitData");

    // tuning against the Unity scene's lighting (the web multiplies its textures by 1.35-1.45 for its own lights)
    public static float AlbedoK = 0.9f;
    public static float RimK = 0.6f;

    [MenuItem("Dawgs/Import Web Units")]
    public static void Menu() { Debug.Log("[Dawgs] " + ImportAll()); }

    // which model each unit type wears (kits are the skinned marines; u_* the game's own unit models)
    static readonly Dictionary<string, string[]> KitsOf = new Dictionary<string, string[]>
    {
        { "rifle", new[] { "rifle", "rifleB", "rifleC", "rifleD", "rifleE", "rifleL" } },
        { "mg", new[] { "mg" } }, { "at", new[] { "at" } }, { "sniper", new[] { "sniper" } }, { "flagb", new[] { "flagb2" } },
        { "bmar", new[] { "bmShot", "bmShotB", "bmDemo", "bmBreach" } }, { "marine", new[] { "marine" } }, { "marineB", new[] { "marineB" } },
        { "crew", new[] { "crew" } },
    };
    static readonly Dictionary<string, string[]> LocalsOf = new Dictionary<string, string[]>
    {
        { "rifle", new[] { "lT_r", "lT_r2" } }, { "mg", new[] { "lT_m" } }, { "at", new[] { "lT_a" } },
    };

    static O meta;
    static readonly Dictionary<string, Material> matCache = new Dictionary<string, Material>();
    static readonly Dictionary<string, Texture2D> texCache = new Dictionary<string, Texture2D>();
    static float unitScale = 0.6f;

    public static string ImportAll(string only = null)
    {
        var log = new StringBuilder();
        if (!Directory.Exists(Src)) return "no UnitData folder at " + Src;
        matCache.Clear(); texCache.Clear();
        foreach (var d in new[] { Out, Out + "/Textures", Out + "/Meshes", Out + "/Materials", Out + "/Anim", Out + "/Prefabs", Out + "/Prefabs/Kits", "Assets/Dawgs/Resources" }) Dir(d);
        int nt = ImportTextures();
        log.Append($"{nt} textures; ");
        meta = DawgsJson.Parse(ReadText(Path.Combine(Src, "units_meta.json"))) as O;
        unitScale = (float)DawgsJson.N(meta, "unitScale", 0.6);

        var lib = AssetDatabase.LoadAssetAtPath<DawgsUnitLibrary>(LibPath);
        if (!lib) { lib = ScriptableObject.CreateInstance<DawgsUnitLibrary>(); AssetDatabase.CreateAsset(lib, LibPath); }
        if (only == null) { lib.units.Clear(); lib.kits.Clear(); }

        string modelsDir = Path.Combine(Src, "models"), animDir = Path.Combine(Src, "anim");
        var keys = Directory.GetFiles(modelsDir).Select(f => Path.GetFileName(f)).Select(f => f.EndsWith(".gz") ? f.Substring(0, f.Length - 3) : f)
            .Where(f => f.EndsWith(".dwu")).Select(f => f.Substring(0, f.Length - 4)).Distinct().OrderBy(k => k).ToList();
        var built = new Dictionary<string, GameObject>();
        int n = 0;
        try
        {
            foreach (var key in keys)
            {
                if (only != null && !only.Split(',').Any(o => key == o || key.EndsWith("_" + o))) continue;
                if (key.StartsWith("u_") && (KitsOf.ContainsKey(key.Substring(2)) || key == "u_flagb")) continue;   // the marines come from their kits
                EditorUtility.DisplayProgressBar("Dawgs: importing units", key, (float)n++ / keys.Count);
                try
                {
                    var pf = BuildUnit(key, modelsDir, animDir, log);
                    if (pf) built[key] = pf;
                }
                catch (Exception e) { log.Append($"\n{key}: FAILED {e.Message}"); Debug.LogException(e); }
            }
        }
        finally { EditorUtility.ClearProgressBar(); }

        // the library: unit type -> variants
        void Put(string type, IEnumerable<GameObject> v, IEnumerable<GameObject> loc)
        {
            var e = lib.units.FirstOrDefault(x => x.type == type);
            if (e == null) { e = new DawgsUnitLibrary.Entry { type = type }; lib.units.Add(e); }
            e.variants = v.Where(x => x).ToList(); e.locals = (loc ?? new GameObject[0]).Where(x => x).ToList();
        }
        foreach (var kv in KitsOf)
            Put(kv.Key, kv.Value.Select(k => built.TryGetValue("kit_" + k, out var g) ? g : null),
                LocalsOf.TryGetValue(kv.Key, out var lk) ? lk.Select(k => built.TryGetValue("kit_" + k, out var g) ? g : null) : null);
        foreach (var kv in built)
        {
            if (!kv.Key.StartsWith("u_")) continue;
            string type = kv.Key.Substring(2);
            if (KitsOf.ContainsKey(type)) continue;
            Put(type, new[] { kv.Value }, type == "tech" && built.TryGetValue("vk_ltT", out var lt) ? new[] { lt } : null);
        }
        foreach (var kv in built) if (kv.Key.StartsWith("kit_") && !lib.kits.Contains(kv.Value)) lib.kits.Add(kv.Value);
        lib.factions = Factions();
        EditorUtility.SetDirty(lib);
        AssetDatabase.SaveAssets();
        return $"{log} {built.Count} unit prefabs, {lib.units.Count} unit types";
    }

    // ================================================================ armies: the web game's FACTIONS (sim.js AI_BASE + divisions)
    static List<DawgsUnitLibrary.FactionLook> Factions()
    {
        var bases = new[] { ("legion", 0xa8382c), ("ash", 0xb8861c), ("covenant", 0x6a2c96), ("storm", 0x2a3a8a) };
        float[] SH = { 0, 0, .3f, -.32f, .52f };
        int Shade(int c, float k)
        {
            int M(int x) => Mathf.Clamp(Mathf.RoundToInt(k > 0 ? x + (255 - x) * k : x * (1 + k)), 0, 255);
            return (M(c >> 16 & 255) << 16) | (M(c >> 8 & 255) << 8) | M(c & 255);
        }
        Color Hex(int h) => new Color((h >> 16 & 255) / 255f, (h >> 8 & 255) / 255f, (h & 255) / 255f, 1f);
        var L = new List<DawgsUnitLibrary.FactionLook> { new DawgsUnitLibrary.FactionLook { flag = "dawgs", div = 1, color = Hex(0x4f9a2c) } };
        for (int d = 1; d <= 4; d++)
            foreach (var (f, c) in bases) L.Add(new DawgsUnitLibrary.FactionLook { flag = f, div = d, color = Hex(d == 1 ? c : Shade(c, SH[d])) });
        foreach (var x in L) x.flagTex = AssetDatabase.LoadAssetAtPath<Texture2D>($"{Out}/Textures/flags/{x.flag}_{x.div}.png");
        return L;
    }

    // ================================================================ textures
    static int ImportTextures()
    {
        string root = Path.Combine(Src, "tex"); if (!Directory.Exists(root)) return 0;
        string dst = Path.Combine(Directory.GetParent(Application.dataPath).FullName, Out, "Textures");
        var copied = new List<string>();
        foreach (var f in Directory.GetFiles(root, "*", SearchOption.AllDirectories))
        {
            string rel = f.Substring(root.Length + 1).Replace('\\', '/');
            if (rel.StartsWith("tex/")) rel = rel.Substring(4);
            string to = Path.Combine(dst, rel);
            Directory.CreateDirectory(Path.GetDirectoryName(to));
            if (!File.Exists(to) || new FileInfo(to).Length != new FileInfo(f).Length) { File.Copy(f, to, true); copied.Add(rel); }
        }
        AssetDatabase.Refresh();
        int n = 0;
        foreach (var f in Directory.GetFiles(dst, "*", SearchOption.AllDirectories))
        {
            if (f.EndsWith(".meta")) continue;
            string rel = f.Substring(dst.Length + 1).Replace('\\', '/');
            var ti = AssetImporter.GetAtPath($"{Out}/Textures/{rel}") as TextureImporter; if (!ti) continue;
            string nm = Path.GetFileNameWithoutExtension(rel);
            bool normal = nm.EndsWith("_n"), mask = nm.EndsWith("_m"), repeat = nm.EndsWith("_t_c") || nm.EndsWith("_t_n") || rel == "metal.jpg" || rel == "cloth.jpg" || rel.StartsWith("gen/");
            var want = normal ? TextureImporterType.NormalMap : TextureImporterType.Default;
            bool dirty = false;
            if (ti.textureType != want) { ti.textureType = want; dirty = true; }
            if (!normal && ti.sRGBTexture == mask) { ti.sRGBTexture = !mask; dirty = true; }
            var wm = repeat ? TextureWrapMode.Repeat : TextureWrapMode.Clamp;
            if (ti.wrapMode != wm) { ti.wrapMode = wm; dirty = true; }
            if (ti.maxTextureSize != 4096) { ti.maxTextureSize = 4096; dirty = true; }
            if (ti.anisoLevel != 8) { ti.anisoLevel = 8; dirty = true; }
            if (ti.textureCompression != TextureImporterCompression.CompressedHQ) { ti.textureCompression = TextureImporterCompression.CompressedHQ; dirty = true; }
            if (ti.mipmapEnabled == mask) { ti.mipmapEnabled = !mask; dirty = true; }   // a team mask is a dense atlas: mip levels would bleed the army colour over the whole model at range
            if (dirty) ti.SaveAndReimport();
            n++;
        }
        return n;
    }

    static Texture2D Tex(string path)
    {
        if (string.IsNullOrEmpty(path)) return null;
        if (texCache.TryGetValue(path, out var t)) return t;
        string rel = path.StartsWith("tex/") ? path.Substring(4) : path;
        t = AssetDatabase.LoadAssetAtPath<Texture2D>($"{Out}/Textures/{rel}");
        if (!t) Debug.LogWarning("[Dawgs] missing texture " + path);
        return texCache[path] = t;
    }

    // ================================================================ files
    static byte[] ReadBytes(string path)
    {
        if (File.Exists(path)) return File.ReadAllBytes(path);
        if (File.Exists(path + ".gz"))
            using (var fs = File.OpenRead(path + ".gz")) using (var gz = new GZipStream(fs, CompressionMode.Decompress)) using (var ms = new MemoryStream()) { gz.CopyTo(ms); return ms.ToArray(); }
        throw new FileNotFoundException(path);
    }
    static string ReadText(string path) => Encoding.UTF8.GetString(ReadBytes(path));
    static void Dir(string p) { if (!AssetDatabase.IsValidFolder(p)) { var parent = Path.GetDirectoryName(p).Replace('\\', '/'); Dir(parent); AssetDatabase.CreateFolder(parent, Path.GetFileName(p)); } }

    static (O head, byte[] data, int at) Split(byte[] b, string magic)
    {
        if (Encoding.ASCII.GetString(b, 0, 4) != magic) throw new Exception("not a " + magic + " file");
        int n = BitConverter.ToInt32(b, 4);
        var head = DawgsJson.Parse(Encoding.UTF8.GetString(b, 8, n)) as O;
        return (head, b, 8 + n);
    }
    static float[] Floats(byte[] b, int at, List<object> ref2) { if (ref2 == null) return null; int off = (int)(double)ref2[0], len = (int)(double)ref2[1]; var r = new float[len / 4]; Buffer.BlockCopy(b, at + off, r, 0, len); return r; }
    static int[] Ints(byte[] b, int at, List<object> ref2) { if (ref2 == null) return null; int off = (int)(double)ref2[0], len = (int)(double)ref2[1]; var r = new int[len / 4]; Buffer.BlockCopy(b, at + off, r, 0, len); return r; }
    static Vector3 V3(object o) { var f = DawgsJson.Fs(o); return new Vector3(f[0], f[1], f[2]); }
    static Quaternion Q4(object o) { var f = DawgsJson.Fs(o); var q = new Quaternion(f[0], f[1], f[2], f[3]); float m = Mathf.Sqrt(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w); return m > 1e-6f ? new Quaternion(q.x / m, q.y / m, q.z / m, q.w / m) : Quaternion.identity; }

    // ================================================================ one unit
    static GameObject BuildUnit(string key, string modelsDir, string animDir, StringBuilder log)
    {
        var (head, data, at) = Split(ReadBytes(Path.Combine(modelsDir, key + ".dwu")), "DWU1");
        var nodes = DawgsJson.L(head, "nodes"); var meshesJ = DawgsJson.L(head, "meshes"); var matsJ = DawgsJson.L(head, "mats");
        bool isKit = key.StartsWith("kit_");
        string kit = isKit ? key.Substring(4) : null;

        // meshes (one asset per unit, the meshes inside it)
        string meshPath = $"{Out}/Meshes/{key}.asset";
        AssetDatabase.DeleteAsset(meshPath);
        var meshes = new Mesh[meshesJ.Count];
        var holder = ScriptableObject.CreateInstance<DawgsMeshSet>(); AssetDatabase.CreateAsset(holder, meshPath);
        for (int i = 0; i < meshes.Length; i++)
        {
            meshes[i] = MakeMesh(meshesJ[i] as O, data, at, $"{key}_{i}");
            AssetDatabase.AddObjectToAsset(meshes[i], holder);
        }
        holder.meshes = meshes;

        // materials (shared between units when identical)
        var mats = new Material[matsJ.Count]; var flagMat = new bool[matsJ.Count];
        for (int i = 0; i < mats.Length; i++) { mats[i] = MakeMat(matsJ[i] as O); flagMat[i] = DawgsJson.Has(matsJ[i], "perFac"); }

        // the node tree
        var gos = new GameObject[nodes.Count];
        for (int i = 0; i < nodes.Count; i++)
        {
            var n = nodes[i] as O;
            string name = DawgsJson.S(n, "name"); if (string.IsNullOrEmpty(name)) name = "n" + i;
            var g = new GameObject(name); gos[i] = g;
            int parent = (int)DawgsJson.N(n, "parent", -1);
            if (parent >= 0) g.transform.SetParent(gos[parent].transform, false);
            g.transform.localPosition = V3(n["p"]); g.transform.localRotation = Q4(n["q"]); g.transform.localScale = V3(n["s"]);
        }
        var renderers = new List<Renderer>(); var flagRs = new List<Renderer>();
        for (int i = 0; i < nodes.Count; i++)
        {
            var n = nodes[i] as O; var g = gos[i];
            if (!DawgsJson.Has(n, "mesh")) continue;
            var mesh = meshes[(int)DawgsJson.N(n, "mesh")];
            var ml = DawgsJson.L(n, "mats").Select(x => (int)(double)x).ToArray();
            var rm = new Material[Mathf.Max(1, mesh.subMeshCount)];
            for (int k = 0; k < rm.Length; k++) { int mi = ml[Mathf.Min(k, ml.Length - 1)]; rm[k] = mi >= 0 && mi < mats.Length ? mats[mi] : null; }
            bool cast = DawgsJson.B(n, "cast");
            Renderer r;
            if (DawgsJson.S(n, "type") == "SkinnedMesh" && DawgsJson.Has(n, "skin"))
            {
                var sk = DawgsJson.O(n, "skin");
                var bl = DawgsJson.L(sk, "bones").Select(x => (int)(double)x).ToArray();
                var bind = DawgsJson.L(sk, "bind");
                var smr = g.AddComponent<SkinnedMeshRenderer>();
                smr.bones = bl.Select(b => b >= 0 ? gos[b].transform : null).ToArray();
                var bp = new Matrix4x4[bl.Length];
                for (int b = 0; b < bl.Length; b++) { var e = DawgsJson.Fs(bind[b]); var M = new Matrix4x4(); for (int rr = 0; rr < 4; rr++) for (int cc = 0; cc < 4; cc++) M[rr, cc] = e[rr * 4 + cc]; bp[b] = M; }
                mesh.bindposes = bp;
                smr.sharedMesh = mesh;
                smr.rootBone = smr.bones.FirstOrDefault(t => t && t.name == "hips") ?? smr.bones[0];
                smr.updateWhenOffscreen = false;
                smr.quality = SkinQuality.Bone4;
                smr.localBounds = new Bounds(Vector3.up * 0.8f, Vector3.one * 2.4f);
                r = smr;
            }
            else
            {
                g.AddComponent<MeshFilter>().sharedMesh = mesh;
                r = g.AddComponent<MeshRenderer>();
            }
            r.sharedMaterials = rm;
            r.shadowCastingMode = cast ? ShadowCastingMode.On : ShadowCastingMode.Off;
            renderers.Add(r);
            if (ml.Any(mi => mi >= 0 && mi < flagMat.Length && flagMat[mi])) flagRs.Add(r);
        }
        for (int i = 0; i < nodes.Count; i++) if (!DawgsJson.B(nodes[i], "vis")) gos[i].SetActive(false);
        if (renderers.Count == 0) { UnityEngine.Object.DestroyImmediate(gos[0]); AssetDatabase.DeleteAsset(meshPath); return null; }

        // the prefab: root (positioned by the game, forward +x) > model (scaled) > the nodes
        var root = new GameObject(key);
        var model = gos[0]; model.name = "model"; model.transform.SetParent(root.transform, false);
        if (isKit) model.transform.localScale = Vector3.one * unitScale;
        var role = new Dictionary<string, Transform>();
        for (int i = 0; i < nodes.Count; i++) { string r = DawgsJson.S(nodes[i], "role"); if (!string.IsNullOrEmpty(r) && !role.ContainsKey(r)) role[r] = gos[i].transform; }
        Transform R(string r) => role.TryGetValue(r, out var t) ? t : null;
        Transform[] RList(string prefix, string suffix = "")
        {
            var l = new List<Transform>();
            for (int i = 0; i < 64; i++) { var t = R($"{prefix}[{i}]{suffix}"); if (t) l.Add(t); else if (i > 0 && !R($"{prefix}[{i + 1}]{suffix}")) break; }
            return l.ToArray();
        }

        var um = root.AddComponent<DawgsUnitModel>();
        um.key = key; um.infantry = isKit; um.modelScale = model.transform.localScale.x;
        um.renderers = renderers.ToArray(); um.flagRenderers = flagRs.ToArray();
        var rig = root.AddComponent<DawgsUnitRig>();
        rig.model = um; rig.infantry = isKit;

        if (isKit)
        {
            // the flag bearer's colours: a cloth on the pole, painted with the army's flag
            if (kit == "flagb2") AddFlag(model.transform, um);
            BuildInfantry(kit, model, rig, animDir, log);
        }
        else
        {
            string vk = key.StartsWith("vk_") ? key.Substring(3) : key.Substring(2);
            BuildVehicle(vk, key, um, rig, R, RList, model);
        }
        var muz = RList("muz"); if (muz.Length == 0 && R("sk.muz")) muz = new[] { R("sk.muz") };
        rig.muzzles = muz;

        string pfPath = isKit ? $"{Out}/Prefabs/Kits/{kit}.prefab" : $"{Out}/Prefabs/{key.Substring(key.IndexOf('_') + 1)}.prefab";
        var pf = PrefabUtility.SaveAsPrefabAsset(root, pfPath);
        UnityEngine.Object.DestroyImmediate(root);
        log.Append($"\n{key}: {renderers.Count} parts");
        return pf;
    }

    static void AddFlag(Transform model, DawgsUnitModel um)
    {
        var gun = model.GetComponentsInChildren<Transform>(true).FirstOrDefault(t => t.name == "gun"); if (!gun) return;
        var fm = DawgsJson.O(meta, "flagb2"); if (fm == null) return;
        var g = new GameObject("flag"); g.transform.SetParent(gun, false);
        g.transform.localPosition = new Vector3(0f, (float)DawgsJson.N(fm, "y"), 0f);
        var cloth = g.AddComponent<DawgsFlagCloth>();
        cloth.width = (float)DawgsJson.N(fm, "w"); cloth.height = (float)DawgsJson.N(fm, "h");
        var mr = g.AddComponent<MeshRenderer>();
        var m = MatFor("flag", () =>
        {
            var mt = new Material(Shader.Find("Dawgs/Unit")) { name = "flag" };
            mt.SetFloat("_Cull", 0f); mt.SetFloat("_Smoothness", 0.15f);
            return mt;
        });
        mr.sharedMaterial = m;
        var l = um.renderers.ToList(); l.Add(mr); um.renderers = l.ToArray();
        var fl = um.flagRenderers.ToList(); fl.Add(mr); um.flagRenderers = fl.ToArray();
    }

    // ================================================================ meshes
    static Mesh MakeMesh(O m, byte[] b, int at, string name)
    {
        var mesh = new Mesh { name = name };
        var pos = Floats(b, at, DawgsJson.L(m, "pos"));
        int n = pos.Length / 3;
        if (n > 65000) mesh.indexFormat = IndexFormat.UInt32;
        var V = new Vector3[n]; for (int i = 0; i < n; i++) V[i] = new Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
        mesh.vertices = V;
        var nrm = Floats(b, at, DawgsJson.L(m, "nrm"));
        if (nrm != null) { var N = new Vector3[n]; for (int i = 0; i < n; i++) N[i] = new Vector3(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]); mesh.normals = N; }
        var uv = Floats(b, at, DawgsJson.L(m, "uv"));
        if (uv != null) { var U = new Vector2[n]; for (int i = 0; i < n; i++) U[i] = new Vector2(uv[i * 2], uv[i * 2 + 1]); mesh.uv = U; }
        var col = Floats(b, at, DawgsJson.L(m, "col"));
        if (col != null) { var C = new Color[n]; for (int i = 0; i < n; i++) C[i] = new Color(col[i * 3], col[i * 3 + 1], col[i * 3 + 2], 1f); mesh.colors = C; }
        var team = Floats(b, at, DawgsJson.L(m, "team"));
        if (team != null) { var T = new List<Vector3>(n); for (int i = 0; i < n; i++) T.Add(new Vector3(team[i * 3], team[i * 3 + 1], team[i * 3 + 2])); mesh.SetUVs(2, T); }
        var bi = Ints(b, at, DawgsJson.L(m, "bi"));
        var bw = Floats(b, at, DawgsJson.L(m, "bw"));
        if (bi != null && bw != null)
        {
            var W = new BoneWeight[n];
            for (int i = 0; i < n; i++)
            {
                float w0 = bw[i * 4], w1 = bw[i * 4 + 1], w2 = bw[i * 4 + 2], w3 = bw[i * 4 + 3], s = w0 + w1 + w2 + w3; if (s <= 1e-6f) { w0 = 1; s = 1; }
                W[i] = new BoneWeight { boneIndex0 = bi[i * 4], weight0 = w0 / s, boneIndex1 = bi[i * 4 + 1], weight1 = w1 / s, boneIndex2 = bi[i * 4 + 2], weight2 = w2 / s, boneIndex3 = bi[i * 4 + 3], weight3 = w3 / s };
            }
            mesh.boneWeights = W;
        }
        var idx = Ints(b, at, DawgsJson.L(m, "idx"));
        var groups = DawgsJson.L(m, "groups");
        if (groups != null && groups.Count > 1)
        {
            mesh.subMeshCount = groups.Count;
            for (int g = 0; g < groups.Count; g++)
            {
                var gg = DawgsJson.Fs(groups[g]); int st = (int)gg[0], cnt = (int)Mathf.Min(gg[1], idx.Length - gg[0]);
                if (cnt < 0) cnt = 0;
                var sub = new int[cnt - cnt % 3]; Array.Copy(idx, st, sub, 0, sub.Length);
                mesh.SetTriangles(sub, g, true);
            }
        }
        else mesh.SetTriangles(idx, 0, true);
        if (nrm == null) mesh.RecalculateNormals();
        if (uv != null) mesh.RecalculateTangents();
        mesh.RecalculateBounds();
        return mesh;
    }

    // ================================================================ materials
    static Material MatFor(string id, Func<Material> make)
    {
        if (matCache.TryGetValue(id, out var m) && m) return m;
        string path = $"{Out}/Materials/{id}.mat";
        m = AssetDatabase.LoadAssetAtPath<Material>(path);
        var fresh = make();
        if (m) { m.shader = fresh.shader; m.CopyPropertiesFromMaterial(fresh); UnityEngine.Object.DestroyImmediate(fresh); EditorUtility.SetDirty(m); }
        else { m = fresh; AssetDatabase.CreateAsset(m, path); }
        return matCache[id] = m;
    }

    static Material MakeMat(O d)
    {
        string type = DawgsJson.S(d, "type") ?? "";
        // a stable name from the description
        string sig = DawgsJson.S(d, "map") + "|" + DawgsJson.S(d, "normal") + "|" + DawgsJson.S(d, "mask") + "|" + type + "|" + DawgsJson.B(d, "vc") + "|" +
                     string.Join(",", DawgsJson.Fs(d.TryGetValue("color", out var cc) ? cc : null) ?? new float[0]) + "|" + string.Join(",", DawgsJson.Fs(d.TryGetValue("emissive", out var ee) ? ee : null) ?? new float[0]) + "|" +
                     DawgsJson.N(d, "opacity", 1) + "|" + DawgsJson.N(d, "side") + "|" + (DawgsJson.O(d, "detail") != null ? DawgsJson.S(DawgsJson.O(d, "detail"), "tex") + DawgsJson.N(DawgsJson.O(d, "detail"), "k") + DawgsJson.N(DawgsJson.O(d, "detail"), "s") : "") + "|" +
                     DawgsJson.B(d, "transparent") + "|" + DawgsJson.N(d, "alphaTest") + "|" + DawgsJson.B(d, "track") + "|" + DawgsJson.N(d, "shin") + "|" + DawgsJson.N(d, "blending", 1);
        string id = "um_" + Hash(sig);
        return MatFor(id, () =>
        {
            var m = new Material(Shader.Find("Dawgs/Unit"));
            var c = DawgsJson.Fs(d.TryGetValue("color", out var co) ? co : null) ?? new[] { 1f, 1f, 1f };
            float op = (float)DawgsJson.N(d, "opacity", 1);
            bool unlit = type == "MeshBasicMaterial" || type == "SpriteMaterial";
            float k = unlit ? 1f : AlbedoK;
            m.SetColor("_BaseColor", new Color(c[0] * k, c[1] * k, c[2] * k, op));
            var map = Tex(DawgsJson.S(d, "map")); if (map) m.SetTexture("_BaseMap", map);
            var nm = Tex(DawgsJson.S(d, "normal")); if (nm) { m.SetTexture("_BumpMap", nm); m.SetFloat("_UseNormal", 1f); }
            var mk = Tex(DawgsJson.S(d, "mask")); if (mk) { m.SetTexture("_MaskMap", mk); m.SetFloat("_UseMask", 1f); }
            var gl = DawgsJson.Fs(d.TryGetValue("glow", out var go) ? go : null); if (gl != null) m.SetColor("_GlowColor", new Color(gl[0], gl[1], gl[2], 1f));
            if (DawgsJson.Has(d, "rim")) m.SetFloat("_RimStrength", (float)DawgsJson.N(d, "rim") * RimK / 0.6f);
            if (DawgsJson.B(d, "vc")) { m.SetFloat("_VertexColor", 1f); m.SetFloat("_VertexTeam", 1f); }
            var det = DawgsJson.O(d, "detail");
            if (det != null)
            {
                var dt = Tex(DawgsJson.S(det, "tex")); if (dt) m.SetTexture("_DetailMap", dt);
                var mean = DawgsJson.Fs(det["mean"]); m.SetColor("_DetailMean", new Color(mean[0], mean[1], mean[2], 1f));
                m.SetFloat("_DetailStrength", (float)DawgsJson.N(det, "k")); m.SetFloat("_DetailScale", (float)DawgsJson.N(det, "s"));
            }
            var em = DawgsJson.Fs(d.TryGetValue("emissive", out var eo) ? eo : null);
            if (em != null && !unlit && (em[0] + em[1] + em[2]) > 0.001f) m.SetColor("_EmissionColor", new Color(em[0], em[1], em[2], 1f).linear);
            float shin = (float)DawgsJson.N(d, "shin", 30);
            m.SetFloat("_Smoothness", Mathf.Clamp(Mathf.Log(Mathf.Max(2f, shin), 2f) / 12f, 0.08f, 0.6f));
            if (unlit) m.SetFloat("_Unlit", 1f);
            int side = (int)DawgsJson.N(d, "side");
            m.SetFloat("_Cull", side == 2 ? 0f : side == 1 ? 1f : 2f);
            float at = (float)DawgsJson.N(d, "alphaTest");
            if (at > 0.001f) { m.SetFloat("_Cutoff", at); m.renderQueue = (int)RenderQueue.AlphaTest; }
            if (DawgsJson.B(d, "transparent") && (op < 0.999f || DawgsJson.Has(d, "alphaMap") || (int)DawgsJson.N(d, "blending", 1) != 1))
            {
                bool add = (int)DawgsJson.N(d, "blending", 1) == 2;
                m.SetFloat("_SrcBlend", (float)BlendMode.SrcAlpha); m.SetFloat("_DstBlend", (float)(add ? BlendMode.One : BlendMode.OneMinusSrcAlpha));
                m.SetFloat("_ZWrite", 0f); m.renderQueue = (int)RenderQueue.Transparent; m.SetOverrideTag("RenderType", "Transparent");
            }
            m.enableInstancing = true;
            return m;
        });
    }

    static string Hash(string s)
    {
        unchecked { uint h = 2166136261; foreach (char ch in s) { h ^= ch; h *= 16777619; } return h.ToString("x8"); }
    }

    // ================================================================ vehicles and everything that isn't a marine
    static void BuildVehicle(string vk, string key, DawgsUnitModel um, DawgsUnitRig rig, Func<string, Transform> R, Func<string, string, Transform[]> RList, GameObject model)
    {
        var vkm = DawgsJson.O(DawgsJson.O(meta, "vk"), vk);
        var rg = vkm != null ? DawgsJson.O(vkm, "rig") : null;
        rig.aimBone = R("tur") ?? R("st") ?? R("pg");
        rig.kickBone = null; rig.recoilDistance = 0f;
        rig.maxYaw = 180f; rig.holdAim = 2.5f;
        rig.traverseSpeed = vk == "htank" ? 50f : vk == "mtank" || vk == "ltank" ? 75f : 120f;
        um.barrels = RList("barrels", "");
        if (um.barrels.Length == 0 && R("br")) um.barrels = new[] { R("br") };
        um.recoil = rg != null ? (float)DawgsJson.N(rg, "recoil", 0.1) : vk == "spg" ? 0.4f : 0.1f;
        um.linkRecoil = rg != null && DawgsJson.B(rg, "linkRecoil");
        um.spin = R("spin.g");
        if (R("elevE") && rg != null)
        {
            um.elev = R("elevE"); um.elevIdle = (float)DawgsJson.N(rg, "elevIdle"); um.elevMin = (float)DawgsJson.N(rg, "elevMin");
            um.elevMax = (float)DawgsJson.N(rg, "elevMax", 1.2); um.elev0 = (float)DawgsJson.N(rg, "elev0");
        }
        if (R("gunGroup") && rg != null)
        {
            um.gunGroup = R("gunGroup"); um.gunStow = (float)DawgsJson.N(rg, "gunStowPitch"); um.gunMin = (float)DawgsJson.N(rg, "gunPitchMin"); um.gunMax = (float)DawgsJson.N(rg, "gunPitchMax", 1.05);
        }
        else if (R("cr")) { um.gunGroup = R("cr"); um.gunStow = 0.16f; um.gunMin = 0f; um.gunMax = 1.1f; }
        if (R("spades") && rg != null)
        {
            um.spades = R("spades"); um.spadeStow = (float)DawgsJson.N(rg, "spadeStowAng"); um.spadeDeploy = (float)DawgsJson.N(rg, "spadeDeployAng"); um.deployTime = (float)DawgsJson.N(rg, "deploy", 1.4);
        }
        um.radar = R("radar");
        var ry = new List<Transform>(); var rz = new List<Transform>(); var rx = new List<Transform>();
        if (R("rotor")) ry.Add(R("rotor"));
        if (R("fan")) rz.Add(R("fan"));
        foreach (var t in RList("props", "")) rx.Add(t);
        foreach (var t in RList("fans", "")) rx.Add(t);
        um.rotorsY = ry.ToArray(); um.rotorsZ = rz.ToArray(); um.rotorsX = rx.ToArray();
        // wheels that roll (the rest of the running gear is drawn on the treads)
        var wl = DawgsJson.L(vkm, "wheels"); var wh = new List<Transform>(); var wr = new List<float>(); var wz = new List<float>();
        if (wl != null)
            for (int i = 0; i < wl.Count; i++)
            {
                var w = wl[i] as O; var sp = R($"wheels[{i}].sp"); var g = R($"wheels[{i}]");
                if (!sp || !g || !DawgsJson.B(w, "roll")) continue;
                wh.Add(sp); wr.Add((float)DawgsJson.N(w, "r", 0.35)); wz.Add(-g.localPosition.z);
            }
        var rwh = RList("rwh", "");   // the rover's own wheels
        foreach (var g in rwh) { var sp = g.childCount > 0 ? g.GetChild(0) : g; wh.Add(sp); wr.Add(0.38f); wz.Add(-g.localPosition.z); }
        um.wheels = wh.ToArray(); um.wheelR = wr.ToArray(); um.wheelZ = wz.ToArray();
        var tl = DawgsJson.L(vkm, "trk"); var tr = new List<Renderer>(); var kb = new List<float>(); var sd = new List<float>(); var hw = new List<float>();
        if (tl != null)
            for (int i = 0; i < tl.Count; i++)
            {
                var t = R($"trk[{i}].o"); var r = t ? t.GetComponent<Renderer>() : null; if (!r) continue;
                var T = tl[i] as O; tr.Add(r); kb.Add((float)DawgsJson.N(T, "kb")); sd.Add((float)DawgsJson.N(T, "side")); hw.Add((float)DawgsJson.N(T, "hw"));
            }
        um.treads = tr.ToArray(); um.treadKb = kb.ToArray(); um.treadSide = sd.ToArray(); um.treadHw = hw.ToArray();
        // wheel size for the older Drive timing (unused by imported models, kept sensible)
        rig.wheelRadius = wr.Count > 0 ? wr.Average() * um.modelScale : 0.35f;
    }

    // ================================================================ marines: clips and the Animator
    static void BuildInfantry(string kit, GameObject model, DawgsUnitRig rig, string animDir, StringBuilder log)
    {
        var bones = model.GetComponentsInChildren<Transform>(true).ToDictionary(t => t.name, t => t, StringComparer.Ordinal);
        rig.aimBone = bones.TryGetValue("spine", out var sp) ? sp : null;
        rig.kickBone = null; rig.recoilDistance = 0f;
        rig.maxYaw = 75f; rig.traverseSpeed = 240f; rig.holdAim = 2.5f;
        string apath = Path.Combine(animDir, kit + ".dwa");
        if (!File.Exists(apath) && !File.Exists(apath + ".gz")) { log.Append($" (no animations for {kit})"); return; }
        var (head, data, at) = Split(ReadBytes(apath), "DWA1");
        var bl = DawgsJson.L(head, "bones"); int nb = bl.Count, stride = (int)DawgsJson.N(head, "stride");
        var anim = model.AddComponent<Animator>(); anim.applyRootMotion = false; anim.cullingMode = AnimatorCullingMode.AlwaysAnimate;
        string[] paths = new string[nb]; bool[] moves = new bool[nb];
        for (int b = 0; b < nb; b++)
        {
            string bn = DawgsJson.S(bl[b], "name");
            paths[b] = bones.TryGetValue(bn, out var t) ? AnimationUtility.CalculateTransformPath(t, model.transform) : null;
        }
        string dir = $"{Out}/Anim/{kit}"; Dir(dir);
        var clips = new Dictionary<string, AnimationClip>(); var info = new Dictionary<string, O>();
        foreach (O tk in DawgsJson.L(head, "takes"))
        {
            string name = DawgsJson.S(tk, "name");
            int n = (int)DawgsJson.N(tk, "n"); float dt = (float)DawgsJson.N(tk, "dt"); bool loop = DawgsJson.B(tk, "loop");
            int off = (int)DawgsJson.N(tk, "off");
            var F = new float[n * stride]; Buffer.BlockCopy(data, at + off, F, 0, n * stride * 4);
            var clip = new AnimationClip { name = name, frameRate = Mathf.Round(1f / dt) };
            for (int b = 0; b < nb; b++)
            {
                if (paths[b] == null) continue;
                var kx = new List<Keyframe>[7]; for (int c = 0; c < 7; c++) kx[c] = new List<Keyframe>();
                Quaternion prev = Quaternion.identity; Vector3 p0 = Vector3.zero; float pmax = 0f;
                // loops: the last sample is the cycle's phase 0, so it opens the clip too
                int first = loop ? -1 : 0;
                for (int f = first; f < n; f++)
                {
                    int src = f < 0 ? n - 1 : f; int o = src * stride + b * 7;
                    float t = loop ? (f + 1) * dt : f * dt;
                    var q = new Quaternion(F[o + 3], F[o + 4], F[o + 5], F[o + 6]);
                    if (f > first && Quaternion.Dot(prev, q) < 0f) q = new Quaternion(-q.x, -q.y, -q.z, -q.w);
                    prev = q;
                    var p = new Vector3(F[o], F[o + 1], F[o + 2]);
                    if (f == first) p0 = p; else pmax = Mathf.Max(pmax, (p - p0).sqrMagnitude);
                    kx[0].Add(new Keyframe(t, p.x)); kx[1].Add(new Keyframe(t, p.y)); kx[2].Add(new Keyframe(t, p.z));
                    kx[3].Add(new Keyframe(t, q.x)); kx[4].Add(new Keyframe(t, q.y)); kx[5].Add(new Keyframe(t, q.z)); kx[6].Add(new Keyframe(t, q.w));
                }
                string[] props = { "m_LocalPosition.x", "m_LocalPosition.y", "m_LocalPosition.z", "m_LocalRotation.x", "m_LocalRotation.y", "m_LocalRotation.z", "m_LocalRotation.w" };
                bool movesPos = pmax > 1e-8f || DawgsJson.S(bl[b], "name") == "hips" || DawgsJson.S(bl[b], "name") == "mag";
                // drop the samples a straight line between their neighbours reproduces (to well under what can be seen)
                if (movesPos) { var kp = Reduce(kx, 0, 3, 2e-5f); for (int c = 0; c < 3; c++) clip.SetCurve(paths[b], typeof(Transform), props[c], Linear(kx[c], kp)); }
                var kq = Reduce(kx, 3, 4, 2e-4f);
                for (int c = 3; c < 7; c++) clip.SetCurve(paths[b], typeof(Transform), props[c], Linear(kx[c], kq));
            }
            // the spare magazine: hidden (scaled away) while it is out of the rifle
            int magB = bl.FindIndex(x => DawgsJson.S(x, "name") == "mag");
            if (magB >= 0 && paths[magB] != null)
            {
                var ks = new List<Keyframe>(); float lastV = -1;
                for (int f = 0; f < n; f++)
                {
                    float v = F[f * stride + nb * 7] > 0.5f ? 1f : 0.001f; float t = loop ? (f + 1) * dt : f * dt;
                    if (v != lastV) { if (ks.Count > 0) ks.Add(new Keyframe(t - 0.001f, lastV)); ks.Add(new Keyframe(t, v)); lastV = v; }
                }
                if (loop && ks.Count > 0) ks.Insert(0, new Keyframe(0f, F[(n - 1) * stride + nb * 7] > 0.5f ? 1f : 0.001f));
                if (ks.Count > 0) foreach (var ax in new[] { "x", "y", "z" }) clip.SetCurve(paths[magB], typeof(Transform), "m_LocalScale." + ax, new AnimationCurve(ks.ToArray()));
            }
            var st = AnimationUtility.GetAnimationClipSettings(clip); st.loopTime = loop; AnimationUtility.SetAnimationClipSettings(clip, st);
            clip.EnsureQuaternionContinuity();
            string cp = $"{dir}/{Safe(name)}.anim";
            var old = AssetDatabase.LoadAssetAtPath<AnimationClip>(cp);
            if (old) { EditorUtility.CopySerialized(clip, old); clip = old; } else AssetDatabase.CreateAsset(clip, cp);
            clips[name] = clip; info[name] = tk;
        }

        // gaits: walk / run / sprint, as captured (m/s and m per cycle at game scale)
        var gaits = new[] { "Walk", "Run", "Sprint" }.Where(clips.ContainsKey).ToArray();
        rig.gaitSpeed = gaits.Select(g => (float)DawgsJson.N(info[g], "speed")).ToArray();
        rig.gaitStride = gaits.Select(g => (float)DawgsJson.N(info[g], "stride")).ToArray();
        rig.fidgets = clips.Keys.Where(k => k.StartsWith("idle_") || k.StartsWith("flav_")).ToArray();
        rig.hits = clips.Keys.Where(k => k.StartsWith("hit_")).ToArray();
        rig.deaths = clips.Keys.Where(k => k.StartsWith("death_")).ToArray();
        rig.prone = clips.ContainsKey("ProneDown");

        // the Animator
        string cpath = $"{dir}/{kit}.controller";
        AssetDatabase.DeleteAsset(cpath);
        var ctrl = AnimatorController.CreateAnimatorControllerAtPath(cpath);
        ctrl.AddParameter("Speed", AnimatorControllerParameterType.Float);
        ctrl.AddParameter(new AnimatorControllerParameter { name = "Dir", type = AnimatorControllerParameterType.Float, defaultFloat = 1f });
        ctrl.AddParameter("Aim", AnimatorControllerParameterType.Float);
        var sm = ctrl.layers[0].stateMachine;
        AnimationClip C(string n) => clips.TryGetValue(n, out var c) ? c : null;
        Motion Blend1(string name, string param, params (Motion m, float th)[] kids)
        {
            var bt = new BlendTree { name = name, blendType = BlendTreeType.Simple1D, blendParameter = param, useAutomaticThresholds = false };
            AssetDatabase.AddObjectToAsset(bt, ctrl);
            foreach (var (m, th) in kids) if (m) bt.AddChild(m, th);
            return bt;
        }
        var sIdle = sm.AddState("Idle"); sIdle.motion = C("AimIdle") ? Blend1("Idle", "Aim", (C("Idle"), 0f), (C("AimIdle"), 1f)) : C("Idle");
        var relaxed = Blend1("Gait", "Speed", gaits.Select((g, i) => ((Motion)C(g), rig.gaitSpeed[i])).ToArray());
        var aimG = new[] { "AimWalk", "AimRun", "AimSprint" };
        var aimed = Blend1("AimGait", "Speed", aimG.Select((g, i) => ((Motion)C(g), i < rig.gaitSpeed.Length ? rig.gaitSpeed[i] : 1f)).Where(x => x.Item1).ToArray());
        var sMove = sm.AddState("Walk"); sMove.motion = Blend1("Move", "Aim", (relaxed, 0f), (aimed, 1f));
        sMove.speedParameter = "Dir"; sMove.speedParameterActive = true;
        sm.defaultState = sIdle;
        var go = sIdle.AddTransition(sMove); go.hasExitTime = false; go.duration = 0.15f; go.AddCondition(AnimatorConditionMode.Greater, 0.2f, "Speed");
        var stop = sMove.AddTransition(sIdle); stop.hasExitTime = false; stop.duration = 0.2f; stop.AddCondition(AnimatorConditionMode.Less, 0.15f, "Speed");
        void ToWalk(AnimatorState s, float blend)
        {
            var t = s.AddTransition(sMove); t.hasExitTime = false; t.hasFixedDuration = true; t.duration = blend;
            t.AddCondition(AnimatorConditionMode.Greater, 0.2f, "Speed");
        }
        void Then(AnimatorState s, AnimatorState next, float blend)
        {
            var t = s.AddTransition(next); t.hasExitTime = true; t.hasFixedDuration = true; t.duration = blend;
            float len = s.motion is AnimationClip c && c.length > 0.01f ? c.length : 1f;
            t.exitTime = Mathf.Clamp01(1f - blend / len);
        }
        foreach (var n in rig.fidgets.Concat(rig.hits).Concat(new[] { "Reload" }))
        {
            if (!C(n)) continue;
            var s = sm.AddState(n); s.motion = C(n);
            ToWalk(s, 0.2f); Then(s, sIdle, 0.25f);
        }
        if (C("KneelDown") && C("KneelIdle") && C("KneelUp"))
        {
            var sDown = sm.AddState("KneelDown"); sDown.motion = C("KneelDown");
            var sKneel = sm.AddState("KneelIdle"); sKneel.motion = C("AimKneel") ? Blend1("Kneel", "Aim", (C("KneelIdle"), 0f), (C("AimKneel"), 1f)) : C("KneelIdle");
            var sUp = sm.AddState("KneelUp"); sUp.motion = C("KneelUp"); sUp.speed = 1.3f;
            ToWalk(sDown, 0.25f); ToWalk(sKneel, 0.28f); ToWalk(sUp, 0.2f);
            Then(sDown, sKneel, 0.08f); Then(sUp, sIdle, 0.12f);
        }
        if (C("ProneDown") && C("ProneAim") && C("ProneUp"))
        {
            var pd = sm.AddState("ProneDown"); pd.motion = C("ProneDown");
            var pa = sm.AddState("ProneAim"); pa.motion = C("ProneAim");
            var pu = sm.AddState("ProneUp"); pu.motion = C("ProneUp");
            Then(pd, pa, 0.08f); Then(pu, sIdle, 0.12f); ToWalk(pu, 0.2f);
        }
        foreach (var n in rig.deaths) { var s = sm.AddState(n); s.motion = C(n); }
        anim.runtimeAnimatorController = ctrl;
        rig.animator = anim;
    }

    // which samples to keep: greedy, a key goes only if linear interpolation from the last kept key to the next one holds
    // every skipped sample within eps on all the channels given (a quaternion's four together)
    static List<int> Reduce(List<Keyframe>[] kx, int c0, int nc, float eps)
    {
        int n = kx[c0].Count; var keep = new List<int> { 0 };
        if (n <= 2) { for (int i = 1; i < n; i++) keep.Add(i); return keep; }
        int start = 0;
        for (int j = start + 2; j < n; j++)
        {
            bool ok = true;
            for (int k = start + 1; k < j && ok; k++)
            {
                float t0 = kx[c0][start].time, t1 = kx[c0][j].time, u = (kx[c0][k].time - t0) / Mathf.Max(1e-6f, t1 - t0);
                for (int c = c0; c < c0 + nc; c++)
                    if (Mathf.Abs(Mathf.Lerp(kx[c][start].value, kx[c][j].value, u) - kx[c][k].value) > eps) { ok = false; break; }
            }
            if (!ok) { keep.Add(j - 1); start = j - 1; }
        }
        keep.Add(n - 1);
        return keep;
    }
    static AnimationCurve Linear(List<Keyframe> keys, List<int> keep)
    {
        var K = new Keyframe[keep.Count];
        for (int i = 0; i < K.Length; i++) K[i] = new Keyframe(keys[keep[i]].time, keys[keep[i]].value);
        for (int i = 0; i < K.Length; i++)
        {
            float inT = i > 0 ? (K[i].value - K[i - 1].value) / Mathf.Max(1e-6f, K[i].time - K[i - 1].time) : 0f;
            float outT = i < K.Length - 1 ? (K[i + 1].value - K[i].value) / Mathf.Max(1e-6f, K[i + 1].time - K[i].time) : 0f;
            K[i].inTangent = i > 0 ? inT : outT; K[i].outTangent = i < K.Length - 1 ? outT : inT;
        }
        return new AnimationCurve(K);
    }

    static string Safe(string s) { foreach (var c in Path.GetInvalidFileNameChars()) s = s.Replace(c, '_'); return s; }
}


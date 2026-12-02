// Dawgs Uprising -> Unity: the props of a big map (trees, rocks, fences, crates: tens of thousands of them) drawn with
// GPU instancing instead of a GameObject each. Data/Maps/<id>_props.bytes holds every prototype's instances (position,
// rotation, scale and the game's per-instance tint, 13 floats); they are batched by prototype, tint and 96 m tile, and
// a tile off screen is skipped. Tints share material copies (rounded like the slice builder's tint variants).
// Ground overlays (the web game's forest-floor tiles: flat, see-through unit squares of leaf litter and shade laid
// under every wood) are not drawn as squares: they are rasterised into a soft forest-floor mask (R litter, G shade)
// that the Dawgs terrain shader reads, so woods sit on darker, littered ground with organic edges.
// Ground plant cards (the web game's crossed flower/weed quads) are replaced by real plants from Resources/DawgsPlantSet:
// a weighted mix of simplified Poly Haven scans scattered around each card, in 64 m tiles that switch to cheaper meshes,
// lose their shadows, are thinned and finally stop drawing with distance from the camera.
using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

[ExecuteAlways]
public class DawgsPropInstancer : MonoBehaviour
{
    [Serializable] public class Proto { public string key; public Mesh[] meshes; public Material[] materials; }

    public TextAsset data;
    public List<Proto> protos = new List<Proto>();
    public float tile = 96f;
    public bool shadows = true;
    [Tooltip("replace the web game's plant cards with the real plants in Resources/DawgsPlantSet")] public bool realPlants = true;
    [Tooltip("optional: a plant set other than Resources/DawgsPlantSet")] public DawgsPlantSet plantSet;
    public float plantTile = 64f;

    class Batch { public Mesh mesh, far; public Material mat; public Bounds bounds; public bool plant, thin; public float maxD; public readonly List<Matrix4x4> m = new List<Matrix4x4>(); }
    float plantDraw, plantThin, plantShadow, plantLod;
    public int Plants { get; private set; }
    public int PlantCards { get; private set; }
    List<Batch> batches;
    readonly Dictionary<string, Material> tinted = new Dictionary<string, Material>();
    readonly Plane[] planes = new Plane[6];
    static readonly int BaseColor = Shader.PropertyToID("_BaseColor");

    public int Instances { get; private set; }
    public int GroundOverlays { get; private set; }
    Texture2D forestMask;
    static readonly int ForestMaskId = Shader.PropertyToID("_DawgsForestMask"), ForestRectId = Shader.PropertyToID("_DawgsForestRect"), ForestOnId = Shader.PropertyToID("_DawgsForestOn");

    void OnEnable() { Build(); }
    void OnDisable()
    {
        foreach (var m in tinted.Values) if (m) { if (Application.isPlaying) Destroy(m); else DestroyImmediate(m); }
        tinted.Clear(); batches = null;
        Shader.SetGlobalFloat(ForestOnId, 0f);
        if (forestMask) { if (Application.isPlaying) Destroy(forestMask); else DestroyImmediate(forestMask); forestMask = null; }
    }

    /// a flat, see-through unit square in Dawgs/Lit: one of the web game's ground overlay tiles. Channel 0 = textured
    /// (leaf litter), 1 = plain colour (shade).
    static bool IsGroundOverlay(Proto P, out int channel)
    {
        channel = 0;
        if (P.meshes.Length != 1 || !P.meshes[0] || P.materials.Length < 1 || !P.materials[0]) return false;
        var b = P.meshes[0].bounds.size; var m = P.materials[0];
        if (b.y > 0.01f || Mathf.Abs(b.x - 1f) > 0.05f || Mathf.Abs(b.z - 1f) > 0.05f) return false;
        if (m.shader.name != "Dawgs/Lit" || m.renderQueue < 2500) return false;
        channel = m.HasProperty("_BaseMap") && m.GetTexture("_BaseMap") ? 0 : 1;
        return true;
    }

    public void Build()
    {
        batches = new List<Batch>(); Instances = 0; Plants = 0; PlantCards = 0;
        if (!data) return;
        var byKey = new Dictionary<string, Proto>(); foreach (var p in protos) if (p != null && p.meshes != null) byKey[p.key] = p;
        var b = data.bytes; int o = 0;
        float F() { float v = BitConverter.ToSingle(b, o); o += 4; return v; }
        int nP = BitConverter.ToInt32(b, o); o += 4;
        var map = new Dictionary<(Mesh, Material, int, int), Batch>();
        var overlays = new List<(Matrix4x4 m, int ch)>();
        var set = realPlants ? (plantSet ? plantSet : DawgsPlantSet.Load()) : null;
        var plantMap = new Dictionary<(Mesh, Material, int, int), Batch>();
        var rng = new System.Random(1847);   // same scatter every load
        if (set) { plantDraw = set.drawDistance; plantThin = set.thinDistance; plantShadow = set.shadowDistance; plantLod = set.lodDistance; }
        for (int pi = 0; pi < nP; pi++)
        {
            int kl = BitConverter.ToInt32(b, o); o += 4; string key = System.Text.Encoding.UTF8.GetString(b, o, kl); o += kl;
            int n = BitConverter.ToInt32(b, o); o += 4;
            if (!byKey.TryGetValue(key, out var P)) { o += n * 13 * 4; continue; }
            if (set && set.plants.Length > 0 && DawgsPlantSet.IsCard(P.meshes, P.materials))
            {
                for (int i = 0; i < n; i++)
                {
                    var pos = new Vector3(BitConverter.ToSingle(b, o), BitConverter.ToSingle(b, o + 4), BitConverter.ToSingle(b, o + 8));
                    o += 13 * 4;
                    ScatterPlants(set, pos, rng, plantMap);
                    PlantCards++;
                }
                continue;
            }
            bool overlay = IsGroundOverlay(P, out int overlayCh);
            float rad = 0f; foreach (var me in P.meshes) if (me) rad = Mathf.Max(rad, me.bounds.center.magnitude + me.bounds.extents.magnitude);
            for (int i = 0; i < n; i++)
            {
                var pos = new Vector3(F(), F(), F()); var rot = new Quaternion(F(), F(), F(), F()); var sc = new Vector3(F(), F(), F());
                float tr = F(), tg = F(), tb = F();
                rot.Normalize();   // stored to 4 decimals: back to unit length
                var mtx = Matrix4x4.TRS(pos, rot, sc);
                if (overlay) { overlays.Add((mtx, overlayCh)); Instances++; continue; }
                int tx = Mathf.FloorToInt(pos.x / tile), tz = Mathf.FloorToInt(pos.z / tile);
                float r = rad * Mathf.Max(sc.x, Mathf.Max(sc.y, sc.z));
                for (int s = 0; s < P.meshes.Length; s++)
                {
                    var mesh = P.meshes[s]; if (!mesh || s >= P.materials.Length || !P.materials[s]) continue;
                    var mat = Tint(P.materials[s], tr, tg, tb);
                    var k = (mesh, mat, tx, tz);
                    if (!map.TryGetValue(k, out var bt)) { bt = new Batch { mesh = mesh, mat = mat, bounds = new Bounds(pos, Vector3.one * r * 2f) }; map[k] = bt; batches.Add(bt); }
                    else bt.bounds.Encapsulate(new Bounds(pos, Vector3.one * r * 2f));
                    bt.m.Add(mtx);
                }
                Instances++;
            }
        }
        GroundOverlays = BuildForestMask(overlays);
    }

    /// real plants around one old card: a weighted pick from the set, scattered on the ground with random turn, size
    /// and a slight lean
    void ScatterPlants(DawgsPlantSet set, Vector3 pos, System.Random rng, Dictionary<(Mesh, Material, int, int), Batch> plantMap)
    {
        var t = Terrain.activeTerrain;
        float Ground(Vector3 q) => t ? t.SampleHeight(q) + t.transform.position.y : pos.y;
        float gy = Ground(pos);
        if (t && pos.y < gy - 0.3f) return;          // the web game hid it under the ground
        bool onTerrain = !t || pos.y < gy + 0.5f;     // otherwise it stands on something else: keep its height
        float total = 0f; foreach (var pl in set.plants) if (pl.meshes != null && pl.meshes.Length > 0 && pl.material) total += pl.weight;
        if (total <= 0f) return;
        float pick = (float)rng.NextDouble() * total;
        DawgsPlantSet.Plant P = null;
        foreach (var pl in set.plants)
        {
            if (pl.meshes == null || pl.meshes.Length == 0 || !pl.material) continue;
            P = pl; pick -= pl.weight; if (pick <= 0f) break;
        }
        if (P == null) return;
        for (int k = 0; k < P.per; k++)
        {
            float a = (float)rng.NextDouble() * Mathf.PI * 2f, d = Mathf.Sqrt((float)rng.NextDouble()) * P.spread;
            var q = pos + new Vector3(Mathf.Cos(a) * d, 0f, Mathf.Sin(a) * d);
            q.y = onTerrain ? Ground(q) - 0.02f : pos.y;
            int vi = rng.Next(P.meshes.Length); var mesh = P.meshes[vi]; if (!mesh) continue;
            var far = P.far != null && vi < P.far.Length && P.far[vi] ? P.far[vi] : mesh;
            var rot = Quaternion.Euler((float)(rng.NextDouble() - 0.5) * 10f, (float)rng.NextDouble() * 360f, (float)(rng.NextDouble() - 0.5) * 10f);
            float s = P.scale * (0.75f + 0.5f * (float)rng.NextDouble());
            int tx = Mathf.FloorToInt(q.x / plantTile), tz = Mathf.FloorToInt(q.z / plantTile);
            var key = (mesh, P.material, tx, tz);
            var mb = mesh.bounds; float r = (mb.center.magnitude + mb.extents.magnitude) * s;
            if (!plantMap.TryGetValue(key, out var bt))
            {
                bt = new Batch { mesh = mesh, far = far, mat = P.material, plant = true, maxD = P.maxDistance > 0f ? Mathf.Min(P.maxDistance, set.drawDistance) : set.drawDistance, thin = (vi & 1) == 1, bounds = new Bounds(q, Vector3.one * r * 2f) };
                plantMap[key] = bt; batches.Add(bt);
            }
            else bt.bounds.Encapsulate(new Bounds(q, Vector3.one * r * 2f));
            bt.m.Add(Matrix4x4.TRS(q, rot, Vector3.one * s));
            Plants++;
        }
    }

    /// rasterise the ground overlays into a mask over the terrain (about 2 m a texel), blur it, and hand it to the
    /// terrain shader as globals
    int BuildForestMask(List<(Matrix4x4 m, int ch)> overlays)
    {
        if (forestMask) { if (Application.isPlaying) Destroy(forestMask); else DestroyImmediate(forestMask); forestMask = null; }
        Shader.SetGlobalFloat(ForestOnId, 0f);
        if (overlays.Count == 0) return 0;
        Vector2 min, size;
        var t = Terrain.activeTerrain;
        if (t) { min = new Vector2(t.transform.position.x, t.transform.position.z); size = new Vector2(t.terrainData.size.x, t.terrainData.size.z); }
        else
        {
            var bb = new Bounds(overlays[0].m.GetColumn(3), Vector3.zero);
            foreach (var ov in overlays) bb.Encapsulate((Vector3)ov.m.GetColumn(3));
            bb.Expand(40f); min = new Vector2(bb.min.x, bb.min.z); size = new Vector2(bb.size.x, bb.size.z);
        }
        int W = Mathf.Clamp(Mathf.CeilToInt(size.x / 2f), 64, 2048), H = Mathf.Clamp(Mathf.CeilToInt(size.y / 2f), 64, 2048);
        int kept = 0;
        float px = size.x / W, pz = size.y / H;
        var r = new float[W * H]; var g = new float[W * H];
        foreach (var ov in overlays)
        {
            // the square's own axes on the ground (its height scale is often zero, so no matrix inverse)
            var buf = ov.ch == 0 ? r : g;
            Vector3 org = ov.m.GetColumn(3), ax = ov.m.GetColumn(0), az = ov.m.GetColumn(2);
            // many were laid under the ground (the web game's terrain hid them): only those that showed count
            if (t && org.y < t.SampleHeight(org) + t.transform.position.y - 0.12f) continue;
            kept++;
            float ax2 = Mathf.Max(ax.x * ax.x + ax.z * ax.z, 1e-6f), az2 = Mathf.Max(az.x * az.x + az.z * az.z, 1e-6f);
            Vector3 c0 = ov.m.MultiplyPoint3x4(new Vector3(-0.5f, 0, -0.5f)), c1 = ov.m.MultiplyPoint3x4(new Vector3(0.5f, 0, -0.5f)),
                    c2 = ov.m.MultiplyPoint3x4(new Vector3(0.5f, 0, 0.5f)), c3 = ov.m.MultiplyPoint3x4(new Vector3(-0.5f, 0, 0.5f));
            float x0 = Mathf.Min(Mathf.Min(c0.x, c1.x), Mathf.Min(c2.x, c3.x)), x1 = Mathf.Max(Mathf.Max(c0.x, c1.x), Mathf.Max(c2.x, c3.x));
            float z0 = Mathf.Min(Mathf.Min(c0.z, c1.z), Mathf.Min(c2.z, c3.z)), z1 = Mathf.Max(Mathf.Max(c0.z, c1.z), Mathf.Max(c2.z, c3.z));
            int ix0 = Mathf.Max(0, Mathf.FloorToInt((x0 - min.x) / px)), ix1 = Mathf.Min(W - 1, Mathf.CeilToInt((x1 - min.x) / px));
            int iz0 = Mathf.Max(0, Mathf.FloorToInt((z0 - min.y) / pz)), iz1 = Mathf.Min(H - 1, Mathf.CeilToInt((z1 - min.y) / pz));
            for (int iz = iz0; iz <= iz1; iz++)
                for (int ix = ix0; ix <= ix1; ix++)
                {
                    float dx = min.x + (ix + 0.5f) * px - org.x, dz = min.y + (iz + 0.5f) * pz - org.z;
                    float lx = (dx * ax.x + dz * ax.z) / ax2, lz = (dx * az.x + dz * az.z) / az2;
                    if (Mathf.Abs(lx) <= 0.5f && Mathf.Abs(lz) <= 0.5f) buf[iz * W + ix] = 1f;
                }
        }
        // two box passes of ~3 texels each way: soft, roughly gaussian edges about 10 m wide
        Blur(r, W, H, 3); Blur(r, W, H, 3); Blur(g, W, H, 3); Blur(g, W, H, 3);
        var px32 = new Color32[W * H];
        for (int i = 0; i < px32.Length; i++) px32[i] = new Color32((byte)(Mathf.Clamp01(r[i]) * 255f), (byte)(Mathf.Clamp01(g[i]) * 255f), 0, 255);
        forestMask = new Texture2D(W, H, TextureFormat.RGBA32, false, true) { name = "DawgsForestMask", wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear, hideFlags = HideFlags.DontSave };
        forestMask.SetPixels32(px32); forestMask.Apply(false, false);
        Shader.SetGlobalTexture(ForestMaskId, forestMask);
        Shader.SetGlobalVector(ForestRectId, new Vector4(min.x, min.y, 1f / size.x, 1f / size.y));
        Shader.SetGlobalFloat(ForestOnId, 1f);
        return kept;
    }

    static void Blur(float[] a, int W, int H, int rad)
    {
        var t = new float[a.Length]; float k = 1f / (2 * rad + 1);
        for (int z = 0; z < H; z++)
        {
            float s = 0; int row = z * W;
            for (int x = -rad; x <= rad; x++) s += a[row + Mathf.Clamp(x, 0, W - 1)];
            for (int x = 0; x < W; x++) { t[row + x] = s * k; s += a[row + Mathf.Min(x + rad + 1, W - 1)] - a[row + Mathf.Max(x - rad, 0)]; }
        }
        for (int x = 0; x < W; x++)
        {
            float s = 0;
            for (int z = -rad; z <= rad; z++) s += t[Mathf.Clamp(z, 0, H - 1) * W + x];
            for (int z = 0; z < H; z++) { a[z * W + x] = s * k; s += t[Mathf.Min(z + rad + 1, H - 1) * W + x] - t[Mathf.Max(z - rad, 0) * W + x]; }
        }
    }

    Material Tint(Material m, float r, float g, float b)
    {
        if (Mathf.Abs(r - 1f) + Mathf.Abs(g - 1f) + Mathf.Abs(b - 1f) <= 0.03f) return m;
        r = Mathf.Round(r * 20f) / 20f; g = Mathf.Round(g * 20f) / 20f; b = Mathf.Round(b * 20f) / 20f;
        string k = $"{m.GetInstanceID()}_{r:0.00}_{g:0.00}_{b:0.00}";
        if (tinted.TryGetValue(k, out var t)) return t;
        t = new Material(m) { name = m.name + " tint", hideFlags = HideFlags.DontSave, enableInstancing = true };
        if (m.HasProperty(BaseColor)) { var c = m.GetColor(BaseColor); t.SetColor(BaseColor, new Color(c.r * r, c.g * g, c.b * b, c.a)); }
        tinted[k] = t; return t;
    }

    void LateUpdate() { Submit(Application.isPlaying ? Camera.main : null); }

    /// queue this frame's draws, culled and LOD'd for cam (null: everything, full detail); with only set they render
    /// into that camera alone (a capture made outside the player loop calls this right before Camera.Render)
    public void Submit(Camera cam, Camera only = null)
    {
        if (batches == null) return;
        if (cam) GeometryUtility.CalculateFrustumPlanes(cam, planes);
        var sh = shadows ? ShadowCastingMode.On : ShadowCastingMode.Off;
        var cp = cam ? cam.transform.position : Vector3.zero;
        foreach (var bt in batches)
        {
            var cs = sh; var mesh = bt.mesh;
            if (cam)
            {   // a little slack so shadows cast from just off screen don't pop
                var bb = bt.bounds; bb.Expand(bt.plant ? 8f : 40f);
                if (!GeometryUtility.TestPlanesAABB(planes, bb)) continue;
                if (bt.plant)
                {
                    float d2 = bt.bounds.SqrDistance(cp);
                    if (d2 > bt.maxD * bt.maxD || (bt.thin && d2 > plantThin * plantThin)) continue;
                    if (d2 > plantShadow * plantShadow) cs = ShadowCastingMode.Off;
                    if (d2 > plantLod * plantLod && bt.far) mesh = bt.far;
                }
            }
            var rp = new RenderParams(bt.mat) { shadowCastingMode = cs, receiveShadows = true, worldBounds = bt.bounds, layer = gameObject.layer, camera = only };
            for (int i = 0; i < bt.m.Count; i += 1023)
                Graphics.RenderMeshInstanced(rp, mesh, 0, bt.m, Mathf.Min(1023, bt.m.Count - i), i);
        }
    }
}

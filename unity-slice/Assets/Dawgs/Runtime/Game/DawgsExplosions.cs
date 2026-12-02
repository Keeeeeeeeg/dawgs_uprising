// Dawgs Uprising -> Unity: the browser's explosion sheets (fx-sheets.js XFXLIB). Small, medium and large Blender-rendered
// fire-and-smoke flipbooks (fx/x<k>_c / _e / _f) on camera-facing quads that drift downwind, rise, swell and thin out, at
// most 48 at once. DawgsFx.Blast hands its blasts here; with no sheets assigned it falls back to its old glow spheres.
using System;
using System.Collections.Generic;
using UnityEngine;

public class DawgsExplosions : MonoBehaviour
{
    [Serializable] public class Kind
    {
        public string key; public Texture2D colour, glow, flow;
        public int cols = 8, frames = 64; public float life = 1.6f, hold, fade = 0.45f, size = 7f, v0 = 0.274f, flowRange = 0.008f, lift = 1f; public bool noRot;
    }
    public Shader shader;
    public List<Kind> kinds = new List<Kind>();
    public int max = 48;
    public Vector2 wind = new Vector2(1.1f, 0.35f);      // m/s the clouds drift (the browser takes the map's wind)
    public static DawgsExplosions Instance;

    class Live { public Kind K; public Transform tr; public MeshRenderer mr; public float t, A, T, S, g, sg, rot, flip, glow; public Vector3 at, off; }
    readonly Dictionary<string, Kind> kindOf = new Dictionary<string, Kind>();
    readonly Dictionary<string, Material> mat = new Dictionary<string, Material>();
    readonly Dictionary<string, Stack<Live>> free = new Dictionary<string, Stack<Live>>();
    readonly List<Live> live = new List<Live>();
    MaterialPropertyBlock mpb; Mesh quad; Transform root;
    static readonly int idF = Shader.PropertyToID("_F"), idOp = Shader.PropertyToID("_Op"), idRot = Shader.PropertyToID("_Rot"), idFlip = Shader.PropertyToID("_Flip"),
        idGlow = Shader.PropertyToID("_Glow"), idPush = Shader.PropertyToID("_Push"), idLight = Shader.PropertyToID("_XLight"),
        idFogC = Shader.PropertyToID("_XFogC"), idFogN = Shader.PropertyToID("_XFogN"), idFogF = Shader.PropertyToID("_XFogF");

    void Awake()
    {
        Instance = this; mpb = new MaterialPropertyBlock();
        root = new GameObject("Explosions").transform; root.SetParent(transform, false);
        quad = new Mesh { name = "XfxQuad" };
        quad.vertices = new[] { new Vector3(-.5f, -.5f), new Vector3(.5f, -.5f), new Vector3(.5f, .5f), new Vector3(-.5f, .5f) };
        quad.uv = new[] { new Vector2(0, 0), new Vector2(1, 0), new Vector2(1, 1), new Vector2(0, 1) };
        quad.triangles = new[] { 0, 2, 1, 0, 3, 2 }; quad.bounds = new Bounds(Vector3.zero, Vector3.one * 4f);
        if (!shader) return;
        foreach (var K in kinds)
        {
            if (K == null || !K.colour) continue;
            var m = new Material(shader) { name = "Xfx_" + K.key };
            m.SetTexture("_MainTex", K.colour); m.SetTexture("_EmitTex", K.glow ? K.glow : Texture2D.blackTexture); m.SetTexture("_FlowTex", K.flow ? K.flow : Texture2D.grayTexture);
            m.SetVector("_Grid", new Vector4(K.cols, Mathf.Ceil(K.frames / (float)K.cols), K.frames, 0)); m.SetFloat("_FR", K.flow ? K.flowRange : 0f); m.SetFloat("_Lift", K.lift);
            mat[K.key] = m; kindOf[K.key] = K;
        }
    }
    void OnDestroy() { if (Instance == this) Instance = null; foreach (var m in mat.Values) Destroy(m); }

    public bool Ready => mat.Count > 0;

    /// a blast of the given size (DawgsFx's sizes): small pops, shell and splash bursts, wrecks
    public bool Blast(Vector3 at, float size, bool big)
    {
        string k = big ? (size >= 7f ? "l" : "m") : size < 1.5f ? "s" : size < 3.5f ? "s" : size < 6f ? "m" : "l";
        float S = !big && size < 1.5f ? 4.5f : 0f;
        return Spawn(k, at, S, 1f);
    }

    public bool Spawn(string k, Vector3 at, float S = 0f, float glow = 1f, float slow = 1f, float drift = 1f)
    {
        if (!mat.TryGetValue(k, out var m) || live.Count >= max) return false;
        var K = kindOf[k];
        if (!free.TryGetValue(k, out var st)) free[k] = st = new Stack<Live>();
        Live e = st.Count > 0 ? st.Pop() : null;
        if (e == null)
        {
            var go = new GameObject("xfx_" + k); go.transform.SetParent(root, false);
            go.AddComponent<MeshFilter>().sharedMesh = quad;
            var mr = go.AddComponent<MeshRenderer>(); mr.sharedMaterial = m; mr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; mr.receiveShadows = false;
            e = new Live { K = K, tr = go.transform, mr = mr };
        }
        e.t = 0f; e.A = K.life * slow * UnityEngine.Random.Range(0.9f, 1.1f); e.T = e.A + K.hold; e.S = S > 0f ? S : K.size;
        e.at = at; e.off = Vector3.zero; e.sg = 1f; e.g = drift;
        e.rot = K.noRot ? 0f : (UnityEngine.Random.value - 0.5f) * 0.2f; e.flip = UnityEngine.Random.value < 0.5f ? 1f : 0f; e.glow = glow;
        e.tr.gameObject.SetActive(true); live.Add(e);
        return true;
    }

    void LateUpdate()
    {
        if (live.Count == 0) return;
        var cam = Camera.main; if (!cam) return;
        float dt = Time.deltaTime;
        var sun = RenderSettings.sun; Color light = sun ? sun.color * Mathf.Clamp(sun.intensity, 0.2f, 1.4f) : Color.white;
        light = Color.Lerp(light, RenderSettings.ambientSkyColor, 0.25f);
        bool fogOn = RenderSettings.fog; Color fogC = RenderSettings.fogColor;
        float fogN = fogOn ? RenderSettings.fogStartDistance : 1e5f, fogF = fogOn ? RenderSettings.fogEndDistance : 2e5f;
        Vector3 up = cam.transform.up, fw = cam.transform.forward;
        float el = Mathf.Max(0.35f, Mathf.Asin(Mathf.Clamp(-fw.y, -1f, 1f)));
        for (int i = live.Count - 1; i >= 0; i--)
        {
            var e = live[i]; var K = e.K; e.t += dt;
            if (e.t >= e.T) { e.tr.gameObject.SetActive(false); live.RemoveAt(i); free[K.key].Push(e); continue; }
            float kk = e.t / e.T, f0 = K.fade, f = Mathf.Max(0f, (kk - f0) / (1f - f0));
            float frame = Mathf.Min(K.frames - 1, e.t / (e.A > 0f ? e.A : e.T) * (K.frames - 1));
            e.off += new Vector3(wind.x, 0f, wind.y) * dt * e.g * (0.4f + kk * 1.6f);
            e.off.y += dt * e.S * 0.05f * kk * e.g; e.sg = 1f + 0.28f * kk * kk * e.g;
            float op = (1f - f * f * (3f - 2f * f)) * Mathf.Min(1f, (e.T - e.t) / (e.T * 0.08f));
            float S = e.S * e.sg, d = S * (0.5f - K.v0);
            e.tr.position = e.at + e.off + up * d; e.tr.rotation = cam.transform.rotation; e.tr.localScale = new Vector3(S, S, 1f);
            float push = Mathf.Min(e.S * (K.v0 * Mathf.Cos(el) / Mathf.Sin(el) + 0.06f), Vector3.Distance(cam.transform.position, e.tr.position) * 0.5f);
            mpb.Clear();
            mpb.SetFloat(idF, frame); mpb.SetFloat(idOp, op); mpb.SetFloat(idRot, e.rot); mpb.SetFloat(idFlip, e.flip); mpb.SetFloat(idGlow, e.glow); mpb.SetFloat(idPush, push);
            mpb.SetVector(idLight, (Vector4)light); mpb.SetVector(idFogC, (Vector4)fogC); mpb.SetFloat(idFogN, fogN); mpb.SetFloat(idFogF, fogF);
            e.mr.SetPropertyBlock(mpb);
        }
    }
}

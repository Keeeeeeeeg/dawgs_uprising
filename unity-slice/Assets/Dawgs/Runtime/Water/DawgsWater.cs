// Dawgs Uprising -> Unity: the sea, rivers and lakes of a battle map (Dawgs/Water does the look).
//   On start it reads the terrain: how deep the water is everywhere, how far each point is from the shoreline and where
//   the shore is a cliff (a float texture the shader reads, plus the CPU copy for gameplay queries: DepthAt / IsWater).
//   Every frame it centres a wave mesh on what the camera looks at (fine cells near the middle, growing outward to the
//   horizon), renders the planar reflection, and paints wakes and splash rings into a top-down effects texture.
//   Wakes: anything moving through water (boats, and vehicles or soldiers fording) leaves expanding wave fronts, which
//   add up into a V behind it, and a churned foam trail; a bow wave at its front.
//   Splash(at, size): a shell or rocket landing in water throws up a column of spray and droplets and sends out rings.
//   Spray bursts against sea cliffs and over the breakers near the camera, as in the web game.
//   (27.28) Harbours: the water inside a walled port's sea gate (DawgsGame.HarbourCells) is calm: the data texture's alpha
//   marks it, the shader all but stills the swell, chop and surf there, and no spray is thrown up inside.
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

[DefaultExecutionOrder(200)]
public class DawgsWater : MonoBehaviour
{
    public static DawgsWater Instance { get; private set; }

    [Header("Look")]
    public Material waterMaterial;
    public Texture2D normalSwell, normalChop, normalRipple, foamTex, dropTex, sprayTex;
    [Header("Quality")]
    public bool planarReflections = true;
    [Range(0.25f, 1f)] public float reflectionScale = 0.5f;
    public int gridResolution = 200;
    public float gridRadius = 7000f;
    public float effectsArea = 384f;
    public int effectsResolution = 1024;
    [Header("Effects")]
    public bool wakes = true, cliffSpray = true;

    public float WaterY { get; private set; }

    // ---- shore data
    float[] depthA, shoreA, cliffA; int nx, nz; float x0, z0, cell;
    Texture2D dataTex;
    Terrain terrain;

    // ---- surface
    Transform surface; Mesh grid; float spacing0;
    Camera cam;

    // ---- reflection
    Camera reflCam; RenderTexture reflRT;

    // ---- effects
    RenderTexture fxRT; Material stampMat; CommandBuffer cb; Mesh quad; MaterialPropertyBlock stampMpb;
    readonly Vector4[] st1 = new Vector4[512], st2 = new Vector4[512];
    Vector2 fxOrigin;
    struct Wake { public Vector2 p; public float t0, speed, size; }
    struct Splash { public Vector2 p; public float t0, size; }
    readonly List<Wake> wakeList = new List<Wake>();
    readonly List<Splash> splashList = new List<Splash>();
    readonly Dictionary<int, float> lastWake = new Dictionary<int, float>();
    DawgsGame game;

    // ---- particles
    ParticleSystem sprayPS, dropPS, mistPS;
    readonly List<Vector3> cliffPts = new List<Vector3>();
    readonly List<Vector3> surfPts = new List<Vector3>();
    float sprayT; bool calmDone;

    static readonly int WaveAId = Shader.PropertyToID("_WaveA"), WaveBId = Shader.PropertyToID("_WaveB"), DataRectId = Shader.PropertyToID("_DataRect"),
        FxRectId = Shader.PropertyToID("_EffectsRect"), WaterYId = Shader.PropertyToID("_WaterY"), TimeId = Shader.PropertyToID("_WaterTime"),
        ReflId = Shader.PropertyToID("_ReflectionTex"), ReflOnId = Shader.PropertyToID("_ReflOn"), FxTexId = Shader.PropertyToID("_EffectsTex"),
        DataTexId = Shader.PropertyToID("_DataTex"), StampId = Shader.PropertyToID("_Stamp"), Stamp2Id = Shader.PropertyToID("_Stamp2"), FxRect2Id = Shader.PropertyToID("_FxRect");

    void Awake()
    {
        Instance = this;
        WaterY = transform.position.y;
        terrain = Terrain.activeTerrain;
        var mr = GetComponent<MeshRenderer>(); if (mr) mr.enabled = false;   // the old flat plane
        HideBakedSea(WaterY);
        waterMaterial = waterMaterial ? new Material(waterMaterial) : new Material(Shader.Find("Dawgs/Water"));
        if (normalSwell) waterMaterial.SetTexture("_NormalA", normalSwell);
        if (normalChop) waterMaterial.SetTexture("_NormalB", normalChop);
        if (normalRipple) waterMaterial.SetTexture("_NormalC", normalRipple);
        if (foamTex) waterMaterial.SetTexture("_FoamTex", foamTex);
        Bake();
        BuildGrid();
        SetupWaves();
        SetupEffects();
        SetupParticles();
    }

    void OnDestroy()
    {
        if (Instance == this) Instance = null;
        if (reflRT) reflRT.Release();
        if (fxRT) fxRT.Release();
        if (cb != null) cb.Release();
    }

    /// the web game's own sea surface came over with the map geometry (flat tiles at sea level in a white, see-through
    /// material its custom shader painted): hide them, this water replaces them. Returns how many were hidden.
    public static int HideBakedSea(float waterY)
    {
        var world = GameObject.Find("World"); if (!world) return 0;
        int n = 0;
        foreach (var r in world.GetComponentsInChildren<Renderer>(true))
        {
            var b = r.bounds; var m = r.sharedMaterial;
            if (b.size.y > 0.05f || Mathf.Abs(b.center.y - waterY) > 0.3f || !m || !m.HasProperty("_BaseColor")) continue;
            var c = m.GetColor("_BaseColor");
            if (c.a < 0.8f || c.a > 0.9f || c.r < 0.95f || c.g < 0.95f || c.b < 0.95f) continue;
            if (b.size.x < 40f && b.size.z < 40f) continue;
            r.enabled = false; n++;
        }
        return n;
    }

    // ================================================================ queries
    /// how deep the water is here (m; negative on land)
    public float DepthAt(Vector3 p)
    {
        if (depthA == null) return -1f;
        float fx = (p.x - x0) / cell, fz = (p.z - z0) / cell;
        if (fx < 0 || fz < 0 || fx > nx - 1 || fz > nz - 1) return 40f;
        int i = Mathf.Min(nx - 2, (int)fx), j = Mathf.Min(nz - 2, (int)fz); float u = fx - i, v = fz - j;
        float a = depthA[j * nx + i], b = depthA[j * nx + i + 1], c = depthA[(j + 1) * nx + i], d = depthA[(j + 1) * nx + i + 1];
        return Mathf.Lerp(Mathf.Lerp(a, b, u), Mathf.Lerp(c, d, u), v);
    }
    public bool IsWater(Vector3 p, float minDepth = 0.15f) => DepthAt(p) > minDepth;
    /// how calm the water is here (1: a harbour basin)
    public float CalmAt(Vector3 p)
    {
        if (calmA == null) return 0f;
        int i = Mathf.Clamp(Mathf.RoundToInt((p.x - x0) / cell), 0, nx - 1), j = Mathf.Clamp(Mathf.RoundToInt((p.z - z0) / cell), 0, nz - 1);
        return calmA[j * nx + i];
    }

    // ================================================================ shore data from the terrain
    void Bake()
    {
        if (!terrain) { nx = nz = 2; x0 = -1e5f; z0 = -1e5f; cell = 1e5f; depthA = new float[4]; shoreA = new float[4]; cliffA = new float[4]; for (int k = 0; k < 4; k++) { depthA[k] = 40f; shoreA[k] = 400f; } MakeDataTex(); return; }
        var td = terrain.terrainData; var tp = terrain.transform.position; var size = td.size;
        int hr = td.heightmapResolution; var H = td.GetHeights(0, 0, hr, hr);
        cell = Mathf.Max(1.25f, Mathf.Max(size.x, size.z) / 1500f);
        nx = Mathf.CeilToInt(size.x / cell) + 1; nz = Mathf.CeilToInt(size.z / cell) + 1;
        x0 = tp.x; z0 = tp.z;
        int n = nx * nz; depthA = new float[n]; shoreA = new float[n]; cliffA = new float[n];
        var hgt = new float[n];
        for (int j = 0; j < nz; j++)
            for (int i = 0; i < nx; i++)
            {
                float u = Mathf.Clamp01(i * cell / size.x) * (hr - 1), v = Mathf.Clamp01(j * cell / size.z) * (hr - 1);
                int a = Mathf.Min(hr - 2, (int)u), b = Mathf.Min(hr - 2, (int)v); float fu = u - a, fv = v - b;
                float h = Mathf.Lerp(Mathf.Lerp(H[b, a], H[b, a + 1], fu), Mathf.Lerp(H[b + 1, a], H[b + 1, a + 1], fu), fv) * size.y + tp.y;
                hgt[j * nx + i] = h; depthA[j * nx + i] = WaterY - h;
            }
        // distance to the shoreline: chamfer passes over the water and the land (m; + at sea)
        var dw = Chamfer(k => depthA[k] > 0f); var dl = Chamfer(k => depthA[k] <= 0f);
        for (int k = 0; k < n; k++) shoreA[k] = depthA[k] > 0f ? dw[k] : -dl[k];
        // cliffs: steep ground right at the water's edge, spread a little
        var c0 = new float[n];
        for (int j = 1; j < nz - 1; j++)
            for (int i = 1; i < nx - 1; i++)
            {
                int k = j * nx + i; if (Mathf.Abs(shoreA[k]) > 10f) continue;
                float gx = (hgt[k + 1] - hgt[k - 1]) / (2f * cell), gz = (hgt[k + nx] - hgt[k - nx]) / (2f * cell);
                c0[k] = Mathf.SmoothStep(0f, 1f, Mathf.InverseLerp(0.55f, 1.4f, Mathf.Sqrt(gx * gx + gz * gz)));
            }
        for (int pass = 0; pass < 3; pass++)
        {
            var c1 = new float[n];
            for (int j = 1; j < nz - 1; j++)
                for (int i = 1; i < nx - 1; i++)
                {
                    int k = j * nx + i; float m = c0[k];
                    m = Mathf.Max(m, 0.85f * Mathf.Max(Mathf.Max(c0[k - 1], c0[k + 1]), Mathf.Max(c0[k - nx], c0[k + nx])));
                    c1[k] = m;
                }
            c0 = c1;
        }
        cliffA = c0;
        MakeDataTex();
        // spray spots: the foot of cliffs, and the breaker line on beaches (every ~10 m)
        var seen = new HashSet<long>();
        for (int j = 2; j < nz - 2; j++)
            for (int i = 2; i < nx - 2; i++)
            {
                int k = j * nx + i; float sd = shoreA[k];
                bool isCliff = cliffA[k] > 0.4f && sd > 0.5f && sd < 3f, isSurf = cliffA[k] < 0.2f && sd > 6f && sd < 9f && depthA[k] < 2.5f;
                if (!isCliff && !isSurf) continue;
                long key = (long)Mathf.Floor(i * cell / 10f) * 100003L + (long)Mathf.Floor(j * cell / 10f) + (isCliff ? 0 : 7_000_000_000L);
                if (!seen.Add(key)) continue;
                var p = new Vector3(x0 + i * cell, WaterY, z0 + j * cell);
                if (isCliff) cliffPts.Add(p); else surfPts.Add(p);
            }
    }

    float[] Chamfer(System.Func<int, bool> inside)
    {
        int n = nx * nz; var d = new float[n]; const float BIG = 1e6f; float a = cell, b = cell * 1.41421f;
        for (int k = 0; k < n; k++) d[k] = inside(k) ? BIG : 0f;
        for (int j = 0; j < nz; j++)
            for (int i = 0; i < nx; i++)
            {
                int k = j * nx + i; if (d[k] == 0f) continue; float m = d[k];
                if (i > 0) m = Mathf.Min(m, d[k - 1] + a);
                if (j > 0) { m = Mathf.Min(m, d[k - nx] + a); if (i > 0) m = Mathf.Min(m, d[k - nx - 1] + b); if (i < nx - 1) m = Mathf.Min(m, d[k - nx + 1] + b); }
                d[k] = m;
            }
        for (int j = nz - 1; j >= 0; j--)
            for (int i = nx - 1; i >= 0; i--)
            {
                int k = j * nx + i; if (d[k] == 0f) continue; float m = d[k];
                if (i < nx - 1) m = Mathf.Min(m, d[k + 1] + a);
                if (j < nz - 1) { m = Mathf.Min(m, d[k + nx] + a); if (i < nx - 1) m = Mathf.Min(m, d[k + nx + 1] + b); if (i > 0) m = Mathf.Min(m, d[k + nx - 1] + b); }
                d[k] = m;
            }
        for (int k = 0; k < n; k++) d[k] = Mathf.Min(d[k], 400f);
        return d;
    }

    void MakeDataTex()
    {
        dataTex = new Texture2D(nx, nz, TextureFormat.RGBAFloat, false, true) { wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear, name = "WaterShoreData" };
        var px = new Color[nx * nz];
        for (int k = 0; k < px.Length; k++) px[k] = new Color(depthA[k], shoreA[k], cliffA[k], calmA != null ? calmA[k] : 0f);
        dataTex.SetPixels(px); dataTex.Apply(false, true);
        waterMaterial.SetTexture(DataTexId, dataTex);
        float w = (nx - 1) * cell, h = (nz - 1) * cell;
        // texel centres sit on the samples
        waterMaterial.SetVector(DataRectId, new Vector4(x0 - cell * 0.5f, z0 - cell * 0.5f, 1f / (w + cell), 1f / (h + cell)));
    }

    float[] calmA;
    /// still the water over these walk-grid cells (a harbour basin), feathered over a few metres; no spray there either
    public void ApplyCalm(DawgsGrid g, HashSet<int> cells)
    {
        if (depthA == null || cells == null || cells.Count == 0) return;
        int n = nx * nz; var c0 = new float[n];
        for (int j = 0; j < nz; j++)
            for (int i = 0; i < nx; i++)
            {
                int gc = g.CellOf(new Vector3(x0 + i * cell, 0f, z0 + j * cell));
                if (gc >= 0 && cells.Contains(gc)) c0[j * nx + i] = 1f;
            }
        int rad = Mathf.Max(1, Mathf.RoundToInt(2.5f / cell));   // feather: a box blur, twice
        for (int pass = 0; pass < 2; pass++)
        {
            var c1 = new float[n];
            for (int j = 0; j < nz; j++)
                for (int i = 0; i < nx; i++)
                {
                    float sum = 0; int cnt = 0;
                    for (int dj = -rad; dj <= rad; dj++) { int jj = j + dj; if (jj < 0 || jj >= nz) continue; for (int di = -rad; di <= rad; di++) { int ii = i + di; if (ii < 0 || ii >= nx) continue; sum += c0[jj * nx + ii]; cnt++; } }
                    c1[j * nx + i] = sum / Mathf.Max(1, cnt);
                }
            c0 = c1;
        }
        calmA = c0;
        bool Calm(Vector3 p) { int i = Mathf.Clamp(Mathf.RoundToInt((p.x - x0) / cell), 0, nx - 1), j = Mathf.Clamp(Mathf.RoundToInt((p.z - z0) / cell), 0, nz - 1); return calmA[j * nx + i] > 0.05f; }
        int before = cliffPts.Count + surfPts.Count;
        cliffPts.RemoveAll(Calm); surfPts.RemoveAll(Calm);
        MakeDataTex();
        Debug.Log($"[Dawgs] water: {cells.Count} harbour cells calmed, {before - cliffPts.Count - surfPts.Count} spray spots inside them dropped");
    }

    // ================================================================ the wave mesh around the camera's view
    float F(float s, float a) => Mathf.Sign(s) * gridRadius * (Mathf.Exp(a * Mathf.Abs(s)) - 1f) / (Mathf.Exp(a) - 1f);

    void BuildGrid()
    {
        int N = Mathf.Clamp(gridResolution, 32, 254); const float A = 6.5f;
        var v = new Vector3[(N + 1) * (N + 1)]; var uv = new Vector2[v.Length]; var tri = new int[N * N * 6];
        for (int j = 0; j <= N; j++)
            for (int i = 0; i <= N; i++)
            {
                float su = i * 2f / N - 1f, sv = j * 2f / N - 1f;
                float x = F(su, A), z = F(sv, A);
                float dx = Mathf.Abs(F(su + 1f / N, A) - F(su - 1f / N, A)) * 0.5f, dz = Mathf.Abs(F(sv + 1f / N, A) - F(sv - 1f / N, A)) * 0.5f;
                v[j * (N + 1) + i] = new Vector3(x, 0f, z); uv[j * (N + 1) + i] = new Vector2(Mathf.Max(dx, dz), 0f);
            }
        int t = 0;
        for (int j = 0; j < N; j++)
            for (int i = 0; i < N; i++)
            {
                int a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
                tri[t++] = a; tri[t++] = c; tri[t++] = b; tri[t++] = b; tri[t++] = c; tri[t++] = d;
            }
        grid = new Mesh { name = "WaterGrid", indexFormat = IndexFormat.UInt32 };
        grid.vertices = v; grid.uv = uv; grid.triangles = tri;
        grid.bounds = new Bounds(Vector3.zero, new Vector3(gridRadius * 2f, 40f, gridRadius * 2f));
        spacing0 = Mathf.Abs(F(1f / N, A));
        var go = new GameObject("WaterSurface"); go.layer = 4;   // "Water": the reflection camera leaves it out
        go.transform.SetParent(transform, false);
        go.AddComponent<MeshFilter>().sharedMesh = grid;
        var r = go.AddComponent<MeshRenderer>(); r.sharedMaterial = waterMaterial;
        r.shadowCastingMode = ShadowCastingMode.Off; r.receiveShadows = true;
        surface = go.transform;
    }

    void SetupWaves()
    {
        // the web game's swell set: 8 trains from one wind, longest first, steepness shared so crests stay sharp
        var rnd = new System.Random(7717 + Mathf.RoundToInt(nx * cell * 3f + nz * cell * 7f));
        float R() => (float)rnd.NextDouble();
        float th = R() * 6.2832f; float[] LS = { 54, 38, 27, 19.5f, 14, 10, 7.2f, 5.1f };
        var a = new Vector4[8]; var b = new Vector4[8];
        for (int i = 0; i < 8; i++)
        {
            float an = th + (R() - 0.5f) * (1f + i * 0.3f), L = LS[i], A = 0.3f * Mathf.Pow(L / 54f, 0.8f) * (0.7f + R() * 0.6f), k = 6.2832f / L, Q = 0.5f + R() * 0.25f;
            a[i] = new Vector4(Mathf.Cos(an), -Mathf.Sin(an), k, A);
            b[i] = new Vector4(Mathf.Sqrt(9.8f / k) * 0.62f, Mathf.Min(1.1f, Q / (k * A * 8f * 0.55f)), i % 2, 0f);
        }
        waterMaterial.SetVectorArray(WaveAId, a); waterMaterial.SetVectorArray(WaveBId, b);
    }

    // ================================================================ frame
    void LateUpdate()
    {
        cam = Camera.main; if (!cam) return;
        if (!calmDone) { if (!game) game = FindFirstObjectByType<DawgsGame>(); if (game && game.WGrid != null && game.zones.Count > 0) { ApplyCalm(game.WGrid, game.HarbourCells()); calmDone = true; } }
        float t = Time.time;
        waterMaterial.SetFloat(WaterYId, WaterY);
        waterMaterial.SetFloat(TimeId, t);
        // centre the mesh where the camera looks, on its finest grid step (so it doesn't swim)
        Vector3 c = cam.transform.position, f = cam.transform.forward;
        if (f.y < -0.05f) { float k = (WaterY - c.y) / f.y; if (k > 0f && k < 4000f) c += f * k; }
        float s = spacing0 * 2f;
        surface.position = new Vector3(Mathf.Round(c.x / s) * s, WaterY, Mathf.Round(c.z / s) * s);
        UpdateEffects(c, t);
        UpdateParticles(c, t);
        if (planarReflections) RenderReflection(cam); else waterMaterial.SetFloat(ReflOnId, 0f);
    }

    /// render the reflection now for this camera (when a camera is moved and rendered by hand in the same frame)
    public void RefreshReflection(Camera c) { if (planarReflections && c) RenderReflection(c); }

    // ================================================================ planar reflection
    void RenderReflection(Camera main)
    {
        int w = Mathf.Max(64, (int)(main.pixelWidth * reflectionScale)), h = Mathf.Max(64, (int)(main.pixelHeight * reflectionScale));
        if (!reflRT || reflRT.width != w || reflRT.height != h)
        {
            if (reflRT) reflRT.Release();
            reflRT = new RenderTexture(w, h, 24, RenderTextureFormat.ARGBHalf) { name = "WaterReflection" };
            reflRT.Create();
        }
        if (!reflCam)
        {
            var go = new GameObject("WaterReflectionCamera") { hideFlags = HideFlags.HideAndDontSave };
            reflCam = go.AddComponent<Camera>(); reflCam.enabled = false;
            var ad = reflCam.GetUniversalAdditionalCameraData();
            ad.renderShadows = false; ad.renderPostProcessing = false; ad.requiresColorTexture = false; ad.requiresDepthTexture = false;
            ad.antialiasing = AntialiasingMode.None;
        }
        reflCam.fieldOfView = main.fieldOfView; reflCam.aspect = main.aspect; reflCam.nearClipPlane = main.nearClipPlane; reflCam.farClipPlane = main.farClipPlane;
        reflCam.clearFlags = CameraClearFlags.SolidColor;
        {   // what the water mirrors where nothing stands: the sky a little above the horizon
            Color hz = waterMaterial.GetColor("_SkyHorizon"), ze = waterMaterial.GetColor("_SkyZenith");
            var sky = Color.Lerp(hz, ze, 0.3f); reflCam.backgroundColor = QualitySettings.activeColorSpace == ColorSpace.Linear ? sky.linear : sky;
        }
        reflCam.cullingMask = main.cullingMask & ~(1 << 4) & ~(1 << 5);
        reflCam.targetTexture = reflRT;
        // mirror the main camera in the water plane
        var mp = main.transform.position; var mf = main.transform.forward; var mu = main.transform.up;
        reflCam.transform.SetPositionAndRotation(new Vector3(mp.x, 2f * WaterY - mp.y, mp.z), Quaternion.LookRotation(new Vector3(mf.x, -mf.y, mf.z), new Vector3(mu.x, -mu.y, mu.z)));
        var R = Matrix4x4.identity; R.m11 = -1f; R.m13 = 2f * WaterY;
        reflCam.worldToCameraMatrix = main.worldToCameraMatrix * R;
        // clip everything under the water away (oblique near plane), then flip the image so the mirrored winding is front-facing again
        var wtc = reflCam.worldToCameraMatrix;
        Vector3 cp = wtc.MultiplyPoint(new Vector3(0f, WaterY + 0.05f, 0f)), cn = wtc.MultiplyVector(Vector3.up).normalized;
        var plane = new Vector4(cn.x, cn.y, cn.z, -Vector3.Dot(cp, cn));
        var proj = main.CalculateObliqueMatrix(plane);
        reflCam.projectionMatrix = Matrix4x4.Scale(new Vector3(-1f, 1f, 1f)) * proj;
        var req = new UniversalRenderPipeline.SingleCameraRequest { destination = reflRT };
        if (RenderPipeline.SupportsRenderRequest(reflCam, req)) RenderPipeline.SubmitRenderRequest(reflCam, req);
        else reflCam.Render();
        waterMaterial.SetTexture(ReflId, reflRT);
        waterMaterial.SetFloat(ReflOnId, 1f);
    }

    // ================================================================ wakes, rings, foam trails
    void SetupEffects()
    {
        fxRT = new RenderTexture(effectsResolution, effectsResolution, 0, RenderTextureFormat.ARGBHalf) { name = "WaterEffects", wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear };
        fxRT.Create();
        stampMat = new Material(Shader.Find("Hidden/Dawgs/WaterStamp"));
        cb = new CommandBuffer { name = "Water effects" };
        stampMpb = new MaterialPropertyBlock();
        quad = new Mesh { name = "stamp" };
        quad.vertices = new[] { new Vector3(-1, -1, 0), new Vector3(-1, 1, 0), new Vector3(1, 1, 0), new Vector3(1, -1, 0) };
        quad.triangles = new[] { 0, 1, 2, 0, 2, 3 }; quad.bounds = new Bounds(Vector3.zero, Vector3.one * 1e5f);
        waterMaterial.SetTexture(FxTexId, fxRT);
    }

    /// a shell, rocket or wreck landing in the water: spray, droplets, rings; false if the spot is dry land
    public bool TrySplash(Vector3 at, float size, bool big)
    {
        if (!IsWater(at, 0.25f)) return false;
        bool harbour = CalmAt(at) > 0.5f;
        var p = new Vector3(at.x, WaterY, at.z);
        float s = Mathf.Clamp(size, 0.8f, 8f) * (big ? 1.4f : 1f);
        splashList.Add(new Splash { p = new Vector2(at.x, at.z), t0 = Time.time, size = s });
        EmitSplash(p, harbour ? s * 0.6f : s);
        return true;
    }

    void UpdateEffects(Vector3 focus, float t)
    {
        if (!fxRT) return;
        float texel = effectsArea / effectsResolution;
        fxOrigin = new Vector2(Mathf.Round((focus.x - effectsArea * 0.5f) / texel) * texel, Mathf.Round((focus.z - effectsArea * 0.5f) / texel) * texel);
        waterMaterial.SetVector(FxRectId, new Vector4(fxOrigin.x, fxOrigin.y, 1f / effectsArea, texel * 1.5f));
        // sources: everything moving through water
        if (wakes)
        {
            if (!game) game = FindFirstObjectByType<DawgsGame>();
            if (game)
                foreach (var u in game.units)
                {
                    if (!u || !u.alive || u.Flier || u.Hidden) continue;
                    var p = u.Pos; float v = u.velocity.magnitude;
                    if (v < 0.4f) continue;
                    float dep = DepthAt(p); if (dep < 0.2f) continue;
                    float gap = Mathf.Lerp(0.25f, 0.1f, Mathf.Clamp01(v / 8f));
                    if (lastWake.TryGetValue(u.id, out var lt) && t - lt < gap) continue;
                    lastWake[u.id] = t;
                    float sz = Mathf.Max(0.4f, u.radius) * (u.infantry ? 0.6f : 1f) * Mathf.Clamp01(dep / 0.6f + 0.3f);
                    wakeList.Add(new Wake { p = new Vector2(p.x, p.z), t0 = t, speed = v, size = sz });
                }
        }
        wakeList.RemoveAll(w => t - w.t0 > 9f);
        splashList.RemoveAll(s => t - s.t0 > 10f);
        // stamps
        int n = 0;
        cb.Clear();
        cb.SetRenderTarget(fxRT);
        cb.ClearRenderTarget(false, true, Color.clear);
        stampMpb.SetVector(FxRect2Id, new Vector4(fxOrigin.x, fxOrigin.y, effectsArea, 0f));
        void Put(Vector2 p, float r, float kind, float str, float age, float lam, float wid)
        {
            if (p.x + r < fxOrigin.x || p.y + r < fxOrigin.y || p.x - r > fxOrigin.x + effectsArea || p.y - r > fxOrigin.y + effectsArea) return;
            st1[n] = new Vector4(p.x, p.y, r, kind); st2[n] = new Vector4(str, age, lam, wid); n++;
            if (n == 512) Flush(ref n);
        }
        foreach (var w in wakeList)
        {
            float age = t - w.t0, fade = Mathf.Exp(-age / 2.6f);
            // the wave front from this moment of the passage: grows at a third of the speed, so the fronts line up into a V
            float rr = w.size * 0.6f + age * Mathf.Max(0.6f, w.speed * 0.34f);
            // (the first second of each front is the bow wave, which carries a broken white crest)
            Put(w.p, rr, age < 1.2f ? 2f : 1f, 0.55f * fade * Mathf.Clamp01(w.speed / 3f + 0.3f) * w.size, age, 0.9f + w.size * 0.4f, 0.55f + age * 0.25f);
            // churned water behind it: a narrow streak of prop wash that spreads and thins out
            Put(w.p, w.size * (0.55f + age * 0.3f), 0f, 0.5f * Mathf.Exp(-age / 2.8f), age, 1f, 0.3f);
        }
        foreach (var s in splashList)
        {
            float age = t - s.t0, k = Mathf.Sqrt(s.size);
            for (int r = 0; r < 3; r++)
            {
                float a2 = age - r * 0.35f; if (a2 < 0f) continue;
                float fade = Mathf.Exp(-a2 / 2.2f);
                Put(s.p, 0.4f * k + a2 * (2.4f + k * 0.6f), r == 0 ? 2f : 1f, 0.9f * fade * k * (1f - r * 0.25f), a2, 0.8f + k * 0.35f, 0.5f + a2 * 0.3f);
            }
            Put(s.p, s.size * (0.7f + age * 0.3f), 0f, 0.8f * Mathf.Exp(-age / 2.6f), age, 1f, 0.3f);
        }
        Flush(ref n);
        Graphics.ExecuteCommandBuffer(cb);
    }

    void Flush(ref int n)
    {
        if (n == 0) return;
        for (int i = n; i < 512; i++) { st1[i] = Vector4.zero; st2[i] = Vector4.zero; }
        stampMpb.SetVectorArray(StampId, st1); stampMpb.SetVectorArray(Stamp2Id, st2);
        cb.DrawMeshInstancedProcedural(quad, 0, stampMat, 0, n, stampMpb);
        n = 0;
    }

    // ================================================================ spray and droplets
    void SetupParticles()
    {
        var root = new GameObject("WaterFX").transform; root.SetParent(transform, false);
        var sh = Shader.Find("Dawgs/WaterParticle");
        sprayPS = MakePS(root, "spray", sh, sprayTex, 4, 400);
        dropPS = MakePS(root, "drops", sh, dropTex, 1, 3000);
        mistPS = MakePS(root, "mist", sh, dropTex, 1, 400);
        var r = dropPS.GetComponent<ParticleSystemRenderer>(); r.renderMode = ParticleSystemRenderMode.Stretch; r.velocityScale = 0.06f; r.lengthScale = 1.2f;
        var g = dropPS.main; g.gravityModifier = 1f;
        var gm = mistPS.main; gm.gravityModifier = -0.02f;
        var sg = sprayPS.main; sg.gravityModifier = 0.05f;
    }

    ParticleSystem MakePS(Transform parent, string name, Shader sh, Texture2D tex, int tiles, int max)
    {
        var go = new GameObject(name); go.transform.SetParent(parent, false);
        var ps = go.AddComponent<ParticleSystem>();
        ps.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
        var m = ps.main; m.simulationSpace = ParticleSystemSimulationSpace.World; m.maxParticles = max; m.playOnAwake = false; m.loop = false;
        m.startLifetime = 2f; m.startSpeed = 0f; m.scalingMode = ParticleSystemScalingMode.Shape;
        var em = ps.emission; em.enabled = false;
        var shp = ps.shape; shp.enabled = false;
        var col = ps.colorOverLifetime; col.enabled = true;
        var gr = new Gradient();
        gr.SetKeys(new[] { new GradientColorKey(Color.white, 0f), new GradientColorKey(Color.white, 1f) },
                   new[] { new GradientAlphaKey(0f, 0f), new GradientAlphaKey(1f, 0.08f), new GradientAlphaKey(0.7f, 0.6f), new GradientAlphaKey(0f, 1f) });
        col.color = gr;
        if (tiles > 1)
        {
            var ts = ps.textureSheetAnimation; ts.enabled = true; ts.numTilesX = tiles; ts.numTilesY = tiles;
            ts.animation = ParticleSystemAnimationType.WholeSheet; ts.frameOverTime = new ParticleSystem.MinMaxCurve(1f, AnimationCurve.Linear(0, 0, 1, 1));
            var sz = ps.sizeOverLifetime; sz.enabled = true; sz.size = new ParticleSystem.MinMaxCurve(1f, AnimationCurve.EaseInOut(0, 0.75f, 1, 1.15f));
        }
        var r = go.GetComponent<ParticleSystemRenderer>();
        var mat = new Material(sh) { name = "water " + name };
        if (tex) mat.SetTexture("_MainTex", tex);
        mat.SetFloat("_Premul", 0f);   // (27.28) the spray sheet's colour is not premultiplied: as such it lit up its whole square
        r.sharedMaterial = mat; r.shadowCastingMode = ShadowCastingMode.Off; r.receiveShadows = false;
        r.sortingFudge = tiles > 1 ? 10f : 0f;
        ps.Play();
        return ps;
    }

    void EmitSplash(Vector3 p, float s)
    {
        float k = Mathf.Sqrt(s);
        var ep = new ParticleSystem.EmitParams();
        // the column: droplets thrown up fast and fanned out
        int nd = Mathf.RoundToInt(40 + 30 * s);
        for (int i = 0; i < nd; i++)
        {
            var dir = Random.insideUnitCircle * (0.25f + 0.5f * Random.value);
            float up = (6f + 9f * Random.value) * (0.7f + 0.35f * k);
            ep.position = p + new Vector3(dir.x, 0.1f, dir.y) * 0.4f * k;
            ep.velocity = new Vector3(dir.x * 4.5f * k, up, dir.y * 4.5f * k);
            ep.startSize = Random.Range(0.12f, 0.32f) * (0.7f + 0.2f * k);
            ep.startLifetime = Random.Range(1.0f, 2.0f) * (0.8f + 0.2f * k);
            ep.startColor = new Color(0.92f, 0.96f, 1f, 0.9f);
            dropPS.Emit(ep, 1);
        }
        // the spray sheet over the spot (the web game's flipbook)
        for (int i = 0; i < 2; i++)
        {
            ep = new ParticleSystem.EmitParams { position = p + Vector3.up * (1.2f + 1.2f * k) + Random.insideUnitSphere * 0.4f, velocity = Vector3.up * (0.6f + 0.4f * k), startSize = 4f * k + Random.value * 2f, startLifetime = 1.7f + 0.4f * k, startColor = new Color(1, 1, 1, 0.95f), rotation = Random.Range(-8f, 8f) };
            sprayPS.Emit(ep, 1);
        }
        // mist that hangs and drifts
        for (int i = 0; i < 6; i++)
        {
            var q = Random.insideUnitCircle * 1.5f * k;
            ep = new ParticleSystem.EmitParams { position = p + new Vector3(q.x, 0.5f + Random.value * 2.5f * k, q.y), velocity = new Vector3(Random.Range(-0.4f, 0.4f), 0.4f, Random.Range(-0.4f, 0.4f)), startSize = Random.Range(2f, 4.5f) * k, startLifetime = Random.Range(2.5f, 4f), startColor = new Color(0.9f, 0.94f, 0.97f, 0.22f) };
            mistPS.Emit(ep, 1);
        }
    }

    void UpdateParticles(Vector3 focus, float t)
    {
        if (!cliffSpray || !sprayPS || cam == null) return;
        sprayT -= Time.deltaTime; if (sprayT > 0f) return;
        sprayT = Random.Range(0.06f, 0.16f);
        // the camera's neighbourhood only; breaks come in sets along the coast
        float reach = Mathf.Clamp((cam.transform.position - focus).magnitude * 1.2f, 60f, 260f);
        for (int tries = 0; tries < 6; tries++)
        {
            bool cliff = Random.value < 0.6f; var L = cliff ? cliffPts : surfPts; if (L.Count == 0) { L = cliff ? surfPts : cliffPts; cliff = !cliff; if (L.Count == 0) return; }
            var p = L[Random.Range(0, L.Count)];
            if ((p - new Vector3(focus.x, WaterY, focus.z)).sqrMagnitude > reach * reach) continue;
            float set = Mathf.PerlinNoise(p.x * 0.01f + t * 0.05f, p.z * 0.01f);
            if (set < 0.5f) continue;
            var ep = new ParticleSystem.EmitParams
            {
                position = p + Vector3.up * (cliff ? 1.4f : 0.6f) + Random.insideUnitSphere * 1.5f,
                velocity = Vector3.up * (cliff ? 1.6f : 0.6f) + Random.insideUnitSphere * 0.4f,
                startSize = cliff ? Random.Range(6f, 12f) : Random.Range(3f, 5f),
                startLifetime = cliff ? Random.Range(1.8f, 2.6f) : Random.Range(1.3f, 1.8f),
                startColor = new Color(1, 1, 1, cliff ? 0.85f : 0.55f),
                rotation = Random.Range(-15f, 15f)
            };
            sprayPS.Emit(ep, 1);
            if (cliff)
                for (int i = 0; i < 10; i++)
                {
                    var d = Random.insideUnitCircle;
                    var e2 = new ParticleSystem.EmitParams { position = p + Vector3.up * 0.5f, velocity = new Vector3(d.x * 2.5f, Random.Range(4f, 8f), d.y * 2.5f), startSize = Random.Range(0.12f, 0.3f), startLifetime = Random.Range(0.9f, 1.5f), startColor = new Color(0.95f, 0.97f, 1f, 0.8f) };
                    dropPS.Emit(e2, 1);
                }
            break;
        }
    }
}

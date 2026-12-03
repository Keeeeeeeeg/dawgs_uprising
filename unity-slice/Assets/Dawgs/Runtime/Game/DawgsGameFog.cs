// Dawgs Uprising -> Unity: fog of war (27.29, the web game's updateVis / teamGrid / radarsOf; a skirmish setup option, off by
// default as there). With it on, an army sees only what its units see (their vision, a spotter's x1.35), round its bases (and
// the land each base holds, up to 95 m out) and from its Watchtowers (85 m, x1.25 upgraded). Units only pick targets their
// side can see. On your screen the ground you can't see is dimmed and enemy units in it are hidden (their buildings stay as
// last seen); Radar Stations (140 m, x1.3 upgraded) show enemy units under the fog as blips on the minimap, and sound the air
// raid warning when enemy aircraft come.
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

public partial class DawgsGame
{
    public bool fogOfWar;                 // set from the menu (DawgsLaunch.fog), or by hand in the editor
    public bool Fog => fogOfWar && Building;
    const float VC = 4f;
    int VGW, VGH; float vx0, vz0;         // the visibility grid: cells of VC m from the map's corner (game axes)
    short[] visZone;
    readonly Dictionary<int, byte[]> visOf = new Dictionary<int, byte[]>();
    float fogT, fogArmyT, raidT;
    Texture2D fogTex; Color32[] fogPx;
    const float FogDim = 0.7f;            // unseen ground keeps 30% of its colour (the terrain shader's _DawgsFogOn)
    static readonly int FogMaskId = Shader.PropertyToID("_DawgsFogMask"), FogRectId = Shader.PropertyToID("_DawgsFogRect"), FogOnId = Shader.PropertyToID("_DawgsFogOn");
    readonly HashSet<int> raidSeen = new HashSet<int>();
    readonly Dictionary<DawgsUnit, Renderer[]> rendOf = new Dictionary<DawgsUnit, Renderer[]>();

    void SetupFog()
    {
        visOf.Clear(); rendOf.Clear(); raidSeen.Clear();
        Shader.SetGlobalFloat(FogOnId, 0f);
        if (!Fog) return;
        var gd = R.D.grid; vx0 = gd.X0; vz0 = gd.Z0; VGW = Mathf.CeilToInt(gd.W / VC); VGH = Mathf.CeilToInt(gd.H / VC);
        // each base's territory: the land nearest to it, weighted by its size, up to 95 m out
        visZone = new short[VGW * VGH];
        for (int j = 0; j < VGH; j++)
            for (int i = 0; i < VGW; i++)
            {
                float x = vx0 + (i + 0.5f) * VC, gz = vz0 + (j + 0.5f) * VC; var p = new Vector3(x, 0f, -gz);
                int best = -1; float bd = 1e9f, raw = 0f;
                for (int k = 0; k < zones.Count; k++) { var q = zones[k]; float d = Flat(q.pos, p), w = d - q.r * 1.6f; if (w < bd) { bd = w; best = k; raw = d; } }
                visZone[j * VGW + i] = (short)(best >= 0 && raw <= 95f && GroundY(p) > 0.15f ? best : -1);
            }
        // the dimming: a mask, one pixel per cell (its top row the map's top edge, Unity's +z), that the terrain shader
        // (Dawgs/Terrain Lit) darkens the ground by, and that the minimap lays over its picture
        fogTex = new Texture2D(VGW, VGH, TextureFormat.RGBA32, false, true) { wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear, name = "Fog of war" };
        fogPx = new Color32[VGW * VGH];
        float tw = VGW * VC, th = VGH * VC;
        Shader.SetGlobalTexture(FogMaskId, fogTex);
        Shader.SetGlobalVector(FogRectId, new Vector4(vx0, -(vz0 + th), 1f / tw, 1f / th));
        Shader.SetGlobalFloat(FogOnId, FogDim);
        UpdateVis(player); FogPaint(); FogShow();
    }

    byte[] VisGrid(int army) { if (!visOf.TryGetValue(army, out var g)) visOf[army] = g = new byte[VGW * VGH]; return g; }
    void Stamp(byte[] g, Vector3 p, float r)
    {
        float x = p.x, gz = -p.z;
        int i0 = Mathf.Max(0, Mathf.FloorToInt((x - r - vx0) / VC)), i1 = Mathf.Min(VGW - 1, Mathf.FloorToInt((x + r - vx0) / VC));
        int j0 = Mathf.Max(0, Mathf.FloorToInt((gz - r - vz0) / VC)), j1 = Mathf.Min(VGH - 1, Mathf.FloorToInt((gz + r - vz0) / VC));
        float r2 = r * r;
        for (int j = j0; j <= j1; j++) { float cz = vz0 + (j + 0.5f) * VC - gz; for (int i = i0; i <= i1; i++) { float cx = vx0 + (i + 0.5f) * VC - x; if (cx * cx + cz * cz <= r2) g[j * VGW + i] = 1; } }
    }
    void UpdateVis(int army)
    {
        var g = VisGrid(army); System.Array.Clear(g, 0, g.Length);
        foreach (var u in units) if (u.alive && u.army == army && !u.Hidden) Stamp(g, u.Pos, u.def.Vision * SqSightK(u));
        for (int k = 0; k < zones.Count; k++)
        {
            var z = zones[k]; if (z.owner != army) continue;
            Stamp(g, z.pos, z.r + 16f);
            foreach (var p in z.plots) { var f = p.fac; if (f == null || f.state == "building" || p.D == null || p.D.vision <= 0f) continue; Stamp(g, p.pos, p.D.vision * (f.level > 1 ? 1.25f : 1f)); }
        }
        for (int c = 0; c < visZone.Length; c++) { int zi = visZone[c]; if (zi >= 0 && zones[zi].owner == army) g[c] = 1; }   // held territory
    }
    /// can this army see that spot
    public bool SeenBy(int army, Vector3 p)
    {
        if (!Fog) return true;
        int i = Mathf.FloorToInt((p.x - vx0) / VC), j = Mathf.FloorToInt((-p.z - vz0) / VC);
        if (i < 0 || j < 0 || i >= VGW || j >= VGH) return false;
        return visOf.TryGetValue(army, out var g) && g[j * VGW + i] == 1;
    }
    /// is this unit on your screen (yours, or seen)
    public bool Shown(DawgsUnit u) => !Fog || u.army == player || u.structure || SeenBy(player, u.Pos);

    // ---- radar ----
    public List<(Vector3 p, float r)> RadarsOf(int army)
    {
        var l = new List<(Vector3, float)>();
        foreach (var z in zones) if (z.owner == army) foreach (var p in z.plots) { var f = p.fac; if (f == null || f.state == "building" || p.D == null || p.D.radar <= 0f) continue; l.Add((p.pos, p.D.radar * (f.level > 1 ? 1.3f : 1f))); }
        return l;
    }
    public bool OnRadar(int army, Vector3 q) { foreach (var (p, r) in RadarsOf(army)) if (Flat(p, q) <= r) return true; return false; }

    void FogTick(float dt)
    {
        if (!Fog || visZone == null) return;
        fogT -= dt;
        if (fogT <= 0f) { fogT = 0.25f; UpdateVis(player); FogPaint(); FogShow(); AirRaid(); }
        fogArmyT -= dt;
        if (fogArmyT <= 0f) { fogArmyT = 0.5f; foreach (var A in armies) if (A.id != player && A.alive) UpdateVis(A.id); }
    }
    void FogPaint()
    {
        if (fogTex == null) return;
        var g = VisGrid(player); var dark = new Color32(6, 9, 5, 255); var clear = new Color32(6, 9, 5, 0);
        for (int j = 0; j < VGH; j++) { int row = (VGH - 1 - j) * VGW, src = j * VGW; for (int i = 0; i < VGW; i++) fogPx[row + i] = g[src + i] == 1 ? clear : dark; }
        fogTex.SetPixels32(fogPx); fogTex.Apply(false);
    }
    public Texture2D FogTexture => Fog ? fogTex : null;
    /// enemy units under the fog are hidden; enemy buildings show once seen, as last seen
    void FogShow()
    {
        foreach (var u in units)
        {
            if (!u || u.army == player || u.structure) continue;
            bool show = !u.alive || SeenBy(player, u.Pos);
            if (u.fogShown == show) continue; u.fogShown = show;
            if (!rendOf.TryGetValue(u, out var rs) || rs == null) rendOf[u] = rs = u.GetComponentsInChildren<Renderer>(true);
            foreach (var r in rs) if (r) r.enabled = show;
            if (!show && u.selected) { u.selected = false; if (u.ring) u.ring.SetActive(false); selection.Remove(u); }
        }
        foreach (var z in zones)
            foreach (var p in z.plots)
            {
                if (!p.vis) continue;
                if (!p.seenP && (z.owner == player || SeenBy(player, p.pos))) p.seenP = true;
                p.vis.SetShown(z.owner == player || p.seenP);
            }
    }
    void AirRaid()
    {
        if (RadarsOf(player).Count == 0) return;
        foreach (var u in units)
        {
            if (!u.alive || !u.Flier || u.army == player || IsLocals(u.army) || u.Hidden || raidSeen.Contains(u.id)) continue;
            raidSeen.Add(u.id);
            if (time - raidT < 20f) continue; raidT = time;
            Msg($"Air raid warning: enemy {u.def.name} inbound.", player, true); OnPing?.Invoke(u.Pos);
        }
    }
    public event System.Action<Vector3> OnPing;
    static void FogOff() => Shader.SetGlobalFloat(FogOnId, 0f);   // the menu and other maps aren't dimmed
}

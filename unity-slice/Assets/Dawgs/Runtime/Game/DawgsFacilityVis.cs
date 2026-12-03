// Dawgs Uprising -> Unity: how a base's building looks (27.29). The web game's own models (Resources/DawgsFacKit.json, baked by
// tools/unity_export/record_facs.js from the renderer's refreshPlotVis: every type at every level, already in Unity's axes and
// in the building's frame, scale kept), stood on its plot: its foundation slab, the building, and while it goes up a see-through
// copy of it with the real one rising inside a scaffold; an upgrade shows the scaffold round the new level. Defences (Pillbox,
// Flamethrower, AA Emplacement) are drawn by their gun units; only their site shows here while they are built.
using System;
using System.Collections.Generic;
using UnityEngine;

public class DawgsFacilityVis : MonoBehaviour
{
    [Serializable] class G { public float[] pos, col; }
    [Serializable] class Kit { public string type; public int level; public float yOff, angOff; public bool plate, empty; public G body, team; }
    [Serializable] class KitFile { public Kit[] kits; public G plate; public float plateYOff, FND_H; }
    static KitFile file; static bool tried;
    static readonly Dictionary<string, Mesh> meshes = new Dictionary<string, Mesh>();
    static Material ghostMat, ghostBad;

    DawgsGame game; DawgsGame.Plot p;
    Transform built, ghost, scaffold, slab; float prog = -1f; bool sinking; float sinkT; int shownArmy = -2; string shown = "";

    static Kit KitOf(string type, int level)
    {
        if (!tried) { tried = true; var ta = Resources.Load<TextAsset>("DawgsFacKit"); if (ta) file = JsonUtility.FromJson<KitFile>(ta.text); }
        if (file == null || file.kits == null) return null;
        Kit best = null; foreach (var k in file.kits) if (k.type == type && k.level <= level && (best == null || k.level > best.level)) best = k;
        return best;
    }
    static Mesh MeshOf(string key, G g)
    {
        if (meshes.TryGetValue(key, out var m)) return m;
        if (g == null || g.pos == null || g.pos.Length < 9) return meshes[key] = null;
        int n = g.pos.Length / 3; var v = new Vector3[n]; var c = new Color[n]; var t = new int[n];
        for (int i = 0; i < n; i++) { v[i] = new Vector3(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]); c[i] = new Color(g.col[i * 3], g.col[i * 3 + 1], g.col[i * 3 + 2], 1f); t[i] = i; }
        m = new Mesh { name = "Fac " + key, indexFormat = n > 65000 ? UnityEngine.Rendering.IndexFormat.UInt32 : UnityEngine.Rendering.IndexFormat.UInt16 };
        m.vertices = v; m.colors = c; m.triangles = t; m.RecalculateNormals(); m.RecalculateBounds();
        return meshes[key] = m;
    }
    /// the see-through material sites and placement holograms are drawn with (green: it can go there; red: it can't)
    public static Material Ghost(bool ok = true)
    {
        if (ok && ghostMat) return ghostMat; if (!ok && ghostBad) return ghostBad;
        var m = new Material(Shader.Find("Sprites/Default")) { name = ok ? "Fac ghost" : "Fac ghost bad", renderQueue = 3050 };
        m.color = ok ? new Color(0.55f, 0.9f, 1f, 0.32f) : new Color(1f, 0.35f, 0.3f, 0.4f);
        return ok ? ghostMat = m : ghostBad = m;
    }
    /// a building's model as a loose object (the placement hologram): null for the defences, which their units draw
    public static GameObject Hologram(string type, Transform parent)
    {
        var k = KitOf(type, 1); var go = new GameObject("Hologram " + type); go.transform.SetParent(parent, false);
        var mesh = k != null && !k.empty ? MeshOf(type + "1", k.body) : null;
        if (mesh) { go.AddComponent<MeshFilter>().sharedMesh = mesh; go.AddComponent<MeshRenderer>().sharedMaterial = Ghost(); }
        else { var c = GameObject.CreatePrimitive(PrimitiveType.Cylinder); Destroy(c.GetComponent<Collider>()); c.transform.SetParent(go.transform, false); c.transform.localScale = new Vector3(3.6f, 0.9f, 3.6f); c.transform.localPosition = Vector3.up * 0.9f; c.GetComponent<MeshRenderer>().sharedMaterial = Ghost(); }
        return go;
    }
    public static float AngOff(string type) { var k = KitOf(type, 1); return k != null ? k.angOff : Mathf.PI / 2f; }

    public void Init(DawgsGame g, DawgsGame.Plot plot) { game = g; p = plot; Place(); Refresh(); }
    bool fogOn = true;
    /// (27.29) fog of war: someone else's building you haven't seen yet is not drawn
    public void SetShown(bool on)
    {
        if (on == fogOn) return; fogOn = on;
        foreach (var r in GetComponentsInChildren<Renderer>(true)) r.enabled = on;
    }

    void Place()
    {
        var k = KitOf(p.fac.type, 1);
        float yOff = k != null ? k.yOff : 0.3f; if (p.inBase && p.fac.type != "barracks") yOff = 0.05f;
        float y = p.staticHangar ? p.z.pos.y : game.GroundY(p.pos);
        transform.position = new Vector3(p.pos.x, y + yOff, p.pos.z);
        transform.rotation = Quaternion.Euler(0f, (p.ang + (k != null ? k.angOff : Mathf.PI / 2f)) * Mathf.Rad2Deg, 0f);
        transform.localScale = Vector3.one * (p.compact ? .78f : 1f);
        if (k != null && k.plate && !p.inBase && !p.staticHangar && !p.portSy && file.plate != null)
        {
            var pm = MeshOf("plate", file.plate);
            if (pm)
            {
                slab = new GameObject("slab").transform; slab.SetParent(transform, false); slab.localPosition = Vector3.up * (file.plateYOff - yOff);
                slab.gameObject.AddComponent<MeshFilter>().sharedMesh = pm; slab.gameObject.AddComponent<MeshRenderer>().sharedMaterial = DawgsKit.VertexLit();
            }
        }
    }

    /// rebuild what shows: the building at its level, its site or its upgrade
    public void Refresh()
    {
        if (sinking || p.fac == null) return;
        int army = p.z.owner; string sig = p.fac.type + p.fac.level + p.fac.state;
        if (sig == shown && army == shownArmy) return;
        shown = sig; shownArmy = army;
        if (built) Destroy(built.gameObject); if (ghost) Destroy(ghost.gameObject); if (scaffold) Destroy(scaffold.gameObject);
        built = ghost = scaffold = null; prog = -1f;
        var k = KitOf(p.fac.type, p.fac.level);
        if (k != null && !k.empty)
        {
            built = new GameObject("building").transform; built.SetParent(transform, false);
            var bm = MeshOf(k.type + k.level, k.body);
            if (bm) { built.gameObject.AddComponent<MeshFilter>().sharedMesh = bm; var mr = built.gameObject.AddComponent<MeshRenderer>(); mr.sharedMaterial = DawgsKit.VertexLit(); }
            var tm = MeshOf(k.type + k.level + "t", k.team);
            if (tm)
            {
                var t = new GameObject("team"); t.transform.SetParent(built, false); t.AddComponent<MeshFilter>().sharedMesh = tm;
                t.AddComponent<MeshRenderer>().sharedMaterial = DawgsKit.Flat(army >= 0 ? game.armies[army].color : new Color(.78f, .7f, .5f));
            }
        }
        if (p.fac.state == "building")
        {
            ghost = Hologram(p.fac.type, transform).transform; ghost.name = "site";
            if (built) built.gameObject.SetActive(false);
            Scaffold(BodyBounds(new Bounds(Vector3.up, new Vector3(4f, 2f, 4f))));
            Progress(p.fac.t / Mathf.Max(0.01f, p.fac.T));
        }
        else if (p.fac.state == "upgrading")
        {
            Scaffold(BodyBounds(new Bounds(Vector3.up * 1.5f, new Vector3(5f, 3f, 5f))));
        }
        if (!fogOn) foreach (var r in GetComponentsInChildren<Renderer>(true)) r.enabled = false;   // (27.29) still under the fog
    }

    /// the building's model's box (local), or a stand-in when it has none
    Bounds BodyBounds(Bounds fallback) => built && built.TryGetComponent<MeshFilter>(out var mf) && mf.sharedMesh ? mf.sharedMesh.bounds : fallback;

    void Scaffold(Bounds b)
    {
        scaffold = new GameObject("scaffold").transform; scaffold.SetParent(transform, false);
        var steel = DawgsKit.Flat(new Color(0.62f, 0.6f, 0.52f)); var plank = DawgsKit.Flat(new Color(0.55f, 0.42f, 0.26f));
        float x0 = b.min.x - .35f, x1 = b.max.x + .35f, z0 = b.min.z - .35f, z1 = b.max.z + .35f, h = b.max.y + .4f;
        void Bar(Vector3 a, Vector3 c, float w, Material m)
        {
            var o = GameObject.CreatePrimitive(PrimitiveType.Cube); Destroy(o.GetComponent<Collider>()); o.transform.SetParent(scaffold, false);
            o.transform.localPosition = (a + c) / 2f; var d = c - a; o.transform.localRotation = Quaternion.LookRotation(d.sqrMagnitude > 1e-4f ? d.normalized : Vector3.forward, Vector3.up == d.normalized ? Vector3.forward : Vector3.up);
            o.transform.localScale = new Vector3(w, w, d.magnitude + w); o.GetComponent<MeshRenderer>().sharedMaterial = m;
        }
        foreach (var x in new[] { x0, x1 }) foreach (var z in new[] { z0, z1 }) Bar(new Vector3(x, 0f, z), new Vector3(x, h, z), .12f, steel);
        for (float y = 1.2f; y < h; y += 1.6f)
        {
            Bar(new Vector3(x0, y, z0), new Vector3(x1, y, z0), .08f, steel); Bar(new Vector3(x0, y, z1), new Vector3(x1, y, z1), .08f, steel);
            Bar(new Vector3(x0, y, z0), new Vector3(x0, y, z1), .08f, steel); Bar(new Vector3(x1, y, z0), new Vector3(x1, y, z1), .08f, steel);
        }
        Bar(new Vector3(x0, h, (z0 + z1) / 2f), new Vector3(x1, h, (z0 + z1) / 2f), .3f, plank);
    }

    /// construction progress (0..1): the building rises out of its site
    public void Progress(float k)
    {
        k = Mathf.Clamp01(k); if (Mathf.Abs(k - prog) < 0.005f) return; prog = k;
        if (!built || p.fac.state != "building") return;
        built.gameObject.SetActive(k > 0.02f);
        built.localScale = new Vector3(1f, Mathf.Max(0.05f, k), 1f);
    }

    /// destroyed: it slumps into the ground in a cloud of dust and is gone
    public void Collapse() { sinking = true; sinkT = 0f; if (scaffold) Destroy(scaffold.gameObject); if (ghost) Destroy(ghost.gameObject); }

    void Update()
    {
        if (sinking)
        {
            sinkT += Time.deltaTime; transform.position += Vector3.down * Time.deltaTime * 2.2f;
            transform.rotation *= Quaternion.Euler(Time.deltaTime * 3f, 0f, Time.deltaTime * 2f);
            if (sinkT > 2.6f) Destroy(gameObject);
            return;
        }
        if (p != null && p.fac != null && p.z.owner != shownArmy) Refresh();
        if (p != null && p.fac != null && p.fac.state == "upgrading" && built)
        {   // the new level's parts glint while it goes in
            float k = p.fac.t / Mathf.Max(0.01f, p.fac.T); if (scaffold) scaffold.gameObject.SetActive(k < 0.98f);
        }
    }
}

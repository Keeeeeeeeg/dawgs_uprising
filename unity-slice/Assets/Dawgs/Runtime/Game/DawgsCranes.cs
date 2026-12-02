// Dawgs Uprising -> Unity: the harbours' working life (the web game's TRANSIT sea lanes and runCranes, 27.28), purely visual.
//   freighters  sail the sea lanes between ports (one per lane, two on a lane over 260 m), 2 to 2.8 m/s, keeping a little to the
//               right, rocking on the swell. At a lane's end with a quay they lie alongside for 33 s, at open water 8 to 18 s,
//               then sail back.
//   cranes      each quay's ship-to-shore gantry crane (its frame is in the map bake; tools/unity_export leaves the moving parts
//               out): while a freighter lies at its quay the trolley runs out over the ship, the hook drops, lifts a container,
//               carries it in and sets it down on the stack between the crane's legs, three times; then it loads three back
//               aboard. Each move takes 5 s: out, down, up, across, down, up.
using System.Collections.Generic;
using UnityEngine;

public class DawgsCranes : MonoBehaviour
{
    class Lane { public Vector2[] p; public float[] cum; public float len; public int qA = -1, qB = -1; }
    class Ship { public int L; public float s, v, dir, wait; public int dock = -1; public Transform tr; public int i; }
    class Crane
    {
        public DGQuay d; public Transform root, trolley, cable, hook; public GameObject crate; public MeshRenderer crateR; public List<GameObject> stack = new List<GameObject>();
        public float x, hy = 2f, t; public int ph = -1, left, n; public string mode = "unload"; public Ship ship;
    }
    static readonly Color[] Cont = { Hex("2f6f8f"), Hex("b8432e"), Hex("d9a43a"), Hex("4f7a3c"), Hex("9a9a92") };
    static readonly Color Orange = Hex("d2552c"), Dark = Hex("2a2a28"), Yellow = Hex("d9ad2b");
    static Color Hex(string h) { ColorUtility.TryParseHtmlString("#" + h, out var c); return c; }

    DawgsGame game; DGQy Q;
    readonly List<Lane> lanes = new List<Lane>();
    readonly List<Ship> ships = new List<Ship>();
    readonly List<Crane> cranes = new List<Crane>();
    readonly Dictionary<int, int> craneOfZone = new Dictionary<int, int>();

    public void Init(DawgsGame g, DGTransit T)
    {
        game = g; Q = T.qy ?? new DGQy();
        if (T.quays != null)
            foreach (var d in T.quays)
            {
                var C = new Crane { d = d };
                C.root = new GameObject("Crane " + d.zid).transform; C.root.SetParent(transform, false);
                C.root.SetPositionAndRotation(new Vector3(d.cx, d.cy, -d.cz), Quaternion.Euler(0f, d.ang * Mathf.Rad2Deg, 0f));
                C.root.localScale = Vector3.one * (d.scale > 0f ? d.scale : Q.scale);
                C.trolley = new GameObject("Trolley").transform; C.trolley.SetParent(C.root, false); C.trolley.localPosition = new Vector3(0f, 7.05f, 0f);
                DawgsKit.Block(C.trolley, "Carriage", Dark, Vector3.zero, new Vector3(1.1f, 0.4f, 1.1f));
                C.cable = DawgsKit.Block(C.trolley, "Cable", Dark, new Vector3(0f, -0.5f, 0f), new Vector3(0.05f, 1f, 0.05f));
                C.hook = new GameObject("Spreader").transform; C.hook.SetParent(C.trolley, false);
                DawgsKit.Block(C.hook, "Frame", Yellow, Vector3.zero, new Vector3(1.3f, 0.18f, 1.3f));
                var cr = DawgsKit.Block(C.hook, "Container", Cont[0], new Vector3(0f, -0.52f, 0f), new Vector3(1.05f, 0.85f, 1.05f));
                C.crate = cr.gameObject; C.crateR = cr.GetComponent<MeshRenderer>(); C.crate.SetActive(false);
                for (int k = 0; k < 4; k++)
                    C.stack.Add(DawgsKit.Block(C.root, "Stack " + k, Cont[(k + 1) % 5], new Vector3((k % 2) * 1.15f - 0.55f, 0.43f + (k / 2) * 0.86f, 0f), new Vector3(1.05f, 0.85f, 1.05f)).gameObject);
                C.n = Mathf.Clamp(d.stack, 0, 4);
                craneOfZone[d.zid] = cranes.Count; cranes.Add(C);
            }
        var hull = DawgsKit.Get("ship");
        if (T.lanes != null)
            foreach (var l in T.lanes)
            {
                if (l.pts == null || l.pts.Length < 4) continue;
                int n = l.pts.Length / 2; var L = new Lane { p = new Vector2[n], cum = new float[n], qA = l.qA, qB = l.qB };
                for (int i = 0; i < n; i++) { L.p[i] = new Vector2(l.pts[i * 2], l.pts[i * 2 + 1]); if (i > 0) L.cum[i] = L.cum[i - 1] + Vector2.Distance(L.p[i], L.p[i - 1]); }
                L.len = L.cum[n - 1]; if (L.len <= 1f) continue;
                int li = lanes.Count; lanes.Add(L);
                int count = L.len > 260f ? 2 : 1;
                for (int k = 0; k < count && hull; k++)
                {
                    var S = new Ship { L = li, s = Random.value * L.len, v = 2f + Random.value * 0.8f, dir = Random.value < 0.5f ? 1f : -1f, i = ships.Count };
                    S.tr = new GameObject("Freighter").transform; S.tr.SetParent(transform, false);
                    DawgsKit.Part(S.tr, "Hull", hull, DawgsKit.VertexLit(), Vector3.zero, Vector3.one);
                    ships.Add(S);
                }
            }
    }

    // a point along a lane (web axes) and the way the lane runs there
    static Vector2 At(Lane L, float s, out float ang)
    {
        s = Mathf.Clamp(s, 0f, L.len);
        int i = 1; while (i < L.cum.Length - 1 && L.cum[i] < s) i++;
        var a = L.p[i - 1]; var b = L.p[i]; float seg = Mathf.Max(1e-4f, L.cum[i] - L.cum[i - 1]);
        ang = Mathf.Atan2(b.y - a.y, b.x - a.x);
        return Vector2.Lerp(a, b, (s - L.cum[i - 1]) / seg);
    }
    static Vector2 ShipAt(Lane L, Ship c, out float ang)
    {
        var p = At(L, c.s, out float la); ang = c.dir > 0f ? la : la + Mathf.PI;
        return new Vector2(p.x - Mathf.Sin(ang) * 1.2f, p.y + Mathf.Cos(ang) * 1.2f);   // keep right
    }

    void Update()
    {
        if (!game) return;
        float dt = Time.deltaTime; if (dt <= 0f) return;
        float t = Time.time, wy = DawgsWater.Instance ? DawgsWater.Instance.WaterY : 0f;
        foreach (var c in ships)
        {
            var L = lanes[c.L];
            if (c.wait > 0f) c.wait -= dt;
            else
            {
                c.dock = -1; c.s += c.v * c.dir * dt;
                if (c.s >= L.len || c.s <= 0f)
                {
                    c.s = Mathf.Clamp(c.s, 0f, L.len); int qz = c.s <= 0f ? L.qA : L.qB;
                    c.dock = qz >= 0 && craneOfZone.ContainsKey(qz) ? craneOfZone[qz] : -1;
                    c.wait = c.dock >= 0 ? Q.dock : 8f + Random.value * 10f; c.dir = -c.dir;
                }
            }
            var p = ShipAt(L, c, out float ang);
            c.tr.SetPositionAndRotation(new Vector3(p.x, wy - 0.1f + Mathf.Sin(t * 1.3f + c.i) * 0.06f, -p.y),
                Quaternion.Euler(0f, ang * Mathf.Rad2Deg, 0f) * Quaternion.Euler(Mathf.Sin(t * 1.1f + c.i) * 2.3f, 0f, Mathf.Sin(t * 0.8f + c.i * 2f) * 1.7f));
        }
        for (int ci = 0; ci < cranes.Count; ci++) CraneStep(ci, cranes[ci], dt);
    }

    float ShipLocal(Crane C, Ship c)
    {
        var p = ShipAt(lanes[c.L], c, out _); float a = C.d.ang, sc = C.d.scale > 0f ? C.d.scale : Q.scale;
        return ((p.x - C.d.cx) * Mathf.Cos(a) + (p.y - C.d.cz) * Mathf.Sin(a)) / sc;
    }

    void CraneStep(int ci, Crane C, float dt)
    {
        float sc = C.d.scale > 0f ? C.d.scale : Q.scale, k = 1f / sc, deck = (0.55f - C.d.top) * k;
        System.Func<int, float> stackTop = n => 0.86f * Mathf.Ceil(n / 2f) + 0.1f;
        if (C.ph < 0)
        {
            foreach (var s in ships) if (s.dock == ci && s.wait > Q.move) { C.ship = s; C.mode = "unload"; C.left = Mathf.RoundToInt(Q.crates); C.ph = 0; C.t = 0f; break; }
        }
        if (C.ph >= 0)
        {
            C.t += dt; float T = Q.move;
            float shipX = C.ship != null ? Mathf.Clamp(ShipLocal(C, C.ship), 3f, 9f) : 6f, stX = 0f;
            bool un = C.mode == "unload";
            float pick = un ? shipX : stX, drop = un ? stX : shipX, pickY = un ? deck + 1f : stackTop(C.n) + 0.95f, dropY = un ? stackTop(C.n + 1) + 0.95f : deck + 1f;
            float[] seg = { 0.25f * T, 0.15f * T, 0.15f * T, 0.25f * T, 0.12f * T, 0.08f * T };
            float acc = 0f; int ph = 0; while (ph < 5 && C.t > acc + seg[ph]) { acc += seg[ph]; ph++; }
            float u = Mathf.Min(1f, (C.t - acc) / seg[ph]), e = u * u * (3f - 2f * u), HY = 4.5f;
            if (ph == 0) { C.x += (pick - C.x) * Mathf.Min(1f, dt * 6f / Mathf.Max(0.2f, 1f - u)); C.hy = HY; }
            else if (ph == 1) { C.x = pick; C.hy = HY + (pickY - HY) * e; }
            else if (ph == 2)
            {
                C.hy = pickY + (HY - pickY) * e;
                if (!C.crate.activeSelf) { C.crate.SetActive(true); C.crateR.sharedMaterial = DawgsKit.Flat(Cont[Random.Range(0, 5)]); if (!un) C.n = Mathf.Max(0, C.n - 1); }
            }
            else if (ph == 3) { C.x = pick + (drop - pick) * e; C.hy = HY; }
            else if (ph == 4) { C.x = drop; C.hy = HY + (dropY - HY) * e; }
            else { C.hy = dropY + (HY - dropY) * e; if (C.crate.activeSelf) { C.crate.SetActive(false); if (un) C.n = Mathf.Min(4, C.n + 1); } }
            if (C.t >= T)
            {
                C.t = 0f; C.left--;
                if (C.left <= 0) { if (un) { C.mode = "load"; C.left = Mathf.RoundToInt(Q.crates); } else { C.ph = -1; C.ship = null; } }
            }
        }
        else { C.x += (0f - C.x) * Mathf.Min(1f, dt * 1.5f); C.hy += (4.5f - C.hy) * Mathf.Min(1f, dt * 1.5f); }
        C.trolley.localPosition = new Vector3(C.x, 7.05f, 0f);
        float dropL = 7.05f - C.hy;
        C.hook.localPosition = new Vector3(0f, -dropL, 0f);
        C.cable.localScale = new Vector3(0.05f, Mathf.Max(0.05f, dropL), 0.05f); C.cable.localPosition = new Vector3(0f, -dropL / 2f, 0f);
        for (int i = 0; i < C.stack.Count; i++) if (C.stack[i].activeSelf != i < C.n) C.stack[i].SetActive(i < C.n);
    }
}

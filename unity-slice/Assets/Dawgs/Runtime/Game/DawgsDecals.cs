// Dawgs Uprising -> Unity: marks the battle leaves on the ground, with URP decal projectors.
//   Scorch(at, size, big)  a blast on the ground: a shell crater (churned earth, with a normal map for the bowl and rim)
//                          or a scorch mark (soot thrown out in rays), from a 2x2 atlas so all of them batch together.
//   Tracks                 ground vehicles lay a chain of tread prints behind them as they drive, one segment per few
//                          metres, each exactly as long as the ground covered so the chain reads as one continuous track.
// Both kinds are pooled (the oldest is reused when the cap is hit) and fade out over time. The decals use the DBuffer
// technique, which only the terrain's shader reads: units, buildings and water never get stained.
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering.Universal;

public class DawgsDecals : MonoBehaviour
{
    public Material scorchMaterial, trackMaterial;
    public int maxScorch = 180, maxTracks = 600;
    public float scorchLife = 180f, trackLife = 60f;   // seconds before a mark has faded away
    public float trackStep = 2.4f;                      // metres per tread segment
    public static DawgsDecals Instance;

    class Mark { public DecalProjector p; public float t0, life, alpha; }
    readonly Queue<Mark> scorch = new Queue<Mark>(), tracks = new Queue<Mark>();
    readonly Dictionary<int, Vector3> lastTrack = new Dictionary<int, Vector3>();
    readonly List<int> gone = new List<int>();
    DawgsGame game; Transform root;

    void Awake()
    {
        Instance = this;
        root = new GameObject("Decals").transform; root.SetParent(transform, false);
    }

    void OnDestroy() { if (Instance == this) Instance = null; }

    Mark Take(Queue<Mark> q, int max, Material m, string name)
    {
        Mark k;
        if (q.Count >= max) k = q.Dequeue();
        else
        {
            var go = new GameObject(name); go.transform.SetParent(root, false);
            var p = go.AddComponent<DecalProjector>();
            p.material = m; p.pivot = Vector3.zero; p.startAngleFade = 55f; p.endAngleFade = 80f; p.drawDistance = 900f; p.fadeScale = 0.9f;
            k = new Mark { p = p };
        }
        q.Enqueue(k);
        return k;
    }

    float Ground(Vector3 p)
    {
        if (!game) game = FindFirstObjectByType<DawgsGame>();
        return game ? game.GroundY(p) : p.y;
    }

    /// a blast at this spot: a crater or a scorch mark, if it went off on (or just above) the ground
    public void Scorch(Vector3 at, float size, bool big)
    {
        if (!scorchMaterial) return;
        float gy = Ground(at);
        if (at.y - gy > 3.5f) return;                                    // an air burst leaves nothing
        if (DawgsWater.Instance && DawgsWater.Instance.IsWater(at, 0.05f)) return;
        float d = Mathf.Clamp(size * 2.1f, 2.6f, 16f) * (big ? 1.35f : 1f) * Random.Range(0.85f, 1.15f);
        var k = Take(scorch, maxScorch, scorchMaterial, "scorch");
        int v = big || size > 3.5f ? Random.Range(0, 2) : Random.Range(0, 4);   // big hits dig craters (top row of the atlas)
        k.p.uvScale = new Vector2(0.5f, 0.5f); k.p.uvBias = new Vector2((v & 1) * 0.5f, (v >> 1) * 0.5f);
        k.p.size = new Vector3(d, d, 12f);                                  // centred on the ground: +-6 m covers any slope
        k.p.transform.SetPositionAndRotation(new Vector3(at.x, gy, at.z), Quaternion.Euler(90f, Random.Range(0f, 360f), 0f));
        k.t0 = Time.time; k.life = scorchLife * (big ? 1.3f : 1f); k.alpha = Random.Range(0.85f, 1f); k.p.fadeFactor = k.alpha;
    }

    void Update()
    {
        if (!game) game = FindFirstObjectByType<DawgsGame>();
        if (game && trackMaterial) Tracks();
        float t = Time.time;
        Fade(scorch, t); Fade(tracks, t);
    }

    static void Fade(Queue<Mark> q, float t)
    {
        foreach (var k in q)
        {
            float a = (t - k.t0) / k.life;
            k.p.fadeFactor = a < 0.6f ? k.alpha : k.alpha * Mathf.Clamp01(1f - (a - 0.6f) / 0.4f);
            if (k.p.enabled != a < 1f) k.p.enabled = a < 1f;
        }
    }

    void Tracks()
    {
        foreach (var u in game.units)
        {
            if (!u || !u.alive) continue;
            var d = u.def;
            if (!d.isVeh || d.naval || d.air || d.plane || d.@struct || u.velocity.sqrMagnitude < 0.25f) continue;
            Vector3 p = u.Pos;
            if (!lastTrack.TryGetValue(u.id, out var last)) { lastTrack[u.id] = p; continue; }
            Vector3 dv = p - last; dv.y = 0f; float L = dv.magnitude;
            if (L < trackStep) continue;
            lastTrack[u.id] = p;
            if (L > trackStep * 4f) continue;                                // teleported or spawned: start a new chain
            if (DawgsWater.Instance && DawgsWater.Instance.IsWater(p, 0.05f)) continue;
            var k = Take(tracks, maxTracks, trackMaterial, "track");
            float w = Mathf.Clamp(u.radius * 1.5f, 1.5f, 4.2f);
            Vector3 mid = (p + last) * 0.5f;
            k.p.size = new Vector3(w, L * 1.02f, 8f);
            k.p.uvScale = new Vector2(1f, L / (w * 1.6f)); k.p.uvBias = new Vector2(0f, Random.value);
            // projecting straight down, with the decal's up (its y) along the way it drove
            k.p.transform.SetPositionAndRotation(new Vector3(mid.x, Ground(mid), mid.z), Quaternion.LookRotation(Vector3.down, dv / L));
            k.t0 = Time.time; k.life = trackLife; k.alpha = 1f; k.p.fadeFactor = k.alpha;
        }
        // forget vehicles that are gone
        if (Time.frameCount % 120 == 0)
        {
            gone.Clear();
            foreach (var id in lastTrack.Keys) if (!game.units.Exists(x => x && x.alive && x.id == id)) gone.Add(id);
            foreach (var id in gone) lastTrack.Remove(id);
        }
    }
}

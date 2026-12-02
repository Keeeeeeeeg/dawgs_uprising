// Dawgs Uprising -> Unity: tactical nukes (the web game's ballistic missiles, sim.js BALANCE.missile, 27.28), on top of DawgsGame:
//   Nuke Silo   a Base upgrade of an HQ ($2800, 90 s to build, paused while the base is contested). Built, it makes a tactical
//               nuke every 4 minutes, up to 2 in store. A captured HQ keeps its silo but loses what is in it.
//   launch      at any spot (Q, or the Silo tab's Tactical nuke, then click): the nearest HQ with one ready fires it. Its blast
//               doors swing open, steam pours out and the missile rises out of the shaft for 4.5 s, then flies 5 s plus 1 s
//               every 70 m on a low arc.
//   impact      650 damage at the centre falling to 10% at 13 m, then a fifth of it out to 2.2x that (falling to a third at the
//               rim). It hurts your own troops too (not your buildings or gates); aircraft only if they are parked.
//   the AI      builds a silo after 8 minutes once it can spare the money, and fires at the densest knot of enemies it can find
//               (scored by armour: infantry 1, vehicles 2, heavy armour 3, boats 2, buildings 2) if it is worth it and its own
//               troops are clear of it.
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using Random = UnityEngine.Random;

public partial class DawgsGame
{
    public const float SiloCost = 2800f, SiloTime = 90f, MslDelay = 4.5f, MslEvery = 240f;
    public const int MslMax = 2;
    const float MslAiSiloAfter = 480f, MslDmg = 650f, MslSplash = 13f, MslFlightBase = 5f, MslFlightSpeed = 70f, MslOuterK = 2.2f, MslOuterDmg = 0.2f,
        MslFalloff = 0.9f, MslAiMinScore = 7f, MslAiAim = 0.85f, MslAiJitter = 3f, MslAiEvery = 3f;
    const int MslAiOwnMax = 4, MslAiCandidates = 90;
    public float MissileSplash => MslSplash;

    public class Missile { public int army; public Zone from; public Vector3 s, e; public float t, T, arc; public DawgsMissileVis vis; public bool done; }
    public readonly List<Missile> missiles = new List<Missile>();
    float mslAiT;

    // ---------------------------------------------------------------- the player's (and the AI's) side
    /// why this army can't start a Nuke Silo at this base (null: it can)
    public string CanSilo(int army, Zone z)
    {
        if (z == null || z.owner != army) return "Not your base.";
        if (z.d.type != "hq") return "Only an HQ can hold a Nuke Silo.";
        if (z.silo) return "Silo already built.";
        if (z.siloUp >= 0f) return "Already under construction.";
        if (z.contested) return "Cannot build while the base is under attack.";
        if (armies[army].money < SiloCost) return $"Need ${SiloCost:0}.";
        return null;
    }
    public bool BuildSilo(int army, Zone z)
    {
        if (CanSilo(army, z) != null) return false;
        armies[army].money -= SiloCost; z.siloUp = 0f;
        if (z.siloVis) z.siloVis.Refresh();
        return true;
    }
    public int MissileStock(int army) { int n = 0; foreach (var z in zones) if (z.owner == army && z.silo) n += z.msl; return n; }
    public bool HasSilo(int army) => zones.Any(z => z.owner == army && z.silo);
    /// seconds until the next nuke is ready at any of this army's silos (-1: every silo full, or none)
    public float MissileNext(int army)
    {
        float t = -1f;
        foreach (var z in zones) if (z.owner == army && z.silo && z.msl < MslMax) { float r = MslEvery - z.mslT; if (t < 0f || r < t) t = r; }
        return t;
    }

    /// fire a tactical nuke at a spot: null when it is on its way, else why not
    public string LaunchMissile(int army, Vector3 at)
    {
        Zone hq = null; float bd = 1e9f;
        foreach (var z in zones) if (z.owner == army && z.silo && z.msl > 0) { float d = Flat(z.pos, at); if (d < bd) { bd = d; hq = z; } }
        if (hq == null) return HasSilo(army) ? "No tactical nuke ready yet." : "No Nuke Silo. Build one at your HQ (Recruit, Silo tab).";
        hq.msl--;
        at.y = Mathf.Max(WaterLevel, GroundY(at));
        var s = hq.siloAt + Vector3.up * 2f;
        var M = new Missile { army = army, from = hq, s = s, e = at, t = -MslDelay, T = MslFlightBase + bd / MslFlightSpeed, arc = Mathf.Max(20f, bd * 0.2f) };
        missiles.Add(M);
        if (hq.siloVis) hq.siloVis.Launch();
        if (army != player)
        {
            var near = zones.FirstOrDefault(q => Flat(q.pos, at) < q.r + MslSplash);
            if ((near != null && near.owner == player) || units.Any(u => u.alive && u.army == player && Flat(u.Pos, at) < MslSplash))
            { Msg($"{armies[army].name} launched a tactical nuke at your forces{(near != null ? " near " + near.name : "")}!", player, true); Toast("Incoming tactical nuke!", true); Fx.Alert("siren", 0.7f, 8f); }
        }
        return null;
    }

    /// where a missile is on its arc (slow off the pad, building speed)
    public static Vector3 MissilePos(Missile m, float t)
    {
        float k0 = Mathf.Clamp01(t / m.T), k = Mathf.Pow(k0, 1.55f);
        return Vector3.Lerp(m.s, m.e, k) + Vector3.up * Mathf.Sin(k * Mathf.PI) * m.arc;
    }

    // ---------------------------------------------------------------- setup and every frame
    /// the harbours' freighters and quay cranes (DawgsCranes): scenery, nothing in the battle depends on them
    void SetupCranes()
    {
        var T = R.D.transit; if (T == null || ((T.quays == null || T.quays.Length == 0) && (T.lanes == null || T.lanes.Length == 0))) return;
        var c = new GameObject("Harbour traffic").AddComponent<DawgsCranes>(); c.transform.SetParent(portsRoot, false); c.Init(this, T);
    }

    void SetupSilos()
    {
        missiles.Clear();
        foreach (var z in zones)
        {
            z.silo = false; z.siloUp = -1f; z.msl = 0; z.mslT = 0f;
            if (z.d.type != "hq") continue;
            z.siloAt = z.d.silo != null && z.d.silo.Length >= 2 ? V(z.d.silo[0], z.d.silo[1]) : z.pos + new Vector3(Mathf.Cos(z.d.gate + Mathf.PI * 0.75f), 0f, -Mathf.Sin(z.d.gate + Mathf.PI * 0.75f)) * z.r * 0.52f;
            z.siloAt.y = z.pos.y;
            z.siloVis = new GameObject("Nuke silo " + z.name).AddComponent<DawgsSiloVis>();
            z.siloVis.transform.SetParent(portsRoot, false); z.siloVis.Init(this, z);
        }
        mslAiT = MslAiEvery;
    }

    void MissilesTick(float dt)
    {
        foreach (var z in zones)
        {
            if (z.d.type != "hq" || z.owner < 0) continue;
            if (z.siloUp >= 0f && !z.contested)
            {
                z.siloUp += dt;
                if (z.siloUp >= SiloTime)
                {
                    z.silo = true; z.siloUp = -1f; z.mslT = 0f;
                    if (z.siloVis) z.siloVis.Refresh();
                    if (z.owner == player) Msg($"{z.name}: Nuke Silo complete. First nuke in {Mathf.RoundToInt(MslEvery / 60f)} min.", player);
                }
            }
            if (!z.silo) continue;
            if (z.msl >= MslMax) { z.mslT = 0f; continue; }
            z.mslT += dt; if (z.mslT < MslEvery) continue;
            z.mslT -= MslEvery; z.msl++;
            if (z.owner == player) { Msg($"Tactical nuke ready at {z.name}", player); Toast("Tactical nuke ready (Q)"); }
        }
        for (int i = missiles.Count - 1; i >= 0; i--)
        {
            var M = missiles[i]; M.t += dt;
            if (M.t >= 0f && !M.vis) { M.vis = new GameObject("Tactical nuke").AddComponent<DawgsMissileVis>(); M.vis.transform.SetParent(portsRoot, false); M.vis.Init(this, M); }
            if (M.t < M.T) continue;
            MissileImpact(M); M.done = true; missiles.RemoveAt(i);
        }
        if (enemyAI) { mslAiT -= dt; if (mslAiT <= 0f) { mslAiT = MslAiEvery; foreach (var A in armies) if (A.id != player && A.alive && !A.locals) AiMissiles(A.id); } }
    }

    /// a captured HQ keeps its silo but not what was in it (or a silo half built)
    void SiloOwnerChanged(Zone z)
    {
        z.msl = 0; z.mslT = 0f; z.siloUp = -1f;
        if (z.siloVis) z.siloVis.Refresh();
    }

    void MissileImpact(Missile M)
    {
        Vector3 at = M.e; float R0 = MslSplash, R2 = R0 * MslOuterK;
        foreach (var o in units.ToList())
        {
            if (!o.alive || o.Hidden) continue;
            float d = new Vector2(o.Pos.x - at.x, o.Pos.z - at.z).magnitude; if (d > R2) continue;
            bool foe = o.army != M.army;
            if (!foe && (o.structure)) continue;                         // your own buildings and gates are spared; your troops are not
            float k;
            if (d <= R0)
            {
                if (o.Flier && !(o.def.plane && o.landed)) continue;     // aircraft only on the ground
                k = 1f - MslFalloff * d / R0;
            }
            else
            {
                if (o.Flier) continue;
                k = MslOuterDmg * (1f - 0.67f * (d - R0) / Mathf.Max(1f, R2 - R0));
            }
            bool was = o.alive;
            Damage(o, R.Hit("missile", MslDmg, o.def) * k, null);
            if (was && !o.alive && foe) armies[M.army].kills++;
        }
        // the blast: a white flash, a fireball, a rolling ring of fire and a column of smoke
        DawgsNukeFx.Detonate(this, at, R0);
        Fx.Play("boom", at, 1f); Fx.Play("artyhit", at, 1f);
        if (DawgsDecals.Instance) DawgsDecals.Instance.Scorch(at, R0 * 1.6f, true);
    }

    // ---------------------------------------------------------------- the AI
    void AiMissiles(int army)
    {
        var A = armies[army];
        if (time > MslAiSiloAfter && A.money > SiloCost + 400f && Random.value < 0.05f)
        {
            var hq = zones.FirstOrDefault(q => q.owner == army && q.d.type == "hq" && CanSilo(army, q) == null);
            if (hq != null) BuildSilo(army, hq);
        }
        if (MissileStock(army) <= 0) return;
        var t = MissileTarget(army, out float score);
        if (score < MslAiMinScore) return;
        var j = Random.insideUnitCircle * MslAiJitter;
        LaunchMissile(army, t + new Vector3(j.x, 0f, j.y));
    }

    static float MslWeight(DawgsUnit u) =>
        u.structure ? 2f : u.def.naval ? 2f : u.def.armor == "hvy" ? 3f : u.infantry ? 1f : u.def.isVeh ? 2f : 1f;

    /// the juiciest spot for this army's nuke: where the most (and the heaviest) enemies stand together, its own troops clear
    Vector3 MissileTarget(int army, out float best)
    {
        best = 0f; var at = Vector3.zero;
        var foes = units.Where(u => u.alive && !u.Hidden && u.army != army && !IsLocals(u.army) && !u.Flier).ToList();
        if (foes.Count == 0) return at;
        for (int i = foes.Count - 1; i > 0; i--) { int k = Random.Range(0, i + 1); (foes[i], foes[k]) = (foes[k], foes[i]); }
        float r = MslSplash * MslAiAim;
        foreach (var c in foes.Take(MslAiCandidates))
        {
            int own = 0; float s = 0f;
            foreach (var u in units)
            {
                if (!u.alive || u.Hidden || u.Flier || Flat(u.Pos, c.Pos) > r) continue;
                if (u.army == army) own++; else if (!IsLocals(u.army)) s += MslWeight(u);
            }
            if (own > MslAiOwnMax) continue;
            if (s > best) { best = s; at = c.Pos; }
        }
        return at;
    }
}

/// an HQ's Nuke Silo (the wall kit's silo, the web game's walledDecor): rises out of the ground while it is built, then stands
/// with its blast doors shut over the missile. A launch: the doors swing open, steam, the missile climbs out of the shaft.
public class DawgsSiloVis : MonoBehaviour
{
    DawgsGame game; DawgsGame.Zone z;
    Transform body, doorL, doorR, ms; GameObject flame; Material teamMat; Light glow;
    float launchT = -1f;

    public void Init(DawgsGame g, DawgsGame.Zone zone)
    {
        game = g; z = zone;
        transform.SetPositionAndRotation(z.siloAt, Quaternion.Euler(0f, z.d.gate * Mathf.Rad2Deg, 0f));
        body = new GameObject("Silo").transform; body.SetParent(transform, false);
        var vc = DawgsKit.VertexLit();
        if (DawgsKit.Get("silo_body")) DawgsKit.Part(body, "Body", DawgsKit.Get("silo_body"), vc, Vector3.zero, Vector3.one);
        if (DawgsKit.Get("silo_lamp")) DawgsKit.Part(body, "Lamps", DawgsKit.Get("silo_lamp"), vc, Vector3.zero, Vector3.one, false);
        if (DawgsKit.Get("silo_team"))
        {
            teamMat = new Material(vc) { name = "Silo team" }; if (teamMat.HasProperty("_VertexColor")) teamMat.SetFloat("_VertexColor", 0f);
            DawgsKit.Part(body, "Team", DawgsKit.Get("silo_team"), teamMat, Vector3.zero, Vector3.one);
        }
        // the shaft (a dark disc), the two blast doors on their hinges, the missile waiting below
        DawgsKit.Part(body, "Shaft", DawgsKit.Box(), DawgsKit.Flat(new Color(0.03f, 0.03f, 0.035f)), new Vector3(0f, 0.34f, 0f), new Vector3(2.1f, 0.02f, 2.1f), false);
        doorL = Hinge(-1f); doorR = Hinge(1f);
        if (DawgsKit.Get("icbm"))
        {
            ms = DawgsKit.Part(body, "Missile", DawgsKit.Get("icbm"), vc, new Vector3(0f, -5f, 0f), Vector3.one);
            flame = DawgsKit.Part(ms, "Flame", DawgsKit.Quad(), DawgsKit.Glow(), new Vector3(0f, -0.6f, 0f), Vector3.one * 3.2f, false).gameObject;
            flame.SetActive(false); ms.gameObject.SetActive(false);
        }
        var L = new GameObject("Launch glow").AddComponent<Light>(); glow = L; L.transform.SetParent(transform, false); L.transform.localPosition = Vector3.up * 2.5f;
        L.type = LightType.Point; L.color = new Color(1f, 0.7f, 0.4f); L.range = 18f; L.intensity = 0f; L.shadows = LightShadows.None; L.enabled = false;
        Refresh();
    }

    Transform Hinge(float s)
    {
        var h = new GameObject(s < 0 ? "Door hinge L" : "Door hinge R").transform; h.SetParent(body, false); h.localPosition = new Vector3(s * 1.1f, 0.4f, 0f);
        DawgsKit.Part(h, "Door", DawgsKit.Box(), DawgsKit.Flat(new Color(0.34f, 0.35f, 0.33f)), new Vector3(-s * 0.55f, 0f, 0f), new Vector3(1.1f, 0.14f, 2.2f));
        return h;
    }

    public void Refresh()
    {
        bool show = z.silo || z.siloUp >= 0f;
        body.gameObject.SetActive(show);
        if (teamMat) teamMat.SetColor("_BaseColor", z.owner >= 0 ? game.armies[z.owner].color : new Color(0.7f, 0.7f, 0.66f));
    }

    public void Launch() { launchT = 0f; }

    void Update()
    {
        if (!game) return;
        if (z.siloUp >= 0f)
        {   // being built: it rises out of the ground, dust and sparks about it
            float k = Mathf.Clamp01(z.siloUp / DawgsGame.SiloTime);
            body.localScale = new Vector3(1f, Mathf.Max(0.05f, k), 1f);
            if (Random.value < Time.deltaTime * 3f && DawgsExplosions.Instance) DawgsExplosions.Instance.Spawn("s", transform.position + Random.insideUnitSphere.WithY(0.3f) * 2.5f, 2.2f, 0f, 1.4f);
        }
        else if (body.localScale.y != 1f) body.localScale = Vector3.one;
        if (launchT < 0f) return;
        float D = DawgsGame.MslDelay; launchT += Time.deltaTime;
        float open = Mathf.Min(1f, launchT / 1.1f), close = launchT > D + 2.5f ? Mathf.Min(1f, (launchT - D - 2.5f) / 1.5f) : 0f, a = 1.95f * (open - close) * Mathf.Rad2Deg;
        doorL.localRotation = Quaternion.Euler(0f, 0f, a); doorR.localRotation = Quaternion.Euler(0f, 0f, -a);
        // steam pours out of the shaft
        if (launchT > 0.5f && launchT < D + 0.6f && DawgsExplosions.Instance && Random.value < Time.deltaTime * (launchT < 1.6f || launchT > D - 0.6f ? 12f : 5f))
        { var r = Random.insideUnitCircle.normalized * (1.6f + Random.value * 1.4f); DawgsExplosions.Instance.Spawn("s", transform.position + new Vector3(r.x, 0.6f + Random.value * 1.2f, r.y), 3f + Random.value * 2f, 0f, 1.6f); }
        if (ms)
        {
            bool up = launchT > 1f && launchT < D; ms.gameObject.SetActive(up);
            if (up)
            {
                float k = (launchT - 1f) / (D - 1f); ms.localPosition = new Vector3(0f, -5f + k * k * 9f, 0f); flame.SetActive(k > 0.55f);
                var cam = Camera.main; if (cam && flame.activeSelf) { flame.transform.rotation = cam.transform.rotation; flame.transform.localScale = Vector3.one * (2.6f + Random.value * 1.4f); }
            }
        }
        bool lit = launchT > D - 1.5f && launchT < D + 1f; glow.enabled = lit; glow.intensity = lit ? 6f + Random.value * 4f : 0f;
        if (launchT > D + 4.2f) { doorL.localRotation = doorR.localRotation = Quaternion.identity; launchT = -1f; glow.enabled = false; }
    }
}

/// a tactical nuke in flight: a small white missile under a hard, flickering motor flare, a lit exhaust and a long grey trail
public class DawgsMissileVis : MonoBehaviour
{
    DawgsGame game; DawgsGame.Missile M; Transform body, flare; Light L; TrailRenderer trail;

    public void Init(DawgsGame g, DawgsGame.Missile m)
    {
        game = g; M = m;
        body = new GameObject("Missile").transform; body.SetParent(transform, false); body.localScale = Vector3.one * 0.35f;
        if (DawgsKit.Get("icbm")) DawgsKit.Part(body, "Body", DawgsKit.Get("icbm"), DawgsKit.VertexLit(), Vector3.zero, Vector3.one);
        flare = DawgsKit.Part(transform, "Flare", DawgsKit.Quad(), DawgsKit.Glow(), Vector3.zero, Vector3.one * 1.2f, false);
        L = gameObject.AddComponent<Light>(); L.type = LightType.Point; L.color = new Color(1f, 0.78f, 0.5f); L.range = 30f; L.intensity = 4f; L.shadows = LightShadows.None;
        trail = gameObject.AddComponent<TrailRenderer>(); trail.time = 4f; trail.minVertexDistance = 0.8f;
        trail.widthCurve = new AnimationCurve(new Keyframe(0f, 0.45f), new Keyframe(0.15f, 0.9f), new Keyframe(1f, 1.8f));
        trail.colorGradient = new Gradient
        {
            colorKeys = new[] { new GradientColorKey(new Color(1f, 0.8f, 0.5f), 0f), new GradientColorKey(new Color(0.62f, 0.6f, 0.58f), 0.12f), new GradientColorKey(new Color(0.5f, 0.5f, 0.5f), 1f) },
            alphaKeys = new[] { new GradientAlphaKey(0.8f, 0f), new GradientAlphaKey(0.3f, 0.3f), new GradientAlphaKey(0f, 1f) }
        };
        var sm = Shader.Find("Universal Render Pipeline/Particles/Unlit") ?? Shader.Find("Sprites/Default");
        var tm = new Material(sm) { name = "Nuke trail" };
        if (tm.HasProperty("_Surface")) { tm.SetFloat("_Surface", 1f); tm.EnableKeyword("_SURFACE_TYPE_TRANSPARENT"); tm.SetInt("_SrcBlend", (int)UnityEngine.Rendering.BlendMode.SrcAlpha); tm.SetInt("_DstBlend", (int)UnityEngine.Rendering.BlendMode.OneMinusSrcAlpha); tm.SetInt("_ZWrite", 0); tm.renderQueue = 3000; }
        trail.material = tm; trail.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; trail.receiveShadows = false;
        Place();
    }

    void Place()
    {
        var a = DawgsGame.MissilePos(M, M.t); var b = DawgsGame.MissilePos(M, Mathf.Min(M.T, M.t + 0.05f));
        Vector3 dir = b - a; if (dir.sqrMagnitude < 1e-6f) dir = Vector3.up;
        transform.position = a; body.rotation = Quaternion.FromToRotation(Vector3.up, dir.normalized);
        var cam = Camera.main;
        float camD = cam ? Vector3.Distance(cam.transform.position, a) : 60f, fk = 0.55f + Random.value * 0.9f;
        flare.localScale = Vector3.one * (2.5f + camD * 0.04f) * fk; if (cam) flare.rotation = cam.transform.rotation;
        L.intensity = 3.2f * fk;
    }

    void Update()
    {
        if (!game || M.done) { if (trail) { trail.transform.SetParent(null, true); trail.emitting = false; Destroy(trail.gameObject, trail.time); trail = null; } Destroy(gameObject); return; }
        Place();
    }
}

/// the tactical nuke going off: a flash, a fireball, a ring of fire rolling out across the blast, a rising column of smoke
public static class DawgsNukeFx
{
    public static void Detonate(DawgsGame g, Vector3 at, float R)
    {
        var X = DawgsExplosions.Instance;
        var go = new GameObject("Nuke flash"); go.transform.position = at + Vector3.up * 8f;
        var L = go.AddComponent<Light>(); L.type = LightType.Point; L.color = new Color(1f, 0.82f, 0.55f); L.range = R * 9f; L.intensity = 30f; L.shadows = LightShadows.None;
        go.AddComponent<DawgsFadeLight>().life = 2.2f;
        if (X == null) { g.Fx.Blast(at, R * 2f, true); return; }
        X.Spawn("l", at + Vector3.up * 2f, R * 2.6f, 1.6f, 1.6f, 0.4f);
        X.Spawn("l", at + Vector3.up * 6f, R * 2.0f, 1.3f, 1.9f, 0.3f);
        for (int i = 0; i < 10; i++)
        {
            float a = (i + Random.value * 0.6f) / 10f * Mathf.PI * 2f; var o = new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a)) * R * Random.Range(0.6f, 1f);
            X.Spawn("m", at + o + Vector3.up * 1.2f, R * Random.Range(0.75f, 1.05f), 1.1f, Random.Range(1.1f, 1.5f), 0.8f);
        }
        for (int i = 0; i < 7; i++)   // the column: overlapping puffs, thinning as it climbs
            X.Spawn("l", at + new Vector3(Random.Range(-1f, 1f), 7f + i * 4.5f, Random.Range(-1f, 1f)), R * (1.7f - i * 0.12f), 0.2f, 2.4f + i * 0.3f, 0.25f);
    }
}

/// a light that flares and dies away, then removes itself
public class DawgsFadeLight : MonoBehaviour
{
    public float life = 1f; float t, i0; Light L;
    void Start() { L = GetComponent<Light>(); i0 = L ? L.intensity : 0f; }
    void Update() { t += Time.deltaTime; if (L) L.intensity = i0 * Mathf.Max(0f, 1f - t / life) * (1f - t / life); if (t >= life) Destroy(gameObject); }
}

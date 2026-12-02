// Dawgs Uprising -> Unity: the moving parts of a unit model imported from the web game, driven the way js/battle.js
// does it (vkFrame, the helicopter, SPG and zeppelin frames), plus its army paint.
//   SetArmy(colour, flag)   the army colour on every part (one MaterialPropertyBlock each: the materials are shared)
//   Fired(i)                barrel i kicks back and runs out; a rotary gun rolls on one barrel
//   Aim(point) / Deploy(on) the AA mounts elevate onto aircraft, a howitzer raises its gun to lob, spades dig in
//   Wreck(k)                soot creeps over the paint (0 clean .. 1 burnt out)
// Wheels roll and treads scroll from the model's own motion over the ground, rotors and radars turn.
using UnityEngine;

public class DawgsUnitModel : MonoBehaviour
{
    public string key;
    public bool infantry;
    public float modelScale = 0.6f;        // the "model" child's scale (game units per model unit)
    public Renderer[] renderers = new Renderer[0];
    public Renderer[] flagRenderers = new Renderer[0];   // painted with the army's flag (their Base Map)

    [Header("Guns")]
    public Transform[] barrels = new Transform[0];
    public float recoil = 0.1f;
    public bool linkRecoil;
    public Transform spin;                 // rotary barrel cluster (turns about its own x)
    public Transform elev;                 // AA trunnion (z)
    public float elevIdle, elevMin, elevMax = 1.2f, elev0, trunY;
    public Transform gunGroup;             // howitzer cradle (z)
    public float gunStow, gunMin, gunMax = 1.05f;
    public Transform spades;
    public float spadeStow, spadeDeploy, deployTime = 1.4f;
    public Transform radar;
    public Transform[] rotorsY = new Transform[0];   // main rotors, props on a vertical axis
    public Transform[] rotorsZ = new Transform[0];   // tail rotors
    public Transform[] rotorsX = new Transform[0];   // propellers on the fore-aft axis
    public Transform[] samLift = new Transform[0];

    [Header("Running gear")]
    public Transform[] wheels = new Transform[0];    // the spinning group of each rolling wheel
    public float[] wheelR = new float[0];
    public float[] wheelZ = new float[0];            // game z of each wheel (+ = right)
    public Renderer[] treads = new Renderer[0];
    public float[] treadKb = new float[0], treadSide = new float[0], treadHw = new float[0];

    Color team = new Color(0.31f, 0.6f, 0.17f); Texture flag;
    MaterialPropertyBlock mpb;
    float[] bk, treadU; float spinA, spinT, spinW, el, gEl, spadeK, burn;
    Vector3 lastPos; float lastYaw; bool started;
    Vector3 aimPoint; float aimUntil = -1f; bool deployed;
    static readonly int TeamId = Shader.PropertyToID("_TeamColor"), ScrollId = Shader.PropertyToID("_ScrollU"),
        BurnId = Shader.PropertyToID("_Burn"), BaseMapId = Shader.PropertyToID("_BaseMap");

    void Awake()
    {
        bk = new float[barrels.Length]; treadU = new float[treads.Length];
        for (int i = 0; i < treadU.Length; i++) treadU[i] = Random.value;
        el = elevIdle; gEl = gunStow;
        mpb = new MaterialPropertyBlock();
        Apply();
    }

    public void SetArmy(Color teamColour, Texture flagTex)
    {
        team = teamColour; flag = flagTex;
        if (mpb == null) mpb = new MaterialPropertyBlock();
        Apply();
    }

    void Apply()
    {
        if (mpb == null) return;
        foreach (var r in renderers)
        {
            if (!r) continue;
            r.GetPropertyBlock(mpb);
            mpb.SetColor(TeamId, team);
            if (burn > 0f) mpb.SetFloat(BurnId, burn);
            if (flag && System.Array.IndexOf(flagRenderers, r) >= 0) mpb.SetTexture(BaseMapId, flag);
            r.SetPropertyBlock(mpb);
        }
    }

    public void Wreck(float k) { burn = Mathf.Clamp01(k); Apply(); }

    public void Fired(int muzzle)
    {
        if (bk == null || bk.Length == 0) { if (spin) { spinT += Mathf.PI * 2f / 3f; spinW = 1f; } return; }
        if (linkRecoil || barrels.Length == 1) for (int i = 0; i < bk.Length; i++) bk[i] = 1f;
        else bk[Mathf.Abs(muzzle) % bk.Length] = 1f;
        if (spin) { spinT += Mathf.PI * 2f / 3f; spinW = 1f; }
    }

    public void Aim(Vector3 worldPoint) { aimPoint = worldPoint; aimUntil = Time.time + 1.5f; }
    public void Deploy(bool on) { deployed = on; }

    void LateUpdate()
    {
        float dt = Time.deltaTime;
        if (dt <= 0f) return;
        var root = transform;
        Vector3 p = root.position; float yaw = root.eulerAngles.y * Mathf.Deg2Rad;
        if (!started) { lastPos = p; lastYaw = yaw; started = true; }
        Vector3 d = p - lastPos; float dYaw = Mathf.DeltaAngle(lastYaw * Mathf.Rad2Deg, yaw * Mathf.Rad2Deg) * Mathf.Deg2Rad;
        lastPos = p; lastYaw = yaw;
        float k = Mathf.Max(1e-4f, modelScale * root.lossyScale.x);
        float fw = Vector3.Dot(d, root.right) / k, da = -dYaw;   // the web's turn is the other way round
        if (Mathf.Abs(fw) > 5f || Mathf.Abs(da) > 1f) fw = da = 0f;   // a jump, not a drive

        // treads scroll with that side's ground speed; wheels roll
        for (int i = 0; i < treads.Length; i++)
        {
            if (!treads[i]) continue;
            treadU[i] = (treadU[i] + treadKb[i] * (fw + treadSide[i] * treadHw[i] * da)) % 1f;
            treads[i].GetPropertyBlock(mpb); mpb.SetFloat(ScrollId, treadU[i]); mpb.SetColor(TeamId, team); treads[i].SetPropertyBlock(mpb);
        }
        for (int i = 0; i < wheels.Length; i++)
        {
            if (!wheels[i]) continue;
            float r = Mathf.Max(0.05f, wheelR[i]);
            wheels[i].localRotation *= Quaternion.Euler(0f, 0f, -(fw + wheelZ[i] * da) / r * Mathf.Rad2Deg);
        }

        // guns: recoil, the rotary cluster, elevation onto aircraft, a howitzer's lob, spades
        for (int i = 0; i < barrels.Length; i++)
        {
            bk[i] = Mathf.Max(0f, bk[i] - dt * (bk[i] > 0.7f ? 14f : 4f));
            var lp = barrels[i].localPosition; lp.x = -bk[i] * recoil; barrels[i].localPosition = lp;
        }
        if (spin)
        {
            spinW = Mathf.Max(0f, spinW - dt * 0.9f);
            spinA += (spinT - spinA) * Mathf.Min(1f, dt * 14f) + spinW * dt * 3f; spinT = Mathf.Max(spinT, spinA);
            spin.localRotation = Quaternion.Euler(-spinA * Mathf.Rad2Deg, 0f, 0f);
        }
        bool aiming = Time.time < aimUntil;
        if (elev)
        {
            float want = elevIdle;
            if (aiming)
            {
                Vector3 o = elev.position, to = aimPoint - o; float h = new Vector2(to.x, to.z).magnitude;
                if (aimPoint.y - p.y > 6f) want = Mathf.Atan2(to.y, Mathf.Max(1f, h));   // aircraft
            }
            want = Mathf.Clamp(want, elevMin, elevMax);
            el += Mathf.Clamp(want - el, -dt * 1.4f, dt * 1.4f);
            elev.localRotation = Quaternion.Euler(0f, 0f, (el - elev0) * Mathf.Rad2Deg);
        }
        if (gunGroup)
        {
            float th = gunStow;
            if (aiming && deployed)
            {
                float dist = new Vector2(aimPoint.x - p.x, aimPoint.z - p.z).magnitude;
                th = (45f + 17f * Mathf.Clamp01((104f - dist) / 91f)) * Mathf.Deg2Rad;   // howTheta: higher for closer targets
            }
            th = Mathf.Clamp(th, gunMin, gunMax);
            gEl += Mathf.Clamp(th - gEl, -dt * 0.8f, dt * 0.8f);
            gunGroup.localRotation = Quaternion.Euler(0f, 0f, gEl * Mathf.Rad2Deg);
        }
        if (spades)
        {
            float st = dt / Mathf.Max(0.2f, deployTime) * 1.15f;
            spadeK += Mathf.Clamp((deployed ? 1f : 0f) - spadeK, -st, st);
            spades.localRotation = Quaternion.Euler(0f, 0f, -(spadeStow + (spadeDeploy - spadeStow) * spadeK) * Mathf.Rad2Deg);
        }
        if (radar) radar.localRotation *= Quaternion.Euler(0f, -1.6f * dt * Mathf.Rad2Deg, 0f);
        foreach (var t in rotorsY) if (t) t.localRotation *= Quaternion.Euler(0f, 1500f * dt, 0f);
        foreach (var t in rotorsZ) if (t) t.localRotation *= Quaternion.Euler(0f, 0f, 2200f * dt);
        foreach (var t in rotorsX) if (t) t.localRotation *= Quaternion.Euler(900f * dt, 0f, 0f);
    }
}

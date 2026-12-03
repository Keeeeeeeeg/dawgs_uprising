// Dawgs Uprising -> Unity: drives a unit's model, whatever it came from (the web game's own models, imported by
// Dawgs > Import Web Units, or the older Blender rigs in Assets/Dawgs/Rigged).
//   SetMotion(speed, reversing)  infantry: the gait blends walk / run / sprint by speed, the stride timed to the ground so
//                                feet don't skate; vehicles: wheels and treads follow the model's own motion (DawgsUnitModel)
//   Aim(target) / Fire(target)   soldiers raise their weapon (the Aim blend) and twist the upper body onto the target;
//                                Fire kicks the gun back, a vehicle's barrel recoils
//   SetTurret(yaw)               vehicles: the turret sits exactly where the game's own traverse has it
//   SetDeployed(on) / Deploy(on) a gunner who has set up goes down on one knee; a sniper goes prone; spades dig in
//   Alert()                      it was shot at: a soldier at rest flinches (a captured hit reaction) and gets back up
//   Reload(seconds)              the captured reload, when standing
//   Die()                        a captured death fall (the soldier stays where he dropped)
// The turn is applied after the Animator each frame (LateUpdate), on top of whatever clip is playing. Forward is local +x.
//
// Soldiers with nothing to do don't stand like statues: at ease they look around, check their kit, shift their weight,
// each at their own irregular rhythm (the web game's idle clips); left alone long enough they take a knee and keep watch.
using System.Collections.Generic;
using UnityEngine;

public class DawgsUnitRig : MonoBehaviour
{
    public Animator animator;
    public DawgsUnitModel model;
    public Transform aimBone;            // turret, or a soldier's spine
    public Transform kickBone;           // what recoils (older rigs; imported vehicles recoil their barrels)
    public Transform[] muzzles;
    public bool infantry;
    public float strideLength = 0.8f;    // m covered by one Walk cycle (older rigs)
    public float wheelRadius = 0.35f;    // m, for timing the Drive clip (older rigs)
    public float traverseSpeed = 110f;   // deg/s
    public float maxYaw = 180f;          // soldiers twist at most this far from where their legs point
    public float recoilDistance = 0.12f;
    public float holdAim = 2.5f;         // s the gun stays on its last target before coming back to the front
    public bool idleMoves = true;
    public Vector2 fidgetEvery = new Vector2(5f, 13f);
    public Vector2 kneelAfter = new Vector2(26f, 60f);

    [Header("Imported infantry")]
    public float[] gaitSpeed = new float[0];    // m/s each gait clip was captured at (walk, run, sprint), game scale
    public float[] gaitStride = new float[0];   // m per cycle
    public string[] fidgets = { "LookAround", "LookAround", "CheckAmmo", "Stretch", "AdjustGear" };
    public string[] hits = new string[0];
    public string[] deaths = new string[0];
    public bool prone;                          // the sniper team goes prone when it deploys

    float yaw, kick, aimUntil = -99f, alertT = -99f, aimW, hitAt = -99f, fireT;
    bool kneelFire, kneelShooter;
    Vector3 aimPoint; bool aiming;
    int muzzleIndex;
    bool turretDriven; float turretYaw;
    // (27.29) the aim and recoil bones' own pose: a model with no animator (ships) never resets them, so each frame starts again
    // from it rather than turning on top of last frame's turn (ship turrets used to spin round and round while aiming)
    Quaternion aimRest, aimSet; Vector3 kickRest, kickSet; bool aimHas, kickHas;

    enum Rest { Ready, Fidget, Kneel, Prone, Busy, Dead }
    static readonly int SpeedId = Animator.StringToHash("Speed"), DirId = Animator.StringToHash("Dir"), AimId = Animator.StringToHash("Aim");
    static readonly int IdleId = Animator.StringToHash("Idle"), KneelDownId = Animator.StringToHash("KneelDown"),
        KneelIdleId = Animator.StringToHash("KneelIdle"), KneelUpId = Animator.StringToHash("KneelUp"),
        ProneDownId = Animator.StringToHash("ProneDown"), ProneAimId = Animator.StringToHash("ProneAim"), ProneUpId = Animator.StringToHash("ProneUp"),
        ReloadId = Animator.StringToHash("Reload");
    readonly Dictionary<string, float> clipLen = new Dictionary<string, float>();
    Rest rest; float easeT, nextFidget, fidgetEnd, kneelAt, groundSpeed, busyEnd;
    bool hasIdles, hasKneel, hasDir, hasAim, deployedKneel, deployedAny, ready; string lastFidget;

    public bool Kneeling => rest == Rest.Kneel;
    public bool Imported => gaitSpeed != null && gaitSpeed.Length > 0;

    public Vector3 MuzzlePosition
    {
        get
        {
            if (muzzles != null && muzzles.Length > 0)
            {
                var m = muzzles[muzzleIndex % muzzles.Length];
                if (m) return m.position;
            }
            return transform.position + transform.up * (infantry ? 0.6f : 1.5f);
        }
    }

    void Awake()
    {
        if (animator) animator.cullingMode = AnimatorCullingMode.AlwaysAnimate;
        if (muzzles != null && muzzles.Length > 0) muzzleIndex = Random.Range(0, muzzles.Length);
        if (!model) model = GetComponent<DawgsUnitModel>();
        kneelShooter = Random.value < 0.67f;
    }

    void Prepare()
    {
        ready = true;
        if (!animator || !animator.runtimeAnimatorController) return;
        foreach (var c in animator.runtimeAnimatorController.animationClips) if (c) clipLen[c.name] = c.length;
        foreach (var p in animator.parameters) { if (p.nameHash == DirId) hasDir = true; if (p.nameHash == AimId) hasAim = true; }
        hasKneel = infantry && animator.HasState(0, KneelDownId) && animator.HasState(0, KneelIdleId) && animator.HasState(0, KneelUpId);
        hasIdles = false;
        if (infantry && fidgets != null) foreach (var f in fidgets) if (animator.HasState(0, Animator.StringToHash(f))) { hasIdles = true; break; }
        Schedule();
        nextFidget = Time.time + Random.Range(1.5f, fidgetEvery.y);
        if (animator) animator.Play(IdleId, 0, Random.value);   // not all in step
    }

    float StateLen(string n) => clipLen.TryGetValue(n, out var l) ? l : 1f;

    public void SetMotion(float speed) { SetMotion(speed, false); }
    public void SetMotion(float speed, bool reversing)
    {
        groundSpeed = speed;
        if (!animator || !animator.isActiveAndEnabled || rest == Rest.Dead) return;
        if (!ready) Prepare();
        animator.SetFloat(SpeedId, speed);
        if (hasDir) animator.SetFloat(DirId, reversing ? -1f : 1f);
        if (Imported)
        {
            if (speed > 0.2f)
            {   // the 1D blend's weights over the gait speeds; playback so one cycle covers the blended stride
                int n = gaitSpeed.Length; float stride, dur;
                if (speed <= gaitSpeed[0]) { stride = gaitStride[0]; dur = gaitStride[0] / gaitSpeed[0]; }
                else if (speed >= gaitSpeed[n - 1]) { stride = gaitStride[n - 1]; dur = gaitStride[n - 1] / gaitSpeed[n - 1]; }
                else
                {
                    int i = 0; while (i < n - 2 && speed > gaitSpeed[i + 1]) i++;
                    float w = (speed - gaitSpeed[i]) / Mathf.Max(1e-3f, gaitSpeed[i + 1] - gaitSpeed[i]);
                    stride = Mathf.Lerp(gaitStride[i], gaitStride[i + 1], w);
                    dur = Mathf.Lerp(gaitStride[i] / gaitSpeed[i], gaitStride[i + 1] / gaitSpeed[i + 1], w);
                }
                animator.speed = Mathf.Clamp(speed / Mathf.Max(0.05f, stride) * dur, 0.3f, 3f);
            }
            else animator.speed = 1f;
            return;
        }
        float cycle = infantry ? strideLength : 2f * Mathf.PI * Mathf.Max(0.05f, wheelRadius);
        animator.speed = speed > 0.2f ? Mathf.Clamp(speed / cycle, 0.3f, 6f) : 1f;
    }

    /// keep the gun on this point (called while a target is in range)
    public void Aim(Vector3 target)
    {
        aimPoint = target; aiming = true; aimUntil = Mathf.Max(aimUntil, Time.time + 1.2f);
        if (model) model.Aim(target);
    }

    public void Fire(Vector3 target)
    {
        aimPoint = target; aiming = true; aimUntil = Time.time + holdAim; kick = 1f;
        if (model) { model.Aim(target); model.Fired(muzzleIndex); }
        if (muzzles != null && muzzles.Length > 1) muzzleIndex = (muzzleIndex + 1) % muzzles.Length;   // twin guns take turns
    }

    public void SetTurret(float relativeYawDeg) { turretDriven = true; turretYaw = relativeYawDeg; }

    public void SetDeployed(bool on) { deployedKneel = on; }
    public void Deploy(bool on) { deployedAny = on; if (model) model.Deploy(on); }
    public void Alert()
    {
        alertT = Time.time;
        if (!infantry || !animator || !animator.isActiveAndEnabled || hits == null || hits.Length == 0) return;
        if (rest == Rest.Dead || rest == Rest.Prone || rest == Rest.Kneel || groundSpeed > 0.4f || Time.time - hitAt < 1.5f || Random.value > 0.45f) return;
        hitAt = Time.time;
        string h = hits[Random.Range(0, hits.Length)];
        animator.speed = 1f;
        animator.CrossFadeInFixedTime(h, 0.08f, 0, 0f);
        rest = Rest.Busy; busyEnd = Time.time + StateLen(h) * 0.9f;
    }

    public void Reload(float seconds)
    {
        if (!infantry || !animator || !animator.isActiveAndEnabled || rest == Rest.Dead || rest == Rest.Prone || groundSpeed > 0.4f) return;
        if (!ready) Prepare();
        if (!animator.HasState(0, ReloadId)) return;
        animator.CrossFadeInFixedTime(ReloadId, 0.12f, 0, 0f);
        rest = Rest.Busy; busyEnd = Time.time + Mathf.Min(StateLen("Reload"), Mathf.Max(0.6f, seconds));
    }

    /// a captured fall; false if the model has none (the caller topples it instead)
    public bool Die()
    {
        if (!infantry || !animator || deaths == null || deaths.Length == 0) return false;
        if (!ready) Prepare();
        rest = Rest.Dead; aiming = false; kick = 0f; yaw = 0f;
        animator.speed = Random.Range(0.85f, 1.15f);
        animator.CrossFadeInFixedTime(deaths[Random.Range(0, deaths.Length)], 0.1f, 0, 0f);
        return true;
    }

    // ---------------------------------------------------------------- at ease
    void Schedule()
    {
        easeT = 0f; kneelAt = Random.Range(kneelAfter.x, kneelAfter.y);
        nextFidget = Time.time + Random.Range(2.5f, fidgetEvery.y);
    }

    void Update()
    {
        if (!animator || !animator.isActiveAndEnabled) return;
        if (!ready) Prepare();
        float now = Time.time, dt = Time.deltaTime;
        if (rest == Rest.Dead) return;
        if (hasAim)
        {
            bool aimNow = aiming && now < aimUntil;
            aimW = Mathf.MoveTowards(aimW, aimNow ? 1f : 0f, dt * (aimNow ? 5f : 2f));
            animator.SetFloat(AimId, aimW);
        }
        bool moving = groundSpeed > 0.2f;
        if (rest == Rest.Busy)
        {
            if (moving || now >= busyEnd) { rest = Rest.Ready; Schedule(); if (!moving) animator.CrossFadeInFixedTime(IdleId, 0.2f, 0, 0f); }
            return;
        }
        if (prone)
        {   // the sniper: prone while deployed, back up when it packs up
            if (deployedAny && rest != Rest.Prone && !moving) { rest = Rest.Prone; animator.speed = 1f; animator.CrossFadeInFixedTime(ProneDownId, 0.15f, 0, 0f); return; }
            if (rest == Rest.Prone)
            {
                if (!deployedAny || moving) { rest = Rest.Ready; Schedule(); animator.CrossFadeInFixedTime(ProneUpId, 0.12f, 0, 0f); }
                return;
            }
        }
        if (!hasKneel) return;
        if (deployedKneel && !moving)
        {
            if (rest != Rest.Kneel) Kneel();
            easeT = 0f; return;
        }
        bool alert = now < aimUntil + 1.5f || now - alertT < 4f;
        bool aimingNow = aiming && now < aimUntil;
        // sustained fire from a standstill: two men in three take a knee to shoot (the web game's skinTick)
        fireT = aimingNow && !moving ? fireT + dt : Mathf.Max(0f, fireT - dt * 2f);
        if (Imported && rest == Rest.Ready && fireT > 3.2f && kneelShooter && hasAim) { kneelFire = true; Kneel(); return; }
        switch (rest)
        {
            case Rest.Ready:
                if (moving || alert || !idleMoves || !hasIdles) { easeT = 0f; if (nextFidget < now + 2f) nextFidget = now + Random.Range(2f, fidgetEvery.x); break; }
                easeT += dt;
                if (easeT >= kneelAt) Kneel();
                else if (now >= nextFidget) Fidget();
                break;
            case Rest.Fidget:
                easeT += dt;
                if (moving) { rest = Rest.Ready; Schedule(); }
                else if (alert) { animator.CrossFadeInFixedTime(IdleId, 0.18f, 0, 0f); rest = Rest.Ready; Schedule(); }
                else if (now >= fidgetEnd) { rest = Rest.Ready; nextFidget = now + Random.Range(fidgetEvery.x, fidgetEvery.y); }
                break;
            case Rest.Kneel:
                if (moving) { rest = Rest.Ready; Schedule(); kneelFire = false; }
                else if (kneelFire) { if (!aimingNow && now > aimUntil + 2f) { kneelFire = false; Stand(); } }
                else if (alert) Stand();
                break;
        }
    }

    void Fidget()
    {
        string pick = null;
        for (int i = 0; i < 6 && pick == null; i++)
        {
            string n = fidgets[Random.Range(0, fidgets.Length)];
            if (n != lastFidget && animator.HasState(0, Animator.StringToHash(n))) pick = n;
        }
        if (pick == null) { nextFidget = Time.time + fidgetEvery.y; return; }
        lastFidget = pick; rest = Rest.Fidget;
        animator.CrossFadeInFixedTime(pick, 0.25f, 0, 0f);
        fidgetEnd = Time.time + StateLen(pick) - 0.05f;
    }

    void Kneel() { rest = Rest.Kneel; animator.speed = 1f; animator.CrossFadeInFixedTime(KneelDownId, 0.15f, 0, 0f); }

    void Stand()
    {
        rest = Rest.Ready; Schedule();
        var st = animator.IsInTransition(0) ? animator.GetNextAnimatorStateInfo(0) : animator.GetCurrentAnimatorStateInfo(0);
        if (st.shortNameHash == KneelIdleId) animator.CrossFadeInFixedTime(KneelUpId, 0.12f, 0, 0f);
        else if (st.shortNameHash == KneelDownId)
        {
            float k = Mathf.Clamp01(st.normalizedTime);
            if (k < 0.3f) animator.CrossFadeInFixedTime(IdleId, 0.25f, 0, 0f);
            else animator.CrossFadeInFixedTime(KneelUpId, 0.12f, 0, (1f - k) * StateLen("KneelUp"));
        }
    }

    // ---------------------------------------------------------------- aim and recoil, on top of the clip
    void LateUpdate()
    {
        float dt = Time.deltaTime;
        if (rest == Rest.Dead) return;
        if (aiming && Time.time > aimUntil) aiming = false;
        if (turretDriven) yaw = turretYaw;
        else
        {
            float want = 0f;
            if (aiming && aimBone)
            {
                Vector3 d = Vector3.ProjectOnPlane(aimPoint - aimBone.position, transform.up);
                if (d.sqrMagnitude > 0.01f) want = Mathf.Clamp(Vector3.SignedAngle(transform.right, d, transform.up), -maxYaw, maxYaw);
            }
            yaw = Mathf.MoveTowardsAngle(yaw, want, traverseSpeed * dt);
        }
        if (aimBone)
        {
            if (aimHas && aimBone.localRotation == aimSet) aimBone.localRotation = aimRest;   // nothing posed it this frame: undo last frame's turn
            aimRest = aimBone.localRotation;
            if (Mathf.Abs(yaw) > 0.01f) aimBone.rotation = Quaternion.AngleAxis(yaw, transform.up) * aimBone.rotation;
            aimSet = aimBone.localRotation; aimHas = true;
        }
        kick = Mathf.MoveTowards(kick, 0f, dt * 7f);
        if (kickBone)
        {
            if (kickHas && kickBone.localPosition == kickSet) kickBone.localPosition = kickRest;
            kickRest = kickBone.localPosition;
            if (kick > 0f && recoilDistance > 0f)
            {
                Vector3 f = MuzzlePosition - kickBone.position; f = f.sqrMagnitude > 1e-4f ? f.normalized : transform.right;
                kickBone.position -= f * (kick * kick) * recoilDistance;
            }
            kickSet = kickBone.localPosition; kickHas = true;
        }
    }
}

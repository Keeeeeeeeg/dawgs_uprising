// Dawgs Uprising -> Unity: camera-dependent post-processing. Zoomed in close, the background past the action softens
// (a gentle depth of field, like a tilt-shift photo of a model battlefield); pulled back to the usual RTS height it is
// off, so nothing on the map is ever blurred when you need to read it. Sits on the global Volume's object.
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

[RequireComponent(typeof(Volume))]
public class DawgsPostFx : MonoBehaviour
{
    public float dofBelow = 75f;      // camera distance under which the far blur fades in
    public float dofFull = 40f;       // ... and is at full strength
    public float maxBlur = 1.1f;

    DepthOfField dof; DawgsRtsCamera rts;

    void Start()
    {
        var vol = GetComponent<Volume>();
        var prof = vol.profile;                       // a copy for this run, so play never edits the saved profile
        if (!prof.TryGet(out dof)) dof = prof.Add<DepthOfField>(true);
        dof.mode.Override(DepthOfFieldMode.Gaussian);
        dof.highQualitySampling.Override(true);
        dof.active = false;
        rts = FindFirstObjectByType<DawgsRtsCamera>();
    }

    void LateUpdate()
    {
        if (dof == null) return;
        if (!rts) { rts = FindFirstObjectByType<DawgsRtsCamera>(); if (!rts) return; }
        float d = rts.distance;
        float k = Mathf.Clamp01((dofBelow - d) / Mathf.Max(1f, dofBelow - dofFull));
        dof.active = k > 0.01f;
        if (!dof.active) return;
        // the focus is the ground under the middle of the screen: start blurring a little past it
        // (fading in by pulling the blur in from far away, since the blur itself can't go below half a pixel)
        dof.gaussianStart.Override(d * (1.35f + (1f - k) * 5f));
        dof.gaussianEnd.Override(d * (3.2f + (1f - k) * 8f));
        dof.gaussianMaxRadius.Override(Mathf.Lerp(0.6f, maxBlur, k));
    }
}

// Dawgs Uprising -> Unity: the browser game's ambience bed (menus.js AMBF): looping wind and daytime birds under the
// battle, with gusts now and then, heard flat (not in the world) and scaled by the Unit sounds volume. The browser fades
// each loop by what is on screen (sea, river, rain, towns); this slice keeps a calm daytime mix and exposes the levels.
using UnityEngine;

public class DawgsAmbience : MonoBehaviour
{
    public AudioClip wind, birds, gust;
    [Range(0, 1)] public float windLevel = 0.22f, birdsLevel = 0.12f, gustLevel = 0.18f;
    public Vector2 gustEvery = new Vector2(18f, 45f);
    AudioSource a, b, g; float nextGust;

    AudioSource Loop(string n, AudioClip c)
    {
        var s = new GameObject(n).AddComponent<AudioSource>(); s.transform.SetParent(transform, false);
        s.clip = c; s.loop = true; s.spatialBlend = 0f; s.playOnAwake = false;
        if (c) { s.time = Random.Range(0f, c.length * 0.9f); s.Play(); }
        return s;
    }

    void Start()
    {
        a = Loop("wind", wind); b = Loop("birds", birds);
        g = new GameObject("gusts").AddComponent<AudioSource>(); g.transform.SetParent(transform, false); g.spatialBlend = 0f; g.playOnAwake = false;
        nextGust = Time.time + Random.Range(gustEvery.x, gustEvery.y);
        Apply(); DawgsAudio.Changed += Apply;
    }
    void OnDestroy() { DawgsAudio.Changed -= Apply; }
    void Apply()
    {
        float k = DawgsAudio.UnitGain * DawgsAudio.DefaultUnits;
        if (a) a.volume = Mathf.Clamp01(windLevel * k * 1.6f);
        if (b) b.volume = Mathf.Clamp01(birdsLevel * k * 1.6f);
    }
    void Update()
    {
        if (!gust || Time.time < nextGust) return;
        nextGust = Time.time + Random.Range(gustEvery.x, gustEvery.y);
        g.PlayOneShot(gust, Mathf.Clamp01(gustLevel * DawgsAudio.UnitGain * DawgsAudio.DefaultUnits * 1.6f));
    }
}

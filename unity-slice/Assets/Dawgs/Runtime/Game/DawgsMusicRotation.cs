// Dawgs Uprising -> Unity: the browser game's music rotation (menus.js `tracks`): the main theme first, then the
// built-in tracks in order, each handing over to the next when it ends. Sits next to the scene's Music AudioSource;
// DawgsGame still owns its volume (DawgsAudio music slider and Shift+M mute) and the HUD's now-playing name.
using System;
using System.Collections.Generic;
using UnityEngine;

[RequireComponent(typeof(AudioSource))]
public class DawgsMusicRotation : MonoBehaviour
{
    [Serializable] public class Track { public string id, name; public AudioClip clip; }
    public List<Track> tracks = new List<Track>();
    public bool shuffle;
    public float gap = 1.8f;           // the browser waits ~1.8 s between tracks
    AudioSource src; int cur = -1; float waitUntil = -1f;

    public string CurrentName => cur >= 0 && cur < tracks.Count ? tracks[cur].name : "";

    void Awake()
    {
        src = GetComponent<AudioSource>(); src.loop = false; src.playOnAwake = false;
        tracks.RemoveAll(t => t == null || !t.clip);
        if (tracks.Count == 0) return;
        cur = src.clip ? Mathf.Max(0, tracks.FindIndex(t => t.clip == src.clip)) : 0;
        src.clip = tracks[cur].clip; src.Play();
    }

    public void Next()
    {
        if (tracks.Count == 0) return;
        cur = shuffle && tracks.Count > 1 ? (cur + UnityEngine.Random.Range(1, tracks.Count)) % tracks.Count : (cur + 1) % tracks.Count;
        src.clip = tracks[cur].clip; src.Play(); waitUntil = -1f;
    }

    public void Previous()
    {
        if (tracks.Count == 0) return;
        cur = (cur - 1 + tracks.Count) % tracks.Count;
        src.clip = tracks[cur].clip; src.Play(); waitUntil = -1f;
    }

    void Update()
    {
        if (tracks.Count == 0 || src.isPlaying || !Application.isFocused) return;
        if (src.time > 0f && src.time < src.clip.length - 0.1f) return;   // paused, not finished
        if (waitUntil < 0f) { waitUntil = Time.unscaledTime + gap; return; }
        if (Time.unscaledTime >= waitUntil) Next();
    }
}

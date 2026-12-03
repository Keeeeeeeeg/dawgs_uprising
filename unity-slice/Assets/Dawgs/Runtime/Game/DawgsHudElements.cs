// Dawgs Uprising -> Unity: custom UI Toolkit elements for the HUD, drawn with Painter2D where USS can't reach:
//   DawgsPanel    the game's chamfered instrument panel (clip-path corners cut top-left and bottom-right)
//   DawgsIcon     the order glyphs on the command card (fight, halt, guard, stances ...)
//   DawgsFlag     an army's swatch in the Armies list
//   DawgsMinimap  the map picture with zones, units, pings and the camera's view, click / drag to jump
//   DawgsSlider   the settings sliders (the game's range inputs in its militia green)
using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

public class DawgsPanel : VisualElement
{
    public Color fill = new Color(22 / 255f, 26 / 255f, 17 / 255f, 0.9f);
    public Color line = new Color(0x38 / 255f, 0x42 / 255f, 0x2c / 255f, 1f);
    public float cut = 8f;

    public DawgsPanel() { generateVisualContent += Draw; pickingMode = PickingMode.Position; }

    void Draw(MeshGenerationContext ctx)
    {
        float w = layout.width, h = layout.height; if (w < 2f || h < 2f) return;
        var p = ctx.painter2D;
        p.BeginPath();
        p.MoveTo(new Vector2(cut, 0f)); p.LineTo(new Vector2(w, 0f)); p.LineTo(new Vector2(w, h - cut));
        p.LineTo(new Vector2(w - cut, h)); p.LineTo(new Vector2(0f, h)); p.LineTo(new Vector2(0f, cut)); p.ClosePath();
        p.fillColor = fill; p.Fill();
        p.lineWidth = 1f; p.strokeColor = line; p.Stroke();
    }
}

public class DawgsFlag : VisualElement
{
    public Color color = Color.green;
    public DawgsFlag(Color c) { color = c; generateVisualContent += Draw; pickingMode = PickingMode.Ignore; }
    void Draw(MeshGenerationContext ctx)
    {
        float w = layout.width, h = layout.height; if (w < 2f) return;
        var p = ctx.painter2D;
        // a slanted chip with a dark band, like the game's .chips
        p.BeginPath(); p.MoveTo(new Vector2(4f, 0f)); p.LineTo(new Vector2(w, 0f)); p.LineTo(new Vector2(w - 4f, h)); p.LineTo(new Vector2(0f, h)); p.ClosePath();
        p.fillColor = color; p.Fill();
        p.BeginPath(); p.MoveTo(new Vector2(2.6f, h * 0.38f)); p.LineTo(new Vector2(w - 1.6f, h * 0.38f)); p.LineTo(new Vector2(w - 2.6f, h * 0.62f)); p.LineTo(new Vector2(1.6f, h * 0.62f)); p.ClosePath();
        p.fillColor = new Color(0f, 0f, 0f, 0.3f); p.Fill();
    }
}

public class DawgsIcon : VisualElement
{
    public enum Kind { Fight, Halt, Guard, Aggressive, Hold, ReturnFire, Flag, Unload, Walls, Silo, Nuke, Build, Upgrade, Demolish, Drill, Hospital, Rally, Fort, Patrol, Ground, Auto, Manual }
    public Kind kind;
    public Color color = new Color(0x7c / 255f, 0xc9 / 255f, 0x4f / 255f);
    public DawgsIcon(Kind k) { kind = k; generateVisualContent += Draw; pickingMode = PickingMode.Ignore; AddToClassList("cb-ic"); }
    public void SetColor(Color c) { if (c != color) { color = c; MarkDirtyRepaint(); } }

    void Draw(MeshGenerationContext ctx)
    {
        float w = layout.width, h = layout.height; if (w < 2f) return;
        var p = ctx.painter2D; p.fillColor = color; p.strokeColor = color; p.lineWidth = 2f; p.lineJoin = LineJoin.Miter;
        float cx = w * 0.5f, cy = h * 0.5f, s = Mathf.Min(w, h) * 0.5f;
        Vector2 V(float x, float y) => new Vector2(cx + x * s, cy + y * s);
        switch (kind)
        {
            case Kind.Fight:   // ▶>
                p.BeginPath(); p.MoveTo(V(-1.3f, -0.8f)); p.LineTo(V(-0.2f, 0f)); p.LineTo(V(-1.3f, 0.8f)); p.ClosePath(); p.Fill();
                p.BeginPath(); p.MoveTo(V(0.2f, -0.8f)); p.LineTo(V(1.2f, 0f)); p.LineTo(V(0.2f, 0.8f)); p.Stroke();
                break;
            case Kind.Halt:
                p.BeginPath(); p.MoveTo(V(-0.7f, -0.7f)); p.LineTo(V(0.7f, -0.7f)); p.LineTo(V(0.7f, 0.7f)); p.LineTo(V(-0.7f, 0.7f)); p.ClosePath(); p.Fill();
                break;
            case Kind.Guard:
            case Kind.Hold:
                p.BeginPath(); p.MoveTo(V(-0.85f, -0.85f)); p.LineTo(V(0.85f, -0.85f)); p.LineTo(V(0.85f, 0.05f));
                p.BezierCurveTo(V(0.85f, 0.55f), V(0.3f, 0.8f), V(0f, 0.95f)); p.BezierCurveTo(V(-0.3f, 0.8f), V(-0.85f, 0.55f), V(-0.85f, 0.05f)); p.ClosePath(); p.Fill();
                if (kind == Kind.Guard)
                {   // a light check through the shield
                    p.strokeColor = new Color(0.08f, 0.1f, 0.06f, 0.85f); p.lineWidth = 1.6f;
                    p.BeginPath(); p.MoveTo(V(-0.4f, 0f)); p.LineTo(V(-0.05f, 0.35f)); p.LineTo(V(0.45f, -0.35f)); p.Stroke();
                }
                break;
            case Kind.Aggressive:
                p.BeginPath(); p.MoveTo(V(0f, -0.95f)); p.LineTo(V(1.25f, 0f)); p.LineTo(V(0f, 0.95f)); p.LineTo(V(-1.25f, 0f)); p.ClosePath(); p.Stroke();
                p.BeginPath(); p.MoveTo(V(0f, -0.35f)); p.LineTo(V(0.5f, 0f)); p.LineTo(V(0f, 0.35f)); p.LineTo(V(-0.5f, 0f)); p.ClosePath(); p.Fill();
                break;
            case Kind.ReturnFire:
                p.BeginPath(); p.Arc(V(0f, 0.1f), s * 0.75f, Angle.Degrees(200f), Angle.Degrees(-20f), ArcDirection.Clockwise); p.Stroke();
                p.BeginPath(); p.MoveTo(V(-1.25f, -0.1f)); p.LineTo(V(-0.75f, 0.45f)); p.LineTo(V(-0.25f, -0.1f)); p.ClosePath(); p.Fill();
                break;
            case Kind.Flag:
            case Kind.Unload:
                p.BeginPath(); p.MoveTo(V(-0.7f, -0.95f)); p.LineTo(V(-0.55f, -0.95f)); p.LineTo(V(-0.55f, 0.95f)); p.LineTo(V(-0.7f, 0.95f)); p.ClosePath(); p.Fill();
                p.BeginPath(); p.MoveTo(V(-0.55f, -0.9f)); p.LineTo(V(0.9f, -0.9f)); p.LineTo(V(0.45f, -0.5f)); p.LineTo(V(0.9f, -0.1f)); p.LineTo(V(-0.55f, -0.1f)); p.ClosePath(); p.Fill();
                break;
            case Kind.Walls:
                p.BeginPath();
                p.MoveTo(V(-1.2f, 0.9f)); p.LineTo(V(-1.2f, -0.7f)); p.LineTo(V(-0.85f, -0.7f)); p.LineTo(V(-0.85f, -0.35f)); p.LineTo(V(-0.45f, -0.35f)); p.LineTo(V(-0.45f, -0.7f));
                p.LineTo(V(-0.1f, -0.7f)); p.LineTo(V(-0.1f, -0.35f)); p.LineTo(V(0.3f, -0.35f)); p.LineTo(V(0.3f, -0.7f)); p.LineTo(V(0.65f, -0.7f)); p.LineTo(V(0.65f, -0.35f));
                p.LineTo(V(1.0f, -0.35f)); p.LineTo(V(1.0f, -0.7f)); p.LineTo(V(1.2f, -0.7f)); p.LineTo(V(1.2f, 0.9f)); p.ClosePath(); p.Fill();
                break;
            case Kind.Silo:   // the radiation trefoil
            case Kind.Nuke:
                for (int k = 0; k < 3; k++)
                {
                    float a0 = -90f + k * 120f - 30f, a1 = a0 + 60f;
                    p.BeginPath(); p.MoveTo(V(0f, 0f)); p.Arc(V(0f, 0f), s * 0.95f, Angle.Degrees(a0), Angle.Degrees(a1)); p.ClosePath(); p.Fill();
                }
                p.fillColor = new Color(0.08f, 0.1f, 0.06f, 0.9f); p.BeginPath(); p.Arc(V(0f, 0f), s * 0.28f, Angle.Degrees(0f), Angle.Degrees(360f)); p.Fill();
                p.fillColor = color; p.BeginPath(); p.Arc(V(0f, 0f), s * 0.17f, Angle.Degrees(0f), Angle.Degrees(360f)); p.Fill();
                if (kind == Kind.Nuke) { p.BeginPath(); p.Arc(V(0f, 0f), s * 1.12f, Angle.Degrees(0f), Angle.Degrees(360f)); p.Stroke(); }
                break;
            case Kind.Build:   // (27.29) a building with a gabled roof
                p.BeginPath(); p.MoveTo(V(-1.1f, 0.9f)); p.LineTo(V(-1.1f, -0.15f)); p.LineTo(V(0f, -0.95f)); p.LineTo(V(1.1f, -0.15f)); p.LineTo(V(1.1f, 0.9f)); p.ClosePath(); p.Fill();
                p.fillColor = new Color(0.08f, 0.1f, 0.06f, 0.85f);
                p.BeginPath(); p.MoveTo(V(-0.3f, 0.9f)); p.LineTo(V(-0.3f, 0.25f)); p.LineTo(V(0.3f, 0.25f)); p.LineTo(V(0.3f, 0.9f)); p.ClosePath(); p.Fill();
                break;
            case Kind.Upgrade:   // two chevrons up
                p.lineWidth = 2.4f;
                p.BeginPath(); p.MoveTo(V(-0.9f, 0.1f)); p.LineTo(V(0f, -0.75f)); p.LineTo(V(0.9f, 0.1f)); p.Stroke();
                p.BeginPath(); p.MoveTo(V(-0.9f, 0.85f)); p.LineTo(V(0f, 0f)); p.LineTo(V(0.9f, 0.85f)); p.Stroke();
                break;
            case Kind.Demolish:   // an X
                p.lineWidth = 2.6f;
                p.BeginPath(); p.MoveTo(V(-0.8f, -0.8f)); p.LineTo(V(0.8f, 0.8f)); p.Stroke();
                p.BeginPath(); p.MoveTo(V(0.8f, -0.8f)); p.LineTo(V(-0.8f, 0.8f)); p.Stroke();
                break;
            case Kind.Drill:   // rank stripes
                for (int k = 0; k < 3; k++)
                {
                    float y = -0.75f + k * 0.6f;
                    p.BeginPath(); p.MoveTo(V(-1f, y + 0.4f)); p.LineTo(V(0f, y - 0.05f)); p.LineTo(V(1f, y + 0.4f)); p.LineTo(V(1f, y + 0.65f)); p.LineTo(V(0f, y + 0.2f)); p.LineTo(V(-1f, y + 0.65f)); p.ClosePath(); p.Fill();
                }
                break;
            case Kind.Hospital:   // a cross
                p.BeginPath(); p.MoveTo(V(-0.3f, -0.95f)); p.LineTo(V(0.3f, -0.95f)); p.LineTo(V(0.3f, -0.3f)); p.LineTo(V(0.95f, -0.3f)); p.LineTo(V(0.95f, 0.3f)); p.LineTo(V(0.3f, 0.3f));
                p.LineTo(V(0.3f, 0.95f)); p.LineTo(V(-0.3f, 0.95f)); p.LineTo(V(-0.3f, 0.3f)); p.LineTo(V(-0.95f, 0.3f)); p.LineTo(V(-0.95f, -0.3f)); p.LineTo(V(-0.3f, -0.3f)); p.ClosePath(); p.Fill();
                break;
            case Kind.Rally:   // a target ring with a pin
                p.BeginPath(); p.Arc(V(0f, 0.2f), s * 0.75f, Angle.Degrees(0f), Angle.Degrees(360f)); p.Stroke();
                p.BeginPath(); p.Arc(V(0f, 0.2f), s * 0.25f, Angle.Degrees(0f), Angle.Degrees(360f)); p.Fill();
                break;
            case Kind.Patrol:   // two arrows, there and back
                p.lineWidth = 2f; p.lineCap = LineCap.Round;
                p.BeginPath(); p.MoveTo(V(-1f, -0.45f)); p.LineTo(V(0.9f, -0.45f)); p.LineTo(V(0.45f, -0.9f)); p.Stroke();
                p.BeginPath(); p.MoveTo(V(1f, 0.45f)); p.LineTo(V(-0.9f, 0.45f)); p.LineTo(V(-0.45f, 0.9f)); p.Stroke();
                break;
            case Kind.Ground:   // cross-hairs on a spot
                p.lineWidth = 1.8f;
                p.BeginPath(); p.Arc(V(0f, 0f), s * 0.6f, Angle.Degrees(0f), Angle.Degrees(360f)); p.Stroke();
                p.BeginPath(); p.MoveTo(V(0f, -1.05f)); p.LineTo(V(0f, -0.45f)); p.MoveTo(V(0f, 0.45f)); p.LineTo(V(0f, 1.05f));
                p.MoveTo(V(-1.05f, 0f)); p.LineTo(V(-0.45f, 0f)); p.MoveTo(V(0.45f, 0f)); p.LineTo(V(1.05f, 0f)); p.Stroke();
                p.BeginPath(); p.Arc(V(0f, 0f), s * 0.15f, Angle.Degrees(0f), Angle.Degrees(360f)); p.Fill();
                break;
            case Kind.Auto:   // a plane with a circling arrow
            case Kind.Manual:   // a plane with a pointer
                p.BeginPath(); p.MoveTo(V(0f, -1f)); p.LineTo(V(0.18f, -0.2f)); p.LineTo(V(1f, 0.15f)); p.LineTo(V(1f, 0.35f)); p.LineTo(V(0.18f, 0.2f));
                p.LineTo(V(0.12f, 0.7f)); p.LineTo(V(0.4f, 0.95f)); p.LineTo(V(-0.4f, 0.95f)); p.LineTo(V(-0.12f, 0.7f)); p.LineTo(V(-0.18f, 0.2f));
                p.LineTo(V(-1f, 0.35f)); p.LineTo(V(-1f, 0.15f)); p.LineTo(V(-0.18f, -0.2f)); p.ClosePath(); p.Fill();
                if (kind == Kind.Auto) { p.lineWidth = 1.4f; p.BeginPath(); p.Arc(V(0f, 0f), s * 1.25f, Angle.Degrees(200f), Angle.Degrees(340f)); p.Stroke(); }
                break;
            case Kind.Fort:   // a pillbox: a squat dome with a firing slit
                p.BeginPath(); p.MoveTo(V(-1.2f, 0.75f)); p.LineTo(V(-1.2f, 0.2f)); p.BezierCurveTo(V(-1.1f, -0.8f), V(1.1f, -0.8f), V(1.2f, 0.2f)); p.LineTo(V(1.2f, 0.75f)); p.ClosePath(); p.Fill();
                p.fillColor = new Color(0.08f, 0.1f, 0.06f, 0.85f);
                p.BeginPath(); p.MoveTo(V(-0.6f, -0.05f)); p.LineTo(V(0.6f, -0.05f)); p.LineTo(V(0.6f, 0.15f)); p.LineTo(V(-0.6f, 0.15f)); p.ClosePath(); p.Fill();
                break;
        }
    }
}

/// the minimap: the pre-rendered map picture plus zones, units, pings and the camera's footprint
public class DawgsMinimap : VisualElement
{
    public DawgsGame game;
    public Camera cam;
    public Func<Vector3, bool> onJump;
    public readonly List<(Vector3 at, float t0)> pings = new List<(Vector3, float)>();
    float x0, zTop, W, H;
    bool dragging;

    public DawgsMinimap(DawgsGame g)
    {
        game = g; name = "mini";
        var gd = g.R.D.grid; x0 = gd.X0; W = gd.W; H = gd.H; zTop = -gd.Z0;   // Unity z at the top edge (the game's -z)
        if (g.minimap) style.backgroundImage = new StyleBackground(g.minimap);
        // fit the map's own shape in the 290 x 150 box (Test Town is a wide strip, the skirmish maps squarer)
        float k = Mathf.Min(290f / W, 150f / H);
        style.width = Mathf.Round(W * k); style.height = Mathf.Round(H * k);
        generateVisualContent += Draw;
        if (g.FogTexture)
        {   // (27.29) fog of war: what you can't see, dimmed
            var fog = new VisualElement { pickingMode = PickingMode.Ignore, name = "miniFog" };
            fog.style.position = Position.Absolute; fog.style.left = 0; fog.style.top = 0; fog.style.right = 0; fog.style.bottom = 0;
            fog.style.backgroundImage = new StyleBackground(g.FogTexture); fog.style.unityBackgroundImageTintColor = new Color(1f, 1f, 1f, 0.82f); Add(fog);
        }
        RegisterCallback<PointerDownEvent>(e => { if (e.button == 0) { dragging = true; this.CapturePointer(e.pointerId); Jump(e.localPosition); e.StopPropagation(); } });
        RegisterCallback<PointerMoveEvent>(e => { if (dragging) Jump(e.localPosition); });
        RegisterCallback<PointerUpEvent>(e => { if (dragging) { dragging = false; this.ReleasePointer(e.pointerId); } });
    }

    Vector2 ToMap(Vector3 w) => new Vector2((w.x - x0) / W * layout.width, (zTop - w.z) / H * layout.height);
    Vector3 ToWorld(Vector2 m) => new Vector3(x0 + m.x / layout.width * W, 0f, zTop - m.y / layout.height * H);
    void Jump(Vector2 local) { onJump?.Invoke(ToWorld(local)); }

    void Draw(MeshGenerationContext ctx)
    {
        if (game == null || layout.width < 4f) return;
        var p = ctx.painter2D;
        // zones: a square in the owner's colour, a ring while it's being taken
        foreach (var z in game.zones)
        {
            var c = ToMap(z.pos); var col = z.owner >= 0 ? game.armies[z.owner].color : new Color(0.85f, 0.82f, 0.7f);
            float s = z.d.type == "hq" ? 4.5f : 3.5f;
            p.fillColor = col; p.BeginPath(); p.MoveTo(c + new Vector2(-s, -s)); p.LineTo(c + new Vector2(s, -s)); p.LineTo(c + new Vector2(s, s)); p.LineTo(c + new Vector2(-s, s)); p.ClosePath(); p.Fill();
            p.strokeColor = new Color(0f, 0f, 0f, 0.7f); p.lineWidth = 1f; p.Stroke();
            if (z.capF >= 0 && z.capP > 0f)
            {
                p.strokeColor = game.armies[z.capF].color; p.lineWidth = 1.5f;
                p.BeginPath(); p.Arc(c, s + 3f, Angle.Degrees(-90f), Angle.Degrees(-90f + 360f * z.capP / 100f), ArcDirection.Clockwise); p.Stroke();
            }
        }
        // units (fog of war: enemies you can't see are left off, or shown as radar blips)
        var radars = game.Fog ? game.RadarsOf(game.player) : null;
        foreach (var u in game.units)
        {
            if (!u.alive) continue;
            if (!game.Shown(u))
            {
                if (radars == null || radars.Count == 0 || u.Hidden) continue;
                bool blip = false; foreach (var (rp, rr) in radars) if (new Vector2(rp.x - u.Pos.x, rp.z - u.Pos.z).magnitude <= rr) { blip = true; break; }
                if (!blip) continue;
                var bc = ToMap(u.Pos); p.fillColor = new Color(1f, 0.35f, 0.3f, 0.55f + 0.35f * Mathf.Sin(Time.unscaledTime * 6f));
                p.BeginPath(); p.Arc(bc, 1.6f, Angle.Degrees(0f), Angle.Degrees(360f)); p.Fill();
                continue;
            }
            var c = ToMap(u.Pos); var col = game.armies[u.army].color; if (u.selected) col = Color.white;
            float s = u.infantry ? 1.1f : 1.7f;
            p.fillColor = col; p.BeginPath(); p.MoveTo(c + new Vector2(-s, -s)); p.LineTo(c + new Vector2(s, -s)); p.LineTo(c + new Vector2(s, s)); p.LineTo(c + new Vector2(-s, s)); p.ClosePath(); p.Fill();
        }
        // pings
        for (int i = pings.Count - 1; i >= 0; i--)
        {
            float a = (Time.unscaledTime - pings[i].t0) / 4f; if (a >= 1f) { pings.RemoveAt(i); continue; }
            var c = ToMap(pings[i].at);
            p.strokeColor = new Color(1f, 0.82f, 0.35f, 1f - a); p.lineWidth = 1.5f;
            p.BeginPath(); p.Arc(c, 3f + 9f * ((a * 3f) % 1f), Angle.Degrees(0f), Angle.Degrees(360f)); p.Stroke();
        }
        // what the camera sees: the screen's corners on the ground
        if (cam)
        {
            var pts = new List<Vector2>();
            foreach (var sp in new[] { new Vector2(0, 0), new Vector2(Screen.width, 0), new Vector2(Screen.width, Screen.height), new Vector2(0, Screen.height) })
            {
                var ray = cam.ScreenPointToRay(sp); var pl = new Plane(Vector3.up, Vector3.zero);
                if (!pl.Raycast(ray, out float t) || t > 6000f) t = 6000f;
                pts.Add(ToMap(ray.GetPoint(t)));
            }
            p.strokeColor = new Color(1f, 1f, 1f, 0.9f); p.lineWidth = 1.2f;
            p.BeginPath(); p.MoveTo(pts[0]); for (int i = 1; i < 4; i++) p.LineTo(pts[i]); p.ClosePath(); p.Stroke();
        }
    }
}

/// a 0..1 slider: a track, the filled part and a knob; click or drag anywhere on it
public class DawgsSlider : VisualElement
{
    public float value;
    readonly Action<float> onChange;
    readonly VisualElement fill, knob;
    bool dragging;

    public DawgsSlider(float v, Action<float> changed)
    {
        onChange = changed; AddToClassList("vol-slider"); pickingMode = PickingMode.Position;
        var track = new VisualElement(); track.AddToClassList("vol-track"); track.pickingMode = PickingMode.Ignore; Add(track);
        fill = new VisualElement(); fill.AddToClassList("vol-fill"); fill.pickingMode = PickingMode.Ignore; track.Add(fill);
        knob = new VisualElement(); knob.AddToClassList("vol-knob"); knob.pickingMode = PickingMode.Ignore; Add(knob);
        Show(v);
        RegisterCallback<PointerDownEvent>(e => { dragging = true; this.CapturePointer(e.pointerId); Pick(e.localPosition.x); e.StopPropagation(); });
        RegisterCallback<PointerMoveEvent>(e => { if (dragging) Pick(e.localPosition.x); });
        RegisterCallback<PointerUpEvent>(e => { if (dragging) { dragging = false; this.ReleasePointer(e.pointerId); } });
    }

    void Pick(float x)
    {
        float w = layout.width; if (w < 2f) return;
        float v = Mathf.Round(Mathf.Clamp01(x / w) * 100f) / 100f;
        if (Mathf.Approximately(v, value)) return;
        Show(v); onChange?.Invoke(v);
    }

    void Show(float v)
    {
        value = Mathf.Clamp01(v);
        fill.style.width = Length.Percent(value * 100f);
        knob.style.left = Length.Percent(value * 100f);
    }
}

/// (27.28 "more5") a unit's health bar, the web game's Concept 3: a chamfered olive-steel frame round a recessed trough, the
/// fill (enemies red; yours green, amber, then a pulsing red under 30%), a pale "damage just taken" trail that drains after
/// it, a tick every 200/500/1,000 hp on big units (a notch per soldier on squads), a bright leading edge, a team-coloured
/// diamond crest docked on the left, a capped right end on heavy armour, corner brackets when selected and veterancy pips
/// above. Left of it a red cross while it is being healed; right of it a hammer on Construction Rovers and a pennant in the
/// army's colour on base garrisons. Drawn about its own origin: the top-centre of the trough.
public class DawgsHpBar : VisualElement
{
    public float w = 26f, h = 4f, k = 1f, trail = 1f, maxHp = 100f, pulse;
    public bool foe, sel, heavy, med, healing, builder, pennant;
    public int rank, sqN;
    public Color team = Color.white;
    string sig = "";

    static Color H(string s) { ColorUtility.TryParseHtmlString(s, out var c); return c; }
    static Color A(Color c, float a) { c.a = a; return c; }
    static readonly Color Contour = new Color(7 / 255f, 9 / 255f, 6 / 255f, .92f), Trough = new Color(14 / 255f, 17 / 255f, 12 / 255f, .94f),
        BezT = H("#5f6956"), BezM = H("#3b4335"), BezB = H("#272c22"), SelT = H("#8ca07d"), SelM = H("#525f49"), SelB = H("#363e30"),
        TrailC = new Color(1f, 228 / 255f, 168 / 255f, .76f), Tick = new Color(8 / 255f, 10 / 255f, 7 / 255f, .70f), TickMaj = new Color(6 / 255f, 8 / 255f, 5 / 255f, .90f),
        Edge = H("#ffffef"), DiaBg = H("#6b7561"), DiaBgB = H("#373e31"), DiaSel = H("#9db08c"), DiaSelB = H("#4c5744"), DiaIn = H("#11150f");
    static readonly Color[] FoeP = { H("#ff8070"), H("#e63426"), H("#8b1810") }, FoeCrit = { H("#ffb09e"), H("#ff3b28"), H("#9e150c") },
        Good = { H("#a8ff75"), H("#56d44b"), H("#267a29") }, Mid = { H("#ffe27a"), H("#ef9c24"), H("#9c530e") },
        Low = { H("#ff9580"), H("#f03828"), H("#94160e") }, LowP = { H("#ffb09e"), H("#ff402c"), H("#a3180e") };

    public DawgsHpBar()
    {
        pickingMode = PickingMode.Ignore; style.position = Position.Absolute; style.width = 0; style.height = 0;
        generateVisualContent += Draw;
    }

    /// redraw only when something visible changed
    public void Commit()
    {
        string s = $"{w:0.0}|{h:0.0}|{k:0.000}|{trail:0.000}|{foe}|{sel}|{heavy}|{med}|{rank}|{sqN}|{healing}|{builder}|{pennant}|{team}|{(k <= .3f ? (pulse > .45f ? 1 : 0) : 0)}";
        if (s != sig) { sig = s; MarkDirtyRepaint(); }
    }

    Color[] Palette()
    {
        bool crit = k <= .3f, p = crit && pulse > .45f;
        if (foe) return p ? FoeCrit : FoeP;
        if (k > .6f) return Good; if (k > .3f) return Mid; return p ? LowP : Low;
    }

    static void Cham(Painter2D p, float x, float y, float w, float h, float c)
    {
        float c0 = Mathf.Max(.5f, Mathf.Min(c, Mathf.Min(h * .48f, w * .35f)));
        p.BeginPath();
        p.MoveTo(new Vector2(x + c0, y)); p.LineTo(new Vector2(x + w - c0, y)); p.LineTo(new Vector2(x + w, y + c0)); p.LineTo(new Vector2(x + w, y + h - c0));
        p.LineTo(new Vector2(x + w - c0, y + h)); p.LineTo(new Vector2(x + c0, y + h)); p.LineTo(new Vector2(x, y + h - c0)); p.LineTo(new Vector2(x, y + c0));
        p.ClosePath();
    }
    static void Fill(Painter2D p, Color c) { p.fillColor = c; p.Fill(); }
    static void Box(Painter2D p, float x, float y, float w, float h, Color c)
    {
        if (w <= 0f || h <= 0f) return;
        p.BeginPath(); p.MoveTo(new Vector2(x, y)); p.LineTo(new Vector2(x + w, y)); p.LineTo(new Vector2(x + w, y + h)); p.LineTo(new Vector2(x, y + h)); p.ClosePath(); Fill(p, c);
    }
    static void Dia(Painter2D p, float cx, float cy, float r)
    {
        p.BeginPath(); p.MoveTo(new Vector2(cx, cy - r)); p.LineTo(new Vector2(cx + r, cy)); p.LineTo(new Vector2(cx, cy + r)); p.LineTo(new Vector2(cx - r, cy)); p.ClosePath();
    }
    /// a vertical three-tone band standing in for the browser's linear gradients
    static void Bands(Painter2D p, float x, float y, float w, float h, float c, Color t, Color m, Color b)
    {
        Cham(p, x, y, w, h, c); Fill(p, m);
        Box(p, x + Mathf.Min(c, w * .35f) * .5f, y, w - Mathf.Min(c, w * .35f), h * .3f, Color.Lerp(m, t, .8f));
        Box(p, x + Mathf.Min(c, w * .35f) * .5f, y + h * .72f, w - Mathf.Min(c, w * .35f), h * .28f, Color.Lerp(m, b, .8f));
    }

    void Draw(MeshGenerationContext mgc)
    {
        var p = mgc.painter2D;
        float bx = Mathf.Round(-w / 2f), by = 0f, padO = heavy ? 2.1f : 1.6f, padB = heavy ? 1.4f : 1.0f;
        float bw = w + padB * 2f, bh = h + padB * 2f, cham = Mathf.Max(1.5f, Mathf.Min(4.2f, bh * .42f));
        float diamR = Mathf.Max(4f, Mathf.Min(9.5f, bh * (heavy ? .98f : med ? .95f : .92f)));
        float dcx = bx - diamR * .65f, dcy = by + h / 2f;

        // the dark contour, the olive-steel bezel and its top hairline
        Cham(p, bx - padO, by - padO, w + padO * 2f, h + padO * 2f, cham + .6f); Fill(p, Contour);
        Bands(p, bx - padB, by - padB, bw, bh, cham, sel ? SelT : BezT, sel ? SelM : BezM, sel ? SelB : BezB);
        p.strokeColor = sel ? new Color(220 / 255f, 235 / 255f, 205 / 255f, .55f) : new Color(220 / 255f, 235 / 255f, 205 / 255f, .26f); p.lineWidth = .75f;
        p.BeginPath(); p.MoveTo(new Vector2(bx - padB + cham, by - padB + .5f)); p.LineTo(new Vector2(bx + w + padB - cham, by - padB + .5f)); p.Stroke();

        // the trough, the trail, the fill
        float innerC = Mathf.Max(1f, cham - 1.1f);
        Cham(p, bx, by, w, h, innerC); Fill(p, Trough);
        if (trail > k + .012f) Box(p, bx + w * k, by + .3f, w * (trail - k) - .3f, h - .6f, TrailC);
        if (k > 0f)
        {
            float fw = w * k; var pal = Palette();
            Cham(p, bx, by, fw, h, Mathf.Min(innerC, fw * .5f)); Fill(p, pal[1]);
            Box(p, bx + .5f, by, fw - 1f, Mathf.Max(1f, h * .28f), Color.Lerp(pal[0], Color.white, .22f));
            Box(p, bx + .5f, by + h * .74f, fw - 1f, h * .26f - .3f, pal[2]);
        }
        if (sqN > 1)
        {   // a slanted notch between soldiers
            float sk = Mathf.Min(1.6f, h * .26f);
            for (int i = 1; i < sqN; i++)
            {
                float sx = bx + w * i / sqN;
                p.BeginPath(); p.MoveTo(new Vector2(sx + .7f, by)); p.LineTo(new Vector2(sx + 1.8f, by)); p.LineTo(new Vector2(sx + 1.8f - sk, by + h)); p.LineTo(new Vector2(sx + .7f - sk, by + h)); p.ClosePath();
                Fill(p, new Color(8 / 255f, 10 / 255f, 7 / 255f, .85f));
            }
        }
        else if (maxHp > 200f)
        {   // a tick every 200 hp (500 or 1,000 when they would crowd), heavier on every 1,000
            float step = maxHp >= 3000f ? 1000f : 200f;
            if (step == 200f && w * step / maxHp < 3.5f) step = 500f;
            if (w * step / maxHp < 3.5f) step = 1000f;
            if (w * step / maxHp >= 3.5f)
                for (float hp = step; hp < maxHp - 1f; hp += step)
                {
                    float tx = Mathf.Round(bx + w * hp / maxHp); bool major = Mathf.Abs(hp % 1000f) < .01f;
                    Box(p, tx - (major ? .9f : .5f), by, major ? 1.8f : 1f, h, major ? TickMaj : Tick);
                }
        }
        if (k > .02f && k < .995f)
        {   // the leading edge
            float lx = bx + w * k;
            Box(p, lx - 4f, by, 3.2f, h, new Color(1f, 1f, 235 / 255f, .18f));
            Box(p, lx - .75f, by, 1.5f, h, Edge);
        }

        // heavy armour: a capped right end
        float capExtra = 0f;
        if (heavy && w >= 24f)
        {
            capExtra = 2.2f;
            float cx0 = bx + w + padB - .5f, cy0 = by - padB - .5f, ch0 = bh + 1f, cc0 = cham + .5f;
            p.BeginPath();
            p.MoveTo(new Vector2(cx0 - cc0, cy0)); p.LineTo(new Vector2(cx0 + capExtra, cy0)); p.LineTo(new Vector2(cx0 + capExtra, cy0 + ch0)); p.LineTo(new Vector2(cx0 - cc0, cy0 + ch0));
            p.LineTo(new Vector2(cx0 - cc0, cy0 + ch0 - 1.4f)); p.LineTo(new Vector2(cx0 + capExtra - 1.4f, cy0 + ch0 - 1.4f)); p.LineTo(new Vector2(cx0 + capExtra - 1.4f, cy0 + 1.4f)); p.LineTo(new Vector2(cx0 - cc0, cy0 + 1.4f));
            p.ClosePath(); Fill(p, new Color(7 / 255f, 9 / 255f, 6 / 255f, .9f));
            p.strokeColor = sel ? new Color(205 / 255f, 230 / 255f, 185 / 255f, .85f) : new Color(128 / 255f, 142 / 255f, 115 / 255f, .65f); p.lineWidth = .95f; p.Stroke();
        }

        // the team diamond
        Dia(p, dcx, dcy, diamR + 1.35f); Fill(p, Contour);
        Dia(p, dcx, dcy, diamR + .3f); Fill(p, Color.Lerp(sel ? DiaSel : DiaBg, sel ? DiaSelB : DiaBgB, .45f));
        if (heavy && diamR >= 5.2f) { p.strokeColor = sel ? new Color(210 / 255f, 235 / 255f, 190 / 255f, .78f) : new Color(135 / 255f, 150 / 255f, 122 / 255f, .48f); p.lineWidth = .9f; p.Stroke(); }
        Dia(p, dcx, dcy, diamR * .73f); Fill(p, DiaIn);
        Dia(p, dcx, dcy, diamR * .55f); Fill(p, team);
        Dia(p, dcx - diamR * .07f, dcy - diamR * .07f, diamR * .26f); Fill(p, new Color(1f, 1f, 1f, .68f));

        float leftEdge = Mathf.Min(dcx - diamR - 1.5f, bx - padO), rightEdge = bx + w + padO + capExtra, cy = dcy;
        if (sel && w >= 16f)
        {   // corner brackets
            float cl = Mathf.Max(3f, Mathf.Min(5.5f, bh * .6f)), xl = leftEdge - 2.2f, xr = rightEdge + 2.2f, yt = by - padO - 1.5f, yb = by + h + padO + 1.5f;
            p.strokeColor = new Color(218 / 255f, 1f, 190 / 255f, .88f); p.lineWidth = 1.2f;
            p.BeginPath(); p.MoveTo(new Vector2(xl + cl, yt)); p.LineTo(new Vector2(xl, yt)); p.LineTo(new Vector2(xl, yt + cl)); p.Stroke();
            p.BeginPath(); p.MoveTo(new Vector2(xl, yb - cl)); p.LineTo(new Vector2(xl, yb)); p.LineTo(new Vector2(xl + cl, yb)); p.Stroke();
            p.BeginPath(); p.MoveTo(new Vector2(xr - cl, yt)); p.LineTo(new Vector2(xr, yt)); p.LineTo(new Vector2(xr, yt + cl)); p.Stroke();
            p.BeginPath(); p.MoveTo(new Vector2(xr, yb - cl)); p.LineTo(new Vector2(xr, yb)); p.LineTo(new Vector2(xr - cl, yb)); p.Stroke();
        }
        if (rank > 0)
        {   // veterancy pips over the bar
            float pipR = Mathf.Max(1.8f, Mathf.Min(3.1f, h * .42f)), gap = pipR * 2.55f, rw = rank * gap + 5f, rh = pipR * 2f + 3f, rx = bx + w / 2f - rw / 2f, ry = by - padO - rh - 1.2f;
            Cham(p, rx, ry, rw, rh, Mathf.Min(2.2f, rh * .4f)); Fill(p, H("#1b2017"));
            p.strokeColor = rank >= 3 ? H("#a88732") : H("#57614e"); p.lineWidth = 1f; p.Stroke();
            float px0 = bx + w / 2f - (rank - 1) * gap / 2f, py0 = ry + rh / 2f;
            for (int i = 0; i < rank; i++)
            {
                Dia(p, px0 + i * gap, py0, pipR); Fill(p, rank >= 3 ? H("#ffd64f") : H("#e6ebe0"));
                Dia(p, px0 + i * gap, py0, pipR * .45f); Fill(p, rank >= 3 ? H("#fff6cc") : Color.white);
            }
        }
        float s = Mathf.Clamp(w / 36f, .55f, 1.55f);
        if (healing)
        {   // a red cross in a chamfered tile, left of the crest
            float bs = Mathf.Max(7f, Mathf.Round(9f * s)), hx = leftEdge - bs / 2f - 3f, t = Mathf.Max(1.4f, bs * .25f), arm = bs * .34f;
            Cham(p, hx - bs / 2f, cy - bs / 2f, bs, bs, Mathf.Max(1.5f, bs * .26f)); Fill(p, H("#161b14"));
            p.strokeColor = H("#4e5c46"); p.lineWidth = 1f; p.Stroke();
            Box(p, hx - t / 2f, cy - arm, t, arm * 2f, H("#ff4c3b")); Box(p, hx - arm, cy - t / 2f, arm * 2f, t, H("#ff4c3b"));
        }
        float rc = rightEdge + 3f;
        if (builder)
        {   // the rover's hammer badge
            float bs = Mathf.Max(8f, Mathf.Round(10.5f * s)), hx = rc + bs / 2f;
            Cham(p, hx - bs / 2f, cy - bs / 2f, bs, bs, Mathf.Max(1.5f, bs * .28f)); Fill(p, H("#1b1912"));
            p.strokeColor = H("#b88730"); p.lineWidth = 1.1f; p.Stroke();
            float q = bs / 11f;
            Box(p, hx - .85f * q, cy - 1.2f * q, 1.7f * q, 5.2f * q, H("#b8874a"));
            Box(p, hx - 3.4f * q, cy - 3.8f * q, 6.8f * q, 2.6f * q, H("#f2c230"));
            rc += bs + 3f;
        }
        if (pennant)
        {   // a garrison's pennant in its army's colour
            float fs = Mathf.Min(1.6f, Mathf.Max(.75f, s)), fx0 = rc, fy = cy + h * .3f;
            Box(p, fx0 - 1f, fy - 7f * fs - 1f, 2.6f, 9f * fs + 2f, new Color(0, 0, 0, .7f));
            Box(p, fx0, fy - 7f * fs, 1f, 9f * fs, H("#d9d4c0"));
            p.BeginPath(); p.MoveTo(new Vector2(fx0 + 1f, fy - 7f * fs)); p.LineTo(new Vector2(fx0 + 7f * fs, fy - 4.5f * fs)); p.LineTo(new Vector2(fx0 + 1f, fy - 2f * fs)); p.ClosePath(); Fill(p, team);
        }
    }
}

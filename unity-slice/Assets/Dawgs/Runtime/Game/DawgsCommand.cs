// Dawgs Uprising -> Unity: the browser game's mouse and keyboard, for the playable skirmish.
//   left-drag box select · click select (Shift adds / drops, double-click picks every one of that type on screen)
//   right-click: move, attack the enemy under the cursor, or escort the friendly unit under it
//   right-drag: spread the selection along the line you draw · started on an enemy: a circle, attack everything in it
//   F fight-move · H halt · G guard (click a unit to follow and protect) · Esc menu / cancel · Ctrl+A all military
//   P pause · Space jump home · Home reset the camera view · middle drag orbit (Shift: pan) · mouse at a screen edge pans
//   Tab scoreboard · M full-screen map · Shift+1-9 save a control group, 1-9 recall it (twice: jump to it) · Shift+M mute
//   Q tactical nuke (click where to fire it: the nearest HQ with one ready launches it)
//   (27.29) click one of your buildings: its Building card · Construction Rovers: CONSTRUCT tab, then click where the
//   fortification goes (a hologram shows if it can go there; Shift places more) · right-click a site with rovers: help build
//   E patrol (click a spot; Shift adds stops) · Ctrl+right-click attack ground · Del delete the selection (asks first)
//   Ctrl+B all Construction Rovers · . the next idle rover · T the Overview of your bases
//   unit hotkeys (Z rifleman, X machine gunner, C rocketeer, Shift+Z sniper ...) train at the base shown on the card
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using UnityEngine.InputSystem;

public class DawgsCommand : MonoBehaviour
{
    public DawgsGame game;
    public DawgsHud hud;
    public enum Armed { None, Fight, Guard, Ping, Missile, Build, Rally, Patrol, Ground }
    public string buildType; DawgsGame.Zone rallyZone; GameObject holo; string holoType; LineRenderer buildLr;
    public Armed armed;

    Camera cam;
    Vector2 dragStart; bool dragging, boxing;
    // right-button drag: a line to spread along, or (started on an enemy) a circle to attack
    bool rdrag, rLine, rCircle, rFight; float rLen, rRadius; Vector3 rCentre;
    readonly List<Vector2> rPts = new List<Vector2>(); readonly List<Vector3> rGround = new List<Vector3>();
    LineRenderer lineLr, ringLr, nukeLr, patLr; float ringFade;
    readonly List<Vector3> patPath = new List<Vector3>(); bool patDraw;   // (27.29) a patrol route drawn by dragging
    DawgsRtsCamera rts;
    float lastClickT; string lastClickType;
    readonly Dictionary<int, List<DawgsUnit>> groups = new Dictionary<int, List<DawgsUnit>>();
    readonly float[] groupT = new float[10];
    List<DawgsUnit> Sel => game.selection;

    void Start()
    {
        cam = Camera.main; rts = cam ? cam.GetComponent<DawgsRtsCamera>() : null;
        lineLr = Preview("order line", 0.22f); ringLr = Preview("attack area", 0.3f); ringLr.loop = true;
        nukeLr = Preview("nuke blast", 0.4f); nukeLr.loop = true;
        patLr = Preview("patrol route", 0.35f); patLr.startColor = patLr.endColor = new Color(0.42f, 0.84f, 1f, 0.95f);
    }

    LineRenderer Preview(string name, float width)
    {
        var lr = new GameObject(name).AddComponent<LineRenderer>(); lr.transform.SetParent(transform, false);
        lr.useWorldSpace = true; lr.sharedMaterial = game.ringMaterial; lr.widthMultiplier = width; lr.numCornerVertices = 2;
        lr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; lr.receiveShadows = false; lr.enabled = false;
        return lr;
    }

    public bool OwnSelection => Sel.Count > 0 && Sel[0].army == game.player;

    void Update()
    {
        var m = Mouse.current; var kb = Keyboard.current;
        if (m == null || kb == null || game == null) return;
        if (!cam) cam = Camera.main;
        Vector2 mp = m.position.ReadValue();
        bool overUI = hud && hud.OverUI(mp);
        bool shift = kb.leftShiftKey.isPressed || kb.rightShiftKey.isPressed;
        bool ctrl = kb.leftCtrlKey.isPressed || kb.rightCtrlKey.isPressed;
        bool modal = hud && hud.ModalOpen;

        // ---- mouse ----
        if (!modal)
        {
            if (m.leftButton.wasPressedThisFrame && !overUI) { dragStart = mp; dragging = true; boxing = false; }
            if (dragging && m.leftButton.isPressed && armed == Armed.None && (mp - dragStart).magnitude > 6f) { boxing = true; hud?.ShowBox(dragStart, mp); }
            if (dragging && m.leftButton.isPressed && armed == Armed.Patrol) PatrolDrag(mp);   // (27.29) drag a patrol route
            if (dragging && m.leftButton.wasReleasedThisFrame)
            {
                dragging = false; hud?.HideBox();
                if (patDraw) PatrolDrawn(shift);
                else if (boxing) BoxSelect(dragStart, mp, shift);
                else LeftClick(mp, shift);
                boxing = false;
            }
            if (m.rightButton.wasPressedThisFrame && !overUI) RightDown(mp);
            if (rdrag && m.rightButton.isPressed) RightDrag(mp);
            if (rdrag && m.rightButton.wasReleasedThisFrame) RightUp(mp, shift);
        }
        else if (rdrag) CancelRightDrag();
        if (ringFade > 0f && !rdrag) { ringFade -= Time.unscaledDeltaTime; if (ringFade <= 0f) ringLr.enabled = false; }
        // a tactical nuke armed: its blast ring follows the mouse over the ground
        if (armed == Armed.Missile && !overUI && GroundAt(mp, out var ng)) Drape(nukeLr, ng, game.MissileSplash, new Color(1f, 0.3f, 0.2f, 0.95f));
        else nukeLr.enabled = false;
        BuildPreview(mp, overUI);   // (27.29) the fortification hologram and the base's build ring
        // the mouse at a screen edge pans, unless something is being dragged
        if (rts) rts.edgePan = !modal && !dragging && !rdrag && !rts.MiddleDragging && !(hud && hud.OverlayOpen);

        // ---- keys ----
        if (kb.mKey.wasPressedThisFrame && shift && !modal) hud?.SetMute(!DawgsAudio.MusicMuted);   // Shift+M, as in the browser game
        if (kb.tabKey.wasPressedThisFrame && !modal) hud?.ToggleScore();
        if (kb.mKey.wasPressedThisFrame && !shift && !modal) hud?.ToggleBigMap();
        if (kb.escapeKey.wasPressedThisFrame)
        {
            if (hud && hud.OverlayOpen) hud.CloseOverlays();
            else if (rdrag) CancelRightDrag();
            else if (armed != Armed.None) SetArmed(Armed.None);
            else hud?.TogglePause();
        }
        if (kb.aKey.wasPressedThisFrame && ctrl && !modal) SelectAllMilitary();
        if (modal) return;
        if (kb.homeKey.wasPressedThisFrame) hud?.Toast("Camera view reset");   // DawgsRtsCamera resets it
        if (kb.pKey.wasPressedThisFrame) hud?.TogglePauseSpeed();
        if (kb.spaceKey.wasPressedThisFrame) JumpHome();
        if (kb.fKey.wasPressedThisFrame && OwnSelection) SetArmed(armed == Armed.Fight ? Armed.None : Armed.Fight);
        if (kb.hKey.wasPressedThisFrame && OwnSelection) { game.OrderHalt(Sel); SetArmed(Armed.None); hud?.Toast("Halt"); }
        if (kb.gKey.wasPressedThisFrame && OwnSelection) SetArmed(armed == Armed.Guard ? Armed.None : Armed.Guard);
        if (kb.eKey.wasPressedThisFrame && !shift && OwnSelection && Sel.Any(game.CanPatrol)) SetArmed(armed == Armed.Patrol ? Armed.None : Armed.Patrol);   // (27.29)
        if (kb.deleteKey.wasPressedThisFrame && OwnSelection) hud?.ConfirmScuttle();
        if (kb.bKey.wasPressedThisFrame && ctrl) SelectAllBuilders();
        if (kb.periodKey.wasPressedThisFrame) NextIdleRover();
        if (kb.tKey.wasPressedThisFrame && !shift) hud?.ToggleOverview();
        if (kb.iKey.wasPressedThisFrame) SetArmed(armed == Armed.Ping ? Armed.None : Armed.Ping);
        if (kb.qKey.wasPressedThisFrame) ArmMissile();
        for (int d = 1; d <= 9; d++)
        {
            var key = kb[(Key)((int)Key.Digit1 + d - 1)];
            if (!key.wasPressedThisFrame) continue;
            if (shift || ctrl) SaveGroup(d); else RecallGroup(d);
        }
        // unit hotkeys (the browser's: "Z", "⇧Z" ...)
        foreach (var grp in DawgsGame.RecruitGroups)
            for (int i = 1; i < grp.Length; i++)
            {
                if (!game.R.unit.TryGetValue(grp[i], out var def) || string.IsNullOrEmpty(def.hot)) continue;
                bool needShift = def.hot.StartsWith("⇧");
                string k = needShift ? def.hot.Substring(1) : def.hot;
                if (k.Length != 1 || needShift != shift) continue;
                Key key = KeyOf(k[0]); if (key == Key.None || !kb[key].wasPressedThisFrame) continue;
                if (key == Key.F || key == Key.H || key == Key.G || key == Key.P || key == Key.I || key == Key.Q || key == Key.E || key == Key.T || (ctrl && key == Key.B)) continue;
                hud?.TrainHere(def.key);
            }
    }

    static Key KeyOf(char c)
    {
        c = char.ToUpperInvariant(c);
        if (c >= 'A' && c <= 'Z') return (Key)((int)Key.A + (c - 'A'));
        return Key.None;
    }

    public void SetArmed(Armed a)
    {
        armed = a;
        if (a == Armed.Fight) hud?.Toast("Fight-move: right- or left-click where to go");
        else if (a == Armed.Guard) hud?.Toast("Guard: click one of your units to follow and protect it");
        else if (a == Armed.Ping) hud?.Toast("Ping: click the map");
        else if (a == Armed.Missile) hud?.Toast("Tactical nuke: click where to fire it (Esc cancels)");
        else if (a == Armed.Rally) hud?.Toast(rallyZone != null ? $"{rallyZone.name}: click where new troops should gather (Esc cancels)" : "Rally all: click where every base's new troops should gather (Esc cancels)");
        else if (a == Armed.Patrol) hud?.Toast("Patrol: click a spot, or drag a route (Shift adds stops) · Esc cancels");
        else if (a == Armed.Ground) hud?.Toast("Attack ground: click a spot. They fire at it until another order or H · Esc cancels");
    }

    // ---- (27.29) placing fortifications, rally points ----
    public void ArmBuild(string type)
    {
        if (armed == Armed.Build && buildType == type) { SetArmed(Armed.None); return; }
        buildType = type; SetArmed(Armed.Build);
    }
    public void ArmRally(DawgsGame.Zone z) { rallyZone = z; SetArmed(armed == Armed.Rally && z == null ? Armed.None : Armed.Rally); }
    public void SelectAllBuilders()
    {
        var all = game.units.Where(u => u.alive && u.army == game.player && u.def.builder && !u.Hidden).ToList();
        Select(all); hud?.Toast(all.Count > 0 ? $"{all.Count} Construction Rover{(all.Count == 1 ? "" : "s")} selected" : "You have no Construction Rovers.", all.Count == 0);
    }
    public void SelectAllAircraft()
    {
        var all = game.units.Where(u => u.alive && u.army == game.player && u.Flier && !u.Hidden).ToList();
        Select(all); hud?.Toast(all.Count > 0 ? $"{all.Count} aircraft selected" : "You have no aircraft in the air.", all.Count == 0);
    }
    int idleI;
    public void NextIdleRover()
    {
        var l = game.IdleRovers(game.player); if (l.Count == 0) { hud?.Toast("No idle Construction Rovers."); return; }
        var u = l[idleI++ % l.Count]; Select(new List<DawgsUnit> { u }); JumpTo(u.Pos);
    }
    List<DawgsUnit> Rovers => Sel.Where(u => u && u.alive && u.def.builder && u.army == game.player).ToList();

    void BuildPreview(Vector2 mp, bool overUI)
    {
        bool on = armed == Armed.Build && game.Building && Rovers.Count > 0;
        if (armed == Armed.Build && !on) SetArmed(Armed.None);
        if (!on)
        {
            if (holo) holo.SetActive(false); if (buildLr) buildLr.enabled = false; return;
        }
        var z = game.RoverBase(Rovers);
        if (z != null)
        {   // the dashed build ring round the base
            if (!buildLr) { buildLr = NewLine("Build ring", 0.35f); }
            Drape(buildLr, z.pos, z.r + game.BR.build.radius, new Color(0.62f, 0.9f, 1f, 0.75f));
        }
        if (holoType != buildType || !holo)
        {
            if (holo) Destroy(holo);
            holo = DawgsFacilityVis.Hologram(buildType, transform); holoType = buildType;
        }
        if (overUI || !GroundAt(mp, out var gp) || z == null) { holo.SetActive(false); return; }
        holo.SetActive(true);
        float ang = DawgsGame.WAng(gp - z.pos);
        bool ok = game.CanPlace(game.player, z, buildType, gp, ang) == null;
        holo.transform.position = gp + Vector3.up * 0.3f;
        holo.transform.rotation = Quaternion.Euler(0f, (ang + DawgsFacilityVis.AngOff(buildType)) * Mathf.Rad2Deg, 0f);
        var mat = DawgsFacilityVis.Ghost(ok);
        foreach (var r in holo.GetComponentsInChildren<MeshRenderer>()) r.sharedMaterial = mat;
    }
    LineRenderer NewLine(string n, float w)
    {
        var go = new GameObject(n); go.transform.SetParent(transform, false);
        var lr = go.AddComponent<LineRenderer>(); lr.material = new Material(Shader.Find("Sprites/Default")); lr.widthMultiplier = w; lr.useWorldSpace = true; lr.enabled = false;
        return lr;
    }
    void PlaceAt(Vector3 gp, bool shift)
    {
        var rov = Rovers; var z = game.RoverBase(rov);
        if (z == null) { hud?.Toast("Construction Rovers build round a base you own.", true); SetArmed(Armed.None); return; }
        float ang = DawgsGame.WAng(gp - z.pos);
        if (game.Place(game.player, z, buildType, gp, ang, rov)) { if (!shift) SetArmed(Armed.None); }
    }

    /// Q / the Silo tab: aim a tactical nuke, if one is ready
    public void ArmMissile()
    {
        if (armed == Armed.Missile) { SetArmed(Armed.None); return; }
        if (game.MissileStock(game.player) <= 0)
        {
            float n = game.MissileNext(game.player);
            hud?.Toast(!game.HasSilo(game.player) ? "No Nuke Silo. Build one at your HQ: Recruit, Silo tab." : n < 0f ? "No tactical nuke ready." : $"No tactical nuke ready. Next one in {Mathf.CeilToInt(n / 60f)} min.", true);
            return;
        }
        SetArmed(Armed.Missile);
    }

    // ---- picking ----
    public bool GroundAt(Vector2 sp, out Vector3 p)
    {
        var ray = cam.ScreenPointToRay(sp);
        if (Physics.Raycast(ray, out var hit, 6000f)) { p = hit.point; return true; }
        var pl = new Plane(Vector3.up, Vector3.zero);
        if (pl.Raycast(ray, out float t)) { p = ray.GetPoint(t); return true; }
        p = Vector3.zero; return false;
    }

    DawgsUnit UnitAt(Vector2 sp, System.Func<DawgsUnit, bool> ok = null)
    {
        DawgsUnit best = null; float bd = 1e9f;
        foreach (var u in game.units)
        {
            if (!u.alive || u.Hidden || !game.Shown(u) || (ok != null && !ok(u))) continue;   // (27.29) not what the fog hides
            Vector3 c = u.Pos + Vector3.up * u.AimHeight;
            Vector3 s = cam.WorldToScreenPoint(c); if (s.z <= 0f) continue;
            Vector3 e = cam.WorldToScreenPoint(c + cam.transform.right * (u.radius + 0.6f));
            float pr = Mathf.Max(9f, (e - s).magnitude * 1.3f);
            float d = ((Vector2)s - sp).magnitude;
            if (d < pr && d < bd) { bd = d; best = u; }
        }
        return best;
    }

    void LeftClick(Vector2 sp, bool shift)
    {
        if (armed == Armed.Guard) { GuardAt(sp); return; }
        if (armed != Armed.None && GroundAt(sp, out var gp))
        {
            if (armed == Armed.Fight) IssueAt(sp, true);
            else if (armed == Armed.Ping) hud?.Ping(gp);
            else if (armed == Armed.Build) { PlaceAt(gp, shift); return; }
            else if (armed == Armed.Rally)
            {
                if (rallyZone == null) { game.globalRally[game.player] = gp; hud?.Toast("Every base's new troops gather here"); game.Fx.Marker(gp + Vector3.up * 0.2f, new Color(0.62f, 0.9f, 1f), 2.4f, 1.2f); }
                else if (rallyZone.owner == game.player) { rallyZone.rally = gp; hud?.Toast($"{rallyZone.name}: new troops gather here"); game.Fx.Marker(gp + Vector3.up * 0.2f, new Color(0.62f, 0.9f, 1f), 2.4f, 1.2f); }
                SetArmed(Armed.None); return;
            }
            else if (armed == Armed.Patrol)
            {
                int n = game.OrderPatrol(Sel, gp, shift);
                if (n == 0) hud?.Toast("Nothing selected can patrol.", true);
                if (!shift || n == 0) SetArmed(Armed.None); return;
            }
            else if (armed == Armed.Ground)
            {
                int n = game.OrderGround(Sel, gp);
                hud?.Toast(n > 0 ? $"{n} unit{(n == 1 ? "" : "s")} firing at the spot" : "Nothing selected can fire at the ground.", n == 0);
                SetArmed(Armed.None); return;
            }
            else if (armed == Armed.Missile)
            {
                var err = game.LaunchMissile(game.player, gp);
                if (err != null) hud?.Toast(err, true); else { hud?.Toast("Tactical nuke launched"); game.Fx.Marker(gp + Vector3.up * 0.2f, new Color(1f, 0.3f, 0.2f), game.MissileSplash * 2f, 2.5f); }
                SetArmed(Armed.None); return;
            }
            if (!shift) SetArmed(Armed.None);
            return;
        }
        var u = UnitAt(sp, o => !o.structure);
        if (u == null && game.Building && !shift && GroundAt(sp, out var gb))
        {   // (27.29) one of your buildings: its card
            var pl = game.PlotAt(gb);
            if (pl != null && pl.z.owner >= 0) { Select(new List<DawgsUnit>()); hud?.InspectPlot(pl); return; }   // someone else's: its Info card
        }
        if (u == null) u = UnitAt(sp);   // an enemy building's hit points: selected, to attack
        if (u != null && u.structure && u.army == game.player) u = null;
        if (u == null)
        {
            if (!shift) Select(new List<DawgsUnit>());
            // (27.28 "more5") empty ground inside a base: someone else's opens its Intel card, yours becomes the base you recruit at
            if (!shift && GroundAt(sp, out var g0))
            {
                DawgsGame.Zone best = null; float bd = 1e9f;
                foreach (var z in game.zones)
                {
                    if (z.farm != null) continue;
                    float d = new Vector2(g0.x - z.pos.x, g0.z - z.pos.z).magnitude;
                    if (d <= ClickR(z) && d < bd) { bd = d; best = z; }
                }
                if (best != null) { if (best.owner == game.player) hud?.SetDeployZone(best); else hud?.InspectZone(best); }
            }
            return;
        }
        bool dbl = Time.unscaledTime - lastClickT < 0.35f && lastClickType == u.type;
        lastClickT = Time.unscaledTime; lastClickType = u.type;
        if (u.army != game.player) { Select(new List<DawgsUnit> { u }); return; }
        if (dbl)
        {
            var same = game.units.Where(o => o.alive && o.army == game.player && o.type == u.type && OnScreen(o)).ToList();
            Select(same); hud?.Toast($"{same.Count} {u.def.name}{(same.Count == 1 ? "" : "s")} selected");
            return;
        }
        if (shift && OwnSelection)
        {
            var s = Sel.ToList(); if (s.Contains(u)) s.Remove(u); else s.Add(u); Select(s);
        }
        else Select(new List<DawgsUnit> { u });
    }

    /// (27.29, the web's inZoneClickArea) a walled base is clickable out to its walls, not just its capture ring
    float ClickR(DawgsGame.Zone z)
    {
        float r = z.r + 2f;
        if (z.wall != null) foreach (var p in z.wall.posts) r = Mathf.Max(r, new Vector2(p.at.x - z.pos.x, p.at.z - z.pos.z).magnitude + 2.5f);
        return r;
    }

    bool OnScreen(DawgsUnit u)
    {
        var s = cam.WorldToScreenPoint(u.Pos); return s.z > 0 && s.x >= 0 && s.y >= 0 && s.x <= Screen.width && s.y <= Screen.height;
    }

    void BoxSelect(Vector2 a, Vector2 b, bool shift)
    {
        var r = Rect.MinMaxRect(Mathf.Min(a.x, b.x), Mathf.Min(a.y, b.y), Mathf.Max(a.x, b.x), Mathf.Max(a.y, b.y));
        var hits = game.units.Where(u => u.alive && !u.Hidden && u.army == game.player && !u.def.isStatic && r.Contains((Vector2)cam.WorldToScreenPoint(u.Pos + Vector3.up * u.AimHeight)) && cam.WorldToScreenPoint(u.Pos).z > 0f).ToList();
        if (shift && OwnSelection) hits = Sel.Union(hits).ToList();
        Select(hits);
        if (hits.Count > 1) hud?.Toast($"{hits.Count} military units selected");
    }

    public void Select(List<DawgsUnit> us)
    {
        foreach (var u in Sel) if (u) { u.selected = false; if (u.ring) u.ring.SetActive(false); }
        Sel.Clear(); Sel.AddRange(us.Where(u => u && u.alive));
        foreach (var u in Sel) { u.selected = true; if (u.ring) u.ring.SetActive(true); }
        if (!OwnSelection && armed != Armed.Ping && armed != Armed.Missile && armed != Armed.Rally) armed = Armed.None;
        hud?.SelectionChanged();
    }

    // ---- the right button: click, line or circle (the browser's rdrag / rightRelease / issueAt) ----
    void RightDown(Vector2 sp)
    {
        rdrag = true; rLine = false; rCircle = false; rLen = 0f; rRadius = 0f; rFight = armed == Armed.Fight;
        rPts.Clear(); rGround.Clear(); rPts.Add(sp);
        bool ground = GroundAt(sp, out var g); if (ground) rGround.Add(g);
        // pressed on an enemy with fighting units selected: dragging draws a circle to attack everything inside
        if (ground && armed != Armed.Guard && armed != Armed.Ping && armed != Armed.Missile && OwnSelection && Sel.Any(u => u.Military))
        {
            var foe = UnitAt(sp, u => u.army != game.player);
            if (foe != null) { rCircle = true; rCentre = g; }
        }
    }

    void RightDrag(Vector2 sp)
    {
        if (rCircle)
        {
            if (GroundAt(sp, out var g))
            {
                rRadius = Mathf.Min(60f, new Vector2(g.x - rCentre.x, g.z - rCentre.z).magnitude);
                if (rRadius > 2.5f) DrapeRing(rCentre, rRadius, new Color(1f, 0.35f, 0.25f, 0.9f)); else ringLr.enabled = false;
            }
            return;
        }
        float dd = (sp - rPts[rPts.Count - 1]).magnitude;
        if (dd > 6f && GroundAt(sp, out var gp)) { rPts.Add(sp); rGround.Add(gp); rLen += dd; }
        if (rLen > 14f && Sel.Count > 1 && OwnSelection) rLine = true;
        if (rLine) DrapeLine(rGround, rFight ? new Color(1f, 0.82f, 0.35f, 0.95f) : new Color(0.96f, 0.98f, 0.78f, 0.95f));
    }

    void RightUp(Vector2 sp, bool shift)
    {
        bool circle = rCircle && rRadius > 2.5f, line = rLine && rGround.Count > 1; bool fight = rFight || armed == Armed.Fight;
        rdrag = false; lineLr.enabled = false;
        if (armed == Armed.Guard) { GuardAt(sp); return; }
        if (armed == Armed.Ping || armed == Armed.Missile || armed == Armed.Build || armed == Armed.Rally || armed == Armed.Patrol || armed == Armed.Ground) { SetArmed(Armed.None); return; }
        if (!OwnSelection) { SetArmed(Armed.None); ringLr.enabled = false; return; }
        var kbd = Keyboard.current;
        if (kbd != null && (kbd.leftCtrlKey.isPressed || kbd.rightCtrlKey.isPressed) && !circle && GroundAt(sp, out var ag))
        {   // (27.29) Ctrl+right-click: attack ground
            int n = game.OrderGround(Sel, ag);
            hud?.Toast(n > 0 ? $"{n} unit{(n == 1 ? "" : "s")} firing at the spot" : "Nothing selected can fire at the ground.", n == 0); return;
        }
        if (circle)
        {
            int n = game.OrderArea(Sel, rCentre, rRadius);
            ringFade = 1.4f;
            hud?.Toast($"Attack area: {n} target{(n == 1 ? "" : "s")} in the circle");
        }
        else
        {
            ringLr.enabled = false;
            if (line) game.OrderSlots(Sel, LineSlots(rGround, Sel.Count(u => u.alive && !u.def.isStatic)), fight);
            else IssueAt(sp, fight);
        }
        if (armed == Armed.Fight && !shift) SetArmed(Armed.None);
    }

    void CancelRightDrag() { rdrag = false; lineLr.enabled = false; ringLr.enabled = false; }

    /// a plain right-click: attack the enemy under the cursor, escort the friendly unit under it, else go there
    void IssueAt(Vector2 sp, bool fight)
    {
        if (!OwnSelection) return;
        var hit = UnitAt(sp, u => !u.selected);
        if (hit != null && hit.army != game.player) { game.OrderAttack(Sel, hit); return; }
        if (hit != null && game.IsLandingCraft(hit) && Sel.Any(u => u.infantry && u != hit))
        {   // (27.28) infantry onto a landing craft
            int nb = game.OrderBoard(Sel, hit);
            hud?.Toast(nb > 0 ? $"{nb} boarding the {hit.def.name} ({hit.cargo.Count + nb}/{game.CarryOf(hit)})" : $"The {hit.def.name} is full", nb == 0);
            return;
        }
        if (game.Building && Rovers.Count > 0 && GroundAt(sp, out var sg))
        {   // (27.29) rovers onto one of your building sites: help build it
            var site = game.PlotAt(sg, 1.5f);
            if (site != null && site.z.owner == game.player && site.fac != null && site.fac.state == "building" && !site.fac.selfBuild)
            {
                int n = game.AssignBuilders(Rovers, site);
                hud?.Toast($"{n} rover{(n == 1 ? "" : "s")} to the {game.FacName(site.fac.type)} site"); return;
            }
        }
        if (hit != null && hit.structure) hit = null;   // your own building: a move to there
        if (hit != null && Sel.Any(u => u != hit && !u.def.builder))
        {   // right on a friendly unit: guard it
            Vector3 s = cam.WorldToScreenPoint(hit.Pos + Vector3.up * 0.8f);
            float tight = (hit.def.isVeh ? 12f : 8f) * Mathf.Min(1.6f, 95f / Mathf.Max(1f, rts ? rts.distance : 110f) + 0.4f) * Screen.height / 900f;
            if (s.z > 0f && ((Vector2)s - sp).magnitude < tight * 2.2f) { GuardOrder(hit); return; }
        }
        if (GroundAt(sp, out var gp)) game.OrderMove(Sel, gp, fight);
    }

    void GuardAt(Vector2 sp)
    {
        SetArmed(Armed.None);
        if (!OwnSelection) return;
        var t = UnitAt(sp, u => u.army == game.player && !u.selected);
        if (t != null) GuardOrder(t); else hud?.Toast("Click one of your units to guard it.");
    }

    void GuardOrder(DawgsUnit t)
    {
        int n = Sel.Count(u => u != t && u.alive);
        if (game.OrderGuard(Sel, t)) hud?.Toast($"{n} unit{(n == 1 ? "" : "s")} guarding the {t.def.name}");
    }

    /// n points evenly along the line the player drew
    static List<Vector3> LineSlots(List<Vector3> g, int n)
    {
        var res = new List<Vector3>(); if (g.Count == 0 || n <= 0) return res;
        var seg = new float[g.Count];
        for (int i = 1; i < g.Count; i++) seg[i] = seg[i - 1] + new Vector2(g[i].x - g[i - 1].x, g[i].z - g[i - 1].z).magnitude;
        float L = seg[g.Count - 1];
        for (int k = 0; k < n; k++)
        {
            float t = n == 1 ? L / 2f : L * k / (n - 1); int i = 1; while (i < g.Count - 1 && seg[i] < t) i++;
            Vector3 a = g[Mathf.Max(0, i - 1)], b = g[Mathf.Min(g.Count - 1, i)]; float sl = i < g.Count ? seg[i] - seg[i - 1] : 0f; if (sl <= 0f) sl = 1f;
            res.Add(Vector3.Lerp(a, b, Mathf.Clamp01((t - seg[Mathf.Max(0, i - 1)]) / sl)));
        }
        return res;
    }

    void DrapeLine(List<Vector3> pts, Color col)
    {
        lineLr.positionCount = pts.Count;
        for (int i = 0; i < pts.Count; i++) { var p = pts[i]; p.y = game.GroundY(p) + 0.3f; lineLr.SetPosition(i, p); }
        lineLr.startColor = lineLr.endColor = col; lineLr.enabled = true;
    }

    void DrapeRing(Vector3 c, float r, Color col) { Drape(ringLr, c, r, col); ringFade = 0f; }

    /// a ring on the ground (over water, on the water)
    void Drape(LineRenderer lr, Vector3 c, float r, Color col)
    {
        int n = 72; lr.positionCount = n;
        float wy = DawgsWater.Instance ? DawgsWater.Instance.WaterY : -999f;
        for (int i = 0; i < n; i++)
        {
            float a = i * Mathf.PI * 2f / n; var p = c + new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a)) * r;
            p.y = Mathf.Max(game.GroundY(p), wy) + 0.35f; lr.SetPosition(i, p);
        }
        lr.startColor = lr.endColor = col; lr.enabled = true;
    }

    public void SelectAllMilitary()
    {
        var all = game.units.Where(u => u.alive && u.army == game.player && u.Military && !u.def.isStatic && !u.structure).ToList();   // (27.29) not turrets or emplacements
        Select(all); hud?.Toast($"{all.Count} military units selected");
    }

    void SaveGroup(int d)
    {
        if (!OwnSelection) return;
        groups[d] = Sel.ToList(); foreach (var u in Sel) u.group = d;
        hud?.Toast($"Group {d} saved ({Sel.Count})");
    }

    void RecallGroup(int d)
    {
        if (!groups.TryGetValue(d, out var g)) return;
        g.RemoveAll(u => u == null || !u.alive);
        if (g.Count == 0) return;
        Select(g);
        if (Time.unscaledTime - groupT[d] < 0.4f) JumpTo(g.Aggregate(Vector3.zero, (s, u) => s + u.Pos) / g.Count);
        groupT[d] = Time.unscaledTime;
    }

    /// (27.29) the base's Zoom in: close over it
    public void ZoomTo(Vector3 p) { JumpTo(p); if (rts) { rts.distance = Mathf.Max(rts.minDistance, 55f); rts.Apply(); } }
    public void JumpHome() { var h = game.Home(game.player); if (h != null) JumpTo(h.pos); }
    public void JumpTo(Vector3 p)
    {
        var rc = cam ? cam.GetComponent<DawgsRtsCamera>() : null;
        if (rc) { rc.target = new Vector3(p.x, 0f, p.z); rc.Apply(); }
    }

    // ---------------------------------------------------------------- (27.29) the web game's patrol drawn by dragging
    void PatrolDrag(Vector2 mp)
    {
        if (!patDraw)
        {
            if ((mp - dragStart).magnitude <= 6f) return;
            patDraw = true; patPath.Clear();
            if (GroundAt(dragStart, out var a)) patPath.Add(a);
        }
        if (!GroundAt(mp, out var p)) return;
        if (patPath.Count == 0 || new Vector2(p.x - patPath[patPath.Count - 1].x, p.z - patPath[patPath.Count - 1].z).magnitude > 3f) patPath.Add(p);
        patLr.positionCount = patPath.Count;
        for (int i = 0; i < patPath.Count; i++) patLr.SetPosition(i, patPath[i] + Vector3.up * 0.4f);
        patLr.enabled = patPath.Count > 1;
    }
    void PatrolDrawn(bool shift)
    {
        patDraw = false; patLr.enabled = false;
        if (patPath.Count < 2 || armed != Armed.Patrol) { patPath.Clear(); return; }
        // thin the route to at most 12 stops, evenly along its length
        float len = 0f; for (int i = 1; i < patPath.Count; i++) len += Vector3.Distance(patPath[i - 1], patPath[i]);
        int n = Mathf.Clamp(Mathf.CeilToInt(len / 25f) + 1, 2, 11);   // with where each unit starts: 12 stops
        var stops = new List<Vector3> { patPath[0] }; float step = len / (n - 1), acc = 0f, next = step;
        for (int i = 1; i < patPath.Count && stops.Count < n - 1; i++)
        {
            float d = Vector3.Distance(patPath[i - 1], patPath[i]);
            while (acc + d >= next && stops.Count < n - 1) { stops.Add(Vector3.Lerp(patPath[i - 1], patPath[i], (next - acc) / Mathf.Max(1e-4f, d))); next += step; }
            acc += d;
        }
        stops.Add(patPath[patPath.Count - 1]); patPath.Clear();
        int k = 0;
        for (int i = 0; i < stops.Count; i++) k = game.OrderPatrol(Sel, stops[i], shift || i > 0);
        if (k == 0) hud?.Toast("Nothing selected can patrol.", true); else hud?.Toast($"Patrolling a {stops.Count}-stop route");
        if (!shift || k == 0) SetArmed(Armed.None);
    }
}

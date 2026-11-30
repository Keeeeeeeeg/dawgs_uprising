# H-175 Howitzer — Claude Integration Handoff

Branch: `howitzer` (branched from `main`)  
Baked for the live web game (`26.17+` claude.ai artifact) at **4096×4096** (`2048×2048` LOD, `4096×256` tread strip).

## Files Added
* **Blender source & baker:**
  * `blender/scripts/vehicles/how.py` — v5 high-poly generator (1,980 parts, `HOW_QA issues 0`, `track_clashes 0`, `wheel_clashes 0`): wrap-around rear track fairings & angled skirts, removed front mudflap, larger front off-road tyres inside unchanged fenders, and rear cab driver entry/exit hatch.
  * `blender/scripts/vehicles/vbake_how.py` — 4096 Cycles bake + `v_how.json` exporter (preserves hollow bored-out barrel & open-window muzzle brake).
  * Local desktop `.blend`: `C:\Users\Keeg\3D Objects\DawgsUprising\work\veh\how\bake.blend` (open directly in Blender GUI to inspect).
* **Game-ready baked assets (`web/howitzer/`):**
  * `web/howitzer/v_how.json` — quantized geometry + `rig` metadata.
  * `web/howitzer/tex/how_v_c.jpg`, `how_v_n.jpg`, `how_v_m.png` (4096 color/normal, 2048 team+glow mask).
  * `web/howitzer/tex/how_vL_c.jpg`, `how_vL_n.jpg`, `how_vL_m.png` (far LOD).
  * `web/howitzer/tex/how_t_c.jpg`, `how_t_n.jpg` (scrolling rear tread strip).
* **Interactive browser verification:**
  * `web/howitzer/preview.html` — standalone Three.js r128 test page demonstrating deploy/stow spades, turret traverse, ballistic barrel elevation, cradle/barrel recoil, hull firing lurch, muzzle-brake side smoke jets, sliding bustle doors + 3D brass casing physics, and visible arcing 175mm round + light trail.

---

## Live `web/live/index.html` Integration Spec (for Claude)

### 1. Register `VTEX.how` & publish textures
* Copy `web/howitzer/tex/*` into `tex/veh/` on the live claude.ai artifact.
* Embed `web/howitzer/v_how.json` into `tex/veh/vtex.js` as `VTEX.how = ...`.

### 2. `BALANCE.units.how` (`deploy: 1.4`)
Add `deploy: 1.4` to `BALANCE.units.how` so the SIM's existing `d.deploy` pack-up/deploy logic (shared with `spg`) pauses movement until `spades` plant/stow cleanly:
```js
how: {name:'Howitzer', hot:'L', cost:170, mp:2, hp:160, speed:3.2, range:52, minR:13, dmg:95, rof:6.5, acc:.65, splash:6.5, weapon:'artillery', armor:'veh', build:40, arm:1, deploy:1.4},
```

### 3. `vkMesh` extensions for `how` (`gunPivot`, `cradle`, `barrel`, `spades`, `doors`, `wheels`)
```js
// In vkMesh(u) when R.gunPivot && R.cradle exist:
if (R.spadePivot && T.parts.spades) {
  const sg = new THREE.Group();
  sg.position.set(...R.spadePivot);
  m.add(sg);
  const sm = add('spades', sg);
  sm.position.set(-R.spadePivot[0], -R.spadePivot[1], -R.spadePivot[2]);
  ud.spades = sg;
  ud.spadeProg = u.deployed ? 1 : 0;
}
if (R.doors) {
  ud.doors = R.doors.map(([dn, dv]) => ({ mesh: add(dn, tb), dv }));
  ud.doorOpen = 0; ud.doorHold = 0; ud.ejectT = -1;
}
if (R.gunPivot && R.cradle) {
  const gg = new THREE.Group();
  gg.position.set(R.gunPivot[0] - R.pivot[0], R.gunPivot[1] - R.pivot[1], R.gunPivot[2] - R.pivot[2]);
  tur.add(gg);
  const cm = add(R.cradle, gg);
  cm.position.set(-R.gunPivot[0], -R.gunPivot[1], -R.gunPivot[2]);
  const bg = new THREE.Group();
  gg.add(bg);
  const bm = add(R.guns[0], bg);
  bm.position.set(-R.gunPivot[0], -R.gunPivot[1], -R.gunPivot[2]);
  const mz = new THREE.Object3D();
  mz.position.set(R.muz[0][0] - R.gunPivot[0], R.muz[0][1] - R.gunPivot[1], R.muz[0][2] - R.gunPivot[2]);
  bg.add(mz);
  ud.gunGroup = gg; ud.barrels = [bg]; ud.muz = [mz]; ud.bk = [0];
}
if (R.ejectPos) {
  ud.ejectObj = new THREE.Object3D();
  ud.ejectObj.position.set(...R.ejectPos);
  tb.add(ud.ejectObj);
}
```

### 4. `vkFrame` & Firing Effects
1. **Spades & Gun Elevation:**
   * Interpolate `ud.spadeProg` toward `u.deployed ? 1 : 0` (`dt / R.deploy`), setting `ud.spades.rotation.z = -(R.spadeStowAng + (R.spadeDeployAng - R.spadeStowAng) * ud.spadeProg)`.
   * Compute target distance `d` and ballistic elevation `theta = (45 + 17 * clamp((52 - d) / (52 - 13), 0, 1)) * Math.PI / 180` (or `R.gunStowPitch` when moving/undeployed) and smoothly drive `ud.gunGroup.rotation.z`.
2. **Barrel Recoil inside Cradle + Hull Lurch:**
   * `ud.barrels[0].position.x = -ud.bk[0] * R.recoil` (inside `gunGroup`, so recoil travels along the elevated barrel axis while `cradle` stays fixed!).
   * Apply a decaying rear kick (`R.lurch`) and pitch opposite the turret firing yaw on the hull group (`m` / inner hull wrapper).
3. **Muzzle-Brake Side Smoke Jets:**
   * On `artillery` shot (`w === 'artillery'` in the shot handler), transform `side = (0, 0, 1)` by muzzle world quaternion and emit two opposing lateral gas/smoke bursts perpendicular to the muzzle brake (`±side * 7..13 m/s`).
4. **Sliding Bustle Doors & Capped Brass Casing Pool:**
   * Trigger `ud.ejectT = 0.28` on shot; when it hits 0, hold `ud.doorHold = 0.55` (sliding `doorL`/`doorR` along `dv` by `ud.doorOpen`) and spawn a brass cylinder from a **capped pool of 32 casings** at `ud.ejectObj` with rearward `R.ejectDir` velocity, gravity (`-14.5 m/s²`), up to 3 ground bounces, and fade-out at `3.5..4.1 s`.
5. **Matching Ballistic Arc & Visible 175mm Shell:**
   * Replace linear `arc = dist * 0.42` for `how` artillery with the parabolic tangent-matched height `hPeak = (horizDist / 4) * Math.tan(theta)` using `y += 4 * hPeak * k * (1 - k)` so the shell exits at the exact barrel elevation angle, renders as a visible 3D shell aligned to `(x2-x, y2-y, z2-z)`, and leaves an amber-orange glowing light trail (`0xff9a40`) + smoke wake.

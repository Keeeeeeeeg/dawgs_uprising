# Dawgs Uprising: handoff for a new Claude chat (2026-11-28, after 26.93)

Written by Claude at the end of a long session with Andrew. Read this first, then work from the live artifact and this folder.

## Where things are
- **The live game**: the shared claude.ai artifact https://claude.ai/code/artifact/f19e611d-226f-4d81-b847-d27ca14a589b
  (short link claude.ai/artifact/WqVeoPojxcumQAcHMH8c82). Shared with the org; others (Keegan, Chris, other Claude
  sessions) also publish to it. Live version at last update: **26.93 "Rally Forward"** (artifact version id 1795924535-5403).
- **The repo**: `Keeeeeeeeg/dawgs_uprising` (Keegan's), Andrew's clone at `C:\Users\andre\Documents\GitHub\dawgs_uprising`.
  The game itself is NOT kept in the repo (only snapshots: `web\26.79\` = code of 26.79). Blender sources are in `blender\veh2\`.
  Andrew commits/pushes with GitHub Desktop (Claude has no git/shell on his PC, only file read/write).
- **This folder** (`tools\claude_pipeline\`): the helpers the old cloud workspace used (it is gone in a new chat).

## Standing rules (from Andrew)
- **Keep `web/live` current** (from 2026-11-29, for Antigravity's local playtests): after every publish, copy the changed published
  files (and any new upload-store files into `web/live/_blob/`) into Andrew's clone, update `web/live/VERSION` and the "Current copy"
  line in `web/live/README.md`; Andrew commits "<version> <name>" and tags v<version>. web/live = the artifact as published plus
  `_blob/` (the asset store), served with `python -m http.server` from web/live. First copy: 26.93 (2026-11-29, 629 files, ~200 MB).
  Current copy: 27.6. Antigravity edits web/live locally while it playtests: before overwriting a file there, diff it against the
  last published copy and keep any unpublished edits (26.96: its city-kit line went to patches/citykit_wip_reapply.py; its
  models.js changes were left in place). Antigravity's patch scripts are written against the version it pulled: rebase them onto
  live (26.96: roads_patch.py -> roads2_patch.py).
  Files sent to his PC through the file transfer get a C2PA manifest added to media (images/audio); text files stay exact.
- You may keep going with the next changes and publish as you go. Every publish:
  bump GAME_VERSION and add a newest-first CHANGELOG entry (`by:'Andrew'`, today's date) in js/menus.js;
  run the quick test (`tools/quick-test.js` inside the artifact; publish only on PASS; it can flake on slowness, rerun);
  re-read the live artifact first and build on its current files (others publish too); never pass `capabilities`.
- Keegan approves designs: never say he approved something. Don't reproduce brand/franchise insignia (e.g. left the eagle
  emblem off the Light AA). Downloads need Andrew's OK (texture/sound packs are fine). Never handle passwords/keys/tokens.
  Raw Sonniss sound files never go in the public repo. Andrew's email is private.
- Git commit messages end with Co-Authored-By / Claude-Session lines when Claude writes commits.

## How a version is made (the old pipeline)
1. Get the live site locally: read the artifact (page) and its js files with the Artifact tool (paths js/sim.js, js/battle.js,
   js/menus.js, js/editor.js ...; big assets data/*.js, tex/... only when needed). Build a site folder: index.html + js/ + data/ + tex/.
2. Change it with a patch script (examples in `patches/`): `dsite.py` (Site: loads index.html + js/*.js, `rep()` replaces an
   anchor that must be unique, `save()`, `stamp()` sets each script tag's ?v= to the file's hash) and `common.py`
   (`bump()` = new version + changelog entry). Pattern: `copy_site(src, dst); S=Site(dst); S.f['js/menus.js'], nv = bump(...); S.rep(old, new); S.save(); S.stamp()`.
3. Test: `node tools/quick-test.js <site> --assets <site>`; Playwright screenshots in `tests/` (tshot/wshot = Great Isthmus views,
   vis*/visr/visa = Devtest close-ups of a unit, wpath = pathing checks, wrun = all-AI battle for errors). Serve with
   `python3 -m http.server 8777 --bind 127.0.0.1` from the folder holding the site.
4. Publish with the Artifact tool to the artifact URL: file_path = the page, `files` = only the changed files (js/..., tex/...).
   Read the live page in full first; if refused because files changed, re-read them, re-apply the change, publish again.
   Changed textures need cache versions: `VK_TEXV` entries in battle.js (tex/veh/<key>_v_*), `BT_V` (unit pictures tex/thumbs/<key>.webp),
   and the index.html FILES entry for tex/veh/vtex2.js (?v= hash + byte size). The *_patch.py scripts for vehicles do this.

## Blender vehicles (the current way to make them)
Modelled from Andrew's concept sheets as real geometry, small detail baked into the game model's normal map, weathered like
the Pillbox. Sources in the repo `blender\veh2\`: `vk2lib.py` (kit), `sam2.py` (Heavy AA + shared helpers + `weather()`),
`rover2.py` (Construction Rover), `flak2.py` (Medium AA), `qaa2.py` (Light AA), `vehcommon.py` (paint copies, wheel, spring, barrel).
- Build/look (cloud bpy 5.x, Cycles CPU): `blender/build.py <module>` then `blender/look.py` renders (env MOD, PFX).
- Bake: `MOD=flak2 AOS=32 python3 veh_bake.py 2048` (~12-20 min; no hidden-face stripping: it caused see-through holes).
  Rover/Heavy AA have their own `rov_bake.py` / `sam_bake.py`. Then weather: `pack/veh_weather.py out <key>` (or rov_/sam_weather).
- Pack into a site: `blender/pack.py <bake out> <site> <key...>` -> tex/veh/<key>_v_*.jpg/png + tex/veh/vtex2.js;
  unit picture: `blender/thumb.sh <site> <key>` (uses bthumb.py; fix its /home/claude paths). Then a patch like `patches/aa2_patch.py`.
- Hole check: `blender/holes_render.py` (game model, back faces culled, magenta behind) before publishing.

## Recent versions (this session)
26.73 Heavy AA rebuilt + rust · 26.74 silhouette strategic-zoom icons · 26.75/26.76 (other sessions: oil & snow, map editor)
· 26.77 Great Isthmus: Crossway's city wall moved out round the whole city (walls.townBig, map `bigWalls`) · 26.78 Heavy AA
see-through holes fixed · 26.79 Construction Rover rebuilt · 26.80 Medium AA (MAA-88) + Light AA rebuilt · 26.81/26.82/26.85 (other chats: map room, way out, editor game view) · 26.83 wheels roll (wheels_patch.py)
· 26.84 Howitzer rebuilt (how2.py, how_patch.py: tracks scroll the Light Tank's tread strip via rig.trkTex, gun lobs via rig.lobEl) · 26.86 Howitzer range 104 + a rover pathfinding slowdown fixed (howrange_patch.py)
· 26.87 gathering arrow for big group moves (gather_patch.py) · 26.88 drag a patrol line; Great Isthmus renamed Great Clench (patline_patch.py)
· 26.89 units drive over the HQ/fort spawn hatch, crouching troops no longer sink into raised roads (ground_patch.py: unitGround)
· 26.90 Devtest land expanded, Test Town walled like Crossway (devland_patch.py)
· 26.91 Crossway's great wall rebuilt in Blender from Andrew's concept (blender\veh2\cw2.py kit cwall: seg, segS, pier, tower, gate;
  cw_weather.py weathering; look_cw.py renders; cwall_patch.py: cwMat/cwMerge in battle.js, towerH 9, no apartment stacks).
  Bake: `MOD=cw2 AOS=32 python3 veh_bake.py 2048`, then `cw_weather.py out cwall`, then cwall_patch.py (packs with LUM=.26).
· 26.92 Flamethrower Emplacement rebuilt (blender\veh2\flamer2.py: pillbox.py's tower + a flame projector turret, fuel tanks;
  `MOD=flamer2 AOS=32 python3 veh_bake.py 2048` (veh_bake.py now takes a module's PATCH = parts on a tiny fixed atlas corner, e.g. the
  razor wire, and JOIN = parts exported together), then `EP=.09 EPR=.11 FADE=.55 python3 pack\veh_weather.py out flamer` (the
  Pillbox's weathering settings), then flamer_patch.py (VKX.flamer; no revetment/lift/far LOD, like the Pillbox)).
· 26.93 big group moves form up on the unit nearest the destination, units head in at full speed until they reach their place (gather2_patch.py).
· 26.94 Open Road (another chat of Andrew's: road types, editor overpasses; sim/battle/editor/menus).
· 26.95 Clean Lines (ui_patch.py): the quick-action strip wraps (container query on #card), fortification cards show the gun's own
  picture (FORT_UNIT: aa->aagun, pillbox, flamer; tex/thumbs/pillbox|flamer.webp from blender/bthumb.py: FRAMEZ frames the turret,
  FLAME adds an emissive flame burst at rig.muz), short card labels (CARD_SHORT), ARMIES/MESSAGES/toast contrast, no trees or
  ground cover within wall.ap+8 of a bigWall zone.
· 26.96 Highway Network (roads2_patch.py, Antigravity's roads_patch.py rebased onto 26.94/26.95): shared trunk routing (A* reuse
  cost .08, markShared/snapShared), duplicate-run culling, solid centre lines, stop bars and junction pads, highways double yellow +
  lane dashes, units sample unitGround (+1.2 m) for groundAlign/legIK. Tests: tests/mapshot.js (Great Clench overview + junctions).
· 26.97 True Frame (another chat: the Zeppelin's death frame follows the true hull).
· 26.98 Clear Field (nociv_patch.py): Grand Strategy removed (Andrew: deprecated): BALANCE.civ, the nation layer and espionage in
  sim.js, the civ-only factions, Rebels, Agent and Colonist units, makeCivMap/civworld; the Nation UI in battle.js; the setup screen in
  menus.js; Shift+N in keys.js; the screens and styles in index.html; the full test's Grand Strategy mode. models.js untouched (the
  Agent car and the three nations' flags stay as unused art). Skirmish lockstep hashes identical to 26.96.
· 26.99 Signed (Chris: changelog entries carry his name).
· 27.0 Open Lanes (roadclear_patch.py; common.bump now rolls 26.99 -> 27.0 as the changelog always has): ROADE in battle.js = 1 m raster of distance from the nearest road's DRAWN edge (roadHalf:
  3.1 m, highway 6.2, dirt 2.3; L.hw); terrain props within c.r+1 of the asphalt are dropped via G.dropProps (sim too, deterministic:
  roads are laid identically on every screen before tick 0); FLAV nearStreet uses L.hw; rocks (put + open scatter), trees, suburb
  houses and ground cover (FOLK.size*.6) check roadEdgeD. Bridges: alignBridges() puts a crossing road on the bridge axis from 12 m
  before the deck to 12 m past it; a bridge no road crosses gets a spur from the nearest road on each side; road ribbons run up to the
  deck (onBridge s0-5.6/r0+.4); the low bridge deck is continuous tilted beams over the max ground across its width, in OVL (after
  setPaved, so the sim is unaffected), abutments under the deck. Tests: tests/bridgeshot.js (road offset at each bridge end + shots),
  tests/propcheck.js (props on the asphalt per map: 26.98 had 6/31/17/27 on Devtest/Great Clench/Twin Valleys/Four Crowns, 27.0 0),
  G.dropProps re-counts G.relays (kept by prop index: Rush crashed in relayHeld when an earlier prop was dropped),
  tests/grassshot.js (a verge close-up).
· 27.1 Wild Country, 27.2 Smooth Shores, 27.3 Sea Cliffs (Chris): nothing built on roads/railways, starting buildings kept off
  them, drifting sand/snow veils, ice floes, Blender palms and wildlife (env/wild/wild.js, Quaternius CC0, credits in
  env/wild/credits.json); smooth coastlines with dunes and beach grass; sea cliffs where high ground meets the water.
· 27.4 Sharp Front (Antigravity's balance pass, written against 27.0 in web/live and merged onto Chris's 27.3 with
  `git merge-file` (base = 27.0, ours = live 27.3, theirs = Antigravity's files); it called itself 27.1, renumbered 27.4):
  Sniper/Rocketeer/tank/infantry/heavy-heli numbers, AI mobile-AA cap and late-game reserves, Carrier Battle on the main menu,
  Carrier HUD and menu/tutorial text fixes. Conflicts were only the changelog head and index.html ?v= fingerprints (restamped).
· 27.5 Deep Woods (Chris): forests block vehicles (cleared by artillery/bombs/nukes), infantry concealment in woods, thicker forests,
  lost limbs and better-lying bodies.
· 27.6 Driveways (driveway_patch.py, rebased onto Chris's 27.5): in infBuild, building pads and driveways are no longer paved on a
  map road (roadEdgeL = bilinear ROADE < INF.roadM -.15); a driveway that crosses a road is cut into base-to-road and road-to-building
  pieces whose edge along the road is interpolated onto the road edge and carries no kerb, white line or kerb lights ("open" segments,
  kerb ends capped). The road's own kerb and reflector posts open there too: road kerb pieces live in RKERB and rkerbRefresh() redraws
  them clipped .45 m clear of every base's open edges (INF.gaps) whenever those change. Route prefers the L-shape crossing less road;
  chevrons/zebra/number stay off the asphalt. Core ground (walls, courtyard, forecourt) and city blocks unchanged. Test hooks
  game._inf() (INF.z[id].stat = {rd, open}), game._roadL(x,z). Tests: tests/driveshot.js (finds every building whose line to its
  base crosses a road and shoots it; env CAMD, PITCH, ONLY, OFF).

## Open items / ideas
- Crossway's great wall has one gate; offered more gates. Rover boom reads greyish in snowy light (texture is sand).
- Strategy agreed in discussion: keep the web game as the gameplay prototype; keep making vehicles in Blender (they port to Unity);
  only cheap visual fixes in the web game; port to Unity (repo `unity-slice`) once the design settles. Option: export Unity-ready
  files from each bake.
- The new wall's atlas is 2048 (~30 texels/m); a 4096 bake is the next step if it looks soft up close.
- GitHub (from 2026-11-28, Andrew's call): Claude pushes its changes itself to a `claude/...` branch of the repo with a pull request for Keegan,
  and copies the same files into Andrew's local clone. Never push raw Sonniss files, keys or private data; keep big bake outputs out.
  The old cloud session could not push (repo not one of its sources): start a session with the repo added as a source to push.
- Queued requests: none.

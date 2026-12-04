# Dawgs Uprising: handoff for a new Claude chat (started 2026-11-28; updated 2026-12-03, after 27.34)

Written by Claude during long sessions with Andrew. Read this first, then work from the live artifact and this folder.
The "Recent versions" list below is the history; the sections before it are what a new chat needs to work.

## Where things are
- **The live game**: the shared claude.ai artifact https://claude.ai/code/artifact/f19e611d-226f-4d81-b847-d27ca14a589b
  (short link claude.ai/artifact/WqVeoPojxcumQAcHMH8c82). Shared with the org; others (Keegan, Chris, other Claude
  sessions) also publish to it. Live version at last update: **27.34 "Garages"** (artifact version id 1796323429-5a7f),
  472 published files + 232 upload-store files (Chris added the Ring Farm models/textures to the store in 27.26).
- **The repo**: `Keeeeeeeeg/dawgs_uprising` (Keegan's, public), Andrew's clone at `C:\Users\andre\Documents\GitHub\dawgs_uprising`.
  `web\live\` holds a full copy of the published game (+ `_blob\` = the upload store), kept current after every publish (rule
  below); older code snapshots like `web\26.79\` are history. Blender sources are in `blender\veh2\`.
  Andrew commits/pushes with GitHub Desktop. Claude reaches his PC (Windows, "desktop-k6voifl") only through the file bridge:
  list, stage (copy up), commit (write back, with an mtime guard). There is NO shell there: Claude cannot delete, move or rename
  files on his PC; name them for Andrew instead. His PC also runs local MCP servers (Blender, Godot, unity-mcp).
- **GitHub branches** (as of 2026-11-30): `main` (Andrew's pushes: "more shid" cb8c8e9 is the latest, in 27.23), `howitzer`
  (Keegan's vehicle branch: ad66626 "howitzer v5", in 27.19), `claude/repo-setup` (PR #8, open), `web-pipeline-docs` (PR #1, open),
  and the Godot/Unity port branches `sim-phase1`, `sim-phase2`, `skeleton`, `unity-switch` (untouched since 2026-11-01).
  When Andrew says "pull Keegan's/our changes from GitHub": list the branches, the latest commits on each, and open PRs; compare
  with what the version history below says is already in. Keegan ships a vehicle as a branch with `web/<key>/v_<key>.json` (the
  VTEX entry), `tex/` (maps), `preview.html` and `docs/<key>-handoff.md` (how the game should drive it): follow the handoff.
- **This folder** (`tools\claude_pipeline\`): the helpers the old cloud workspace used (it is gone in a new chat), the build
  script of every version in `patches\` (`<name><version>_build.py`, `*_patch.py`), and the test scripts in `tests\`.
- **Antigravity**: Andrew's local coding agent. It edits `web\live\` directly and playtests it (python -m http.server from
  web\live). See "Working alongside Antigravity" below.

## Standing rules (from Andrew)
- **Keep `web/live` current** (from 2026-11-29, for Antigravity's local playtests): after every publish, copy the changed published
  files (and any new upload-store files into `web/live/_blob/`) into Andrew's clone, update `web/live/VERSION` and the "Current copy"
  line in `web/live/README.md`; Andrew commits "<version> <name>" and tags v<version>. web/live = the artifact as published plus
  `_blob/` (the asset store), served with `python -m http.server` from web/live. First copy: 26.93 (2026-11-29, 629 files, ~200 MB).
  The current copy is in `web/live/VERSION`. Antigravity edits web/live locally while it playtests: never overwrite its unpublished
  edits; merge (see "Working alongside Antigravity"). Antigravity's patch scripts are written against the version it pulled:
  rebase them onto live (26.96: roads_patch.py -> roads2_patch.py). Then suggest Andrew's commit message "<version> <name>" + tag.
  Files sent to his PC through the file transfer get a C2PA manifest added to media (images/audio); text files stay exact.
- You may keep going with the next changes and publish as you go. Every publish:
  bump GAME_VERSION and add a newest-first CHANGELOG entry (today's date) in js/menus.js; `by` is whose session made the change
  ('Andrew', 'Keegan', 'Chris'; 'Andrew, Keegan' when one build carries both); player-facing text only (no code names);
  run the quick test (`tools/quick-test.js` inside the artifact; publish only on PASS; it can flake on slowness, rerun);
  re-read the live artifact first and build on its current files (others publish too); never pass `capabilities`.
- **Testing (Andrew, 2026-11-30): run the quick test after the changes, publish, and Andrew checks the visuals in the live game and
  says if anything is off.** Don't spend many minutes on screenshot passes in the cloud browser (no GPU, see below); use one only
  when a change can't be judged any other way. The leak check (tests/retainers.js), the 8-army Great Clench load and the fog view
  are only needed when the battle's start-up/teardown, memory or fog code changes. Logic checks without drawing (window.__noRender)
  are cheap and fine.
- **Keep the published file count down (Andrew, 2026-11-30).** A version holds at most 511 published files (256 MB). New assets
  go to the upload store (js/assets.js DAWGS_ASSETS); when the count gets tight, remove published files the game no longer loads
  (27.20 did 53) rather than growing the store. After 27.20: 458 published; 27.24: 461.
- **Do not regress** (Andrew asked to keep these intact in every build; merge around them):
  27.15 intersection guards (roadsMeetNear, orphan-stub guard, hub merge at mw*2.15, nearHub 7.5 m, CCW arm sort, monotonic fillets);
  27.16 farmhouse/windmill, road fixes (cleanRoad, smoothRun, U-turn loop drop, Bezier loft) and solid railway ballast;
  27.18 road/crossing polish (polygonOffset order Road -5.5 < Ramps -6.2 < Stripes -7.0 < Deck -8.5 < Hazard/stop bars -9.5 <
  Rails -10.5, xingRoadTop, skewExtra, stopLineTex, roadSurfMat, edgeLineMat, rkerbRefresh addTri);
  27.13 leak cleanup (every new window.__* hook a battle sets must be added to LETGO()'s list, or the old battle stays in memory);
  27.17 fog veil FOG_LIFT .6 m; 27.21/27.22 walled ports (sea wall on the shoreline, inPortYard exclusions, piers on one quay only).
- Keegan approves designs: never say he approved something. Don't reproduce brand/franchise insignia or names (e.g. left the
  eagle emblem off the Light AA; Antigravity's port kit carries a "Halo/UNSC" code comment in data/port-data.js: keep such names
  out of changelogs and anything players see, and mention them to Andrew). Downloads need Andrew's OK (texture/sound packs and the
  repo's own files for a requested integration are fine). Never handle passwords/keys/tokens.
  Raw Sonniss sound files never go in the public repo. Andrew's email is private.
- Git commit messages end with Co-Authored-By / Claude-Session lines when Claude writes commits.

## Working alongside Antigravity (lessons from 2026-11-29/30)
- Antigravity saves web/live files every few seconds while it works. Before writing any file there: stage it, three-way merge
  (`git merge-file -p ours base theirs`: base = the last GitHub commit or the last published copy of that file, ours = Claude's
  build, theirs = the staged clone file), `node --check` the result, then commit with `expectedMtimeMs` = the staged mtime.
  If the commit is refused (the file changed), stage again, merge again and commit straight away; don't keep racing while it is
  active: wait until it is idle, or leave the change as a patch script in patches\ for it to apply.
- 2026-11-30: during such a race an older battle.js (merged earlier and refused) ended up on disk and Antigravity's last edits
  were lost for a while; 27.21 restored them from a staged copy. After writing, stage the file again and check its hash is what
  you wrote; keep the staged copies of its files until the next publish.
- After Claude writes into web/live, tell Andrew to have Antigravity reload those files before it continues.
- Antigravity's runs can stop at a rate limit mid-task. To pick up its work: list web/live recursively, take the files with an
  mtime newer than the last publish, diff them against the last GitHub commit (its WIP), ask Andrew for the prompt it was given,
  and finish from there (27.21). The clone's index.html ?v= stamps may not match its WIP files: harmless locally, restamp on publish.

## Cloud session notes (what works, what is slow)
- The cloud browser renders with SwiftShader (no GPU). Devtest boots in ~2 s and the quick test takes ~40 s, but a rendered
  battle is very slow: a Devtest screenshot takes 3-5 minutes, a Great Clench skirmish takes 3-5 minutes to build and each
  screenshot as long again. A tool call stops after ~10 minutes: run long tests with nohup and poll the log. Small viewports help.
  `window.__noRender = true` (with __dawgsTest) stubs renderer.render only: scene objects, materials and textures are still made,
  so logic and placement checks run fast without drawing.
- Quick test: `node tools/quick-test.js <site> --stamp --assets <site>` (Devtest only: it does not build Great Clench or ports).
- Test hooks with window.__dawgsTest: window.__R = {renderer, scene, meshes, camera}, __setSpeed(v), __proj, __ME(); game._G()
  (the SIM), game._act({k:'devspawn', type, x, z, n, enemy, attack}), game._cam() (pitch, yaw), game._camTo(x, z, dist).
  A Great Clench skirmish without fog: click #playBtn, #startGame, then bootWithT(Object.assign(cfg, {map:'isthmus', fog:false})).
  Top view at yaw 0: screen up = world -z, right = +x; yaw PI flips it.
- Tests added 2026-11-30 (tests\): portshot.js (a port's numbers + top/sea views; env VIEWS="name:dist:pitch:yaw,...", OX/OZ),
  portcheck2.js (no drawing: countryside instances and map props inside walled ports), howstate.js (a Devtest howitzer's deploy,
  gun angle, doors, case). Older: retainers.js, leakprobe.js, failtest.js, memprobe.js (8 armies), fogshot.js, menushot.js.
- Long chats get summarised more than once and slow down; a fresh chat per build or two (reading this file) is faster. Claude
  Projects (beta, enabled in the org 2026-11-30) could hold these rules as project instructions with the repo attached: each
  request then runs as a thread on its own branch with a pull request. A project belongs to one person (not shared); untested
  whether its threads can publish the artifact.

## Artifact and asset notes
- Before publishing, read js/menus.js of the live artifact (its version id tells whether someone published since); a publish is
  refused when someone else published after your last read. `files` takes only the changed files; `{path: null}` removes a
  published file. After publishing, read the changed paths back and compare their sha256 with the local build.
- Upload store: Artifact publish with `asset: true` (to the artifact's url), then `"path": "/_blob/<id>"` in DAWGS_ASSETS. The map
  matches the exact requested path, so it only catches requests without a query: vkTex adds `?v=` only for names in VK_TEXV (a
  store-mapped vehicle map must have NO VK_TEXV entry); mTex always appends `?v=2670m` (marine maps can't be redirected); script
  tags written in index.html are not redirected. Put a copy of every new store file in web/live/_blob/<id>.
- What the loaders really ask for (use this, not a name search, to find unused files; names are built at run time):
  marines (marMat): near <kit>_{body,helmet,weapon}_c.jpg/_n.jpg/_m.png, far LOD only <kit>_allL_c.jpg/_m.png; vehicles (vkMat):
  near <tex>_v_c/_n/_m, far LOD only <tex>_vL_c/_m, oneTex vehicles use their _v maps near and far; treads <trkTex||tex>_t_c/_n;
  ground env/terrain/<f>_c/_n (TEXSET, menu MGND); tex/metal.jpg and tex/cloth.jpg (loadDetail); thumbs tex/thumbs/<type>.webp.
  patches\clean2720.py shows the method (SKINT/VTEX/locals evaluated in node, the loaders' name rules applied).

## Systems added 2026-11-30 (quick reference)
- **Walled ports** (27.21/27.22): BALANCE.walls.port (rect, halfL 26 / halfR 54, front 18, coveB 6.5 / coveR 9 / coveHead 3.5 basin,
  blocks, towers) and per port z.portWall (sim.js layout: `back` from the shoreline sampled across the width, up to 110 m; towers
  placed from the back wall). Local frame: wallLocal/wallWorld, a = along the gate direction (front +, sea -), b = across (+b = the
  halfR side, where the basin sits). The sea-gate is at (back, coveB); the Blender sea wall (port_seawall, 65.2 m) spans b -27.6..37.6
  at fr.x = 5 and a plain section carries it to a wider corner. inPortYard(x, z, m) in battle.js keeps every countryside scatter out
  of the compound (props dropped via G.dropProps, farms/fields, dune grass, rocks, herds, palms, plant(), no gabions). Piers only on
  the b > 0 quay. The Great Clench ports: Ashwick, Varrow, Linden and Kestrel Docks.
- **H-175 Howitzer** (27.19): see the 27.19 entry (rig.gunPivot/cradle/spadePivot/doors/ejectPos/lurch, deploy 1.4 s, howTheta).

## How a version is made (the old pipeline)
1. Get the live site locally: read the artifact (page) and its js files with the Artifact tool (paths js/sim.js, js/battle.js,
   js/menus.js, js/editor.js ...; big assets data/*.js, tex/... only when needed). Build a site folder: index.html + js/ + data/ + tex/.
2. Change it with a patch script (examples in `patches/`): `dsite.py` (Site: loads index.html + js/*.js, `rep()` replaces an
   anchor that must be unique, `save()`, `stamp()` sets each script tag's ?v= to the file's hash) and `common.py`
   (`bump()` = new version + changelog entry). Pattern: `copy_site(src, dst); S=Site(dst); S.f['js/menus.js'], nv = bump(...); S.rep(old, new); S.save(); S.stamp()`.
3. Test: `node tools/quick-test.js <site> --stamp --assets <site>`; Playwright screenshots in `tests/` (tshot/wshot = Great Isthmus views,
   vis*/visr/visa = Devtest close-ups of a unit, wpath = pathing checks, wrun = all-AI battle for errors). Serve with
   `python3 -m http.server 8777 --bind 127.0.0.1` from the folder holding the site.
4. Publish with the Artifact tool to the artifact URL: file_path = the page, `files` = only the changed files (js/..., tex/...).
   Read the live page in full first; if refused because files changed, re-read them, re-apply the change, publish again.
   Changed textures need cache versions: `VK_TEXV` entries in battle.js (tex/veh/<key>_v_*), `BT_V` (unit pictures tex/thumbs/<key>.webp),
   and the index.html FILES entry for tex/veh/vtex2.js (?v= hash + byte size). The *_patch.py scripts for vehicles do this.

## Blender vehicles (the current way to make them)
Modelled from Andrew's concept sheets as real geometry, small detail baked into the game model's normal map, weathered like
the Pillbox. Sources in the repo `blender\veh2\`: `vk2lib.py` (kit), `sam2.py` (Heavy AA + shared helpers + `weather()`),
`rover2.py` (Construction Rover), `flak2.py` (Medium AA), `qaa2.py` (Light AA), `boat2.py` (Gunboat), `vehcommon.py` (paint copies, wheel, spring, barrel).
- Build/look (cloud bpy 5.x, Cycles CPU): `blender/build.py <module>` then `blender/look.py` renders (env MOD, PFX).
- Bake: `MOD=flak2 AOS=32 python3 veh_bake.py 2048` (~12-20 min; no hidden-face stripping: it caused see-through holes).
  Rover/Heavy AA have their own `rov_bake.py` / `sam_bake.py`. Then weather: `pack/veh_weather.py out <key>` (or rov_/sam_weather).
  veh_weather.py knobs (env): EP/EPR edge reach, FADE, and (27.24) RK all rust, RP rust blotches, RC rust in corners (defaults = the
  old look). It re-copies <key>_c.png to <key>_c_clean.png when _c is newer: `touch out/<key>_c_clean.png` before re-weathering.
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
· 27.7 Rough Seas, 27.8 Closed Cliffs (Chris): sea cliffs face the sea and tie back into the land, rebuilt water (camera-following
  wave grid, eight wave trains, depth colour), sea spray (fx/spray_c.webp, new published file), no ice plates.
· 27.9 Road Works (roads279_merge.py): Antigravity's road and railway rework, committed to GitHub as 4859b67 "roads" on top of 27.6
  (battle.js +362/-80, index.html, tex/road_asph_c.jpg, road_asph_n.jpg, road_pad_c.jpg: Blender-baked asphalt, junction pad and
  normal map), merged onto Chris's 27.8 with git merge-file (base 27.6, ours live 27.8, theirs the roads commit): no conflicts.
  Weathered asphalt with road-aligned UVs, smoothed bends, junction hubs with trimmed arms, curved corner fillets and curved kerbs,
  railway ballast/earth bed, sleepers with tie plates and I-beam rails kept off the asphalt, level crossings with an armoured deck,
  barriers, stop lines and signal posts. The 27.6 driveway code (RKERB, rkerbRefresh, INF.gaps) is kept and still opens the road
  kerb at driveways. Antigravity's road WIP should be sent through GitHub like this (commit, then ask for the merge).
· 27.10 Back In (rejoin_patch.py, from Andrew's artifact comment "I cannot join this multiplayer game that I hosted"): the crash
  reports (asset store, application/json, kind dawgs-mp-report) for battle wrls61v9 showed the host's screen left while the other
  two were still building Great Clench, before they had seen it. The player in charge only answers a rejoin for a dropped army,
  and an army never seen is dropped after REJOIN.loadGrace (150 s) while the rejoin gives up after waitMs (45 s); with histEnd 0 it
  never answered at all. Now askedBack(s) (the army's own account asking from a new peer while the old one is gone) drops it after
  REJOIN.askedMs (1.5 s), serve() sends the f=0 settings chunk even with no history, and setBack accepts n>0 || r>=0.
  Test: tests/rejointest.js drives makeNet with a fake room (needs a test copy of menus.js exposing window.__mpT, see the test's
  header): 27.9 no answer in 20 s, 27.10 back in within seconds, with and without turns played. Publishing a new version appears to
  reload open pages (a crash report shows a 27.8 battle dying at the moment 27.9 went live).
· 27.11 Locals / 27.12 Hold the Walls (Chris): a third, hostile side holding every unclaimed base in Skirmish and multiplayer land
  battles (tex/locals/locals.js, tex/marine/loc*, l[ADT]_allL_*, tex/veh/lt[ADT]_v_*; a Locals switch on the Skirmish and lobby screens).
· 27.13 Clean Slate (leak_patch.py, from Andrew's crash notes: Great Clench multiplayer, "the page itself closed" while loading).
  Every battle a page played stayed in memory (crash reports: one player 705 -> 1304 -> 2082 -> 2889 MB, battle after battle, until
  the page died loading the next). What held them, found with tests/retainers.js (heap snapshot, shortest paths from the GC roots to
  each THREE.Scene, minified name Ts): the ground-cover scatter's setInterval (never stopped), a ResizeObserver on #cardGrid, the
  unit-picture queue (TQ) still rendering, window.* hooks (__sprayTick, __fireTick, __jetTick, __JETS, __sandK, __wildK, __wildScare,
  __rkPosts, __roadCF, __counters, __apronJobs, __SETP, __pf, __dc, __fol, __kerbTex, ovlMesh, groundY, unitGround, dawgsR's battle
  objects), the page's buttons' el.onclick handlers (only the newest battle reassigns them), and accessors made inside bootGame (zone
  ring material .color/.opacity, `get G`, `get cam`, `get n`): V8 keeps accessors in hidden-class data the whole page shares (one was
  reached through the menu backdrop's shadow-map material). Now: timers and observers stop with `alive`; destroy() calls LETGO(),
  which nulls those hooks and puts back the on* handlers the battle set (snapshot ONS taken at boot; only functions whose source is
  inside bootGame are touched); the accessors live outside bootGame (__ZSEL_ACC) or are plain properties. `alive`/KILL are declared
  before the boot's try, and a battle that throws while building is torn down the same way (catch: LETGO, AC.abort, renderer dispose
  and a fresh #gl canvas), where it used to stay for good.
  Tests: tests/leakprobe.js (Devtest battles in one page, GC, count scenes/meshes; releases its inspector handles, which otherwise
  keep objects alive and inflate the count): 27.12 kept 2 scenes and ~4,600 meshes per battle (+20-24 MB each on Devtest; far more
  on Great Clench), 27.13 is flat (1 scene = the menu backdrop, 35-40 MB). tests/retainers.js (BATTLES=3 QUITWAIT=15000; WEAK=1 also
  traces weakly held ones): 1 live scene after 3 battles. tests/failtest.js (Devtest whose build throws, then a normal one): 27.12
  2 -> 5 scenes, 27.13 1 -> 1, and the next battle works. When a new leak path appears, run retainers.js and fix the top path.
  Clone: Antigravity's uncommitted airbase work (index.html, js/battle.js, js/sim.js, js/models.js, data/airbase-data.js,
  data/spire-data.js, tex/rwy_asph_*, tex/road_shld_*) was kept: 27.11-27.13 were three-way merged into those files (base 27.10,
  no conflicts; models.js kept in CRLF), and the merged copy passes the quick test.
· 27.14 Crossroads (Antigravity's work from the clone, published by ag2714_build.py): roads and intersections overhaul, grounded
  railroad crossings with ramps, remodeled crossover SUVs (models.js carBody/carTrim), enlarged airbases (sim.js airbase compound,
  54 x 7 m runway, data/airbase-data.js hangars and control tower), the Relay Spire on Great Clench (data/spire-data.js).
  The version was at 508 published files and a version holds at most 511, so the four new textures (tex/road_shld_c.png,
  road_shld_n.jpg, tex/rwy_asph_c.jpg, rwy_asph_n.jpg) went to the upload store and js/assets.js maps them (web/live/_blob/<id>);
  the copies under web/live/tex/ are no longer published. Room left: 1 published file. Put further new assets in the store.
  Leak check (tests/retainers.js) found window.__abMesh (the airbase builder, a function made inside the battle) holding the last
  battle: it, __roadShldMat and __asphPadMat are now released in LETGO(); __abCache and __rwyMat stay (shared caches, no closures).
  Great Clench, 4 armies, software GL: builds without errors, heap about the same as 27.13 (812 vs 836 MB).
· 27.15 Clean Junctions (ag2715_build.py): battle.js exactly as in GitHub commit 52f85c6 "roadstuff" (blob 30ff4fbd, on top of
  27.14), only menus.js (version, changelog) and the stamps added. Road intersection fixes: roadsMeetNear() in flush() drops short
  internal branches (!rStart && !rEnd && run.length < 42) when the two trunk roads already meet within 38 m (Rimewatch east gate,
  Fort Sleet south, Hollin's NE stub on 4p Great Clench); a tighter non-gate/non-bridge orphan-stub guard in emitSeg(); hubs
  merged iteratively at mw*2.15 with < 2-arm hubs dropped before trimming; free ends snap to a hub within 7.5 m (nearHub); hubs
  recentred on their arm centroid, arms sorted by CCW polar angle with a CCW vertex-order guard per arm; strictly monotonic polar
  angles on the Bezier corner fillets. ANDREW: KEEP THESE INTERSECTION GUARDS INTACT IN FUTURE BUILDS (merge around them).
  Checks: quick test PASS, retainers.js 1 live scene after 3 battles, Great Clench with 8 armies builds with no errors.
· 27.16 Homestead (ag2716_build.py): GitHub commit 9262f37 "more" as it is (battle.js blob eb81823f, index.html blob fc86e3b1,
  data/farmstead-data.js LFS sha256 0ae43e57), only menus.js (version, changelog) and the stamps added. The Blender farmhouse and
  lattice windmill (FARMSTEAD data replaces RUSTIC_GEO, MILL_GEO, FAN_GEO, hub), road fixes (cleanRoad() after the wall push,
  adaptive local smoothing in smoothRun(), tangents for 2-3 point hub connectors, adjacent-hub U-turn loops dropped in emitSeg(),
  per-lane quadratic Bezier loft for bent 2-arm hubs: Brackwater south gate) and solid railway ballast (bedTex without the alpha
  fade, opaque bed with depthWrite, embankment top ey=h+.05, toe gy=surfH-.08). ANDREW: KEEP THESE FIXES (and 27.15's) INTACT.
  Checks: quick test PASS, retainers.js 1 live scene after 3 battles, Great Clench with 8 armies builds with no errors.
  The artifact is now at 511 published files, the most a version holds: ANY new file must go to the upload store
  (Artifact publish with asset: true, then a DAWGS_ASSETS entry in js/assets.js), or an unused published file must be removed.
· 27.17 Fog and Steel (fog_logo_2717.py). (1) Andrew: "Zooming in and out changes random areas in the fog of war as visible".
  The fog veil is a copy of the terrain mesh drawn transparent with the depth test, and it sat only .05 m over the ground, so every
  ground layer drawn with depth (crop fields, roads and shoulders, rail beds, ground patches, sunk rocks, rubble) came out above it and
  showed bright through the fog; where they lay within a few cm of it, their polygon offsets against the veil's decided which won, and
  that changes with camera distance. Not new: 27.13 shows the same holes. tests/fogdiag.js (veil painted magenta, then raised) and
  tests/fogshot.js (same view at several zooms): with the veil FOG_LIFT = .6 m over the ground (also in the crater re-cut) every hole
  is covered and roads/rails in fog are darkened like the ground. Objects taller than .6 m (trees, buildings) still stand out of
  the veil as before. (2) Main menu title in the logo's style: DAWGS in Saira Stencil One widened (scaleX 1.25) with a brushed-
  steel gradient clipped to the text, UPRISING in Saira 800 at 125% width, #8ce44d with a green glow; fonts in their own Google
  Fonts <link> (fallback Chakra Petch). tests/menushot.js screenshots the menu at desktop and phone size.
· 27.18 Smooth Asphalt (ag2718_build.py): GitHub commit 34e6d3e "new stuff" as it is (battle.js blob 8c3e8ebe = 27.17 with Antigravity's
  road and railway polish merged in, stamp 100a878e; farmstead-data.js unchanged), plus window.__stopLineTex (new hook) added to LETGO().
  Road polish: roadSurfMat world-space asphalt for roads and hubs ((x/6,z/6) UVs, roadNorm), vertex-colour lane darkening fading
  over 3.8 m into hubs, one welded edge-line ribbon (edgeLineMat, leftE/rightE); rkerbRefresh() smooth normals + addTri winding;
  level crossings at the road/hub top (xingRoadTop + unitGround), polygonOffset order Road -5.5 < Ramps -6.2 < Stripes -7.0 <
  Deck -8.5 < Hazard/stop bars -9.5 < Rails -10.5, skewExtra + 4-corner >= 1.32 m check, stopLineTex. ANDREW: KEEP THESE INTACT.
  Checks: quick test PASS, retainers.js 1 live scene after 3 battles, fog view clean (the .6 m veil covers the crossings too),
  Great Clench with 8 armies builds with no errors.

· 27.19 Sea-Gates (ag2719_build.py): Andrew's GitHub commit b94a837 "more stuff" (index.html, js/battle.js, js/sim.js, new
  data/port-data.js: the Blender port kit, sea-gates sealing a held Port's cove, boats counting toward capture, Shipyard rename,
  railway rebuild, read-only cards for others' units) + Keegan's branch `howitzer` ad66626 "howitzer v5" integrated per his
  docs/howitzer-handoff.md: VTEX.how replaced in tex/veh/vtex2.js; new how_v*/how_vL* maps (how_vL_m.png and the tread strip
  how_t_c/n.jpg live in the UPLOAD STORE, see js/assets.js); BALANCE how deploy:1.4 (SIM deploy/pack-up); vkMesh rig.gunPivot/cradle
  (gun group on trunnions), rig.spadePivot spades, rig.doors sliding bustle doors, rig.ejectPos case ejector; vkFrame spade prog
  from u.deployed/deployT, gun elevation howTheta() 45..62 deg by range (.8 rad/s), doors + case 0.28 s after the shot; the shot:
  hull lurch (rig.lurch via ud.rkK in groundAlign), muzzle-brake side jets; the shell flies the parabola matching the barrel angle;
  casing pool (32) in casingsStep(). The new rig has 2 track runs (not 4): the dust picks TR[min(2,len-1)]. Range stays 104.
  Checked: quick test PASS; a Devtest howitzer deploys spades over 1.4 s, raises the gun, fires, opens the doors, no errors.
  NOTE: tex/thumbs/how.webp (the recruit card picture) still shows the old howitzer.
· 27.20 Spring Clean (clean2720.py): 53 unused published files removed (511 -> 458), found from the loaders, not by name search:
  marMat asks only <kit>_allL_c/_m at the far LOD (no normal map) and <kit>_{body,helmet,weapon}_c/_n/_m near, so every
  tex/marine/*_allL_n.jpg and rifle_{body,helmet,weapon}L_* went; vkMat's far LOD asks <tex>_vL_c/_m only and oneTex vehicles use
  their _v maps near and far, so every tex/veh/*_vL_n.jpg and flak/qaa/rover/sam _vL_* went; tex/{grass,rock,sand,snow,soil,dunes}.jpg
  (every ground now loads env/terrain/<f>_c.jpg; only tex/metal.jpg and tex/cloth.jpg still load from tex/); envtest.html (a test
  page). The full list is in patches/clean2720_removed.txt. THEY ARE STILL IN web/live: delete them there too, or a whole-folder
  publish puts them back. Rule from Andrew (2026-11-30): run the quick test, publish, and Andrew checks the visuals in the live game
  (the cloud browser has no GPU, so screenshot checks take many minutes); keep the file count down rather than grow the store.

· 27.21 Harbour Walls (port2721_build.py + portshore_patch.py): Antigravity's walled-port compound from web/live (its run stopped at a
  rate limit), finished and published. Its WIP: BALANCE.walls.port (rect, halfL/halfR asymmetric, coveB/coveR/coveHead basin, blocks,
  towers), z.portWall per coastal non-city town with a cove (layout in sim.js), basin/channel carving and pads in the terrain pass,
  the sea-gate at wall.back (seaGate.portCompound), port_seawall kit wall + doors, quays/piers/cranes/buildings from data/port-data.js
  (PORT_KIT), the Shipyard over the water (plot.portSy, shipyard_hull/waterHull, setWaterSy). NOTE: a clone sync race at ~19:47 put
  back an older battle.js (its last edits lost: halfL/halfR in zoneRingR/zoneEdgePt/wall(), portSy pads, setWaterSy); 27.21 restores
  them (the copy from 19:47:38). Andrew's request to it: "move the gate to the end of the quay and surround the area up to the
  shoreline ... walls follow the red lines ... port can be bigger ... still a road to the front gate". Finished here: the shore is
  sampled across the whole width up to 110 m (no 45 m cap) so wall.back (the sea wall + sea-gate) sits on the shoreline (Ashwick
  Docks: back -45 -> -51); halfR 36 -> 54 (the red line), the kit sea wall continued by a plain section of the same height to the
  wider corner, towers re-placed per port from its back wall, extra piers down the longer basin, a second Ops + Garage pair on the
  new yard (+ sim blocks), no trees or ground cover inside a port compound (main scatter, infill and FOLK). Front gate/road unchanged.
  Checks: quick test PASS; Great Clench skirmish builds Ashwick Docks with no errors (tests/portshot.js: top and sea views).

· 27.22 Clear Yards (yard2722_build.py + yardclean_patch.py, battle.js only). Andrew: "inside the ports ... outside assets do not spawn
  in the perimeter such as the grass, farm, farm buildings, rocks" + "remove all the piers on the left side". inPortYard(x,z,m) (the
  walled port's rectangle + m) is used by: map props in a port dropped via G.dropProps (sim too; Great Clench had a wreck, a bunker
  and a ruin in its ports), FLAV free() (farms, fields, farm buildings), dune grass (the "grass": ~580 tufts in the four Great Clench
  ports), the procedural rocks and landform rocks (put()), herds (landOK), palms, plant() (every tree/cactus/shrub), and no gabion
  fortifications at walled ports. Piers: the b<0 quay (coveB-coveR) has none now; the b>0 quay keeps its two.
  Checks: quick test PASS; tests/portcheck2.js (Great Clench, no drawing): countryside instances inside the ports 890 -> 271 (what is
  left: the ports' own kerb lights and supply stacks, units, birds overhead), no map props inside, no errors.

· 27.23 Menu Refresh (menu2723_build.py + menukit_patch.py). (1) GitHub main cb8c8e9 "more shid" (on 1a5448a "port" = 27.22 committed):
  new loading-screen art tex/ui/loading_outpost.jpg (LFS sha256 87a58f87, loaded as ?v=87a58f87) and no flag pole at walled ports
  (buildZone: fpg.visible=false). (2) Andrew: "check our main menu animations and update all assets with what we currently have: the
  water in the carrier battle, the dunes in the sand, the trees, etc." js/menu-backdrop.js now uses the battle's current kit, COPIED
  out of battle.js by menukit_patch.py at build time (re-run it when those change): TT textured trees (MTT; field: larch/cypress/
  umbrella/olive/oak + bushes, ice: snowpine; dead trees stay the old trunks; wind clock MTW), scanned rocks (MRK, per-biome tint,
  snow-capped on the ice) for boulders and rubble, the 27.7 water for the carrier sea (menuSea: Gerstner grid following the camera,
  hole in the far plane, 1x1 hTex = 12 m deep everywhere, uAmpK .8, a dark plane under it) under the sky pack (MSKY.carrier, the cube
  also feeds the water's reflection), and the desert: the sim's dune trains in hAt (duneH, lower through the battle lines; DUNE is set
  per scene), the dune ground map with wind ripples (DUNE_RIPPLE), the game's cacti and scrub, and Blender dune grass (env/wild).
  Checks: quick test PASS; tests/menuscenes.js renders all five menu scenes (it drives the menu without __dawgsTest, which turns the
  backdrop off, and reports failed shader links): no shader errors, the same console messages as 27.22.

· 27.24 New Gunboat (gunboat2724_build.py + gunboat_patch.py; model blender\veh2\boat2.py). Andrew: "update the gunboat model to this in
  blender with detailed texture and geometry. Inside the Port's Shipyard have this model be inside and when one is completed being built
  have it sail out of the shipyard" (his concept sheet + render of a heavy transport/combat vessel; the sheet's emblem/names left off).
  Model (11 m, 3.44 m across, waterline z -0.25): catamaran bow outriggers, centre hull with a deck channel and cargo hatches, armoured
  sponsons each with a twin-gun turret, the centre twin turret on a barbette, casemate + octagonal bridge (lit windows) + comms mast,
  2 big + 2 small fusion thrusters (glowing cores), side cargo doors, rails, bollards, boot-topping. hi 30k / game 6.3k tris; parts hull,
  turret, gunL/gunR, tsL/tsR (sponson turrets), gsL1/gsL2/gsR1/gsR2, glass (windows, marker lights, thruster cores: VK_GLASS);
  hullL/turretL LODs. Bake `MOD=boat2 AOS=32 python3 veh_bake.py 2048` (~10 min), weather `RK=.9 RP=.25 RC=.5 EP=.05 EPR=.065 FADE=.4
  python3 pack\veh_weather.py out boat`, pack (oneTex: the _vL_ files deleted) -> tex/veh/boat_v_c/_n/_m + VTEX.boat in vtex2.js
  (and the index.html FILES entry for vtex2.js: hash + size; the quick test's --stamp does NOT do it).
  battle.js: vkMesh rig.xtur ([part, axis, arc middle, half arc]) + rig.gunTur (barrel -> turret); xturAim follows the main turret's
  bearing within each arc (slews 2.4 rad/s), xturPick fires the next barrel that can bear; naval kit units now run vkFrame (recoil,
  far LOD, scorch), tread dust skipped without tracks, rig.noFume (thruster heat shimmer instead of smoke). Shipyard: syBoat puts a
  static gunboat (owner's colours) in the slip at local z SY_BOAT_Z 2.8 (waterFx .15); syBoatAnim shows it while the yard builds a
  boat (queue head for that plot, else f.next), the placeholder hull for other types, glow/sparks (userData.syFx) only while busy;
  hidden while a unit sails out (SY_OUT, set in startEmerge), then the next hull rises over 2.4 s. sim.js: exitSpot gives naval units
  from a portSy dockyard emerge kind 'sail' (starts recruitQ.syIn 2.66 m in from the plot toward its water point, T = door + dist /
  (speed x recruitQ.sailK .42)); emergeTick moves it like 'drive' and gives it a speed (wake; 0 on the first tick); unitY skips emergeY
  for 'sail'. Non-portSy dockyards still float units up at the water point. Menu: the carrier scene's gunboats use mvkMesh('boat').
  Checks: quick test PASS; tests/gbtest.js (NR=1: Great Clench, Ashwick Docks given to the player, garrison cleared, threat held off):
  a gunboat emerges 'sail' from inside the slip, eases out at y .15 to the water point in 4.4 s, no errors; tests/gbshot.js shot the
  boat in the slip (SwiftShader: ~10 min a run; the sim crawls while drawing).

· 27.25-27.28 (Andrew's 27.25 was rebuilt as 27.28 on top of Chris's 27.26 "Ring Farms" / 27.27 "Clear Fields", published in between:
  his index.html, js/assets.js, battle.js, sim.js, menus.js were taken from the live artifact and sygate_patch.py applied to them).
  27.28 Shipyard Walkways (sygate2725_build.py + sygate_patch.py). Andrew, from screenshots: (1) "move the sides of the shipyard over so
  there is concrete space on both sides inside the shipyard": data/port-data.js PORT_KIT.parts.shipyard is reshaped by connected piece
  (SY_D 2 m): side walls/ribs/panels/lights/side roof/crane legs move out; deck strips, pontoons and back slabs grow outward (inner
  edge stays on the slip at x 3.75); the roof, lintel and back wall stretch to the walls; the cradle arms and the crane's jib stretch.
  Outer half-width 6.1 -> 8.1 (x .95 in the world). (2) "Move the gate in the dock yard": walled Ports' front gate at b = +42
  (BALANCE.walls.port.gateB; 12 m from the halfR corner): sim lane |b-gateB|, makeGate, gate opening, findPath courtyard redirect,
  siege offsets, portWall gate towers, the street out of the gate; battle: port wall gap and posts, lwGate(gb), breach/dust fx,
  infCore forecourt, forecourt marks and props, gateWay (road join measured from the gate). (3) "replace this ship with the gunboat
  model inside the shipyard": syBoat always (unclaimed ports in neutral grey: vkMat falls back to 0x8c9184 for an unknown faction;
  recoloured when the port changes hands), the placeholder hull never shown, glow/sparks only while busy.
  Checks: quick test PASS; tests/sgtest.js (NR=1, Great Clench): all four walled ports have the gate at b 42, lane cells open, the old
  gate cell blocked, the gate unit there, the street from the gate and a country road within .6 m of it, no errors.

· 27.32 Bases and Bridges (build2732.py): GitHub main 6eb71f3 web/live published. Since 27.28 (= commit cb8216d "pube", which matched the
  artifact byte for byte) web/live changed in 9 files only: index.html, js/battle.js, sim.js, menus.js, editor.js, new data/shipyard-data.js
  and tex/bld/shipyard_c.jpg/_m.png/_n.jpg (published files 461 -> 465). Commits: Andrew's more/updates/more (Dec 1: the baked Shipyard
  SHIPYARD_HQ with welding arms, arcs, sparks, stacks; road grades, embankments, edge lines), Keegan's 27.29-27.31 (versioned), then
  Andrew's update/more5/moo/gravity (unversioned: base Build/Train tabs, rovers per base, armoured health bars, Base Intel card, bigger
  HQs/Fortresses, Ports as their own base type, road and bridge rebuild, Twin Valleys layout, Port yard relaid). One 27.32 changelog entry
  covers the unversioned ones. Their index.html ?v= stamps were stale: --stamp fixed them.
  How: sparse partial clone of the repo (git clone --filter=blob:none --no-checkout; sparse-checkout web/live); git lfs pull was far
  too slow through the proxy, so patches/lfsget.py fetches LFS files from media.githubusercontent.com and checks each sha256 against
  its pointer. Checks: quick test PASS (22 unit types: the rover is no longer recruitable); tests/mapsmoke.js boots Twin Valleys,
  Isthmus, Four Crowns and Hexfall without drawing: no errors (Ports 2 / 4 / 12 / 18).
  Note: 27.30's changelog (Keegan) names other games ("Halo Wars-style", "Helldivers 2-style") in player-facing text.
· 27.33 Build Hatches (patches\fortpits_remove.py + the battle.js/sim.js edits below; 5 files: index.html, js/battle.js, sim.js,
  menus.js, data/battle-data.js). Andrew, from two Fortress screenshots: "remove the barricades inside the fortresses" and "add these
  hatches [the landing pad's blast hatch] that will open and slowly raise up military buildings that are constructed at a base. Place
  these building hatches at any base where additional military building can be built".
  (1) The two gun-pit revetments were part of the Fortress model: fortpits_remove.py drops them from WALLED.fort in battle-data.js
  (triangles grouped by shared vertices; 35 groups / 948 triangles within 2.8 model units of FORT_LAYOUT.pits: walls, rims, deck,
  ammo crates, lamps, floor stripes; the landing pad's corner lamps stay). The Blender source (fort2.blend) still has them. The
  Artillery Battery still uses the two pit spots; sim.js path blocking there is now BALANCE.manning.battery.solidR 2.8 m (the gun),
  not pitR 6.9.
  (2) sim.js: G.milSlots(z) = baseMilSlots(z) in world metres ({x,z,ang,compact,type}). battle.js "BUILD HATCHES" (BH, bhInit,
  bhTick next to fortDoorsTick in the frame loop, bhGeo, bhPose, bhPlot, bhAt): a hatch at every slot of every walled base (62 on a
  2-army Isthmus), 6.3 m across x 4.9 m deep (x.78 at a Town's compact slots), frame .08 m over the paving (INF.lift .06). Frame,
  hazard band, deck and corner lamps are one merged vertex-colour mesh; the leaves are WALLED fortHatchA/B (the pad's own) stretched
  to the opening, 4x as thick (thinner, their ribs z-fight with the plate), material WMAT.body clone x1.5 colour (reads like the pad).
  refreshPlotVis: an inBase plot in state 'building' with a hatch draws the real building (userData.rise) instead of the scaffold;
  bhTick opens the leaves (1.2 s; they shrink into their frame side), then raises building + lift (a .6 m slab) with f.t/f.T
  (H.k, at most .6/s, easing over the last 10%), flashing corner lamps and dust; finished, it stands on the lift; when the plot goes,
  the lift sinks and the leaves close (1.8 s). Upgrades keep the scaffold. Test-only hooks added (like __R): window.__cam,
  __plotVis, __BH. Checks: quick test PASS; tests/mapsmoke.js (4 maps) clean; tests/hatchtest.js (devtest: demolish, buy a Barracks
  into a Fortress hatch, shots as it rises), tests/hatch_overlap.js (hatch frames vs deploy hatches, pads, pit guns, silos: none overlap).
· 27.34 Garages (patches\garage_patch.py; Blender kit blender\veh2\garages\). Andrew: Motor Pool and Artillery Foundry as "halo-style"
  garages the units come out of, built in Blender. Concepts first (blender\veh2\concepts\garages\: concepts.py/conlib.py, 3 directions
  x 2 buildings rendered in Cycles); Andrew picked A "Bunker Bay" for the Motor Pool and B "Arch Hangar" for the Foundry and sent
  painted-over versions of them as the target (match their details).
  The kit (cloud Blender = pip `bpy` 5.3 in a venv; no Blender binary): gklib.py (procedural Cycles materials: triplanar concrete with
  panel seams and rain streaks, riveted painted/rusty steel, chevron hazard paint, paint with dirt, plain lamps/glass/interior; bevel +
  bump normals; realize() applies modifiers, deletes ground-facing undersides and triangles buried inside another closed part
  (cull_hidden: ray parity), ring() for arch ribs), mp.py / af.py (the models, Blender -Y = front, origin = hatch centre, true
  metres, fit the hatch |x|<=3.05, |y|<=2.35), bake.py (smart-project all parts into one atlas; bake DIFFUSE colour 2048, AO 1024 x24
  spp, tangent NORMAL 2048 with the Bevel node, EMIT mask 1024 = R army colour / G glow from each material's team/glow props; ~8 min
  each on 2 CPUs), post.py (AO and bevel-edge wear folded into the colour; _c.jpg q88, _n.jpg q90, _m.png), pack.py
  (data/garage-data.js window.GARAGE_KIT {motorpool, foundry}: SHIPYARD_HQ-style parts int16 mm / uint16 uv / int8 normals in game
  axes x, y up, z front; pivots; rig door/stack/beacon; texv = texture fingerprints). Motor Pool 4422 + shutter 432 tris, Foundry
  3927 + doorL 98 + doorR 142. preview.py renders a model with its procedural materials.
  Game (battle.js "GARAGES"): milMesh -> gkBuild when GARAGE_KIT has the type (counter-scaled by 1/PLOT_SCALE, 1/(PLOT_SCALE*STRUCT_KY)
  so the parts are true metres; x.78 at compact slots), gkMat = syHQMat's mask shader, maps preloaded at battle start for the building
  cards; gkAnim (facAnims): shutter scale.y rolls up / doorL,doorR swing +-1.75 rad while GK_DOOR(plot) > G.time, set in startEmerge
  for a drive/walk emerge from that plot (until T*.75+.5 s); the Foundry stack smokes; the Motor Pool mast beacon blinks; level 2 adds
  two blinking lamps by the door. sim.js: BALANCE.garage {motorpool:{z:1.58,in:1.45,out:4.4}, foundry:{z:1.79,in:1.6,out:4.8}};
  exitSpot: a non-air unit made by a Motor Pool / Foundry plot (bp) leaves through its door (kind drive, pi = plot) instead of the
  keep / bay / deploy hatch (Keegan's v26.42 rule still holds for every other building). 7 new published files (465 -> 472).
  Checks: quick test PASS; devtest shots: Foundry doors open with an SPG rolling out; Motor Pool door rolls up; HQ, Fortress and Town
  (compact) slots; rising from the build hatch. Note: a Town centre's parked forklift prop can overlap the compact Motor Pool.

## Open items / ideas
- Crossway's great wall has one gate; offered more gates. Rover boom reads greyish in snowy light (texture is sand).
- Strategy agreed in discussion: keep the web game as the gameplay prototype; keep making vehicles in Blender (they port to Unity);
  only cheap visual fixes in the web game; port to Unity (repo `unity-slice`) once the design settles. Option: export Unity-ready
  files from each bake.
- The new wall's atlas is 2048 (~30 texels/m); a 4096 bake is the next step if it looks soft up close.
- GitHub (from 2026-11-28, Andrew's call): Claude pushes its changes itself to a `claude/...` branch of the repo with a pull request for Keegan,
  and copies the same files into Andrew's local clone. Never push raw Sonniss files, keys or private data; keep big bake outputs out.
  The old cloud session could not push (repo not one of its sources): start a session with the repo added as a source to push.
- Chris's 27.26/27.27 Ring Farm store files are not copied into web\live\_blob (his session's assets).
- The AA gunboat (aaboat) still uses the old gunboat hull (u_boatHull); the Monitor is unchanged. The gunboat has no unit picture
  (tex/thumbs/boat.webp): its card draws the live model. Offered: rebuild the AA gunboat on the new hull.
- Queued requests: none.

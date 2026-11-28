# Dawgs Uprising: instructions for Claude

Read this first. Then, for the web game, `docs/team-playbook.md` (how the team ships) and `docs/handoff.md` / `docs/roadmap.md`
(state and backlog). Open work is tracked as GitHub issues on this repo.

## What is where
- **The live game** is the shared claude.ai artifact https://claude.ai/code/artifact/f19e611d-226f-4d81-b847-d27ca14a589b
  (short link claude.ai/artifact/WqVeoPojxcumQAcHMH8c82). Keegan, Andrew, Chris and their Claude chats all publish to it.
  It is the gameplay prototype; the port to Unity lives in `unity-slice/` (the earlier Godot port is in `godot/`).
- **`web/live/`** is meant to be an exact copy of the published artifact (code and assets), committed after every publish and
  tagged `v<version>`. Read `web/live/README.md`. Until a chat that can save the artifact's files fills it, it is empty.
- **`blender/veh2/`**: the Blender-modelled vehicles (`vk2lib.py` kit, `sam2.py` Heavy AA + shared helpers, `rover2.py`,
  `flak2.py` Medium AA, `qaa2.py` Light AA, `vehcommon.py`, the `*_bake.py` bakers, `pack/*_weather.py`).
- **`tools/claude_pipeline/`**: the helpers for making a web version (`patches/dsite.py` + `common.py`, patch scripts, tests,
  Blender pack/thumb/look scripts), plus `setup.sh` (prepares a fresh cloud chat), `make_vehicle.sh` (one Blender vehicle,
  end to end) and `sync_check.py` (is `web/live/` the same as the live artifact?).

## Standing rules
- Every publish: bump `GAME_VERSION` and add a newest-first `CHANGELOG` entry (`by:'<who asked>'`, today's date) in
  `js/menus.js`; run the quick test (`node tools/quick-test.js <site>`, publish only on PASS; it can flake on slowness, rerun);
  re-read the live artifact first and build on its current files (others publish too); never pass `capabilities`.
- Keegan approves designs: never say he approved something. No brand or franchise insignia (left the eagle off the Light AA).
- Downloads need Andrew's OK (texture and sound packs are fine). Never handle passwords, keys or tokens.
- **Raw Sonniss files never go in this repo** (it is public; the licence forbids redistributing them). `tools/repo_guard.py`
  fails CI if raw audio turns up outside `unity-slice/Assets/Dawgs/Audio/`.
- Andrew's email is private: never write it into a file, commit or message.
- Commits Claude writes end with the `Co-Authored-By` / `Claude-Session` lines the session gives.

## Git
- Work on a branch (`claude/<topic>`), push it, open a pull request into `main`. Keegan or Andrew merges. CI
  (`.github/workflows/`) runs `tools/repo_guard.py` on every push and the web quick test when `web/live/` changes.
- Clone without LFS files, then pull only what you need: LFS storage and download bandwidth come out of Keegan's account.
  `GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/Keeeeeeeeg/dawgs_uprising` then e.g.
  `git lfs pull --include "web/live/data/*.js,web/live/tex/veh/*"`.
- Review renders, bake outputs and `__pycache__` stay out of git (`.gitignore`); keep only what someone needs again.

## Making a web version
1. `sh tools/claude_pipeline/setup.sh` once per fresh chat (Python packages, bpy, Playwright, the old `/home/claude/...` paths
   the pipeline scripts expect).
2. Check `web/live/` against the live artifact: save the artifact's file list (the artifact tool's list action) as JSON and run
   `python3 tools/claude_pipeline/sync_check.py <list.json> web/live`. Anything it reports was published without a commit: refresh
   those files from the artifact and commit them ("sync from live <version>") before changing anything.
3. Patch a copy of the site with a script in `tools/claude_pipeline/patches/` (pattern: `copy_site(src, dst); S = Site(dst);
   S.f['js/menus.js'], nv = bump(...); S.rep(old, new); S.save(); S.stamp()`; `rep()` anchors must be unique).
4. Test: `node <site>/tools/quick-test.js <site> --assets web/live`; Playwright views in `tools/claude_pipeline/tests/`.
5. Publish only the changed files to the artifact. Changed textures need cache versions: `VK_TEXV` (battle.js), `BT_V` (unit
   pictures) and the `tex/veh/vtex2.js` entry in index.html (`?v=` hash + byte size); the vehicle `*_patch.py` scripts do this.
6. Copy the published files into `web/live/`, commit "`<version> <name>`", tag `v<version>`, push, open the pull request.

**Which chats can do this.** Making a version needs an artifact tool that can save the artifact's files to disk (or read them
with `paths`) and publish changed files to it. In some chats the artifact tool only reads files written by others one at a
time as text and lets only the artifact's owner change files other than the page; such a chat cannot make code changes to the
game. It can still prepare a patch script in `tools/claude_pipeline/patches/`, test it against the newest code it has, and
list it under "Pending patches" below for a chat that can publish.

## Blender vehicles
Modelled from Andrew's concept sheets as real geometry, small detail baked into the game model's normal map, weathered like the
Pillbox. `sh tools/claude_pipeline/make_vehicle.sh <flak|qaa|rover|sam> <site>` runs build, bake (12-20 min), weather, pack into
the site, the unit picture and the hole check (`blender/holes.py`: back faces culled, magenta shows through any hole). Then a
patch like `patches/aa2_patch.py` sets the cache versions and the changelog. Only one bake at a time on a machine.

## Pending patches (ready, not yet published)
- **Wheels that roll** (`tools/claude_pipeline/patches/wheels_patch.py`, written against 26.79 code; live was 26.82 when it was
  written). The wheels of the Light, Medium and Heavy AA and the Construction Rover turn with the distance their side of the hull
  covers (forward and reverse, faster on the outside of a bend, the sides against each other when turning on the spot); the
  rover's wheels also get springs. Only these four: their wheel parts are pure tyre and rim. To ship: `python3
  wheels_patch.py <live site> <new site>` (it bumps the version and adds the changelog entry), `node <new>/tools/quick-test.js
  <new> --assets <live site>`, look at a rover and an AA vehicle driving in Devtest, publish `js/battle.js`, `js/menus.js`,
  `index.html`. If an anchor is no longer found, the code around it changed: re-anchor on the live text.

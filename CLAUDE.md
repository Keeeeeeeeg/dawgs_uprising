# Read this first (for every Claude working in this repo)

This is **Dawgs Uprising**, a browser RTS built with Keegan, who is the art director and signs off every design. Before you do
anything else, read in order:

1. `docs/team-playbook.md`: how we roll content out (family design, then vertical slices), how to claim a group, the art
   standard, and the shipping rules.
2. The conventions doc (`docs/conventions.md` once pull request #1 is in; until then `ventora conventions.md` at the repo root):
   engine conventions, the **INFANTRY STANDARD**, and the pitfalls list. Read the pitfalls even if you skim the rest.
3. `docs/roadmap.md` (decisions, status, what's in progress) and `docs/handoff.md`. Open work is also tracked as GitHub issues.

The same docs also live in Keegan's claude.ai project "RTS Game" (`claude/team-playbook.md`, `claude/ventora-conventions.md`,
`claude/roadmap.md`). Those are the live copies: check them for newer edits, and update both when you change something.

## Hard rules
- **Claim before you work.** One person per family. Add yourself under "In progress" in the roadmap.
- **The live game is the claude.ai artifact** https://claude.ai/code/artifact/f19e611d-226f-4d81-b847-d27ca14a589b (short link
  claude.ai/artifact/WqVeoPojxcumQAcHMH8c82); Keegan, Andrew, Chris and their Claude chats all publish to it. Always build on the
  live published version (re-read it first; if someone published in between, merge onto theirs and bump past it). Every publish:
  bump `GAME_VERSION`, add a newest-first `CHANGELOG` entry in `js/menus.js` with `by:'<who asked>'` and today's date, run the
  quick test (`node tools/quick-test.js <site>`; publish only on PASS; it can flake on slowness, rerun), publish only the changed
  files, never pass `capabilities`. Then commit the publish here in `web/live/` (below).
- **Code safety.** `node --check` every script before you publish. Never put a `//` comment in the middle of a line that has more
  code after it. Every gameplay number goes in `BALANCE`.
- **Art.** Designs are original; references set the language only. No brand or franchise insignia (the eagle stayed off the Light
  AA). QA must report 0 issues before you show renders. Keegan approves Cycles stills before any bake; never say he approved
  something he hasn't.
- **Blender.** One bake job at a time on a machine.
- **Licences and privacy.** Raw Sonniss sound files never go in this repo (it is public; the licence forbids redistributing
  them; CI's `tools/repo_guard.py` fails on raw audio outside `unity-slice/Assets/Dawgs/Audio/`). Downloads need Andrew's or
  Keegan's OK (texture and sound packs are fine). Never handle passwords, keys or tokens. Andrew's email is private: never write
  it into a file, commit or message.
- Commits Claude writes end with the `Co-Authored-By` / `Claude-Session` lines the session gives.

## Layout
This repo also holds the ports: `unity-slice/` (Unity 6, the current port), `godot/` (the earlier Godot port),
`web/dawgs_uprising_v22.5.html` and `tools/*.js` belong to the port work; follow README.md there.
- `web/live/`: the CURRENT web game, an exact copy of the published artifact (code and assets, big files in Git LFS), committed
  and tagged `v<version>` on every publish. See `web/live/README.md`.
- `docs/`: team playbook, roadmap, handoff (mirrors of the claude.ai project docs).
- `blender/veh2/`: the Blender-modelled vehicles of the 26.7x-26.8x rebuilds (`vk2lib.py` kit, `sam2.py` Heavy AA + shared
  helpers, `rover2.py`, `flak2.py` Medium AA, `qaa2.py` Light AA, `vehcommon.py`, the `*_bake.py` bakers, `pack/*_weather.py`).
- `blender/scripts/`: other Blender sources (Keegan's body, lowpoly, weapons, vehicles, heads and mange scripts come with pull
  request #1; fort and unit-picture scripts). Many use absolute paths under `/home/claude/`: symlink them or adjust the paths.
- `tools/claude_pipeline/`: helpers for making a web version (`patches/dsite.py` + `common.py`, patch scripts, Playwright tests,
  Blender pack/thumb/look scripts), plus `setup.sh` (prepares a fresh cloud chat), `make_vehicle.sh` (one Blender vehicle end to
  end), `sync_check.py` (is `web/live/` the same as the artifact?). `tools/web-harness/` (pull request #1): the headless SIM
  harness and browser test scripts.

## Git
- Family work goes on the family branch (`tanks`, `ground-support`, `aircraft`, `naval`, `buildings`, `mange`, `anim-bank`) and
  merges to `main` when a slice ships. Tooling, docs and small fixes go on a `claude/<topic>` branch with a pull request into
  `main`. Keegan or Andrew merges. CI (`.github/workflows/`) runs `tools/repo_guard.py` on every push and the web quick test
  when `web/live/` changes.
- Clone without LFS files and pull only what you need: LFS storage and download bandwidth come out of Keegan's account.
  `GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/Keeeeeeeeg/dawgs_uprising`, then e.g.
  `git lfs pull --include "web/live/data/*.js,web/live/tex/veh/*"`.
- Review renders, bake outputs and `__pycache__` stay out of git (`.gitignore`); keep only stills someone needs again (in `docs/`).

## Making a web version
1. `sh tools/claude_pipeline/setup.sh` once per fresh cloud chat (numpy/scipy/Pillow, bpy, Playwright, and the old
   `/home/claude/...` paths the pipeline scripts expect).
2. Check `web/live/` against the artifact: save the artifact's file list (the artifact tool's list action) as JSON and run
   `python3 tools/claude_pipeline/sync_check.py <list.json> web/live`. Anything it reports was published without a commit:
   refresh those files from the artifact and commit them ("sync from live <version>") before changing anything.
3. Patch a copy of the site with a script in `tools/claude_pipeline/patches/` (pattern: `copy_site(src, dst); S = Site(dst);
   S.f['js/menus.js'], nv = bump(...); S.rep(old, new); S.save(); S.stamp()`; `rep()` anchors must be unique).
4. Test: `node <site>/tools/quick-test.js <site> --assets web/live`; Playwright views in `tools/claude_pipeline/tests/`.
5. Publish only the changed files to the artifact. Changed textures need cache versions: `VK_TEXV` (battle.js), `BT_V` (unit
   pictures) and the `tex/veh/vtex2.js` entry in index.html (`?v=` hash + byte size); the vehicle `*_patch.py` scripts do this.
6. Copy the published files into `web/live/`, commit "`<version> <name>`", tag `v<version>`, push, open the pull request.

**Which chats can do this.** Making a version needs an artifact tool that can save the artifact's files to disk (or read them
with `paths`) and publish changed files to it. In some chats the artifact tool only reads files written by others one at a time
as text and lets only the artifact's owner change files other than the page: such a chat cannot make code changes to the game.
It can still prepare a patch script in `tools/claude_pipeline/patches/`, test it against the newest code it has, and list it
under "Pending patches" below for a chat that can publish.

## Blender vehicles
Modelled from Andrew's concept sheets as real geometry, small detail baked into the game model's normal map, weathered like the
Pillbox. `sh tools/claude_pipeline/make_vehicle.sh <flak|qaa|rover|sam> [site]` runs the hole check
(`blender/holes.py`: back faces culled, magenta shows through any hole; look at every picture), the bake (12-20 min), the
weathering and, given a scratch copy of the game, the packing and the unit picture. Then a patch like `patches/aa2_patch.py`
sets the cache versions and the changelog.

## Pending patches (ready, not yet published)
- **Wheels that roll** (`tools/claude_pipeline/patches/wheels_patch.py`, written against 26.79 code; live was 26.82 when it was
  written). The wheels of the Light, Medium and Heavy AA and the Construction Rover turn with the distance their side of the hull
  covers (forward and reverse, faster on the outside of a bend, the two sides against each other when turning on the spot); the
  rover's wheels also get springs. Only these four: their wheel parts are pure tyre and rim. To ship: `python3 wheels_patch.py
  <live site> <new site>` (it bumps the version and adds the changelog entry), `node <new>/tools/quick-test.js <new> --assets
  <live site>`, watch a rover and an AA vehicle drive in Devtest, publish `js/battle.js`, `js/menus.js`, `index.html`. If an
  anchor is no longer found, the code around it changed: re-anchor on the live text.

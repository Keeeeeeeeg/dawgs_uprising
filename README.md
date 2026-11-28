# Dawgs Uprising

A browser RTS. The playable game is a shared claude.ai artifact (the web prototype, version 26.8x in late November 2026); its
vehicles are modelled in Blender; the port to Unity is in `unity-slice/`. This repo is the team's source of truth for
everything except the published artifact itself, and `web/live/` is where a copy of that is kept.

```
web/live/        copy of the published web game, one commit + tag (v26.xx) per publish  (see web/live/README.md)
web/             older reference builds (v22.5 single file, fort textures, code snapshots)
blender/veh2/    Blender-modelled vehicles: kit, models, bakers, weathering
blender/scripts/ other Blender scripts (fortifications, unit pictures)
tools/claude_pipeline/  helpers for making web versions (patch scripts, tests, Blender pack/thumb), setup and checks
tools/           port helpers (balance extraction, web maths/paths/terrain tables)
unity-slice/     the Unity 6 port (Test Town skirmish)
godot/           the earlier Godot 4.7.2 port
docs/            handoff, roadmap, team playbook, plans
CLAUDE.md        instructions every Claude chat on this repo reads first
```

## Setup

1. Install **Git LFS** once per machine (https://git-lfs.com) and run `git lfs install`. Big binary files (images, audio,
   `.blend`, fonts, and the web game's big generated data files) go through LFS automatically.
2. Clone with GitHub Desktop or `git clone https://github.com/Keeeeeeeeg/dawgs_uprising.git`.
   LFS storage and downloads count against the repo owner's GitHub quota, so on a machine that only needs some of the big files
   clone with `GIT_LFS_SKIP_SMUDGE=1` and fetch what you need: `git lfs pull --include "web/live/data/*.js"`.
3. Unity: open `unity-slice/` with Unity 6. Godot: open `godot/project.godot` with Godot 4.7.2 (standard build).

## Team rules

- **Pull before you start, push when you're done.** Small commits with clear messages.
- **Branches:** family work on the family branch (`tanks`, `ground-support`, `aircraft`, `naval`, `buildings`, `mange`,
  `anim-bank`), merged to `main` when a slice ships; tooling, docs and fixes on a `claude/<topic>` (or `<name>/<topic>`) branch
  with a pull request into `main`. Keegan approves designs; a pull request review is a good place to do it.
- **After every publish of the web game,** commit the published files into `web/live/` and tag the version (Claude does this
  as part of the publish; see `CLAUDE.md`).
- **Never commit raw sound libraries** (Sonniss GDC bundles: licensed for use in the game, not for redistribution) or anything
  with passwords, keys or tokens. CI checks for both.
- **No review renders or caches in git:** Blender `out/` and `look/` folders and `__pycache__` are ignored.
- **One person per scene file** (`.tscn`, `.unity`): they merge badly. Claim it in the team chat first.
- **Set your commit email to GitHub's private no-reply address** (GitHub > Settings > Emails > "Keep my email addresses private";
  in GitHub Desktop: File > Options > Git). This repo is public, and commits show the author's email.

## Checks (GitHub Actions)

- `guard` on every push and pull request: `python3 tools/repo_guard.py` fails on raw audio outside the Unity audio folder,
  Sonniss folders, likely secrets and files over 50 MB that aren't in LFS, and warns about caches and files over 10 MB.
- `web quick test` when `web/live/` changes: boots the game in headless Chromium and runs a Devtest battle
  (`web/live/tools/quick-test.js`), fetching only the model data it needs from LFS.

## The Godot port (earlier work)

The first port, `godot/`: open `godot/project.godot` in Godot 4.7.2. Tests: open `tests/run_tests.tscn` and press F6, or
`godot --headless --path godot res://tests/run_tests.tscn` (prints `TESTS PASSED n/n`). Rules from that work: every gameplay
number in `godot/data/balance.json`; nothing under `godot/sim/` touches nodes, scenes, input or the renderer; commit the `.uid`
files, never `.godot/`. The SIM phase 1 (exact maths, maps, terrain, pathfinding, spatial hash, unit/base tables) matches web
v22.5.

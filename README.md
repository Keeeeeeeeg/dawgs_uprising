# Dawgs Uprising

A Halo Wars-style RTS made by Keegan, Andrew and Chris. **This README is the ground truth**: what the game is built in,
where everything lives and which documents are current. If something here is out of date, fix it in the same commit
that changes the thing.

## Where the game is (December 2026)

- **The game is the Unity 6 project in [`unity-slice/`](unity-slice/README.md)** (Unity **6000.3.27f2**, URP 17.3).
  Everything new goes there.
- **The browser game is frozen** at **v27.31** (`web/live/`, and the claude.ai artifact). It is the reference the Unity
  port copies its rules, maps and numbers from; no new features go into it.
- **The Godot port (`godot/`) was dropped.** Its folder stays for its notes only; don't build on it.

## Getting started

1. Install **Unity Hub** and Unity **6000.3.27f2** (never upgrade without all three of us agreeing).
2. Install **Git LFS** once (`git lfs install`), then clone and `git lfs pull` (about 2 GB the first time).
3. Unity Hub > **Add project from disk** > `unity-slice/`.
4. In Unity: **Dawgs > Build Skirmish Maps** (about 5 minutes, outputs are git-ignored), then open
   `Assets/Dawgs/Scenes/DawgsMainMenu.unity` and press **Play**.

Full steps, controls and the Dawgs menu: [`unity-slice/README.md`](unity-slice/README.md). Branching, merging Unity
files and Smart Merge setup: [`docs/TEAM_UNITY_WORKFLOW.md`](docs/TEAM_UNITY_WORKFLOW.md).

## What's in the Unity game

- The four skirmish maps (Twin Valleys, Four Crowns, Hexfall, Isthmus), exported from the web game with its roads,
  rails, bridges and harbours.
- Walled bases with gates and wall posts, the Locals (neutral militia), garrisons, healing, the Flag Bearer.
- Base building: Military and Economic buildings, rover-built fortifications, building cards, upgrades, Garrison Drill,
  hospitals.
- Ports and shipyards (Gunboat, Monitor, Boarding Marines, Landing Craft), sea gates, freighters and cranes.
- Aircraft (Helipad and Hangar), Nuke Silos and tactical nukes.
- Ring Farms and the Watchtower from Keegan's Blender packs, health bars, base intel card, post-processing.

The commit history on `main` is the detailed changelog.

## Next up

1. **Infantry:** ankles and feet (foot pivot and weights in Blender, `unity-slice/DawgsRig/du_infantry.py`), arms
   holding the rifle with proper elbow targets, close-up approval shots before merging.
2. Keegan's backlog: [`docs/roadmap-keegan-backlog.md`](docs/roadmap-keegan-backlog.md) (written for the web game;
   still the list of what he wants, now to be done in Unity).
3. Specs waiting for Unity: [`docs/POI_SYSTEM_SPEC.md`](docs/POI_SYSTEM_SPEC.md),
   [`docs/UNITY_MAP_CLEANUP_SPEC.md`](docs/UNITY_MAP_CLEANUP_SPEC.md), [`docs/destruction-plan.md`](docs/destruction-plan.md).

## Repo map

| Folder | What it is | Status |
|---|---|---|
| `unity-slice/` | The Unity game | **current** |
| `packages/com.dawgs.sim/` | C# SIM package (deterministic rules) | current |
| `tests/SimTests/`, `tests/golden/` | `dotnet test tests/SimTests`: SIM checks against the web game | current |
| `blender/` | Blender sources and asset packs (ring farm, watchtower, fort, vehicles), via Git LFS | current |
| `tools/unity_export/` | Re-exports the web game's maps for Unity (see its README) | current |
| `tools/*.js`, `data/` | Balance and map extraction from the web game | reference |
| `web/` | The browser game: `live/` (v27.31, frozen), `dawgs_uprising_v22.5.html`, `26.79/` | reference |
| `godot/` | The dropped Godot port | history |

## Documents

| Document | Status |
|---|---|
| `docs/TEAM_UNITY_WORKFLOW.md` | current: how the three of us work in Unity and git |
| `docs/roadmap-keegan-backlog.md` | current list of Keegan's requests (web wording) |
| `docs/POI_SYSTEM_SPEC.md`, `docs/UNITY_MAP_CLEANUP_SPEC.md`, `docs/destruction-plan.md` | current specs |
| `docs/team-playbook.md` | current team rules |
| `docs/roadmap.md` | history of the web game (long); read for background |
| `ventora conventions.md`, `docs/handoff.md`, `docs/roadmap-keegan-11-25.md`, `docs/asset-store.md` | web-game history (the "asset store" there is the claude.ai artifact's upload store, not Unity's) |

## Rules

- `main` always compiles and plays. Work on short branches (`keeg/...`, `andrew/...`, `chris/...`), merge by PR.
- Commit `.meta` files with their assets; move and rename assets inside Unity only.
- One person per `.unity` scene at a time.
- Never commit `Library/`, `Temp/`, `Logs/`, `UserSettings/`.
- **This repo is public. Never commit paid or licensed third-party assets** (Unity Asset Store packs, Sonniss sound
  bundles, Mixamo downloads). Each of us imports Asset Store packs into our own copy from Unity's Package Manager
  (My Assets), into git-ignored folders, until we decide on a private home for them.
- Free CC0 assets (Poly Haven, ambientCG) are fine; note the source next to them.

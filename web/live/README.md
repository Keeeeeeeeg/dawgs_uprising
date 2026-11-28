# web/live: the published web game

This folder is a copy of the live claude.ai artifact (https://claude.ai/code/artifact/f19e611d-226f-4d81-b847-d27ca14a589b),
laid out exactly as published: `index.html`, `js/`, `data/`, `tex/`, `env/`, `mdl/`, `sfx/`, `fx/`, `anim/`, `tools/`.
Images, audio and the big generated data files (`data/*.js`, `tex/**/*.js`, `mdl/**/*.json` ...) are stored in Git LFS.

- **After every publish** the chat that published copies the published files here, commits "`<version> <name>`" and tags
  `v<version>` (e.g. `v26.83`). The tags replace the old per-version snapshot folders (`web/26.79/`): `git diff v26.82 v26.83`
  shows what a version changed.
- **Before changing the game,** check this folder against the artifact:
  `python3 tools/claude_pipeline/sync_check.py <the artifact's file list as JSON> web/live`. Files someone published without
  committing show up there; refresh them from the artifact and commit "sync from live <version>" first.
- **CI** (`.github/workflows/web-test.yml`) runs the game's quick test on every change here.
- To work on it without downloading every texture: `git lfs pull --include "web/live/data/*.js"` is enough for the quick test;
  add `web/live/tex/veh/*` etc. for screenshots.

Status: empty until the first chat that can save the artifact's files fills it (live was 26.82 "Way Out" on 2026-11-28).

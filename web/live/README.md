# web/live: the published web game

This folder is a copy of the live claude.ai artifact (https://claude.ai/code/artifact/f19e611d-226f-4d81-b847-d27ca14a589b),
laid out exactly as published: `index.html`, `js/`, `data/`, `tex/`, `env/`, `mdl/`, `sfx/`, `fx/`, `anim/`, `tools/`,
`envtest.html`, plus `_blob/`: the artifact's upload store (sounds, music and sky textures that `js/assets.js` maps from
paths like `sfx/w_rifle1.mp3` to `/_blob/<id>`).
Images, audio, `_blob/` and the big generated data files (`data/*.js`, `tex/**/*.js`, `mdl/**/*.json` ...) are stored in Git LFS.

**Current copy: 27.28 "Shipyard Walkways"** (artifact version 1796143752-3932, updated 2026-12-01): 461 published files + 232 store
files, about 200 MB. `VERSION` holds the version number.

## Run it locally

```
git lfs pull                      # the textures, sounds and data (LFS pointers otherwise)
cd web/live
python -m http.server 8000        # or: npx http-server -p 8000
# open http://localhost:8000/
```

- Serve **web/live itself as the server root**: the store files are requested at the absolute path `/_blob/<id>`, so serving
  the repo root and opening `/web/live/` loads the game without its sounds, music and sky textures.
- Needs internet for three.js (cdnjs.cloudflare.com) and the Google Fonts; everything else is in this folder.
- Outside claude.ai there is no `window.claude`: single player (Campaign, Skirmish, Rush, Horde, Tutorial, Devtest,
  Map Editor) works; Multiplayer lobbies and the editor's shared map library need the claude.ai artifact.
- Scripted playtests: set `window.__dawgsTest = true` before the page loads (Playwright `addInitScript`) to expose the test
  hooks the game's own tests use (`window.game._G()`, `window.game._act(...)`, `window.__setSpeed(n)`, `window.startDevtest()`);
  `window.__noRender = true` as well runs the simulation without drawing.

## Test it

```
npm install --no-save playwright@1 && npx playwright install chromium
node web/live/tools/quick-test.js web/live      # ~40 s: scripts, fingerprints, menu boot, a Devtest battle with every unit; PASS expected
node web/live/tools/full-test.js web/live       # ~10-15 min: every mode, lockstep determinism, save/resume, performance
```
The quick test only needs `git lfs pull --include "web/live/data/*.js"`.

## Sounds and licensing

`sfx/credits.json` lists the sources of the recorded sounds (OpenGameArt CC0, Freesound CC0, the Free Firearm Sound Library CC0).
No raw library files (Sonniss bundles or similar) are here; the repo guard and `.gitignore` keep them out. The three effects
`sfx/x_nuke.mp3`, `x_geiger.mp3`, `x_artyhit.mp3` (Keegan's, 26.55-56) and the music tracks in `_blob/` have no credits entry.
Every sound and track is optional: a missing sound file fails quietly and isn't played, and the music player skips a missing
track, so any of them can be left out without breaking the game.

## Byte-exactness

The text files here (`index.html`, `js/`, `data/`, `tex/**/*.js`, `mdl/` ...) are byte-identical to the artifact. The images,
audio and `_blob/` files in this first copy reached the local clone through Claude's file transfer, which adds an Anthropic
Content Credentials (C2PA) manifest to media files ("Claude provided this file", origin unknown). The pictures and sounds are
unchanged and the game runs the same (quick test PASS on this copy), but their sha256 differs from the artifact's, so
`sync_check.py` lists them as different. A session that pushes straight to GitHub (the repo added as one of its sources)
can replace them with the artifact's exact bytes.

## Keeping it current

- **After every publish** the chat that published copies the published files here (and any new store files into `_blob/`),
  updates `VERSION` and this file's "Current copy" line, and commits "`<version> <name>`" with the tag `v<version>`. The tags
  replace the old per-version snapshot folders (`web/26.79/`): `git diff v26.92 v26.93` shows what a version changed.
- **Before changing the game,** check this folder against the artifact:
  `python3 tools/claude_pipeline/sync_check.py <the artifact's file list as JSON> web/live`. Files someone published without
  committing show up there; refresh them from the artifact and commit "sync from live <version>" first.

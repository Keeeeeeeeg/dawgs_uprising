# Dawgs Uprising: the asset store (since v25.85)

One version of the game artifact can hold at most **511 published files**. Big or numerous assets therefore live in the
artifact's **upload store** (5000 files / 1 GB, up to 20 MB each), which does not count toward that limit.

## How it works
- Near the top of `index.html`, `window.DAWGS_ASSETS` maps the path the game asks for to the stored copy, e.g.
  `"sfx/w_rifle1.mp3": "/_blob/4ecf1aba6b14127d1364c389d29294e1"`.
- A small shim routes every image, script, media, `fetch` and XHR load through that map, so game code keeps using plain
  paths (`'sfx/'+name+'.mp3'`, `'env/sky/'+sky+'_px.jpg'`). A path with no entry still loads the published file.
- In the store now: all sounds (`sfx/*`, stored as AAC .mp4), all music (`music/*`, AAC .mp4) and all skies (`env/sky/*`).

## Rules for every session (Andrew, Keegan, Chris)
1. **New big or numerous assets go to the store**, not to published files. With the Artifact tool:
   publish with `url` = the game artifact, `asset: true`, and `file_path` / `file_paths` (up to 25 per call).
   Accepted: png, jpg, webp, gif, svg, mp4, webm, woff2/woff/ttf/otf, js, json, txt, csv, md.
   **Sounds and music: convert to AAC in an .mp4** (`ffmpeg -i in.mp3 -vn -c:a aac -b:a 112k -movflags +faststart out.mp4`);
   mp3 is refused.
2. Add each result to `DAWGS_ASSETS` (`"path/the/game/uses.ext": "/_blob/<id>"`) and publish the page.
3. To replace a stored file, upload the new version and change its entry; to go back to a published file, remove the entry.
   Don't delete a stored id that an older version might still use.
4. When publishing the page, **leave `capabilities` out** (that keeps room, user and assets). A set without `assets` revokes the store.
5. Always rebase on the live version before publishing (other people publish too).
6. **CHANGELOG `by`** = the person whose session made the change: `'Andrew'`, `'Keegan'` or `'Chris'`.

## Next candidates to move
Soldier textures (`tex/marine/*`, ~210 files), vehicle textures (`tex/veh/*`), building surfaces (`tex/bld/*`), the big data
scripts (`tex/marine/skint.js`, `tex/veh/vtex.js`; scripts load fine from the store but their `<script>` tags must point at the
map, see the shim note in `index.html`).

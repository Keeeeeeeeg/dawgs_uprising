# Fortifications (buildings family): the sandbag replacement

Shipped in web game **v25.63 "Dig In"** (Andrew, 2026-11-22). The sandbags are gone. Bases are ringed with two new families of
fortification, picked from a concept sheet of three (gabions, blast wall, plated breastwork):

| Family | Where | Modules |
|---|---|---|
| **A: armoured gabions** | Towns, Airbases, the map's abandoned bunkers, the main-menu backdrop | `gab`: a welded-mesh basket of earth lined with geotextile, steel corner rods, a bolted olive armour cap with a hazard edge on the enemy face |
| **B: precast blast walls** | HQs, Fortresses | `blast`, `blastB` (other concrete), `blastS` (with a steel embrasure shield): chamfered T-wall modules on a footing, form-tie holes, steel joint plates, lifting loops, a hazard band, stencilled numbers |

## Files

In this repo: `blender/scripts/fort/` (scripts), `blender/fort/fort_bake.blend` (the bake scene: detailed and game meshes),
`web/fort/` (the game files: `ftex.js`, `fort_c.jpg`, `fort_n.jpg`, also published on the artifact under `tex/fort/`),
`docs/fort/` (concept sheet, stills, in-game shots).

- `fort_concepts.py` + `sheet.py`: the three quick concepts and the comparison sheet (`docs/fort/fortification_concepts.png`).
- `fort_game.py`: the Blender source (headless `bpy` 5.2+ or Blender 5.x). It models every module in detail and as a low-poly game
  mesh, runs the QA check (nothing below the floor, no floating low mesh), renders stills, bakes ONE shared 2048 atlas (colour +
  tangent normal) and exports `tex/fort/ftex.js` (`window.FTEX = {tex, gs, parts: {gab, blast, blastB, blastS}}`, each part
  `{p, uv, nm, n, fp}` in the vehicle format: int16 mm positions, uint16 UVs, int8 normals) plus `tex/fort/fort_c.jpg` and
  `fort_n.jpg`. Game meshes: 40 tris (gabion), 36 (blast wall), 72 (with shield).
- `fort_patch.py`: the change to the game page (applied to v25.62): BALANCE.forts, the sim's `G.fortify`, the bunker gabion line,
  the renderer's module decoder, placement and instanced drawing, the menu backdrop, the retired set pieces.

Run: put the CC0 sets below in `blender/scripts/fort/cc0/<AssetId>/` (unzipped 1K-JPG), then `RES=2048 BS=4 STILLS=1 python3 fort_game.py`.
Outputs go to `out/` (stills `hi_*.png` / `lo_*.png`, `f_color.png`, `f_normal.png`, `fort_bake.blend`, `tex/fort/*`).
Modules are modelled in metres (outer face toward +Y, length along X, on Z = 0) and exported at `GS = .6` game units per metre
(x along the wall, y up, enemy face toward -z).

## How they work in the game

- **Placement** (renderer, at boot, the same on every screen): each base gets `BALANCE.forts.per[type]` pieces (HQ 3, Fortress 4,
  Town 2, Airbase 2): a firing nest facing out, then a straight run, and so on. Angles round the base are a seeded shuffle (by the
  base's id); the gate apron, roads and rails, city blocks and the runway are avoided; each candidate is tried from just outside the
  ring outward until it fits.
- **Collision** (sim, `G.fortify`): a piece only goes where every cell it touches is open ground, two clear cells all round (so it
  stands alone and never closes a way through), dry and level, outside every capture ring, away from building plots and units.
  Accepted pieces close every cell they touch for good (`cityCell`, `pass`, team and vehicle grids), so units path round them and
  can't walk or drive through. Checked: 12 troops marched from the enemy side to behind a blast wall, 0 of 1800 position samples
  inside a fortification; an autosaved battle resumes to the identical state.
- The map's abandoned bunkers carry a six-basket gabion line at local z -4.6, made solid by three extra prop circles at map build.

## CC0 sources (ambientCG, https://ambientcg.com, CC0 1.0)

Concrete042A, Concrete031 (blast walls), PaintedMetal006 (repainted olive: caps, plates, joints, rods, mesh), PaintedMetal016
(hazard stripes), Fabric086 (geotextile, tinted khaki), Ground081 (basket fill), Gravel041 (preview floor), Rust009 (lifting loops).
Download: `https://ambientcg.com/get?file=<AssetId>_1K-JPG.zip`. Designs are original; the materials only supply surfaces.

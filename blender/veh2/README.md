# Blender vehicle kit (blender/veh2) — Andrew, 2026-11-24

Rebuilds old flat-coloured units in the tanks' style: a detailed HIGH model and a GAME model per part, one shared 2048 atlas baked
from high to game (colour with worn paint and grime, tangent normal, mask R = army colour / G = glow, AO), exported in the
game's baked-vehicle format and loaded from `tex/veh/vtex2.js` (added to `window.VTEX` after Keegan's `vtex.js`, which it never touches).

Shipped: v25.80 Technical + Construction Rover, v25.82 Medium AA (flak 8x8) + Heavy AA (SAM truck).

## Files
- `vk2lib.py`: the kit (bmesh primitives, tyres, bolts, procedural paint/wear/grime materials with a mask mode, studio, UV packing,
  the bake queue run on Blender timers so the UI stays live, LOD joins, export). Blender axes X forward, Y left, Z up.
- `tech.py`, `rover.py`, `aa.py` (flak + sam): the vehicles; each has a `rig()` with the pivot, muzzles, wheels etc. in game axes.
- `pack/pack.py`: bake PNGs + json -> `tex/veh/<key>_v_c.jpg/_n.jpg/_m.png` and `vtex2.js` (AO multiplied in, brightness matched to
  the tanks). Kit vehicles set `rig.oneTex` (one texture set near and far: no `_vL_` files).
- `pack/bthumb.py`: Blender (cloud bpy) unit pictures; `tex/thumbs/<type>.webp` = picture left half + masks right half.
- `pack/*_patch.py`: the page changes (v25.80 vehicles, v25.81 building surfaces, v25.82 AA + fewer files, v25.83 idle rovers).
- `out/`: bakes and stills (big; don't commit unless wanted).

## Run (Blender 5.x desktop, through the Blender connection, in a separate 'claude_work' scene)
Load `vk2lib` + a vehicle module, `build(key, builder)`, `uv_pack(lo)`, `bake_queue(...)` + `start_queue(...)`, export to json in
`after`. Then in the cloud: `python3 pack.py <out> <site> key`, thumbnails with `bthumb.py`, apply the page patch, test, publish.

## Watch out
- The artifact holds at most 511 files (496 after v25.82). Prefer packing (one picture per unit, one texture set per kit vehicle).
- `device_commit_files` can read a stale copy of a just-written file: wait a few seconds and check the content on the PC.
- AO nodes in the materials are object-local (the game model sits in the same place as the high model while baking).

## Building surfaces (v25.81)
CC0 ambientCG sets (Concrete034, Plaster001, Bricks090, CorrugatedSteel005, MetalPlates006) at 512 px in `tex/bld` (credits.json),
laid on in world space (triplanar) by `bldDetail(material, kind)` on the base, wall, fortress and city materials.

## Pillbox (v26.51)
`pillbox.py`: the tiered armoured tower from Andrew's concept sheet (10.5 m to the antenna, 6.2 m footing, 4.5 m roof platform,
2.1 m door), with its rotary cannon turret, sandbag ring, barriers and razor wire. Parts: hull (+ the wire, packed on a tiny UV
patch of its own), turret, gunL (spins), glass (the viewport: the game draws it as a lit amber pane). Rig: `fixHull` (the tower
faces out from its base and stays put, only the turret turns), `static` with `scK` .8333 (drawn at half its real size).
Weathered after Andrew's paint-over (olive paint, chips, rust, streaks, grime). AO nodes don't bake here (in a bake they come out
fully occluded), so `run()` bakes the CLEAN paint from the high model plus the weathering's ingredients on the game model
(pillbox_w / _z / _z2 / _on.png), and `pack/pillbox_weather.py` (cloud, numpy) mixes the rust and chips into pillbox_c.png.
Then `pack/pack.py <out> <site> pillbox`, and the page change is `pack/pillbox_patch.py`. `look()` renders stills.

# Unity Production Map Cleanup & Replacement Spec

**Author:** Keegan / Art & Pipeline Pass (`2026-12-01`)
**Applies To:** `dawgs_uprising` (`unity/` + `unity-slice/` + `packages/com.dawgs.sim/`)

All legacy placeholder map flavor items below must be **stripped or excluded** when importing/building maps for the Unity production version. Map tactical structures outside Town/HQ/Airbase/Port cores are standardized strictly on **`blender/ring_farm/`** and **`blender/watchtower/`**.

---

## 1. Remove / Do Not Spawn in Unity

| Legacy Web Source | Legacy Items To Drop Completely | Notes |
|---|---|---|
| **Farm Ring `zoneDecor` (`L >= 2 / L >= 3`)** | Poles, flags, street lamps, perimeter sandbag arcs, squat octagonal bunkers, concrete archways, corner bastions, tank-trap hedgehogs | Replace Farms cleanly with **`blender/ring_farm/`** prefabs (`landmark_*` / `compact_*`). |
| **`map.props` (`type === 'site'`)** | Crashed ship (`hull`), checkpoints (`checkpoint`), tall wooden watchtowers (`watch`), circular sandbag nests (`nest`), sheds/containers/pylons/relay placeholders | Legacy pre-bake outpost bank retired. |
| **`map.props` (`type === 'ruin'`, `'story'`)** | Old procedural/low-res ruins (`RUIN_D`), story props (pyres, burn pits, boxes, signs) | Retired from open map generation. |
| **`map.props` (`type === 'wreck'`) & `SETP` `k2_wreck`** | Pre-spawned dead tank/vehicle wrecks around maps & outside base walls | Removed cleanly. |
| **`map.props` fallback Bunker (`else`)** | Old octagonal grey concrete bunker + front gabion row | Replace directly with **`blender/watchtower/`** (`watchtower_{biome}_{intact\|damaged}`). |
| **`crushInit()` & `wiresInit()`** | Stray scatter crates, olive boxes, barrels, orange fuel drums, fence panels, loose pylon wires | Keep bases & countryside clean. |
| **`FORT` & Base-Perimeter `SETP` / `zoneDecor`** | Decorative blast wall covers (`blast`, `blastB`, `blastS`), HESCOs/gabions (`gab`), perimeter sandbags (`sandbagLine`), car wrecks (`k2_wreck`), random tank traps (`k2_traps` / hedgehogs), outer floodlights (`k2_flood` in `BANK.outer` & open `zoneDecor`) | Keep **all base interior props** (`BANK.wall`, `COURT`, walled interiors) and **build-site platforms/aprons** intact. |
| **`buildTrenches()` (`G.trenches`)** | Placeholder timber-and-sandbag trench strips | Disabled until **Entrenchments & Trenches Redesign** (logged in `docs/roadmap.md`). |

---

## 2. What Stays on Maps

1. **Natural Terrain & Scatter:** Heightmap terrain, coastlines/water, trees + forest floor, rocks/boulders (`rocks`, `boulders`), roads, rails, bridges, and crop fields.
2. **Core Zone Settlements, Interiors & Build Platforms:** HQs, Fortresses, Towns (and town interior blocks `leanto`/`block`/`tanks`/`yard`), Airbases, Ports, all **interior base props** (`BANK.wall`, `COURT`, walled interiors), and all **build-site aprons/platforms** remain intact.
3. **Browser Reference Build:** Shipped in web **`v27.29` ("Clean Perimeters")** by Keegan.
4. **Approved New Assets:**
   - **`blender/ring_farm/`** — Capturable Colony Ring Farms (`CLAUDE_IMPLEMENTATION.md` & `GAMEPLAY_AND_ANIMATION_SPEC.md`).
   - **`blender/watchtower/`** — Neutral garrisonable Watchtowers (`CLAUDE_IMPLEMENTATION.md` & `GAMEPLAY_AND_ANIMATION_SPEC.md`, replaces legacy concrete bunkers & watchtowers).

---

## 3. Live Combat Vehicle Wreck Cap

- **Web Preview Baseline:** `pushWreck()` caps active combat vehicle wrecks to **`<= 6` on screen**, **`35%` spawn chance**, **`15 s` fade** (`battle.js`).
- **Unity Production Guidance:** Keep destroyed vehicle wrecks sparse (pool max `6–8` active wrecks, short fade/despawn `12–15 s`, or impact blast + crater/scorch only on smaller vehicles) so battlefields stay readable and clean.

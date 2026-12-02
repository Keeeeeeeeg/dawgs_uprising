# Colony Ring Farm v11 — Game-Ready Asset Pack & Integration Guide

Ready-to-drop baked PBR assets for **Dawgs Uprising** (**Unity 6.3 LTS / URP 17.3.0** + **Web / Three.js**), exported from Blender `ring_farm_v11.py` via `ring_farm_bake.py`.

> **Also Read:** [GAMEPLAY_AND_ANIMATION_SPEC.md](./GAMEPLAY_AND_ANIMATION_SPEC.md) for capture rules, 4-man squad garrison modifiers, Halo Wars–style collapse + Rover rebuild loop, animation curves, `data/balance.json` schema block, and a starter `RingFarmVisualController.cs` script.

Replaces the legacy decorative farmstead props (`farmhouse`, `barn`, `silo`, `windmill` in `web/dawgs_uprising_v22.5.html` lines 4623–4648).

---

## 1. Directory Layout & Asset Manifest

- `glb/` — Self-contained binary glTF 2.0 (`float32`, Y-up right-handed meters, tangents included, embedded PBR ORM + Normal + Emissive + Alpha-feathered Ground Decal + Alpha-Cutout `MASK` `0.45` Double-Sided Crops) for Three.js / Web or Unity glTFast.
- `fbx/` — Binary FBX (`-Z` forward, `Y` up, unit scale `1.0`, relative texture references to `../tex/`) for native Unity URP prefab pipeline.
- `tex/` — `76` PNG textures:
  - Per-variant `2048x2048` Hard-Surface Atlas: `{tag}_arch_c.png` (sRGB Albedo), `{tag}_arch_n.png` (Tangent Normal), `{tag}_arch_orm.png` (glTF AO/Roughness/Metallic), `{tag}_arch_maskmap.png` (Unity URP MaskMap: `R=Metallic, G=AO, B=0, A=Smoothness`), `{tag}_arch_e.png` (Emissive), `{tag}_arch_mask.png` (`G=Emissive Mask`).
  - Per-variant `2048x2048` Feathered Ground Decal: `{tag}_ground_rgba.png` (tightly covering `±decal_r` with smooth radial alpha fade), `{tag}_ground_n.png` (Tangent Normal), `{tag}_ground_orm.png`.
  - Shared `1024x1024` Alpha-Cutout Foliage Maps: `crop_wheat_rgba.png` + `crop_wheat_n.png`, `crop_soy_rgba.png` + `crop_soy_n.png` (preserves original crossed-tuft card UVs for wispy wheat stalks and broadleaf soybean foliage).
- `meta/` — Exact Y-up coordinates for dynamic nodes, team material bindings, footprint radii, and world sockets (`*.meta.json`).

### All 8 Baked Variants

| Variant Tag | Biome | State | Preset | Outer Wall R | Decal R | Total Tris | GLB | FBX | Outer / Inner Nests | Floodlights | Air Drone |
|---|---|---|---|---:|---:|---:|---:|---:|---|---|---|
| `landmark_temp_intact` | `temp` | `intact` | `A` | 28.8 m | 39.3 m | 102,164 | 39.70 MB | 4.31 MB | 5 / 4 | 4 | Yes |
| `landmark_temp_rubble` | `temp` | `rubble` | `A` | 28.8 m | 39.3 m | 94,820 | 39.88 MB | 4.32 MB | 5 / 4 | 4 | No |
| `landmark_desert_intact` | `desert` | `intact` | `A` | 28.8 m | 39.3 m | 102,780 | 39.19 MB | 4.33 MB | 5 / 4 | 4 | Yes |
| `landmark_desert_rubble` | `desert` | `rubble` | `A` | 28.8 m | 39.3 m | 98,232 | 40.02 MB | 4.48 MB | 5 / 4 | 4 | No |
| `compact_temp_intact` | `temp` | `intact` | `A` | 19.0 m | 29.5 m | 61,416 | 34.01 MB | 2.60 MB | 4 / 2 | 3 | Yes |
| `compact_temp_rubble` | `temp` | `rubble` | `A` | 19.0 m | 29.5 m | 59,196 | 34.60 MB | 2.75 MB | 4 / 2 | 3 | No |
| `compact_desert_intact` | `desert` | `intact` | `B` | 19.0 m | 29.5 m | 58,368 | 32.92 MB | 2.50 MB | 4 / 2 | 3 | Yes |
| `compact_desert_rubble` | `desert` | `rubble` | `B` | 19.0 m | 29.5 m | 59,412 | 33.93 MB | 2.76 MB | 4 / 2 | 3 | No |

---

## 2. Prefab Node Hierarchy & Runtime Controls

Every `.glb` and `.fbx` shares identical hierarchy under root `RingFarm_{tag}`:

1. **`Arch_Static`** — Main hardened perimeter walls, inner wall, fighting decks (sized for 4-man infantry squads), central farm hub/bay (`AGRI-66` / `BAY-66B` or ruined building core in rubble), floodlight towers, recessed slotted steel walkway/gate grates, canal curbs/culverts, sprinkler truss (anchored cleanly into its support pylon), and 6-wheeled plowing rover (intact or wrecked hull). Uses `MAT_Arch_{tag}`.
2. **`Gate_SW_Door`** (+ child **`Gate_SW_Door_Team`** on intact variants) — Retractable SW gate leaf pivoted at `SOCK_GateSW` (`(-24.9415, 0.0, 14.4)` Landmark / `(-16.4545, 0.0, 9.5)` Compact).
   - **Closed state:** local offset `(0, 0, 0)`
   - **Open state:** animate local Y to `-1.85` meters (`open_offset_yup: [0.0, -1.85, 0.0]`) so friendly/captured squads & vehicles pass unobstructed.
3. **`Agri_Drone_Air`** (+ child **`Agri_Drone_ScanCone`**) — Present on all `intact` variants; origin centered at hover point.
   - Animate gentle vertical bob (`±0.16 m`) and subtle radial scan drift (`±0.35 m` orbit radius). Disable/swap prefab on destruction.
4. **`Capture_TeamGlow`** (on all `intact` variants, material `MAT_TeamGlow_{tag}`) — Capture pad octo-ring, perimeter/gate status bars, and rover telemetry strip.
   - Swap `_BaseColor` and `_EmissionColor` at runtime for Neutral / Dawgs Faction ownership without touching the `2048x2048` structural atlas.
5. **`Ground_Decal`** (`MAT_Ground_{tag}`) — Lightweight circular decal mesh (`1,296` tris) flattened cleanly at `y = +0.006 m` across all drivable roads, inner pad, and field tracks (no terrain bumpiness clipping vehicles), dipping below submerged canal trenches so `Canal_Water` never Z-fights. Radial outer edge (`0.78*R` to `0.99*R`) feathers smoothly into map terrain via PNG alpha.
6. **`Canal_Water`** (`MAT_Water_{tag}`) — Translucent glossy irrigation ring channel; animate UV offset slowly for flowing water.
7. **`Crop_Wheat`** (`MAT_Crop_Wheat`) & **`Crop_Soy`** (`MAT_Crop_Soy`) — Concentric crossed-card crop wedges mapped to `crop_wheat_rgba/n.png` and `crop_soy_rgba/n.png` with alpha cutout (`0.45`, double-sided).
8. **`Sockets/`** — Blender Empties matching `meta/ring_farm_{tag}.meta.json`:
   - `SOCK_CapturePad`, `SOCK_GateSW`, `SOCK_Rover`, `SOCK_DroneAir`, `SOCK_OuterNest_*`, `SOCK_InnerNest_*`, `SOCK_Floodlight_*`.

---

## 3. Unity 6.3 LTS (URP 17.3.0) Setup

Copy `fbx/` and `tex/` under `Assets/Art/Structures/RingFarm/` (or reference via Unity package):

1. **Texture Import Settings (`tex/*.png`):**
   - `*_arch_c.png`, `*_arch_e.png`, `*_ground_rgba.png`, `crop_wheat_rgba.png`, `crop_soy_rgba.png`: **sRGB = On**
   - `*_arch_n.png`, `*_ground_n.png`, `crop_wheat_n.png`, `crop_soy_n.png`: **Texture Type = Normal map** (`sRGB = Off`, OpenGL `+Y` normal space — leave Flip Green Channel unchecked unless project converts DirectX)
   - `*_arch_maskmap.png`, `*_arch_orm.png`, `*_arch_mask.png`, `*_ground_orm.png`: **Texture Type = Default, sRGB = Off** (Linear)
   - `crop_wheat_rgba.png`, `crop_soy_rgba.png`: **Wrap Mode U = Repeat, Wrap Mode V = Clamp** (prevents mipmap edge bleed at stalk tips).
2. **Material Mapping (`Universal Render Pipeline/Lit`):**
   - **`MAT_Arch_{tag}`:**
     - Base Map: `{tag}_arch_c.png`
     - Metallic Map: **`{tag}_arch_maskmap.png`**, Smoothness Source: **Metallic Alpha** (`Metallic = 1.0`, `Smoothness = 1.0`)
     - Normal Map: `{tag}_arch_n.png`
     - Emission: Checked, Map = `{tag}_arch_e.png`, HDR tint `(2.0, 2.0, 2.0)`
   - **`MAT_Ground_{tag}`:**
     - Surface Type: **Transparent**, Blending Mode: **Alpha**, Cast Shadows: **Off**
     - Base Map: `{tag}_ground_rgba.png`, Normal Map: `{tag}_ground_n.png`, Smoothness: `0.15`
   - **`MAT_Crop_Wheat` / `MAT_Crop_Soy`:**
     - Surface Type: **Opaque**, **Alpha Clipping: On**, **Threshold: `0.45`**, **Render Face: Both** (`Double Sided`)
     - Base Map: `crop_wheat_rgba.png` / `crop_soy_rgba.png`, Normal Map: `crop_wheat_n.png` / `crop_soy_n.png`, Smoothness: `0.26` (`Wheat`) / `0.38` (`Soy`)
   - **`MAT_TeamGlow_{tag}`:**
     - URP Lit or Unlit with HDR `_EmissionColor` (`Intensity ~2.2`); assign a `MaterialPropertyBlock` driven by owning team color on `Capture_TeamGlow` and `Gate_SW_Door_Team`.
   - **`MAT_Water_{tag}`:**
     - Surface Type: **Transparent**, Base Color `(0.04, 0.16, 0.20, 0.86)`, Smoothness `0.92`.
   - **`MAT_ScanCone_{tag}`:**
     - URP Particles/Unlit (Additive), Base `(0.10, 0.82, 0.96, 0.22)`, Double Sided.

---

## 4. Web / Three.js Quick Setup (`GLTFLoader`)

```js
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
loader.load('/assets/ring_farm/glb/ring_farm_landmark_desert_intact.glb', (gltf) => {
  const root = gltf.scene;
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = obj.name !== 'Ground_Decal' && obj.name !== 'Canal_Water';
    obj.receiveShadow = obj.name !== 'Agri_Drone_ScanCone';
    if (obj.name === 'Ground_Decal') {
      obj.material.transparent = true;
      obj.material.depthWrite = false;
      obj.material.polygonOffset = true;
      obj.material.polygonOffsetFactor = -1;
    }
    if (obj.name === 'Crop_Wheat' || obj.name === 'Crop_Soy' || obj.name === 'Agri_Drone_ScanCone') {
      obj.material.side = THREE.DoubleSide;
      if (obj.name.startsWith('Crop_')) obj.material.alphaTest = 0.45;
    }
  });
  scene.add(root);
});
```

---

## 5. Verification Performed Before Handoff

- All 8 variants passed `rf_v11_QA` (`floating = 0`) and disk verification (`8` `.glb`, `8` `.fbx`, `8` `.meta.json`, `76` `.png` textures, `0` missing/empty files).
- Re-imported patched `.glb` files back into a clean Cycles verification scene (`landmark_desert_intact`, `landmark_temp_rubble`, `compact_desert_intact`) and visually confirmed: wispy alpha-cutout wheat & broadleaf soybean rows matching studio renders, zero stray objects, proper `+Z` normal relief on `Ground_Decal`, crisp tire tracks and grates, intact metals/emissives, and clean radial ground decal blending.

# Watchtower Design A ("Sierra-117") v9 — Unity 6.3 LTS / URP 17.3.0 & Web Integration Guide

Ready-to-drop baked PBR assets for **Dawgs Uprising** (**Unity 6.3 LTS / URP 17.3.0** + **Web / Three.js**), generated from Blender `watchtower_v9.py` via `watchtower_bake.py` across all **3 biomes × 2 structural states (6 variants)**.

> **Also Read:** [GAMEPLAY_AND_ANIMATION_SPEC.md](./GAMEPLAY_AND_ANIMATION_SPEC.md) for the **Neutral Map-Prop Garrison Rule** (no objective capture label), **4 Lower + 2 Upper snappable 4-man cover sockets**, **garrisoned `vision: 85` LOS boost**, `Optic_Pod_Pivot` sweep behavior, `intact` ↔ `damaged` transitions, and a drop-in `WatchtowerVisualController.cs` script.

---

## 1. Directory Layout & Asset Manifest

- `glb/` — Self-contained binary glTF 2.0 (`float32`, Y-up right-handed meters, tangents included, embedded PBR `ORM` + Tangent Normal + Emissive + Feathered Alpha Ground Decal + Double-Sided Alpha-Clip Canopy with `TEXCOORD_1` & `_WINDWEIGHT` point attribute).
- `fbx/` — Binary FBX (`-Z` forward, `Y` up, unit scale `1.0`, relative texture references to `../tex/`, preserves both `UV1` and `WindWeight` vertex color channel).
- `tex/` — `72` PNG textures (`12` per variant):
  - **2048×2048 Hard-Surface Atlas** (`Watchtower_Body` + `Optic_Pod_Pivot` share UV space cleanly):
    - `{tag}_arch_c.png` (sRGB Albedo with baked crevice AO)
    - `{tag}_arch_n.png` (Tangent Normal, OpenGL `+Y`)
    - `{tag}_arch_orm.png` (glTF: `R=AO, G=Roughness, B=Metallic`)
    - `{tag}_arch_maskmap.png` (Unity URP Lit MaskMap: `R=Metallic, G=AO, B=0, A=Smoothness`)
    - `{tag}_arch_e.png` (sRGB Emissive: floodlights, sensor lenses, power LEDs)
  - **1024×1024 Tattered / Flapping Canopy** (`Canopy_Cloth`):
    - `{tag}_canopy_rgba.png` (sRGB Camo Albedo + Tattered Alpha Cutout hem/blast tears)
    - `{tag}_canopy_n.png` (Tangent Normal)
    - `{tag}_canopy_orm.png` (glTF ORM)
    - `{tag}_canopy_maskmap.png` (Unity URP Lit MaskMap)
  - **1024×1024 Feathered Ground Decal** (`Ground_Decal`, covering `rx = 9.4 m, ry = 9.2 m`):
    - `{tag}_ground_rgba.png` (sRGB dirt/sand/frost + soft radial fade starting `0.46R → 0.95R`)
    - `{tag}_ground_n.png` (Tangent Normal)
    - `{tag}_ground_orm.png` (glTF ORM)
- `meta/` — `*.meta.json` holding exact Unity Y-up coordinates & facing angles for all `14` sockets, bounds, and sub-mesh stats.

### All 6 Baked Variants

| Variant Tag | Biome | State | Total Tris | Sub-Mesh Tris (Body / Optic / Canopy / Team / Decal) | GLB | FBX |
|---|---|---|---:|---|---:|---:|
| `temp_intact` | `temp` | `intact` | 14,152 | 11,134 / 414 / 616 / 44 / 1,944 | 17.26 MB | 465.9 KB |
| `temp_damaged` | `temp` | `damaged` | 10,536 | 7,558 / 406 / 616 / 12 / 1,944 | 18.65 MB | 375.0 KB |
| `desert_intact` | `desert` | `intact` | 14,152 | 11,134 / 414 / 616 / 44 / 1,944 | 17.55 MB | 466.3 KB |
| `desert_damaged` | `desert` | `damaged` | 10,536 | 7,558 / 406 / 616 / 12 / 1,944 | 18.97 MB | 375.3 KB |
| `arctic_intact` | `arctic` | `intact` | 14,152 | 11,134 / 414 / 616 / 44 / 1,944 | 17.45 MB | 466.0 KB |
| `arctic_damaged` | `arctic` | `damaged` | 10,536 | 7,558 / 406 / 616 / 12 / 1,944 | 18.81 MB | 375.2 KB |

---

## 2. Prefab Node Hierarchy (`Watchtower_{tag}`)

Every `.glb` and `.fbx` shares identical object hierarchy under root `Watchtower_{tag}` (units: **meters**, Y-up):

1. **`Watchtower_Body`** (`MAT_Arch_{tag}`) — Seamless Halo 3 *Standoff* fortified lower bays (straight East wing, flared NW & SW bastions), auto-matched cast-in-place glacis & apron, grounded counterfort buttress ribs, West stairwell, SE armored generator, `| 0 7` stencils, rear 7-segment arched doorway, upper parapet + canopy poles, and lattice mast.
2. **`Optic_Pod_Pivot`** (`MAT_Arch_{tag}`) — Dual-lens optical turret housing + whip antennas. Object pivot is centered cleanly at the rotary collar base:
   - `intact`: `(2.06, 7.27, 1.78)` (Unity Y-up)
   - `damaged`: `(2.26, 7.09, 1.94)` (tilted, dark lenses)
   - Rotate `Optic_Pod_Pivot.localRotation` around local **`Y`** (`360°` sweep when garrisoned; idle when empty/damaged).
3. **`Canopy_Cloth`** (`MAT_Canopy_{tag}`) — Subdivided `14×14` tented camo tarp + hanging weathered fringed skirt (`intact`) or torn/blast-shredded skirt (`damaged`). Carries pinned-at-poles wind weights (`0.0` at corner clamps & diagonal ridge poles, `0.35..1.0` across inner spans, eaves, and fringe tips) in:
   - **Unity FBX:** `Vertex Color` (`WindWeight.r` = amplitude weight, `WindWeight.g` = phase) AND **`UV1` (`TEXCOORD1`: `.x` = weight, `.y` = phase)**
   - **glTF/GLB:** **`TEXCOORD_1` (`UV1`)** AND custom float2 attribute `_WINDWEIGHT` (keeping `COLOR_0` omitted so default glTF materials never tint albedo).
4. **`Team_Accent`** (`MAT_TeamAccent_{tag}`) — Upper front faction ID plate (`intact`) / rear status plate (`damaged`) authored with a neutral grey PBR base `(0.56, 0.58, 0.56)` for clean `MaterialPropertyBlock` tinting (Neutral / Occupying Faction).
5. **`Ground_Decal`** (`MAT_Ground_{tag}`) — Flat radial dirt/sand/snow apron (`y = +0.006 m`, `rx = 9.4 m, ry = 9.2 m`) fading smoothly via alpha from `0.46 R` out to `0.95 R`. Disable Cast Shadows on `Ground_Decal`.
6. **`Sockets/`** (`14` Empty Transforms):
   - Lower 4-man Cover Bays (`y = 0.48 m`): `SOCK_Cover_SE`, `SOCK_Cover_NE`, `SOCK_Cover_NW`, `SOCK_Cover_SW`
   - Upper Fighting Deck (`y = 3.10 m`): `SOCK_Deck_Front`, `SOCK_Deck_Rear`
   - Doorways & Utilities: `SOCK_Door_Front`, `SOCK_Door_Rear`, `SOCK_OpticPivot`, `SOCK_VisionOrigin` (`y = 7.65 m`), `SOCK_Floodlight`, `SOCK_VFX_Damage_0..2`.

---

## 3. Unity 6.3 LTS (URP 17.3.0) Import & Material Setup

Copy `fbx/` and `tex/` under `Assets/Art/Structures/Watchtower/`:

1. **Texture Importer Rules (`tex/*.png`):**
   - `*_arch_c.png`, `*_arch_e.png`, `*_canopy_rgba.png`, `*_ground_rgba.png`: **sRGB = On**
   - `*_arch_n.png`, `*_canopy_n.png`, `*_ground_n.png`: **Texture Type = Normal map**, **sRGB = Off** (OpenGL `+Y` normal space — leave Flip Green Channel off)
   - `*_arch_maskmap.png`, `*_arch_orm.png`, `*_canopy_maskmap.png`, `*_canopy_orm.png`, `*_ground_orm.png`: **Texture Type = Default, sRGB = Off** (Linear)
   - `*_canopy_rgba.png`: set **Alpha Is Transparency = Off** (uses Alpha Clipping) and **Wrap Mode = Clamp** to prevent fringe repeat bleed.

2. **Material Mapping (`Universal Render Pipeline/Lit`):**
   - **`MAT_Arch_{tag}`:**
     - Base Map: `{tag}_arch_c.png`
     - Metallic Map: **`{tag}_arch_maskmap.png`** (Smoothness Source: **Metallic Alpha**, `Metallic = 1.0`, `Smoothness = 1.0`)
     - Normal Map: `{tag}_arch_n.png`
     - Emission: Checked, Map = `{tag}_arch_e.png`, HDR Tint `(2.0, 2.0, 2.0)`
   - **`MAT_Canopy_{tag}`:**
     - Base Map: `{tag}_canopy_rgba.png`
     - **Alpha Clipping: On**, Threshold: **`0.45`**
     - **Render Face: Both (`Double Sided`)**
     - Metallic Map: `{tag}_canopy_maskmap.png` (Metallic `0.0`), Normal Map: `{tag}_canopy_n.png`
     - *(Optional)* Assign the URP Wind Shader below so eaves/fringe flap cleanly in wind!
   - **`MAT_Ground_{tag}`:**
     - Surface Type: **Transparent**, Blending Mode: **Alpha**, **Cast Shadows: Off**
     - Base Map: `{tag}_ground_rgba.png`, Normal Map: `{tag}_ground_n.png`, Smoothness: `0.15`
   - **`MAT_TeamAccent_{tag}`:**
     - URP Lit, Base `(0.56, 0.58, 0.56)`, Roughness `0.34`, Metallic `0.22`; drive `_BaseColor` & `_EmissionColor` via `MaterialPropertyBlock`.

---

## 4. URP Canopy Wind Displacement Snippet (Shader Graph / HLSL Custom Function)

Because `Canopy_Cloth` encodes `WindWeight = 0.0` at all 4 corner clamps & diagonal ridge poles and ramps to `1.0` on outer eaves and tattered fringe tips, vertex wind motion stays **100% anchored to the steel frame** with zero frame detachment.

Drop this into a **Shader Graph `Custom Function` node** (Position output in Object Space, connected to **Vertex → Position**) or URP Lit custom vertex pass:

```hlsl
// Inputs:
//   PositionOS : float3 (Vertex Position Object Space)
//   NormalOS   : float3 (Vertex Normal Object Space)
//   WindData   : float2 (Connect UV1.xy OR VertexColor.rg)
//                x = WindWeight (0 = pinned at clamps/poles, 1 = free edge/fringe)
//                y = Phase offset [0..1]
//   TimeSec    : float  (_Time.y)
//   WindDirOS  : float3 (e.g., normalize(float3(1.0, 0.15, 0.4)))
//   WindAmp    : float  (e.g., 0.065 meters)
//   WindFreq   : float  (e.g., 3.2)

void WatchtowerCanopyWind_float(
    float3 PositionOS,
    float3 NormalOS,
    float2 WindData,
    float  TimeSec,
    float3 WindDirOS,
    float  WindAmp,
    float  WindFreq,
    out float3 OutPositionOS)
{
    float weight = saturate(WindData.x);
    float phase  = WindData.y * 6.2831853 + dot(PositionOS.xz, float2(2.7, 3.1));

    // Primary gust ripple + fast secondary fringe flutter
    float wave1 = sin(TimeSec * WindFreq + phase);
    float wave2 = sin(TimeSec * (WindFreq * 2.35) + phase * 1.7 + 1.1) * 0.40;
    float flutter = (wave1 + wave2) * weight * WindAmp;

    // Combine lateral wind push + fabric billow along normal / vertical lift
    float3 disp = normalize(WindDirOS) * (flutter * 0.85)
                + float3(0.0, flutter * 0.55, 0.0)
                + NormalOS * (wave1 * weight * WindAmp * 0.25);

    OutPositionOS = PositionOS + disp;
}
```

---

## 5. Web / Three.js Quick Setup (`GLTFLoader`)

```js
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
loader.load('/assets/watchtower/glb/watchtower_temp_intact.glb', (gltf) => {
  const root = gltf.scene;
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = obj.name !== 'Ground_Decal';
    obj.receiveShadow = true;
    if (obj.name === 'Ground_Decal') {
      obj.material.transparent = true;
      obj.material.depthWrite = false;
      obj.material.polygonOffset = true;
      obj.material.polygonOffsetFactor = -1;
    }
    if (obj.name === 'Canopy_Cloth') {
      obj.material.side = THREE.DoubleSide;
      obj.material.alphaTest = 0.45;
    }
  });
  scene.add(root);
});
```

---

## 6. Pre-Handoff Verification Completed

- All `6` `.glb`, `6` `.fbx`, `6` `.meta.json`, and `72` `.png` texture maps verified non-empty on disk (`temp`, `desert`, `arctic` × `intact`, `damaged`).
- Re-imported `temp_intact`, `temp_damaged`, `desert_intact`, and `arctic_intact` `.glb` files back into a clean Cycles verification scene (`WT_GLB_VERIFY_*`), confirming exact sub-mesh hierarchy, zero proxy infantry units, collar-centered `Optic_Pod_Pivot`, `UV1`/`_WINDWEIGHT` attributes on `Canopy_Cloth`, pure camo albedo without vertex-color multiply tinting, and clean soft-feathered `Ground_Decal` blending.

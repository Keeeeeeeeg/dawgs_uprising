# Watchtower Design A ("Sierra-117") — Gameplay, Garrisoning & Animation Spec

Functional integration specification for the baked **Watchtower ("Sierra-117")** assets (`blender/watchtower/`) in **Dawgs Uprising** (`packages/com.dawgs.sim/` + `unity/`).

> Aligns directly with Keegan's Watchtower design rules and existing `data/balance.json` parameters (`tower.vision = 85`).

---

## 1. Strategic Role: Neutral Garrisonable Map Prop

Unlike **Colony Ring Farms** or **Towns/Capturable Sectors**, the Watchtower is a **neutral tactical garrison position** placed along lanes, ridges, and flank chokepoints:

1. **Spawns Neutral & Empty:** No floating sector/capture label (`UI Nameplate / Objective Badge` disabled). `Team_Accent` displays neutral slate steel (`#9AA6AE`) and `Optic_Pod_Pivot` + Floodlight remain **idle / off**.
2. **Active Occupancy Only (No Sticky Ownership):**
   - Ownership transfers to the occupying player **only while at least one friendly infantry squad actively mans a lower cover bay or upper deck slot**.
   - **When Unmanned → Returns to Neutral & Empty Immediately:** Once the last garrisoned squad exits or is eliminated, ownership resets to **Neutral**, `Team_Accent` reverts to `#9AA6AE`, the elevated **vision/LOS boost drops off**, and `Optic_Pod_Pivot` stops sweeping (plus Floodlight powers down).

---

## 2. Garrisoned LOS Boost (`vision: 85`) & Elevation Sighting

- **Inactive (Empty):** Grants **`0` bonus vision** (structure itself acts only as map terrain/cover).
- **Active (Garrisoned by ≥1 Infantry Squad, `intact` state only):**
  - Activates elevated Line-of-Sight origin at **`SOCK_VisionOrigin`** (`(2.06, 7.65, 1.78)` Unity Y-up — **7.65 m** above ground, clearing low hills, perimeter walls, and brush).
  - Applies **`vision = 85`** (from `data/balance.json` → `buildings.tower.vision: 85`) with high-ground fog-of-war / stealth reveal advantage over terrain occluders.
  - Powers up `Optic_Pod_Pivot` (`360°` surveillance sweep) and `SOCK_Floodlight` (`intact` only).
- **When `damaged`:** Optical mast is bent and darkened (`active_when_garrisoned: false`). Damaged towers **cannot provide the elevated `85` optic LOS boost** (until repaired/rebuilt), though survivors may still take rough terrain cover behind breached concrete blocks.

---

## 3. Snappable 4-Man Squad Cover Positions (6 Total Slots)

Both levels feature fortified Halo 3 *Standoff*-style shooting positions sized cleanly for `1.8 m` infantry 4-man squads. Every coordinate below exists as an exact `SOCK_*` Empty inside both `.glb` and `.fbx` under `Sockets/`, and in `meta/watchtower_{tag}.meta.json`.

### Lower Perimeter Cover Bays (`4` Bays — Ground Apron `y = +0.48 m`)

| Socket Name | Position (Unity Y-up m) | Facing Yaw (`Unity Euler Y`) | Wall Section | Squad Cover Role |
|---|---:|---:|---|---|
| `SOCK_Cover_SE` | `( 4.30, 0.48,  2.15)` | `+90.0°` (East) | Straight *Standoff* East-South Wing | East flank & south road approach |
| `SOCK_Cover_NE` | `( 3.38, 0.48, -3.69)` | `  0.0°` (North) | Straight *Standoff* North-East Corner | Rear East lane & approach |
| `SOCK_Cover_NW` | `(-3.88, 0.48, -3.79)` | `+11.5°` (NNE) | Flared North-West Bastion | North/West flank sweep |
| `SOCK_Cover_SW` | `(-3.59, 0.48,  3.63)` | `+171.75°` (SSW) | Flared South-West Bastion | Front-left lane & stairwell foot |

### Upper Fighting Deck Slots (`2` Slots — Upper Platform `y = +3.10 m`)

| Socket Name | Position (Unity Y-up m) | Facing Yaw (`Unity Euler Y`) | Embrasure / Deck Side | Squad Cover Role |
|---|---:|---:|---|---|
| `SOCK_Deck_Front` | `(-0.35, 3.10,  1.32)` | `180.0°` (South) | Main front chest-high armored parapet | Primary forward elevated fire arc |
| `SOCK_Deck_Rear` | `( 0.15, 3.10, -1.35)` | `  0.0°` (North) | Rear barred vision embrasure | Rear guard / `360°` overwatch |

### Squad Snapping & Navigation Rules
- **Approach Path:**
  - Lower bays enter via the flush South front apron step (`(0, 0, 3.60)`) or rear sally-port ramp around `SOCK_Door_Rear` (`(-0.88, 0.48, -2.85)`).
  - Upper deck squads climb the exterior West flank steel staircase (`x ≈ -3.30`) cleanly onto the `y = 3.10 m` deck.
- **Snap Line Formation:** Place the 4 squad members centered on the socket at `0.54 m` lateral spacing along the socket's local Right (`X`) axis, oriented toward `facing_deg_unity` (`local +Z` outward over the firing sill).
- **Recommended Garrison Cover Modifiers (mirrors `data/balance.json` `manning` / `cover` curves):**
  - Lower *Standoff* Bays (`0.48 m` sill): **Cover Damage Multiplier `0.68`** (`32%` ballistic reduction), **Blast Mitigation `0.65`**, **Range Bonus `1.08×`**.
  - Upper Deck Slots (`3.10 m` deck): **Cover Damage Multiplier `0.60`** (`40%` reduction behind armored parapet), **Blast Mitigation `0.60`**, **Range Bonus `1.18×` + High-Ground Accuracy Bonus**.

---

## 4. Dynamic Visuals, Canopy Wind & State Machine

| Node / Socket | Trigger / State | Exact Runtime Behavior |
|---|---|---|
| **`Optic_Pod_Pivot`** | Garrisoned (`>= 1` squad) & `intact` | Oscillates/sweeps continuously around **local `Y` axis** (`±180°` ping-pong or continuous `24°/s` rotation). When empty, eases smoothly back to rest yaw (`+118°` default) and pauses. Hidden/bent on `damaged`. |
| **`Canopy_Cloth`** | Always (URP Wind Shader) | Reads `WindWeight.r` / `UV1.x` (`0.0` pinned at 4 steel corner clamps & diagonal ridge poles → `1.0` on eaves & tattered fringe strips) + phase `WindWeight.g` / `UV1.y` for subtle continuous gust ripple & edge flutter. |
| **`Team_Accent`** | Empty vs Manned | **Empty:** Neutral `#9AA6AE`, low emission (`×0.15`). **Manned:** Faction color tint with clean emission (`×1.6`). **Unmanned again:** Resets immediately to `#9AA6AE`. |
| **`SOCK_Floodlight`** | Garrisoned & `intact` | Optional URP `SpotLight` (warm-amber `4200K`, Spot `62°`, pitched `-38°` down toward front approach) toggles **On** while manned, **Off** when empty/damaged. |
| **NavMesh / Collider** | `intact` & `damaged` | Use a simplified compound box collider around `Watchtower_Body` (`11.4 × 8.6 × 10.7 m` Y-up bounds) — **do NOT generate terrain/navmesh obstacles from `Ground_Decal`** (`rx = 9.4, ry = 9.2 m` sits flat at `y = +0.006 m`). |

---

## 5. Destruction (`intact` → `damaged`) & Repair Loop

| Property | Value | Notes |
|---|---:|---|
| Structure Max HP | `1400` (`data/balance.json` `buildings.tower.hp`) | Heavy Concrete / Structure armor |
| Destruction Swap Duration | `1.2 s` blast/dust burst | Spawn smoke & spark VFX at **`SOCK_VFX_Damage_0..2`** (`t = 0.0 s`); swap `watchtower_{biome}_intact` → `watchtower_{biome}_damaged` at peak dust (`t ≈ 0.30 s`) |
| On Destruction | Eject squads + Lose LOS | Immediately eject surviving manned squads onto ground exit offsets around `Ground_Decal`, reset owner to Neutral, and revoke `vision: 85` boost |
| Optional Engineer / Rover Rebuild | `12.0 s` (`75` Supply) | Friendly Engineer/Rover repairs `damaged` → `intact`, restoring upper parapet cover, camo canopy, and `Optic_Pod_Pivot` LOS capability (stays Neutral until manned unless Engineer remains in a slot) |

---

## 6. Drop-In Unity C# Controller (`WatchtowerVisualController.cs`)

```csharp
using UnityEngine;

namespace Dawgs.Unity.Structures
{
    public class WatchtowerVisualController : MonoBehaviour
    {
        [Header("State Roots")]
        public GameObject intactRoot;
        public GameObject damagedRoot;

        [Header("Dynamic Intact Nodes")]
        public Transform opticPodPivot;
        public MeshRenderer teamAccentRenderer;
        public Light floodlight;
        public ParticleSystem[] damageVfx;

        [Header("Sockets")]
        public Transform visionOrigin;
        public Transform[] lowerCoverBays;  // SOCK_Cover_SE, NE, NW, SW
        public Transform[] upperDeckSlots;  // SOCK_Deck_Front, Rear

        [Header("Optic Sweep & Neutral Palette")]
        public Color neutralColor = new Color(0.604f, 0.651f, 0.682f, 1f); // #9AA6AE
        public float opticSweepDegPerSec = 26f;

        private bool _isDamaged;
        private bool _isGarrisoned;
        private MaterialPropertyBlock _teamBlock;
        private static readonly int BaseColorId = Shader.PropertyToID("_BaseColor");
        private static readonly int EmissionColorId = Shader.PropertyToID("_EmissionColor");

        private void Awake()
        {
            _teamBlock = new MaterialPropertyBlock();
            SetGarrisonState(false, neutralColor);
            SetDamaged(false);
        }

        /// <summary>
        /// Watchtower is a neutral map prop: call with garrisoned=true while >= 1 squad
        /// occupies any cover bay/deck slot; call with garrisoned=false immediately when empty.
        /// </summary>
        public void SetGarrisonState(bool garrisoned, Color teamColor)
        {
            _isGarrisoned = garrisoned && !_isDamaged;
            Color activeCol = _isGarrisoned ? teamColor : neutralColor;
            float emissionMul = _isGarrisoned ? 1.6f : 0.15f;

            _teamBlock.SetColor(BaseColorId, activeCol);
            _teamBlock.SetColor(EmissionColorId, activeCol * emissionMul);
            if (teamAccentRenderer != null)
                teamAccentRenderer.SetPropertyBlock(_teamBlock);

            if (floodlight != null)
                floodlight.enabled = _isGarrisoned;
        }

        public bool ProvidesGarrisonLosBoost() => _isGarrisoned && !_isDamaged;

        public void SetDamaged(bool damaged)
        {
            _isDamaged = damaged;
            if (intactRoot != null) intactRoot.SetActive(!damaged);
            if (damagedRoot != null) damagedRoot.SetActive(damaged);

            if (damaged)
            {
                SetGarrisonState(false, neutralColor);
                if (damageVfx != null)
                    foreach (var vfx in damageVfx)
                        if (vfx != null) vfx.Play();
            }
        }

        private void Update()
        {
            if (!_isDamaged && _isGarrisoned && opticPodPivot != null)
            {
                opticPodPivot.Rotate(0f, opticSweepDegPerSec * Time.deltaTime, 0f, Space.Self);
            }
        }
    }
}
```

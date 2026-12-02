# Colony Ring Farm — Gameplay, Destruction/Rebuild & Animation Spec

Complete functional specification for integrating the baked Colony Ring Farm assets (`blender/ring_farm/`) into **Dawgs Uprising** (`packages/com.dawgs.sim/` + `unity/` + Three.js), replacing the decorative legacy farmstead props (`web/dawgs_uprising_v22.5.html` lines 4623–4648).

---

## 1. Strategic Role & Variant Mapping

Colony Ring Farms are capturable agricultural strongpoints positioned outside main bases/towns or as map-control objectives.

| Variant Class | Variants | Outer Wall R | Footprints | Economy Yield | Max Squad Nests | Intended Map Role |
|---|---|---:|---|---|---:|---|
| **Landmark** | `landmark_temp`, `landmark_desert` (`Preset A`: `AGRI-66`) | `28.8 m` (`decal_r = 39.3 m`) | Major sector objective | `+8` Supply / tick + `+1.2` Manpower | **9** (`5` Outer + `4` Inner) | Hero contested farm compound between lanes |
| **Compact** | `compact_temp` (`Preset A`), `compact_desert` (`Preset B`: `BAY-66B`) | `19.0 m` (`decal_r = 29.5 m`) | Tighter perimeter / flank | `+5` Supply / tick + `+0.6` Manpower | **6** (`4` Outer + `2` Inner) | Satellite capture farm outside Towns / Capitals |

---

## 2. Capture Pad & Ownership Mechanics (`SOCK_CapturePad`)

- **Trigger Anchor:** `SOCK_CapturePad` (Y-up world local offset from root: `(-2.8, 0.05, 3.2)` Landmark / `(-1.5, 0.05, 1.9)` Compact).
- **Capture Zone Radius:** `3.5 m` (Landmark) / `2.6 m` (Compact).
- **Rules:**
  - Starts **Neutral** (or map-assigned owner). Any **infantry squad** standing inside `SOCK_CapturePad` captures the ring farm when no opposing units contest the pad (`capture_time ≈ 12.0 s`, scaled smoothly by squad count up to `2×`).
  - While **Destroyed (`*_rubble`)**: capture pad loses its team hologram ring; economic income drops to `0`, garrison nests unlock/disable, and `SOCK_CapturePad` remains exposed so a **Rover** can repair/rebuild it back to `*_intact` (returning ownership to the rebuilding Rover's team).
- **Income & Resupply Aura (`intact` only):**
  - Grants owning team periodic Supply trickle + Manpower bump aligned with `data/balance.json` eco curves.
  - Friendly infantry standing inside the inner courtyard (`r < R_IN_WALL`) receive a passive slow out-of-combat heal/resupply trickle (`+2 HP/s` after `8 s` out of combat).

---

## 3. Fighting Nests & 4-Man Squad Cover (`SOCK_OuterNest_*`, `SOCK_InnerNest_*`)

Every Ring Farm has pre-sized hardened concrete & titanium-slate **4-man infantry squad fighting decks** built directly into its inner and outer perimeter rings:
- **Landmark:** `5` Outer (`SOCK_OuterNest_0..4` at `y = 0.88 m`) + `4` Inner (`SOCK_InnerNest_0..3` at `y = 0.36 m`)
- **Compact:** `4` Outer (`SOCK_OuterNest_0..3`) + `2` Inner (`SOCK_InnerNest_0..1`)

### Manning / Garrison Behavior (Aligned with `data/balance.json` `manning`)
- Friendly infantry ordered onto the farm (or auto-manning nearby nests when idle) walk through open gates (`SOCK_GateSW` or unblocked N/E road) and snap a 4-man line cleanly onto the nest deck tangent (`rotation_yup` oriented radially outward).
- **Combat Modifiers while Manned (mirrors Fortress/Town `manning` curves):**
  - **Cover Damage Reduction:** `0.75` (`25%` damage taken from direct ballistic fire)
  - **Range Bonus:** `1.12×`
  - **Armor / Blast Mitigation:** `0.65`
- **Vehicle Clearance Rule:** Vehicles pass cleanly through the road gates & across `Ground_Decal` without bumping (`Ground_Decal` is planar at `y = +0.006 m` on drivable zones; do NOT generate heightmap collider bumps from `Ground_Decal`).

---

## 4. Destruction (`intact` → `rubble`) & Rover Rebuild (`rubble` → `intact`)

Designed directly after **Halo Wars** base destruction & engineering rebuild loops:

| Property | Landmark | Compact |
|---|---:|---:|
| Structure Max HP | `2200` | `1500` |
| Armor Type | Heavy Concrete / Structure | Heavy Concrete / Structure |
| Collapse Duration (`intact` → `rubble`) | `1.8 s` burst VFX | `1.4 s` burst VFX |
| Rover Rebuild Time (`rubble` → `intact`) | `18.0 s` | `12.0 s` |
| Rover Rebuild Cost | `90` Supply (`~50%` discount vs new build) | `60` Supply |

### State Transition Sequence
1. **When Structure HP hits `0`:**
   - Eject any manned squads from `SOCK_OuterNest_*` and `SOCK_InnerNest_*` onto inner/outer courtyard exit positions (`35%` max HP structural collapse splash damage to units directly inside the central hub footprint).
   - Disable `Capture_TeamGlow`, `Agri_Drone_Air`, `Agri_Drone_ScanCone`, sprinkler mist, and floodlights.
   - Play concrete explosion + dust plume + collapse audio anchored at `(0, 1.5, 0)` and hub corners.
   - At peak dust opacity (`t ≈ 0.35 s`), swap active model from `ring_farm_{variant}_intact` → `ring_farm_{variant}_rubble`.
   - Note that the `*_rubble` model preserves the breached perimeter walls, felled light tower, heat-damaged sparse crops, central concrete-and-steel ruins blended into scorched ground, and the **wrecked stationary 6-wheeled plowing rover hull** at `SOCK_Rover`.
2. **Rover Rebuild:**
   - Command a friendly **Rover** onto `SOCK_CapturePad` (within `4.5 m`).
   - Rover deploys welder sparks/beam toward center hub (`rebuild_time` seconds).
   - On completion: brief construction flash → swap `ring_farm_{variant}_rubble` → `ring_farm_{variant}_intact`, restore `Gate_SW_Door`, reactivate `Agri_Drone_Air`, set `Capture_TeamGlow` to Rover's team color, and unlock income + nest sockets.

---

## 5. Animation, Material & VFX Rigging Table

Every node below exists by exact name in both `.glb` and `.fbx` exports under `RingFarm_{tag}`:

| Node Name | Present In | Default / Trigger Behavior | Exact Runtime Parameters (Y-up meters) |
|---|---|---|---|
| `Gate_SW_Door` (+ child `Gate_SW_Door_Team`) | All 8 | Smooth vertical retract when friendly squad/vehicle within `7.5 m` of `SOCK_GateSW`; closes after `2.5 s` clear. Locked at `(0,0,0)` to hostile teams. | Closed: `(0, 0, 0)` → Open: **`(0, -1.85, 0)`**, `0.55 s` `EaseInOut` |
| `Agri_Drone_Air` | `intact` (4) | Continuous gentle agricultural hover & figure-8 scan drift above planted soy slice while intact. | Vertical bob `±0.16 m` (`0.45 Hz` sine), XY drift `±0.35 m` (`0.12 Hz`), subtle bank `±4°` |
| `Agri_Drone_ScanCone` | `intact` (4) | Child of `Agri_Drone_Air`; pulsing additive/transparent cyan scan beam over crops. | Alpha pulse `0.16..0.28` (`1.6 Hz`), subtle Y-scale `0.95..1.05` |
| `Capture_TeamGlow` & `Gate_SW_Door_Team` | `intact` (4) | Runtime faction tinting for ownership feedback (Neutral / player / AI). | Set `MAT_TeamGlow_*` `_BaseColor` & HDR `_EmissionColor` (`×2.2` intensity) via `MaterialPropertyBlock` |
| `Canal_Water` | All 8 | Continuous slow irrigation flow along ring channel. | Scroll shader UV `(u + t*0.025, v + t*0.015)` |
| `Arch_Static` (Stationary 6x6 Plow Rover, Sprinkler, Hub) | All 8 | Static baked geometry (`MAT_Arch_{tag}`). Note central sprinkler arm connects cleanly into its support pylon on both Landmark & Compact. | Attach optional mist ParticleSystem along the crop sprinkler radial arm (`~16–19 m` Landmark, `~10–13 m` Compact) when `intact` |
| `SOCK_Floodlight_*` | All 8 | Attach URP `SpotLight` (warm-white `4800K`) + subtle volumetric flare cone on `intact` variants; disabled/flickering on `rubble`. | Pitch `-52°` inward toward center pad, Spot Angle `68°` |

### Dawgs Faction Team Color Palette (Matches `documents/Dawgs Uprising/roadmap.md`)
- **Neutral:** `#9AA6AE` (muted cool steel, `Emission ×0.8`)
- **Dawgs Green:** `#16D98C`
- **Crimson Legion Red:** `#F03838`
- **Iron Covenant Violet:** `#9B4DFF`
- **Ear Gaugers Blue:** `#22A8FF`
- **Tribal Skull Gold:** `#F5B82E`

---

## 6. Suggested `data/balance.json` Structure Entry

If registering Ring Farm stats inside `data/balance.json` (`buildings.ring_farm` / `fort`):

```json
"ringFarmLandmark": {
  "name": "Colony Ring Farm",
  "hp": 2200,
  "income": 8,
  "manpower": 1.2,
  "captureRadius": 3.5,
  "captureTime": 12,
  "healPerSec": 2.0,
  "rebuildCost": 90,
  "rebuildTime": 18,
  "cover": 0.75,
  "armor": 0.65,
  "range": 1.12,
  "outerNests": 5,
  "innerNests": 4
},
"ringFarmCompact": {
  "name": "Outpost Farmstead",
  "hp": 1500,
  "income": 5,
  "manpower": 0.6,
  "captureRadius": 2.6,
  "captureTime": 9,
  "healPerSec": 1.5,
  "rebuildCost": 60,
  "rebuildTime": 12,
  "cover": 0.75,
  "armor": 0.65,
  "range": 1.12,
  "outerNests": 4,
  "innerNests": 2
}
```

---

## 7. Drop-In Unity C# Controller Template (`RingFarmVisualController.cs`)

```csharp
using UnityEngine;

namespace Dawgs.Unity.Structures
{
    public class RingFarmVisualController : MonoBehaviour
    {
        [Header("Variant Visual Roots")]
        public GameObject intactRoot;
        public GameObject rubbleRoot;

        [Header("Dynamic Intact Children")]
        public Transform gateSwDoor;
        public Transform agriDroneAir;
        public MeshRenderer captureTeamGlow;
        public MeshRenderer gateTeamGlow;
        public MeshRenderer canalWater;
        public Light[] floodlights;

        [Header("Animation Tuning")]
        public float gateOpenDropY = -1.85f;
        public float gateMoveSpeed = 3.6f;

        private bool _isDestroyed;
        private bool _gateOpen;
        private Vector3 _gateClosedPos;
        private Vector3 _droneBasePos;
        private MaterialPropertyBlock _teamBlock;
        private static readonly int BaseColorId = Shader.PropertyToID("_BaseColor");
        private static readonly int EmissionColorId = Shader.PropertyToID("_EmissionColor");

        private void Awake()
        {
            _teamBlock = new MaterialPropertyBlock();
            if (gateSwDoor != null) _gateClosedPos = gateSwDoor.localPosition;
            if (agriDroneAir != null) _droneBasePos = agriDroneAir.localPosition;
            SetDestroyed(false);
        }

        public void SetOwnerColor(Color teamColor, float emissionIntensity = 2.2f)
        {
            _teamBlock.SetColor(BaseColorId, teamColor);
            _teamBlock.SetColor(EmissionColorId, teamColor * emissionIntensity);
            if (captureTeamGlow != null) captureTeamGlow.SetPropertyBlock(_teamBlock);
            if (gateTeamGlow != null) gateTeamGlow.SetPropertyBlock(_teamBlock);
        }

        public void SetGateOpen(bool open) => _gateOpen = open && !_isDestroyed;

        public void SetDestroyed(bool destroyed)
        {
            _isDestroyed = destroyed;
            if (intactRoot != null) intactRoot.SetActive(!destroyed);
            if (rubbleRoot != null) rubbleRoot.SetActive(destroyed);
            if (floodlights != null)
                foreach (var l in floodlights)
                    if (l != null) l.enabled = !destroyed;
        }

        private void Update()
        {
            float t = Time.time;

            if (!_isDestroyed && gateSwDoor != null)
            {
                Vector3 target = _gateClosedPos + (_gateOpen ? new Vector3(0f, gateOpenDropY, 0f) : Vector3.zero);
                gateSwDoor.localPosition = Vector3.MoveTowards(gateSwDoor.localPosition, target, gateMoveSpeed * Time.deltaTime);
            }

            if (!_isDestroyed && agriDroneAir != null)
            {
                float bob = Mathf.Sin(t * 2.8f) * 0.16f;
                float ox = Mathf.Cos(t * 0.75f) * 0.35f;
                float oz = Mathf.Sin(t * 1.50f) * 0.22f;
                agriDroneAir.localPosition = _droneBasePos + new Vector3(ox, bob, oz);
                agriDroneAir.localRotation = Quaternion.Euler(Mathf.Sin(t * 0.9f) * 3.5f, t * 14f, Mathf.Cos(t * 1.1f) * 3.0f);
            }

            if (canalWater != null && canalWater.sharedMaterial != null)
            {
                canalWater.sharedMaterial.mainTextureOffset = new Vector2(t * 0.025f, t * 0.015f);
            }
        }
    }
}
```

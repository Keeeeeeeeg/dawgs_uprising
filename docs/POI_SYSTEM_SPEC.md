# Tactical POI System Spec (Unity Production & Web v27.30)

**Author:** Keegan / Design & Pipeline (`2026-12-01`)
**Applies To:** `dawgs_uprising` (`unity/`, `packages/com.dawgs.sim/`, and `web/live/` `v27.30 "Tactical POIs"`)

---

## 1. Two Distinct Map Object Categories

| Category | Examples | Win Condition / `ZONES HELD` | Empire List & Deploy Selector | World Nameplate & Ground Ring |
|---|---|---|---|---|
| **Major Settlements** | HQ, Fortress, Town / City, Airbase, Port | Included | Included | Full floating nameplate, health/garrison bars, territory ring |
| **Tactical POIs** | Colony Ring Farm (`blender/ring_farm/`), Watchtower Design A (`blender/watchtower/`), future tactical spawns | **Excluded** | **Excluded** | **None** — Halo Wars style in-world readability (model trim/flags + subtle selection highlight when clicked, compact capture bar only while actively capturing) |

---

## 2. Halo Wars–Style Control & Occupation Rules

- **Active Manning Required (Vacate-to-Neutral):**
  - Both **Ring Farms** and **Watchtowers** (and future garrisonable Tactical POIs) belong **only to the faction actively manning/occupying them**.
  - **Vacating flips control back to neutral.** Units cannot capture-and-leave to hold passive income or vision.
  - **Ring Farms:** Must be actively manned to claim and receive their income & manpower bonus (`+$X/s`, `+Y MP/min`), plus fortress-grade cover on their fighting decks. Can still be shelled to rubble and rebuilt by a Construction Rover.
  - **Watchtowers:** Must be actively garrisoned by infantry to claim and receive cover + LOS boost; vacating flips them to neutral.
- **AI & Locals (Insurrectionists):**
  - **Locals** can lightly occupy POIs as insurrectionists at match start.
  - **AI** armies should opportunistically contest/man POIs when tactically useful, at lower priority than Major Settlements.

---

## 3. Helldivers 2–Style Top-Layer Minimap & Strategic Map Symbology

- **Layer Order:** Settlement and POI icons render on the **top layer** (above terrain, territory halos, and unit dots/blips) so units never obscure map landmarks.
- **Visibility:** POIs are **visible from match start** (neutral grey/off-white when unclaimed, faction color when manned, dim grey when rubble).
- **Distinct Classification Badges** (dark `#0d100a` backing badge + crisp symbol):
  - **HQ:** Chamfered dark badge + 5-point command star.
  - **Fortress:** Dark shield badge + crenellated bastion silhouette.
  - **Town / City:** Dark badge + multi-building skyline (taller spire for Cities).
  - **Airbase:** Dark badge + swept-wing aircraft silhouette over runway bar.
  - **Port:** High-contrast anchor medallion offset at top-right of the host settlement.
  - **Ring Farm (POI):** Compact diamond badge + circular ring/crop emblem.
  - **Watchtower (POI — Unity):** Compact diamond badge + tower/optics silhouette.

---

## 4. Click-to-Inspect UI Card Schema

- Clicking a Tactical POI opens its **Tactical POI** card in the **panel to the right of the Command panel** (`#cardGrid` in web, corresponding right-hand inspector in Unity HUD):
  1. **Header:** POI Name (`Colony Ring Farm`, `Small Ring Farm`, `Watchtower`, etc.) + `Tactical POI · <STATUS>` (`NEUTRAL`, `MANNED · <FACTION>`, `INSURRECTIONISTS`, `RUBBLE`).
  2. **Lore:** 1–2 sentence frontier description explaining what the structure is.
  3. **Provides / Effects:** Concrete bonuses (e.g., `+$X/s & +Y MP/min while manned`, `N fortified fighting decks`, `LOS boost`, cover tier).
  4. **Live Status:** Manned decks/slots (`m/n`), hub/structure HP, or Construction Rover rebuild instructions if in ruins.
  5. **Control Rule:** One-line reminder that vacating reverts control to neutral and POIs do not count toward victory.

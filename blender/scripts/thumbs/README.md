# Unit pictures rendered in Blender (game v25.76 "Portraits", Andrew, 2026-11-24)

The game's on-the-fly unit pictures came out empty for the skinned marines and the baked vehicles, so these units now use
pictures rendered in Blender (Cycles) from the same game models: Rifle Squad, Machine Gun Team, Rocket Team, Sniper Team,
Colour Party, Boarding Marines, the carrier's Boarding Marine / Breacher / Deck Rifleman, the light, medium and heavy tanks
and the AA Emplacement (tier I).

- `bthumb.py` (bpy 5.x, headless): reads `tex/marine/skint.js` + `tex/veh/vtex.js` and their texture maps from a copy of the
  game's files, builds each unit (squads: two or three of their men, placed relative to the camera), renders the game's
  thumbnail view (front right, from above) twice: the picture with the army-colour parts in a neutral grey, and a mask
  (R = army colour, G = the Colour Party's flag). Also writes `flagb.json` (where the flag's corners fall on the picture).
  `SITE=<game files> OUT=out python3 bthumb.py` (ONLY=rifle,mg to do some). About 2.5 min for all on 2 CPU cores.
- `preview.py`: tints the renders like the game does and makes a contact sheet.
- `thumb_patch.py`: the change to the page (BTHUMB list, loadBThumbs: tint to your army's colour, lay your army's flag on
  the Colour Party's cloth, redraw the cards; the old renderer skips these units).
- Game files: `tex/thumbs/<type>.webp` (320x240) + `tex/thumbs/<type>_m.png`, about 220 KB for all 13.

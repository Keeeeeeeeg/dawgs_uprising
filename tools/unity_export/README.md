# unity_export: web maps -> Unity

Exports a map from the web game (web/live) into the files the Unity port's builders read
(`unity-slice/MapData/<id>/`, not committed: re-export any time), then **Dawgs > Build Skirmish Maps** in Unity turns
them into `Assets/Dawgs/Scenes/Maps/<id>.unity`.

Needs Node 18+, Python 3 with numpy and Pillow, and `git lfs pull` done (the game's data and textures).

```
cd tools/unity_export
npm install && npx playwright install chromium
# 1. run the game headless on the map with every slot filled, dump the battlefield
node export.js isthmus 7 out/isthmus                       # map id, AI armies (max players - 1), output dir
node probe_farm.js isthmus 7 out/isthmus/farms.json        # ring farms: breaches, gate road, hub, pad, decks (27.28)
node probe_build.js isthmus 7 out/isthmus/build.json       # base building: rules, pads, inner slots, starting buildings, fort mask (27.29)
# 2. match the Devtest slice's material ids and prototype keys, slim the textures, write game_data.json
python3 postprocess.py out/isthmus final/isthmus ../../web/live ../../unity-slice/Assets/Dawgs/Data/game_data.json <orig>
#    <orig>: a folder with the slice's materials.json, textures.json, Baked/*.png and props.tsv (see postprocess.py)
# 3. ground and grass masks (the slice's own scripts)
mkdir -p root/Assets/Dawgs && ln -s $PWD/final/isthmus root/Assets/Dawgs/Data
DAWGS_ROOT=$PWD/root python3 ../../unity-slice/DawgsRig/du_ground.py
DAWGS_ROOT=$PWD/root python3 ../../unity-slice/DawgsRig/du_grass_mask.py
# 4. gzip world.bytes, instances.json and the .raw files, copy the folder to unity-slice/MapData/isthmus
```

Maps: twinvalleys (2 players), fourcrowns (4), hexfall (6), isthmus "Great Clench" (8).
The page needs two test hooks the published game doesn't have; serve.js patches them in as it serves the files.

Since 27.28 the export leaves a port's moving parts out of the baked world (the sea-gate doors, the Shipyard's slip boat and
its welding glow): the Unity game builds those itself (DawgsPortVis), and each zone carries its Shipyard (`dock`), sea gate
(`sea`, with its water-grid cells and cove), the doors' placement (`gateVis`) and the slip boat (`slip`). postprocess.py adds
the Shipyard's Boarding Marines (`bmar`) to the rules and lets the Landing Craft be built there.

To check a map against the web game, `node render_view.js <map> <AI armies> <x> <z> <distance> <pitch> <out.png>` screenshots
the web build at one camera spot (software rendering, so give it a few minutes). Base types: `factions.json` holds the
web's ZTYPES label, income and manpower for each type (hq, fortress, town, port, airbase, farm); postprocess.py writes them
into game_data.json, so update it when the web changes them.

Base building (27.29): `probe_build.js` writes `build.json` (the BALANCE facility tables, each base's pads, inner slots,
hangar spot and starting buildings, and a one-bit-per-cell mask of where a fortification may stand, from the web's own
canPlace); postprocess.py merges it into game_data.json as `build`. The bases' buildings are left out of the baked world
(inpage.js hides them, except a Port's Shipyard): Unity draws them itself from `Assets/Dawgs/Resources/DawgsFacKit.json`,
which `node record_facs.js facs.json` bakes from the web renderer (every building at every level, vertex-coloured, in
Unity's axes; then slimmed into DawgsFacKit.json). Re-run it when the web game's building models change.

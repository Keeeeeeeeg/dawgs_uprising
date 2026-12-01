# unity_export/units: the web game's unit models -> Unity

Every unit model the web game draws, with its textures, and every situation a marine is animated in, taken from the
running game itself (headless Chrome, as for the maps), then built into prefabs by **Dawgs > Import Web Units**.

```
cd tools/unity_export            # npm install etc. as in ../README.md
node units/export_units.js       # out_units/raw: makeUnitMesh / mkSkin / vkMesh scene graphs, 3 armies each (~30 min)
node units/record_kits.js        # out_units/anim: each marine kit posed by skinTick: idle, aim, walk/run/sprint, kneel, prone, reload, idle moves, hits
node units/record_deaths.js      # out_units/deaths: the captured death falls (re-run until it reports all kits: Chrome runs out of memory part way)
node units/export_meta.js        # out_units/meta.json: vehicle rigs, tread strips, the armies' flags
python3 units/convert.py         # out_units/conv/*.dwu: Unity axes, army-colour response per vertex, textures used
python3 units/convert_anim.py    # out_units/conv/anim/*.dwa
python3 units/unitdata.py "<unity project>/UnitData"
```
Then in Unity: **Dawgs > Import Web Units** (Assets/Dawgs/Editor/DawgsUnitImporter.cs) writes Assets/Dawgs/Units and
Assets/Dawgs/Resources/DawgsUnits.asset, which the game uses for every unit it spawns. UnitData/ is ~115 MB and only
needed to re-import: keep it out of git (like MapData/).

How it works
- Models are captured as built, not re-modelled: nodes keep the role names the game gives them (tur, muz[0],
  wheels[3].sp, trk[0].o, elevE, gunGroup, spades, sk.by.chest ...) and DawgsUnitModel drives them the way vkFrame does.
- Army colours: textured models carry the game's team masks (R = army colour, G = glow); vertex-coloured models are
  exported for two armies and each vertex stores how its colour follows the army colour (UV2), so one mesh serves all.
- Marines: the game poses its skinned marines procedurally every frame (mocap bank + hand-keyed layers + arm and leg IK).
  record_kits.js runs that code under controlled situations (flat ground, a fixed clock, seeded randomness) and samples
  every bone, so the Unity clips are exactly what the browser shows. Walk / run / sprint are cut on exact gait cycles.

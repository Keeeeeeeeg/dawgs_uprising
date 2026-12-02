# Texture overrides

`postprocess.py` swaps a few of the web game's textures for better ones as it writes a map's `Baked/` folder.
Each override replaces one exact web texture, matched by the MD5 of the exported file (the `OVERRIDES` table at the
top of `postprocess.py`), and keeps its file name, so materials and texture slots are unchanged.

| File | Replaces | Made from |
|---|---|---|
| `rail_ballast.png` | the temperate `gravelTex` canvas (railway ballast and embankments, tiled every 3 m) | Poly Haven [Gravel Stones](https://polyhaven.com/a/gravel_stones), 1k diffuse, lifted to a weathered grey with more contrast |
| `road_shoulder.png` | `tex/road_shld_c.png` (the road's gravel verge, repeating every 3.4 m) | Poly Haven [Gravel Floor](https://polyhaven.com/a/gravel_floor), 1k diffuse, a 3x close-up made seamless along the road, greyed to the old verge colour, with the old texture's alpha fade |

Both sources are CC0 (public domain) from Poly Haven, credited here as a courtesy.

The stones are deliberately larger than life: at real scale they shrink to about a pixel from the RTS camera and
the gravel reads as flat grey.

To add one: put the PNG here, then add the MD5 of the web texture's exported file and the PNG's name to `OVERRIDES`.
A desert or arctic map draws `gravelTex` in other colours, so it has a different MD5 and keeps the web texture.

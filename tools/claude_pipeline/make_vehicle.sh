#!/bin/sh
# One Blender-modelled vehicle, end to end (run tools/claude_pipeline/setup.sh first):
#   sh tools/claude_pipeline/make_vehicle.sh <flak|qaa|rover|sam> [site] [--from holes|bake|weather|pack]
#     1. holes   build the game model and render the hole check (blender/veh2/holes/<key>/: look at every picture)
#     2. bake    colour, mask, normal from the high model; AO and the weathering ingredients (12-20 min, Cycles CPU)
#     3. weather rust, chips, grime into the colour map (blender/veh2/out/<key>_c.png)
#     4. pack    only with [site]: tex/veh/<key>_v_*, tex/veh/vtex2.js and the unit picture tex/thumbs/<key>.webp written into
#                that site (a scratch copy of the whole game, e.g. of web/live: its tex/veh and tex/thumbs files are overwritten)
# Then publish through the vehicle's patch script (patches/aa2_patch.py, rov_patch.py, sam_patch.py: cache versions + changelog).
# Env: RES (atlas, 2048), AOS (AO samples, 32), SKIP_HOLES=1.
set -e
KEY=$1; SITE=; FROM=holes
shift || true
while [ $# -gt 0 ]; do case $1 in --from) FROM=$2; shift 2;; *) SITE=$1; shift;; esac; done
HERE=$(cd "$(dirname "$0")" && pwd); REPO=$(cd "$HERE/../.." && pwd); V2=$REPO/blender/veh2
case $KEY in
  flak)  MOD=flak2;  BAKE=veh_bake.py; WEATHER="pack/veh_weather.py out flak";;
  qaa)   MOD=qaa2;   BAKE=veh_bake.py; WEATHER="pack/veh_weather.py out qaa";;
  rover) MOD=rover2; BAKE=rov_bake.py; WEATHER="pack/rov_weather.py out";;
  sam)   MOD=sam2;   BAKE=sam_bake.py; WEATHER="pack/sam_weather.py out";;
  *) echo "usage: make_vehicle.sh <flak|qaa|rover|sam> [site] [--from holes|bake|weather|pack]"; exit 2;;
esac
step() { case "$FROM" in
  holes) return 0;; bake) [ "$1" != holes ];; weather) [ "$1" = weather ] || [ "$1" = pack ];; pack) [ "$1" = pack ];; esac; }
T0=$(date +%s); say() { echo "[$KEY $(( $(date +%s) - T0 ))s] $*"; }
cd "$V2"; mkdir -p out holes
if step holes && [ -z "$SKIP_HOLES" ]; then
  say "hole check"; python3 "$HERE/blender/holes.py" "$KEY" "holes/$KEY" | tail -1
fi
if step bake; then
  say "bake (RES=${RES:-2048} AOS=${AOS:-32}); this takes a while"
  MOD=$MOD AOS=${AOS:-32} python3 "$BAKE" "${RES:-2048}" > "out/${KEY}_bake.log" 2>&1 || { tail -20 "out/${KEY}_bake.log"; exit 1; }
  tail -2 "out/${KEY}_bake.log"
fi
if step weather; then
  say "weather"; python3 $WEATHER | tail -2   # (it weathers the clean bake, kept as out/<key>_c_clean.png, so it can rerun)
fi
if step pack && [ -n "$SITE" ]; then
  say "pack into $SITE"; mkdir -p "$SITE/tex/veh" "$SITE/tex/thumbs"
  python3 "$HERE/blender/pack.py" "$V2/out" "$SITE" "$KEY" | tail -1
  if [ -f "$SITE/tex/marine/skint.js" ] && [ -f "$SITE/tex/veh/vtex.js" ]; then
    say "unit picture"; sh "$HERE/blender/thumb.sh" "$(cd "$SITE" && pwd)" "$KEY"
  else say "no unit picture: the site needs tex/marine/skint.js and tex/veh/vtex.js (a full copy of the game, e.g. web/live)"; fi
fi
say "done. Outputs: blender/veh2/out/$KEY.json + ${KEY}_c/_n/_m/_ao.png$( [ -z "$SKIP_HOLES" ] && echo ", hole check in blender/veh2/holes/$KEY/")"

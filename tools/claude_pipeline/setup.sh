#!/bin/sh
# Prepares a fresh Claude cloud chat for the web-game and Blender pipeline. Run once per chat, from the repo clone:
#   sh tools/claude_pipeline/setup.sh
# Installs: numpy, scipy, Pillow, bpy (Blender as a Python module, Cycles CPU), Playwright + Chromium (for the game's tests).
# Then makes the paths the older pipeline scripts were written with (/home/claude/aa2, sam2, v2619, veh2, rov2, thumbs) point
# into this clone, so they run unchanged. Existing paths are left alone.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); REPO=$(cd "$HERE/../.." && pwd); V2=$REPO/blender/veh2; B=$HERE/blender
echo "repo: $REPO"

PIP="python3 -m pip install -q --break-system-packages"
python3 -c "import numpy, scipy, PIL" 2>/dev/null || $PIP numpy scipy pillow
python3 -c "import bpy" 2>/dev/null || { echo "installing bpy (a few hundred MB)..."; $PIP bpy; }
python3 -c "import bpy; print('bpy', bpy.app.version_string)"

if node -e "require('playwright')" 2>/dev/null; then echo "playwright: found"
else npm install --prefix /home/claude --no-save --no-package-lock playwright@1 >/dev/null; fi
npx playwright install chromium >/dev/null 2>&1 || echo "note: 'npx playwright install chromium' failed; the tests need it"

# the older scripts' paths -> this clone
mkshim() {   # mkshim <path> <target>: a symlink, unless something is there already
  if [ -e "$1" ] || [ -L "$1" ]; then echo "kept    $1"; else mkdir -p "$(dirname "$1")"; ln -s "$2" "$1"; echo "linked  $1 -> $2"; fi; }
mkshim /home/claude/aa2 "$V2"                                  # build.py / look.py: the vehicle modules, out/, look/
mkshim /home/claude/v2619 "$HERE/patches"                      # patch scripts: dsite.py, common.py
mkshim /home/claude/veh2/pack/pack.py "$B/pack.py"             # vehicle patches: pack the bakes into a site
mkshim /home/claude/rov2/thumb.sh "$B/thumb.sh"                # vehicle patches: unit pictures
mkshim /home/claude/thumbs/bthumb.py "$B/bthumb.py"            # thumb.sh runs bthumb.py from /home/claude/thumbs
mkshim /home/claude/sam2/out "$V2/out"                         # holes_render.py (the Heavy AA's own hole check)
mkdir -p /home/claude/sam2/holes "$V2/out"
if [ ! -e /home/claude/sam2/thumb.sh ]; then                   # sam_patch.py calls it with the site only
  printf '#!/bin/sh\nexec sh "%s" "$1" "${2:-sam}"\n' "$B/thumb.sh" > /home/claude/sam2/thumb.sh; echo "made    /home/claude/sam2/thumb.sh"; fi
echo "setup done"

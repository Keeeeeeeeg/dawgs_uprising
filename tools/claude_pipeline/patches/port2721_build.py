# 27.21 (Andrew, 2026-11-30): Antigravity's walled-port work from Andrew's clone (it stopped at its rate limit), finished:
# js/sim.js + js/battle.js = the clone's web/live copies (battle.js with its last edits restored, see HANDOFF) + portshore_patch.py
# (sea wall at the shoreline, wider halfR side, tree/ground-cover exclusion, piers, extra yard buildings, the kit wall continued);
# data/port-data.js = the clone's copy (Antigravity's port kit: port_seawall, port_cmd/ops/garage, port_quay_pier, port_crane, shipyard_hull).
#   python3 port2721_build.py <27.20 site> <dir with sim.js battle.js port-data.js> <new site>
import os, sys, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump
src, wd, dst = sys.argv[1:4]
copy_site(src, dst)
shutil.copy(os.path.join(wd, 'sim.js'), os.path.join(dst, 'js/sim.js')); shutil.copy(os.path.join(wd, 'battle.js'), os.path.join(dst, 'js/battle.js'))
shutil.copy(os.path.join(wd, 'port-data.js'), os.path.join(dst, 'data/port-data.js'))
S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Harbour Walls', by='Andrew', date='2026-11-30', changes=[
    'Walled Ports: a Port is now a walled harbour compound. Its basin, quays, Shipyard and buildings sit inside the walls, and the front gate opens onto the road.',
    'The walls run down to the shoreline, and the sea-gate stands at the end of the quays, where the basin meets the sea. Hold the Port and its sea-gate keeps enemy boats out; knock the gate down to sail in.',
    'The Shipyard is built over the water at the head of the basin, with piers, cranes and a command post, ops buildings and garages along the quays.',
])
S.changed.add('js/menus.js'); S.save(); S.stamp(); S.save()
print('ok', nv)

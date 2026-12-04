# 27.32 (Andrew, 2026-12-03): GitHub main (6eb71f3) web/live imported into the artifact. Since the published 27.28 (= commit cb8216d
# "pube"), web/live changed in: index.html, js/battle.js, js/sim.js, js/menus.js, js/editor.js, and new data/shipyard-data.js +
# tex/bld/shipyard_c.jpg/_m.png/_n.jpg (Keegan's 27.29-27.31 and Andrew's commits more/updates/more/update/more5/moo/gravity).
# The unversioned commits get one changelog entry here (27.32).   python3 build2732.py <web/live> <new site>
import os, sys, re, shutil
src, dst = sys.argv[1:3]
if os.path.exists(dst): shutil.rmtree(dst)
FILES = ['index.html'] + ['js/' + f for f in os.listdir(os.path.join(src, 'js'))] + ['data/' + f for f in os.listdir(os.path.join(src, 'data'))] + \
        ['anim/bank.js', 'env/wild/wild.js', 'env/rocks/rocks.js', 'tex/fort/ftex.js', 'tex/veh/vtex.js', 'tex/veh/vtex2.js', 'tex/marine/skint.js',
         'tex/locals/locals.js', 'tex/bld/shipyard_c.jpg', 'tex/bld/shipyard_m.png', 'tex/bld/shipyard_n.jpg']
for f in FILES:
    b = open(os.path.join(src, f), 'rb').read(); assert not b.startswith(b'version https://git-lfs'), ('LFS pointer, not content', f)
    os.makedirs(os.path.dirname(os.path.join(dst, f)) or dst, exist_ok=True); open(os.path.join(dst, f), 'wb').write(b)
p = os.path.join(dst, 'js/menus.js'); s = open(p, encoding='utf-8').read()
m = re.search(r"GAME_VERSION=\{number:'(\d+)\.(\d+)',name:'[^']*',date:'[^']*'\}", s); assert m and m.group(0).startswith("GAME_VERSION={number:'27.31'")
nv = '27.32'; name = 'Bases and Bridges'; date = '2026-12-03'
s = s.replace(m.group(0), "GAME_VERSION={number:'%s',name:'%s',date:'%s'}" % (nv, name, date))
changes = [
    "Brought in the team's latest work from GitHub (everything since 27.31):",
    "Shipyards: a new baked, textured Shipyard with robotic welding arms that slide along rails beside the slip, welding arcs and spark showers while it builds, and smoking rooftop stacks. The Port yard is laid out anew: a shorter slip, the Shipyard and its water further along the quay, and the command post, ops building, garage and crane in new places.",
    "Ports: coastal Fortresses and Towns are now Ports, each with a walled harbour, a sea gate and a Shipyard. Only Ports build boats, and a Port Town builds only a Barracks and a Shipyard. Base incomes: HQ 18, Fortress 6, Town 15, Port 12, Airbase 10.",
    "Base building: buy Military buildings (one of each) and Economy buildings (two of each) straight from a base's Build tab, and train units in its Train tab. Every base keeps one Construction Rover for the fortifications outside it (Pillboxes, Watchtowers, Radar Stations, Flamethrower and AA Emplacements): rovers are no longer recruited, and a lost one is replaced after 60 s. Right-click a rover onto an unfinished site to help build it.",
    "Armoured health bars: a chamfered bezel with the army's crest, a damage trail, a pulse when critical, squad notches and HP ticks, rank pips, a healing cross, and markers for rovers and garrisons.",
    "Base Intel: click an enemy or Locals base to see its gate, sea gate and defence health, wall posts, sea guns and defenders (from your last look at it under the fog of war). Clicking a base's name plate picks that base.",
    "Bigger HQs and Fortresses, smaller Airbases. Airbases build Barracks, Helipads and Hangars.",
    "Roads and bridges: smooth grades with gravel embankments and white edge lines, cleaner junctions, roads lined up with the bridges; new bridges with asphalt decks, parapets, box girders and stay cables; reworked railway ballast and embankments.",
    "Twin Valleys has a new layout: 13 bases, among them Midvale Keep, Saltbay, Frostridge and the Ports of Aldwick and Brennock, with a reshaped coast and new bridges.",
]
esc = lambda t: t.replace('\\', '\\\\').replace("'", "\\'")
entry = "  {v:'%s',by:'Andrew',name:'%s',date:'%s',changes:[\n%s  ]},\n" % (nv, esc(name), date, ''.join("    '%s',\n" % esc(c) for c in changes))
assert s.count("CHANGELOG=[\n") == 1; s = s.replace("CHANGELOG=[\n", "CHANGELOG=[\n" + entry)
open(p, 'w', encoding='utf-8').write(s)
print('ok', nv, len(FILES), 'files')

# Turns a raw map export (export.js) into the files the Unity builders read, matched to the Devtest slice's
# conventions so every hard-coded id in the builders and Blender scripts keeps meaning the same thing:
#   - materials that match one of the slice's 99 (same kind, colours, flags and texture pixels) take its id;
#     the rest get ids from 200 up
#   - the tree and old-track prototypes are renamed to the slice's keys (DawgsEnvBuilder swaps them for Blender models)
#   - textures: the game's own image files are copied as they are, canvas textures stay PNG (big opaque ones -> JPG)
#   - game_data.json: the slice's rules (synced to the web build) with this map's walk grids, zones, factions, zone types
# usage: python3 postprocess.py <raw dir> <out dir> <web root> <base game_data.json> <orig dir>
import hashlib, io, json, os, shutil, struct, sys
import numpy as np
from PIL import Image

raw, out, web, base_gd, orig = sys.argv[1:6]
HERE = os.path.dirname(os.path.abspath(__file__))
# web texture (md5 of the exported file) -> its replacement in overrides/ (CC0, see overrides/README.md)
OVERRIDES = {
    '6e734436028e3041d87bdb4b7510fd52': 'rail_ballast.png',    # the temperate gravelTex (railway ballast and embankments)
    '3b15e4760b48631d7f91574c119cd20f': 'road_shoulder.png',   # tex/road_shld_c.png (the road's gravel verge)
}
os.makedirs(os.path.join(out, 'Baked'), exist_ok=True)
J = lambda p: json.load(open(p))

def px_hash(img):
    im = img.convert('RGBA')
    return hashlib.sha1(np.asarray(im).tobytes()).hexdigest()[:16] + f'_{im.size[0]}x{im.size[1]}'

# ---------------- the slice's materials, keyed by signature ----------------
om = J(os.path.join(orig, 'materials.json'))['mats']
ot = {t['i']: t for t in J(os.path.join(orig, 'textures.json'))['texs']}
otex_hash = {}
for i, t in ot.items():
    p = os.path.join(orig, 'Baked', t['file']) if t.get('file') else None
    otex_hash[i] = px_hash(Image.open(p)) if p and os.path.exists(p) else None

def sig(m, th):
    return (m['type'], m['color'], bool(m['vc']), bool(m['transparent']), round(m['opacity'], 2), bool(m['doubleSided']),
            round(m['alphaTest'], 3), round(m['shininess'], 1), bool(m['additive']), m['emissive'], th(m['tex']), th(m['emap']))
def sig_loose(m):   # without textures, for canvases that are redrawn with fresh random detail every battle
    return (m['type'], m['color'], bool(m['vc']), bool(m['transparent']), round(m['opacity'], 2), bool(m['doubleSided']),
            round(m['alphaTest'], 3), round(m['shininess'], 1), bool(m['additive']), m['emissive'], m['tex'] >= 0, m['emap'] >= 0)
orig_by_sig, orig_by_loose = {}, {}
for m in om:
    orig_by_sig.setdefault(sig(m, lambda i: otex_hash.get(i) if i >= 0 else None), []).append(m['id'])
    orig_by_loose.setdefault(sig_loose(m), []).append(m['id'])

# ---------------- textures of this map ----------------
nt = J(os.path.join(raw, 'textures.json'))['texs']
ntex_hash, tex_out = {}, []
for t in nt:
    f = os.path.join(raw, 'Baked', t['file']) if t['file'] else None
    if not f or not os.path.exists(f): ntex_hash[t['i']] = None; tex_out.append({'i': t['i'], 'name': t['name'], 'wrap': t['wrap'], 'file': ''}); continue
    im = Image.open(f); ntex_hash[t['i']] = px_hash(im)
    name = f"t{t['i']}"
    src = t.get('src'); srcp = os.path.join(web, src.lstrip('/')) if src else None
    if srcp and os.path.exists(srcp):   # the game's own file: JPG and PNG as they are, anything else (WebP) to PNG
        b = open(srcp, 'rb').read(8)
        if b[:2] == b'\xff\xd8': fn = name + '.jpg'; shutil.copy(srcp, os.path.join(out, 'Baked', fn))
        elif b[:4] == b'\x89PNG': fn = name + '.png'; shutil.copy(srcp, os.path.join(out, 'Baked', fn))
        else: fn = name + '.png'; Image.open(srcp).save(os.path.join(out, 'Baked', fn), optimize=True)
    else:
        rgba = im.convert('RGBA'); a = np.asarray(rgba)[:, :, 3]
        if im.size[0] * im.size[1] >= 1024 * 1024 and a.min() == 255:
            fn = name + '.jpg'; rgba.convert('RGB').save(os.path.join(out, 'Baked', fn), quality=90)
        else:
            fn = name + '.png'; shutil.copy(f, os.path.join(out, 'Baked', fn))
    op = os.path.join(out, 'Baked', fn)   # (more5) a few web textures are swapped for better ones (overrides/README.md)
    ov = OVERRIDES.get(hashlib.md5(open(op, 'rb').read()).hexdigest())
    if ov and fn.endswith('.png'): shutil.copy(os.path.join(HERE, 'overrides', ov), op); print('override', fn, '->', ov)
    tex_out.append({'i': t['i'], 'name': t['name'], 'wrap': t['wrap'], 'file': fn})

# ---------------- material ids ----------------
nm = J(os.path.join(raw, 'materials.json'))['mats']
remap, used, nxt, exact, loose = {}, set(), 200, 0, 0
for m in nm:
    cand = [c for c in orig_by_sig.get(sig(m, lambda i: ntex_hash.get(i) if i >= 0 else None), []) if c not in used]
    if cand: exact += 1
    else:
        cand = [c for c in orig_by_loose.get(sig_loose(m), []) if c not in used]
        if len(cand) == 1: loose += 1
        else: cand = []
    if cand: remap[m['id']] = cand[0]; used.add(cand[0])
    else: remap[m['id']] = nxt; nxt += 1
mats_out = []
for m in nm:
    c = dict(m); c['id'] = remap[m['id']]; mats_out.append(c)
json.dump({'mats': sorted(mats_out, key=lambda m: m['id'])}, open(os.path.join(out, 'materials.json'), 'w'))
json.dump({'texs': tex_out}, open(os.path.join(out, 'textures.json'), 'w'))

# ---------------- the mesh bank: new material ids, prototype keys ----------------
props = {}
for line in open(os.path.join(orig, 'props.tsv')):
    k, _, nv, nt_, c, s = line.rstrip('\n').split('\t'); props.setdefault(k, (int(nt_), tuple(float(v) for v in s.split(','))))
SWAP = ["pE2E60375_9", "p9F903079_9", "pCE1377AE_9", "p8A82B179_9", "p28E78046_9", "p45D5166C_9", "p56080E87_90", "p68DA552E_91"]
f = open(os.path.join(raw, 'world.bytes'), 'rb').read()
n = struct.unpack_from('<i', f, 4)[0]; o = 8; ents = []
for _ in range(n):
    hl = struct.unpack_from('<i', f, o)[0]; o += 4; h = json.loads(f[o:o + hl]); o += hl
    bl = struct.unpack_from('<i', f, o)[0]; o += 4; body = f[o:o + bl]; o += bl
    ents.append([h, body])
keymap = {}
for h, body in ents:
    old = h['mat']; h['mat'] = remap[old]
    if h['proto']:
        nk = h['proto'].rsplit('_', 1)[0] + '_' + str(h['mat'])
        pos = np.frombuffer(body, np.float32, h['nv'] * 3).reshape(-1, 3)
        size = tuple(pos.max(0) - pos.min(0))
        for k in SWAP:
            if k in props and k not in keymap.values():
                tn, s = props[k]
                if tn == h['ni'] // 3 and all(abs(a - b) <= 0.02 * max(1.0, b) for a, b in zip(size, s)) and k.endswith('_' + str(h['mat'])):
                    nk = k; break
        keymap[h['proto']] = nk; h['proto'] = nk; h['key'] = nk
    else:
        h['key'] = f"W_{h['tx']}_{h['tz']}_m{h['mat']}"
with open(os.path.join(out, 'world.bytes'), 'wb') as w:
    w.write(b'DWG1'); w.write(struct.pack('<i', len(ents)))
    for h, body in ents:
        hj = json.dumps(h, separators=(',', ':')).encode(); w.write(struct.pack('<i', len(hj))); w.write(hj); w.write(struct.pack('<i', len(body))); w.write(body)

inst = J(os.path.join(raw, 'instances.json'))['protos']
merged = {}
for p in inst:
    k = keymap.get(p['key'], p['key'])
    q = merged.setdefault(k, {'key': k, 'n': 0, 'data': []}); q['n'] += p['n']; q['data'] += [round(v, 4) for v in p['data']]
json.dump({'protos': list(merged.values())}, open(os.path.join(out, 'instances.json'), 'w'), separators=(',', ':'))
for fn in ('terrain.json', 'height1025.raw', 'splat1024.raw'): shutil.copy(os.path.join(raw, fn), os.path.join(out, fn))

# ---------------- game data: the rules plus this map ----------------
gd = J(base_gd); mp = J(os.path.join(raw, 'map.json')); extra = J(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'factions.json'))
gd['grid'] = mp['grid']; gd['pass'] = mp['pass']; gd['wpass'] = mp['wpass']
# (27.28) the Shipyard's own units: Boarding Marines (sim.js UNITS.bmar) and the Landing Craft, both built to order there
U = {u['key']: u for u in gd['units']}
if 'bmar' not in U and 'rifle' in U:
    b = dict(U['rifle']); b.update({'key': 'bmar', 'name': 'Boarding Marine', 'hot': '', 'cost': 40, 'mp': 1, 'hp': 85, 'speed': 5.2, 'range': 12, 'dmg': 21,
        'rof': 1.2, 'acc': 0.82, 'splash': 0, 'weapon': 'bullet', 'armor': 'inf', 'build': 14, 'mag': 12, 'reload': 3.4, 'semi': True, 'burst': [], 'hardK': 0.85,
        'noRecruit': False, 'vision': 26, 'sight': 22})
    b['name'] = 'Boarding Marines'; b['cost'] = 144; b['mp'] = 2; b['build'] = 22   # (27.28) a squad of four (sim.js SQUADS.bmar: x3.6 cost, x1.6 build)
    gd['units'].append(b)
if 'lcvp' in U: U['lcvp']['noRecruit'] = False
# (27.29) the Fortress Artillery Battery's gun (sim.js UNITS.fbat), bought one gun pit at a time from the base's Base tab
if 'fbat' not in U and 'how' in U:
    f = dict(U['how']); f.update({'key': 'fbat', 'name': 'Battery Gun', 'hot': '', 'cost': 0, 'mp': 0, 'hp': 1100, 'speed': 0, 'range': 74, 'minR': 16, 'dmg': 110,
        'rof': 6.0, 'acc': 0.68, 'splash': 7, 'weapon': 'artillery', 'armor': 'veh', 'build': 0, 'noRecruit': True, 'isStatic': True, 'arm': 6, 'turret': 1.2,
        'deploy': 0, 'mag': 0, 'reload': 0, 'burst': []})
    gd['units'].append(f)
for k in ('intc', 'cas', 'bomb'):   # built at an Airbase's Hangar
    if k in U: U[k]['noRecruit'] = False
gd['zones'] = mp['zones']
gd['transit'] = mp.get('transit') or {'quays': [], 'lanes': []}   # (27.28) quay cranes and freighter lanes (DawgsCranes)
# (27.28) ring farms: what probe_farm.js found (the walls that open when one falls, its gate road, hub, pad and decks)
fp = os.path.join(raw, 'farms.json')
if os.path.exists(fp):
    F = {f['name']: f for f in J(fp)}
    for z in gd['zones']:
        f = F.get(z['name'])
        if not f or not z.get('farmSize'): continue
        z['farm2'] = {'open': f['open'], 'openV': f['openV'], 'close': f['close'], 'gate': f['gate'], 'hub': f['hub'], 'pad': f['pad'], 'gd': f['gd'],
                      'decks': [{'x': d[0], 'z': d[1], 'h': d[2], 'lv': d[3]} for d in f['decks']],
                      'hp': f['M']['hp'], 'cost': f['M']['rebuildCost'], 'time': f['M']['rebuildTime'], 'padR': f['M']['padR']}
gd['factions'] = extra['factions']
have = {z['key'] for z in gd['ztypes']}
for k, v in extra['ztypes'].items():
    if k not in have: gd['ztypes'].append({'key': k, 'name': v.get('label', k), 'income': v.get('income', 0), 'mp': v.get('mp', 0)})
    else:   # (moo) keep the base types' income and manpower in step with the web's ZTYPES
        for z in gd['ztypes']:
            if z['key'] == k: z.update({'name': v.get('label', z.get('name', k)), 'income': v.get('income', z.get('income', 0)), 'mp': v.get('mp', z.get('mp', 0))})
gd['map'] = {'id': mp['id'], 'name': mp['name'], 'maxPlayers': mp['maxPlayers']}
# (27.29) base building: pads, starting buildings, the fortification mask and the BALANCE tables (probe_build.js -> build.json)
bp = os.path.join(raw, 'build.json')
if os.path.exists(bp):
    gd['build'] = json.load(open(bp))
    # (27.29) squads (sim.js BALANCE.squads; Boarding Marines are modelled by Unity on their own) and fog of war (a setup option, off by default)
    sqp = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'squads.json')
    if os.path.exists(sqp): gd['build']['rules']['squads'] = json.load(open(sqp))
    gd['build']['rules']['fogDefault'] = False
    print('build', len(gd['build']['zones']), 'zones,', sum(len(z['plots']) for z in gd['build']['zones']), 'starting buildings')
json.dump(gd, open(os.path.join(out, 'game_data.json'), 'w'), separators=(',', ':'))
missing = [z['type'] for z in mp['zones'] if z['type'] not in {t['key'] for t in gd['ztypes']}]
print(json.dumps({'materials': len(nm), 'matched_exact': exact, 'matched_loose': loose, 'new': nxt - 200, 'protos_renamed': sorted(set(keymap.values()) & set(SWAP)),
                  'textures': len(tex_out), 'zones': len(mp['zones']), 'unknown_zone_types': missing}))

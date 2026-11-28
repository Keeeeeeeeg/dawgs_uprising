# Split the single-file game page into the page + js/*.js (the code, one file per former <script> block) + data/*.js (the big
# packed model/texture/music data). Load order is unchanged: every block is replaced by a <script src> at the same place, and each
# data file is loaded just before the code that uses it. Every src carries ?v=<version> so browsers never mix old and new files.
#   python3 split.py page.html outdir
import re, sys, os, json
src, out = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
ver = re.search(r"GAME_VERSION=\{number:'([\d.]+)'", s).group(1)
os.makedirs(os.path.join(out, 'js'), exist_ok=True); os.makedirs(os.path.join(out, 'data'), exist_ok=True)

# which block goes where (matched on the block's opening comment, so a block that moves or grows still lands in the right file)
NAMES = [('ASSET STORE', 'js/assets.js'), ('music pack', 'data/music.js'), ('SIMULATION CORE', 'js/sim.js'),
         ('faction flags', 'js/models.js'), ('EXPLOSION SHEETS', 'js/fx-sheets.js'), ('BLASTKIT', 'js/blastkit.js'),
         ('MAIN MENU BACKDROP', 'js/menu-backdrop.js'), ('RENDERER + RTS INPUT + HUD', 'js/battle.js'), ('MENUS, SETTINGS, GAME LIFECYCLE', 'js/menus.js')]
DATAFILE = {'js/models.js': 'data/models-data.js', 'js/battle.js': 'data/battle-data.js'}
BIG = 40000   # a line this long is packed data

def scan_string(t, i):   # t[i] is a quote: index just past the closing quote
    q = t[i]; i += 1
    while True:
        c = t[i]
        if c == '\\': i += 2; continue
        if c == q: return i + 1
        i += 1

def scan_object(t, i):   # t[i] == '{': index just past the matching '}'
    d = 0
    while True:
        c = t[i]
        if c in '"\'': i = scan_string(t, i); continue
        if c == '{': d += 1
        elif c == '}':
            d -= 1
            if d == 0: return i + 1
        i += 1

def extract(line, used):
    """the data literal in a long line: JSON.parse('...') or an object literal. Returns (key, literal, new line) or None"""
    m = re.match(r"\s*(?:const|let|var)\s+(\w+)\s*=\s*", line)
    if m: key, at = m.group(1), m.end()
    else:
        m = re.match(r"\s*Object\.assign\((\w+),\s*", line)
        if not m: return None
        at = m.end(); key = None
    if line.startswith("JSON.parse('", at):
        e = scan_string(line, at + len('JSON.parse(')); assert line[e] == ')', line[e:e+10]; e += 1
        lit = line[at:e]; first = re.match(r"JSON\.parse\('\{\"(\w+)\"", lit)
    elif line[at] == '{':
        e = scan_object(line, at); lit = line[at:e]; first = re.match(r'\{"(\w+)"', lit)
    else: return None
    if key is None: key = m.group(1) + '+' + (first.group(1) if first else 'x')
    k, n = key, 2
    while k in used: k = '%s#%d' % (key, n); n += 1
    used.add(k)
    return k, lit, line[:at] + 'DAWGS_DATA[%s]' % json.dumps(k) + line[e:]

blocks = list(re.finditer(r'<script>\n?(.*?)</script>', s, re.S))
pieces, last, used, report = [], 0, set(), []
for m in blocks:
    code = m.group(1)
    if len(code) < 400: continue   # the tiny one-line set-ups stay in the page
    head = code[:300]
    name = next((f for k, f in NAMES if k in head), None)
    assert name, 'unnamed block: ' + head[:80]
    tag = ''
    if name in DATAFILE:   # pull the packed data out of this block
        lines = code.split('\n'); data = ['// Packed model and texture data for %s (split out of the page in v%s): read by that file as DAWGS_DATA[key].' % (name, ver),
                                         'window.DAWGS_DATA=window.DAWGS_DATA||{};']
        for i, l in enumerate(lines):
            if len(l) > BIG:
                r = extract(l, used)
                assert r, 'cannot extract: ' + l[:100]
                k, lit, nl = r; data.append('DAWGS_DATA[%s]=%s;' % (json.dumps(k), lit)); lines[i] = nl; report.append((name, k, len(lit)))
        code = '\n'.join(lines)
        open(os.path.join(out, DATAFILE[name]), 'w', encoding='utf-8').write('\n'.join(data) + '\n')
        tag += '<script src="%s?v=%s"></script>\n' % (DATAFILE[name], ver)
    open(os.path.join(out, name), 'w', encoding='utf-8').write(code if code.endswith('\n') else code + '\n')
    tag += '<script src="%s?v=%s"></script>' % (name, ver)
    pieces.append(s[last:m.start()]); pieces.append(tag); last = m.end()
pieces.append(s[last:])
page = ''.join(pieces)
NOTE = ('<!-- CODE LAYOUT (v%s): the game is this page plus its scripts. js/*.js hold the code (sim.js the simulation, battle.js the '
        'renderer, input and HUD, menus.js the menus and game lifecycle, models.js the unit models and flags, assets.js, fx-sheets.js, blastkit.js, '
        'menu-backdrop.js); data/*.js hold the packed model, texture and music data, read as DAWGS_DATA[key]. They load in the order of the '
        '<script> tags below. Edit the file you need and publish it together with this page, and set every ?v= on these tags to the new '
        'version so browsers fetch the new files instead of an old copy. -->\n') % ver
i = page.index('<script>') if '<script src="js/' not in page[:page.index('<script')+200] else page.index('<script')
first = min(page.index('<script src="js/'), page.index('<script src="https://cdnjs'))
page = page[:first] + NOTE + page[first:]
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(page)
print('version', ver, 'page', len(page), 'bytes')
for f in sorted(os.listdir(os.path.join(out, 'js'))) : print('  js/' + f, os.path.getsize(os.path.join(out, 'js', f)))
for f in sorted(os.listdir(os.path.join(out, 'data'))): print('  data/' + f, os.path.getsize(os.path.join(out, 'data', f)))
print(len(report), 'data entries')

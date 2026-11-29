# 26.95 (Andrew's HUD notes, 2026-11-29):
#  * the quick-action strip under the command card (Tactical nuke ... Idle rovers, All aircraft, Garrison) wraps onto a second row
#    instead of scrolling sideways out of sight, and tightens (smaller padding, no key hints) when the card is narrow
#  * Fortification cards: the AA Emplacement shows the AA turret's picture (aagun), the Pillbox and the Flamethrower Emplacement
#    show their towers (Blender pictures, tex/thumbs/pillbox|flamer.webp: framed on the turret; the Flamethrower side-on with a
#    burst of flame); short card labels (AA Turret, Flamethrower, Radar) and names never split mid-word
#  * ARMIES rows: the faction name clear of its flag; MESSAGES: the history fades to a floor (not out of sight) on a dark pill;
#    toasts on a dark pill with a soft shadow
#  * no trees or ground cover inside the great wall or within 8 m of it (they grew through the rebuilt masonry)
#   python3 ui_patch.py <base site> <new site> <thumb render dir>
import sys, os, re, shutil, hashlib; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump
from PIL import Image
src, dst, th = sys.argv[1], sys.argv[2], sys.argv[3]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Clean Lines', date='2026-11-29', changes=[
    'The quick-action strip under the command card (Tactical nuke, Rally all, All military, All builders, Idle rovers, All aircraft, Garrison) now wraps onto a second row when there is no room, instead of running off the side, and tightens up when the card is narrow, so every button stays clickable at any window size.',
    'Fortification cards: the AA Emplacement shows its AA turret, and the Pillbox and the Flamethrower Emplacement show their towers, the Flamethrower side-on with its fuel tanks and a burst of flame so the two are easy to tell apart. Long names get short card labels (AA Turret, Flamethrower, Radar) and no card name splits in the middle of a word.',
    'Armies: each army\'s name sits clear of its flag. Messages: older messages fade to a readable level instead of disappearing, on a dark backing so they read over the battlefield. Pop-up notices sit on a dark rounded backing.',
    'No trees or grass grow inside the great wall (Crossway, Test Town) or within 8 m of it any more: they were poking through the rebuilt walls and towers.',
])
S.changed.add('js/menus.js')
# ---- the page's styles
H = S.f['index.html']
def hrep(a, b):
    global H
    assert H.count(a) == 1, a[:80]; H = H.replace(a, b)
hrep(".gstrip{display:flex;gap:4px;align-items:center;flex-wrap:nowrap;white-space:nowrap;border-top:1px solid var(--line);padding-top:5px;overflow-x:auto;scrollbar-width:thin}",
     ".gstrip{display:flex;gap:4px;row-gap:4px;align-items:center;flex-wrap:wrap;white-space:nowrap;border-top:1px solid var(--line);padding-top:5px;overflow:visible}   /* (v%s) wraps instead of scrolling out of sight */\n"
     "@container card (max-width:780px){.gstrip{gap:3px}.gstrip button{padding:2px 4px;letter-spacing:0;font-size:9.5px}.gstrip button kbd{display:none}.gstrip .tog{font-size:10px;gap:2px}}" % nv)
hrep("#card{width:auto;padding:6px 10px 8px;display:flex;flex-direction:column;gap:5px;min-width:0}",
     "#card{width:auto;padding:6px 10px 8px;display:flex;flex-direction:column;gap:5px;min-width:0;container:card/inline-size}")
hrep(".fac{display:grid;grid-template-columns:8px 1fr auto;gap:2px 8px;",
     ".fac{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:2px 10px;")
hrep("#logBody div{animation:logFade .9s ease forwards}#logBody div.old{animation:none;opacity:0}",
     "#logBody div{animation:logFade .9s ease forwards}#logBody div.old{animation:none;opacity:.45}")
hrep("@keyframes logFade{to{opacity:0}}", "@keyframes logFade{to{opacity:.45}}")
hrep("#logBody div{display:flex;gap:7px}",
     "#logBody div{display:flex;gap:7px;align-self:flex-start;max-width:100%;background:rgba(10,12,8,.62);padding:1px 7px 1px 5px;border-radius:3px}")
hrep("pointer-events:none;opacity:0;transition:opacity .2s}\n#toast.on{opacity:1}",
     "pointer-events:none;opacity:0;transition:opacity .2s;border-radius:999px;box-shadow:0 3px 14px rgba(0,0,0,.55),0 0 0 3px rgba(0,0,0,.18);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}\n#toast.on{opacity:1}")
hrep("overflow-wrap:break-word;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}",
     "overflow-wrap:normal;word-break:keep-all;hyphens:manual;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}")
hrep(".cb:has(> img.uth) .n{position:absolute;top:2px;right:4px;max-width:72%;",
     ".cb:has(> img.uth) .n{position:absolute;top:2px;right:4px;max-width:calc(100% - 24px);")
S.f['index.html'] = H; S.changed.add('index.html')
# ---- battle.js
B = S.f['js/battle.js']
def rep(a, b):
    global B
    assert B.count(a) == 1, a[:90]; B = B.replace(a, b)
rep("const BTHUMB=['rifle','mg','at','sniper','flagb','bmar','marine','marineB','crew','ltank','mtank','htank','aagun','tech','rover','flak','sam','qaa','how'],",
    "const BTHUMB=['rifle','mg','at','sniper','flagb','bmar','marine','marineB','crew','ltank','mtank','htank','aagun','tech','rover','flak','sam','qaa','how','pillbox','flamer'],   /* (v%s) + the two towers */" % nv)
rep("function fIcon(t){if(!fthumbsDone)makeFacThumbs();const s=FTHUMBS[t];",
    "// (v%s, Andrew) the fortifications with a gun show the gun's own picture: the AA Emplacement its AA turret, the Pillbox and the\n"
    "// Flamethrower Emplacement their towers (their building models alone are the empty footing). Long names get a short card label\n"
    "const FORT_UNIT={aa:'aagun',pillbox:'pillbox',flamer:'flamer'},CARD_SHORT={flamer:'Flamethrower',aa:'AA Turret',radar:'Radar'};\n"
    "function fIcon(t){if(!fthumbsDone)makeFacThumbs();const s=FORT_UNIT[t]&&THUMBS[FORT_UNIT[t]]||FTHUMBS[t];" % nv)
rep("icon:fIcon(p.fac.type),name:D.name+(", "icon:fIcon(p.fac.type),name:(CARD_SHORT[p.fac.type]||D.name)+(")
rep("grid+=cb({attrs:`data-place=\"${k}\"`,icon:fIcon(k),name:D.name,", "grid+=cb({attrs:`data-place=\"${k}\"`,icon:fIcon(k),name:CARD_SHORT[k]||D.name,")
rep("grid+=cb({attrs:`data-build=\"${k}\"`,icon:fIcon(k),name:D.name,", "grid+=cb({attrs:`data-build=\"${k}\"`,icon:fIcon(k),name:CARD_SHORT[k]||D.name,")
rep("t.style.background=ok?'rgba(22,34,14,.92)':'rgba(40,12,10,.92)';", "t.style.background=ok?'rgba(12,18,9,.9)':'rgba(34,10,8,.92)';")
# vegetation: none inside the great wall or within 8 m of it (trees: the scatter's own tests; ground cover: its camera window)
rep("    if(G.zones.some(q=>Math.hypot(q.x-x,q.z-z)<q.r+G.BUILD.radius+2||",
    "    if(G.zones.some(q=>q.bigWall&&q.wall&&Math.hypot(q.x-x,q.z-z)<q.wall.ap+8))continue;   // (v%s) nothing inside the great wall or through it\n"
    "    if(G.zones.some(q=>Math.hypot(q.x-x,q.z-z)<q.r+G.BUILD.radius+2||" % nv)
rep("for(let t=0;t<per&&n<N;t++){const x=(a+rnd())*SUB,z=(b+rnd())*SUB,q=rnd();const [y,g]=hAt(x,z);if(g<.5||y<.35)continue;",
    "for(let t=0;t<per&&n<N;t++){const x=(a+rnd())*SUB,z=(b+rnd())*SUB,q=rnd();const [y,g]=hAt(x,z);if(g<.5||y<.35)continue;if(WALLZ.some(w=>(x-w[0])**2+(z-w[1])**2<w[2]))continue;   /* (v%s) no ground cover in or by the great wall */" % nv)
rep("    let lastX=1e9,lastZ=1e9;\n    const scatter=(cx,cz)=>{",
    "    let lastX=1e9,lastZ=1e9;const WALLZ=G.zones.filter(q=>q.bigWall&&q.wall).map(q=>[q.x,q.z,(q.wall.ap+8)**2]);\n    const scatter=(cx,cz)=>{")
S.f['js/battle.js'] = B; S.changed.add('js/battle.js'); S.save()
# ---- the towers' pictures: tex/thumbs/pillbox.webp, flamer.webp (render | army-colour mask, 320x240 each)
t = os.path.join(dst, 'tex'); real = os.path.realpath(t); os.remove(t); os.makedirs(t)
for name in os.listdir(real):
    s = os.path.join(real, name)
    if name == 'thumbs':
        os.makedirs(os.path.join(t, name))
        for f in os.listdir(s): os.symlink(os.path.realpath(os.path.join(s, f)), os.path.join(t, name, f))
    else: os.symlink(os.path.realpath(s), os.path.join(t, name))
h8 = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()[:8]
V = {}
for k in ('pillbox', 'flamer'):
    b = Image.open(f'{th}/{k}.png').convert('RGBA').resize((320, 240), Image.LANCZOS)
    m = Image.open(f'{th}/{k}_mask.png').convert('RGB').resize((320, 240), Image.LANCZOS).convert('RGBA')
    c = Image.new('RGBA', (640, 240), (0, 0, 0, 0)); c.paste(b, (0, 0)); c.paste(m, (320, 0))
    p = os.path.join(t, 'thumbs', k + '.webp')
    if os.path.lexists(p): os.remove(p)
    c.save(p, quality=86, method=6); V[k] = h8(p)
S = Site(dst); B = S.f['js/battle.js']
def btv(m):
    keep = [x for x in m.group(1).split(',') if x and x.split(':')[0] not in V]
    return "const BT_V={%s}" % ','.join(keep + ["%s:'%s'" % (k, v) for k, v in V.items()])
B, n = re.subn(r"const BT_V=\{([^}]*)\}", btv, B); assert n == 1
S.f['js/battle.js'] = B; S.changed.add('js/battle.js'); S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)

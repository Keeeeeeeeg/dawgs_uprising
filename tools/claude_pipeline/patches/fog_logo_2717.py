# 27.17 (Andrew, 2026-11-30): two requests.
# 1. "we are seeing issues with the fog of war ... Zooming in and out changes random areas in the fog of war as visible": the veil
#    (a copy of the terrain mesh, a dark see-through sheet drawn with the depth test) sat only .05 m above the ground, so anything lying
#    on the ground and drawn with depth (crop fields, roads and their shoulders, rail beds, ground patches, sunk rocks, rubble) came out
#    above it and showed bright through the fog, and where they lay within a few cm of it their polygon offsets decided which won, which
#    changes with the camera distance: the patches that come and go as you zoom. Found with tests/fogdiag*.js (magenta veil): every hole
#    is a ground layer; at +.6 m all of them are covered. The veil now lies FOG_LIFT (.6 m) over the ground (also where craters re-cut it).
#    It was like this before 27.14 too (27.13 shows the same holes).
# 2. "update the title on the main menu to this logo ... just the text style, color, and font": DAWGS in brushed-silver stencil
#    lettering (Saira Stencil One, widened), UPRISING in bold extended neon green with a glow (Saira 800 at 125% width), from Google
#    Fonts in their own <link> (falls back to Chakra Petch).
#   python3 fog_logo_2717.py <27.16 site> <new site>
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
def r(k, a, b, n=1):
    s = S.f[k]; c = s.count(a); assert c == n, (k, 'found %d, want %d' % (c, n), a[:100])
    S.f[k] = s.replace(a, b); S.changed.add(k)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Fog and Steel', date='2026-11-30', changes=[
    'Fixed the fog of war showing bright patches that changed as you zoomed: crop fields, roads, rail beds, rocks and everything else lying on the ground no longer poke through it. The dark veil now lies just above them.',
    'New main menu title in the style of the game\'s logo: DAWGS in brushed-steel stencil letters, UPRISING in glowing green.',
])
S.changed.add('js/menus.js')
B = 'js/battle.js'
r(B, "let FOG_GEO=null,fogCanvas=null,", "const FOG_LIFT=.6;   // (v27.17) the veil's height over the ground: at .05 m fields, roads, rail beds and rocks came out through it as bright patches that changed with the zoom\nlet FOG_GEO=null,fogCanvas=null,")
r(B, "for(let k=0;k<fp.count;k++)fp.setY(k,sea(k)?-8:Math.max(Y0[k],.15)+.05);}", "for(let k=0;k<fp.count;k++)fp.setY(k,sea(k)?-8:Math.max(Y0[k],.15)+FOG_LIFT);}")
r(B, "const k=j*V+i;FP.setY(k,Math.max(map.hv[k],.15)+.05);}FP.needsUpdate=true;}", "const k=j*V+i;FP.setY(k,Math.max(map.hv[k],.15)+FOG_LIFT);}FP.needsUpdate=true;}")
H = 'index.html'
r(H, '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=IBM+Plex+Sans+Condensed:wght@400;500;600&family=JetBrains+Mono:wght@400;600&display=swap">',
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=IBM+Plex+Sans+Condensed:wght@400;500;600&family=JetBrains+Mono:wght@400;600&display=swap">\n'
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Saira+Stencil+One&family=Saira:wdth,wght@125,800&display=swap">   <!-- (v27.17) the main menu title, in the logo\'s lettering -->')
r(H, """.title{font-family:var(--f-display);font-weight:700;font-size:clamp(44px,9vw,120px);line-height:.92;margin:0;letter-spacing:.02em;text-wrap:balance}
.title span{color:var(--militia);display:block}""",
"""/* (v27.17) the title in the logo's style: DAWGS in brushed-steel stencil letters (widened), UPRISING in extended neon green with a glow */
.title{display:inline-flex;flex-direction:column;align-items:center;align-self:flex-start;margin:0;padding:0 .46em 0 .44em;font-size:clamp(46px,9vw,124px);line-height:.9;font-weight:400;letter-spacing:0}
.title .tD{display:inline-block;transform:scaleX(1.25);font-family:'Saira Stencil One','Chakra Petch','Bahnschrift',sans-serif;font-size:1em;letter-spacing:.02em;
  color:#dcdfe1;background:repeating-linear-gradient(0deg,rgba(255,255,255,.09) 0 1px,rgba(0,0,0,.06) 1px 2px,rgba(255,255,255,0) 2px 4px),linear-gradient(168deg,#ffffff 0%,#e6e8ea 26%,#bfc3c6 46%,#d4d7d9 58%,#a9adb0 74%,#e9ebec 100%);
  -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;
  filter:drop-shadow(0 1px 0 rgba(255,255,255,.3)) drop-shadow(0 3px 0 rgba(0,0,0,.55)) drop-shadow(0 10px 18px rgba(0,0,0,.5))}
.title .tU{font-family:'Saira','Chakra Petch','Bahnschrift',sans-serif;font-weight:800;font-stretch:125%;font-size:.54em;letter-spacing:.1em;margin:.16em -.1em 0 0;
  color:#8ce44d;text-shadow:0 0 4px rgba(150,240,90,.7),0 0 14px rgba(120,226,60,.5),0 0 30px rgba(100,210,40,.32)}""")
r(H, '<h1 class="title">DAWGS <span>UPRISING</span></h1>', '<h1 class="title" aria-label="Dawgs Uprising"><span class="tD">DAWGS</span><span class="tU">UPRISING</span></h1>')
S.save(); S.stamp(); S.save()
print('ok', nv)

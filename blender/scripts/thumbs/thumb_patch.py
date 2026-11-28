# Unit pictures for the squads, marines, baked tanks and the SAM site: rendered in Blender (bthumb.py) instead of on the fly.
# The on-the-fly renderer drew these as empty tiles (skinned marines, baked vehicles); the old flat icon showed at best.
#   python3 thumb_patch.py in.html out.html
import sys, re, json
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:110])
    s = s.replace(old, new)

FLAG = json.load(open('/home/claude/thumbs/out/flagb.json'))['flag']

rep("""const THUMBS={};let thumbsDone=false;""",
"""const THUMBS={};let thumbsDone=false;
// (v25.75) BLENDER PICTURES for the squads, the marines, the baked tanks and the SAM site, which the renderer above can't draw (it
// left their tiles empty): rendered in Blender (Cycles) from the same game models (blender/scripts/thumbs/bthumb.py).
// tex/thumbs/<type>.webp is the picture with the army-colour parts in a neutral grey, <type>_m.png its masks (R = army colour,
// G = the Colour Party's flag); each is tinted to your army's colour here (the colours fly your army's own flag) once loaded,
// and the cards redraw. Until then (or if a file can't load) the flat icon shows.
const BTHUMB=['rifle','mg','at','sniper','flagb','bmar','marine','marineB','crew','ltank','mtank','htank','aagun'],
  BT_FLAG={flagb:%s};   // where the flag's fly-top, pole-top and fly-bottom corners fall on the picture (0..1)
function loadBThumbs(){const F=FACTIONS[ME]||{},h=new THREE.Color(F.color||0x6a9a50).getHex(),T=[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
  const img=src=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=src;});
  for(const t of BTHUMB){if(!UTYPES[t])continue;
    Promise.all([img('tex/thumbs/'+t+'.webp'),img('tex/thumbs/'+t+'_m.png')]).then(([b,mk])=>{
      const W=b.width,H=b.height,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
      x.drawImage(mk,0,0,W,H);const M=x.getImageData(0,0,W,H).data;let FD=null;
      if(BT_FLAG[t]){let fc=null;try{fc=FLAGS.tex(F.flag||'dawgs',F.div||1).image;}catch(e){}
        x.clearRect(0,0,W,H);x.fillStyle='#'+h.toString(16).padStart(6,'0');x.fillRect(0,0,W,H);   // the cloth's edges, where the flat flag doesn't reach
        if(fc){const q=BT_FLAG[t];x.setTransform((q[1][0]-q[0][0])*W/fc.width,(q[1][1]-q[0][1])*H/fc.width,(q[2][0]-q[0][0])*W/fc.height,(q[2][1]-q[0][1])*H/fc.height,q[0][0]*W,q[0][1]*H);
          x.drawImage(fc,0,0);x.setTransform(1,0,0,1,0,0);}
        FD=x.getImageData(0,0,W,H).data;}
      x.clearRect(0,0,W,H);x.drawImage(b,0,0);const id=x.getImageData(0,0,W,H),P=id.data;
      for(let i=0;i<P.length;i+=4){if(!P[i+3])continue;const r=M[i]/255,g=FD?M[i+1]/255:0;
        for(let k=0;k<3;k++){let v=P[i+k]*(1-r+r*T[k]);if(g>0)v=v*(1-g)+FD[i+k]*P[i+k]/255*g;P[i+k]=v;}}   // the render's shading x the army colour / the flag
      x.putImageData(id,0,0);THUMBS[t]=c.toDataURL('image/png');cardSig='';selSig='';}).catch(()=>{});}}
setTimeout(loadBThumbs,0);""" % json.dumps(FLAG))

rep("""for(const t in UTYPES){if(UTYPES[t].struct||!UGEO[t])continue;""",
    """for(const t in UTYPES){if(UTYPES[t].struct||!UGEO[t]||BTHUMB.includes(t))continue;   // (v25.75) those have Blender pictures""")

# ---------------------------------------------------------------- version
m = re.search(r"const GAME_VERSION=\{number:'(\d+)\.(\d+)(?:\.\d+)?',name:'[^']*',date:'[^']*'\};", s)
ver = '%s.%d' % (m.group(1), int(m.group(2)) + 1)
s = s.replace(m.group(0), "const GAME_VERSION={number:'%s',name:'Portraits',date:'2026-11-24'};" % ver)
rep("const CHANGELOG=[\n", "const CHANGELOG=[\n" + """  {v:'%s',by:'Andrew',name:'Portraits',date:'2026-11-24',changes:[
    'Squads have their pictures back: Rifle Squad, Machine Gun Team, Rocket Team, Sniper Team, Colour Party and Boarding Marines now show a Blender render of the team (two or three of its men, in their own kit) on the training buttons, the base cards and the selection card, instead of an empty tile.',
    'The same for the carrier\\'s Boarding Marines, Breachers and Deck Riflemen, the light, medium and heavy tanks and the AA Emplacement.',
    'The pictures take your army\\'s colour, and the Colour Party\\'s flag is your army\\'s own flag.',
  ]},
""" % ver, 1)
open(dst, 'w', encoding='utf-8').write(s)
print('built', ver)

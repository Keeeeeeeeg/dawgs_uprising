# The great city wall (a map's bigWalls city: Crossway on the Great Clench, Test Town on the Devtest range) rebuilt from Andrew's
# concept sheet (aa2/cw2.py): board-form concrete and gunmetal steel, modelled and baked in Blender like the vehicles (VKX.cwall:
# parts seg, segS, pier, tower, gate; one atlas, weathered by aa2/cw_weather.py). Every face gets a segment (segS with a road arch
# where a highway leaves), every joint a buttress pier, face 0 the gatehouse (the blast-door leaves still slide into it), and each of
# the wall's four guard-tower spots a bastion tower; its stair column stands where the troops' climb is, its roof pad (9 m: towerH)
# is where they man it. The wall's apartment stacks go (none in the new design). Other cities keep the megawall.
#   python3 cwall_patch.py <base site> <new site> <bake out dir>
import sys, os, re, shutil, subprocess, hashlib; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst, bake = sys.argv[1], sys.argv[2], sys.argv[3]
KEYS = ('cwall',)
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Bulwark', date='2026-11-28', changes=[
    'Crossway\'s great wall (and Test Town\'s on the Devtest range) is rebuilt in Blender from Andrew\'s concept: board-form concrete against brushed gunmetal steel. Sloped buttresses alternate with recessed ribbed-steel shutter bays under a chamfered, bolted steel collar; a grated catwalk runs along the top with the crenellated blast shields on the outer lip, so the troops manning it face out with cover; a buttress pier stands at every joint.',
    'Its four bastion towers are chamfered concrete bunkers with an angled steel visor band lit by amber and cyan slits, a rooftop pad with a comms mast, a banner in the owner\'s colour and a stair column on the city side: troops manning a tower now stand on its roof. The gatehouse has two battered gate towers, angled wing walls, a recessed armoured arch, an overhead steel gantry beam, guard pillboxes either side and hazard chevrons at the road; the blast doors still slide open into it.',
    'Weathered for the battle camera: rain streaks down the walls under the collar, darker dirt and moss along the foot of the wall, worn edges on the steel. The wall\'s apartment blocks are gone.',
])
S.changed.add('js/menus.js')
# ---- sim: the great wall's towers stand to 9 m; no apartment stacks
Ss = S.f['js/sim.js']
a = "towerH:7.2,towers:[[0,73,0,-1]"; assert Ss.count(a) == 1; Ss = Ss.replace(a, "towerH:9.0,towers:[[0,73,0,-1]")   # (v26.91) the bastions' roof pads
a = "fat:{faces:[1,4,12,24,32,35],in:2.2,out:1.5},"; assert Ss.count(a) == 1; Ss = Ss.replace(a, "fat:{faces:[],in:2.2,out:1.5},   // (v26.91) no apartment stacks in the new wall\n      ")
S.f['js/sim.js'] = Ss; S.changed.add('js/sim.js')
# ---- battle: the kit's material and merge, and the wall built from it
B = S.f['js/battle.js']
def rep(a, b):
    global B
    assert B.count(a) == 1, a[:90]; B = B.replace(a, b)
rep("// (v25.65) the SAM site: a baked model per level",
"""// (v26.91, Andrew) the great city wall's kit (VKX.cwall): the vehicles' material with the owner's colour in its mask (tc: the wall's own
// team colour, so a capture recolours it) and its slits glowing in their own colours (amber, cyan); cwMerge joins the placed parts
function cwMat(tc){const x=VKX.cwall.tex+'_v',m=new THREE.MeshPhongMaterial({map:vkTex(x+'_c.jpg'),normalMap:vkTex(x+'_n.jpg'),shininess:12,specular:new THREE.Color(0x181818)});m.color.setScalar(1.25);
  const mk=vkTex(x+'_m.png');m.onBeforeCompile=sh=>{sh.uniforms.tMask={value:mk};sh.uniforms.uTeam={value:tc};
    sh.fragmentShader='uniform sampler2D tMask;\\nuniform vec3 uTeam;\\n'+sh.fragmentShader
      .replace('#include <map_fragment>','#include <map_fragment>\\n  vec3 mkk=texture2D(tMask,vUv).rgb;float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,uTeam*(.35+lum*1.6),mkk.r);')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\\n  totalEmissiveRadiance+=mkk.g*(diffuseColor.rgb*1.7+.1);');};
  m.customProgramCacheKey=()=>'cwall';return m;}
function cwMerge(parts){let n=0;for(const p of parts)n+=p.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;
  for(const p of parts){P.set(p.attributes.position.array,o*3);N.set(p.attributes.normal.array,o*3);U.set(p.attributes.uv.array,o*2);o+=p.attributes.position.count;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.computeBoundingSphere();return g;}
// (v25.65) the SAM site: a baked model per level""")
rep("    for(let k=0;k<n;k++){const t=k/n*Math.PI*2;\n      if(k===0){put('mwGate',t,ap);",
"""    // (v26.91, Andrew) the great wall (a map's bigWalls city): his concrete-and-steel kit instead of the megawall's segments, corners,
    // apartment stacks and guard towers: a segment on every face (segS with a road arch where a highway leaves), a buttress pier at
    // every joint but the gate's, the gatehouse on face 0, a bastion at each guard-tower spot (facing out)
    const CW=!!(z.bigWall&&VKX.cwall);
    if(CW){const L=[],cp=(nm,x,zz,ang)=>{QQ.setFromAxisAngle(YA,-ang);M4.compose(V3.set(x,y,zz),QQ,ONE3);const gg=vkGeo('cwall',nm).clone();gg.applyMatrix4(M4);L.push(gg);};
      for(let k=0;k<n;k++){const t=k/n*Math.PI*2;cp(k===0?'gate':spurK.has(k)?'segS':'seg',Math.cos(t)*ap,Math.sin(t)*ap,t);if(k!==0&&k!==n-1)cp('pier',Math.cos(t+half)*R,Math.sin(t+half)*R,t+half);}
      for(const tw of W.towers)cp('tower',tw[0],tw[1],Math.atan2(-tw[3],-tw[2]));
      const cm=new THREE.Mesh(cwMerge(L),cwMat(teamMat.color));cm.castShadow=cm.receiveShadow=true;q.add(cm);}
    if(!CW)for(let k=0;k<n;k++){const t=k/n*Math.PI*2;
      if(k===0){put('mwGate',t,ap);""")
rep("    for(const t of W.towers)if(!t[4])megaPost(st,t[0],t[1],t[2],t[3],W.towerH,y,teamMat);",
    "    if(!CW)for(const t of W.towers)if(!t[4])megaPost(st,t[0],t[1],t[2],t[3],W.towerH,y,teamMat);")
S.f['js/battle.js'] = B; S.changed.add('js/battle.js'); S.save()
# ---- pack the kit: tex/veh/cwall_v_* and its vtex2.js entry, cache versions
t = os.path.join(dst, 'tex'); real = os.path.realpath(t); os.remove(t); os.makedirs(t)
for name in os.listdir(real):
    s = os.path.join(real, name)
    if name in ('veh', 'thumbs'):
        os.makedirs(os.path.join(t, name))
        for f in os.listdir(s):
            if any(f.startswith(k + '_v') for k in KEYS) or f == 'vtex2.js':
                if f == 'vtex2.js': shutil.copy(os.path.realpath(os.path.join(s, f)), os.path.join(t, name, f))
                continue
            os.symlink(os.path.realpath(os.path.join(s, f)), os.path.join(t, name, f))
    else: os.symlink(os.path.realpath(s), os.path.join(t, name))
subprocess.run(['python3', '/home/claude/veh2/pack/pack.py', bake, dst] + list(KEYS), check=True, env=dict(os.environ, LUM=os.environ.get('LUM', '.26'), SAT=os.environ.get('SAT', '.85')))
h8 = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()[:8]
S = Site(dst); B = S.f['js/battle.js']
tv = {'%s_%s' % (k, f): h8(os.path.join(dst, 'tex', 'veh', '%s_%s' % (k, f))) for k in KEYS for f in ('v_c.jpg', 'v_n.jpg', 'v_m.png')}
for f in tv: B, n = re.subn(r"'%s':'[0-9a-f]+'," % re.escape(f), '', B)
o = "const VK_TEXV={"; assert B.count(o) == 1
B = B.replace(o, o + ''.join("'%s':'%s'," % (f, v) for f, v in tv.items()))
S.f['js/battle.js'] = B; S.changed.add('js/battle.js')
H = S.f['index.html']; v2 = os.path.join(dst, 'tex', 'veh', 'vtex2.js')
m = re.search(r'\["tex/veh/vtex2\.js\?v=[0-9a-f]+", \d+\]', H); assert m
H = H.replace(m.group(0), '["tex/veh/vtex2.js?v=%s", %d]' % (h8(v2), os.path.getsize(v2))); S.f['index.html'] = H; S.changed.add('index.html')
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)

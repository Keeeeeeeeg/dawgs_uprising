# v25.8x: base buildings and city blocks on CC0 photo surfaces (ambientCG) laid on in world space by face colour and slope.
#   python3 bld_patch.py in.html out.html
import sys, re, json
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
MEAN = json.load(open('/home/claude/bld/means.json'))
def rep(old, new, cnt=1):
    global s
    n = s.count(old); assert n == cnt, (n, old[:110]); s = s.replace(old, new)
CODE = r"""
// (v25.81) BUILDINGS ON REAL SURFACES: photo-scanned CC0 textures (ambientCG: concrete, plaster, brick, corrugated roofing, steel
// plates; tex/bld) laid over the base buildings and the city blocks in world space (triplanar, so they never stretch), picked per
// face by its colour and slope: grey walls -> concrete (bases) or plaster / brick (city, by how warm the colour is), roofs and decks
// -> corrugated sheet (bases) or roofing concrete (city), painted and dark parts -> steel plates. The face keeps its own colour; the
// photo only adds the surface (x its mean, so nothing gets darker or lighter on average), plus rain streaks down the walls.
const BLD_MEAN=%s,BLD_T={};
function bldTex(n){if(BLD_T[n])return BLD_T[n];const t=new THREE.Texture(),M=BLD_MEAN[n],c=document.createElement('canvas');c.width=c.height=2;const x=c.getContext('2d');
  x.fillStyle=`rgb(${M[0]*255|0},${M[1]*255|0},${M[2]*255|0})`;x.fillRect(0,0,2,2);t.image=c;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;   // the mean until the photo loads
  const im=new Image();im.onload=()=>{t.image=im;t.anisotropy=Math.min(8,ANISO);t.needsUpdate=true;};im.src='tex/bld/'+n+'.jpg';return BLD_T[n]=t;}
function bldDetail(mat,kind){if(!mat||mat.userData.bld)return mat;mat.userData.bld=kind;const T={Tc:'concrete',Tp:'plaster',Tb:'bricks',Tr:'corrugated',Tm:'plates'};
  const prev=mat.onBeforeCompile;
  mat.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);for(const k in T)sh.uniforms['b'+k]={value:bldTex(T[k])};
    sh.vertexShader='varying vec3 vBW;varying vec3 vBN;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n  vBW=(modelMatrix*vec4(transformed,1.0)).xyz;vBN=normalize(mat3(modelMatrix)*objectNormal);');
    const m=k=>'vec3('+BLD_MEAN[T[k]].join(',')+')';
    sh.fragmentShader='uniform sampler2D bTc;uniform sampler2D bTp;uniform sampler2D bTb;uniform sampler2D bTr;uniform sampler2D bTm;varying vec3 vBW;varying vec3 vBN;\n'+
      'vec3 bTri(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy).rgb*w.x+texture2D(t,p.xz).rgb*w.y+texture2D(t,p.xy).rgb*w.z;}\n'+
      sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {vec3 n=normalize(vBN),w=pow(abs(n),vec3(4.0));w/=(w.x+w.y+w.z);vec3 c=diffuseColor.rgb,P=vBW;
   float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sat=(mx-mn)/max(mx,.001);
   float up=smoothstep(.6,.85,n.y),paint=smoothstep(.2,.38,sat),dark=1.0-smoothstep(.14,.28,mx);
   vec3 plates=bTri(bTm,P*.42,w)/${m('Tm')},d;`+(kind==='fac'?`
   d=mix(vec3(1.0),bTri(bTc,P*.3,w)/${m('Tc')},.35);`:kind==='conc'?`
   d=mix(bTri(bTc,P*.3,w)/${m('Tc')},bTri(bTr,P*.55,w)/${m('Tr')},0.0);`:kind==='plates'?`
   d=plates;`:kind==='corr'?`
   d=bTri(bTr,P*.55,w)/${m('Tr')};`:kind==='plaster'?`
   d=mix(bTri(bTp,P*.3,w)/${m('Tp')},bTri(bTb,P*.42,w)/${m('Tb')},smoothstep(.03,.12,c.r-c.b)*(1.0-up));`:kind==='wall'?`
   d=mix(bTri(bTc,P*.3,w)/${m('Tc')},bTri(bTr,P*.55,w)/${m('Tr')},up*.6);`:kind==='city'?`
   float warm=smoothstep(.03,.12,c.r-c.b);
   vec3 wall=mix(bTri(bTp,P*.3,w)/${m('Tp')},bTri(bTb,P*.42,w)/${m('Tb')},warm*(1.0-up));
   d=mix(wall,bTri(bTc,P*.22,w)/${m('Tc')},up);d=mix(d,plates,dark*(1.0-up));`:`
   vec3 wall=bTri(bTc,P*.3,w)/${m('Tc')};
   d=mix(wall,bTri(bTr,P*.55,w)/${m('Tr')},up*(1.0-dark));d=mix(d,plates,max(paint,dark)*(1.0-up*.5));`)+`
   diffuseColor.rgb*=clamp(1.0+(d-1.0)*.85,.5,1.5);
   float vert=1.0-abs(n.y),st=dot(texture2D(bTc,vec2((P.x+P.z)*.9,P.y*.045)).rgb,vec3(.333))/${m('Tc')}.r;
   diffuseColor.rgb*=1.0-vert*.18*smoothstep(1.02,1.18,st);}`);};
  const pk=mat.customProgramCacheKey;mat.customProgramCacheKey=()=>(pk?pk.call(mat):'')+'bld'+kind;return mat;}
bldDetail(INF_MAT,'mil');bldDetail(CITY_BODY_MAT,'city');bldDetail(CITY_FAC_MAT,'fac');
for(const k of ['conc','concDark'])bldDetail(M[k],'conc');for(const k of ['metal','dark','olive','rust','tank','slate'])bldDetail(M[k],'plates');
bldDetail(M.corr,'corr');bldDetail(M.house,'plaster');bldDetail(M.tile,'corr');
for(const k of ['wall','wallB','wallC','tan','hangar'])bldDetail(LWM[k],'wall');bldDetail(LWM.roof,'corr');for(const k of ['steel','olive','tank','rust','dark'])bldDetail(LWM[k],'plates');bldDetail(LWM.pave,'conc');
bldDetail(propMat,'mil');bldDetail(WMAT.body,'mil');
bldDetail(FORT_MAT.FortConcrete,'conc');bldDetail(FORT_MAT.FortPanel,'wall');bldDetail(FORT_MAT.CourtFloor,'conc');for(const k of ['DarkTrim','OliveCrate','Gunmetal'])bldDetail(FORT_MAT[k],'plates');
""" % json.dumps(MEAN)
anchor = "const BEAM_MAT=new THREE.MeshBasicMaterial({map:BEAM_TEX,"
rep(anchor, CODE.strip('\n') + '\n' + anchor)
m = re.search(r"const GAME_VERSION=\{number:'(\d+)\.(\d+)(?:\.\d+)?',name:'[^']*',date:'[^']*'\};", s)
ver = '%s.%d' % (m.group(1), int(m.group(2)) + 1)
s = s.replace(m.group(0), "const GAME_VERSION={number:'%s',name:'Brick and Mortar',date:'2026-11-24'};" % ver)
rep("const CHANGELOG=[\n", "const CHANGELOG=[\n" + """  {v:'%s',by:'Andrew',name:'Brick and Mortar',date:'2026-11-24',changes:[
    'Base buildings, walls, bunkers and city blocks get real surfaces from photo-scanned CC0 textures (ambientCG): concrete walls and bunkers, corrugated roofs, steel plates on metal and painted parts, plaster and brick on the houses and city blocks, and rain streaks down the walls. Every building keeps its own colours; the surfaces are laid over them in world space, so they never stretch.',
  ]},
""" % ver, 1)
open(dst, 'w', encoding='utf-8').write(s); print('built', ver)

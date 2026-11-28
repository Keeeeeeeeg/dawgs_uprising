# 26.41: the smoke and glow puffs (up to 900, each its own THREE.Sprite = its own draw call) are drawn as two batched meshes,
# normal and additive, sorted back to front like the sprites were. Each puff keeps a stand-in 'm' with the fields fx() and
# updateFX() use, so neither changes.
import sys; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.rep("// quiet: true while a rejoining player fast-forwards", r"""// (vNEW) PUFF BATCH: every smoke and glow puff in two draw calls (normal, additive) instead of one sprite each. The same look as the
// sprites: the texture times the colour and opacity, tone mapping, then fog; each billboard faces the camera and turns by its rotation.
// The four puff textures share a 2 x 2 atlas. A puff's 'm' is a stand-in with the sprite fields fx() and updateFX() use.
const FXB=(()=>{
  const at=document.createElement('canvas');at.width=at.height=256;const g2=at.getContext('2d');
  [PUFFS[0],PUFFS[1],PUFFS[2],glowTex].forEach((t,i)=>g2.drawImage(t.image,(i%2)*128,(i>>1)*128,128,128));
  const AT=new THREE.CanvasTexture(at);AT.anisotropy=ANISO;
  const cellOf=t=>t===PUFFS[1]?1:t===PUFFS[2]?2:t===glowTex?3:0,MAX=1024;
  function batch(add){const geo=new THREE.InstancedBufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),3));
    geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,1,0,1,1,0,1]),2));geo.setIndex([0,1,2,0,2,3]);
    const P=new THREE.InstancedBufferAttribute(new Float32Array(MAX*3),3),Sz=new THREE.InstancedBufferAttribute(new Float32Array(MAX*4),4),C=new THREE.InstancedBufferAttribute(new Float32Array(MAX*3),3);
    for(const a of [P,Sz,C])a.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('iP',P);geo.setAttribute('iS',Sz);geo.setAttribute('iC',C);geo.instanceCount=0;
    const mat=new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{map:{value:null}}]),fog:true,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,
      vertexShader:`attribute vec3 iP;attribute vec4 iS;attribute vec3 iC;varying vec2 vUv;varying vec4 vC;
#include <fog_pars_vertex>
void main(){vec4 mvPosition=modelViewMatrix*vec4(iP,1.0);vec2 q=position.xy*iS.x;float c=cos(iS.y),s=sin(iS.y);mvPosition.xy+=vec2(c*q.x-s*q.y,s*q.x+c*q.y);
  float col=mod(iS.z,2.0),row=floor(iS.z/2.0+.01);vUv=vec2((uv.x+col)*.5,(uv.y+1.0-row)*.5);vC=vec4(iC,iS.w);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
      fragmentShader:`uniform sampler2D map;varying vec2 vUv;varying vec4 vC;
#include <fog_pars_fragment>
void main(){vec4 t=texture2D(map,vUv);gl_FragColor=vec4(vC.rgb*t.rgb,vC.a*t.a);
#include <tonemapping_fragment>
#include <fog_fragment>
}`});
    mat.uniforms.map.value=AT;const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;scene.add(mesh);return {geo,P,Sz,C};}
  const NB=batch(false),AB=batch(true),D=new THREE.Vector3();
  function fill(B,arr){const n=Math.min(arr.length,MAX),P=B.P.array,Sz=B.Sz.array,C=B.C.array;
    for(let i=0;i<n;i++){const m=arr[i].m,mt=m.material;P[i*3]=m.position.x;P[i*3+1]=m.position.y;P[i*3+2]=m.position.z;
      Sz[i*4]=m.scale.x;Sz[i*4+1]=mt.rotation;Sz[i*4+2]=cellOf(mt.map);Sz[i*4+3]=mt.opacity;C[i*3]=mt.color.r;C[i*3+1]=mt.color.g;C[i*3+2]=mt.color.b;}
    B.geo.instanceCount=n;if(n)B.P.needsUpdate=B.Sz.needsUpdate=B.C.needsUpdate=true;}
  return {
    proxy:()=>({position:new THREE.Vector3(),scale:new THREE.Vector3(1,1,1),visible:false,material:{color:new THREE.Color(),opacity:1,rotation:0,map:PUFFS[0],blending:THREE.NormalBlending,needsUpdate:false}}),
    draw(){const nrm=[],add=[],cp=camera.position;camera.getWorldDirection(D);
      for(const e of FX){if(!e.alive||!e.m.visible)continue;if(e.m.material.blending===THREE.AdditiveBlending)add.push(e);else{const p=e.m.position;e.dz=(p.x-cp.x)*D.x+(p.y-cp.y)*D.y+(p.z-cp.z)*D.z;nrm.push(e);}}
      nrm.sort((a,b)=>b.dz-a.dz);fill(NB,nrm);fill(AB,add);}};
})();
// quiet: true while a rejoining player fast-forwards""")
S.rep("if(!e){if(FX.length>900)return;const m=new THREE.Sprite(new THREE.SpriteMaterial({map:puffTex,transparent:true,depthWrite:false,fog:true}));scene.add(m);e={m};FX.push(e);}",
      "if(!e){if(FX.length>900)return;e={m:FXB.proxy()};FX.push(e);}   // (vNEW) drawn by FXB")
S.rep("    if(!add){e.m.position.y+=dt*(1.4-k);e.m.position.x+=dt*k*FX_WIND.x;e.m.position.z+=dt*k*FX_WIND.z;e.m.material.rotation+=e.spin*dt;}}\n",
      "    if(!add){e.m.position.y+=dt*(1.4-k);e.m.position.x+=dt*k*FX_WIND.x;e.m.position.z+=dt*k*FX_WIND.z;e.m.material.rotation+=e.spin*dt;}}\n  FXB.draw();   // (vNEW)\n")
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Fewer Calls', [
    'Big battles draw faster: smoke, dust and glow puffs (up to 900 at once, each one drawn separately before) are now drawn in two batches, so a zoomed-out battle with lots of smoke needs hundreds fewer draw calls per frame. They look the same.',
])
S.changed.add('js/menus.js')
for k in list(S.f):
    if '(vNEW)' in S.f[k]: S.f[k] = S.f[k].replace('(vNEW)', '(v%s)' % nv); S.changed.add(k)
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)

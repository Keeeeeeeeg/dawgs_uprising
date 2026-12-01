// runs in the page: walks a unit model built by the game and serialises nodes, geometry, materials
(function(){
const X=window.__UX;
const geoSeen=new Map();let geoOut=[];  // uuid -> id
function b64(arr){const u=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength);let s='';const C=0x8000;for(let i=0;i<u.length;i+=C)s+=String.fromCharCode.apply(null,u.subarray(i,i+C));return btoa(s);}
function texRef(t){if(!t)return null;const im=t.image;if(!im)return {pending:true};
  if(im.src){let s=im.src;const o=location.origin;if(s.startsWith(o))s=s.slice(o.length+1);return {src:s.split('?')[0],wrap:t.wrapS===1000?'repeat':'clamp',rep:[t.repeat.x,t.repeat.y],off:[t.offset.x,t.offset.y]};}
  if(im.getContext||im.toDataURL){try{return {data:im.toDataURL('image/png'),wrap:t.wrapS===1000?'repeat':'clamp'};}catch(e){return {err:String(e)};}}
  return {unknown:String(im.constructor&&im.constructor.name)};}
const matSeen=new Map();let matOut=[];
function matRef(m){if(!m)return -1;if(matSeen.has(m))return matSeen.get(m);
  const o={type:m.type,name:m.name||'',color:m.color?m.color.toArray():null,emissive:m.emissive?m.emissive.toArray():null,emissiveIntensity:m.emissiveIntensity,
    shininess:m.shininess,specular:m.specular?m.specular.toArray():null,roughness:m.roughness,metalness:m.metalness,vertexColors:!!m.vertexColors,transparent:!!m.transparent,opacity:m.opacity,
    side:m.side,flat:!!m.flatShading,alphaTest:m.alphaTest,blending:m.blending,depthWrite:m.depthWrite,fog:m.fog,skinning:!!m.skinning,
    map:texRef(m.map),normalMap:texRef(m.normalMap),emissiveMap:texRef(m.emissiveMap),alphaMap:texRef(m.alphaMap),
    key:m.customProgramCacheKey?String(m.customProgramCacheKey()):'',userU:m.userData&&m.userData.U?Object.keys(m.userData.U):null};
  if(m.onBeforeCompile&&String(m.onBeforeCompile).length>40){const sh={uniforms:{},vertexShader:'#include <uv_vertex>\n#include <begin_vertex>\n#include <project_vertex>\n#include <worldpos_vertex>\n#include <color_vertex>\n#include <skinning_vertex>',fragmentShader:'#include <map_fragment>\n#include <emissivemap_fragment>\n#include <color_fragment>\n#include <lights_fragment_end>\n#include <output_fragment>\n#include <dithering_fragment>\n#include <alphatest_fragment>\n#include <normal_fragment_maps>\n#include <clipping_planes_fragment>'};
    try{m.onBeforeCompile(sh,null);const U={};for(const k in sh.uniforms){const v=sh.uniforms[k]&&sh.uniforms[k].value;if(v&&v.isTexture)U[k]={tex:texRef(v)};else if(v&&v.isColor)U[k]={color:v.toArray()};else if(v&&v.isVector3)U[k]={v3:v.toArray()};else if(typeof v==='number')U[k]={num:v};else U[k]={other:typeof v};}
      o.uniforms=U;o.frag=sh.fragmentShader.slice(0,4000);o.vert=sh.vertexShader.slice(0,3000);}catch(e){o.obcErr=String(e).slice(0,200);}}
  const id=matOut.length;matOut.push(o);matSeen.set(m,id);return id;}
function geoRef(g){if(geoSeen.has(g))return geoSeen.get(g);const A={};
  for(const k in g.attributes){const a=g.attributes[k];if(a.isInterleavedBufferAttribute){const n=a.count,s=a.itemSize,F=new Float32Array(n*s);for(let i=0;i<n;i++)for(let c=0;c<s;c++)F[i*s+c]=a.getComponent?a.getComponent(i,c):[a.getX(i),a.getY(i),a.getZ(i),a.getW(i)][c];A[k]={n:s,t:'f32',d:b64(F)};continue;}
    let arr=a.array;let t='f32';if(arr instanceof Float32Array)t='f32';else if(arr instanceof Uint16Array)t='u16';else if(arr instanceof Uint8Array)t='u8';else if(arr instanceof Int8Array)t='i8';else if(arr instanceof Int16Array)t='i16';else if(arr instanceof Uint32Array)t='u32';else{arr=Float32Array.from(arr);t='f32';}
    A[k]={n:a.itemSize,t,norm:!!a.normalized,d:b64(arr)};}
  const o={id:geoOut.length,attrs:A,index:g.index?{t:g.index.array instanceof Uint32Array?'u32':'u16',d:b64(g.index.array)}:null,groups:g.groups.map(q=>[q.start,q.count,q.materialIndex]),draw:[g.drawRange.start,g.drawRange.count]};
  geoOut.push(o);geoSeen.set(g,o.id);return o.id;}
function names(root){const N=new Map();const visit=(obj,pre,depth)=>{if(depth>3||!obj)return;
    for(const k in obj){const v=obj[k];const nm=pre?pre+'.'+k:k;if(v&&v.isObject3D){if(!N.has(v))N.set(v,nm);}else if(Array.isArray(v)){v.forEach((e,i)=>{if(e&&e.isObject3D){if(!N.has(e))N.set(e,nm+'['+i+']');}else if(e&&typeof e==='object'&&!e.isMaterial&&!e.isBufferGeometry)visit(e,nm+'['+i+']',depth+1);});}
      else if(v&&typeof v==='object'&&!v.isMaterial&&!v.isBufferGeometry&&!v.isTexture&&!(v instanceof Float32Array)&&!v.isVector3&&!v.isQuaternion&&!v.isColor)visit(v,nm,depth+1);}};
  root.traverse(o=>{visit(o.userData,o===root?'':(N.get(o)||''),0);});return N;}
function ser(root){const N=names(root),nodes=[],idx=new Map();
  const add=(o,parent)=>{const i=nodes.length;idx.set(o,i);const n={i,parent,type:o.type,name:o.name||'',role:N.get(o)||'',p:o.position.toArray(),q:o.quaternion.toArray(),s:o.scale.toArray(),vis:o.visible,ro:o.rotation.order,cast:!!o.castShadow,ud:{}};
    for(const k in o.userData){const v=o.userData[k];if(typeof v==='number'||typeof v==='boolean'||typeof v==='string')n.ud[k]=v;else if(Array.isArray(v)&&v.length<40&&v.every(x=>typeof x==='number'||(Array.isArray(x)&&x.every(y=>typeof y==='number'))))n.ud[k]=v;}
    if(o.isMesh||o.isSkinnedMesh||o.isLine||o.isPoints){n.geo=geoRef(o.geometry);n.mat=Array.isArray(o.material)?o.material.map(matRef):[matRef(o.material)];}
    if(o.isSprite){n.mat=[matRef(o.material)];n.sprite=true;}
    nodes.push(n);for(const c of o.children)add(c,i);};
  add(root,-1);
  root.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton){const n=nodes[idx.get(o)];n.skin={bones:o.skeleton.bones.map(b=>idx.has(b)?idx.get(b):-1),inv:Array.from(o.skeleton.boneInverses.flatMap(m=>m.elements)),bindMode:o.bindMode,bindMatrix:o.bindMatrix.elements.slice()};}});
  return nodes;}
window.__uxSer=(root)=>{geoOut=[];matOut=[];geoSeen.clear();matSeen.clear();const nodes=ser(root);return {nodes,geos:geoOut,mats:matOut};};
})();

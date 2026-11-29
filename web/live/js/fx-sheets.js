// (v25.75) EXPLOSION SHEETS, for the battle and the menu backdrop. Rendered in Blender (fx/fx_build.py): a Mantaflow fire-and-smoke
// sim per size, with layers textured from the Unity Labs CC0 flipbooks (dust ring, lingering smoke), 3D debris and sparks, seen
// from the game camera's angle. Each size is two sheets of frames: fx/x<k>_c.webp (lit smoke, dust and debris, RGBA) and
// fx/x<k>_e.webp (the fire's own glow, RGB, added on top). Drawn as camera-facing quads: the smoke takes the battlefield's light
// (so dusk and night explosions look right), the glow is added. (v0: where the blast's ground point sits in the frame, from the bottom.)
// (v25.78) v3 sheets: 64 frames (8x8) from two clean, separately denoised passes (no more grain), no baked debris or sparks (the
// game throws real ones), and a third sheet fx/x<k>_f.webp of MOTION (optical flow, range fr in cell UV): both frames slide along it
// while blending, so the animation plays smooth instead of cross-fading. The quad is pushed toward the camera only as far as the
// camera's pitch needs to keep its bottom out of the ground (was a fixed .6 of its size, which drew it over everything in front),
// and its bottom edge fades so the ground line stays soft. uSat pulls the colours slightly toward the battlefield's grade.
const XFXLIB=(()=>{
  const KINDS={s:{n:64,c:8,T:1.6,size:7,v0:.274,fr:0.00833},m:{n:64,c:8,T:2.3,size:12,v0:.274,fr:0.00805},l:{n:64,c:8,T:3.3,size:19,v0:.274,fr:0.00925},
    n:{n:36,c:6,T:9,hold:5,fade:.66,rot:0,lift:1.7,size:80,v0:.2738,fr:0.01715}};   // (v25.93) n: the ballistic missile's mushroom cloud; it burns through most of its 9 s rise, then stands and drifts while it thins
  const VS=`uniform float uPush;varying vec2 vUv;varying float vFog;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.0);vFog=-mv.z;mv.z+=uPush;gl_Position=projectionMatrix*mv;}`;   // pushed toward the camera so the ground never cuts the bottom off
  const FS=`uniform sampler2D mc,me,mf;uniform vec3 uG,uLight,uFogC;uniform float uF,uOp,uRot,uFlip,uGlow,uFogN,uFogF,uFR,uSat,uLift;varying vec2 vUv;varying float vFog;
vec2 cell(float f,vec2 p){float i=mod(f,uG.x),j=floor(f/uG.x);return vec2((i+p.x)/uG.x,1.0-(j+1.0-p.y)/uG.y);}
void main(){vec2 p=vUv-0.5;float c=cos(uRot),s=sin(uRot);p=vec2(c*p.x-s*p.y,s*p.x+c*p.y);if(uFlip>0.5)p.x=-p.x;p+=0.5;
  if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0)discard;float edge=smoothstep(0.0,0.07,vUv.y);p=clamp(p,0.003,0.997);
  float f0=floor(uF),k=uF-f0,f1=min(f0+1.0,uG.z-1.0);
  vec2 d=(texture2D(mf,cell(f0,p)).rg-0.5)*2.0*uFR;   // where this pixel is heading in the next frame
  vec2 p0=clamp(p-d*k,0.003,0.997),p1=clamp(p+d*(1.0-k),0.003,0.997);
  vec4 a=mix(texture2D(mc,cell(f0,p0)),texture2D(mc,cell(f1,p1)),k);
  vec3 e=mix(texture2D(me,cell(f0,p0)).rgb,texture2D(me,cell(f1,p1)).rgb,k)*uGlow;
  float lu=dot(a.rgb,vec3(.3,.59,.11));a.rgb=mix(vec3(lu),a.rgb,uSat)*1.55*uLift;a.rgb=mix(a.rgb,vec3(.5,.48,.45),.18);float le=dot(e,vec3(.3,.59,.11));e=mix(vec3(le),e,.72);e=pow(e,vec3(2.))*1.3;   // lift the soot a little, calm the fire-lit orange
  float fog=smoothstep(uFogN,uFogF,vFog),al=a.a*uOp*edge;
  vec3 col=a.rgb*uLight*al+e*uOp*(1.0-fog*0.85);col=mix(col,uFogC*al,fog);
  gl_FragColor=vec4(col,al);
  #include <tonemapping_fragment>
}`;
  function make(THREE,scene,camera,o){o=o||{};const base=o.base||'fx/',T={},free={},live=[],mats=[],L=new THREE.TextureLoader();let want=0,got=0,bad=false;
    const tex=k=>{if(T[k])return T[k];const K=KINDS[k],f=n=>{want++;const t=L.load(base+'x'+k+'_'+n+'.webp',()=>{got++;},undefined,()=>{bad=true;});return t;};
      const t={c:f('c'),e:f('e'),f:f('f'),r:Math.ceil(K.n/K.c)};t.f.minFilter=THREE.LinearFilter;t.f.generateMipmaps=false;return T[k]=t;};
    for(const k in KINDS)tex(k);
    const ready=()=>!bad&&got===want;
    const geo=new THREE.PlaneGeometry(1,1),light=new THREE.Color(1,1,1),fog=scene.fog,UP=new THREE.Vector3(),FW=new THREE.Vector3();
    const mat=k=>{const t=tex(k),K=KINDS[k],m=new THREE.ShaderMaterial({uniforms:{mc:{value:t.c},me:{value:t.e},mf:{value:t.f},uFR:{value:K.fr},uSat:{value:.85},uLift:{value:K.lift||1},uG:{value:new THREE.Vector3(K.c,t.r,K.n)},uF:{value:0},uOp:{value:1},
        uRot:{value:0},uFlip:{value:0},uGlow:{value:1},uPush:{value:0},uLight:{value:light},uFogC:{value:fog?fog.color:new THREE.Color()},uFogN:{value:fog?fog.near:1e5},uFogF:{value:fog?fog.far:2e5}},
      vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});mats.push(m);return m;};
    // one explosion: kind k at a ground point, S = the frame's width in world units (default the kind's size)
    // (v25.80) DISPERSAL: over its life the cloud drifts downwind (W, set by the game), rises a little and swells (drift, 0 = still),
    // and it thins out from mid-life instead of only fading at the very end
    let W={x:0,z:0};
    function spawn(k,x,y,z,S,opt){if(!ready()||live.length>=(o.max||48))return false;const K=KINDS[k];let e=(free[k]||[]).pop();
      if(!e){const m=new THREE.Mesh(geo,mat(k));m.frustumCulled=false;m.renderOrder=3;scene.add(m);e={m,k};}
      S=S||K.size;e.t=0;e.A=K.T*(opt&&opt.slow||1)*(.9+Math.random()*.2);e.T=e.A+(K.hold||0);e.S=S;e.x=x;e.y=y;e.z=z;e.ox=e.oy=e.oz=0;e.sg=1;e.g=opt&&opt.drift!=null?opt.drift:1;e.m.visible=true;e.m.scale.set(S,S,1);
      const u=e.m.material.uniforms;u.uRot.value=K.rot===0?0:(Math.random()-.5)*.2;u.uFlip.value=Math.random()<.5?1:0;u.uGlow.value=opt&&opt.glow!=null?opt.glow:1;u.uOp.value=1;
      live.push(e);place(e);return true;}
    function place(e){const K=KINDS[e.k],S=e.S*(e.sg||1);UP.set(0,1,0).applyQuaternion(camera.quaternion);const d=S*(.5-K.v0);   // the ground point sits v0 up the frame
      e.m.position.set(e.x+(e.ox||0)+UP.x*d,e.y+(e.oy||0)+UP.y*d,e.z+(e.oz||0)+UP.z*d);e.m.quaternion.copy(camera.quaternion);e.m.scale.set(S,S,1);
      FW.set(0,0,-1).applyQuaternion(camera.quaternion);const el=Math.max(.35,Math.asin(Math.min(1,-FW.y)));   // the camera's pitch
      e.m.material.uniforms.uPush.value=Math.min(e.S*(K.v0*Math.cos(el)/Math.sin(el)+.06),camera.position.distanceTo(e.m.position)*.5);}   // (v25.91) never past the camera (big clouds, low cameras)   // just enough that the frame's bottom clears the ground
    function update(dt){for(let i=live.length-1;i>=0;i--){const e=live[i],K=KINDS[e.k];e.t+=dt;
        if(e.t>=e.T){e.m.visible=false;live.splice(i,1);(free[e.k]=free[e.k]||[]).push(e);continue;}
        const u=e.m.material.uniforms,kk=e.t/e.T,f0=K.fade||.45,f=Math.max(0,(kk-f0)/(1-f0));u.uF.value=Math.min(K.n-1,e.t/(e.A||e.T)*(K.n-1));
        e.ox+=W.x*dt*e.g*(.4+kk*1.6);e.oz+=W.z*dt*e.g*(.4+kk*1.6);e.oy+=dt*e.S*.05*kk*e.g;e.sg=1+.28*kk*kk*e.g;
        u.uOp.value=(1-f*f*(3-2*f))*Math.min(1,(e.T-e.t)/(e.T*.08));place(e);}}
    function dispose(){for(const m of mats)m.dispose();geo.dispose();for(const k in T){T[k].c.dispose();T[k].e.dispose();T[k].f.dispose();}}
    return {spawn,update,dispose,ready,setLight:(r,g,b)=>light.setRGB(r,g,b),setWind:w=>{W=w;},KINDS,kindOf:k=>k<1.25?'s':k<2.6?'m':'l'};}
  return {make,KINDS};
})();

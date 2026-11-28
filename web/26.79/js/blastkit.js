// (v25.92) BLASTKIT: the explosion detail shared by the battle and the main menu backdrop. One make() per scene:
//   blast(x,y,z,k,ground,pal)  sparks (streaks cooling white -> red), embers (big ones), a spray of dirt in the ground's colours,
//                              a fireball (k >= 1.3), a dust ring along the ground, an air ripple (k >= 2.2)
//   afterFire(x,y,z,k,metal)   small Blender-rendered flame loops in and around the crater + burning chunks (6-12 s)
//   fireball / shockwave       the pieces on their own; update(dt) once a frame
// o: {heightAt(x,z), perf, wind:{x,z}, light: THREE.Color (sun on smoke), puff(x,y,z,col,size,life) for thin smoke,
//     flash(x,y,z,col,k,T,r) for a light, base:'fx/'}. Visual only.
const BLASTKIT=(()=>{
  const HOT=[[1,.97,.85],[1,.78,.35],[1,.45,.12],[.7,.16,.04]];
  const PAL={earth:[0x2c241a,0x4a3b2a,0x6c573e,0x5c4a36],desert:[0x5c4632,0x8c6e4a,0xb4926a,0xa68860],arctic:[0x2e2a26,0x4c453e,0x70675e,0xa9adb0],moon:[0x262628,0x444446,0x747476,0x626264]};
  const STV=`attribute vec3 iP,iV;attribute vec4 iC;attribute vec2 iS;varying vec4 vC;varying vec2 vQ;varying float vFog;
void main(){vec4 a=modelViewMatrix*vec4(iP,1.);vec3 d=(modelViewMatrix*vec4(iP-iV*iS.y,1.)).xyz-a.xyz;float L=length(d);vec3 dn=L>1e-4?d/L:vec3(0.,-1.,0.);L=max(L,iS.x*1.6);
  vec3 sd=normalize(cross(dn,vec3(0.,0.,1.))+vec3(1e-5,0.,0.))*iS.x;vec3 p=a.xyz+dn*(L*position.y-iS.x*.4)+sd*position.x;
  vC=iC;vQ=position.xy;vFog=-p.z;gl_Position=projectionMatrix*vec4(p,1.);}`;
  const STF=add=>`uniform vec3 uFogC;uniform float uFogN,uFogF;varying vec4 vC;varying vec2 vQ;varying float vFog;
void main(){float e=1.-abs(vQ.x*2.);float al=vC.a*e*e*(1.-vQ.y*.8);float fog=smoothstep(uFogN,uFogF,vFog);
  ${add?'gl_FragColor=vec4(vC.rgb*(1.-fog*.85),al);':'gl_FragColor=vec4(mix(vC.rgb,uFogC,fog),al);'}
  #include <tonemapping_fragment>
}`;
  const NOISE=`float xh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float xn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(xh(i),xh(i+vec3(1,0,0)),f.x),mix(xh(i+vec3(0,1,0)),xh(i+vec3(1,1,0)),f.x),f.y),mix(mix(xh(i+vec3(0,0,1)),xh(i+vec3(1,0,1)),f.x),mix(xh(i+vec3(0,1,1)),xh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
  const AFK={fp:{size:2.3,v0:0.4103},fq:{size:1.4,v0:0.3626},fd:{size:1.4,v0:0.1595}};
  const AF_FS=`uniform sampler2D mc,me;uniform vec3 uLight,uFogC;uniform float uF,uOp,uGlow,uFogN,uFogF;varying vec2 vUv;varying float vFog;
vec2 cell(float f,vec2 p){float i=mod(f,8.),j=floor(f/8.);return vec2((i+p.x)/8.,1.-(j+1.-p.y)/4.);}
void main(){vec2 p=clamp(vUv,.003,.997);float f0=floor(uF),k=uF-f0,f1=mod(f0+1.,32.);
  vec4 a=mix(texture2D(mc,cell(f0,p)),texture2D(mc,cell(f1,p)),k);vec3 e=mix(texture2D(me,cell(f0,p)).rgb,texture2D(me,cell(f1,p)).rgb,k);
  e=pow(e,vec3(1.25))*1.35*uGlow;float edge=smoothstep(0.,.08,vUv.y);float fog=smoothstep(uFogN,uFogF,vFog),al=a.a*uOp*edge*.85;
  vec3 col=a.rgb*1.4*uLight*al+e*uOp*edge*(1.-fog*.85);col=mix(col,uFogC*al,fog);gl_FragColor=vec4(col,al);
  #include <tonemapping_fragment>
}`;
  const AF_VS=`uniform float uPush;varying vec2 vUv;varying float vFog;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vFog=-mv.z;mv.z+=uPush;gl_Position=projectionMatrix*mv;}`;
  function make(THREE,scene,camera,o){o=o||{};const hAt=o.heightAt||(()=>0),PERF=!!o.perf,base=o.base||'fx/',fog=scene.fog,light=o.light||new THREE.Color(1,1,1);let W=o.wind||{x:1.1,z:.45};
    const fogU=()=>({uFogC:{value:fog?fog.color:new THREE.Color()},uFogN:{value:fog?fog.near:1e5},uFogF:{value:fog?fog.far:2e5}}),own=[];
    // ---- streaks ----
    function makeStreaks(max,add){const g=new THREE.InstancedBufferGeometry();own.push(g);
      g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.5,0,0,.5,0,0,-.5,1,0,.5,1,0]),3));g.setIndex([0,1,2,2,1,3]);
      const at=(n,w)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(max*w),w);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a;};
      const S={P:at('iP',3),V:at('iV',3),C:at('iC',4),Z:at('iS',2),list:[],max,g};g.instanceCount=0;
      const m=new THREE.ShaderMaterial({uniforms:fogU(),vertexShader:STV,fragmentShader:STF(add),transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.CustomBlending});own.push(m);
      if(!add){m.blendSrc=THREE.SrcAlphaFactor;m.blendDst=THREE.OneMinusSrcAlphaFactor;}
      const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=add?5:2;scene.add(mesh);S.mesh=mesh;return S;}
    const STK={hot:makeStreaks(PERF?260:520,true),dirt:makeStreaks(PERF?220:420,false)};
    function streak(S,x,y,z,vx,vy,vz,col,a,w,len,life,grav,drag,q){if(S.list.length>=S.max)return;S.list.push({x,y,z,vx,vy,vz,col,a,w,len,life,t:0,grav,drag,bnc:q&&q.bnc||0,flk:q&&q.flk||0,ph:Math.random()*6.3,hot:q&&q.hot,stick:q&&q.stick});}
    function updStreaks(dt){for(const k in STK){const S=STK[k],L=S.list,P=S.P.array,V=S.V.array,C=S.C.array,Z=S.Z.array;let n=0;
      for(let i=L.length-1;i>=0;i--){const q=L[i];q.t+=dt;if(q.t>=q.life){L[i]=L[L.length-1];L.pop();continue;}
        q.vy-=q.grav*dt;const dr=Math.max(0,1-q.drag*dt);q.vx*=dr;q.vy*=dr;q.vz*=dr;if(q.flk){q.vx+=W.x*dt*.6;q.vz+=W.z*dt*.6;}
        q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;const g=hAt(q.x,q.z);
        if(q.y<g){q.y=g;if(q.stick){q.vx=q.vy=q.vz=0;q.life=Math.min(q.life,q.t+.35);}else{q.vy=Math.abs(q.vy)*q.bnc;q.vx*=.45;q.vz*=.45;}}}
      for(const q of L){const kk=q.t/q.life;let r=q.col[0],g=q.col[1],b=q.col[2],a=q.a*(1-kk*kk);
        if(q.hot){const f=Math.min(2.999,kk*3*q.hot),j=Math.floor(f),u=f-j,A=HOT[j],B=HOT[j+1];r=A[0]+(B[0]-A[0])*u;g=A[1]+(B[1]-A[1])*u;b=A[2]+(B[2]-A[2])*u;}
        if(q.flk)a*=.55+.45*Math.sin(q.t*26+q.ph);
        const o3=n*3;P[o3]=q.x;P[o3+1]=q.y;P[o3+2]=q.z;V[o3]=q.vx;V[o3+1]=q.vy;V[o3+2]=q.vz;const c=n*4;C[c]=r;C[c+1]=g;C[c+2]=b;C[c+3]=a;Z[n*2]=q.w;Z[n*2+1]=q.len;n++;}
      S.g.instanceCount=n;if(n)S.P.needsUpdate=S.V.needsUpdate=S.C.needsUpdate=S.Z.needsUpdate=true;}}
    // ---- fireballs ----
    const FB_GEO=new THREE.IcosahedronGeometry(1,3),FBS=[];own.push(FB_GEO);
    function fbMat(){const m=new THREE.ShaderMaterial({uniforms:Object.assign({uT:{value:0},uK:{value:0},uOp:{value:1},uSeed:{value:0}},fogU()),
      vertexShader:NOISE+`uniform float uT,uSeed;varying vec3 vN,vV;varying float vD,vFog;
      void main(){vec3 p=position;float d=xn(p*2.1+uSeed+uT*1.6)*.62+xn(p*4.6-uSeed+uT*2.6)*.38;vD=d;p*=1.+(d-.5)*.62;
        vec4 mv=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);vFog=-mv.z;gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`uniform float uK,uOp,uFogN,uFogF;uniform vec3 uFogC;varying vec3 vN,vV;varying float vD,vFog;
      void main(){float fr=clamp(dot(vN,vV),0.,1.);float heat=clamp(fr*.9+vD*.7+.22-uK*.6,0.,1.);
        vec3 c=mix(vec3(.62,.16,.03),vec3(1.,.52,.1),smoothstep(.1,.45,heat));c=mix(c,vec3(1.,.86,.5),smoothstep(.55,.9,heat));
        float a=uOp*smoothstep(.0,.65,fr*.9+vD*.35);float fog=smoothstep(uFogN,uFogF,vFog);gl_FragColor=vec4(c*a*1.45*(1.-fog*.8),a*.85);
        #include <tonemapping_fragment>
      }`,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});own.push(m);return m;}
    function fireball(x,y,z,R,T,dx,dz){let e=FBS.find(f=>!f.m.visible);if(!e){if(FBS.length>=(o.fireballs||12))return;const m=new THREE.Mesh(FB_GEO,fbMat());m.frustumCulled=false;m.renderOrder=6;scene.add(m);e={m};FBS.push(e);}
      Object.assign(e,{x,y,z,R,T,t:0,dx:dx||0,dz:dz||0});e.m.visible=true;e.m.material.uniforms.uSeed.value=Math.random()*40;e.m.rotation.set(Math.random()*6,Math.random()*6,0);}
    // ---- shockwaves ----
    const SW_RING=new THREE.RingGeometry(.55,1,56,1).rotateX(-Math.PI/2),SW_SHELL=new THREE.IcosahedronGeometry(1,3),SWS=[];own.push(SW_RING,SW_SHELL);
    function swMat(shell){const m=new THREE.ShaderMaterial({uniforms:Object.assign({uOp:{value:1},uC:{value:new THREE.Color(shell?0xeef3ff:0xd9ccb0)}},fogU()),
      vertexShader:`varying float vR,vFog;varying vec3 vN,vV;void main(){vR=length(position.xz);vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);vFog=-mv.z;gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`uniform float uOp,uFogN,uFogF;uniform vec3 uC,uFogC;varying float vR,vFog;varying vec3 vN,vV;void main(){float fog=smoothstep(uFogN,uFogF,vFog);`+
        (shell?`float a=pow(1.-clamp(abs(dot(vN,vV)),0.,1.),3.)*uOp*.32;gl_FragColor=vec4(uC*(1.-fog),a);`:`float a=smoothstep(.55,.9,vR)*smoothstep(1.,.93,vR)*uOp;gl_FragColor=vec4(mix(uC,uFogC,fog),a*.55);`)+`
      #include <tonemapping_fragment>
      }`,transparent:true,depthWrite:false,side:shell?THREE.FrontSide:THREE.DoubleSide,blending:shell?THREE.AdditiveBlending:THREE.NormalBlending,polygonOffset:!shell,polygonOffsetFactor:-6,polygonOffsetUnits:-10});own.push(m);return m;}
    function shockwave(x,y,z,R,T,shell){let e=SWS.find(f=>!f.m.visible&&f.shell===shell);if(!e){if(SWS.length>=20)return;const m=new THREE.Mesh(shell?SW_SHELL:SW_RING,swMat(shell));m.frustumCulled=false;m.renderOrder=shell?6:3;scene.add(m);e={m,shell};SWS.push(e);}
      Object.assign(e,{x,y,z,R,T,t:0});e.m.visible=true;}
    // ---- the blast ----
    function blast(x,y,z,k,ground,bio){const sk=Math.sqrt(k),ns=Math.round((10+7*k)*(PERF?.6:1));
      for(let i=0;i<ns;i++){const a=Math.random()*6.283,el=.2+Math.random()*1.2,sp=(7+Math.random()*13)*sk;
        streak(STK.hot,x,y+.3*k,z,Math.cos(a)*Math.cos(el)*sp,Math.sin(el)*sp,Math.sin(a)*Math.cos(el)*sp,HOT[0],1,.05+.025*sk,.045,.5+Math.random()*.7,16,.6,{hot:1,bnc:.35});}
      if(k>=1.6){const ne=Math.round((6+5*k)*(PERF?.5:1));for(let i=0;i<ne;i++){const a=Math.random()*6.283,r=Math.random()*k*.8;
        streak(STK.hot,x+Math.cos(a)*r,y+(.6+Math.random()*1.4)*k,z+Math.sin(a)*r,(Math.random()-.5)*2.4,1.2+Math.random()*2.4,(Math.random()-.5)*2.4,HOT[1],.9,.045+.015*sk,.05,1.6+Math.random()*1.8,-.4,.5,{hot:.6,flk:1});}}
      if(ground){const pal=PAL[bio]||PAL.earth,nd=Math.round((12+9*k)*(PERF?.6:1));
        for(let i=0;i<nd;i++){const a=Math.random()*6.283,el=.6+Math.random()*.85,sp=(5+Math.random()*9)*sk,c=new THREE.Color(pal[1+(i%3)]).multiplyScalar(1.1+Math.random()*.3);
          streak(STK.dirt,x+(Math.random()-.5)*.4*k,y+.15,z+(Math.random()-.5)*.4*k,Math.cos(a)*Math.cos(el)*sp,Math.sin(el)*sp,Math.sin(a)*Math.cos(el)*sp,[c.r,c.g,c.b],.95,(.07+Math.random()*.1)*sk,.03,.8+Math.random()*.7,20,.25,{stick:1});}
        shockwave(x,y,z,(3.2+2.4*k)*sk,.42+.1*k,false);}
      if(k>=1.3){fireball(x,y,z,(.75+.42*k)*.9,.24+.05*k);
        if(k>=2.4)for(let i=0;i<2+(k>=3?1:0);i++){const a=Math.random()*6.283,r=.5*k;fireball(x+Math.cos(a)*r,y+.2*k,z+Math.sin(a)*r,(.4+.22*k)*.9,.22+.04*k,Math.cos(a)*k*.6,Math.sin(a)*k*.6);}}
      if(k>=2.2)shockwave(x,y+.6*k,z,(4+2.6*k)*sk,.3,true);}
    // ---- after-fires ----
    const AFT={},AF_LIVE=[],AF_FREE={},AF_CL=[],AF_CH=[],UP=new THREE.Vector3(),FW=new THREE.Vector3(),AF_GEO=new THREE.PlaneGeometry(1,1);let afBad=false,afGot=0;own.push(AF_GEO);
    for(const k in AFK){const L=new THREE.TextureLoader(),f=n=>{const t=L.load(base+'f'+k.slice(1)+'_'+n+'.webp',()=>afGot++,undefined,()=>afBad=true);own.push(t);return t;};AFT[k]={c:f('c'),e:f('e')};}
    function afMat(k){const t=AFT[k],m=new THREE.ShaderMaterial({uniforms:Object.assign({mc:{value:t.c},me:{value:t.e},uF:{value:0},uOp:{value:1},uGlow:{value:1},uPush:{value:0},uLight:{value:light}},fogU()),
      vertexShader:AF_VS,fragmentShader:AF_FS,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});own.push(m);return m;}
    function afFlame(k,x,y,z,S,T,delay){if(afBad||afGot<6||AF_LIVE.length>=(PERF?22:44))return null;let e=(AF_FREE[k]||[]).pop();
      if(!e){const m=new THREE.Mesh(AF_GEO,afMat(k));m.frustumCulled=false;m.renderOrder=4;scene.add(m);e={m,k};}
      Object.assign(e,{x,y,z,S,T,t:-(delay||0),ph:Math.random()*32,sp:.85+Math.random()*.3});e.m.visible=false;AF_LIVE.push(e);return e;}
    const CH_ROCK=[0,1,2,3].map(s=>{const g=new THREE.IcosahedronGeometry(.6,0),p=g.attributes.position;let r=s*9301+49297;const rnd=()=>(r=(r*9301+49297)%233280)/233280;
      for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)*(.7+rnd()*.6),p.getY(i)*(.6+rnd()*.5),p.getZ(i)*(.7+rnd()*.6));const n=g.toNonIndexed();n.computeVertexNormals();own.push(g,n);return n;});
    const CH_SHARD=(()=>{const g=new THREE.TetrahedronGeometry(.7,0);g.scale(1.3,.25,.9);const n=g.toNonIndexed();own.push(g,n);return n;})();
    const CHAR=new THREE.MeshLambertMaterial({color:0x1e1914,flatShading:true});own.push(CHAR);
    function afterFire(x,y,z,k,metal){const R=.6+k*.85,n=Math.max(2,Math.min(6,Math.round((1+k*.9)*(PERF?.6:1)))),cl={x,y,z,k,t:0,T:13,e:0,fl:[]};
      for(let i=0;i<n;i++){const a=Math.random()*6.283,r=R*(.25+.75*Math.sqrt(Math.random())),px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r,kind=i===0||Math.random()<.35+k*.08?'fp':'fq';
        const f=afFlame(kind,px,Math.max(0,hAt(px,pz)),pz,AFK[kind].size*(.7+Math.random()*.45)*(.85+k*.07),6+Math.random()*6,Math.random()*.5);if(f)cl.fl.push(f);}
      const nd=Math.min(4,Math.round((.6+k*.6)*(PERF?.5:1)));
      for(let i=0;i<nd;i++){if(AF_CH.length>=(PERF?8:20)){const q=AF_CH.shift();scene.remove(q.m);q.m.material.dispose();}
        const a=Math.random()*6.283,r=R*(.8+Math.random()*.6),px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r,s=(.22+Math.random()*.22)*(.8+k*.12),gy=Math.max(0,hAt(px,pz));
        const mat=CHAR.clone();mat.emissive=new THREE.Color(0xff5a1a);mat.emissiveIntensity=.9;
        const m=new THREE.Mesh(metal&&i%2?CH_SHARD:CH_ROCK[i%4],mat);m.scale.set(s*(1+Math.random()*.5),s*(.7+Math.random()*.4),s*(1+Math.random()*.5));m.rotation.set(Math.random()*6,Math.random()*6,Math.random()*6);
        m.position.set(px,gy+s*.3,pz);m.castShadow=true;scene.add(m);const T=6+Math.random()*6;
        const f=afFlame('fd',px,gy+s*.35,pz,AFK.fd.size*(.75+s*1.2),T,.15+Math.random()*.6);AF_CH.push({m,t:0,T});if(f)cl.fl.push(f);}
      if(cl.fl.length)AF_CL.push(cl);}
    function updFires(dt){if(!AF_LIVE.length&&!AF_CH.length&&!AF_CL.length)return;
      UP.set(0,1,0).applyQuaternion(camera.quaternion);FW.set(0,0,-1).applyQuaternion(camera.quaternion);const el=Math.max(.2,Math.asin(Math.min(1,-FW.y))),cot=Math.cos(el)/Math.sin(el);
      for(let i=AF_LIVE.length-1;i>=0;i--){const e=AF_LIVE[i];e.t+=dt;if(e.t<0)continue;
        if(e.t>=e.T){e.m.visible=false;AF_LIVE.splice(i,1);(AF_FREE[e.k]=AF_FREE[e.k]||[]).push(e);continue;}
        const K=AFK[e.k],kk=e.t/e.T,grow=Math.min(1,e.t/.45),die=kk>.62?Math.max(0,1-(kk-.62)/.38):1,sc=e.S*(.35+.65*grow)*(.4+.6*die),d=sc*(.5-K.v0);
        e.m.visible=true;e.m.scale.set(sc,sc,1);e.m.position.set(e.x+UP.x*d,e.y+UP.y*d,e.z+UP.z*d);e.m.quaternion.copy(camera.quaternion);
        const u=e.m.material.uniforms;u.uF.value=(e.ph+e.t*22*e.sp)%32;u.uOp.value=Math.min(1,grow*1.5)*Math.min(1,die*1.6);u.uGlow.value=(.55+.45*die)*(.92+Math.random()*.16);u.uPush.value=sc*(K.v0*Math.min(cot,3)+.06);}
      for(let i=AF_CL.length-1;i>=0;i--){const c=AF_CL[i];c.t+=dt;if(c.t>c.T){AF_CL.splice(i,1);continue;}
        const lit=c.fl.filter(f=>f.t>0&&f.t<f.T);if(!lit.length)continue;c.e+=dt*(1.6+c.k*.5);
        while(c.e>1){c.e--;const f=lit[(Math.random()*lit.length)|0];if(o.puff)o.puff(f.x+(Math.random()-.5)*.4,f.y+f.S*.7,f.z+(Math.random()-.5)*.4,0x2e2b27,.45+f.S*.22,2.6+Math.random());}
        if(o.flash&&Math.random()<dt*2.5)o.flash(c.x,c.y+1,c.z,0xff8a40,.7+c.k*.25,.25,8+c.k*3);}
      for(let i=AF_CH.length-1;i>=0;i--){const q=AF_CH[i];q.t+=dt;const kk=q.t/q.T;
        q.m.material.emissiveIntensity=kk<1?.25+.65*(1-kk)*(.8+Math.random()*.4):Math.max(0,.25*(1-(q.t-q.T)/3));
        if(q.t>q.T+6)q.m.position.y-=dt*.3;if(q.t>q.T+9){scene.remove(q.m);q.m.material.dispose();AF_CH.splice(i,1);}}}
    function update(dt){
      for(const e of FBS){if(!e.m.visible)continue;e.t+=dt;const k=e.t/e.T;if(k>=1){e.m.visible=false;continue;}
        const s=e.R*(.22+.78*(1-Math.exp(-e.t*13)));e.m.scale.setScalar(s);e.m.position.set(e.x+e.dx*k,e.y+s*.55+e.R*.5*k,e.z+e.dz*k);
        const u=e.m.material.uniforms;u.uT.value=e.t;u.uK.value=k;u.uOp.value=1-k*k;}
      for(const e of SWS){if(!e.m.visible)continue;e.t+=dt;const k=e.t/e.T;if(k>=1){e.m.visible=false;continue;}
        const s=e.R*(1-Math.pow(1-k,2.4));e.m.scale.setScalar(Math.max(.01,s));e.m.position.set(e.x,e.y+(e.shell?0:.12),e.z);e.m.material.uniforms.uOp.value=(1-k)*(1-k);}
      updStreaks(dt);updFires(dt);}
    function dispose(){for(const q of own)if(q&&q.dispose)q.dispose();for(const q of AF_CH)q.m.material.dispose();}
    return {blast,afterFire,fireball,shockwave,streak:(kind,...a)=>streak(STK[kind],...a),update,dispose,setWind:w=>{W=w;},PAL,HOT};}
  return {make};
})();


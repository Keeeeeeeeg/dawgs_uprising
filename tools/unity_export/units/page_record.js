// runs in the page: poses a skinned marine kit with the game's own skinTick under controlled situations and samples every bone
window.__recKit=function(kit,opt){const X=window.__RX;opt=opt||{};
  const R=X.ev;const SKIN_K=X.SKIN_K,US=X.UNIT_SCALE;
  // deterministic world: flat ground, our own clock, seeded randomness
  let CLK=1000;const pnow=performance.now.bind(performance);performance.now=()=>CLK*1000;
  let seed=12345;const mr=Math.random;Math.random=()=>((seed=(seed*16807)%2147483647)/2147483647);
  R('window.__sv={h:G.heightAt,ug:unitGround,pf:G.postFlag};G.heightAt=()=>0;unitGround=()=>0;G.postFlag=()=>null;0');
  const out={kit,bones:[],takes:{}};
  try{
  const defT=kit==='mg'||/_m$/.test(kit)?'mg':kit==='at'||/_a$/.test(kit)?'at':kit==='sniper'||kit==='spotter'?'sniper':'rifle';
  const u={id:300,type:kit,f:0,def:X.UTYPES[defT],x:0,z:0,ang:0,vx:0,vz:0,target:null,alive:true,deployed:false,deployT:0,man:null,role:(kit==='sniper'||kit==='spotter')?kit:undefined,hp:1,maxHp:1};
  const m=new THREE.Group();X.scene.add(m);const S=X.mkSkin(u,m);m.userData.sk=S;m.userData.skScale=1;
  const names=Object.keys(S.by);out.bones=names.map(n=>{const b=S.by[n];return [n,b.parent&&b.parent.isBone?b.parent.name:'',b.position.toArray(),b.quaternion.toArray()];});
  const hipW=S.rest.hips.y*US;out.hipW=hipW;out.restHipY=S.rest.hips.y;out.unitScale=US;
  const fixPV=()=>{S.pv={sp:1,amp:1,gap:1,hy:0,hp:0,br:2*Math.PI/3,ph:0,ac:0};};fixPV();
  const tg={x:30,z:0,alive:true,def:{armor:'inf'},id:999};
  const step=(dt)=>{m.position.set(u.x,0,u.z);m.rotation.y=-u.ang;X.camera.position.set(u.x+3,2.5,u.z+3);X.camera.updateMatrixWorld();X.skinTick(u,m,dt);};
  const sample=()=>{const f=[];for(const n of names){const b=S.by[n];f.push(b.position.x,b.position.y,b.position.z,b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w);}
    const mg=S.by.mag;f.push(mg?(mg.visible&&mg.scale.x>.5?1:0):1);return f;};
  const reset=(o)=>{u.vx=u.vz=0;u.target=null;u.deployed=false;u.deployT=0;u.waving=false;S.idle=null;S.idleT=1e9;S.knAt=1e9;S.still=0;S.knDur=0;S.rl=-1;S.hit=null;S.fl=0;S.kick=0;
    if(o&&o.aim){tg.x=u.x+30;tg.z=u.z;u.target=tg;}};
  const run=(T,dt,fn)=>{let t=0;while(t<T-1e-6){if(fn)fn(dt);u.x+=u.vx*dt;u.z+=u.vz*dt;if(u.target===tg){tg.x=u.x+30;}CLK+=dt;step(dt);t+=dt;}};
  const take=(name,N,dt,fn,meta)=>{const fr=[];for(let i=0;i<N;i++){if(fn)fn(dt,i);u.x+=u.vx*dt;u.z+=u.vz*dt;if(u.target===tg){tg.x=u.x+30;}CLK+=dt;step(dt);fr.push(sample());}
    out.takes[name]=Object.assign({dt,n:N,fr:fr.flat()},meta||{});};
  // settle standing
  reset();run(2,1/30);
  // --- idle loop: one breath (3 s)
  reset();run(1.5,1/30);take('Idle',90,1/30,null,{loop:true});
  // --- aiming, standing
  u.id=300;reset({aim:true});run(1.6,1/30);take('AimIdle',30,1/30,null,{loop:true});
  // reload while aiming
  S.rl=0;S.rT=2;take('Reload',60,1/30,null,{loop:false,len:2});
  // --- locomotion: exact cycles, the clock frozen (no wandering sweep)
  const gaits=[['Walk','walk forward',false],['Run','run forward',false],['Sprint','sprint forward',false],['AimWalk','walk crouching forward',true],['AimRun','run forward',true],['AimSprint','sprint forward',true]];
  for(const [nm,cn,aim] of gaits){const C=X.abClip(cn);if(!C)continue;const v=C.speed*hipW,st=C.c.stride*hipW,per=st/v,N=Math.max(12,Math.round(per*30)),dt=per/N;
    reset({aim});u.vx=v;const c0=CLK;run(2.5,1/30);/*settle*/run(per,per/N);
    // align to the cycle start (phase 0) so every gait starts on the same foot
    const ph=((S.lph%1)+1)%1;if(ph>1e-4)run((1-ph)*per,(1-ph)*per/Math.max(1,Math.round((1-ph)*N)));
    const fz=CLK;performance.now=()=>fz*1000;take(nm,N,dt,null,{loop:true,speed:v,stride:st});performance.now=()=>CLK*1000;}
  // --- kneel down / idle / up (resting) and aimed kneel
  reset();u.x=0;run(1,1/30);S.knV='rifle kneel idle';S.knPh=0;S.knAt=.01;S.still=1;S.knDur=1e9;take('KneelDown',36,1/30,null,{loop:false});
  {const C=X.abClip('rifle kneel idle')||X.abClip('idle crouching');const T=C?C.c.T:2;run(.5,1/30);const ph=((CLK+S.knPh)/T)%1;run((1-ph)*T,(1-ph)*T/Math.max(1,Math.round((1-ph)*T*30)));const N=Math.round(T*30);take('KneelIdle',N,T/N,null,{loop:true});}
  S.knAt=1e9;S.still=0;take('KneelUp',36,1/30,null,{loop:false});
  reset({aim:true});u.id=301;run(4.5,1/30);{const C=X.abClip('idle crouching aiming');const T=C?C.c.T:2;const ph=((CLK+(S.knPh||0))/T)%1;run((1-ph)*T,(1-ph)*T/Math.max(1,Math.round((1-ph)*T*30)));const N=Math.round(T*30);take('AimKneel',N,T/N,null,{loop:true,kneel:S.kn});}
  u.id=300;reset();run(2,1/30);
  // --- idle moves: the hand-keyed ones and the captured flavours
  for(const n in X.CLIPS){const c=X.CLIPS[n];if(!c.tags||!c.tags.includes('idle'))continue;reset();run(1,1/30);S.idle=n;S.it=0;S.idleT=c.T;const N=Math.round(c.T*30);take('idle_'+n,N,c.T/N,null,{loop:false});S.idle=null;}
  for(const nm of [...new Set(X.HITC.idle)]){const C=X.abClip(nm);if(!C)continue;reset();run(1,1/30);S.hit={C,t:0,kind:'idle',nm};const T=C.c.T,N=Math.round(T*30);take('flav_'+nm,N,T/N,null,{loop:false});S.hit=null;}
  // hit reactions (standing)
  for(const nm of X.HITC.stand){const C=X.abClip(nm);if(!C)continue;reset();run(1,1/30);S.hit={C,t:0,kind:'stand',nm};const T=C.c.T,N=Math.round(T*30);take('hit_'+nm,N,T/N,null,{loop:false});S.hit=null;}
  // the sniper team goes prone to shoot
  if(u.role){reset({aim:true});run(1,1/30);const D=X.UTYPES.sniper.deploy||1.1;u.deployed=true;u.deployT=D;const N=Math.round(D*30)+6;take('ProneDown',N,1/30,(dt)=>{u.deployT=Math.max(0,u.deployT-dt);},{loop:false});run(1,1/30);take('ProneAim',30,1/30,null,{loop:true});
    take('ProneUp',N,1/30,(dt,i)=>{if(i===0){u.deployed=false;u.deployT=D;}u.deployT=Math.max(0,u.deployT-dt);},{loop:false});}
  // the colours: waving
  if(kit==='flagb2'){reset();run(1,1/30);u.waving=true;run(1,1/30);const T=2*Math.PI/2.3,N=Math.round(T*30);take('Wave',N,T/N,null,{loop:true});u.waving=false;}
  // the gun bone's world muzzle (rest) for reference
  out.muz=S.muz.position.toArray();out.muzParent='gun';
  X.scene.remove(m);
  }finally{performance.now=pnow;Math.random=mr;R('G.heightAt=__sv.h;unitGround=__sv.ug;G.postFlag=__sv.pf;0');}
  return out;};

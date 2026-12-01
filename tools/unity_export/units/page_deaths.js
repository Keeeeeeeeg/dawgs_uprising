window.__recDeaths=function(kit){const X=window.__RX;const R=X.ev;
  let CLK=1000;const pnow=performance.now.bind(performance);performance.now=()=>CLK*1000;
  let seed=777;const mr=Math.random;Math.random=()=>((seed=(seed*16807)%2147483647)/2147483647);
  R('window.__sv={h:G.heightAt,ug:unitGround,pf:G.postFlag};G.heightAt=()=>0;unitGround=()=>0;G.postFlag=()=>null;0');
  const out={kit,takes:{}};
  try{const names=['death from the front','death from front headshot','standing death backward 01','flying back death','rifle death','death from the back','death from back headshot','walking to dying','standing react death left','death from right','death crouching headshot front'];
   for(const nm of names){const C=X.abClip(nm);if(!C)continue;
    const defT=kit==='mg'?'mg':kit==='at'?'at':kit==='sniper'||kit==='spotter'?'sniper':'rifle';
    const u={id:300,type:kit,f:0,def:X.UTYPES[defT],x:0,z:0,ang:0,vx:0,vz:0,target:null,alive:true,deployed:false,deployT:0,man:null,hp:1,maxHp:1};
    const m=new THREE.Group();X.scene.add(m);const S=X.mkSkin(u,m);m.userData.sk=S;m.userData.skScale=1;S.pv={sp:1,amp:1,gap:1,hy:0,hp:0,br:2.09,ph:0,ac:0};S.idleT=1e9;S.knAt=1e9;
    const by=S.by,bn=Object.keys(by);
    for(let i=0;i<45;i++){CLK+=1/30;X.camera.position.set(3,2.5,3);X.skinTick(u,m,1/30);}
    const b={g:m,m,t:0,sk:{S,kind:'back'},mc:{C,mir:false,vr:'limp',ov:null},gunAx:null};if(S.cq)S.cqOn=false;
    const T=C.c.T,N=Math.round(T*30)+20,fr=[];
    for(let i=0;i<N;i++){b.t=Math.min(T,i/30);CLK+=1/30;try{X.mcDieTick(b);}catch(e){out.err=String(e);}
      const f=[];for(const n of bn){const q=by[n];f.push(q.position.x,q.position.y,q.position.z,q.quaternion.x,q.quaternion.y,q.quaternion.z,q.quaternion.w);}f.push(1);fr.push(f);}
    out.takes['death_'+nm]={dt:1/30,n:N,fr:fr.flat(),loop:false};out.bones=bn;X.scene.remove(m);}
  }finally{performance.now=pnow;Math.random=mr;R('G.heightAt=__sv.h;unitGround=__sv.ug;G.postFlag=__sv.pf;0');}
  return out;};

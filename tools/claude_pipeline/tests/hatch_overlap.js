const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
  for(const map of process.argv.slice(3)){
  const p = await b.newPage({ viewport: { width: 640, height: 400 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__noRender=true; });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort()); await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 });
  await p.evaluate(m=>window.bootWithT({map:m,mode:'ffa',fog:false,ai:[{p:0,team:0}],devtest:true,noStartZones:true,passiveAI:true,easyAI:true,_shown:true}),map);
  await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 400000 });
  console.log(map,await p.evaluate(()=>{const G=window.game._G(),out=[];let n=0;
    const rect=(s,k)=>{const W=6.3*k*3.4/2.96/2,D=4.9*k*3.4/2.96/2,a=-s.ang-Math.PI/2,c=Math.cos(a),sn=Math.sin(a);return {x:s.x,z:s.z,W,D,c,sn};};
    // distance from point to rectangle (rotated by rotation.y=a: local x -> world (cos a, -sin a))
    const dpt=(R,x,z)=>{const dx=x-R.x,dz=z-R.z,lx=dx*R.c-dz*R.sn,lz=dx*R.sn+dz*R.c;return Math.hypot(Math.max(0,Math.abs(lx)-R.W),Math.max(0,Math.abs(lz)-R.D));};
    for(const z of G.zones){if(z.farm||!z.wall)continue;const S=G.milSlots(z);if(!S.length)continue;const Rs=S.map(s=>rect(s,s.compact?.78:1));n+=S.length;
      const h=G.hatchSpot(z);Rs.forEach((R,i)=>{const d=dpt(R,h.x,h.z);if(d<3.0)out.push(`${z.name}(${z.type}) slot${i} ${S[i].type}: deploy hatch ${d.toFixed(1)} m from frame`);
        if(z.type==='fortress'){const w=G.fortW(z,G.FORT_LAYOUT.pad.x,G.FORT_LAYOUT.pad.z);const d2=dpt(R,w.x,w.z);if(d2<6)out.push(`${z.name} slot${i}: pad centre ${d2.toFixed(1)}`);
          for(const q of G.FORT_LAYOUT.pits){const w2=G.fortW(z,q[0],q[1]);const d3=dpt(R,w2.x,w2.z);if(d3<3)out.push(`${z.name} slot${i}: pit gun ${d3.toFixed(1)}`);}}
        if(z.silo||G.siloSpot){try{const sp=G.siloSpot(z);if(sp){const d4=dpt(R,sp.x,sp.z);if(d4<2.5)out.push(`${z.name}(${z.type}) slot${i}: silo ${d4.toFixed(1)}`);}}catch(e){}}
        Rs.forEach((R2,j)=>{if(j<=i)return;const d5=Math.hypot(R.x-R2.x,R.z-R2.z);if(d5<R.W+R2.W+.5&&d5<R.D+R2.D+.5)out.push(`${z.name} slots ${i}/${j} ${d5.toFixed(1)} apart`);});
        // cells blocked by walls/blocks inside the frame
        let bad=0;for(let u=-1;u<=1;u+=.25)for(let v=-1;v<=1;v+=.25){const lx=u*R.W,lz=v*R.D,x=R.x+lx*R.c+lz*R.sn,zz=R.z-lx*R.sn+lz*R.c;if(!G.passable(x,zz)&&!z.plots.some(p=>p.inBase&&Math.hypot(p.x-R.x,p.z-R.z)<1))bad++;}
        if(bad)out.push(`${z.name}(${z.type}) slot${i} ${S[i].type}: ${bad}/81 frame points on blocked ground`);});}
    return n+' hatches\n'+out.join('\n');}));
  await p.close();}
  await b.close(); })();

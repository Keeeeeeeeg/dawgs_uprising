// node record_facs.js <out.json>: the web game's base buildings as the Unity port draws them (27.29): every facility type at
// every level, exactly as the renderer builds a finished one (refreshPlotVis on a test plot), baked to vertex-coloured triangle
// soups in the building's own frame (its place and facing taken off, its scale kept), already in Unity's axes (x, y, -z),
// with the team-coloured parts apart so Unity can tint them per army. Plus the foundation slab and each kit's height off the
// plot (yOff) and how its facing follows the plot (angOff: web rotation.y = -(plot.ang + angOff)).
const fs = require('fs'), boot = require('./boot');
(async () => {
  const out = process.argv[2] || 'facs.json';
  const { b, p, srv } = await boot('twinvalleys', 1);
  const R = await p.evaluate(() => window.game._ev(`(()=>{
    const res={kits:[],plate:null,errs:[]};
    const tex={};   // texture colour lookups (canvas pixels) for textured materials
    const texRGB=(t,u,v)=>{if(!t||!t.image)return null;let e=tex[t.uuid];
      if(!e){try{const im=t.image,w=im.width||im.videoWidth,h=im.height||im.videoHeight;if(!w||!h)return null;const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(im,0,0);e=tex[t.uuid]={w,h,d:x.getImageData(0,0,w,h).data};}catch(err){tex[t.uuid]=e={bad:1};}}
      if(e.bad)return null;u=((u*(t.repeat?t.repeat.x:1)+(t.offset?t.offset.x:0))%1+1)%1;v=((v*(t.repeat?t.repeat.y:1)+(t.offset?t.offset.y:0))%1+1)%1;
      const i=Math.min(e.w-1,Math.floor(u*e.w)),j=Math.min(e.h-1,Math.floor((t.flipY===false?v:1-v)*e.h)),k=(j*e.w+i)*4;return [e.d[k]/255,e.d[k+1]/255,e.d[k+2]/255];};
    const lin=c=>c;   // colours stay as the renderer's material colours
    // bake every visible mesh under root into the root's frame (its position and turn taken off, its scale kept)
    function bake(root,teamMat){root.updateMatrixWorld(true);
      const inv=new THREE.Matrix4().compose(root.position,new THREE.Quaternion().setFromEuler(new THREE.Euler(0,root.rotation.y,0)),new THREE.Vector3(1,1,1)).invert();
      const body={pos:[],col:[]},team={pos:[],col:[]},v=new THREE.Vector3(),M=new THREE.Matrix4();
      root.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)return;let vis=true;for(let q=o;q;q=q.parent){if(!q.visible){vis=false;break;}if(q===root)break;}if(!vis)return;
        const mats=Array.isArray(o.material)?o.material:[o.material];const m0=mats[0];if(!m0||m0.transparent&&m0.opacity<.5||m0.blending===THREE.AdditiveBlending)return;
        const gm=o.geometry,P=gm.attributes.position,C=gm.attributes.color,U=gm.attributes.uv,idx=gm.index,n=idx?idx.count:P.count;
        M.multiplyMatrices(inv,o.matrixWorld);const flip=M.determinant()<0;
        const isTeam=m0===teamMat,dst=isTeam?team:body,mc=m0.color||new THREE.Color(1,1,1),vc=!!m0.vertexColors&&C,map=m0.map;
        for(let t=0;t<n;t+=3){const tri=flip?[0,2,1]:[0,1,2];
          for(const s of tri){const vi=idx?idx.getX(t+s):t+s;v.fromBufferAttribute(P,vi).applyMatrix4(M);
            dst.pos.push(+v.x.toFixed(3),+v.y.toFixed(3),+(-v.z).toFixed(3));
            let r=mc.r,g=mc.g,bb=mc.b;if(vc){r*=C.getX(vi);g*=C.getY(vi);bb*=C.getZ(vi);}
            if(map&&U){const tc=texRGB(map,U.getX(vi),U.getY(vi));if(tc){r*=tc[0];g*=tc[1];bb*=tc[2];}}
            dst.col.push(+r.toFixed(3),+g.toFixed(3),+bb.toFixed(3));}}
      });
      // Unity's winding: (x,y,-z) mirrors, so swap each triangle's last two corners
      for(const d of [body,team])for(let i=0;i<d.pos.length;i+=9){for(let k=0;k<3;k++){const a=i+3+k,c=i+6+k;[d.pos[a],d.pos[c]]=[d.pos[c],d.pos[a]];[d.col[a],d.col[c]]=[d.col[c],d.col[a]];}}
      return {body,team};}
    const z=G.zones.find(q=>q.type==='hq'&&q.owner===0),ab=G.zones.find(q=>q.type==='airbase');
    const FAC=G.FACILITIES;let k=0;
    for(const type of Object.keys(FAC)){if(type==='dockyard')continue;const maxL=type==='aa'?3:2;
      for(let level=1;level<=maxL;level++){
        try{
          let zz=z,p;
          if(type==='hangar'){zz=ab;const h=ab.plots.find(q=>q.fac&&q.fac.type==='hangar');p={i:90000+k,x:h.x,z:h.z,y:h.y,ang:h.ang,kind:'mil',staticHangar:true,hangarB:h.hangarB,zone:zz.id,fac:null};}
          else{const a=.7+k*.37,R=zz.r+14;p={i:90000+k,x:zz.x+Math.cos(a)*R,z:zz.z+Math.sin(a)*R,y:0,ang:a,kind:FAC[type].slot,zone:zz.id,fac:null};p.y=G.heightAt(p.x,p.z);}
          p.fac={type,level,state:'ready',t:0,T:1,prodT:9,prodI:0,pstate:'idle',unit:null};zz.plots.push(p);k++;
          refreshPlotVis(zz,p);const v=plotVis[zz.id][p.i];
          const tm=zoneVis[zz.id].beaconMat,root=v.fac;
          const rec={type,level,yOff:0,angOff:0,body:null,team:null,plate:!!(v.plate&&v.plate.visible),empty:!root};
          if(root){const bk=bake(root,tm);rec.body=bk.body;rec.team=bk.team;rec.yOff=+(root.position.y-(type==='hangar'?zz.y:p.y)).toFixed(3);
            rec.angOff=+(-root.rotation.y-(type==='hangar'?(zz.gate||0):p.ang)).toFixed(4);rec.scale=[+root.scale.x.toFixed(4),+root.scale.y.toFixed(4),+root.scale.z.toFixed(4)];}
          if(!res.plate&&v.plate){const pl=v.plate;const bk=bake(pl,null);res.plate=bk.body;res.plateYOff=+(pl.position.y-p.y).toFixed(3);}
          res.kits.push(rec);
          for(const kk of ['fac','scaf','plate','hi'])if(v[kk])scene.remove(v[kk]);delete plotVis[zz.id][p.i];zz.plots.splice(zz.plots.indexOf(p),1);
        }catch(e){res.errs.push(type+level+': '+(e.stack||e));}
      }}
    res.FND_H=FND_H;res.PLOT_SCALE=PLOT_SCALE;res.STRUCT_KY=STRUCT_KY;
    return JSON.stringify(res);})()`));
  fs.writeFileSync(out, R);
  const r = JSON.parse(R);
  console.log('kits', r.kits.map(k => `${k.type}${k.level}:${k.body ? k.body.pos.length / 9 : 0}+${k.team ? k.team.pos.length / 9 : 0}${k.empty ? '(empty)' : ''} y${k.yOff} a${k.angOff}`).join(' '), '| plate', r.plate ? r.plate.pos.length / 9 : 0, '| errs', r.errs);
  await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });

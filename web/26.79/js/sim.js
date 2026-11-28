// ================= SIMULATION CORE (no DOM / no THREE) =================
const SIM = (function () {
'use strict';

// ---------- RNG / noise ----------
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function makeNoise(seed){
  const r=mulberry32(seed),N=256,P=new Float32Array(N*N);
  for(let i=0;i<N*N;i++)P[i]=r();
  const g=(x,y)=>P[(x&255)*N+(y&255)];
  return (x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi;
    const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
    const a=g(xi,yi),b=g(xi+1,yi),c=g(xi,yi+1),d=g(xi+1,yi+1);
    return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;};
}
function fbm(n,x,y,o){o=o||4;let s=0,a=0.5,f=1,t=0;for(let i=0;i<o;i++){s+=n(x*f,y*f)*a;t+=a;a*=0.5;f*=2.03;}return s/t;}
function segDist(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az;let t=((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz);t=Math.max(0,Math.min(1,t));return Math.hypot(px-(ax+dx*t),pz-(az+dz*t));}
function smooth(e0,e1,x){const t=Math.max(0,Math.min(1,(x-e0)/(e1-e0)));return t*t*(3-2*t);}

// ---------- Data ----------
const REBEL_FACTION={name:'Rebels',short:'Rebels',flag:'rebel',div:1,color:0x8c8672,css:'#cfc7a6',rebel:true,blurb:'Guns, grievances and somebody else\'s money.',comp:{},prefer:{}};   // (v25.26) Grand Strategy
const HORDE_FACTION={name:'The Mange',short:'Mange',flag:'mange',div:1,color:0x2f9c90,css:'#63dccb',horde:true,blurb:'It fell out of the sky. It gets up again.',comp:{},prefer:{}};
const PLAYER_FACTION={name:'Free Militia',short:'Militia',flag:'dawgs',div:1,color:0x4f9a2c,css:'#7cc94f',player:true,
  blurb:'You. Green flashes on olive kit. Stubborn.'};
// v23.92: four rival armies, all hunting the Dawgs (Crimson Legion, Sunskull Dynasty (was Ash Battalion), Iron Covenant, Wreckwerk Gauges). Maps with more armies
// field their 2nd, 3rd and 4th divisions: the same doctrine and flag (with a numeral), in a lighter or darker shade of the colour.
const AI_BASE=[
  // prefer: how much more this army wants to take a base of that type (port = any Port base)
  {name:'Crimson Legion',flag:'legion',div:1,short:'Legion',color:0xa8382c,css:'#e8705f',blurb:'Red shock troops. Heavy tanks and gunships. Storms Fortresses.',
    comp:{rifle:.28,mg:.16,at:.10,tech:.04,ltank:.04,mtank:.08,htank:.14,spg:.04,how:.04,heli:.08,boat:.02,monitor:.02,qaa:0.02,flak:.03,sam:.03,air:.24,intc:.10,cas:.40,bomb:.50},
    prefer:{fortress:1.8,hq:1.3}},
  {name:'Worshippers of the Tribal Skull',flag:'ash',div:1,short:'The Tribal Skull',color:0xb8861c,css:'#e6b54a',blurb:'Desert tribes of the god-king Ra, who wear the skulls of their enemies under masks of beaten gold. His foremost general, Vincent, leads the host. They take captives alive for the rites beneath the pyramids, and none of them come back. Heavy armour first, questions never. Storms HQs.',
    comp:{rifle:.24,mg:.14,at:.10,tech:.02,ltank:.06,mtank:.14,htank:.14,spg:.04,how:.03,heli:.04,boat:.02,monitor:.02,qaa:0.02,flak:.03,sam:.02,air:.12,intc:.20,cas:.50,bomb:.30},
    prefer:{hq:1.6,fortress:1.3}},
  {name:'Iron Covenant',flag:'covenant',div:1,short:'Covenant',color:0x6a2c96,css:'#b27be6',blurb:'Violet fanatics who worship the Mange. They preach that the Fallen Star is a god come down to scour the world clean, walk into its crater to be taken, and make war to feed everyone else to it. Rocket teams and howitzers. Goes for Fortresses.',
    comp:{rifle:.30,mg:.14,at:.22,tech:.04,ltank:.04,mtank:.06,htank:.04,spg:.04,how:.08,heli:.02,boat:.02,monitor:.01,qaa:0.03,flak:.03,sam:.03,air:.10,intc:.40,cas:.40,bomb:.20},
    prefer:{fortress:1.5}},
  {name:'The Ear Gaugers',flag:'storm',div:1,short:'Ear Gaugers',color:0x2a3a8a,css:'#5a6ed0',blurb:'Motor-cult wreckers of the Bavarian works, every one wearing ear gauges you could pass a fist through. They worship the straight-six, paint the twin grille on every hull and drive like they want to die: half their losses are their own crashes. Paratroops, helicopters and fighters everywhere. Hunts Airbases.',
    comp:{rifle:.30,mg:.14,at:.14,tech:.06,ltank:.04,mtank:.06,htank:.02,spg:.03,how:.03,heli:.10,boat:.02,monitor:.01,qaa:0.04,flak:.02,sam:.05,air:.22,intc:.60,cas:.30,bomb:.10},
    prefer:{airbase:1.7}},
];
const AI_POOL=AI_BASE.slice();
{const ROM=['','','II','III','IV'],SH=[0,0,.3,-.32,.52],shade=(c,k)=>{const r=c>>16&255,g=c>>8&255,b=c&255,m=x=>Math.max(0,Math.min(255,Math.round(k>0?x+(255-x)*k:x*(1+k))));return (m(r)<<16)|(m(g)<<8)|m(b);};
  for(let d=2;d<=4;d++)for(const b of AI_BASE){const col=shade(b.color,SH[d]);AI_POOL.push(Object.assign({},b,{name:b.name+' '+ROM[d],short:b.short+' '+ROM[d],div:d,color:col,css:'#'+shade(parseInt(b.css.slice(1),16),SH[d]).toString(16).padStart(6,'0')}));}}
// (v25.23) Grand Strategy civilizations beyond the four rival armies: the Dawgs as an AI civ, and three new nations. Appended at
// the end of the pool so every existing index (skirmish, Rush, lobbies) is unchanged.
const CIV_EXTRA=[
  {name:'Free Militia',flag:'dawgs',div:1,short:'Militia',color:0x4f9a2c,css:'#7cc94f',civOnly:true,blurb:'Friends who would not kneel. Every Dawg is a wall, and every town they hold is home.',
    comp:{rifle:.32,mg:.16,at:.14,tech:.06,ltank:.06,mtank:.08,htank:.04,spg:.04,how:.04,heli:.04,boat:.02,monitor:.01,qaa:.02,flak:.03,sam:.02,air:.14,intc:.35,cas:.35,bomb:.30},prefer:{town:1.3}},
  {name:'The Tidewater Compact',flag:'tide',div:1,short:'Tidewater',color:0x1a8fb0,css:'#4cc3e0',civOnly:true,blurb:'A republic of harbour guilds and convoy captains. Their fleets carry half the world\'s trade, and they would rather buy a war than fight one.',
    comp:{rifle:.30,mg:.14,at:.14,tech:.06,ltank:.04,mtank:.06,htank:.02,spg:.03,how:.03,heli:.04,boat:.10,monitor:.05,qaa:.03,flak:.03,sam:.02,air:.10,intc:.45,cas:.35,bomb:.20},prefer:{town:1.4,port:1.8}},
  {name:'Free Cantons of Highmark',flag:'canton',div:1,short:'Highmark',color:0xc4621c,css:'#ee8a46',civOnly:true,blurb:'A league of mountain cantons that vote on everything, sign treaties with anyone, and have never lost a fortress they meant to keep.',
    comp:{rifle:.34,mg:.20,at:.16,tech:.04,ltank:.04,mtank:.06,htank:.02,spg:.05,how:.06,heli:.02,boat:.02,monitor:.01,qaa:.03,flak:.04,sam:.03,air:.08,intc:.50,cas:.30,bomb:.20},prefer:{fortress:1.6}},
  {name:'The Lumen Academy',flag:'lumen',div:1,short:'Lumen',color:0x8e9cb0,css:'#c8d4e4',civOnly:true,blurb:'A technocracy run by its faculty. Every citizen sits an exam, every rifle has a serial number, and every war is an experiment.',
    comp:{rifle:.28,mg:.14,at:.16,tech:.04,ltank:.04,mtank:.08,htank:.04,spg:.04,how:.04,heli:.06,boat:.02,monitor:.01,qaa:.03,flak:.03,sam:.05,air:.20,intc:.50,cas:.30,bomb:.20},prefer:{airbase:1.5,town:1.2}}];
for(const c of CIV_EXTRA)AI_POOL.push(c);
for(const p of AI_POOL)if(p.comp&&p.comp.sniper==null)p.comp.sniper=+Math.min(.07,.02+(p.comp.rifle||0)*.12).toFixed(3);   // v23.75: snipers
for(const p of AI_POOL)if(p.comp&&p.comp.flagb==null)p.comp.flagb=.04;   // v23.96: a flag bearer or two with each army
const FACTIONS=[PLAYER_FACTION].concat(AI_POOL);
// =====================================================================
//  BALANCE TABLE: every gameplay number lives here. Edit freely.
//  speed in world units/second · range in world units · rof = seconds between shots
//  build = seconds a facility needs to produce one · acc = hit chance (0-1)
// =====================================================================
// Fortress layout in the model's own frame (gate along +x, keep at -x; y up), shared by the sim and the renderer.
// scale = world units per model unit. Walls: slots on the wall walks where infantry stand, reached up a route
// (ramp or stairs, listed from the courtyard foot to the wall). Pits: armoured revetments in the courtyard for artillery.
// HQ and Fortress walls, towers and keeps are drawn 30% taller than their models (21.3 rescale); wall-walk heights scale with them
const WALL_KY=1.3,FORT_KY=1.44;   // Fortress walls stand taller than the HQ's: +20% in v23.68, another +20% in v23.69
const wallKY=z=>WALL_KY*(z&&z.type==='fortress'?FORT_KY:1);
// Fortress walls 15% thinner: in the model's octagon frame (ap = inner face, t = wall thickness) everything between the inner and
// outer faces is pulled in toward the inner face, and anything outside the walls moves in by the same amount, so nothing floats
const FORT_THIN={ap:9.576,t:2.261,k:.85/1.3};   // thinner in the model by the same 1.3 the footprint grew, so the walls stay as thin as in v23.68
function fortThin(P,i,sc){const x=P[i]/sc,z=P[i+2]/sc,ax=Math.abs(x),az=Math.abs(z),od=Math.max(ax,az,(ax+az)*.70711),T=FORT_THIN;if(od<=T.ap||od<1e-6)return;
  const nd=od<=T.ap+T.t?T.ap+(od-T.ap)*T.k:od-T.t*(1-T.k),f=nd/od;P[i]=Math.round(x*f*sc);P[i+2]=Math.round(z*f*sc);}
const fortThinPt=(a,b,k)=>{k=k||1;const P=[a/k,0,b/k];fortThin(P,0,1);return [P[0]*k,P[2]*k];};
// k: the Fortress is drawn 1.2x its model across (v23.67); these positions are in model units and fortW / manAt scale them
// (v25.6) the Fortress rebuilt (Blender scene DU_Fort2, file fort2.blend), in model units at the walls' thin size (no further thinning):
// the walk round the top of the walls (loop, walkY), the six courtyard tower doors troops go up through (routes R<i>: the door at the foot,
// then the walk inside the tower; no stairs), the snap positions along the walk (walls: one every 1.2 m between the towers and over the
// gate), two gun pits, the helipad and the vehicle bay
const FORT_LAYOUT={k:1.56,ky:1,bay:{x:-4.05},courtX:1.3,gateOut:14,pad:{x:0,z:-7.35},v2:true,
  loop:[[10.148, 4.203], [4.203, 10.148], [-4.203, 10.148], [-10.148, 4.203], [-10.148, -4.203], [-4.203, -10.148], [4.203, -10.148], [10.148, -4.203]],walkY:2.4,
  routes:{"R0": [[7.964, 0, 3.299], [10.148, 2.4, 4.203]], "R1": [[3.299, 0, 7.964], [4.203, 2.4, 10.148]], "R2": [[-3.299, 0, 7.964], [-4.203, 2.4, 10.148]], "R5": [[-3.299, 0, -7.964], [-4.203, 2.4, -10.148]], "R6": [[3.299, 0, -7.964], [4.203, 2.4, -10.148]], "R7": [[7.964, 0, -3.299], [10.148, 2.4, -4.203]]},
  walls:[[8.732,2.4,5.619,null,"t"],[8.213,2.4,6.138,null,"h"],[7.694,2.4,6.657,null,"t"],[6.657,2.4,7.694,null,"h"],[6.138,2.4,8.213,null,"t"],[5.619,2.4,8.732,null,"h"],[2.2,2.4,10.148,null,"t"],[1.466,2.4,10.148,null,"h"],[0.734,2.4,10.148,null,"t"],[0.0,2.4,10.148,null,"h"],[-0.734,2.4,10.148,null,"t"],[-1.466,2.4,10.148,null,"h"],[-2.2,2.4,10.148,null,"t"],[-5.619,2.4,8.732,null,"h"],[-6.138,2.4,8.213,null,"t"],[-6.657,2.4,7.694,null,"h"],[-7.694,2.4,6.657,null,"t"],[-8.213,2.4,6.138,null,"h"],[-8.732,2.4,5.619,null,"t"],[-10.148,2.4,2.2,null,"h"],[-10.148,2.4,1.466,null,"t"],[-10.148,2.4,0.734,null,"h"],[-10.148,2.4,0.0,null,"t"],[-10.148,2.4,-0.734,null,"h"],[-10.148,2.4,-1.466,null,"t"],[-10.148,2.4,-2.2,null,"h"],[-8.732,2.4,-5.619,null,"t"],[-8.213,2.4,-6.138,null,"h"],[-7.694,2.4,-6.657,null,"t"],[-6.657,2.4,-7.694,null,"h"],[-6.138,2.4,-8.213,null,"t"],[-5.619,2.4,-8.732,null,"h"],[-2.2,2.4,-10.148,null,"t"],[-1.466,2.4,-10.148,null,"h"],[-0.734,2.4,-10.148,null,"t"],[-0.0,2.4,-10.148,null,"h"],[0.734,2.4,-10.148,null,"t"],[1.466,2.4,-10.148,null,"h"],[2.2,2.4,-10.148,null,"t"],[5.619,2.4,-8.732,null,"h"],[6.138,2.4,-8.213,null,"t"],[6.657,2.4,-7.694,null,"h"],[7.694,2.4,-6.657,null,"t"],[8.213,2.4,-6.138,null,"h"],[8.732,2.4,-5.619,null,"t"],[10.148,2.4,-2.2,null,"s"],[10.148,2.4,-1.466,null,"s"],[10.148,2.4,-0.734,null,"s"],[10.148,2.4,0.734,null,"s"],[10.148,2.4,1.466,null,"s"],[10.148,2.4,2.2,null,"s"]],
  pits:[[4.4,4.8],[4.4,-4.8]],noPitMan:true};
// HQ wall walk (same frame): a rectangle round all four walls; stairs inside the front wall either side of the gate and on each side wall
// (v25.9) the HQ rebuilt as a firebase (Blender scene DU_HQ2, hq2.blend): the walk loop, its four corner towers' courtyard doors (routes R<i>),
// 66 wall spots in loop order (front, +z side, back, -z side) and no gun pits
const HQ_LAYOUT={v2:true,k:1,loop:[[12.09, 15.0], [-12.09, 15.0], [-12.09, -15.0], [12.09, -15.0]],walkY:2.91,
  routes:{"R0": [[8.458, 0, 11.368], [12.09, 2.91, 15.0]], "R1": [[8.458, 0, -11.368], [12.09, 2.91, -15.0]], "R2": [[-8.458, 0, 11.368], [-12.09, 2.91, 15.0]], "R3": [[-8.458, 0, -11.368], [-12.09, 2.91, -15.0]]},
  walls:[[12.09,2.91,-11.6,null,"t"],[12.09,2.91,-10.379,null,"h"],[12.09,2.91,-9.158,null,"t"],[12.09,2.91,-6.716,null,"h"],[12.09,2.91,-5.495,null,"t"],[12.09,2.91,-4.274,null,"h"],[12.09,2.91,-3.053,null,"t"],[12.09,2.91,-1.832,null,"s"],[12.09,2.91,-0.611,null,"s"],[12.09,2.91,0.611,null,"s"],[12.09,2.91,1.832,null,"s"],[12.09,2.91,3.053,null,"h"],[12.09,2.91,4.274,null,"t"],[12.09,2.91,5.495,null,"h"],[12.09,2.91,6.716,null,"t"],[12.09,2.91,9.158,null,"h"],[12.09,2.91,10.379,null,"t"],[12.09,2.91,11.6,null,"h"],[8.7,2.91,15.0,null,"h"],[7.457,2.91,15.0,null,"t"],[6.214,2.91,15.0,null,"h"],[4.971,2.91,15.0,null,"t"],[3.729,2.91,15.0,null,"h"],[2.486,2.91,15.0,null,"t"],[1.243,2.91,15.0,null,"h"],[0.0,2.91,15.0,null,"t"],[-1.243,2.91,15.0,null,"h"],[-2.486,2.91,15.0,null,"t"],[-3.729,2.91,15.0,null,"h"],[-4.971,2.91,15.0,null,"t"],[-7.457,2.91,15.0,null,"h"],[-8.7,2.91,15.0,null,"t"],[-12.09,2.91,11.6,null,"h"],[-12.09,2.91,10.379,null,"t"],[-12.09,2.91,9.158,null,"h"],[-12.09,2.91,7.937,null,"t"],[-12.09,2.91,6.716,null,"h"],[-12.09,2.91,5.495,null,"t"],[-12.09,2.91,4.274,null,"h"],[-12.09,2.91,3.053,null,"t"],[-12.09,2.91,1.832,null,"h"],[-12.09,2.91,0.611,null,"t"],[-12.09,2.91,-0.611,null,"h"],[-12.09,2.91,-1.832,null,"t"],[-12.09,2.91,-3.053,null,"h"],[-12.09,2.91,-4.274,null,"t"],[-12.09,2.91,-5.495,null,"h"],[-12.09,2.91,-6.716,null,"t"],[-12.09,2.91,-7.937,null,"h"],[-12.09,2.91,-9.158,null,"t"],[-12.09,2.91,-10.379,null,"h"],[-12.09,2.91,-11.6,null,"t"],[-8.7,2.91,-15.0,null,"t"],[-7.457,2.91,-15.0,null,"h"],[-6.214,2.91,-15.0,null,"t"],[-4.971,2.91,-15.0,null,"h"],[-3.729,2.91,-15.0,null,"t"],[-2.486,2.91,-15.0,null,"h"],[-1.243,2.91,-15.0,null,"t"],[0.0,2.91,-15.0,null,"h"],[1.243,2.91,-15.0,null,"t"],[2.486,2.91,-15.0,null,"h"],[4.971,2.91,-15.0,null,"t"],[6.214,2.91,-15.0,null,"h"],[7.457,2.91,-15.0,null,"t"],[8.7,2.91,-15.0,null,"h"]],pits:[]};
const BALANCE={
  units:{
  // key      name               hot  cost  mp   hp    speed range minR  dmg  rof   acc  splash weapon        armor  build  extra
    // supply trains (sector maps): run a sector's railway loop for the army holding the whole sector. static: no orders, they
    // follow the rails. The armed one carries gun wagons (the Train guns upgrade).
    train:  {name:'Supply Train',  hot:'', cost:0,  mp:0,hp:1500,speed:6.5, range:0, minR:0, dmg:0,  rof:1,   acc:0,  splash:0,  weapon:'bullet',    armor:'hvy', build:0, static:true, rail:true, noRecruit:true, arm:20, minShare:0.08},
    traing: {name:'Armoured Train',hot:'', cost:0,  mp:0,hp:1500,speed:6.5, range:26,minR:0, dmg:5,  rof:.2,  acc:.6, splash:0,  weapon:'hmg',       armor:'hvy', build:0, static:true, rail:true, noRecruit:true, volley:2, arm:20, minShare:0.08},
    // aircraft carrier: the flagship of a carrier battle (see `carrier` below). guns = targets engaged per volley
    // carrier battle subsystems (v23.32): static parts of the giant carrier. hp comes from carrier.sys (scaled per team).
    cvreactor:{name:'Reactor',        hot:'',cost:400,mp:0,hp:9000,speed:0,range:0,minR:0,dmg:0,rof:9,acc:0,splash:0,weapon:'bullet',armor:'struct',build:0,static:true,noRecruit:true,struct:true,cvsys:'reactor',arm:10,rad:9},
    cvshield: {name:'Shield Generator',hot:'',cost:300,mp:0,hp:2600,speed:0,range:0,minR:0,dmg:0,rof:9,acc:0,splash:0,weapon:'bullet',armor:'struct',build:0,static:true,noRecruit:true,struct:true,cvsys:'shield',arm:6,rad:6},
    cvengine: {name:'Engine',         hot:'',cost:250,mp:0,hp:2200,speed:0,range:0,minR:0,dmg:0,rof:9,acc:0,splash:0,weapon:'bullet',armor:'struct',build:0,static:true,noRecruit:true,struct:true,cvsys:'engine',arm:6,rad:7},
    cvbridge: {name:'Bridge',         hot:'',cost:300,mp:0,hp:3200,speed:0,range:0,minR:0,dmg:0,rof:9,acc:0,splash:0,weapon:'bullet',armor:'struct',build:0,static:true,noRecruit:true,struct:true,cvsys:'bridge',arm:6,rad:8},
    cvcomms:  {name:'Comms Relay',    hot:'',cost:220,mp:0,hp:1800,speed:0,range:0,minR:0,dmg:0,rof:9,acc:0,splash:0,weapon:'bullet',armor:'struct',build:0,static:true,noRecruit:true,struct:true,cvsys:'comms',arm:6,rad:5},
    cvsensor: {name:'Sensor Array',   hot:'',cost:220,mp:0,hp:1600,speed:0,range:0,minR:0,dmg:0,rof:9,acc:0,splash:0,weapon:'bullet',armor:'struct',build:0,static:true,noRecruit:true,struct:true,cvsys:'sensor',arm:6,rad:5},
    cvlife:   {name:'Life Support',   hot:'',cost:220,mp:0,hp:1500,speed:0,range:0,minR:0,dmg:0,rof:9,acc:0,splash:0,weapon:'bullet',armor:'struct',build:0,static:true,noRecruit:true,struct:true,cvsys:'life',inner:true,arm:6,rad:5},
    cvbay:    {name:'Hangar Bay',     hot:'',cost:200,mp:0,hp:2000,speed:0,range:0,minR:0,dmg:0,rof:9,acc:0,splash:0,weapon:'bullet',armor:'struct',build:0,static:true,noRecruit:true,struct:true,cvsys:'bay',arm:6,rad:6},
    cvpd:     {turret:4,name:'Point Defence',hot:'',cost:120,mp:0,hp:450,speed:0,range:48,minR:0,dmg:9,rof:.25,acc:.55,splash:0,weapon:'aa',armor:'struct',build:0,static:true,noRecruit:true,cvsys:'pd',arm:5},
    cvgun:    {turret:1.6,name:'Deck Gun',hot:'',cost:160,mp:0,hp:650,speed:0,range:70,minR:0,dmg:40,rof:2.2,acc:.7,splash:2.5,weapon:'shipgun',armor:'struct',build:0,static:true,noRecruit:true,cvsys:'gun',arm:6},
    // (v25.56, Keegan) one marine: the carrier's boarders and its few marine posts are Boarding Marines (shotgun kit); the rest of a ship's deck guard is plain riflemen (crew)
    marine:   {name:'Boarding Marine',hot:'',cost:35,mp:1,hp:85,speed:6,range:12,minR:0,dmg:12,rof:.8,acc:.82,splash:0,weapon:'bullet',armor:'inf',build:0,noRecruit:true},
    crew:     {name:'Deck Rifleman',  hot:'',cost:30,mp:1,hp:70,speed:6,range:14,minR:0,dmg:8,rof:1,acc:.7,splash:0,weapon:'bullet',armor:'inf',build:0,noRecruit:true},
    // (v25.51, Keegan) the boarding party's shield breacher: carries only the big shield (no weapon); marines close behind him take less fire
    marineB:  {name:'Marine Breacher',hot:'',cost:35,mp:1,hp:110,speed:5.6,range:14,minR:0,dmg:0,rof:1,acc:0,splash:0,weapon:'bullet',armor:'inf',build:0,noRecruit:true,unarmed:true},
    dropship: {name:'Dropship',       hot:'',cost:220,mp:2,hp:340,speed:20,range:0,minR:0,dmg:0,rof:1,acc:0,splash:0,weapon:'bullet',armor:'plane',build:30,plane:true,noRecruit:true,turn:1.4,ammo:1,sortie:190,rearm:20,carry:6,arm:4},
    carrier:{name:'Aircraft Carrier',hot:'',cost:0,  mp:0,hp:10000,speed:2.6, range:34,minR:0, dmg:20, rof:.8,  acc:.72,splash:1.5,weapon:'shipgun',   armor:'boat',build:0, naval:true, carrier:true, noRecruit:true, guns:5, arm:10},
    // v23.75: semi-automatic, single aimed shots, ten to a magazine, then a reload (mag rounds, reload s): about the same damage per second
    // against infantry as the old 6 per 1.1 s; the smaller rounds do less against armour
    // (v25.0) the Mange: the horde of Starfall (horde mode only; never recruited). melee: claws reach rng + the target's radius
    husk:   {name:'Husk',    hot:'',cost:0,mp:0,hp:170, speed:4.6, range:1.3,minR:0,dmg:9,  rof:.9,  acc:1,  splash:0,  weapon:'claw',armor:'inf',build:0,noRecruit:true,melee:true,mange:true},
    runner: {name:'Runner',  hot:'',cost:0,mp:0,hp:75,  speed:8.4, range:1.3,minR:0,dmg:6,  rof:.55, acc:1,  splash:0,  weapon:'claw',armor:'inf',build:0,noRecruit:true,melee:true,mange:true},
    spitter:{name:'Spitter', hot:'',cost:0,mp:0,hp:130, speed:4.4, range:27, minR:3,dmg:30, rof:3.4, acc:.8, splash:2.4,weapon:'acid',armor:'inf',build:0,noRecruit:true,lob:1.5,mange:true},
    quill:  {name:'Quill',   hot:'',cost:0,mp:0,hp:105, speed:5.2, range:19, minR:0,dmg:5,  rof:.45, acc:.62,splash:0,  weapon:'spine',armor:'inf',build:0,noRecruit:true,mange:true},
    brute:  {name:'Brute',   hot:'',cost:0,mp:0,hp:2600,speed:5.0, range:1.9,minR:0,dmg:80, rof:1.6, acc:1,  splash:1.2,weapon:'claw',armor:'veh',build:0,noRecruit:true,melee:true,mange:true,rad:1.3,arm:5},
    mite:   {name:'Mite',    hot:'',cost:0,mp:0,hp:12,  speed:8.8, range:0,  minR:0,dmg:0,  rof:1,   acc:0,  splash:0,  weapon:'claw',armor:'inf',build:0,noRecruit:true,mange:true,mite:true,rad:.25},
    pit:    {name:'Starfall Pit',hot:'',cost:0,mp:0,hp:3200,speed:0,range:0,minR:0,dmg:0,rof:9,acc:0,splash:0,weapon:'claw',armor:'struct',build:0,noRecruit:true,static:true,struct:true,mange:true,rad:4.2},
    rifle:  {name:'Rifleman',      hot:'Z',cost:20, mp:1,hp:60,  speed:5.4, range:15,minR:0, dmg:3.5,rof:.42, acc:.70,splash:0,  weapon:'bullet',    armor:'inf', build:9, semi:true, mag:10, reload:2.2, burst:[3,.09,0], sqBurst:true},   // (v25.56, Keegan) the squad fires in alternating 3-round bursts, one man at a time (same damage per second)
    // v23.74: the gunner stops and takes a knee to fire (deploy s), then fires in bursts: burst = [rounds, s between rounds, s between bursts]
    // (the same damage per second as rof .2: 6 rounds every 1.2 s)
    mg:     {name:'Machine Gunner',hot:'X',cost:30, mp:1,hp:70,  speed:4.7, range:17,minR:0, dmg:3.6,rof:.2,  acc:.50,splash:0,  weapon:'bullet',    armor:'inf', build:11, deploy:.45, kneel:true, burst:[6,.09,.75], mag:60, reload:3.2},
    // (v25.51, Keegan) Boarding Marines: sealed naval assault troops, trained at a Port's Dockyard. A squad of a shield breacher
    // (unarmed) and three shotgunners; the shield takes `shield` of frontal fire, any armed man plants breaching charges
    bmar:   {name:'Boarding Marine', hot:'',cost:40, mp:1,hp:85,  speed:5.2, range:12,minR:0, dmg:21, rof:1.2, acc:.82,splash:0,  weapon:"bullet",    armor:"inf", build:14, mag:12, reload:3.4, hardK:.85, closeK:[5,1.4,9,.8],   // (v25.57, Keegan) a slow heavy pump (1.2 s a shot per man) from a 12-round drum: brutal up close, weak past 9 m
            bcharge:{dmg:160,fuse:2.2,cd:14,reach:10,approach:10,back:6}, amph:true},
    at:     {name:'Rocketeer',     hot:'C',cost:45, mp:1,hp:55,  speed:5.0, range:19,minR:0, dmg:70, rof:3.0, acc:.78,splash:1.5,  weapon:'rocket',    armor:'inf', build:14, mag:1, reload:3.6},
    // v23.75: the sniper lies down to shoot (deploy s to get down, the same to get up again), reaches twice as far as a
    // rifleman and drops most troops with one round; hardK = share of its damage left against anything that isn't soft
    // (vehicles, armour, boats, defences): next to nothing. Trained by hand at a Barracks.
    sniper: {name:'Sniper',        hot:'⇧Z',cost:45, mp:1,hp:50,  speed:5.0, range:34,minR:0, dmg:70, rof:3.4, acc:.92,splash:0,  weapon:'bullet',    armor:'inf', build:16, deploy:1.1, prone:true, snipe:true, hardK:.35},
    // v23.96: the Flag Bearer carries his army's colours. Armed only with a pistol. Passive: every friendly unit within
    // BALANCE.flagBearer.radius fires faster and takes hits on thicker armour. Order Wave the Flag: he holsters the pistol, stands
    // still and waves it overhead, and the troops and rovers round him capture and build faster. Trained to order at a Barracks.
    flagb:  {name:'Flag Bearer',   hot:'⇧X',cost:60, mp:1,hp:70,  speed:5.2, range:11,minR:0, dmg:5,  rof:.6,  acc:.62,splash:0,  weapon:'bullet',    armor:'inf', build:14, semi:true, mag:8, reload:1.6, banner:true},
    // Grand Strategy (v25.23): founds a new settlement on an unclaimed site (only fielded in that mode)
    colonist:{name:'Colonist',     hot:'',cost:250,mp:4,hp:200,speed:6.5,range:0,minR:0,dmg:0,rof:1,acc:0,splash:0,weapon:'bullet',armor:'veh',build:30,colonist:true,arm:3},
    // Grand Strategy (v25.26): an unmarked car carrying an agent. Covert: no one else can see, target or hit it (never in the spatial hash)
    agent:  {name:'Agent',         hot:'',cost:300,mp:2,hp:120,speed:11,range:0,minR:0,dmg:0,rof:1,acc:0,splash:0,weapon:'bullet',armor:'veh',build:25,covert:true,arm:2,vision:30},
    rover:  {name:'Construction Rover',hot:'E',cost:120,mp:1,hp:260,speed:7.5, range:0, minR:0, dmg:0,  rof:1,   acc:0,  splash:0,  weapon:'bullet',    armor:'veh', build:20, builder:true, arm:3},
    tech:   {turret:4.2,name:'Technical',     hot:'V',cost:80, mp:2,hp:220, speed:10.5,range:18,minR:0, dmg:4,rof:.17, acc:.50,splash:0,  weapon:'bullet',    armor:'veh', build:20, arm:2},
    ltank:  {turret:4.2,name:'Light Tank',    hot:'B',cost:110,mp:2,hp:300, speed:12.5,  range:19,minR:0, dmg:3.2,rof:0.2, acc:.62,splash:0,  weapon:'hmg',       armor:'veh', build:24, front:.9, rear:1.35, arm:3, burst:[10,.08,1.3]},   // (v25.53) twin MGs rattle in bursts   // (v25.63, M5-T raider drone) faster (12.5), quicker turret (4.2), a little lighter (hp 300)
    mtank:  {turret:3.0,name:'Medium Tank',   hot:'N',cost:200,mp:3,hp:560, speed:6.4, range:23,minR:0, dmg:66, rof:2.6, acc:.85,splash:3,  weapon:'shell',     armor:'veh', build:34, front:.8, rear:1.4, arm:7, burst:[3,.16,7.4]},   // (v25.53, Keegan) a RAPID 3-round burst   // (v25.48) autoloaded 75 mm: 3 quick shots from the ready rack, then a long refill (same damage per second as rof 2.6)
    htank:  {turret:1.7,name:'Heavy Tank',    hot:'J',cost:380,mp:4,hp:1100,speed:4.2, range:25,minR:0, dmg:140,rof:3.8, acc:.85,splash:2,  weapon:'apshell',     armor:'hvy', build:50, front:.7, rear:1.5, arm:20, minShare:0.08,
      mounts:[{key:'rws',name:'Node Gun',weapon:'hmg',n:1,range:18,dmg:3.2,rof:.2,acc:.55,splash:0,infOnly:true}]},   // (v25.49, Keegan) the roof remote MG picks its own infantry targets while the cannons fight
    spg:    {name:'SPG',           hot:'K',cost:150,mp:2,hp:280, speed:7.5, range:31,minR:0, dmg:55, rof:3.2, acc:0.85,splash:2.5,weapon:'shell',     armor:'veh', build:30, deploy:1.0, lob:1.8, front:.9, rear:1.3, arm:5},
    // (v25.7) the Fortress's Artillery Battery: a heavy gun dug into a gun pit (bought per pit, never recruited; drawn as the howitzer)
    fbat:   {name:'Battery Gun',   hot:'',cost:0,mp:0,hp:1100,speed:0,range:74,minR:16,dmg:110,rof:6.0,acc:.68,splash:7,weapon:'artillery',armor:'veh',build:0,noRecruit:true,static:true,arm:6,turret:1.2,lob:1.2},
    how:    {name:'Howitzer',      hot:'L',cost:170,mp:2,hp:160, speed:3.2, range:52,minR:13,dmg:95, rof:6.5, acc:.65,splash:6.5,weapon:'artillery', armor:'veh', build:40, arm:1},
    heli:   {name:'Heavy Helicopter',hot:'U',cost:200,mp:2,hp:340, speed:12,  range:20,minR:0, dmg:22, rof:.75, acc:.75,splash:1.5,weapon:'hrocket',   armor:'air', build:40, air:true, arm:3},
    lheli:  {name:'Light Helicopter',hot:'⇧U',cost:110,mp:1,hp:260, speed:17,  range:18,minR:0, dmg:5.5,  rof:0.13, acc:.55,splash:0,  weapon:'hmg',    armor:'air', build:24, air:true, arm:1},
    // v23.76: an Osprey-style tiltrotor ordered at a Helipad. A chin machine gun, and it lands to take on or put down a squad (carry)
    vtol:   {name:'VTOL Transport', hot:'⇧V',cost:240,mp:2,hp:380, speed:15,  range:17,minR:0, dmg:3,  rof:.12, acc:.5, splash:0,  weapon:'bullet',    armor:'air', build:36, air:true, arm:3, req:'helipad', carry:8, vtol:true},
    // aaK / airAcc: the gunboat's main gun can engage aircraft (v23.33) at aaK of its damage (any armour class) and airAcc of its hit chance
    lcvp:   {name:'Landing Craft',  hot:'',cost:120,mp:1,hp:260,speed:9,range:14,minR:0,dmg:4,rof:.3,acc:.5,splash:0,weapon:'hmg',armor:'boat',build:28,naval:true,req:'dockyard',lc:true,carry:6,landCarry:12,arm:4},   // (26.72) carrier battles: boards the enemy ship (carry 6); land battles: built at a Dockyard, ferries up to landCarry infantry to a shore
    cvflak:   {turret:.9,name:'Flak Gun',hot:'',cost:300,mp:0,hp:2200,speed:0,range:600,minR:0,dmg:20,rof:5,acc:.3,splash:10,weapon:'flak',armor:'struct',build:0,static:true,noRecruit:true,cvsys:'flak',arm:10,rad:6},
    // destroyer (v23.46): carrier battles only, bought on the carrier's command card. Two guns (guns: targets per volley) that also
    // reach aircraft; heavy for a boat. Repairs alongside its own carrier (carrier.dockRepair).
    destroyer:{turret:1.8,name:'Destroyer',hot:'',cost:450,mp:3,hp:1600,speed:6.5,range:60,minR:0,dmg:42,rof:2.2,acc:.7,splash:3,weapon:'shipgun',armor:'boat',build:0,naval:true,noRecruit:true,guns:2,arm:12,rad:4, mounts:[{key:'dc',name:'Depth charges',weapon:'depth',n:2,range:10,dmg:55,rof:3.2,acc:.85,splash:3}]},
    // AA gunboat (v23.63, carrier battles): a gunboat with a CIWS mount: a fast-firing rotary cannon that only engages aircraft
    aaboat: {turret:5,name:'AA Gunboat',hot:'',cost:200,mp:2,hp:380,speed:8.5,range:34,minR:0,dmg:9,rof:.14,acc:.5,splash:0,weapon:'aa',armor:'boat',build:36,naval:true,noRecruit:true,arm:7},
    boat:   {aaK:.25,airAcc:.15,turret:2.6,name:'Gunboat',       hot:'Y',cost:180,mp:2,hp:420, speed:8,   range:30,minR:0, dmg:45, rof:2.5, acc:.75,splash:2.5,weapon:'shell',     armor:'boat',build:36, req:'dockyard', naval:true, arm:8, mounts:[{key:'dc',name:'Depth charges',weapon:'depth',n:1,range:10,dmg:55,rof:3.2,acc:.85,splash:3}]},
    monitor:{turret:1.5,name:'Monitor',       hot:'O',cost:300,mp:3,hp:1100,speed:5,   range:40,minR:0, dmg:110,rof:4.5, acc:.75,splash:4,  weapon:'shell',     armor:'boat',build:52, req:'dockyard', naval:true, arm:14, mounts:[{key:'dc',name:'Depth charges',weapon:'depth',n:1,range:10,dmg:55,rof:3.2,acc:.85,splash:3}]},
    qaa:    {turret:6,  name:'Light Anti-Air Vehicle',heliK:1.8,hot:'⇧R',cost:60, mp:1,hp:150, speed:10.5,range:30,minR:0, dmg:3,  rof:0.15,  acc:0.55, splash:0,  weapon:'aa',        armor:'veh', build:15, airOnly:true, arm:1},   // v23.84: a technical with a quad flak cannon on the bed
    flak:   {turret:4.5,name:'Medium Anti-Air Vehicle',heliK:2.2,hot:'⇧T',cost:70, mp:1,hp:160, speed:9.5, range:26,minR:0, dmg:9, rof:0.42,  acc:.80,splash:3.5,weapon:'flak',      armor:'veh', build:18, airOnly:true, arm:1},
    sam:    {turret:3,name:'Heavy Anti-Air Vehicle',heliK:2.7,hot:'R',cost:240,mp:3,hp:420, speed:6,   range:80,minR:0, dmg:110,rof:3.2, acc:.85,splash:0,  weapon:'sam',       armor:'veh', build:36, volley:2, airOnly:true, arm:3},
    bld:    {name:'Building',      hot:'', cost:0,  mp:0,hp:400, speed:0,   range:0, minR:0, dmg:0,  rof:9,   acc:0,  splash:0,  weapon:'bullet',    armor:'struct',build:0, static:true, noRecruit:true, struct:true, arm:6, resist:{bullet:0.6,hmg:0.7,flame:0.7}},
    pillbox:{name:'Pillbox',       hot:'', cost:0,  mp:0,hp:450, speed:0,   range:26,minR:0, dmg:3.2,  rof:.2,  acc:.55,splash:0,  weapon:'bullet',    armor:'struct',build:0, static:true, noRecruit:true, arm:8, fort:true},
    flamer: {name:'Flamethrower',  hot:'', cost:0,  mp:0,hp:460, speed:0,   range:16,minR:0, dmg:4.5,  rof:.2,  acc:.95,splash:2.2,weapon:'flame',     armor:'struct',build:0, static:true, noRecruit:true, arm:8, fort:true},
    aagun:  {turret:2.4,name:'AA Emplacement',hot:'', cost:0,  mp:0,hp:380, speed:0,   range:38,minR:0, dmg:30, rof:.7,  acc:.80,splash:0,  weapon:'aa',        armor:'struct',build:0, static:true, noRecruit:true, airOnly:true, arm:5, fort:true},
  // aircraft: built only by a Hangar at an Airbase. turn = rad/s, ammo = shots (bombs) per sortie, sortie = max seconds airborne,
  // rearm = seconds on the ground to rearm (repairs add up to the same again), evasive = hit-chance multiplier for missiles
    intc:   {name:'Interceptor',   hot:'', cost:160,mp:2,hp:180, speed:30,  range:22,minR:0, dmg:65, rof:.55, acc:.80,splash:0,  weapon:'aam',       armor:'plane',build:30, plane:true, noRecruit:true, turn:2.2, ammo:14, sortie:100, rearm:16, evasive:.08, patrol:110, arm:1},
    cas:    {name:'Close Air Support',hot:'',cost:210,mp:2,hp:285,speed:20,  range:16,minR:0, dmg:8, rof:.22, acc:.75,splash:1.9,weapon:'cas',       armor:'plane',build:34, plane:true, noRecruit:true, turn:1.6, ammo:4, sortie:85, rearm:24, support:34, arm:4},
    // heavy airship: a mega unit. Built at a base with a Helipad, one per army at a time. guns = targets engaged per volley,
    // alt = flight height, repair = share of max HP regained per second in a friendly HQ or Fortress
    // v23.80: the Zeppelin's main gun is a chin MAC: it charges for `charge` s, then fires one heavy round; the ship turns (macTurn rad/s)
    // to bring it within macArc of the target. mounts = its other guns, each picking its own targets: four ball-turret light autocannons
    // under the sponsons and two quad AA nodes on the spine (air only); n guns each with their own range, damage, rof and accuracy.
    // pitch = the elevations a gun can reach (rad), dy = its height off the ship's centre (m): it only takes targets it can point at.
    // The side guns also keep to the fog (only what the army sees) and to the stance (Return fire: only whoever shot it).
    airship:{name:'Zeppelin',  hot:'', cost:1400,mp:8,hp:12000,speed:2.8, range:100,minR:0, dmg:320,rof:7,   acc:.85,splash:6,weapon:'mac',   armor:'ship', build:90, air:true, req:'helipad', mega:true, charge:3, macArc:.22, macTurn:.3, macPitch:[-.8,.15], macDy:-3.7, mounts:[{key:'ball',name:'Quad flak cannons',weapon:'autocannon',n:4,range:48,dmg:9,rof:.3,acc:.55,splash:.8,pitch:[-1.2,.15],dy:-2.9},{key:'aa',name:'Spine AA guns',weapon:'aa',n:3,range:48,dmg:4,rof:.07,acc:.6,splash:0,airOnly:true,pitch:[-.25,1.4],dy:4.6}], alt:27, repair:.004, arm:8, rad:21},
    // precision bomber (v23.63, carrier battles): two guided bombs a sortie. guided: each bomb steers onto its target (the
    // mission's, or the nearest hostile within guideR m of where it would fall), so it lands on it instead of scattering
    pbomb:  {name:'Precision Bomber',hot:'',cost:300,mp:3,hp:420, speed:17,  range:0, minR:0, dmg:240,rof:1.1,  acc:1,  splash:2.5,weapon:'bomb',      armor:'hair', build:44, plane:true, noRecruit:true, turn:1.3, ammo:2, sortie:150, rearm:40, guided:true, guideR:30, arm:6},
    bomb:   {name:'Strategic Bomber',hot:'',cost:320,mp:3,hp:525, speed:14,  range:0, minR:0, dmg:130,rof:.3,  acc:1,  splash:6,  weapon:'bomb',      armor:'hair', build:48, plane:true, noRecruit:true, turn:.9, ammo:8, sortie:150, rearm:55, facilityDown:40, arm:6},
  },
  // ---------------- armour model (23.14) ----------------
  // Every hit from every source (direct hits, splash, flak bursts, bombs, missiles) is worked out by combatHit():
  //   attack    = the unit's dmg per hit x the weapon's soft value (vs the softClasses: infantry, helicopters, light aircraft)
  //               or hard value (vs everything else: vehicles, armour, bombers, boats, defences, airships)
  //   eff. arm. = max(0, the target's armour - the weapon's pen)
  //   damage    = max(attack x minShare, attack - eff. arm.) x the weapon's mod for the target's class x the target's resist
  // then directional armour (front / rear) and wall cover in damage(). minShare is the damage floor: the share of the attack
  // that always gets through (units can lower it with their own minShare). mods: 0 = that weapon cannot engage the class
  // (different domain); other values are bonuses or resistances kept from the old matrix where a class needs them.
  // Unit armour: units[k].arm, else classArmor. units[k].resist = building-specific resistance by weapon ('*' = any).
  // fortifications (pillboxes, flame bunkers, AA emplacements, base turrets) take this share of artillery damage, so artillery
  // still breaks them but can't simply pick them off (plain buildings take it in full)
  fortArtillery:.6,
  armorModel:{minShare:0.2, softClasses:['inf','air','plane'],
    classArmor:{inf:0,veh:3,hvy:20,air:2,plane:2,hair:6,boat:8,struct:10,ship:12}},
  weapons:{
    bullet:    {soft:1, hard:0.45, pen:2, mods:{air:0.6,plane:0.35,hair:0.6,boat:0.8,struct:0.7,ship:0.3}, speed:75},
    autocannon:{soft:0.9, hard:0.7, pen:5, mods:{air:0.5,plane:0.35,hair:0.4,boat:0.9,struct:0.9,ship:0.6}, speed:65},
    hmg:       {soft:1, hard:0.7, pen:7, mods:{air:0.4,plane:0.25,hair:0.45,boat:0.9,struct:0.8,ship:0.4}, speed:75},
    rocket:    {soft:0.25, hard:1.4, pen:26, mods:{hvy:1.5,air:2.6,plane:1,hair:0.35,boat:0.9,struct:1.2,ship:0.5}, speed:30},
    shell:     {soft:0.6, hard:1.25, pen:6, mods:{hvy:0.88,air:0,plane:0,hair:0,boat:0.82,struct:1,ship:0}, speed:34},   // (v25.53) slower: you can see it coming
    apshell:   {soft:0.3, hard:1.35, pen:24, mods:{hvy:0.74,air:0,plane:0,hair:0,boat:0.82,struct:0.74,ship:0}, speed:40},
    hrocket:   {soft:0.7, hard:1.05, pen:14, mods:{air:0.6,plane:0.5,hair:0.4,boat:1,struct:0.8,ship:0.5}, speed:55},
    artillery: {soft:1, hard:0.9, pen:6, mods:{air:0,plane:0,hair:0,boat:1,struct:1.4,ship:0}, speed:26},
    depth:     {soft:1, hard:0.8, pen:6, mods:{air:0,plane:0,hair:0,boat:0,struct:0,ship:0}, speed:14},   // (v25.56) depth charges: only reach swimmers
    aam:       {soft:1, hard:0.9, pen:4, mods:{air:0.45,inf:0.02,veh:0.01,hvy:0,boat:0,struct:0,ship:0.6}, speed:90, homing:true},
    cas:       {soft:0.9, hard:0.9, pen:6, mods:{hvy:0.55,air:0,plane:0,hair:0,boat:0.85,struct:0.6,ship:0}, speed:70},   // the gun run: deadly to troops, a scratch on heavy armour
    bomb:      {soft:0.8, hard:1, pen:12, mods:{air:0,plane:0,hair:0,boat:0.9,struct:2.4,ship:0}, speed:0},
    flak:      {soft:0.9, hard:0.8, pen:4, mods:{air:0.8,inf:0,veh:0,hvy:0,boat:0,struct:0,ship:0.9}, speed:80, airburst:true},
    sam:       {soft:1, hard:1.3, pen:10, mods:{air:0.4,inf:0,veh:0,hvy:0,boat:0,struct:0,ship:0.75}, speed:70, homing:true},
    aa:        {soft:1, hard:1, pen:6, mods:{hair:0.5,plane:0.6,inf:0,veh:0,hvy:0,boat:0,struct:0,ship:0.7}, speed:85},
    flame:     {soft:1.7, hard:0.7, pen:8, mods:{air:0,plane:0,hair:0,boat:0.7,struct:0.9,ship:0}, speed:34},
    shipgun:   {soft:1, hard:0.85, pen:6, mods:{air:0.6,plane:0.35,hair:0.5,boat:1,struct:1,ship:0.4}, speed:70},
    mac:       {soft:1, hard:1.1, pen:30, mods:{air:0.35,plane:0.25,hair:0.4,boat:1.2,struct:1.3,ship:0.8}, speed:150},   // the Zeppelin's chin MAC (v23.80)
    missile:   {soft:1, hard:1, pen:30, mods:{air:0,plane:0,hair:0,boat:1,struct:2.2,ship:0}, speed:0},
    charge:    {soft:1, hard:1, pen:40, mods:{inf:0,veh:0,hvy:0,air:0,plane:0,hair:0,boat:0,ship:0}, speed:0},
    claw:      {soft:1, hard:0.9, pen:9, mods:{air:0,plane:0,hair:0,boat:0,ship:0,struct:0.9}, speed:60},   // (v25.0) the Mange's claws and fists
    spine:     {soft:1, hard:0.2, pen:4, mods:{air:0.35,plane:0,hair:0,boat:0.3,ship:0,struct:0.12}, speed:48},   // (v25.3) a Quill's bone spines: a fast stream, for soldiers in the open
    acid:      {soft:1, hard:1, pen:12, mods:{air:0,plane:0,hair:0,boat:0.8,ship:0,struct:1.7}, speed:20},   // a Spitter's lobbed bile: eats walls and turrets   // demolition charges planted by boarders
  },
  // the pre-23.14 weapon x class damage multipliers, kept for reference and the balance report (not used in play)
  weaponsLegacy:{
    //           inf   veh    hvy   air(heli) plane hair  boat  struct  ship(airship)  speed
    bullet:    {inf:1,  veh:.14, hvy:.05,air:.3, plane:.18,hair:.08,boat:.2, struct:.1,ship:.02, speed:75},
    autocannon:{inf:.9, veh:.45, hvy:.15,air:.3, plane:.2, hair:.1, boat:.4, struct:.35,ship:.12,speed:65},
    hmg:       {inf:1,  veh:.34, hvy:.09,air:.4, plane:.22,hair:.1, boat:.35,struct:.2, ship:.05, speed:75},   // heavy machine guns (light tank's twin turret guns)
    rocket:    {inf:.45,veh:1.6, hvy:2.4,air:1.3,plane:.45,hair:.4, boat:1.4,struct:1.4,ship:.55,speed:30},
    shell:     {inf:.8, veh:1.25,hvy:.9, air:0,  plane:0,  hair:0,  boat:1.0,struct:1.2,ship:0,speed:50},
    apshell:   {inf:.4, veh:1.35,hvy:1.0,air:0,  plane:0,  hair:0,  boat:1.1,struct:1.0,ship:0,speed:60},   // heavy tank: armor-piercing, poor vs infantry
    hrocket:   {inf:.9, veh:1.0, hvy:.8, air:.6, plane:.5, hair:.35,boat:1.1,struct:.8,ship:.45, speed:55},
    artillery: {inf:1,  veh:.9,  hvy:.6, air:0,  plane:0,  hair:0,  boat:.9, struct:1.3,ship:0,speed:26},
    depth:     {inf:1,  veh:0,   hvy:0,  air:0,  plane:0,  hair:0,  boat:0,  struct:0,ship:0,  speed:14},
    aam:       {inf:.02,veh:.01, hvy:0,  air:1.0,plane:1.0,hair:.9, boat:0,  struct:0,ship:.6,  speed:90, homing:true}, // interceptor missiles/cannon
    cas:       {inf:1.0,veh:.9,  hvy:.25,air:0,  plane:0,  hair:0,  boat:.8, struct:.7,ship:0, speed:70},               // strafing + rockets
    bomb:      {inf:.8, veh:1.0, hvy:.8, air:0,  plane:0,  hair:0,  boat:.8, struct:2.6,ship:0,speed:0},                // free-fall
    flak:      {inf:0,  veh:0,   hvy:0,  air:.9, plane:.9, hair:.3, boat:0,  struct:0,ship:.5,  speed:80, airburst:true},// flak truck: cannot fire at ground
    sam:       {inf:0,  veh:0,   hvy:0,  air:1.0,plane:1.0,hair:1.1,boat:0,  struct:0,ship:1.0,  speed:70, homing:true},
    aa:        {inf:0,  veh:0,   hvy:0,  air:1.0,plane:1.0,hair:.9, boat:0,  struct:0,ship:.9,  speed:85},
    flame:     {inf:1.7,veh:.55, hvy:.25,air:0,  plane:0,  hair:0,  boat:.4, struct:.5, ship:0, speed:34},               // flamethrower emplacement
    shipgun:   {inf:1.0,veh:.8,  hvy:.35,air:.6, plane:.35,hair:.5, boat:.8, struct:.8, ship:.3,speed:70},
    mac:       {inf:1.0,veh:1.0, hvy:1.0,air:.35,plane:.25,hair:.4, boat:1.2,struct:1.3,ship:.8,speed:150},               // airship broadside guns
    missile:   {inf:1.0,veh:1.0, hvy:.8, air:0,  plane:0,  hair:0,  boat:1.0,struct:2.2,ship:0, speed:0},                // HQ ballistic missile
  },
  facilities:{
    // slot = which kind of plot it needs: mil (military), eco (economic) or fort (fortification).
    // only = base types allowed (default: any). port = Port bases only. coastal = needs a plot by the water.
    // Units a production facility builds are also filtered by the base's roster (see bases below).
    barracks: {name:'Barracks',        cost:120,time:20,slot:'mil',seq:['rifle','rifle','mg','at'],manual:['sniper','flagb'],    desc:'Trains riflemen, machine gunners and rocketeers, and snipers and flag bearers to order.'},
    motorpool:{name:'Motor Pool',      cost:260,time:32,slot:'mil',seq:['tech','ltank','qaa','flak','mtank','htank','sam'],desc:'Technicals, all three tanks and all three anti-air vehicles, as far as the base allows (medium and heavy tanks and the Heavy Anti-Air Vehicle at Fortresses and HQs).'},
    foundry:  {name:'Artillery Foundry',cost:340,time:38,slot:'mil',seq:['spg','how'],only:['hq','fortress'],desc:'SPGs and howitzers. Fortresses and HQs only.'},
    helipad:  {name:'Helipad',         cost:380,time:40,slot:'mil',seq:['lheli','heli'],manual:['airship','vtol'],only:['hq','fortress'],desc:'Light and heavy helicopters, and the Zeppelin (one per army at a time, ordered by hand). Fortresses and HQs only.'},
    hangar:   {name:'Hangar',          cost:450,time:45,slot:'mil',seq:['intc','cas','bomb'],only:['airbase'],planes:3,planesUpgraded:5,desc:'Builds aircraft and bases 3 more here (5 upgraded). Airbases only.'},
    dockyard: {name:'Dockyard',        cost:240,time:30,slot:'mil',seq:['boat','monitor'],manual:['bmar','lcvp'],port:true,coastal:true,desc:'Launches gunboats, and Monitors at a Port Fortress, and builds Landing Craft and trains Boarding Marines to order. Port bases only, on a plot by the water.'},
    // economic buildings: income and manpower are per economy.incomeDiv / manpowerDiv seconds, x the base's ecoMult
    depot:    {name:'Supply Depot',    cost:100,time:15,slot:'eco',income:5,                           desc:'Adds income. Worth more in a Town.'},
    market:   {name:'Market',          cost:160,time:20,slot:'eco',income:7,trade:true,               desc:'Trade stalls. Strong income in Towns, stronger in a Port Town.'},
    plant:    {name:'Factory',         cost:220,time:28,slot:'eco',income:5,manpower:.6,               desc:'Workshops. Adds income and some manpower.'},
    housing:  {name:'Housing',         cost:120,time:18,slot:'eco',manpower:1.5,                       desc:'Barracks blocks and homes. Adds manpower.'},
    pillbox:  {name:'Pillbox',         cost:90, time:15,slot:'fort',                                   desc:'Machine-gun nest that guards the base. Rockets crack it.'},
    watchtower:{name:'Watchtower',     cost:80, time:16,slot:'fort',vision:85,                         desc:'Tall lookout with a searchlight: lifts the fog far around it (85 m). Upgrading reaches further.'},
    radar:    {name:'Radar Station',   cost:150,time:24,slot:'fort',radar:140,                         desc:'Spinning dish that picks up every enemy unit within 140 m as an unidentified blip, even under the fog, and sounds the air raid warning for enemy aircraft anywhere on the map. Knocked out by bombing like other buildings. Upgrading reaches further.'},
    flamer:   {name:'Flamethrower Emplacement',cost:110,time:16,slot:'fort',desc:'Bunker that blows a jet of fire at enemies who come close. Burns infantry, scorches vehicles.'},
    aa:       {name:'AA Emplacement',  cost:70, time:15,slot:'fort',                                   desc:'Anti-aircraft guns. Hits planes and helicopters only.'},
  },
  upgradeCost:.8, upgradeSpeed:.65, upgradeTime:.8, // upgrade costs 80% of the facility and takes 80% of its build time; upgraded lines produce 35% faster
  // ---------------- base types ----------------
  // Every command point is one of these. income/mp per economy divisors. garrison = defenders it keeps; garrisonHp = their HP
  // multiplier. A base can't be captured while any of its garrison (or its pillboxes and AA) still stands: that is its health.
  // capMult = capture speed once the garrison is gone. slots = plots by kind. ecoMult scales economic buildings.
  // heal = share of max HP per second for friendly troops nearby; repairs = vehicles repair here without a hospital.
  // roster = units this base can recruit or produce; naval = extra units a Port version can launch from its Dockyard.
  // value = how much the AI wants it. prod = the base's own free trickle of troops.
  // walled bases: HQs and Fortresses have solid walls and one gate that opens for the owner's team and its allies.
  // Enemies must shoot the gate down to get in, and only troops inside the walls count toward capture. A downed gate is
  // rebuilt once the base has been quiet for a while. Sizes match the Blender models, in game units: a runs out through
  // the gate, b across it; blocks = buildings inside the walls that troops walk around ([a0,a1,b0,b1]).
  walls:{padMargin:2.5, padFade:9, padMinH:.95, plotPad:4.6, plotFade:4, types:['hq','fortress','town','airbase'], openR:7, holdOpen:1.2, rebuild:45, rebuildQuiet:10, gateHpLevel:[1,1.35,1.7],
    hq:{half:13.97,front:11.06,back:-11.06,gateHalf:2.52,thick:2.06,inner:1.1,gateHp:3200,keepDoor:-5.51,keepTop:8.65,keepA:-8.7,
      blocks:[[-11.06,-5.6,-4.4,4.4],[-6.0,5.6,-14,-10.5],[-8.1,0.8,11.6,14],[-11.06,-8.7,-9.2,-4.1],[-11.06,-8.7,4.1,9.2]],silo:[-5.63,7.76]},
    // the Fortress is drawn 1.56x its model across (1.2x in v23.67, x1.3 more in v23.70): every horizontal size here already includes it
    gateK:1.5,   // (v25.8) every gate 1.5x tougher, so defenders have time to matter
    fortress:{shape:'oct',ap:14.939,half:14.939,front:14.939,back:-14.939,gateHalf:3.947,thick:2.307,inner:1.404,gateHp:2200,keepDoor:-7.051,keepTop:6.0,keepA:-13.073,
      blocks:[[-14.945,-7.02,-5.148,5.148],[-12.48,-7.8,5.148,8.42]],silo:[0,10.53]},
    // light perimeters: a low barrier (barrierH) and a lighter gate; troops man steel guard towers (towers: [a,b,da,db], (da,db) the
    // way the stair runs down into the base; two posts on each platform at towerH). A Town's wall is a 12-sided ring (ap = apothem)
    // with houses built into four faces (fat: the wall band runs fat.in further in and fat.out further out there); an Airbase's is a
    // rectangle round its runway (a = across the runway towards the terminal side, b = along it) with hangars in the landside wall.
    // A Town (23.58) is a city that grew into its old curtain wall: a brutalist megawall mega.h m tall whose top is a roadway, with
    // towers at the corners, a gatehouse and apartment stacks built into four faces (fat). Guard posts stand on the wall top (towers),
    // each reached by a stair tower mega.stair m inside it (blocks). spurFaces: elevated highways leave the wall top over the sprawl
    // on these faces (scenery on piers), spurLen m long. 45% more perimeter than the old town wall.
    town:{shape:'poly',n:12,ap:21.87,half:21.87,front:21.87,back:-21.87,gateHalf:3.0,thick:2.4,inner:1.4,gateHp:1400,light:true,barrierH:7,
      mega:{h:7,stair:3.8,spurFaces:[],spurLen:0},
      fat:{faces:[1,4,8,11],in:2.2,out:1.5},
      blocks:[[-1.1,1.1,17.97,20.17],[-1.1,1.1,-20.17,-17.97],[-20.17,-17.97,-1.1,1.1],[-18.02,-15.02,8.03,11.03]],
      towerH:7.2,towers:[[0,22.87,0,-1],[0,-22.87,0,1],[-22.87,0,1,0],[-19.806,11.435,.866,-.5,2]]},
    // (v26.77) the great city wall (Andrew: "move the city wall to outside of all the city buildings"): a map's bigWalls cities get it
    // instead of town's. The same megawall built round the whole city: 36 faces, its apothem past the sprawl's outer ring; the
    // city inside is laid out round town's wall as before. core: the old wall's ground stays the paved centre (INF); yardR: the
    // garrison musters within it; postFaces: the wall-top posts; mega.ban / habA: the faces with banners / flanking apartments.
    townBig:{shape:'poly',n:36,ap:72,half:72,front:72,back:-72,gateHalf:3.0,thick:2.4,inner:1.4,gateHp:1400,light:true,barrierH:7,core:'town',yardR:26,
      mega:{h:7,stair:3.8,spurFaces:[],spurLen:0,ban:[9,18,27],habA:[1,35]},postFaces:[6,12,24,30],
      fat:{faces:[1,4,12,24,32,35],in:2.2,out:1.5},
      blocks:[[-1.1,1.1,68.1,70.3],[-1.1,1.1,-70.3,-68.1],[-70.3,-68.1,-1.1,1.1],[-61.429,-58.429,33.1,36.1]],
      towerH:7.2,towers:[[0,73,0,-1],[0,-73,0,1],[-73,0,1,0],[-63.22,36.5,.866,-.5,2]]},
    // the ordinary Town (two in three; v23.70): the walled colony town of v21.6. A 12-sided light wall with houses built into four
    // faces and a colony centre inside (blocks); troops man three steel guard towers. The other third of towns are cities (town above).
    townSmall:{shape:'poly',n:12,ap:11.6,half:11.6,front:11.6,back:-11.6,gateHalf:2.2,thick:1.0,inner:2.0,gateHp:900,light:true,barrierH:1.25,
      fat:{faces:[1,4,8,11],in:2.2,out:1.5},
      blocks:[[-7.6,-4.4,3.2,6.8],[-7.6,-4.4,-6.8,-3.2],[-2.6,.6,6,8.8],[-2.6,.6,-8.8,-6],[6.2,8.6,3.6,5.2],[6.2,8.6,-5.2,-3.6]],
      towerH:3.0,towers:[[4.366,8.211,-.4695,-.8829],[4.366,-8.211,-.4695,.8829],[-9.3,0,1,0]]},
    airbase:{shape:'rect',light:true,barrierH:1.35,half:29,front:12.6,back:-12.4,gateHalf:2.4,thick:.9,inner:2.1,gateHp:1100,
      blocks:[[8.6,12.6,3.2,7.6],[8.6,12.6,-7.6,-3.2],[7.8,12.6,8.6,14],[7.8,12.6,15.4,20.8],[7.8,12.6,-14,-8.6],[7.8,12.6,-20.8,-15.4],[.8,7.2,24,28.4],[-.4,1.8,-27.6,-24]],
      towerH:3.2,towers:[[10.8,27.4,0,-1],[10.8,-27.4,0,1],[-10.6,27.4,0,-1],[-10.6,-27.4,0,1]]}},
  // one town in three is a city (the most central and contested ones, never next to a start); a city earns cityMult x a town's
  // income and manpower and counts as cityMult x as valuable. Towns pay townMult of the old town rate, so the map's total stays about the same.
  highBridge:{deck:5.2, ramp:20, half:3.6},   // (v24.2) high bridges over shipping channels: deck height over the sea (m), ramp length onto it at each end, half the deck width
  cities:{share:1/3, max:2, cityMult:3, townMult:.6, townR:10, spacing:90},   // max: no more than two cities on any map (v23.92); the rest stay towns
  // city buildings (v23.72) take splash from every shell, bomb and missile that lands by them (stray shots in a street fight too).
  // hp = hp[tier] + perM x height; bombs and missiles count heavyK times. Out of hp they come down like a demolition: anything on the
  // ground within the footprint + crushR takes crush (x tier) and the rubble core (rubble x the old footprint) stays impassable.
  // (v25.96) the Zeppelin coming down: it burns tail first and falls for `fall` s, drifting `drift` m on along its heading, then lands
  // with a shockwave in an ellipse along it (rx along, rz across, m): `dmg` at the middle down to minK of it at the rim (a little)
  zepCrash:{rx:34, rz:15, dmg:70, minK:.3,
    // (v25.97) the animation bank (picked by the airship's id): T s to come down, where it lands (fwd/side m from where it died, along
    // and across its heading), yaw (rad it turns), fire = where it breaks out (tail, nose or amidships), burn = the share of the fall the
    // fire takes to cross the hull (v25.98: it finishes just before the impact, never leaving a bare frame drifting down), pitch (+ = nose up) and roll at their worst, p = how the drop speeds up (bigger: slower start)
    bank:[{k:'stern',T:15,fwd:10,side:0,yaw:0,fire:'tail',burn:[.03,.95],pitch:.6,roll:0,p:1.6},
      {k:'bow',T:14,fwd:22,side:3,yaw:.3,fire:'nose',burn:[.03,.94],pitch:-.55,roll:.15,p:1.5},
      {k:'broken',T:16,fwd:4,side:12,yaw:-.45,fire:'mid',burn:[.04,.95],pitch:.1,roll:.6,p:1.8,wob:.05},
      {k:'spiral',T:17,fwd:-6,side:-10,yaw:1.6,fire:'tail',burn:[.04,.96],pitch:.3,roll:-.3,p:1.4},
      {k:'plunge',T:12,fwd:16,side:4,yaw:-.2,fire:'nose',burn:[.02,.93],pitch:-.8,roll:.2,p:1.2}]},
  // (v26.3) CRATERS dent the ground: radius (m) per weapon (shell/apshell only when it misses into the ground), rim and bowl
  // (bowl depth = deep*r up to deepMax), merging (ov = overlap share that merges two holes; merged holes up to mergeMax across),
  // and what a bowl does to units: vehicles drive at slowVeh of their speed at its floor, infantry at slowInf, and infantry
  // lying in one take coverInf of the damage
  crater:{max:260, shell:1.05, apshell:.9, artillery:.42, artilleryMin:1.3, bomb:.8, bombMin:2.6, bombGuided:3.2, bombK:.6, mac:3.6, macPer:3.5, missile:.5, crash:.75, vtol:2.2, crashK:{plane:2.4, heavy:3.2, heli:1.9}, crashHeavy:['bomb','pbomb','dropship'], zep:5, zepEnd:3.4,
    rMax:6, rim:.14, rimMax:.38, deep:.2, deepMax:.75, mergeOv:.2, mergeMax:14.4, slowVeh:.78, slowInf:.9, coverInf:.85},
  // (v26.4) TREES FALL: an explosion knocks down every standing tree within its radius (m per weapon, or splash*splashK if bigger);
  // a felled tree's wood is lost. Standing trees shelter infantry: within a few metres of one they take coverInf of the damage, and
  // in woods (forestN trees around) they're only picked out as a new target within seen of the shooter's range
  treeFall:{wpn:{shell:2, apshell:1.6, rocket:1.8, hrocket:2.2, artillery:4.5, bomb:7, missile:14, mac:9, shipgun:3, charge:3}, splashK:.5, coverInf:.85, forestN:3, seen:.6,
    shredR:6, shredIn:.4, snapIn:.55},   // how a tree goes: shredded (blasts of shredR+ within shredIn of the centre), snapped (within snapIn), else toppled
  // (v26.6) OUTPOSTS: small sets of frontier-colony buildings spread over the countryside (never near a base: zoneGap), placed from
  // the map seed. perArea sets on a standard 630x360 map (scaled by area), at least spacing m apart. Each piece blocks movement,
  // shelters infantry nearby, goes intact -> damaged (hp under dmg) -> heavily damaged (under heavy) -> collapses to rubble cover
  // (rubbleK of its footprint stays solid); tall ones (topple) fall over whole. gar/vis/inc are for garrisons, sight and income
  sites:{perArea:7, maxSets:10, spacing:90, zoneGap:45, flat:1.4, dmg:.6, heavy:.3,
    kinds:{
      hab:{w:9.6,d:6.8,h:3.8,hp:2600,rubbleK:.7,gar:1}, habD:{w:9.6,d:6.8,h:3.8,hp:2800,rubbleK:.7,gar:1}, habA:{w:9.6,d:6.8,h:5,hp:2400,rubbleK:.6,gar:1},
      cottage:{w:9.6,d:6.8,h:4.4,hp:3200,rubbleK:.75,gar:1}, barn:{w:12,d:9.5,h:4.6,hp:3200,rubbleK:.6,gar:2}, silo:{w:8,d:4,h:9,hp:2400,rubbleK:.55},
      reclaim:{w:7.5,d:4.5,h:4,hp:1600,rubbleK:.5}, fuel:{w:12,d:9,h:5.2,hp:2000,rubbleK:.45,gar:1,depot:1}, shelter:{w:6,d:2.4,h:3,hp:500,rubbleK:.3},
      pylon:{w:5,d:5,h:17,hp:900,rubbleK:.2,topple:1}, wtower:{w:5.5,d:5.5,h:13,hp:1200,rubbleK:.3,topple:1}, mast:{w:4,d:4,h:22,hp:900,rubbleK:.2,topple:1,vis:1},
      checkpoint:{w:12,d:6,h:3.2,hp:1800,rubbleK:.5,gar:1}, nest:{w:5.4,d:5.4,h:1.2,hp:1400,rubbleK:.8,gar:1}, watch:{w:4,d:4,h:9,hp:1100,rubbleK:.3,gar:1,vis:1,topple:1},
      truck:{w:7,d:2.6,h:3,hp:1500,rubbleK:.6}, containers:{w:12,d:6,h:5.2,hp:3000,rubbleK:.7,gar:1,depot:1}, hull:{w:16,d:7,h:5,hp:5000,rubbleK:.8,gar:2},
      sensor:{w:3,d:3,h:6.5,hp:700,rubbleK:.2,vis:1},
      relay:{w:9,d:9,h:21,hp:5200,rubbleK:.45,gar:2,vis:1,relay:1},   // (26.15) the sensor relay: one per map, the landmark
      wall:{w:8,d:.8,h:1.3,hp:700,rubbleK:0}, hedge:{w:8,d:1.2,h:1.6,hp:450,rubbleK:0},
      // (26.73) desert farmsteads: adobe houses and an oil field (pumpjack, drilling derrick, tank farm; oil:1 = burns hard and blows
      // up when it goes, scenery only); arctic: winter homes (log cabin, Nordic house, A-frame chalet, insulated colony hut)
      adobe:{w:9.6,d:7.4,h:4.4,hp:3000,rubbleK:.7,gar:1}, whome:{w:9.6,d:7.4,h:6,hp:2600,rubbleK:.6,gar:1},
      pumpjack:{w:11,d:3.6,h:6.5,hp:1500,rubbleK:.4,oil:1}, derrick:{w:9,d:9,h:28,hp:2000,rubbleK:.3,topple:1,oil:1},
      oiltanks:{w:15.5,d:9.5,h:6,hp:2400,rubbleK:.5,oil:1}},
    // (v26.7) field walls/hedgerows round farmsteads (shelled down, they open a gap), and small props tanks flatten as they drive
    // over them (crushK: which movers crush; r: how close the hull must pass)
    walls:{earth:'hedge', desert:'wall', arctic:'wall', n:[2,4], dist:[16,26]}, crush:{n:[5,9], r:1.6, kinds:['crate','barrel','bale','fence','drums','sign']},
    bio:{hab:{desert:'adobe',arctic:'whome'}, cottage:{desert:'adobe',arctic:'whome'}, barn:{desert:'oiltanks'}, silo:{desert:'derrick'}, reclaim:{desert:'pumpjack'}},
    setsBio:{desert:{farmstead:[[['adobe',0,0,0],['pumpjack',13,-4,.4],['pumpjack',12,7,-.3]], [['derrick',0,0,0],['oiltanks',16,0,1.5708],['pumpjack',-12,5,.2]],
      [['adobe',0,0,0],['oiltanks',-15,0,1.5708],['pumpjack',12,2,.5]], [['pumpjack',0,0,0],['pumpjack',0,9,0],['derrick',14,4,0],['adobe',-14,3,0]]]}},
    order:['farmstead','military','roadside','farmstead','military','roadside','military','farmstead','roadside','military'],
    sets:{
      farmstead:[[['hab',0,0,0],['barn',15,2,1.5708]], [['cottage',0,0,0],['silo',12,-1,0]], [['hab',0,0,0],['reclaim',11,4,.3]], [['cottage',0,0,0],['barn',-15,0,1.5708]]],
      roadside:[[['fuel',0,0,0],['shelter',0,9,0]], [['wtower',0,0,0],['reclaim',8,3,.5]], [['mast',0,0,0],['sensor',7,5,0]], [['pylon',0,-34,0],['pylon',0,0,0],['pylon',0,34,0]]],
      military:[[['checkpoint',0,0,0]], [['nest',0,0,0],['watch',8,3,0]], [['truck',0,0,.4],['containers',10,6,0]], [['hull',0,0,0],['nest',0,9,0]], [['sensor',0,0,0],['nest',6,-4,0]]]}},
  // (26.15) SENSOR RELAY, the map's landmark (one per map, as near the middle as there's a flat spot, with gun pits and a sensor post).
  // Infantry inside it give their team sight of visR round it, and the holder can PING: reveal a pingR circle anywhere for pingT s, every cd s
  // (26.15) ENTRENCHMENTS: sandbagged fighting trenches dug in front of medium military outposts (chance med) and round the relay.
  // Infantry standing in one take coverInf of the damage (instead of the open-ground 1); w is the trench's width in metres
  entrench:{w:2.4, coverInf:.5, med:.65, len:[18,28], front:[14,18], ringR:25},
  relay:{visR:105, pingR:42, pingT:14, cd:90, lay:[['relay',0,0,0],['nest',14,4,0],['nest',-13,-5,3.1416],['sensor',5,-12,0]]},
  // (v26.9) GARRISONS: infantry inside an outpost building (sites with gar: squads it holds, perSquad men each). They fire out at
  // range x the usual, see vis further (visTower for sensor/watch/mast kinds), take dmgK of the damage, only artK from artillery,
  // bombs, missiles and the Zeppelin's gun (buildings are the infantry's answer to artillery), but flushK from flamers and charges.
  // A collapse throws them out (crush damage each). Held fuel stations pay income $/s. The AI garrisons buildings within aiR of a
  // fight (enemy within aiFight of the building) and leaves once the building is badly damaged
  garrison:{perSquad:6, range:1.2, vis:1.25, visTower:1.6, dmgK:.6, artK:.3, art:['artillery','bomb','missile','mac','shell','cas'], flushK:1.8, flush:['flame','charge','acid'],
    crush:45, income:0, aiR:40, aiFight:70,
    depot:{r:24, rate:.012, calm:6}},   // (26.48, Keegan: outposts pay no income, they must not overshadow the settlements) a held DEPOT (fuel station, container yard) field-repairs its holder's vehicles within r: rate x max hp a second, once out of combat for calm s
  cityFall:{hp:{1:650,2:1250,3:1900}, perM:35, heavyK:3, crush:90, crushR:1.8, rubble:.55},
  // (v25.92) collateral damage to the countryside: blast damage a prop can take before it comes down (by type), how much of its
  // footprint is left as a rubble heap (blocking circles shrink by this; under minR they go), bombs and missiles hit harder (heavyK),
  // and cover: soldiers within coverR of a standing ruin, bunker, wreck, rock or town prop take inf x the damage, beside rubble rubble x
  devtest:{aiProdK:8},   // (v25.93) the Devtest range: enemy bases, facilities and queues train this many times faster (and its money never runs out)
  props:{hp:{ruin:900, bunker:2200, wreck:700, leanto:320, block:950, tanks:480, yard:380}, rubbleK:{ruin:.62, bunker:.62, wreck:.55, leanto:.35, block:.6, tanks:.45, yard:.35},
    minR:1.2, heavyK:2.5, coverR:2.2, cover:{inf:.8, rubble:.9}},
  zones:{
    hq:      {label:'HQ',      r:18,income:18,mp:1,  garrison:8,garrisonHp:1.6,capMult:.45,value:3,  slots:{mil:5,eco:2,fort:5},ecoMult:1,  heal:.06, repairs:true,
      roster:['rifle','mg','at','sniper','flagb','tech','ltank','mtank','htank','spg','how','lheli','heli','vtol','qaa','flak','sam','airship','rover'],naval:['boat','monitor','bmar','lcvp'],
      garrisonSeq:['rifle','mg','at','rifle','mg','at'],prod:{every:28,cap:5,seq:['rifle','mg','rifle','at']}},
    fortress:{label:'Fortress',r:21,income:6, mp:.6, garrison:7,garrisonHp:1.5,capMult:.6, value:2.4,slots:{mil:4,eco:1,fort:5},ecoMult:.8, heal:.06, repairs:true,
      roster:['rifle','mg','at','sniper','flagb','tech','ltank','mtank','htank','spg','how','lheli','heli','vtol','qaa','flak','sam','airship','rover'],naval:['boat','monitor','bmar','lcvp'],
      garrisonSeq:['rifle','mg','at','rifle','mg','at'],prod:{every:48,cap:4,seq:['rifle','mg','at','ltank']}},
    town:    {label:'Town',    r:18.9,income:15,mp:2.5,garrison:3,garrisonHp:1,  capMult:1.1,value:1.8,slots:{mil:3,eco:4,fort:2},ecoMult:1.4,heal:.035,repairs:false,
      roster:['rifle','mg','at','sniper','flagb','tech','ltank','qaa','flak','rover'],naval:['boat','bmar'],
      garrisonSeq:['rifle','mg','rifle'],prod:{every:35,cap:3,seq:['rifle','rifle','mg']}},
    airbase: {label:'Airbase', r:13,income:10,mp:1,  garrison:5,garrisonHp:1.25,capMult:.8,value:2.2,slots:{mil:2,eco:1,fort:3},ecoMult:1,  heal:.045,repairs:true,
      roster:['rifle','mg','qaa','flak','intc','cas','bomb','rover'],naval:[],
      garrisonSeq:['rifle','mg','rifle','at','mg'],prod:{every:45,cap:2,seq:['rifle','mg','flak']},
      // planes = aircraft based here without a hangar; terminals = planes serviced at once (the rest circle until one frees up);
      // runway = runway length (m)
      planes:2, terminals:3, runway:44},
  },
  // Port is a modifier on Fortresses, Towns and HQs that touch water (never Airbases): they can build a Dockyard.
  // fortressFortSlots = extra fortification plots for a Port Fortress (coastal defence). tradeMult = Port Town income and trade
  // buildings (Markets) multiplier.
  port:{fortressFortSlots:2, tradeMult:1.25},
  // Map generation: share of non-HQ bases that become Airbases / Fortresses (the rest are Towns). A base is a Port when water
  // deeper than portWater (raw land value) lies between portReachMin and portReachMax metres past its ring.
  mapMix:{airbase:.16, minAirbases:2, fortress:.34, minPorts:2, portWater:-.12, portReachMin:6, portReachMax:28, portFallbackReach:40},
  // ---------------- Rush ----------------
  // One army attacks a line of sectors, the other holds them. tickets = the attackers' reinforcements; each attacking unit lost
  // costs cost[armour] of them (structures nothing); taking a whole sector adds `bonus`. Out of tickets: the defenders win.
  // Only the current sector's objectives can be taken (and once taken they stay taken); the defenders can't take ground back.
  // Economy: the attackers earn attIncome x their bases plus attStipend $/s; the defenders defIncome x theirs plus defStipend $/s,
  // and defStipendSector more for each sector they have fallen back from (their line gets shorter, not weaker).
  // (v25.0) horde mode (the Mange). waves: rounds to survive; prep: s before the first; breakT: s between rounds; waveCap: a round ends
  // after this long whatever is still alive; mopUp: or once this few (+1 per army) of its creatures are left. Budget of round w for P
  // armies = base x (1+grow)^(w-1) x P^scale x (1+anger); cost = budget each creature uses; from = first round it appears; mix = share
  // of the budget at round 1 -> the last round. cap: most creatures alive at once per army (the rest wait in the Pits). paySec: a
  // surviving base pays this many seconds of its income and manpower when the round ends. angerPit: budget gained for every Pit
  // destroyed. corpseT: s a fallen soldier lies before he is past raising; corpseMax: bodies tracked; miteEvery: budget per Mite.
  // ---------------- Grand Strategy (v25.23): the nation layer. Only used when createGame gets opts.civ ----------------
  // Every civ number lives here. Metrics run 0-100 unless noted; `drivers` in the SIM explain each one to the player.
  civ:{
    tick:1,                       // the nation layer updates once a second (SIM time)
    startMoney:700,               // every civilization starts with at least this much (enough for a Colonist and a building)
    startZones:2,                 // bases each civilization starts with besides its capital (nearest ones)
    taxes:[.1,.15,.2,.25,.3,.35,.4], taxDefault:.2,
    // tax: income x (taxBase + taxK x rate); happiness - (rate - .2) x taxHappy
    taxBase:.6, taxK:2, taxHappy:120,
    // upkeep per second: unit cost x unitUpkeep (static defences excluded), each finished building buildUpkeep
    unitUpkeep:.00022, buildUpkeep:.018,
    // happiness: base, amenities (markets, hospitals, cities; capped), peace bonus, war weariness (per minute at war, capped),
    // deficit, each sanction against you, each recently occupied base (occupiedT s)
    happyBase:52, amenity:{market:3,hosp:2,city:3}, amenityCap:16, peaceBonus:6, weariness:1.4, wearinessCap:24, deficit:12, sanctioned:5,
    occupied:3, occupiedT:300,
    // smoothing: metrics move toward their target by this share per second
    ease:.04,
    // consequences: income x (incBase + incK x happiness), manpower likewise, production speed x (prodBase + prodK x order),
    // unit damage x (dmgBase + dmgK x morale) (1.0 at 50)
    incBase:.75, incK:.004, manBase:.8, manK:.004, prodBase:.8, prodK:.004, dmgBase:.88, dmgK:.0024,
    // unrest: public order under riotAt: a riot at a random base every riotEvery s (pauses its production riotT s, costs riotCost)
    riotAt:30, riotEvery:45, riotT:30, riotCost:120,
    // loyalty under flipAt: the most exposed base can defect to the civ with the most cultural influence over you (every flipEvery s)
    flipAt:22, flipEvery:60, flipChance:.35,
    // science per second: base + per base type (cities count citySci); culture per second likewise
    sciBase:1, sci:{hq:1.2,town:.5,fortress:.2,airbase:.4}, citySci:1.6, cult:{hq:.8,town:.6,fortress:.1,airbase:.1}, cityCult:1.8, marketCult:.25,
    // research: tier costs x techCost; Innovation and Stability speed it (innoK, stabK at 100)
    tierCost:[150,300,550,850,1300], techCost:2, innoK:.35, stabK:.25,
    // trade agreements: each adds tradeInc $/s to both (x ports owned share); sanctions cut the target's income by sanctionK each
    tradeInc:.35, portTrade:.08, sanctionK:.08,
    // settlements: a Colonist inside an unclaimed site's ring for settleT s founds it (no enemies at war in the ring); it pays
    // growK of its income until growT s have passed
    settleT:8, growT:180, growK:.5,
    // diplomacy: relations -100..100 drift toward a target at relDrift per second. Targets: shared border (neighbours within
    // borderR m) border (x 1 + landK as the unclaimed sites run out), warlord / zealot governments (toward everyone) and covet (a
    // warlord or zealot toward a neighbour it outguns 1.3:1), trade, borders, nap, def, ally, war, rival, sanction, kills (decaying)
    relDrift:.12, borderR:170, rel:{landK:1.5,warlord:-10,zealot:-6,covet:-8,border:-8,trade:12,borders:6,nap:10,def:16,ally:26,war:-60,rival:-30,sanction:-22,partner:10,tribute:14},
    killRel:.4, killDecay:.995, trespass:.04, trespassMsg:45,
    // what a proposal needs (target's relation toward you + personality bias + strategy) to be accepted
    accept:{nap:0,trade:-5,borders:5,exchange:-10,partner:25,def:25,ally:45,peace:-999,assist:30,demand:-999,surrender:-999},
    offerT:60,                     // a proposal to you waits this long for an answer
    warnRel:-6, rivalRel:-25, breakPrestige:12, warPrestige:4,
    // AI: thinks every aiEvery s; declares war when its strength beats the target's by warRatio (x personality) and relations are
    // under warRel; sues for peace below peaceRatio or after weary s at war; surrenders when it holds under surrenderShare of its peak
    // reask: s before it repeats the same proposal to the same civilization (reaskHuman when that civilization is a player)
    aiEvery:12, reask:120, reaskHuman:300, warRatio:1.35, warRelAt:-25, peaceRatio:.7, weary:900, surrenderShare:.35, colonists:2, colonistCost:250,
    // victory (configurable). military: hold milShare of all bases for milHold s, or be the last civ standing
    victory:{milShare:.6, milHold:60, ecoTreasury:50000, ecoHold:180, cultTarget:45000, cultLead:1.5, cultPrestige:60,
      diploShare:.5, assemblyEvery:600, hegeShare:.75, sciTech:'ark'},
    // the eight civilizations (flag key -> personality and national bonus); the five armies plus three new nations
    // ---------------- Grand Strategy stage 2 (v25.26): espionage and hybrid warfare ----------------
    // Agents are unmarked cars (unit `agent`), invisible and untouchable to everyone else. One "in place" (inside a rival base's ring
    // + inPad m) can run covert ops on that civilization. Odds: p + rankP x rank + (your intelligence - their security) / oddsK (+ agentK when
    // a hybrid action has an agent on the ground), clamped to minP..maxP. Exposure: expS on success / expF on failure (x 1 - rankExp x rank),
    // + (their security - your intelligence) / expK. A failed covert op also costs the agent with arrestF. Exposed = an incident (rel).
    spy:{
      // agents ordered across water take a ferry: hidden for distance / speed x ferryK + ferryT s, then appear near the destination
      ferryK:1.3, ferryT:20,
      inPad:8, ranks:[0,2,5], rankNames:['Recruit','Operative','Spymaster'], rankP:.1, rankExp:.25, oddsK:200, expK:400, agentK:.1, minP:.08, maxP:.95, arrestF:.4,
      // passive counter-intelligence: every detectEvery s each foreign agent in your territory may be spotted
      // (detBase x security / detSec x (1 - detRank x rank), x onOpK while it runs an op); a spotted agent still there after arrestT s is arrested
      detectEvery:30, detBase:.22, detSec:60, detRank:.3, onOpK:1.5, arrestT:40, presenceRel:-10,
      ops:{
        steal:   {name:'Steal technology', cost:450, T:45, p:.55, expS:.15, expF:.6, rel:-20, agent:true},
        sabotage:{name:'Sabotage',         cost:300, T:30, p:.65, expS:.15, expF:.55, rel:-25, agent:true, stall:90, bldDmg:1},
        incite:  {name:'Incite unrest',    cost:250, T:30, p:.7,  expS:.12, expF:.5,  rel:-20, agent:true, order:-15, loyalty:-6, dur:180, riot:30},
        assassin:{name:'Assassination',    cost:500, T:45, p:.5,  expS:.25, expF:.7,  rel:-35, agent:true, dur:240, sci:.7, order:-15, inc:.85},
        recon:   {name:'Recon dossier',    cost:150, T:20, p:.85, expS:.05, expF:.35, rel:-10, agent:true, dur:300, reveal:90, revealR:70},
        sweep:   {name:'Counter-spy sweep',cost:100, T:20, p:.6,  home:true, knownP:.95},
        kill:    {name:'Eliminate an enemy agent', cost:200, T:15, p:.75, home:true},
        prop:    {name:'Propaganda',       cost:350, p:.75, expS:.12, expF:.4, rel:-15, morale:-12, loyalty:-10, dur:240},
        home:    {name:'Home propaganda',  cost:250, p:1, identity:8, morale:6, dur:300, self:true},
        destab:  {name:'Destabilisation',  cost:500, p:.6, expS:.2, expF:.5, rel:-30, order:-15, stability:-10, dur:240, revoltAt:35, revolt:.35},
        cyber:   {name:'Cyber attack',     cost:400, p:.6, expS:.15, expF:.45, rel:-20, tech:'crypto', radar:90, map:60, mapK:.5, slow:90, slowK:.6},
        fund:    {name:'Fund their enemy', amounts:[500,1500], p:.9, expS:.12, expF:.3, rel:-20},
        rebels:  {name:'Arm rebels',       cost:800, p:.8, expS:.25, expF:.6, rel:-35, band:{rifle:3,mg:1,at:1,tech:1}, spawnR:16}},
      embargo:{rel:-20, incK:.15, tradeK:.5},
      // guarantee: a public promise to join the war if the guaranteed civilization loses a base; callT s to answer
      guar:{relBonus:12, callT:60, abandonPrestige:12, abandonRel:-30, abandonAll:-5, aiHonourStr:.7, aiHonourRel:50},
      // AI: thinks every `every` s (keeping `reserve` $ in hand); keeps agents x personality (spy) x difficulty (diffK); ops by personality (prefs)
      // an AI that exposes your spying and judges you weaker (its strength >= prepRatio x yours) quietly mobilises for prepT s
      // (production x prepProd) and then declares war; otherwise it holds a grudge (grudgeT s) and retaliates in kind
      ai:{every:30, chance:.55, reserve:120, diffK:{easy:.5,normal:1,hard:1.5}, agentCost:300, prepRatio:1.1, prepT:180, prepProd:1.25, grudgeT:600, warnIntel:10,
        prefs:{warlord:['sabotage','rebels','assassin','recon'], merchant:['fund','recon','steal','prop'], scholar:['steal','recon','cyber','sweep'],
          diplomat:['sweep','recon','prop','home'], zealot:['prop','incite','destab','home'], builder:['cyber','sabotage','steal','recon']},
        agents:{warlord:2, merchant:1, scholar:2, diplomat:2, zealot:2, builder:1}},
      codenames:['Magpie','Kestrel','Ferret','Lantern','Juniper','Cobalt','Wren','Halcyon','Tinker','Moth','Saffron','Vesper','Quill','Badger','Sable','Larkspur','Ember','Nettle','Osprey','Gimlet']},
    personalities:{
      warlord:  {label:'Warlord',  war:1.6, trade:.7, res:['mil','eng','int','eco','inf','sci','civ','dip'], tax:.25, accept:-12, expand:1.1},
      merchant: {label:'Merchant', war:.6,  trade:1.7,res:['eco','civ','dip','inf','sci','eng','cul','mil'], tax:.2,  accept:8,   expand:1},
      scholar:  {label:'Scholar',  war:.7,  trade:1.1,res:['sci','civ','inf','eco','eng','dip','cul','mil'], tax:.2,  accept:4,   expand:.9},
      diplomat: {label:'Diplomat', war:.5,  trade:1.3,res:['dip','cul','eco','civ','sci','inf','int','mil'], tax:.15, accept:14,  expand:.9},
      zealot:   {label:'Zealot',   war:1.2, trade:.6, res:['cul','mil','dip','civ','inf','sci','eco','eng'], tax:.25, accept:-6,  expand:1},
      builder:  {label:'Builder',  war:.9,  trade:1,  res:['inf','eng','eco','mil','civ','sci','cul','dip'], tax:.2,  accept:2,   expand:1.5}},
    civs:{
      dawgs:   {pers:'builder',  bonus:{prod:.1,loyal:6}, note:'Stubborn: production +10%, loyalty +6'},
      legion:  {pers:'warlord',  bonus:{dmg:.06,morale:6}, note:'Shock troops: damage +6%, morale +6'},
      ash:     {pers:'zealot',   bonus:{cult:.25,identity:8}, note:'God-king cult: culture +25%, identity +8'},
      covenant:{pers:'zealot',   bonus:{infl:.3,order:6}, note:'Crusaders: cultural influence +30%, public order +6'},
      storm:   {pers:'builder',  bonus:{inc:.08,build:.15}, note:'Motor works: income +8%, buildings go up 15% faster'},
      tide:    {pers:'merchant', bonus:{trade:.5,inc:.05}, note:'Sea traders: trade +50%, income +5%'},
      canton:  {pers:'diplomat', bonus:{diplo:.5,sec:10}, note:'Mountain league: relations improve 50% faster, security +10'},
      lumen:   {pers:'scholar',  bonus:{sci:.25,inno:8}, note:'Academy: science +25%, innovation +8'}},
    // research: eight categories x five tiers. A tech needs the one below it in its category. eff keys: inc man prod dmg sci cult
    // happy order loyal morale intel sec trade upkeep diplo infl build inno identity hp(units, at spawn). unlock = buildings and
    // units it allows (in this mode they are locked until researched). The Orbital Ark (sci 5) also needs arkNeeds techs.
    cats:{mil:'Military',civ:'Civilian',eco:'Economy',sci:'Science',dip:'Diplomacy & Governance',int:'Intelligence',inf:'Infrastructure',cul:'Culture & Education'},
    arkNeeds:24,
    techs:[
      {id:'motor',  cat:'mil',t:1,name:'Mechanised Warfare',eff:{},unlock:['motorpool'],desc:'Motor Pools: technicals, light tanks and AA vehicles.'},
      {id:'ballist',cat:'mil',t:2,name:'Ballistics',eff:{dmg:.04},unlock:['foundry','mtank'],desc:'Artillery Foundries and medium tanks; damage +4%.'},
      {id:'armour', cat:'mil',t:3,name:'Heavy Armour',eff:{hp:.06},unlock:['htank','sam'],desc:'Heavy tanks and heavy AA; units +6% health.'},
      {id:'doctrine',cat:'mil',t:4,name:'Combined Arms Doctrine',eff:{dmg:.06,morale:6},unlock:['vtol'],desc:'VTOL transports; damage +6%, morale +6.'},
      {id:'strat',  cat:'mil',t:5,name:'Tactical Nukes',eff:{dmg:.04},unlock:['silo','airship'],desc:'Nuke Silos and the Zeppelin; damage +4%.'},
      {id:'medicine',cat:'civ',t:1,name:'Field Medicine',eff:{happy:3},unlock:['hosp'],desc:'Hospitals; happiness +3.'},
      {id:'housing',cat:'civ',t:2,name:'Public Housing',eff:{man:.1,happy:2},unlock:['housing'],desc:'Housing; manpower +10%, happiness +2.'},
      {id:'policing',cat:'civ',t:3,name:'Civil Policing',eff:{order:8},unlock:[],desc:'Public order +8.'},
      {id:'welfare',cat:'civ',t:4,name:'Welfare State',eff:{happy:6,loyal:5},unlock:[],desc:'Happiness +6, loyalty +5.'},
      {id:'utopia', cat:'civ',t:5,name:'Arcology Cities',eff:{happy:6,man:.15,cult:.15},unlock:[],desc:'Happiness +6, manpower +15%, culture +15%.'},
      {id:'commerce',cat:'eco',t:1,name:'Commerce',eff:{inc:.05},unlock:['market'],desc:'Markets; income +5%.'},
      {id:'industry',cat:'eco',t:2,name:'Industry',eff:{prod:.08},unlock:['plant'],desc:'Factories; production +8%.'},
      {id:'banking',cat:'eco',t:3,name:'Central Banking',eff:{inc:.08,upkeep:-.15},unlock:[],desc:'Income +8%, upkeep -15%.'},
      {id:'logistics',cat:'eco',t:4,name:'Global Logistics',eff:{trade:.4,inc:.05},unlock:[],desc:'Trade +40%, income +5%.'},
      {id:'megacorp',cat:'eco',t:5,name:'Megacorporations',eff:{inc:.12,trade:.3},unlock:[],desc:'Income +12%, trade +30%.'},
      {id:'method', cat:'sci',t:1,name:'Scientific Method',eff:{sci:.1},unlock:[],desc:'Science +10%.'},
      {id:'compute',cat:'sci',t:2,name:'Computing',eff:{sci:.12,inno:5},unlock:[],desc:'Science +12%, innovation +5.'},
      {id:'labs',   cat:'sci',t:3,name:'Research Labs',eff:{sci:.15,inno:5},unlock:[],desc:'Science +15%, innovation +5.'},
      {id:'fusion', cat:'sci',t:4,name:'Fusion Power',eff:{prod:.08,inc:.05,sci:.1},unlock:[],desc:'Production +8%, income +5%, science +10%.'},
      {id:'ark',    cat:'sci',t:5,name:'The Orbital Ark',eff:{prestige:20},unlock:[],desc:'A ship to carry your people to the stars. Completing it wins a Scientific Victory (needs 24 other techs).',costK:2},
      {id:'embassy',cat:'dip',t:1,name:'Embassies',eff:{diplo:.3,intel:6},unlock:['dip:partner'],desc:'Strategic partnerships; relations improve 30% faster, intelligence +6.'},
      {id:'treaty', cat:'dip',t:2,name:'Treaty Law',eff:{diplo:.2},unlock:['dip:def'],desc:'Mutual defence treaties; relations +20% faster.'},
      {id:'federal',cat:'dip',t:3,name:'Federal Government',eff:{loyal:6,order:4},unlock:['dip:ally'],desc:'Alliances; loyalty +6, order +4.'},
      {id:'assembly',cat:'dip',t:4,name:'World Assembly',eff:{prestige:10,diplo:.2},unlock:[],desc:'Prestige +10; votes at the World Assembly count double.'},
      {id:'hegemon',cat:'dip',t:5,name:'Hegemony',eff:{prestige:10,infl:.2},unlock:['dip:demand'],desc:'Territorial demands; prestige +10, influence +20%.'},
      {id:'signals',cat:'int',t:1,name:'Signals Intelligence',eff:{intel:10},unlock:['radar'],desc:'Radar Stations; intelligence +10.'},
      {id:'recon',  cat:'int',t:2,name:'Reconnaissance',eff:{intel:10,sec:5},unlock:['watchtower'],desc:'Watchtowers; intelligence +10, security +5.'},
      {id:'crypto', cat:'int',t:3,name:'Cryptography',eff:{intel:12,sec:6},unlock:[],desc:'Cyber attacks; intelligence +12, security +6.'},
      {id:'counter',cat:'int',t:4,name:'Counter-Intelligence',eff:{sec:12,order:4},unlock:[],desc:'Security +12, order +4.'},
      {id:'network',cat:'int',t:5,name:'Global Intelligence Network',eff:{intel:20,sec:8},unlock:[],desc:'Intelligence +20, security +8.'},
      {id:'roads',  cat:'inf',t:1,name:'Road Building',eff:{build:.1},unlock:[],desc:'Buildings go up 10% faster.'},
      {id:'shipyard',cat:'inf',t:2,name:'Shipbuilding',eff:{trade:.15},unlock:['dockyard'],desc:'Dockyards; trade +15%.'},
      {id:'rotary', cat:'inf',t:3,name:'Rotary Flight',eff:{},unlock:['helipad'],desc:'Helipads: helicopters.'},
      {id:'aviation',cat:'inf',t:4,name:'Jet Aviation',eff:{},unlock:['hangar'],desc:'Hangars: interceptors, close air support and bombers.'},
      {id:'megaproj',cat:'inf',t:5,name:'Megaprojects',eff:{build:.2,prod:.08},unlock:[],desc:'Buildings 20% faster, production +8%.'},
      {id:'schools',cat:'cul',t:1,name:'Public Schools',eff:{cult:.15,sci:.05},unlock:[],desc:'Culture +15%, science +5%.'},
      {id:'press',  cat:'cul',t:2,name:'Free Press',eff:{cult:.15,identity:5},unlock:[],desc:'Culture +15%, national identity +5.'},
      {id:'broadcast',cat:'cul',t:3,name:'Broadcasting',eff:{infl:.3,morale:4},unlock:[],desc:'Cultural influence +30%, morale +4.'},
      {id:'heritage',cat:'cul',t:4,name:'National Heritage',eff:{identity:8,prestige:8,cult:.15},unlock:[],desc:'Identity +8, prestige +8, culture +15%.'},
      {id:'icons',  cat:'cul',t:5,name:'Global Icons',eff:{infl:.4,cult:.25,prestige:10},unlock:[],desc:'Influence +40%, culture +25%, prestige +10.'}]},
  horde:{waves:10, prep:75, breakT:50, waveCap:210, mopUp:3, base:40, grow:.27, scale:.92, cap:170, spawnT:26, paySec:105, startMoney:1.4,
    diff:{easy:.7,normal:1,hard:1.35}, angerPit:.12, corpseT:45, corpseMax:120, miteEvery:9, miteR:55, burn:['flame','artillery','bomb','missile','shell','rocket','hrocket','acid','shipgun','mac'],
    cost:{husk:1,runner:1,spitter:3,quill:2,brute:15}, from:{husk:1,runner:1,spitter:1,quill:2,brute:3},
    mix:{husk:[.7,.34],runner:[.22,.2],spitter:[.08,.16],quill:[.1,.16],brute:[0,.18]}, endless:.2},
  rush:{tickets:150, bonus:75, cost:{inf:1,veh:2,boat:2,hvy:3,air:3,hair:3,plane:3}, attMoney:1000, defMoney:500, attIncome:.8, attStipend:3.4, defIncome:.5, defStipend:1.0, defStipendSector:.8,
    holdEvery:22, holdSize:5, fallBackR:40, gateShell:.3, aiWave:6, aiMinWave:9,
    // sector clock: the attackers have time[i] s to take sector i, plus objTime for each of its objectives they take short of
    // the last; it resets when a sector falls. At 0:00 the defenders win, unless the attackers stand inside an objective they
    // have started taking: then overtime runs while they stay (otGrace s to step back in), up to `overtime` s.
    // aiHurry: the AI attacker throws in everything it has once the clock is this low. aiGroupLife: a Rush attack group older
    // than this, or down to fewer than AIB.minAttack troops, breaks up so its stragglers stop holding up the next wave.
    time:[420,420,420,480], objTime:90, overtime:90, otGrace:3, aiHurry:150, aiGroupLife:240,
    squad:['rifle','rifle','rifle','rifle','at','at','mg','tech','ltank']},   // the attackers' extra landing force at their FOB
  unitCap:300, aiUnitCap:260,
  // ballistic missiles: every HQ builds one each `every` seconds (stockpile up to `max`). Flight time = flightBase + distance/flightSpeed.
  // facilityDown = seconds a facility in the blast stays knocked out. aiMinScore = how juicy a target must be before the AI fires.
  // ICBMs: only an HQ with a Nuke Silo (a Base Upgrade: siloCost, siloTime s) builds them, one every `every` s up to max.
  // A launch takes launchDelay s (doors open, steam, the missile rises) before the flight starts.
  // Base auto-turrets raised by Garrison Drill. Towns and Airbases: one on top of every guard tower (tier 1 at Drill II, tier 2 at
  // Drill III; tier 2 is their cap, cap[type]). HQs and Fortresses: tier 2 sentry turrets on the wall walk at Drill II and tier 3
  // siege guns on the towers at Drill III, at mounts [a, height, b, yaw] (the walls' frame; height in model units, x WALL_KY).
  // towerTop = turret height above a guard tower's platform; lift = height of a mount's base under the turret. A destroyed turret is
  // rebuilt once the base has not been attacked for `quiet` s: one at a time under scaffolding, the most powerful first,
  // taking buildTime[tier] s each (paused if the base comes under attack again). Each turret can be specialised once, for specCost[tier]: ai (anti-infantry),
  // av (anti-vehicle) or aa (anti-air), which changes its gun. The AI specialises once it has aiAt x the cost.
  turrets:{cap:{town:2,airbase:2,hq:3,fortress:3}, towerTop:1.62, lift:{2:.28,3:1.383,fort2:.384}, rebuild:60, quiet:10, buildTime:[0,10,14,18], specCost:[0,140,200,300], aiAt:3,
    mounts:{hq:{sentry:[[11.524,2.91,7.76,0],[11.524,2.91,-7.76,0],[3.686,2.91,-14.434,1.571],[-6.014,2.91,14.434,-1.571]],
                siege:[[11.058,6.2,13.968,-0.893],[11.058,6.2,-13.968,0.893],[-11.058,6.6,13.968,4.051],[-11.058,6.6,-13.968,2.232]]},   // (v25.9) on the firebase gun towers
            fortress:{sentry:[[11.268,2.4,-11.268,0.785],[-11.268,2.4,-11.268,2.356],[-11.268,2.4,11.268,3.927],[11.268,2.4,11.268,-0.785]],
                siege:[[14.939,5.0,6.189,-0.393],[14.939,5.0,-6.189,0.393],[-14.939,5.4,-6.189,2.749],[-14.939,5.4,6.189,3.534]]}},
    tiers:{
      1:{name:'Auto Turret',     hp:600, range:25,dmg:3,  rof:.18,acc:.6, splash:0,  weapon:'hmg', arm:6},
      2:{name:'Twin Autocannon', hp:950, range:29,dmg:11, rof:.42,acc:.68,splash:.8, weapon:'autocannon', arm:9},
      3:{name:'Siege Gun',       hp:1500,range:36,dmg:85, rof:3,  acc:.8, splash:2.5,weapon:'shell', arm:12}},
    specs:{
      ai:{name:'Anti-Infantry',1:{dmg:3,rof:.12,range:26,weapon:'hmg',splash:.5},2:{dmg:6,rof:.2,range:29,weapon:'hmg',splash:1.2},3:{dmg:45,rof:2.2,range:36,weapon:'shell',splash:4.5}},
      av:{name:'Anti-Vehicle', 1:{dmg:85,rof:2.8,range:26,weapon:'rocket',splash:1},2:{dmg:120,rof:2.6,range:30,weapon:'apshell',splash:.5},3:{dmg:230,rof:3.4,range:38,weapon:'apshell',splash:1}},
      aa:{name:'Anti-Air',     1:{dmg:42,rof:.8,range:34,weapon:'aa',splash:0,airOnly:true},2:{dmg:28,rof:.5,range:40,weapon:'flak',splash:3,airOnly:true},3:{dmg:260,rof:2.4,range:55,weapon:'sam',splash:0,airOnly:true}}}},
  // Airbase apron: extra refuel / rearm stands along the apron, bought in steps (stands: 3 -> 5 -> 7 -> 9 -> 11)
  apron:{stands:[3,5,7,9,11], cost:[220,340,460,600], time:[35,50,60,70], gap:5},   // (26.72) two more steps (9, 11 stands); gap = m between stands along the apron
  // Veterancy (Halo Wars style). Units earn experience from the damage they deal to enemies, weighted by what the target is
  // worth (its cost per hit point; structures and trains count as structValue), plus killBonus x its worth for the kill.
  // ranks = experience needed for Veteran, Elite and Legendary, in multiples of the unit's own cost (at least minCost), so a
  // cheap rifleman ranks up fast and a heavy tank must earn it. Each rank multiplies damage (dmg), maximum health (hp) and
  // reload time (rof), and adds to hit chance (acc). On promotion it heals `heal` of the health it is missing.
  // Base turrets, static guns, rovers, trains and carriers don't rank.
  veterancy:{ranks:[0,2,5,10], minCost:40, killBonus:.25, structValue:80, heal:.4,
    dmg:[1,1.15,1.3,1.5], hp:[1,1.1,1.2,1.35], rof:[1,.94,.88,.8], acc:[0,.03,.06,.1], names:['Recruit','Veteran','Elite','Legendary'],
    // a unit that reaches Legendary takes the name of a famous soldier, commander, ace or admiral: one that fits the unit if any
    // are left (sniper, intc, strike, heli, tank, arty, airship, mg lists), else one of its kind's (each army uses a
    // name once; when a list runs out the names come round again with II, III...)
    heroes:{inf:['Alvin York','Audie Murphy','Desmond Doss','Chesty Puller','Dan Daly','Mad Jack Churchill','John Basilone','Henry Johnson','Joan of Arc','Leonidas','Spartacus','William Wallace','Sun Tzu'],
      veh:['George Patton','Creighton Abrams','Georgy Zhukov','Bernard Montgomery','Philippe Leclerc','Lafayette Pool','Ulysses Grant','Jeb Stuart','Charles de Gaulle','Hannibal','Alexander','Genghis Khan','Napoleon','Wellington','Khalid ibn al-Walid','Saladin','Belisarius'],
      air:['Manfred von Richthofen','Eddie Rickenbacker','Richard Bong','Alexander Pokryshkin','Douglas Bader','Chuck Yeager','René Fonck','Georges Guynemer','Pappy Boyington','Robin Olds','Lydia Litvyak','Billy Bishop','Sailor Malan'],
      sea:['Horatio Nelson','Chester Nimitz','William Halsey','David Farragut','John Paul Jones','Yi Sun-sin','Francis Drake','Tōgō Heihachirō','Andrew Cunningham','Arleigh Burke','Raymond Spruance'],
      // v23.75: names that fit the unit come first (then its kind's list above): snipers, interceptors (each army's first ace
      // interceptor is always Mike Fly), strike aircraft, helicopters, tanks, artillery, Zeppelins and machine gunners
      sniper:['Chris Kyle','Carlos Hathcock','Simo Häyhä','Vasily Zaitsev','Lyudmila Pavlichenko','Billy Sing','Francis Pegahmagabow','Adelbert Waldron','Chuck Mawhinney','Rob Furlong'],
      intc:['Chuck Yeager','Richard Bong','Robin Olds','Pappy Boyington','Douglas Bader','Sailor Malan','Lydia Litvyak','Ivan Kozhedub','Alexander Pokryshkin','Eddie Rickenbacker','Manfred von Richthofen','Billy Bishop','René Fonck','Georges Guynemer'],
      strike:['Jimmy Doolittle','Guy Gibson','Leonard Cheshire','Curtis LeMay','Pappy Gunn','Robert Morgan','Hap Arnold','Billy Mitchell'],
      heli:['Ed Freeman','Bruce Crandall','Hugh Thompson','Michael Novosel','Patrick Brady','Igor Sikorsky'],
      tank:['George Patton','Creighton Abrams','Lafayette Pool','Zinoviy Kolobanov','Dmitry Lavrinenko','Philippe Leclerc','Percy Hobart','J.F.C. Fuller','Ernest Swinton'],
      arty:['Henry Knox','Napoleon','Alexander Hamilton','Molly Pitcher','Jean-Baptiste de Gribeauval','John Pelham'],
      airship:['Hugo Eckener','Ferdinand von Zeppelin','Alberto Santos-Dumont','Umberto Nobile','Ernst Lehmann'],
      mg:['John Basilone','Tony Stein']}},
  missile:{outerK:2.2, outerDmg:.2, falloff:.9, friendlyFire:true, aiOwnPenalty:1.6, siloCost:2800, siloTime:90, launchDelay:4.5, aiSiloAfter:480, every:240, max:2, dmg:650, splash:13, flightBase:5, flightSpeed:70, facilityDown:45, aiMinScore:7,
    // AI targeting: checks every aiEvery s, samples aiCandidates enemies, scores targets within splash*aiAim by unit weight
    // (aiWeights by armour, 1 otherwise) + facilityValue per live facility; skips spots with more than aiOwnMax own units;
    // aiGrace multiplies scores near the player's home early on (same window as ai.graceTime/graceRadius); aiJitter = aim error (m)
    aiEvery:3, aiCandidates:90, aiAim:.85, aiWeights:{inf:1,veh:2,hvy:3,boat:2,struct:2}, facilityValue:2, aiOwnMax:4, aiGrace:.6, aiJitter:3,
    aiMinScoreReckless:3},   // the AI fires missiles at much smaller targets (aiMinScore without reckless)
  // auto-retaliation: units hit from beyond their sight hunt the shooter. leash = how far from their post idle units chase,
  // garrisonLeash = extra distance past the zone ring for garrisons, memory = seconds a hit is remembered, alertR = allies within this
  // radius join in
  retaliate:{leash:65, garrisonLeash:45, memory:8, alertR:20,
    idleLeash:20, garrisonPad:14,   // normal (non-retaliation) chase leash: idle units from their post, garrisons past the zone ring
    alertEvery:2, alertRefresh:.5,  // a hit unit calls for help at most every alertEvery s; allies take the new shooter if theirs is older than memory*alertRefresh
    boatReach:25},                  // units with less range than this ignore boats offshore
  // ---------------- starting forces ----------------
  // aiThink/aiWave: seconds until each AI first thinks / launches its first offensive, +stagger per army index
  // ---------------- carrier battles (open sea, no fog) ----------------
  // Each army has one Aircraft Carrier: a slow floating airbase that builds aircraft and gunboats by itself, speed times as fast
  // as an Airbase, on `hangars` aircraft lines (each plane takes its normal build time / speed). Sink every enemy carrier to win.
  // seq = aircraft built in turn. maxPlanes / maxBoats = per carrier. deckSpots planes park on the deck (the rest wait below);
  // deck = deck height (m); deckFrom/deckTo/deckSide = parking along/across the deck; launchGap = s between catapult launches;
  // catchR = how close a returning plane must come to land. airCover = how far fighters chase raiders around their carrier,
  // coverAhead = fighters patrol this far ahead of it toward the enemy. casCarrierBias < 1: strike jets prefer the carrier.
  // startX = share of the map from the centre where fleets start, spacing = gap between carriers of one team.
  // AI: closes to aiStandoff of the nearest enemy carrier in steps of aiStep (re-planned every aiMoveEvery s, weaving aiWeave),
  // and sends gunboats in waves of aiWave.
  // guard (as in Zero-K): units follow a friendly unit, keep station in a ring around it (its radius + theirs + pad, a little
  // ahead of where it's going: lead s of its motion), and fight off enemies within radius of it, chasing no further than leash
  // from it. Re-planned every `every` s; they only re-path when their station has moved more than slack.
  guard:{every:1, pad:3, lead:1.5, radius:45, leash:60, slack:5},
  // ---- carrier battles (v23.32) ----
  // One giant carrier per team, anchored along its own edge of the sea: shipLen x the map's height long, `beam` wide, its
  // flight deck `deck` above the water, `edge` in from the map edge. In a team battle each player commands one section of
  // the ship (its own hangar bays, deck, guns and the subsystems that stand in it). The ship cannot be sunk by shooting the
  // hull: knock out its subsystems until the breach reaches breachNeed, which exposes the reactor, and destroy the reactor.
  // Boarding parties (dropships) can sabotage the reactor before that, at boardReactor of the damage, and are the only
  // way to reach inner systems (life support).
  carrier:{shipLen:.84, beam:74, deck:9, edge:58, bowLen:.1,
    // aircraft: every hangar bay still standing builds speed aircraft-build-seconds per second, in the order `seq`, up to
    // maxPlanes per player (maxPlanesTeam in a team battle; at most maxDrop dropships). They park in deckRows (shares of the
    // beam, toward the enemy side) every deckGap along their section, and launch off the deck edge beside a hangar bay.
    // Losing the comms relay multiplies production by commsProd, each engine lost by (1 - engineProd).
    speed:3, seq:['cas','bomb','intc','cas','pbomb','dropship','cas','intc'], maxPlanes:60, maxPlanesTeam:30, maxDrop:3, maxIntc:6, maxIntcTeam:3, strikeWave:10, strikeWaveTeam:5, waveWindow:8,
    startPlanes:12, startPlanesTeam:6, deckRows:[.15,.29], deckGap:9, deckClear:11, launchGap:.35, catchR:18, rearmSpeed:3, sortieMult:3.6,
    // carrier aircraft head home below breakOff of their HP (land battles use air.breakOff). Strike aircraft that have been
    // ready on deck for waveMaxWait s launch without waiting for a wave; types in waveFree never wait for one.
    breakOff:.2, waveMaxWait:15, waveFree:['cas'], launchPerBay:3, launchSpread:7,
    commsProd:.6, engineProd:.12,
    // scramble: with an enemy (ship or aircraft) within scrambleR of a section, planes still rearming on deck cut it short and
    // launch at once (needs the comms relay). scramblePatch: damaged planes get a quick patch-up to this share of their HP.
    scrambleR:220, scramblePatch:.6,
    // strike aircraft on Auto (attack jets, bombers, dropships) wait on deck until strikeWave of them (strikeWaveTeam in a team
    // battle) are ready, then all launch within waveWindow s: a strike that trickles out one by one only feeds the enemy fighters.
    // maxIntc / maxIntcTeam: at most this many interceptors per section, so the deck isn't all fighters
    // gunboats: one every boat build-time / speed s per section (none once the bridge is lost), maxBoats each
    // boatSpeed: gunboats come boatSpeed times faster than other production.
    // monitors: one every monEvery s per section up to maxMon (maxMonTeam in a team battle); their shells hit a carrier's
    // parts at sysAcc of their usual hit chance (they lob them up onto the deck). startDestroyers: destroyers per ship at the start.
    // every aaBoatEvery-th gunboat a section builds is an AA gunboat (they guard the carrier rather than join attack waves)
    aaBoatEvery:3, maxBoats:14, startBoats:3, boatOffset:22, boatSpeed:1.5, maxMon:2, maxMonTeam:1, monEvery:50, startDestroyers:1, sysAcc:{monitor:.35},
    // subsystems. hp; breach = how much its loss adds to the breach; at = [s, w] as shares of the ship's length (toward the
    // bow) and beam (toward the enemy); shared ones exist once per ship, their hp x (1 + teamHp x (players - 1)).
    // per / perTeam = how many each section has (alone / in a team battle), spread along it at w.
    breachNeed:100, teamHp:.35, shieldMult:.5, boardReactor:.1,
    sys:{
      reactor:{hp:6000,  breach:0,  at:[[0,-.1]], fixed:true},
      shield: {hp:1600,  breach:22, at:[[-.24,-.3],[.3,-.3]]},
      engine: {hp:1400,  breach:12, at:[[-.47,-.28],[-.47,0],[-.47,.28]]},
      bridge: {hp:2000,  breach:20, at:[[.1,-.36]]},
      comms:  {hp:1100,  breach:12, at:[[.36,-.33]]},
      sensor: {hp:1000,  breach:10, at:[[-.1,-.36]]},
      life:   {hp:1000,  breach:15, at:[[-.33,.03]]},
      bay:    {hp:1300, breach:8, per:4, perTeam:2, w:[.47]},
      pd:     {breach:2, per:8, perTeam:5, w:[.46,-.46]},
      gun:    {breach:3, per:3, perTeam:2, w:[.4,-.4]},
      // the flak gun (v23.33): one per ship, slow heavy airbursts that hurt whole formations but miss a lot. It fires at aircraft
      // anywhere in an oval round its own carrier: flakZone = [how far past the bow and stern, how far out from each side]
      flak:   {hp:2200,  breach:10, at:[[-.17,-.12]], fixed:true}},   // fixed: the same hp in a team battle
    // power: each engine lost lengthens the turrets' reload by engineRof; without the sensor array they lose sensorAcc hit chance
    engineRof:.2, sensorAcc:.2,
    // marines: `marines` per section guard its posts, one more every marineEvery s up to that (none once life support is lost);
    // they hunt boarders within marineAlert. Boarders plant charges: `charge` damage a second each, within chargeR of the system.
    marines:2, marineEvery:30, marineAlert:130, charge:14, chargeR:5, deckSpeed:1,   // (26.25) squads now (were 6 single men). (v26.47) the last three had slipped into this comment
    breachEvery:4, bmEvery:3, shieldR:3, shieldK:.45,   // (v25.51) every 4th boarder is a shield breacher; marines within shieldR of him take shieldK less
    // money in a carrier battle: income per second per player, spent on the carrier's command card
    income:5, endDelay:14,
    buy:{repair:{cost:300, cd:90, heal:.25}, turrets:{cost:[400,700], k:.25}, armour:{cost:[450,800], k:.15},
      marines:{cost:150, n:4}, swimmers:{cost:240}, dropship:{cost:220}, landing:{cost:160, extra:2},
      // v23.46: a destroyer (at most `max` afloat per player) and the Zeppelin (one at a time per player, at hp of its usual health), launched from your section
      destroyer:{cost:450, max:2}, airship:{cost:900, max:1, hp:.6}, monitor:{cost:300, max:4}, aaboat:{cost:200, max:4}},
    // destroyers and the airship repair dockRepair of their health a second within repairNear m of their own carrier's side (or over it).
    // The airship flies airshipLift m higher in a carrier battle, clear of the bridge towers, and its guns do airshipVsShip times
    // the damage to a carrier's parts (its broadsides are made for this). The AI pulls its airship home below
    // aiShipBack of its health and sends it back out at aiShipGo.
    dockRepair:.006, repairNear:45, airshipLift:24, airshipVsShip:2, aiShipBack:.5, aiShipGo:.9, aiShipAfter:300,
    // landing craft (v23.33): one every lcEvery s per section (lcMax afloat). Sailing up to an enemy hangar bay (within lcReach
    // of its mouth) it runs inside: lcDamage to the bay (as a charge, so halved by the shields) and lcBoard of its carry go aboard.
    flakZone:[70,110],
    // formations (v23.44): a strike wave's aircraft of one type whose target is over formMin away fly in a V behind the first one out (at the
    // slowest member's speed, formGap apart; stragglers close up at formCatch x their speed) until formBreak from their own target. A dropship takes up to `escorts` ready fighters
    // or attack jets off its deck as escorts: they fly beside it (escortGap) and fighters engage aircraft within escortR of it;
    // attack jets peel off onto the enemy guns near its bay once it is within escortStrike of it.
    formMin:320, formBreak:260, formGap:16, formWait:.9, formCatch:1.4, escorts:2, escortR:110, escortGap:9, escortStrike:160,
    // gunboat patrols (v23.45): a gunboat with no orders of its own sails up and down in front of its section of the carrier,
    // patrolOut off the hull (lanes patrolLane apart), engaging whatever it meets; any order from its player ends the patrol
    patrolOut:50, patrolLane:14,
    lcEvery:40, lcMax:3, lcReach:12, lcDamage:240, lcBoard:.5,
    // carrier AI: send gunboats in waves of aiWave; buy when it has aiSpare more than the cost
    airCover:400, coverAhead:120, boatThreat:330, aiWave:3, aiSpare:100,
    // AI target priority for strike aircraft (x 1.4 when damaged); the reactor only once exposed
    pri:{reactor:12, flak:4, shield:5, bridge:3, engine:3, comms:2.5, sensor:2.5, bay:2.2, gun:1.6, pd:1.4},
    // kept for the old carrier model (campaign charts): flight deck spots and gun mounts of the pre-23.32 carrier
    gunMounts:[[-17.0,-6.8,3.3],[-5.6,-6.8,3.3],[4.2,-6.8,3.3],[-17.0,6.6,3.3],[-11.2,6.6,3.3],[4.2,6.6,3.3]],
    names:['Resolute','Valiant','Tempest','Bulwark','Leviathan','Vigilant','Sovereign','Gauntlet','Indomitable','Tenacious']},
  // every unit's speed is multiplied by this (0.85: everything 15% slower, so fights on the bigger maps last)
  speedScale:.85,
  infSpeedK:.9,
  // (v25.27) SQUADS: one unit, several soldiers. Totals = the old single soldier x the factors (cost, hp, build); mp is per squad.
  // fire: every member shoots (the squad's fire rate and magazine scale with the men left); otherwise only the first member
  // fires and the second (a loader) speeds the reload while he lives. Health is shared: a man drops each time it falls past a
  // step (maxHp / members), and healing never brings a man back: only reinforcing at a base does.
  squads:{types:{
      rifle:{name:'Rifle Squad',        mem:['rifle','rifle','rifle','rifle'],fire:true,cost:4,  hp:4,  mp:2,build:1.6},
      mg:   {name:'Machine Gun Team',   mem:['mg','loader','tripod'],shoot:['mg'],  cost:1.7,hp:2.7,mp:1.5,build:1.3,reloadK:.55},   // (v26.43, Keegan) a three-man crew: gunner, loader feeding the belt, and the man who carries and sets the tripod
      at:   {name:'Rocket Team',        mem:['at','loader'],                         cost:1.4,hp:1.75,mp:1,build:1.2,reloadK:.6},
      // (v25.28) sniper + spotter: while the spotter lives the team sees further (sightK), the sniper hits more often (accK) and
      // its target is marked for the whole army for `mark` s (allies get markAcc on it). flag bearer + officer: the officer shoots
      // (pistol) and while he lives everyone under the colours aims a little better (rally); if the bearer falls he takes the flag
      sniper:{name:'Sniper Team',        mem:['sniper','spotter'],shoot:['sniper'],   cost:1.3,hp:1.8, mp:1,build:1.2,sightK:1.35,accK:1.12,mark:4,markAcc:.08},
      bmar:  {name:'Boarding Marines',   mem:['breacher','shot','shot','shot'],fire:true,shoot:['shot'],armed:['shot'],cost:3.6,hp:4.4,mp:2,build:1.6,shield:.5,shieldArc:1.0},
      flagb: {name:'Colour Party',       mem:['flagb','officer'],shoot:['officer'],armed:['officer'],cost:1.3,hp:1.8,mp:1,build:1.2,rally:.06}},
    // the ghillie suit: a sniper team that stays still (not firing) adapts to the ground over `t` s; adapted it is harder to hit
    // and is only picked out by enemies within `seen` x their range; firing or moving costs it `lose` of its adaptation
    ghillie:{t:10, hitK:.55, seen:.6, lose:.5},
    reinforce:{costK:.6, t:3.5, pad:8, quiet:5, aiSpare:120}},   // costK x the cost of one man; t s per man; within the base ring + pad; no hits for quiet s
  lots:{gap:.8, apron:2.6, prod:['barracks','motorpool','foundry','hangar'], def:[2.5,3.3], small:[1.8,1.8], smallT:['pillbox','aa','flamer','watchtower','radar'], road:0, hatch:4.5, bay:{barracks:[0,2.2],motorpool:[0,1.31],foundry:[-.5,1.06]}, bayK:.74, lane:3.2, solidInf:.25, solidVeh:.7, look:2.2, parkInf:2.6, parkVeh:3.4, parkHvy:4.2, rings:9},   // (v26.27) placement rules: every building owns a lot (its footprint plus, for the ones that train units, an exit apron on its open front); lots keep a gap, bodies stay off roads, trenches and the deploy hatch; units park in free slots
  plotFoot:{barracks:[2.7,4.4],motorpool:[2.9,4.6],foundry:[2.9,4.6],hangar:[3.2,4.8],dockyard:[3.2,4.6],plant:[3,3],market:[3,3],housing:[2.9,2.9],depot:[2.9,2.9],helipad:[3,3]},   // (v25.17) building footprints (half-depth along the plot facing, half-width across) for blocking
  groundFire:{life:6,r:1.7,dps:7,merge:1.2,max:80,vehK:.25,hvyK:.08},   // (v25.14) flame rounds leave burning ground: seconds, radius, damage per second to infantry, merge distance, cap   // (v25.11) soldiers (not the Mange) a little slower, so the stride can keep up with the ground
  // ---------------- sectors (maps with a sector plan) ----------------
  // Holding every base in a sector pays its holder money/s and manpower/s = money / mp x the sector's value (the sum of its
  // bases' values) x its difficulty, and runs a supply train round the sector's railway; each station stop pays
  // stopMoney / stopMp x value x difficulty. A destroyed train is replaced after `respawn` s (the first runs after
  // trainFirst s). Stations: track `platform` m off the wall, platforms platformLen m each way plus platformRun of straight.
  // Railway routing: no track below railMinH, slope cost railSlope, railAvoid extra cost to cross or run along other track.
  // Upgrades (bought at any base of the sector you hold): Train armour (x armourMult hit points) and Train guns.
  // The AI buys an upgrade once it has aiUpgradeAt x its cost, and weighs targets by sector: up to aiComplete x for the
  // last base it needs to complete one, aiBreak x for breaking a rival's.
  sectors:{money:.1, mp:.01, stopMoney:2.4, stopMp:.25, trainFirst:6, respawn:60, stop:7, platform:3.4, platformLen:8, platformRun:6,
    // railOwn / railOwnR: extra cost on the cells within railOwnR m of a loop's own track laid so far, so the way back keeps its
    // distance instead of running down the same corridor beside it. railPull / railPullMax: a leg is straightened between
    // real bends: straight runs of up to railPullMax m that cost at most railPull x the A* path they replace
    railMinH:.7, railLead:26, railSlope:3, railAvoid:20, railR:30, railTurnOK:1.0, railAlign:30, railHook:60, railHookOK:.7, railRmin:28, railDubinsR:90, railDubinsMax:3.4, railEndFree:14, railEndPen:400, railWater:16, railHybMax:15000, railHybW:1.6, railHybTurn:2, railHybTight:30, railGoodTurn:1.4, railOwn:14, railOwnR:7.5, railPull:1.12, railPullMax:48, railClear:3.4, armourCost:250, armourMult:1.8, gunsCost:300, aiUpgradeAt:2.5, aiComplete:1.7, aiBreak:1.4},
  start:{
    money:{player:160, ai:260}, manpower:12,
    squad:['rifle','mg','at','rover'],   // every army's opening squad at its fortress (with one Construction Rover)
    facilities:['barracks','depot'],                     // pre-built at every fortress
    facilityFirst:20, facilityStagger:5,                 // seconds until those facilities produce their first unit
    airshipDist:12,                                      // airship moors this far outside the fortress ring
    zoneProdMin:.4, zoneProdSpread:.5,                   // first zone production after every*(min..min+spread)
    aiThink:2, aiThinkStagger:.7, aiWave:22, aiWaveStagger:5,   // first offensive comes early (was 45 s + 14 s per army)
    airbaseHangar:true,   // every Airbase on the map starts with a Hangar, so taking one gives you an air force
    hqRadar:0,            // (v25.17) HQs no longer have radar: only a built Radar Station gives it (was 140)          // every HQ has a radar built into its keep: this sweep radius, the same as a Radar Station's
    airbaseAA:1,          // AA Emplacements an Airbase comes with: built at the start if the base is held, or for the first army to secure it
  },
  // ---------------- grudges (tit-for-tat) ----------------
  // start = initial grudge toward every enemy (+ random spread). It decays toward floor by `decay` of the gap each second.
  // killVeh/killInf = grudge gained per unit lost to that army, zoneLoss = per point of zone value lost to it.
  aggro:{start:12, startSpread:14, floor:10, decay:.006, killVeh:3, killInf:.9, zoneLoss:7},
  // ---------------- economy ----------------
  // zone/depot income and manpower values are per incomeDiv / manpowerDiv seconds (per-second gain = value/div).
  // AI income multiplier = clamp(aiOverBase - aiOverPerZone*zones, aiOverMin, aiOverMax) (overextension), plus a flat
  // stipend per second: aiUnderdogBonus while it holds <= aiUnderdogZones zones, otherwise aiStipend.
  // ---------------- harvesting trees ----------------
  // Construction Rovers cut trees down for money: rate $/s per rover, pool $ in each tree, reach m, next = how far (m) a rover
  // looks for the next tree once one is gone, retry/tries: re-path every retry s, give up after tries attempts to reach it
  harvest:{rate:.6, pool:120, reach:3.4, next:30, retry:3, tries:4},
  economy:{incomeDiv:10, manpowerDiv:12, aiOverBase:1.3, aiOverPerZone:.045, aiOverMin:.5, aiOverMax:1.15,
    aiUnderdogZones:4, aiUnderdogBonus:2, aiStipend:.8},
  // ---------------- capturing ----------------
  // capture points per second = (base + perUnit*min(units,maxUnits)) * zone capMult, to 100. A rival's progress drains at
  // rivalDrain/s first; an empty ring decays at decay/s. threatPause = seconds production and building stay halted after a threat.
  // outnumber: attackers inside the ring (inside the walls at a walled base) capture once they outnumber the defenders there
  // (troops, pillboxes and turrets) by this much; with nobody left defending, any attackers will do.
  // v23.96 Flag Bearer: radius (m) of his colours; allies in it fire rof x faster and add max(armMin, armK x their armour) to it;
  // while he waves the flag, capturing and building there go wave x faster. tick = how often the aura is refreshed (s)
  flagBearer:{radius:14, rof:1.15, armK:.15, armMin:3, wave:1.5, tick:.5, aiWave:true},
  capture:{base:3, perUnit:2.2, maxUnits:6, rivalDrain:25, decay:8, threatPause:6, outnumber:3},
  // ---------------- healing ----------------
  // share of max HP per second. delay = seconds since last hit. reach = metres past the zone ring (hospitalReach with a hospital).
  // hospitalMult x hospital level multiplies the rate. naval: boats repair within portReach of a friendly port's water.
  heal:{delay:12, reach:6, hospitalMult:3, hospitalReach:14, naval:.05, portReach:26, hospitalCost:140, hospitalTime:20,
    // the hospital can be raised twice more: Medical Center (II) and Hospital Tower (III). Cost / time = hospitalCost / hospitalTime x
    // levelCost / levelTime; healing = hospitalMult x level, reach grows by levelReach per level
    hospitalLevels:3, levelCost:[1,1.8,2.6], levelTime:[1,1.4,1.8], levelReach:4},   // Field Hospital: a base upgrade (Base tab)   // base rates live in each base type
  // ---------------- production timing ----------------
  // jitter: every build time is multiplied by jitterMin..jitterMin+jitterSpread. afterBuild/afterCapture: first unit from a
  // facility comes after this share of its build time. zoneAfterCapture: same for the zone's own production.
  // fieldPerFacility: each production facility raises the zone's field cap by this + its level. planeReady: new plane's warm-up (s).
  // a base's own troops: it only ever keeps `garrison` of them alive (wherever they are), replacing losses. The trickle is
  // slow (base `every` x slow) until bought Garrison Drill levels speed it up; each level takes `time` s to put in.
  // Each base keeps a garrison of its own troops. What it can turn out is riflemen and machine gunners (its militia) plus
  // whatever its finished military buildings produce (a Motor Pool adds Technicals, tanks, AA vehicles...), within the
  // base's roster. Garrison Drill raises both the size (capK x the base type's garrison) and the quality (maxCost: the
  // dearest unit it may garrison), and speeds replacements. Level I is a thin, cheap militia.
  drill:{rangeK:[0,.1,.2], slow:1.6, costs:[200,380], time:[30,45], speed:[1,1.35,1.8], capK:[.5,.75,1], maxCost:[50,135,1e9], militia:['rifle','mg'],
    // recallPad: a base's own troops further than this past its ring (or not on its garrison) count as away for Recall garrison
    recallPad:6},
  // recruiting: units train one at a time per exit (each production building, the base's own deploy hatch), in build × k seconds,
  // then come out: troops walk and vehicles drive out of their building, helicopters rise through the helipad, the rest lift up a hatch
  // manning a Fortress: infantry on the wall walks and artillery in the courtyard revetments take less damage (armor),
  // are harder to hit (cover), and wall infantry see and shoot further from the height. climb = speed on ramps and stairs.
  // (v25.63) the fortifications that replaced the sandbags: gabion baskets (Towns, Airbases, the map's old bunkers) and precast
  // blast walls (HQs, Fortresses), laid round each base: per = pieces per base (a firing nest, then a straight run, ...), dist = the range
  // of distances outside the base's ring tried, nearest first. They block movement: every cell a module touches is closed, and a piece only goes where it stands
  // alone in open ground (margin cells of clear ground all round, no units, plots, roads, rails or runway near), so it never shuts
  // a way through. mods = [half length, half depth] of each module (game units); nestR / nestN / lineN: the shapes
  forts:{mods:{gab:[.3,.33],blast:[.375,.27],blastB:[.375,.27],blastS:[.375,.27]},per:{hq:3,fortress:4,town:2,airbase:2},dist:[3,34],
    margin:2,clearUnit:3,clearPlot:5,slope:.7,nestR:{gab:1.3,blast:1.45},nestN:{gab:5,blast:5},nestSpan:2.6,lineN:{gab:6,blast:5}},
  manning:{climb:.7, autoEvery:1,
    // (v25.6) Fortress walls: how many infantry may stand on them at Garrison I/II/III (more than any other base), seconds inside a
    // tower going up or down (unseen and untouchable), range bonus for artillery in a gun pit, how far (rad) a garrison soldier will
    // move along the walk toward a threat
    fortCap:[28,40,51], hqCap:[20,28,36], towerT:1.0, pitRange:1.3, shiftArc:1.0, threatR:75,
    // (v25.7) every Fortress also keeps one self-propelled gun of its own in a gun pit (on top of its garrison), rebuilt this long after it is lost
    battery:{pitR:2.3, cost:280, build:30, rebuild:60, deadPad:4},   // (v25.7) the Fortress Artillery Battery, bought one gun pit at a time
    duckCover:.4,
    slitCover:.5, halfCover:.85,   // (v25.23) behind a gatehouse window slit / a half-height wall (they crouch) on top of the base's cover   // chance to be hit while ducked behind wall cover (reloading), on top of the base's cover
    // per base type: damage taken (armor), chance to be hit (cover) and range for infantry on the walls; posts = infantry, pits = artillery
    types:{fortress:{armor:.6,cover:.75,range:1.15}, hq:{armor:.6,cover:.75,range:1.15}, airbase:{armor:.72,cover:.82,range:1.08}, town:{armor:.8,cover:.85,range:1.05}},
    airbasePosts:8, townPosts:6,
    // a city's wall-top posts besides its four corner towers (two per face, these faces of the 12-gon; face 0 holds the gate)
    cityWallFaces:[2,4,8,10]},
  recruitQ:{k:.5, max:6, walk:1.9, drive:2.5, rise:3.2, lift:3.2, float:1, door:.6, exitSpeed:.9},
  production:{fieldPerFacility:2, jitterMin:.9, jitterSpread:.2, afterBuild:.5, afterCapture:.7, zoneAfterCapture:.6, planeReady:2},
  // ---------------- combat ----------------
  // ---------------- movement physics (23.25) ----------------
  // Per movement class: acc / dec = m/s^2 speeding up / braking, turn = rad/s the hull turns, rev = share of top speed in reverse
  // (0 = never reverses), revDist = how close (m) a destination behind it must be to back up rather than turn round,
  // align = vehicles slow while turning (1 = only move at full speed when facing the way they go), strafe = may move in any
  // direction while facing its target (helicopters). Units are classed in moveClass(): infantry; light (technicals, rovers,
  // light tanks, anti-air vehicles); tank (medium tanks, SPGs, howitzers); heavy (heavy tanks); heli; boat. Override per unit
  // type in byType. Commands still act at once: only the physical response takes time.
  movement:{
    // (v25.30) weight: infantry reach speed in about half a second, vehicles in 2-3 s; vehicles also carry part of their heading
    // through a turn (`heading` share), so they swing wide instead of pivoting on the spot. walkK/walkDist: infantry walk (x walkK)
    // on moves shorter than walkDist and jog on longer ones
    inf:  {acc:9,  dec:12, turn:8,  rev:0,   revDist:0,  align:0, walkK:.6, walkDist:12},
    light:{acc:4,  dec:6,  turn:3.2,rev:.6,  revDist:14, align:.6, heading:.22},
    tank: {acc:2.2,dec:4,  turn:1.9,rev:.5,  revDist:16, align:.85, heading:.32},
    mtank:{acc:2.8,dec:4.6,turn:2.35,rev:.55,revDist:16, align:.8, heading:.28},   // (v25.48, Keegan: the medium tank is nimble next to the heavy) quicker off the line and on the turn
    heavy:{acc:1.5,dec:3,  turn:1.15,rev:.45,revDist:18, align:.95, heading:.38},
    heli: {acc:8,  dec:9,  turn:3.2,rev:0,   revDist:0,  align:0, strafe:true},
    // terrain limits for vehicles (pathfinding and movement): a cell can be driven if its height range (m over a 2.5 m cell) is under
    // the class's limit; tanks and heavy tanks also need propPad m of clearance round rocks, ruins and wrecks to fit their hulls.
    // Infantry go anywhere passable; aircraft ignore the ground.
    slope:{light:2.6, tank:2.0, heavy:1.6, propPad:1.3},
    boat: {acc:2.5,dec:3,  turn:1.2,rev:.3,  revDist:10, align:.7},
    byType:{airship:{acc:.7, dec:.9, turn:.32, rev:0, revDist:0, align:.35, heading:.6, noStuck:true}}},   // the Zeppelin: slow to speed up and to turn, flies along its heading in an arc (heading = share), never 'stuck' while it turns (v23.80)
  // (v25.56, Keegan) Boarding Marines cross ANY water underwater on their boot jets: water cells join their path grid; under water
  // (ground below subH) they are submerged: visible but hurt only by depth charges, swim at speedK, never fire. Carrier battles: they
  // swim to an enemy hull and climb it (climbT s, unable to fire, hurt normally) to board as deck marines
  swim:{subH:-.25, speedK:.85, climbT:4, climbR:4, buyCost:240, drawT:1.3},
  physRockets:{weapons:['rocket','hrocket','shell','apshell'],   // (v25.53, Keegan) cannon shells are real objects too: they fly to where the target was going and can be dodged
   lead:1, hitSpread:.9, missMin:1.3, missSpread:1.6, overrun:1.35, overMin:6, probe:3, pad:.15, safe:2.5, friendClear:.55, vehH:2.4, infH:1.6},
  // collision volumes for direct hits (m, at model scale): vehicles are oriented boxes (half length = rad x boxL, half width =
  // rad x boxW), infantry capsules (rad + infPad), everything else a circle (rad x circle). shotPad = the round's own size.
  // lead = share of a moving target's travel a gunner leads by. Direct-fire rounds stop on terrain that rises across their path.
  hitbox:{boxL:1.6, boxW:.95, infPad:.5, circle:1.25, shotPad:.25, lead:.85, terrainSamples:6, terrainClear:.7,
    // shaped volumes (world m): a list of oriented boxes per type, [ahead of centre, to the side, half length, half width], padded by
    // shapePad (airPad for aircraft hit by guns and rockets; missiles and flak keep their proximity fuses). Aircraft are a fuselage
    // and a wing, ships a hull, the airship its envelope.
    shapePad:.35, airPad:1.1, rocketFuse:1.6,   // rockets carry a proximity fuse against aircraft: they burst within rocketFuse m of the airframe
    shapes:{heli:[[-.3,0,2.05,.75]], lheli:[[-.5,0,1.65,.6]], intc:[[0,0,2.05,.45],[-.3,0,.7,1.4]], cas:[[0,0,1.75,.45],[0,0,.65,1.85]],
      bomb:[[0,0,2.8,.5],[0,0,.85,3.0]], airship:[[0,0,19.95,6.65],[0,0,13.3,9.28]], boat:[[.6,0,2.55,.75]], aaboat:[[.6,0,2.55,.75]], pbomb:[[.4,0,2.9,.5],[-.6,0,1.2,4.6]], monitor:[[.1,0,4.0,1.05]], destroyer:[[0,0,7.1,1.1]]},
    // buildings: a base building is a box structHalf m each way (its pad) and structH m tall; pillboxes and emplacements a circle.
    // Direct-fire rounds that cross one below its roof stop on it (and damage it, if it is an enemy's).
    structHalf:2.4, structH:3.2, blockedPenalty:4, blockedMemory:3},
  combat:{
    turretAim:.28,                             // a turret fires once it is within this many radians of its target (units with turret:rate)
    acquire:.3, acquireJitter:.1,              // seconds between target scans
    rofJitterMin:.85, rofJitterSpread:.3,      // reload time multiplier range (ground units)
    vsVehicleAcc:1.15, longRange:.7, longRangeAcc:.85, // hit chance x vsVehicleAcc vs vehicles; x longRangeAcc beyond longRange of max range
    missScatter:1, missSpread:2.5, flakScatter:2.5, flakSpread:3, // how far misses land (m): scatter + random*spread
    volleyStagger:.18,                         // seconds between shots of one volley
    chaseStop:.93,   // (sit near the edge of their range)
    kiteAt:.75,      // a unit that outranges its target backs off while reloading once the target is inside this share of its range                             // chasers stop at this share of their range
    minRangeBackoff:6,                         // artillery steps this far back from enemies inside its minimum range
    hitRadius:3, airHitRadius:4, airHitRad:1.2, // a shot hits if the target is within this of the aim point (air: max(airHitRadius, rad*airHitRad))
    splashFalloff:.5, flakFalloff:.6, heavyFalloff:.6, // splash damage share (flak/normal), and bomb/missile edge loss
    strikeZoneReach:30, strikePad:3,           // bombs/missiles knock out facilities within splash+strikePad (zones within r+strikeZoneReach checked)
    frontCos:.5, rearCos:-.3, sideMult:1.1,    // directional armour: hit angle cosines for front/rear arcs; flank damage multiplier
    raidAlarm:15,                              // seconds between air-raid alarms
  },
  // target choice score (lower = preferred): distance² x these factors
  targeting:{antiVehOnVeh:.35, antiVehOnInf:1.6, gunOnVeh:1.8, stickiness:.7, uselessBelow:.1, uselessPenalty:8},
  // ---------------- unit geometry ----------------
  unitRadius:{carrier:18, ship:6, boat:2.2, air:1.8, hvy:1.5, inf:.4, pillbox:1.9, how:1, plane:3, other:1.15}, // collision radius (m); ground units shrank 30% in 21.3
  sight:{min:22, pad:6},                     // sight = max(min, range + pad): how far a unit looks for targets
  // vision = how far a unit lifts the fog of war for its team (never less than its sight). Aircraft see furthest,
  // scouts and AA crews next; dug-in infantry and heavy armour least.
  vision:{rifle:26,mg:26,at:26,rover:24,tech:40,ltank:38,mtank:30,htank:28,spg:30,how:28,qaa:36,flak:36,sam:42,heli:52,lheli:66,flamer:20,boat:38,monitor:40,
    pillbox:30,aagun:42,airship:62,intc:80,cas:68,bomb:60},
  // VTOL Transport: seconds to set down or lift off, how far back the ramp foot is, the boarding radius at it, how long it waits for its
  // squad, seconds between troops walking off, how far from the squad it sets down, and how many of its troops survive if it dies landed
  vtol:{land:1.8, rampBack:3.2, loadR:2.6, maxWait:25, exitGap:.35, spotOff:5.5, landedSurvive:1},
  // (26.72) Landing Craft in land battles: loadR = how close to the shore point troops must be to climb aboard, exitGap = s between men
  // filing off, maxWait = s it waits on the beach for troops to board, dockR = how near a Dockyard's quay it counts as docked (troops
  // bought from its card only board there), spotR = cells searched for water it can reach near the spot you click, inland = how far
  // past the waterline the troops walk when you unload onto the water's edge itself
  landing:{loadR:4.5, exitGap:.45, maxWait:30, dockR:18, spotR:60, inland:6},
  flight:{heliAlt:7.5, planeAlt:16, planeClear:6},
  // v23.93: aircraft in the vertical (metres relative to the cruise height, rates in m/s). Bombers climb high (and higher still over a
  // city's towers); CAS dives from casHigh to casLow above the ground inside casDive of its target and zooms back up; fighters come
  // in fightOff above (odd ids) or below (even ids) an air target and cross its height at the merge, inside fightR
  flightV:{bombHigh:18, cityClear:52, cityR:34, casHigh:10, casLow:7, casDive:75, cityLow:30, fightOff:16, fightR:85, minAGL:5, climb:9, dive:20},   // cruise heights (the airship uses its own `alt`). Planes and the airship fly level: at planeAlt above sea level, or planeClear above the map's highest ground if that is higher
  upgradedDefenceHp:1.6, upgradedDefenceRange:1.2, defRangeK:{pillbox:1.4, flamer:1.45},   // (26.72) an upgraded pillbox / flame bunker reaches this much further (AA emplacements: upgradedDefenceRange)
  // (v25.65, Keegan) AA emplacements get a THIRD level: armoured walls, radar and a retracting heavy SAM pair over the rocket pods. The SAM
  // rises (raise s), fires two heavy heat-seekers (gap s apart), drops back and reloads (reload s); air targets only
  aaL3:{costK:1.25,hpK:1.3,sam:{name:'Heavy SAM',weapon:'sam',dmg:240,range:55,acc:.85,splash:0,airOnly:true,raise:1.5,gap:.4,shots:2,reload:8,hold:3}},   // (v25.59, Keegan) level II emplacements also reach 20% further
                      // pillbox / AA emplacement HP multiplier at level II
  demolishRefund:{building:.9, built:.4},
  // free construction: Construction Rovers (recruited at an HQ) put buildings anywhere within `radius` m of a base's ring.
  // Each base holds up to its slot total in buildings (any mix). Several rovers on one site work faster: speed = n^stack.
  // every non-defence building has a body enemies can shoot: HP = base + cost x perCost (x lvl2 when upgraded)
  buildingHp:{base:260, perCost:2.2, lvl2:1.4},
  // rovers: each base can keep its own (roverPerBase, roverAtHQ at an HQ); recruit one there to fill the slot
  // city blocks round a Town (it has outgrown its walls): rings of buildings, r < 1 = share of the wall radius (inside), otherwise
  // m past the walls; gap = spacing round the ring, half = half the footprint (m), h = height range (m). Tall towers in the middle,
  // lower blocks further out. They keep clear of streets (and the houses lining them), building pads and other bases, and troops
  // and vehicles walk round them.
  // in: towers inside the walls, a ring in metres from the middle, tried every step degrees from the gate and kept where they fit;
  // out: m beyond the wall's outer corners
  city:{rings:[{in:14.6,step:3,half:1.75,h:[30,44],tier:3},{in:9.9,step:4,half:1.5,h:[23,33],tier:3},{out:5.7,gap:9,half:2.4,h:[12,18],tier:2},{out:14.8,gap:9.8,half:2.6,h:[9,13],tier:2},{out:24.2,gap:10.5,half:2.4,h:[5.5,8],tier:1},{out:33.4,gap:11.5,half:2.3,h:[4.5,6.5],tier:1}]},
  // foot = a building's foundation slab (m): long side across the way it faces. spacing = closest two buildings' centres may be.
  build:{radius:32, minFromCentre:3.5, spacing:9.4, foot:[6.6,5.0], roverPerBase:1, roverAtHQ:2, aiRovers:3, stack:.6, reach:6.5},
  // ---------------- orders ----------------
  // spacing between formation slots; units within sharePath of the group centre share one A* path; air units spread wider.
  orders:{spacingInf:2.2, spacingVeh:3.4, sharePath:25, airSpread:1.4, shipSpread:3,
    // formation march: a move of formMin+ ground units over formDist m forms up first (armour in columns at the front, infantry in
    // ranks behind, artillery, anti-air and rovers at the rear), then marches at the slowest unit's speed, keeping its shape.
    // It sets off once formReady of the units are in place, or after formWait s. armourFiles: columns of tanks; rank: infantry spacing
    // fpIter: most cells a marching unit searches when re-pathing to its place; fpRetry: s before it tries again after a failed search
    fpIter:2500, fpRetry:3, formMin:4, formDist:30, formReady:.85, formWait:5, armourFiles:3, fileGap:4.6, rowGap:5.5, rankGap:2.6, rearGap:5,
    // the march itself (AoE III style): the formation is a point moving along one route at the slowest unit's speed; every unit
    // (helicopters too, over the middle of the column) heads for its own place around that point. The point slows when units
    // lag more than lagSoft m behind their places (and waits at lagHard), moves at pace x the slowest speed so that unit can hold its place, turns at turnRate rad/s, and stops while any unit
    // on an attack-move is fighting. catchUp: how much faster than the column a unit may go to regain its place.
    lagSoft:6, lagHard:15, turnRate:.7, catchUp:1.35, heliGap:5, pace:.92,
    // personal space: infantry of one army keep at least infSpace m apart (centre to centre), vehicles vehSpace m beyond their hulls
    infSpace:1.6, vehSpace:.8},
  // ---------------- aircraft behaviour ----------------
  // breakOff: planes return home below this HP share.
  // manualPatrol: manual patrols head home at this share of the sortie. lead: seconds of target lead.
  // fireCone/casCone: radians off-nose a plane may fire. casEgress: seconds pulling out after a pass.
  // casAlert: CAS answers friends hit within this many seconds; casSearchPad: extra metres when searching around them.
  // gunRun: the Close Air Support gun pass. Inside open m of its target and lined up within cone rad, the plane holds its line and fires
  // `rounds` rounds over `time` s, their impacts walking a `len` m line through the target (led by its motion), each round hurting
  // everything hostile on the ground within the plane's splash. ammo = gun runs per sortie.
  gunRun:{open:30, cone:.32, rounds:24, time:1.5, len:14, jitter:1.1, lead:.6},
  air:{breakOff:.4, manualPatrol:.8, lead:.5, fireCone:.4, casCone:.5, casEgress:1.6, casAlert:4, casSearchPad:10, patrolOrbit:40,
    // airbase traffic. taxi = ground speed (m/s). approach = distance of the final-approach fix before the runway, approachR = how
    // close counts as reaching it. finalSpeed = share of top speed on final. runwayHold = seconds one take-off or landing blocks the
    // runway. holdRadius = holding circle around a full airbase. climb = seconds to climb to cruise height after take-off.
    // stranded = seconds a plane with no airbase left keeps flying before it is lost. parkedHit = damage share that bombs and
    // missiles do to planes on the ground. bomberAirbasePref = how much closer an enemy Airbase looks to a bomber picking targets.
    taxi:4, approach:45, approachR:12, finalSpeed:.6, runwayHold:3, holdRadius:38, climb:2.5, stranded:25, parkedHit:1, bomberAirbasePref:2.5,
    // air warning: Radar Stations (and the HQ radar) track aircraft out to radarAir x their ground range. Enemy aircraft entering it
    // sound a warning (again only after warnRepeat s out of cover; at most one warning every warnGap s) and interceptors scramble at them.
    radarAir:2, warnRepeat:60, warnGap:12,
    // scramble: enemy aircraft spotted (in sight or on radar) within scrambleLand m of a friendly base, and within scrambleR m of an
    // Airbase, scramble that Airbase's interceptors: rearming ones are patched up to scramblePatch of their HP and rearmed at once,
    // they taxi scrambleTaxi x faster, take the runway at once (ahead of other traffic, holding it scrambleRwy s), roll scrambleAcc x harder, and go
    // for the closest intruder (heavy aircraft count as heavyNear x as close). Further off, ready interceptors still go as before.
    scrambleLand:40, scrambleR:340, scramblePatch:.6, scrambleTaxi:5, scrambleRwy:.6, scrambleAcc:1.6, heavyNear:.6,
    // CAS follows the fight: an attack order given to casCallMin+ units calls it in on that target for casCallLife s (bigger orders first);
    // otherwise it goes for the biggest fight (friendly ground units shot at or shooting within casCluster m), troops first
    casCallMin:5, casCallLife:45, casCluster:30, casInfPref:.5,
    // bomber raids: an Airbase can hold its bombers until raid size are ready, then they launch together, form up over the base
    // (raidOrbit m) and lay parallel carpets raidSpacing m apart. Bombers ordered together by hand also fly side by side.
    raidSpacing:9, raidOrbit:26, raidMax:6},
  // ---------------- faction AI ----------------
  ai:{
    thinkEvery:2,
    // offensives: size = min(waveMax, waveBase + time/waveGrowth + money/waveMoney); at most maxAttacks at once
    waveBase:5, waveGrowth:60, waveMoney:350, waveMax:24, maxAttacks:8,
    waveCooldown:9, waveCooldownSpread:8, waveRetry:3, waveWait:3, groupTimeout:600, groupHold:6,
    attackReach:420, qrfReach:160,              // how far idle reserves are pulled in for an attack / a QRF
    // reckless play (the AI attacks even when it hurts it):
    //  reckless: launch an offensive with whatever it can muster (idle troops + what it can afford) once that's minAttack units,
    //            instead of waiting until it can pay for the full wave
    //  garrisonRaid: share of each base's garrison that is pulled out to join an offensive (bases are left thin)
    //  pressOn: an offensive that takes its target leaves pressGarrison troops behind and marches straight on to the next target
    //  playerFocus: bases held by a human player are this much more tempting
    reckless:true, minAttack:3, garrisonRaid:.6, pressOn:true, pressGarrison:1, playerFocus:1.6,
    // per-army difficulty (picked for each AI on the setup screen): how hard the settings above are pushed.
    //  first/cool: multiply the time to the first offensive and between offensives; maxAttacks: offensives at once;
    //  raid: garrisonRaid; focus: playerFocus; income: AI income multiplier. Hard is the full reckless doctrine.
    difficulty:{
      easy:  {reckless:false,pressOn:false,raid:0,  focus:1,  first:3,  cool:3,  maxAttacks:2,income:.7},
      normal:{reckless:true, pressOn:true, raid:.3, focus:1.2,first:1.8,cool:1.8,maxAttacks:4,income:1},
      hard:  {reckless:true, pressOn:true, raid:.6, focus:1.6,first:1,  cool:1,  maxAttacks:8,income:1}},
    // quick reaction forces: size = clamp(ceil(threat*qrfPerThreat)+1, qrfMin, qrfMax); a vehicle counts qrfVehThreat
    qrfPad:10, qrfCooldown:20, qrfMin:2, qrfMax:12, qrfPerThreat:1.2, qrfVehThreat:3,
    // unit mix gates (game seconds) and AA reaction (weight x aaReact + min(enemy air, aaReactMax))
    lateGame:200, earlyVehicles:90, earlyMedium:140, aaReact:3, aaReactMax:6,
    // construction: spends when money > buildMoney, with buildChance per think
    buildMoney:420, buildChance:.3, maxHangars:2,   // builds less: the money goes on troops
    // a production facility the base already has is worth `duplicate` as much again. airbaseAA: extra AA weight at Airbases.
    buildWeights:{firstHangar:2.5, aa:.9, airbaseAA:1.6, dockyard:2, depot:.12, market:.12, plant:.06, townEco:1.5,
      pillboxThreat:.6, pillbox:.12, pillboxWindow:60, hospital:.08, duplicate:.35},
    spawnPenalty:1.4,   // attacks prefer to muster at a Fortress/HQ: other bases count as this much farther away
    // heavy airship: retreats below shipRetreat HP, repairs to shipRepairTo, joins the war after shipStart s, escorts groups within shipEscortRange
    shipRetreat:.15, shipRepairTo:.6, shipStart:90, shipEscortRange:320, shipJitter:8,
    // target choice score = zone value / (distBase + distance/distScale), then multiplied by the factors below
    distScale:115, distBase:.35, unclaimed:1.5, aggroBase:.4, aggroDiv:28, leaderExp:.9,
    revengeWindow:160, retake:3.2, titForTat:1.7, hqDelay:120, hqEarly:.7,
    graceTime:90, graceRadius:105, grace:.5, playerEarlyTime:60, playerEarly:.8,
    dogpile:.85, garrisonWeight:.5, jitterMin:.7, jitterSpread:.6,   // garrisonWeight < 1: it underrates defences and attacks anyway
  },
  campaign:{
    defenderPillboxes:2,   // extra pillboxes at the defender's fortress in campaign battles
    startCredits:400, fleetCost:600, maxFleets:3,
    // planet income per turn = planetBase (+capitalBonus on a home world) + perTown per Town + perPort per Port.
    // Each Fortress lowers an attacker's auto-resolve odds by fortressDefence; each Airbase adds airbaseIntercept to the chance
    // of shooting down a bomber wing raiding the planet (on top of a defending fleet's interceptChance).
    planetBase:40, capitalBonus:110, perTown:8, perPort:5, fortressDefence:.012, airbaseIntercept:.04,
    moonAdvantage:{pillboxes:3, aa:1, extraUnits:['rifle','rifle','mg','at','at','ltank'], enemyFundsMult:.5, autoResolveBonus:.15},
    // bomber wings: assigned to an enemy planet within `reach` jumps; resolve at end of turn
    bomberWing:{cost:450, max:2, reach:2, cooldown:2, interceptChance:.35, battleFundsMult:.5},
    bonuses:{
      warchest:{name:'War Chest',      cost:250,desc:'+$600 when the battle starts.',money:600},
      veterans:{name:'Veteran Platoon',cost:300,desc:'Eight extra infantry at your fortress.',units:['rifle','rifle','rifle','rifle','mg','mg','at','at']},
      fortify: {name:'Fortify',        cost:300,desc:'Two pillboxes and two AA emplacements around your fortress.',pillboxes:2,aa:2},
      sabotage:{name:'Sabotage',       cost:350,desc:'Enemy starts broke, without its supply depot.'},
      air:     {name:'Air Support',    cost:400,desc:'Two helicopters join you.',units:['heli','heli']},
      armor:   {name:'Armor Column',   cost:450,desc:'Two medium tanks and two light tanks join you.',units:['mtank','mtank','ltank','ltank']},
      artillery:{name:'Artillery Battery',cost:400,desc:'Two howitzers and an SPG join you.',units:['how','how','spg']},
    },
  },
};
// ---- derived engine tables (built from BALANCE; no numbers below) ----
{const T=BALANCE.turrets;for(const t of [1,2,3])for(const sp of ['','ai','av','aa']){const b=T.tiers[t],o=sp?T.specs[sp][t]:{};
  BALANCE.units['bt'+t+sp]=Object.assign({hot:'',cost:0,mp:0,speed:0,minR:0,armor:'struct',build:0,static:true,noRecruit:true,bturret:true,tier:t,spec:sp||null},b,o,{name:(sp?T.specs[sp].name+' ':'')+b.name});}}
const UTYPES={},RAD=BALANCE.unitRadius;
for(const [key,b] of Object.entries(BALANCE.units)){
  UTYPES[key]=Object.assign({},b,{key,hr:b.mp,speed:b.speed*(BALANCE.speedScale||1)*(b.armor==='inf'&&!b.mange?BALANCE.infSpeedK||1:1),wpn:b.weapon,rad:b.rad?b.rad:b.carrier?RAD.carrier:b.armor==='ship'?RAD.ship:b.naval?RAD.boat:b.air?RAD.air:b.armor==='hvy'?RAD.hvy:b.armor==='inf'?RAD.inf:key==='pillbox'?RAD.pillbox:key==='how'?RAD.how:RAD.other,
    isVeh:b.armor==='veh'||b.armor==='hvy',sight:Math.max(BALANCE.sight.min,b.range+BALANCE.sight.pad)});
  UTYPES[key].vision=Math.max(UTYPES[key].sight+4,BALANCE.vision[key]||0);
  if(b.plane){UTYPES[key].rad=RAD.plane;UTYPES[key].air=true;}
}
for(const [k,c] of Object.entries(BALANCE.squads.types)){const d=UTYPES[k];if(!d)continue;   // (v25.27) squads
  d.sq=c;d.sqN=c.mem.length;d.one=d.cost;d.hp=Math.round(d.hp*c.hp);d.cost=Math.round(d.cost*c.cost);d.mp=d.hr=c.mp;d.build=Math.round(d.build*c.build);d.name=c.name;}
const VS={};for(const [w,t] of Object.entries(BALANCE.weapons))VS[w]=t;   // weapon rows: soft/hard/pen/mods + projectile speed and flags
// ---- armour model: every hit from every source goes through combatHit (BALANCE.armorModel, the weapon rows, unit arm/resist) ----
// attack   = dmg x (weapon soft or hard: soft against the classes in softClasses, hard against the rest)
// eff. arm = max(0, target armour - weapon pen)
// damage   = max(attack x minShare, attack - eff. arm) x weapon modifier for the target's class x the target's own resistance
// (facing and wall cover are applied after this, in damage()). Never negative, never NaN; a 0 class modifier = cannot hurt.
// ---- railway curves (v23.76) ----
// A control line of straight runs is rounded at each corner with a true circular arc, as wide as the runs either side allow
// (up to rmax): the track bends the way a railway does, with no wobbles and no kinks for the viaduct's parapets to fold over.
// hard[i]: point i is on a run that must stay straight (a platform): no arc there, and the corners either side may use the
// whole run next to it. ok(x,z), if given, says where track may go: an arc that would leave it is drawn tighter (down to the
// plain corner). Returns the line sampled about every `step` m round the arcs.
function railFillet(P0,hard0,rmax,step,ok){
  const P=P0.map(p=>p.slice()),hard=hard0?hard0.slice():null;step=step||1;
  const segOk=(a,b)=>{if(!ok)return true;const m=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.5));for(let k=0;k<=m;k++)if(!ok(a[0]+(b[0]-a[0])*k/m,a[1]+(b[1]-a[1])*k/m))return false;return true;};
  // small kinks first: a corner standing less than 3 m off the line between its neighbours goes, where that line is clear
  if(ok)for(let i=1;i<P.length-1;){const a=P[i-1],b=P[i],c=P[i+1],dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz||1,
      t=Math.max(0,Math.min(1,((b[0]-a[0])*dx+(b[1]-a[1])*dz)/L2)),dev=Math.hypot(a[0]+dx*t-b[0],a[1]+dz*t-b[1]);
    if(!(hard&&hard[i])&&dev<3&&segOk(a,c)){P.splice(i,1);if(hard)hard.splice(i,1);if(i>1)i--;}else i++;}
  const n=P.length;if(n<3){P.hard=P.map(()=>true);return P;}const out=[P[0].slice()],oh=[!hard||!!hard[0]];
  // the arc round corner b (between runs from a and to c), as wide as allowed and clear of anything ok() rules out
  const arcAt=(a,b,c,capA,capC)=>{const l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]);if(l1<1e-3||l2<1e-3)return [];
    const ux=(b[0]-a[0])/l1,uz=(b[1]-a[1])/l1,vx=(c[0]-b[0])/l2,vz=(c[1]-b[1])/l2,th=Math.acos(Math.max(-1,Math.min(1,ux*vx+uz*vz)));if(th<.01)return [];
    const tn=Math.tan(Math.min(th,3.1)/2),sg=ux*vz-uz*vx>0?1:-1,nx=-uz*sg,nz=ux*sg;let t=Math.min(rmax*tn,capA?l1:l1*.5,capC?l2:l2*.5);
    for(let tries=0;tries<9&&t>.35;tries++,t*=.65){const R=t/tn,p1x=b[0]-ux*t,p1z=b[1]-uz*t,cx=p1x+nx*R,cz=p1z+nz*R,a0=Math.atan2(p1z-cz,p1x-cx),k=Math.max(2,Math.ceil(th*R/step)),A=[];
      for(let j=0;j<=k;j++){const q=a0+sg*th*j/k;A.push([cx+Math.cos(q)*R,cz+Math.sin(q)*R]);}A.R=R;
      if(!ok||A.every((q,j)=>ok(q[0],q[1])&&(!j||ok((q[0]+A[j-1][0])/2,(q[1]+A[j-1][1])/2))))return A;}
    return null;};
  for(let i=1;i<n-1;i++){const a=P[i-1],b=P[i],c=P[i+1];
    if(hard&&hard[i]){out.push(b.slice());oh.push(true);continue;}
    const capA=!!(hard&&hard[i-1]),capC=!!(hard&&hard[i+1]);let arc=arcAt(a,b,c,capA,capC);
    if(ok&&(arc===null||arc.length&&arc.R<Math.min(rmax,12))){   // the corner hugs something: move it out along the outside of the
      // bend, as far as 10 m, and keep the widest round curve that clears it (the next corner then starts from the moved one)
      const l1=Math.hypot(b[0]-a[0],b[1]-a[1])||1,l2=Math.hypot(c[0]-b[0],c[1]-b[1])||1,ox=(b[0]-a[0])/l1-(c[0]-b[0])/l2,oz=(b[1]-a[1])/l1-(c[1]-b[1])/l2,ol=Math.hypot(ox,oz)||1;
      let nb=null;for(const dl of [1.5,3,4.5,6,8,10]){const b2=[b[0]+ox/ol*dl,b[1]+oz/ol*dl];if(!segOk(a,b2)||!segOk(b2,c))continue;const A2=arcAt(a,b2,c,capA,capC);
        if(A2&&A2.length&&(!arc||!arc.length||A2.R>arc.R*1.2)){arc=A2;nb=b2;}}
      if(nb)P[i]=nb;}
    if(arc&&arc.length)for(const q of arc){out.push(q);oh.push(false);}else{out.push(b.slice());oh.push(false);}}
  out.push(P[n-1].slice());oh.push(!hard||!!hard[n-1]);
  const o=[out[0]],h=[oh[0]];for(let i=1;i<out.length;i++){const p=o[o.length-1];if(Math.hypot(out[i][0]-p[0],out[i][1]-p[1])>.25||i===out.length-1){o.push(out[i]);h.push(oh[i]);}}o.hard=h;return o;}
// (v23.76) ease a line's tight spots: wherever it still turns on a radius under 14 m (an arc squeezed in by a wall, a
// station's run-on meeting a bend), the stretch 25 m either side relaxes like a bent steel rail - each free point is drawn
// toward the smoothest curve through its neighbours, over 12 m, then 6, 3 and 1.5 m - while ok() keeps it on ground track may
// be laid on. A stretch is only kept if its tightest turn got wider; platforms (hard points, the straight between two) never move.
function railRelax(P0,ok,step){step=step||1;const H0=P0.hard||P0.map((_,i)=>i===0||i===P0.length-1);
  const segOk=(a,b)=>{const m=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.5));for(let k=0;k<=m;k++)if(!ok(a[0]+(b[0]-a[0])*k/m,a[1]+(b[1]-a[1])*k/m))return false;return true;};
  const rs=(P,H)=>{const o=[P[0].slice()],oh=[true];let i=0;
    while(i<P.length-1){if(H[i]&&H[i+1]){const a=P[i],b=P[i+1],m=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/step));
        for(let k=1;k<=m;k++){o.push([a[0]+(b[0]-a[0])*k/m,a[1]+(b[1]-a[1])*k/m]);oh.push(true);}i++;continue;}
      let j=i+1;while(j<P.length-1&&!H[j])j++;const cum=[0];for(let k=i+1;k<=j;k++)cum.push(cum[cum.length-1]+Math.hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]));
      const L=cum[cum.length-1],m=Math.max(1,Math.round(L/step));let s=i;
      for(let k=1;k<m;k++){const d=L*k/m;while(s<j-1&&cum[s+1-i]<d)s++;const f=(d-cum[s-i])/((cum[s+1-i]-cum[s-i])||1);o.push([P[s][0]+(P[s+1][0]-P[s][0])*f,P[s][1]+(P[s+1][1]-P[s][1])*f]);oh.push(false);}
      o.push(P[j].slice());oh.push(j===P.length-1||!!H[j]);i=j;}
    return [o,oh];};
  let [P,H]=rs(P0,H0);const n=P.length;if(!ok||n<9){P.hard=H;return P;}
  const w=Math.max(3,Math.round(3/step)),rad=(Q,i)=>{if(i<w||i>=n-w)return 1e9;const a=Q[i-w],b=Q[i],c=Q[i+w],t1=Math.atan2(b[1]-a[1],b[0]-a[0]),t2=Math.atan2(c[1]-b[1],c[0]-b[0]),
    dt=Math.abs(Math.atan2(Math.sin(t2-t1),Math.cos(t2-t1)));return dt<1e-6?1e9:(Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(c[0]-b[0],c[1]-b[1]))/2/dt;};
  const win=[],W=Math.round(25/step);for(let i=w;i<n-w;i++)if(rad(P,i)<14){const a=Math.max(1,i-W),b=Math.min(n-2,i+W);if(win.length&&a<=win[win.length-1][1])win[win.length-1][1]=b;else win.push([a,b]);}
  const minR=(Q,a,b)=>{let m=1e9;for(let i=a;i<=b;i++)m=Math.min(m,rad(Q,i));return m;};
  for(const [a,b] of win){const Q=P.map(p=>p.slice()),r0=minR(P,a,b);
    for(const [h,its] of [[12,40],[6,40],[3,30],[1.5,30]]){const st=Math.max(1,Math.round(h/step));
      for(let it=0;it<its;it++){let moved=0;
        for(let i=a;i<=b;i++){if(H[i])continue;const s=Math.min(st,Math.floor(i/2),Math.floor((n-1-i)/2));let tx,tz;
          if(s>=1){const A=Q[i-2*s],B=Q[i-s],C=Q[i+s],D=Q[i+2*s];tx=(4*(B[0]+C[0])-A[0]-D[0])/6;tz=(4*(B[1]+C[1])-A[1]-D[1])/6;}
          else{tx=(Q[i-1][0]+Q[i+1][0])/2;tz=(Q[i-1][1]+Q[i+1][1])/2;}
          for(const f of [.6,.3,.12]){const nx=Q[i][0]+(tx-Q[i][0])*f,nz=Q[i][1]+(tz-Q[i][1])*f;if(Math.abs(nx-Q[i][0])+Math.abs(nz-Q[i][1])<.01)break;
            const q=[nx,nz];if(ok(nx,nz)&&segOk(Q[i-1],q)&&segOk(q,Q[i+1])){Q[i]=q;moved++;break;}}}
        if(!moved)break;}}
    if(minR(Q,a,b)>r0*1.1)for(let i=a;i<=b;i++)P[i]=Q[i];}
  [P,H]=rs(P,H);
  // a point left grazing a closed cell (a straight run cutting a corner by a hand's breadth) steps sideways onto open ground,
  // and the few points round it are evened out again
  const moved=new Set();for(let i=1;i<P.length-1;i++){if(H[i]||ok(P[i][0],P[i][1]))continue;const a=P[i-1],b=P[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;
    for(const d of [.3,-.3,.6,-.6,1,-1,1.5,-1.5,2.2,-2.2]){const x=P[i][0]-dz/l*d,z=P[i][1]+dx/l*d;if(ok(x,z)){P[i]=[x,z];for(let k=i-4;k<=i+4;k++)moved.add(k);break;}}}
  for(let it=0;it<6&&moved.size;it++)for(const i of moved){if(i<1||i>=P.length-1||H[i])continue;const x=P[i][0]*.5+(P[i-1][0]+P[i+1][0])*.25,z=P[i][1]*.5+(P[i-1][1]+P[i+1][1])*.25;if(ok(x,z))P[i]=[x,z];}
  P.hard=H;return P;}
// (v23.94) ease a whole closed ring like a bent steel rail: resampled every 1.5 m, each free point (hard(x,z) false: not on a
// platform) is drawn toward the smoothest curve through its neighbours h points away (h = 12, 6, 3, 1 samples), as long as
// ok() allows it. Long even curves instead of a straight run that hooks round at its end.
function ringRelax(P0,hard,ok,its){its=its||120;const step=1.5;let cum=[0];for(let i=1;i<=P0.length;i++){const a=P0[i-1],b=P0[i%P0.length];cum.push(cum[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]));}
  const L=cum[P0.length],n=Math.max(12,Math.round(L/step)),P=[];let j=0;
  for(let k=0;k<n;k++){const d=L*k/n;while(j<P0.length-1&&cum[j+1]<d)j++;const a=P0[j],b=P0[(j+1)%P0.length],f=(d-cum[j])/((cum[j+1]-cum[j])||1);P.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]);}
  const H=P.map(p=>hard(p[0],p[1])),at=i=>P[((i%n)+n)%n];
  const fine=(q,a,b)=>ok(q[0],q[1])&&ok((q[0]+a[0])/2,(q[1]+a[1])/2)&&ok((q[0]+b[0])/2,(q[1]+b[1])/2);
  for(const h of [24,12,6,3,1])for(let it=0;it<its;it++){let moved=0;
    for(let i=0;i<n;i++){if(H[i])continue;const A=at(i-2*h),B=at(i-h),C=at(i+h),D=at(i+2*h),tx=(4*(B[0]+C[0])-A[0]-D[0])/6,tz=(4*(B[1]+C[1])-A[1]-D[1])/6,p=P[i];
      for(const f of [.5,.2]){const q=[p[0]+(tx-p[0])*f,p[1]+(tz-p[1])*f];if(Math.abs(q[0]-p[0])+Math.abs(q[1]-p[1])<.005)break;if(fine(q,at(i-1),at(i+1))){P[i]=q;moved++;break;}}}
    if(!moved)break;}
  return P;}
// (v23.94) the sharpest bend on a closed ring: the most its heading turns over any w m (radians)
function ringTurn(P,w){w=w||30;const n=P.length,cum=[0],hd=[];for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];hd.push(Math.atan2(b[1]-a[1],b[0]-a[0]));cum.push(cum[i]+Math.hypot(b[0]-a[0],b[1]-a[1]));}
  const L=cum[n];let worst=0,j=0;for(let i=0;i<n;i++){const t=cum[i]+w;while(cum[(j%n)+1]+Math.floor(j/n)*L<t&&j<i+n)j++;if(j<i)j=i;
    const d=Math.abs(Math.atan2(Math.sin(hd[j%n]-hd[i]),Math.cos(hd[j%n]-hd[i])));if(d>worst)worst=d;}return worst;}
// how far a line turns away from a heading u within its first `dist` m (rev: its last `dist` m, arriving): radians
function railTurn(P,u,dist,rev){let acc=0,k0=rev?P.length-1:0,prev=P[k0],q=prev;
  for(let k=1;k<P.length;k++){q=rev?P[P.length-1-k]:P[k];acc+=Math.hypot(q[0]-prev[0],q[1]-prev[1]);prev=q;if(acc>=dist)break;}
  let dx=q[0]-P[k0][0],dz=q[1]-P[k0][1];if(rev){dx=-dx;dz=-dz;}const l=Math.hypot(dx,dz)||1;return Math.acos(Math.max(-1,Math.min(1,(dx*u[0]+dz*u[1])/l)));}
function makeCombat(B){
  const AM=B.armorModel,SOFT=new Set(AM.softClasses);
  const num=(v,d)=>typeof v==='number'&&isFinite(v)?v:d;
  const armorOf=d=>Math.max(0,num(d.arm,num(AM.classArmor[d.armor],0)));
  const isSoft=d=>SOFT.has(d.armor);
  // the weapon's modifier against a class: 0 = cannot engage (different domain), else a bonus or resistance
  const modOf=(W,cls)=>{const m=W.mods&&W.mods[cls];return Math.max(0,num(m,1));};
  function hit(wpn,dmg,tgtDef,opt){
    const W=B.weapons[wpn];if(!W||!tgtDef)return 0;
    dmg=Math.max(0,num(dmg,0));if(dmg<=0)return 0;
    const mod=opt&&opt.anyDomain?1:modOf(W,tgtDef.armor);if(mod<=0)return 0;
    const atk=dmg*Math.max(0,num(isSoft(tgtDef)?W.soft:W.hard,0));if(atk<=0)return 0;
    const pen=Math.max(0,num(opt&&opt.pen!=null?opt.pen:W.pen,0)),ea=Math.max(0,armorOf(tgtDef)+num(opt&&opt.armAdd,0)-pen);
    const share=Math.min(1,Math.max(0,num(tgtDef.minShare,AM.minShare)));
    const r=tgtDef.resist?Math.max(0,num(tgtDef.resist[wpn],num(tgtDef.resist['*'],1))):1;
    const out=Math.max(atk*share,atk-ea)*mod*r;
    return out>0&&isFinite(out)?out:0;}
  // expected share of a weapon's nominal damage that reaches this target (target choice; 0 = cannot hurt it)
  function eff(wpn,dmg,tgtDef){dmg=Math.max(1e-6,num(dmg,1));return hit(wpn,dmg,tgtDef)/dmg;}
  return {hit,eff,armorOf,isSoft};}
const COMBAT=makeCombat(BALANCE);
const aaOK=(d,o)=>!!d.aaK&&!!(o.def.air||o.def.plane);   // a gun that can also be turned on aircraft (gunboats): a last-choice target (hurtShare under targeting.uselessBelow)
const canHurt=(d,o)=>(o.sub?d.weapon==='depth':d.weapon!=='depth')&&(COMBAT.eff(d.weapon,d.dmg,o.def)>0||aaOK(d,o)),hurtShare=(d,o)=>aaOK(d,o)?d.aaK*.2:COMBAT.eff(d.weapon,d.dmg,o.def);   // target choice
const FACILITIES={};
for(const [k,f] of Object.entries(BALANCE.facilities))FACILITIES[k]=Object.assign({},f,f.seq?{prod:{seq:f.seq}}:{});
const PLOTS={};const ZTYPES={};
for(const [k,z] of Object.entries(BALANCE.zones)){ZTYPES[k]=Object.assign({},z,{hr:z.mp,recruit:true});PLOTS[k]=z.slots.mil+z.slots.eco+z.slots.fort;}
const AIR_ALT=BALANCE.flight.heliAlt,PLANE_ALT=BALANCE.flight.planeAlt;

// ---------- Maps ----------
// Current map dimensions. Set by useMap() when a game is created.
let WORLD_W=630,WORLD_H=360,GW=252,GH=144,X0=-315,Z0=-180,MAP=null;
const CELL=2.5;
function useMap(m){MAP=m;WORLD_W=m.W;WORLD_H=m.H;GW=WORLD_W/CELL;GH=WORLD_H/CELL;X0=-WORLD_W/2;Z0=-WORLD_H/2;}

// Dawgs: the original island, laid out on a 300x200 sketch and stretched.
const VSX=2.1,VSZ=1.8;
const DAWGS={id:'dawgs',name:'Dawgs',W:630,H:360,ns:[VSX,VSZ],maxPlayers:4,
  desc:'The original island. A cape, a central airfield and a smugglers’ coast. Best for free-for-all.',
  blobs:[{x:-122,z:76,rx:24,rz:16},{x:-104,z:84,rx:13,rz:9},{x:5,z:22,rx:80,rz:60},{x:-55,z:28,rx:34,rz:30},
    {x:-52,z:-42,rx:44,rz:40},{x:-5,z:-52,rx:42,rz:36},{x:-72,z:-6,rx:20,rz:20},
    {x:92,z:5,rx:44,rz:60},{x:55,z:-48,rx:30,rz:26},{x:40,z:-18,rx:26,rz:22}].map(b=>({x:b.x*VSX,z:b.z*VSZ,rx:b.rx*VSX,rz:b.rz*VSZ})),
  necks:[{a:[-108*VSX,66*VSZ],b:[-70*VSX,44*VSZ],w:6.5}],
  carves:[{x:-96,z:44,r:13},{x:-82,z:64,r:13},{x:-108,z:52,r:9},{x:-70,z:66,r:10},{x:-140,z:52,r:12}].map(c=>({x:c.x*VSX,z:c.z*VSZ,r:c.r*1.62})),
  ridges:[{a:[-30,-4],b:[6,-30],w:8,h:11},{a:[64,32],b:[70,-6],w:7,h:10},{a:[-92,-28],b:[-80,-58],w:7,h:10},{a:[-16,48],b:[-2,40],w:5,h:8}]
    .map(r=>({a:[r.a[0]*VSX,r.a[1]*VSZ],b:[r.b[0]*VSX,r.b[1]*VSZ],w:r.w*1.4,h:r.h})),
  zones:[['Cape Ember','hq',-130,72],['Tallow Cove','town',-108,86],['Kelp Works','resource',-110,64],['Isthmus Gate','outpost',-64,42],
    ['Marrow','town',-52,36],['Saltmarsh','town',-30,66],['Stonecut Quarry','resource',-12,24],['Fort Arden','hq',18,56],['Havel','town',48,68],
    ['Bend Outpost','outpost',32,24],['Central Airfield','stronghold',-8,2],['Oilfield','resource',-72,-6],['Eskar','town',-58,-34],
    ['Ridge Pass','outpost',-30,-24],['Kestrel Base','hq',-42,-68],['Brindle','town',-6,-56],['Northgate','stronghold',26,-58],
    ['Harrow','town',40,-16],['Cliffwatch','outpost',62,-44],['Vell','town',100,-32],['Saltpans','resource',86,-4],
    ['Blackwater Port','hq',116,12],['Orin','town',104,46]].map(z=>[z[0],z[1],Math.round(z[2]*VSX),Math.round(z[3]*VSZ)]),
  slots:[0,21,14,7]};

// Twin Reach: two mirrored landmasses joined through a central island and two long causeways. Built for teams.
const TWIN=(()=>{
  const half={
    blobs:[{x:-285,z:0,rx:155,rz:205},{x:-330,z:-150,rx:90,rz:70},{x:-330,z:150,rx:90,rz:70}],
    necks:[{a:[-150,-55],b:[-55,-40],w:6.5},{a:[-150,55],b:[-55,40],w:6.5},{a:[-230,-160],b:[-35,-196],w:6.5},{a:[-230,160],b:[-35,196],w:6.5}],
    carves:[{x:-102,z:0,r:24},{x:-102,z:-110,r:22},{x:-102,z:110,r:22}],
    ridges:[{a:[-300,-60],b:[-240,-110],w:12,h:10},{a:[-262,70],b:[-332,100],w:12,h:9}],
  };
  const mir=o=>Object.assign({},o,{x:o.x!=null?-o.x:undefined});
  const mirSeg=r=>Object.assign({},r,{a:[-r.a[0],r.a[1]],b:[-r.b[0],r.b[1]]});
  const west=[['Fort Westmark','hq',-385,0],['Highwall','hq',-360,-165],['Lowmarch','hq',-360,165],
    ['Ashford','town',-290,-78],['Millbrook','town',-290,78],['Northwold','town',-232,-188],['Southwold','town',-232,188],
    ['Redstone Quarry','resource',-298,0],['Gatepost West','outpost',-172,-52],['Bridgehead West','outpost',-172,52],['Crossing West','outpost',-205,0]];
  const eastNames=['Fort Eastmark','Ironcrest','Saltreach','Kerrow','Dunmere','Frostholm','Marisgate','Greyfield Quarry','Gatepost East','Bridgehead East','Crossing East'];
  const east=west.map((z,i)=>[eastNames[i],z[1],-z[2],z[3]]);
  const mid=[['Midway Airfield','stronghold',0,0],['Northpoint','town',0,-86],['Southpoint','town',0,86],['North Rig','resource',0,-196],['South Rig','resource',0,196]];
  const zones=west.concat(east,mid);
  return {id:'twinreach',name:'Twin Reach',W:900,H:480,ns:[2,2],maxPlayers:6,
    desc:'A larger map: two mirrored coasts, a contested central island and long causeways. Built for team battles.',
    blobs:half.blobs.concat(half.blobs.map(mir),[{x:0,z:0,rx:75,rz:125},{x:0,z:-196,rx:55,rz:24},{x:0,z:196,rx:55,rz:24}]),
    necks:half.necks.concat(half.necks.map(mirSeg)),
    carves:half.carves.concat(half.carves.map(mir)),
    ridges:half.ridges.concat(half.ridges.map(mirSeg),[{a:[-22,-48],b:[22,-60],w:9,h:8}]),
    zones,slots:[0,11,1,13,2,12]};
})();
// Procedural island maps. Each preset is a fixed seed + style, so it always builds the same island.
function genMap(o){
  const r=mulberry32(o.seed),W=o.W,H=o.H,hw=W/2,hh=H/2;
  const R=(a,b)=>a+r()*(b-a);
  const blobs=[],necks=[],carves=[],ridges=[];
  const neck=(a,b)=>necks.push({a:[a.x,a.z],b:[b.x,b.z],w:6.5});
  const st=o.style;
  if(st==='archipelago'&&o.loop){
    // equal islands around a ring, each joined to its neighbours, plus a small central isle linked to all of them
    const n=o.islands||4,isl=[],ex=hw*.56,ez=hh*.52;
    for(let k=0;k<n;k++){const a=(k+.5)/n*6.283,c={x:Math.cos(a)*ex,z:Math.sin(a)*ez,rx:104,rz:92};isl.push(c);blobs.push(c);
      blobs.push({x:c.x+Math.cos(a)*38,z:c.z+Math.sin(a)*30,rx:62,rz:55});}
    for(let k=0;k<n;k++)neck(isl[k],isl[(k+1)%n]);
    blobs.push({x:0,z:0,rx:58,rz:46});
    for(const c of isl)neck({x:c.x*.2,z:c.z*.2},{x:c.x*.62,z:c.z*.62});
  }else if(st==='archipelago'){
    const n=o.islands||5,isl=[];
    for(let k=0;k<400&&isl.length<n;k++){
      const c={x:R(-hw+110,hw-110),z:R(-hh+95,hh-95),rx:R(80,110),rz:R(70,95)};
      if(isl.some(q=>Math.hypot((q.x-c.x)/1.15,q.z-c.z)<190))continue;isl.push(c);}
    for(const c of isl){blobs.push(c);blobs.push({x:c.x+R(-40,40),z:c.z+R(-35,35),rx:c.rx*.6,rz:c.rz*.6});}
    // join every island to its nearest already-joined neighbour, plus one extra lane
    const done=[isl[0]];
    for(const c of isl.slice(1)){let b=done[0],bd=1e9;for(const d of done){const q=Math.hypot(d.x-c.x,d.z-c.z);if(q<bd){bd=q;b=d;}}neck(c,b);done.push(c);}
    if(isl.length>3)neck(isl[1],isl[isl.length-1]);
  }else if(st==='highlands'){
    blobs.push({x:0,z:0,rx:hw*.82,rz:hh*.78});
    for(let k=0;k<5;k++){const a=k/5*6.283+R(0,.6);blobs.push({x:Math.cos(a)*hw*.6,z:Math.sin(a)*hh*.55,rx:R(70,100),rz:R(60,85)});}
    for(let k=0;k<9;k++){const x=R(-hw*.7,hw*.7),z=R(-hh*.6,hh*.6),a=R(0,6.283),L=R(30,55);
      ridges.push({a:[x,z],b:[x+Math.cos(a)*L,z+Math.sin(a)*L],w:R(10,14),h:R(9,12)});}
  }else if(st==='delta'){
    blobs.push({x:-hw*.48,z:0,rx:hw*.5,rz:hh*.85},{x:hw*.48,z:0,rx:hw*.5,rz:hh*.85},{x:0,z:-hh*.55,rx:hw*.3,rz:hh*.35},{x:0,z:hh*.55,rx:hw*.3,rz:hh*.35});
    // a winding river splits the land; three bridges cross it
    for(let z=-hh;z<=hh;z+=14){const x=Math.sin(z/H*6.283*1.3+o.seed%5)*hw*.12;carves.push({x,z,r:19});}
    for(const zf of [-.5,0,.5]){const z=zf*hh*1.1,x=Math.sin(z/H*6.283*1.3+o.seed%5)*hw*.12;neck({x:x-45,z},{x:x+45,z});}
    for(let k=0;k<4;k++)ridges.push({a:[R(-hw*.8,-hw*.3),R(-hh*.6,hh*.6)],b:[R(-hw*.8,-hw*.3),R(-hh*.6,hh*.6)],w:11,h:10});
    for(let k=0;k<4;k++)ridges.push({a:[R(hw*.3,hw*.8),R(-hh*.6,hh*.6)],b:[R(hw*.3,hw*.8),R(-hh*.6,hh*.6)],w:11,h:10});
    for(const g of ridges){const L=Math.hypot(g.b[0]-g.a[0],g.b[1]-g.a[1]);if(L>60){g.b[0]=g.a[0]+(g.b[0]-g.a[0])*55/L;g.b[1]=g.a[1]+(g.b[1]-g.a[1])*55/L;}}
  }else if(st==='atoll'){
    const n=9,rx=hw*.72,rz=hh*.68;
    for(let k=0;k<n;k++){const a=k/n*6.283;blobs.push({x:Math.cos(a)*rx,z:Math.sin(a)*rz,rx:R(70,90),rz:R(55,70)});}
    for(let k=0;k<n;k++){const a=k/n*6.283,b=(k+1)/n*6.283;neck({x:Math.cos(a)*rx,z:Math.sin(a)*rz},{x:Math.cos(b)*rx,z:Math.sin(b)*rz});}
    // the lagoon is a ring of carves, so the fortified isle at its heart survives
    for(let k=0;k<18;k++){const a=k/18*6.283;carves.push({x:Math.cos(a)*rx*.5,z:Math.sin(a)*rz*.5,r:Math.min(rx,rz)*.24});}
    blobs.push({x:0,z:0,rx:55,rz:45});
    neck({x:-48,z:0},{x:-rx+40,z:0});neck({x:48,z:0},{x:rx-40,z:0});
  }else if(st==='moon'){
    // a round, airless body: crater rims (broken rings of ridges) instead of seas
    blobs.push({x:0,z:0,rx:hw*.86,rz:hh*.84});
    for(let k=0;k<3;k++){const a=k/3*6.283+R(0,1);blobs.push({x:Math.cos(a)*hw*.5,z:Math.sin(a)*hh*.45,rx:R(80,110),rz:R(70,95)});}
    for(let c=0;c<6;c++){const cx=R(-hw*.6,hw*.6),cz=R(-hh*.55,hh*.55),cr=R(26,42),gap=R(0,6.283);
      for(let k=0;k<8;k++){const a0=k/8*6.283,a1=(k+.8)/8*6.283;if(Math.abs(Math.atan2(Math.sin(a0-gap),Math.cos(a0-gap)))<.7)continue;
        ridges.push({a:[cx+Math.cos(a0)*cr,cz+Math.sin(a0)*cr],b:[cx+Math.cos(a1)*cr,cz+Math.sin(a1)*cr],w:7,h:6.5});}}
  }else if(st==='chaos'){
    // Chaos Isles: a different scatter of islands every battle, odd sizes, random causeways, lakes and ridges
    const n=Math.round(R(14,20)),isl=[];
    for(let k=0;k<4000&&isl.length<n;k++){const c={x:R(-hw+90,hw-90),z:R(-hh+80,hh-80),rx:R(60,135),rz:R(55,120)};
      if(isl.some(q=>Math.hypot(q.x-c.x,q.z-c.z)<(Math.max(q.rx,q.rz)+Math.max(c.rx,c.rz))*.6))continue;isl.push(c);}
    for(const c of isl){blobs.push(c);if(r()<.75)blobs.push({x:c.x+R(-55,55),z:c.z+R(-50,50),rx:c.rx*R(.4,.75),rz:c.rz*R(.4,.75)});}
    const done=[isl[0]];
    for(const c of isl.slice(1)){let b=done[0],bd=1e9;for(const d of done){const q=Math.hypot(d.x-c.x,d.z-c.z);if(q<bd){bd=q;b=d;}}neck(c,b);done.push(c);}
    for(let k=0;k<Math.round(n/3);k++){const a=isl[Math.floor(r()*isl.length)];let b=null,bd=1e9;
      for(const c of isl){if(c===a)continue;const q=Math.hypot(a.x-c.x,a.z-c.z)*R(.8,1.4);if(q<bd){bd=q;b=c;}}if(b)neck(a,b);}
    for(let k=0;k<Math.round(R(8,14));k++){const c=isl[Math.floor(r()*isl.length)],x=c.x+R(-c.rx*.5,c.rx*.5),z=c.z+R(-c.rz*.5,c.rz*.5),a=R(0,6.283),L=R(25,50);
      ridges.push({a:[x,z],b:[x+Math.cos(a)*L,z+Math.sin(a)*L],w:R(9,13),h:R(8,12)});}
    for(let k=0;k<Math.round(R(4,9));k++){const c=isl[Math.floor(r()*isl.length)];carves.push({x:c.x+R(-c.rx*.4,c.rx*.4),z:c.z+R(-c.rz*.4,c.rz*.4),r:R(12,22)});}
  }else if(st==='peninsula'){
    const n=7;
    for(let k=0;k<n;k++){const t=k/(n-1),x=-hw*.82+t*hw*1.64,z=Math.sin(t*3.6+o.seed%3)*hh*.38;
      blobs.push({x,z,rx:R(70,95),rz:R(80,110)});}
    for(let k=0;k<5;k++){const x=R(-hw*.7,hw*.7);ridges.push({a:[x,R(-hh*.5,hh*.5)],b:[x+R(-30,30),R(-hh*.5,hh*.5)],w:11,h:10});}
    for(const g of ridges){const L=Math.hypot(g.b[0]-g.a[0],g.b[1]-g.a[1]);if(L>55){g.b[0]=g.a[0]+(g.b[0]-g.a[0])*50/L;g.b[1]=g.a[1]+(g.b[1]-g.a[1])*50/L;}}
  }
  // land test without noise: well inside a blob or on a causeway, not carved, away from ridges and edges
  const base=(x,z)=>{let L=-2;for(const b of blobs){const v=1-Math.hypot((x-b.x)/b.rx,(z-b.z)/b.rz);if(v>L)L=v;}
    for(const c of carves){const d=Math.hypot(x-c.x,z-c.z);if(d<c.r)L=Math.min(L,-(1-d/c.r)*.6-.05);}
    return L;};
  const segD=(x,z,g)=>segDist(x,z,g.a[0],g.a[1],g.b[0],g.b[1]);
  const ok=(x,z,m)=>base(x,z)>m&&ridges.every(g=>segD(x,z,g)>g.w+16)&&necks.every(g=>segD(x,z,g)>14)&&Math.abs(x)<hw-34&&Math.abs(z)<hh-34;
  const pts=[];
  for(let k=0;k<6000&&pts.length<(o.zones||22);k++){
    const x=R(-hw+34,hw-34),z=R(-hh+34,hh-34);
    if(!ok(x,z,.33))continue;
    if(pts.some(p=>Math.hypot(p.x-x,p.z-z)<(o.spacing||56)))continue;
    if(ok(x+20,z,.15)+ok(x-20,z,.15)+ok(x,z+20,.15)+ok(x,z-20,.15)<3)continue;
    pts.push({x,z});
  }
  // HQ slots: farthest-point picks, starting from the westernmost site
  const slots=[];pts.sort((a,b)=>a.x-b.x);slots.push(0);
  while(slots.length<Math.min(o.maxPlayers||4,pts.length)){let best=-1,bd=-1;
    pts.forEach((p,i)=>{if(slots.includes(i))return;let m=1e9;for(const s of slots)m=Math.min(m,Math.hypot(p.x-pts[s].x,p.z-pts[s].z));if(m>bd){bd=m;best=i;}});slots.push(best);}
  // the most central sites become strongholds, the rest a mix
  const others=pts.map((p,i)=>i).filter(i=>!slots.includes(i)).sort((a,b)=>Math.hypot(pts[a].x,pts[a].z)-Math.hypot(pts[b].x,pts[b].z));
  const types=new Array(pts.length);slots.forEach(i=>types[i]='hq');
  others.forEach((i,k)=>{types[i]=k<(o.strongholds||1)?'stronghold':['town','outpost','town','resource','town','outpost','resource'][k%7];});
  // names: a fixed list, or (Chaos Isles) stitched from two halves, never repeating
  let SYL=o.names;
  if(!SYL){const A=['Ash','Bram','Cinder','Dread','Ember','Fen','Grim','Hollow','Iron','Jag','Kestrel','Mire','Nettle','Oak','Pyre','Rook','Scorch','Thorn','Vex','Wolf','Rust','Storm','Flint','Gale','Crow','Salt','Bone','Mad'],
    Bs=['ford','haven','gate','wick','moor','reach','point','crag','fall','hold','mouth','stead','watch','bay','ridge','marsh','drift','end','howe','rock'];
    const pool=[];for(const a of A)for(const b of Bs)pool.push(a+b);for(let i=pool.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}SYL=pool;}
  const zones=pts.map((p,i)=>[SYL[i%SYL.length],types[i],Math.round(p.x),Math.round(p.z)]);
  return {id:o.id,name:o.name,desc:o.desc,W,H,ns:[2,2],maxPlayers:Math.min(o.maxPlayers||4,slots.length),blobs,necks,carves,ridges,zones,slots,generated:true,
    palette:o.palette||'earth',noWater:!!o.noWater,hidden:!!o.hidden,chaos:!!o.chaos,large:!!o.large};
}

const NAMESETS={
  brine:['Gullhaven','Saltwick','Pennock','Driftmoor','Oarsend','Kittle Bay','Wrackton','Barnacle Point','Shelby Rock','Tidewell','Mussel Flats','Ketch Harbour','Spindrift','Cormor','Netley','Salter’s Cay','Flotsam','Pike Sound','Lowtide','Skerry','Herring Row','Foghorn','Kelpie','Rookstone'],
  thorn:['Thornridge','Cragmoor','High Tor','Bramblegate','Scree Pass','Ravensfell','Ironhill','Gorsedale','Stonewatch','Blackpine','Hollowcairn','Eagle’s Rest','Ashtor','Brackenfold','Windcrag','Slatebrook','Hawkspur','Granite Cut','Fellmoor','Tarn Hollow','Bleakstone','Crowhill','Ridgeway','Holt'],
  delta:['Silverford','Reedmarsh','Millrace','Ferry Cross','Sedgeworth','Bullrush','Otter Bend','Willowmere','Lockhaven','Wharfside','Mudbank','Eelgrass','Gravel Bar','Heronby','Sluice Gate','Weirton','Rushden','Fenwick','Tow Path','Brackwater','Oxbow','Silt Point','Rivermouth','Carrow'],
  coral:['Lagoon Gate','Coral Bay','Palm Reach','Sandy Hook','Turtle Cay','Reef Fort','Conch Point','Shell Beach','Pearl Rock','Mangrove','Lighthouse','Breakers','Blue Hole','Saltpan Key','Gull Key','Anchor Rest','Tern Isle','Marlin Point','Sunset Cay','Driftwood','Atoll Light','Grouper','Starfish','Cove End'],
  fang:['Fang Point','Spine Gate','Jawbone','Toothcliff','Longreach','Narrowneck','Gullet','Molar Hill','Biting Bay','Snout Head','Cuspid','Ridgeback','Fangmouth','Hookend','Canine Rock','Overbite','Gumline','Tusk','Chinstrap','Maw','Barb','Prong','Gnash','Underjaw'],
  ember:['Ember Key','Cinderport','Ashfall','Smoulder','Kiln Isle','Charwick','Firebrand','Soot Bay','Brazier','Scorch Point','Flint Cay','Hearthstone','Ignis','Tinder','Pyre','Clinker','Coalhaven','Bellows','Sparrow Spark','Slag Isle','Furnace Head','Torchlight','Ashen Cove','Glowmere'],
};
const GEN_PRESETS=[
  {id:'brine',name:'Brine Archipelago',style:'archipelago',seed:4107,W:760,H:440,islands:5,zones:22,names:NAMESETS.brine,palette:'arctic',
    desc:'Five frozen islands strung together by narrow causeways, ringed by glaciers and drifting ice. Every crossing is a chokepoint.'},
  {id:'thorn',name:'Thornridge',style:'highlands',seed:913,W:720,H:420,zones:21,names:NAMESETS.thorn,palette:'arctic',
    desc:'One rugged, snowbound island ribbed with mountain spurs and edged by glaciers. Fights funnel through the passes.'},
  {id:'delta',name:'Silverdelta',style:'delta',seed:2210,W:760,H:440,zones:22,names:NAMESETS.delta,strongholds:2,
    desc:'A river splits the land in two. Three bridges decide everything.'},
  {id:'coral',name:'Coral Ring',style:'atoll',seed:77,W:720,H:460,zones:20,names:NAMESETS.coral,
    desc:'An atoll around a lagoon, with a fortified isle at its heart.'},
  {id:'fang',name:'Long Fang',style:'peninsula',seed:5150,W:860,H:380,zones:21,names:NAMESETS.fang,palette:'desert',
    desc:'A long, winding spit of desert studded with cactus. Fronts move east and west along it.'},
  {id:'ember',name:'Ember Isles',style:'archipelago',seed:3301,W:840,H:500,islands:4,loop:true,zones:21,spacing:52,names:NAMESETS.ember,palette:'desert',
    desc:'Four sun-baked desert islands in a loop. Flank around, or punch across the middle.'},
];
const MAPS={dawgs:DAWGS,twinreach:TWIN};
// Training Grounds: the tutorial's small 1v1 island. Four forts: your HQ, the enemy HQ and two neutral fortresses between them.
MAPS.tutorial={id:'tutorial',name:'Training Grounds',W:480,H:300,ns:[2,2],maxPlayers:2,hidden:true,fixedTypes:true,
  desc:'A small training island with four forts.',
  blobs:[{x:-150,z:0,rx:82,rz:105},{x:0,z:0,rx:120,rz:95},{x:150,z:0,rx:82,rz:105}],necks:[],carves:[],
  ridges:[{a:[-12,-118],b:[8,-82],w:9,h:9},{a:[-8,118],b:[12,82],w:9,h:9}],
  zones:[['Home Fort','hq',-172,0],['West Fort','fortress',-58,-42],['East Fort','fortress',58,42],['Enemy HQ','hq',172,0]],
  slots:[0,3]};
// Devtest: a test range, not a battle. Your HQ and one of every base type in a row on one island (ports on the south shore),
// the enemy's HQ alone on an islet far to the east, its AI held back for good.
MAPS.devtest={id:'devtest',name:'Devtest Range',W:860,H:320,ns:[2,2],maxPlayers:2,hidden:true,fixedTypes:true,
  desc:'Test range: every base type, every building, one of every unit (carrier battle units too), unlimited money.',
  blobs:[{x:-300,z:0,rx:105,rz:95},{x:-140,z:0,rx:110,rz:92},{x:20,z:0,rx:110,rz:92},{x:170,z:0,rx:105,rz:95},{x:375,z:0,rx:42,rz:42}],necks:[{a:[256,34],b:[346,14],w:5,bridge:true}],carves:[],ridges:[],
  // (26.14) every biome on one range: snow over the west end (HQ, Fortress), temperate in the middle, desert over the Airbase island; a wood in each
  biomes:[{x:-335,z:0,r:125,type:'arctic'},{x:205,z:0,r:120,type:'desert'}],
  forests:[{x:-285,z:-62,r:20},{x:-150,z:-58,r:22},{x:-55,z:40,r:18},{x:35,z:58,r:18},{x:165,z:58,r:18}],
  zones:[['Test HQ','hq',-310,0],['Test Fortress','fortress',-200,-30],['Test Port Fortress','fortress',-110,60,true],['Test Town','town',-10,-35],['Test Port','town',80,48,true],['Test Airbase','airbase',190,-20],['Idle HQ','hq',378,0]],
  slots:[0,6]};
for(const p of GEN_PRESETS)MAPS[p.id]=genMap(p);
// Balanced layouts (built offline): every HQ gets a fair share of Towns, Fortresses, Airbases and Ports, with a contested
// middle. zones = [name, type, x, z]; the first maxPlayers entries are the HQ start slots.
const LAYOUTS={
  dawgs:[['Cape Ember','hq',250,62],['Blackwater Port','hq',-80,-128],['Kestrel Base','hq',60,122],['Fort Arden','hq',-150,42],['Central Airfield','airbase',150,82],['Kelp Works','town',60,42],['Oilfield','airbase',-70,102],['Isthmus Gate','fortress',180,32],['Stonecut Quarry','fortress',130,-8],['Havel','town',60,-48],['Eskar','town',20,-8],['Brindle','town',250,-8],['Vell','town',-150,-38],['Tallow Cove','town',190,-78],['Saltpans','town',-150,-108],['Gullmere','airbase',0,-68],['Orin','town',-40,2],['Marrow','fortress',80,-108],['Copperhill','town',-80,42],['Saltmarsh','fortress',-270,132],['Bend Outpost','fortress',-90,-48],['Wexley','town',120,-68],['Ridge Pass','fortress',-10,102]],
  twinreach:[['Fort Westmark','hq',-385,0],['Fort Eastmark','hq',385,0],['Highwall','hq',-360,-165],['Saltreach','hq',360,165],['Lowmarch','hq',-360,165],['Ironcrest','hq',360,-165],['Greyfield Quarry','airbase',-340,82],['Midway Airfield','airbase',340,82],['North Rig','town',-350,-78],['South Rig','town',350,-78],['Ashford','airbase',-290,-98],['Millbrook','airbase',290,-98],['Kerrow','town',-400,102],['Southwold','town',400,102],['Redstone Quarry','fortress',-310,22],['Gatepost West','fortress',310,22],['Bridgehead West','fortress',-260,162],['Marisgate','fortress',260,162],['Crossing West','fortress',-290,-198],['Dunmere','fortress',290,-198],['Bridgehead East','town',-200,-78],['Northpoint','town',200,-78],['Northwold','airbase',0,92],['Gatepost East','fortress',0,32],['Frostholm','town',0,182],['Southpoint','town',0,-28],['Crossing East','fortress',0,-108]],
  brine:[['Gullhaven','hq',30,-118],['Skerry','hq',-280,-108],['Cormor','hq',140,172],['Mussel Flats','hq',-130,172],['Oarsend','town',270,-58],['Kelpie','town',310,-128],['Saltwick','airbase',-230,-158],['Kittle Bay','fortress',30,-18],['Pennock','airbase',210,162],['Tidewell','town',-200,62],['Ketch Harbour','fortress',-30,-38],['Salter’s Cay','town',-130,62],['Driftmoor','airbase',-70,132],['Pike Sound','town',-170,-38],['Lowtide','fortress',-250,-18],['Herring Row','fortress',-220,152],['Wrackton','airbase',70,-58],['Spindrift','fortress',80,102],['Netley','town',-170,-128],['Flotsam','town',240,-178],['Foghorn','fortress',220,102]],
  thorn:[['Thornridge','hq',230,-18],['Bleakstone','hq',-220,42],['Blackpine','hq',-40,-128],['Slatebrook','hq',10,112],['Granite Cut','town',170,32],['Crowhill','town',-110,-168],['Fellmoor','town',-250,-28],['Ravensfell','airbase',90,-118],['Cragmoor','fortress',-160,2],['Tarn Hollow','town',-40,-48],['Holt','town',10,32],['Ironhill','fortress',290,32],['Hollowcairn','airbase',130,72],['Gorsedale','town',-210,122],['Brackenfold','fortress',-60,152],['Stonewatch','town',70,72],['Ashtor','town',200,-88],['High Tor','fortress',100,2],['Bramblegate','fortress',20,-88],['Eagle’s Rest','airbase',-140,122],['Scree Pass','fortress',-160,-58]],
  delta:[['Silverford','hq',-270,142],['Silt Point','hq',330,-58],['Mudbank','hq',-190,-168],['Gravel Bar','hq',70,152],['Sluice Gate','fortress',80,-148],['Otter Bend','fortress',200,-148],['Millrace','airbase',-60,92],['Fenwick','town',320,42],['Tow Path','town',80,-38],['Brackwater','town',-220,62],['Oxbow','town',-120,112],['Reedmarsh','town',-280,-128],['Ferry Cross','town',-110,-118],['Sedgeworth','airbase',-250,-18],['Lockhaven','town',240,-98],['Bullrush','airbase',290,92],['Willowmere','fortress',-310,-58],['Wharfside','town',-160,12],['Eelgrass','fortress',-100,12],['Heronby','fortress',-330,62],['Rushden','fortress',160,122],['Weirton','town',120,72]],
  coral:[['Lagoon Gate','hq',180,-138],['Driftwood','hq',-190,152],['Lighthouse','hq',-150,-168],['Saltpan Key','hq',170,142],['Reef Fort','fortress',0,2],['Coral Bay','town',-120,182],['Palm Reach','fortress',260,122],['Turtle Cay','town',-250,-108],['Shell Beach','fortress',170,-58],['Conch Point','fortress',-290,-38],['Sunset Cay','fortress',-200,52],['Cove End','town',-80,112],['Sandy Hook','town',80,182],['Gull Key','airbase',280,32],['Mangrove','town',-120,-98],['Anchor Rest','airbase',20,-178],['Breakers','fortress',-170,-68],['Blue Hole','town',170,62],['Tern Isle','airbase',-280,32],['Atoll Light','town',250,-98],['Grouper','town',100,-178]],
  fang:[['Fang Point','hq',-260,112],['Barb','hq',100,-148],['Snout Head','hq',320,-118],['Canine Rock','hq',-150,-78],['Spine Gate','fortress',150,-98],['Hookend','town',-360,52],['Gullet','airbase',-40,-98],['Overbite','town',-170,-8],['Jawbone','fortress',-20,2],['Gumline','town',-200,52],['Chinstrap','town',290,-38],['Maw','town',100,-58],['Molar Hill','airbase',-380,112],['Cuspid','airbase',210,-138],['Gnash','town',370,-68],['Toothcliff','fortress',340,-8],['Longreach','town',130,-8],['Ridgeback','fortress',-300,52],['Fangmouth','fortress',210,-78],['Narrowneck','town',-100,-8],['Tusk','fortress',-250,-28]],
  ember:[['Ember Key','hq',90,122],['Coalhaven','hq',-150,-158],['Pyre','hq',-240,132],['Scorch Point','hq',230,-148],['Sparrow Spark','airbase',0,2],['Bellows','town',130,-58],['Cinderport','town',-200,-28],['Ashfall','airbase',110,-118],['Soot Bay','fortress',-180,172],['Smoulder','airbase',-140,-28],['Flint Cay','fortress',150,-158],['Firebrand','fortress',130,62],['Ashen Cove','town',230,32],['Kiln Isle','airbase',210,92],['Hearthstone','fortress',240,-78],['Brazier','fortress',150,162],['Ignis','town',-130,32],['Tinder','town',200,-28],['Clinker','fortress',-90,-118],['Slag Isle','town',-220,62],['Charwick','airbase',-120,162],['Torchlight','town',-210,-108]],
};
// coves the offline balancer dropped because the inlet changed who reaches a base first (map id -> zone indexes)
const COVE_SKIP={"dawgs":[2],"crown":[14,22,26,34,38]};
for(const [id,zs] of Object.entries(LAYOUTS)){const m=MAPS[id];m.zones=zs.map(z=>z.slice());m.slots=zs.map((z,i)=>z[1]==='hq'?i:-1).filter(i=>i>=0);m.balanced=true;}
// Crown of Eight: the large map, up to 8 armies. Eight home islands ring an inland sea around a fortified central island.
// The world is square and the starts sit between its axes, so all eight are exact mirror images of each other.
// Every army starts the same: an HQ, a Town and an Airbase at home, a causeway to a harbour Town on the central island,
// and a Fortress on each ring crossing, shared with its neighbour. The middle holds a central Airfield and four Citadels.
MAPS.crown=(()=>{
  const W=1040,H=1040,ex=400,ez=400,TAU=6.2832,P=(f,a)=>[Math.round(Math.cos(a)*ex*f),Math.round(Math.sin(a)*ez*f)];
  const HQ=['Kingsreach','Stormhold','Ironmouth','Ravenmark','Goldcrest','Wolfden','Highmoor','Ashenvale'];
  const TOWN=['Millbrook','Fairhaven','Brightwater','Oakhollow','Thornbury','Elmstead','Kettleby','Rosewick'];
  const AIR=['Falcon Field','Hawk Field','Kite Field','Osprey Field','Merlin Field','Harrier Field','Condor Field','Eagle Field'];
  const PORT=['Inner Quay','Saltmarket','Lanternport','Dockside','Anchorage','Wharfholm','Reedport','Tideway'];
  const GATE=['Crown Gate','Bastion Ford','Iron Bridge','Warden Keep','Stone Ford','Sentinel Pass','Watchtower','Gatehold'];
  const blobs=[{x:0,z:0,rx:212,rz:212}],necks=[],carves=[],ridges=[],hq=[],rest=[];
  for(let k=0;k<8;k++){const a=(k+.5)/8*TAU,g=a+TAU/16;
    const [hx,hz]=P(1,a),[ox,oz]=P(1.13,a),[gx,gz]=P(1.01,g);
    blobs.push({x:hx,z:hz,rx:125,rz:100},{x:ox,z:oz,rx:80,rz:66},{x:gx,z:gz,rx:72,rz:60});
    const [s1x,s1z]=P(.82,a),[s2x,s2z]=P(.46,a);necks.push({a:[s1x,s1z],b:[s2x,s2z],w:6.5});   // causeway to the centre
    const [rx1,rz1]=P(1.24,a-.1),[rx2,rz2]=P(1.24,a+.1);ridges.push({a:[rx1,rz1],b:[rx2,rz2],w:8,h:7});   // a low ridge on the coast behind each HQ
    hq.push([HQ[k],'hq',...P(1.14,a)]);
    const sd=k%2?-1:1;   // mirrored on every other island, so each start is an exact mirror image of its neighbours
    rest.push([TOWN[k],'town',...P(.94,a-.21*sd)],[AIR[k],'airbase',...P(.9,a+.2*sd)],[PORT[k],'town',...P(.48,a)],[GATE[k],'fortress',...P(1.03,g)]);}
  // the inland sea between the ring and the central island (the causeways cross it)
  for(let k=0;k<40;k++){const a=k/40*TAU;const [cx,cz]=P(.64,a);carves.push({x:cx,z:cz,r:36});}
  rest.push(['Crown Airfield','airbase',0,0],['North Citadel','fortress',0,-100],['East Citadel','fortress',100,0],['South Citadel','fortress',0,100],['West Citadel','fortress',-100,0]);
  const zones=hq.concat(rest);
  return {id:'crown',name:'Crown of Eight',W,H,ns:[2,2],maxPlayers:8,large:true,balanced:true,
    desc:'The large map: eight home islands ring an inland sea around a fortified central island.',
    blobs,necks,carves,ridges,zones,slots:hq.map((z,i)=>i)};
})();
// moons: small airless battlefields used when a fleet in orbit defends its planet
const MOON_NAMES=['Tranquil Base','Crater Rim','Dust Flats','Shadow Ridge','Regolith Works','Highland Post','Lunar Gate','Basalt Plain','Echo Crater','Far Side','Pale Mesa','Ash Basin','Glass Field','Silent Sea'];
const MOONS={dawgs:['Ashmoon',611],coral:['Pearl',902],fang:['Splinter',143],delta:['Silt',388],brine:['Saltmoon',755],thorn:['Briar',264],ember:['Cinder',519],twinreach:['Gemini',830]};
for(const [planet,[nm,seed]] of Object.entries(MOONS))
  MAPS['moon_'+planet]=genMap({id:'moon_'+planet,name:nm,style:'moon',seed,W:600,H:380,zones:13,spacing:58,maxPlayers:2,names:MOON_NAMES,palette:'moon',noWater:true,hidden:true,
    desc:`The moon of ${MAPS[planet].name}. Grey dust, crater rims, no water.`});

// ---------- base types ----------
// Maps are authored with the old site kinds (stronghold, outpost, resource, town). convertMap turns every non-HQ site into
// a Fortress, Town or Airbase and marks coastal sites, so each map gets a spread of types and some Ports.
function landRaw(m,x,z){ // the island shape without noise (same rules as buildMap's land())
  let L=-2;for(const b of m.blobs){const v=1-Math.hypot((x-b.x)/b.rx,(z-b.z)/b.rz);if(v>L)L=v;}
  for(const c of m.carves){const d=Math.hypot(x-c.x,z-c.z);if(d<c.r)L=Math.min(L,-(1-d/c.r)*.6-.05);}
  for(const c of m.channels||[]){const d=segDist(x,z,c.a[0],c.a[1],c.b[0],c.b[1]);if(d<c.w)L=Math.min(L,-(1-d/c.w)*.6-.05);}
  for(const b of m.isles||[]){const v=1-Math.hypot((x-b.x)/b.rx,(z-b.z)/b.rz);if(v>L)L=v;}
  for(const n of m.necks){const nv=1-segDist(x,z,n.a[0],n.a[1],n.b[0],n.b[1])/n.w;if(nv*.5>L)L=nv*.5;}
  const ex=Math.min(x+m.W/2,m.W/2-x,z+m.H/2,m.H/2-z);L-=Math.max(0,(8-ex)/8);return L;}
function coastDist(m,x,z,r,reach){ // metres past the ring to deep water, or Infinity
  const MX=BALANCE.mapMix;if(m.noWater)return Infinity;
  for(let d=MX.portReachMin;d<=(reach||MX.portReachMax);d+=2)for(let a=0;a<32;a++){const t=a/32*6.2832;
    if(landRaw(m,x+Math.cos(t)*(r+d),z+Math.sin(t)*(r+d))<MX.portWater)return d;}
  return Infinity;}
const PORT_TYPES=new Set(['hq','fortress','town']);
function convertMap(m){
  if(m.balanced){ // types are already final: only mark which sites can be Ports
    m.zones=m.zones.map(z=>[z[0],z[1],z[2],z[3],z[4]==='port'||z[1]!=='airbase'&&coastDist(m,z[2],z[3],BALANCE.zones[z[1]].r)<Infinity]);
    m.mix=baseMix(m.zones);return;}
  if(m.fixedTypes){   // hand-placed base types (the tutorial): keep them, only work out which bases touch water
    m.zones=m.zones.map(z=>[z[0],z[1],z[2],z[3],coastDist(m,z[2],z[3],BALANCE.zones[z[1]].r)<Infinity]);m.mix=baseMix(m.zones);return;}
  const MX=BALANCE.mapMix,Z=m.zones,slots=new Set(m.slots),diag=Math.hypot(m.W,m.H);
  const old=Z.map(z=>z[1]),R0=t=>BALANCE.zones[t]?BALANCE.zones[t].r:11;
  const coast=Z.map((z,i)=>coastDist(m,z[2],z[3],R0(slots.has(i)?'hq':'town')));
  const ridgeClear=(x,z)=>m.ridges.reduce((a,g)=>Math.min(a,segDist(x,z,g.a[0],g.a[1],g.b[0],g.b[1])-g.w),99);
  const free=Z.map((z,i)=>i).filter(i=>!slots.has(i)),n=free.length,type=Z.map((z,i)=>slots.has(i)?'hq':null);
  const spread=(i,set)=>{let d=1e9;for(const k of set)d=Math.min(d,Math.hypot(Z[i][2]-Z[k][2],Z[i][3]-Z[k][3]));return Math.min(1,d/(diag*.25));};
  const pick=(count,score)=>{const out=[];for(let k=0;k<count;k++){let b=-1,bs=-1e9;
      for(const i of free){if(type[i]||out.includes(i))continue;const s=score(i,out);if(s>bs){bs=s;b=i;}}if(b<0)break;out.push(b);}return out;};
  // airbases: open, inland ground, spread apart (a site already called an airfield always is one)
  const nAir=Math.max(MX.minAirbases,Math.round(n*MX.airbase));
  for(const i of pick(nAir,(i,out)=>(/airfield/i.test(Z[i][0])?10:0)+Math.min(1,ridgeClear(Z[i][2],Z[i][3])/40)
      +Math.min(1,Math.max(0,landRaw(m,Z[i][2],Z[i][3]))/.6)*.5-(coast[i]<Infinity?.6:0)+1.2*spread(i,[...m.slots,...out])))type[i]='airbase';
  // fortresses: walled sites first (strongholds, then outposts), spread across the map
  const nFort=Math.round(n*MX.fortress);
  for(const i of pick(nFort,(i,out)=>(old[i]==='stronghold'?2:old[i]==='outpost'?1:0)+1.5*spread(i,[...m.slots,...out])))type[i]='fortress';
  for(const i of free)if(!type[i])type[i]='town';
  // make sure both Fortresses and Towns can be Ports when the map has water: swap a coastal site in if needed
  // Ports: every map with water gets minPorts of them outside the HQs, including at least one Port Fortress and one Port Town.
  // A site a little farther from the sea may serve (portFallbackReach); failing that, a coastal site of the other type swaps over.
  if(!m.noWater){
    const ports=t=>free.filter(i=>type[i]===t&&coast[i]<Infinity);
    for(const reach of [MX.portFallbackReach,MX.portFallbackReach*1.5]){
      const far=Z.map((z,i)=>coast[i]<Infinity||slots.has(i)?Infinity:coastDist(m,z[2],z[3],R0(type[i]),reach));
      const near=(t)=>free.filter(i=>type[i]===t&&coast[i]===Infinity&&far[i]<Infinity).sort((a,b)=>far[a]-far[b])[0];
      for(const t of ['town','fortress']){while(ports('town').length+ports('fortress').length<MX.minPorts){const f=near(t);if(f==null)break;coast[f]=far[f];}}
      for(const want of ['fortress','town'])if(!ports(want).length){const f=near(want);if(f!=null)coast[f]=far[f];}
    }
    for(const [want,other] of [['fortress','town'],['town','fortress']]){if(ports(want).length)continue;
      const c=ports(other);if(c.length>1){const d=free.find(i=>type[i]===want&&coast[i]===Infinity);if(d!=null){type[c[0]]=want;type[d]=other;}}}
  }
  m.zones=Z.map((z,i)=>[z[0],type[i],z[2],z[3],coast[i]<Infinity]);
  m.mix=baseMix(m.zones);
}
// counts of each base type on a map (used by the setup screen and the campaign)
function baseMix(zones){const c={hq:0,fortress:0,town:0,airbase:0,port:0};
  for(const z of zones){c[z[1]]++;if(z[4]&&PORT_TYPES.has(z[1]))c.port++;}return c;}
// the skirmish list now offers only the sector maps; the older maps stay for the campaign (hidden from the list)
for(const m of Object.values(MAPS))m.hidden=true;
// ---------- sector maps ----------
// Laid out by hand at full battlefield scale (scaled:true: MAP_SCALE does not stretch them again). Each map is a list of
// sectors; a sector is a group of bases (a home sector also holds an HQ). Holding every base of a sector pays a bonus and
// runs a supply train round the sector's railway (see BALANCE.sectors). Terrain is shaped around the plan: ridges and
// lakes mark sector borders with passes through them, forests (`forests`) and biome regions (`biomes`, blended per
// place; the map's `palette` is the ground everywhere else) give each sector its own character. Balance comes from
// symmetry: mirrored (two armies) or rotated (four, six) copies of one home sector and its neighbours.
function sectorMap(o){
  const zones=[],sectors=[];
  for(const s of o.sectors){const ids=[];for(const z of s.zones){ids.push(zones.length);zones.push([z[0],z[1],Math.round(z[2]),Math.round(z[3])].concat(z[4]==='port'?['port']:[]));}   // 'port': a Port even when the sea is a little out of reach
    sectors.push({name:s.name,diff:s.diff||1,zones:ids,home:!!s.home});}
  const slots=zones.map((z,i)=>z[1]==='hq'?i:-1).filter(i=>i>=0);
  return Object.assign({ns:[2.4,2.4],necks:[],carves:[],ridges:[],forests:[],biomes:[],palette:'earth'},o,
    {zones,slots,sectors,balanced:true,scaled:true,sectorMap:true,maxPlayers:slots.length});
}
// rotate a point / a shape about the map centre
const rotP=(p,a)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a)];
const rotB=(b,a)=>{const [x,z]=rotP([b.x,b.z],a);return Object.assign({},b,{x,z});};
const rotR=(r,a)=>Object.assign({},r,{a:rotP(r.a,a),b:rotP(r.b,a)});
const mirX=b=>Object.assign({},b,{x:-b.x});const mirR=r=>Object.assign({},r,{a:[-r.a[0],r.a[1]],b:[-r.b[0],r.b[1]]});
const SECTOR_MAPS=[];
// (v24.2) the skirmish maps rebuilt round the water: every map has a navigable sea through its middle, crossed by high road
// bridges (spans) that ships pass beneath, ports for every army, one city at the centre and mountain ridges whose passes are
// the chokepoints between sectors. channels = water capsules {a,b,w}, isles = islands raised out of the water, cities = the
// town(s) that are cities.
// Twin Valleys (2 armies): the Midvale Strait runs north to south from the Frostridge fjord to the Saltbay gulf. Midvale (the
// city) and Midvale Keep stand on the island mid-strait; Frostridge's fortress and Saltbay Field sit on islets. Six high bridges
// cross the strait. A ridge on each bank leaves three passes (north, centre, south). Mirrored west / east.
SECTOR_MAPS.push((()=>{
  const W={name:'Westmarch',home:true,zones:[['Westmarch','hq',-375,0],['Aldwick','town',-388,-168],['Fort Halden','fortress',-238,22],['Westfield','airbase',-330,165]]};
  const E={name:'Eastmarch',home:true,zones:W.zones.map(z=>[{Westmarch:'Eastmarch',Aldwick:'Brennock','Fort Halden':'Fort Corvan',Westfield:'Eastfield'}[z[0]],z[1],-z[2],z[3]])};
  const blobs=[{x:0,z:0,rx:470,rz:300},{x:-300,z:0,rx:180,rz:290}];
  const ridges=[{a:[-178,-182],b:[-162,-48],w:15,h:10},{a:[-162,62],b:[-180,190],w:15,h:10},{a:[-298,-62],b:[-332,-118],w:14,h:9},{a:[-332,-118],b:[-338,-198],w:14,h:9},{a:[-292,96],b:[-242,124],w:13,h:8}];
  const spans=[{a:[-22,-206],b:[-104,-206]},{a:[-50,-8],b:[-122,-8]},{a:[-34,262],b:[-114,262]}];
  return sectorMap({id:'twinvalleys',name:'Twin Valleys',W:960,H:640,palette:'earth',
    desc:'Two armies, five sectors. Home valleys face each other across the Midvale Strait; the city of Midvale holds its island, six high bridges cross the water and three mountain passes guard each bank.',
    blobs:blobs.concat(blobs.map(mirX).filter(b=>b.x!==0)),
    carves:[{x:0,z:-238,r:88},{x:0,z:244,r:95},{x:-462,z:-198,r:52},{x:462,z:-198,r:52}],
    channels:[{a:[0,-340],b:[0,-240],w:34},{a:[0,-150],b:[0,150],w:100},{a:[0,240],b:[0,340],w:52}],
    isles:[{x:0,z:-232,rx:44,rz:36},{x:0,z:-6,rx:66,rz:120},{x:0,z:240,rx:56,rz:40}],
    spans:spans.concat(spans.map(n=>({a:[-n.a[0],n.a[1]],b:[-n.b[0],n.b[1]]}))),
    ridges:ridges.concat(ridges.map(mirR)),cities:['Midvale'],railWater:8,navy:14,
    biomes:[{x:0,z:-330,r:250,type:'arctic'},{x:0,z:310,r:230,type:'desert'}],
    forests:[{x:-300,z:-230,r:45},{x:300,z:-230,r:45},{x:-205,z:-110,r:34},{x:205,z:-110,r:34},{x:-205,z:120,r:34},{x:205,z:120,r:34},{x:-430,z:90,r:34},{x:430,z:90,r:34}],
    sectors:[W,E,
      {name:'Frostridge',diff:1.35,zones:[['Frostridge','fortress',0,-232],['Coldwater','town',-118,-248],['Highmere','town',118,-248]]},
      {name:'Midvale',diff:1.5,zones:[['Midvale Keep','fortress',0,-74],['Midvale','town',0,42,'port']]},
      {name:'Saltbay',diff:1.2,zones:[['Saltbay Field','airbase',0,236],['Dunmore','town',-122,224],['Sandhaven','town',122,224]]}]});
})());
// Four Crowns (4 armies): a round island. The ring lake round the Crown Heart opens to the sea through four channels, one down the
// middle of each coast sector; each channel is crossed by a high bridge between that coast's port town and fortress, and four
// long diagonal bridges reach the Crown, the city on the central island. A ridge walls every home off from its two coasts, cut
// by one pass on the coast road. Rotated copies of one quarter.
SECTOR_MAPS.push((()=>{
  const Q=[0,1,2,3].map(k=>k*Math.PI/2),HN=['Northwatch','Eastgate','Southmoor','Westreach'],EN=['Ice Coast','Amber Coast','Sun Coast','Green Coast'];
  const homeZ=[['hq',-410,-410],['town',-478,-238],['airbase',-238,-470],['fortress',-288,-288]];
  const HZN=[['Northwatch','Kesten','Northwatch Field','Fort Rime'],['Eastgate','Harlow','Eastgate Field','Fort Ember'],['Southmoor','Dorran','Southmoor Field','Fort Dune'],['Westreach','Maple Cross','Westreach Field','Fort Larch']];
  const edgeZ=[['town',-70,-418],['fortress',72,-418]],EZN=[['Frostholm','Fort Skerry'],['Copperport','Fort Cinder'],['Palmport','Fort Mirage'],['Reedport','Fort Alder']];
  const sectors=[];
  Q.forEach((a,k)=>{sectors.push({name:HN[k],home:true,zones:homeZ.map((z,i)=>{const p=rotP([z[1],z[2]],a);return [HZN[k][i],z[0],p[0],p[1]];})});});
  Q.forEach((a,k)=>{sectors.push({name:EN[k],diff:1.25,zones:edgeZ.map((z,i)=>{const p=rotP([z[1],z[2]],a);return [EZN[k][i],z[0],p[0],p[1]];})});});
  sectors.push({name:'Crown Heart',diff:1.6,zones:[['Crown','town',0,0,'port']]});
  const blobs=[{x:0,z:0,rx:560,rz:560}],ridges=[],carves=[],channels=[],spans=[],forests=[];
  const c=Math.cos(Math.PI/8),sn=Math.sin(Math.PI/8),ray=(dx,dz,r0,r1)=>({a:[dx*r0,dz*r0],b:[dx*r1,dz*r1],w:15,h:10});
  Q.forEach(a=>{blobs.push(rotB({x:-390,z:-390,rx:200,rz:200},a));
    for(const sd of [-1,1])ridges.push(rotR(ray(sd*sn,-c,300,360),a),rotR(ray(sd*sn,-c,452,552),a));   // home | coast borders, a pass at r~405
    forests.push(rotB({x:-470,z:-420,r:42},a),rotB({x:-200,z:-330,r:34},a),rotB({x:-150,z:-470,r:30},a));
    channels.push({a:rotP([0,-250],a),b:rotP([0,-600],a),w:28});
    spans.push({a:rotP([-56,-338],a),b:rotP([56,-338],a)},{a:rotP([-38,-38],a),b:rotP([-240,-240],a)});
    const cv=rotP([-545,-275],a);carves.push({x:cv[0],z:cv[1],r:52});});
  // the ring lake: many overlapping carves, so the shore runs smooth; a gentle four-fold wobble keeps it natural (and fair)
  for(let k=0;k<88;k++){const t=k/88*Math.PI*2,R=202+5*Math.sin(8*t+.6)+3*Math.sin(12*t),r=98+3*Math.sin(4*t+1.1);carves.push({x:Math.cos(t)*R,z:Math.sin(t)*R,r});}
  return sectorMap({id:'fourcrowns',name:'Four Crowns',W:1180,H:1180,palette:'earth',
    desc:'Four armies, nine sectors. Four channels open the Crown lake to the sea; the city of Crown holds the island, high bridges cross every channel and a mountain pass guards each way out of a home.',
    blobs,carves,channels,spans,ridges,forests,sectors,cities:['Crown'],railWater:8,navy:14,
    biomes:[{x:0,z:-560,r:420,type:'arctic'},{x:0,z:560,r:420,type:'desert'}]});
})());
// Hexfall (6 armies): six homes round an inland sea that breaks out to the ocean down six channels, one through the middle of
// every border sector (a port town and a fortress on opposite banks, joined by a high bridge). The Citadel, the city, holds the
// central island, reached by six long bridges, one from each home. Ridges wall every home off from its border sectors, with one
// pass on the coast road. Snow to the north, desert to the south. Rotated copies of one sixth.
SECTOR_MAPS.push((()=>{
  const N=6,D=Math.PI*2/N,sectors=[],blobs=[{x:0,z:0,rx:625,rz:625}],ridges=[],forests=[],carves=[],channels=[],spans=[];
  const HN=['Highfrost','Stonebridge','Redcliff','Sunscar','Willowmere','Greymark'];
  const HZ=[['Highfrost','Rimeholm','Fort Glacier','Highfrost Field'],['Stonebridge','Millford','Fort Granite','Stonebridge Field'],['Redcliff','Claymoor','Fort Ochre','Redcliff Field'],
    ['Sunscar','Dustwell','Fort Mesa','Sunscar Field'],['Willowmere','Fernlow','Fort Bracken','Willowmere Field'],['Greymark','Ashby','Fort Slate','Greymark Field']];
  const BN=['Frostgate','Riverlands','Ochre Reach','Dune March','Fenland','Pinewood'],BZ=[['Frostgate','Fort Frostgate'],['Rivermouth','Fort Weir'],['Ochreton','Fort Sienna'],['Dunemouth','Fort Sirocco'],['Fenwick','Fort Reed'],['Pinecross','Fort Spruce']];
  const pol=(r,t)=>[Math.cos(t)*r,Math.sin(t)*r];
  for(let k=0;k<N;k++){const a=-Math.PI/2+k*D,b=a+D/2;
    const hz=[['hq',...pol(515,a)],['town',...pol(578,a-.17)],['fortress',...pol(385,a)],['airbase',...pol(468,a+.2)]];
    sectors.push({name:HN[k],home:true,zones:hz.map((z,i)=>[HZ[k][i],z[0],z[1],z[2]])});
    sectors.push({name:BN[k],diff:1.3,zones:[[BZ[k][0],'town',...pol(482,b-.125)],[BZ[k][1],'fortress',...pol(372,b+.165)]]});
    for(const sd of [-1,1]){const th=a+sd*.25;ridges.push({a:pol(262,th),b:pol(352,th),w:15,h:10},{a:pol(458,th),b:pol(578,th),w:15,h:10});}
    forests.push({x:pol(560,a+.08)[0],z:pol(560,a+.08)[1],r:42},{x:pol(320,a-.12)[0],z:pol(320,a-.12)[1],r:30},{x:pol(560,b+.17)[0],z:pol(560,b+.17)[1],r:30});
    channels.push({a:pol(200,b),b:pol(700,b),w:26});
    spans.push({a:pol(428,b-.115),b:pol(428,b+.115)},{a:pol(82,a),b:pol(250,a)});
    const cv=pol(650,a-.17);carves.push({x:cv[0],z:cv[1],r:40});}
  for(let k=0;k<48;k++){const t=k/48*Math.PI*2,R=160+5*Math.sin(6*t+.4);carves.push({x:Math.cos(t)*R,z:Math.sin(t)*R,r:62+3*Math.sin(12*t)});}
  sectors.push({name:'Citadel',diff:1.6,zones:[['The Citadel','town',0,0,'port']]});
  return sectorMap({id:'hexfall',name:'Hexfall',W:1400,H:1280,palette:'earth',
    desc:'Six armies, thirteen sectors. The inland sea breaks out to the ocean down six channels; the city of the Citadel holds the island, high bridges cross every channel and a pass guards each way out of a home. Snow to the north, desert to the south.',
    blobs,carves,channels,spans,ridges,forests,sectors,cities:['The Citadel'],railWater:8,navy:14,
    biomes:[{x:0,z:-640,r:520,type:'arctic'},{x:0,z:640,r:520,type:'desert'}]});
})());
for(const sm of SECTOR_MAPS)MAPS[sm.id]=sm;
// (v26.62) Great Isthmus (2 to 8 armies, one side against the other), from Andrew's sketch. Two seas, the Northmere in the
// north-west and the Southmere in the south-east, open to the ocean ((v26.71): mountains wall in the rest of the map), leave a broad isthmus of
// green grassland running from the snowy south-west, where one side starts, to the snowy north-east, where the other does. The
// four towns nearest the middle are docks, two on each sea; Crossway, the city, holds the middle. Built for each battle
// (createGame: perN) so the bases scale with the armies: every army gets a home sector (its HQ, a Town, a Fortress and an
// Airbase), a start site nobody uses keeps a lone Keep, and every two armies add a pair of bases in the middle. Laid out for the
// west side and turned half round for the east, so both sides are the same. n = armies, nw = how many start in the west (the
// player's team in a team battle; half, rounded up, in a free for all).
function isthmusMap(n,nw){
  n=Math.max(2,Math.min(8,n|0||8));nw=Math.max(n-4,Math.min(4,nw==null?Math.ceil(n/2):nw|0));const ne=n-nw;
  const T=p=>[-p[0],-p[1]],TB=b=>Object.assign({},b,{x:-b.x,z:-b.z}),TS=r=>Object.assign({},r,{a:T(r.a),b:T(r.b)});
  // ---- the land runs out to the map edges ((v26.71) Andrew: the seas open, the map walled in by mountains): one broad rise
  const blobs=[{x:0,z:0,rx:2830,rz:2060}];
  // ---- the Northmere: water capsules along its south shore, two broad circles over the north-west corner out past the map edges,
  // so it opens straight out to the ocean. The Southmere is the same turned half round.
  const ch=[[-1174,-360,-1094,-355],[-1087,-354,-982,-339],[-970,-337,-865,-307],[-869,-308,-764,-283],[-763,-282,-663,-257],[-668,-258,-563,-238],[-572,-240,-462,-230],
    [-479,-230,-374,-240],[-378,-239,-273,-254],[-293,-249,-193,-289],[-224,-269,-149,-344],[-144,-348,-64,-418],[-64,-418,16,-488],[4,-475,69,-560],[63,-552,118,-642],
    [111,-628,151,-728],[147,-716,172,-821],[170,-809,178,-889]].map(c=>({a:[c[0],c[1]],b:[c[2],c[3]],w:90}));
  const cv=[[-530,-870,712],[-1050,-870,602]].map(c=>({x:c[0],z:c[1],r:c[2]}));
  // the border range: a chain of crests up the west edge from the Northmere, round the south-west corner and along the south edge
  // into the Southmere (the east side is its half-turn), about 45 m in from the edge: each crest a little off the line and of its own
  // height, peaks where they meet, short spurs running in. Too high and steep to cross. Two low hills in the middle.
  const ridges=[{a:[-170,250],b:[-95,300],w:16,h:6},{a:[-700,95],b:[-640,45],w:14,h:6}];
  {const rg=mulberry32(4401),R=(a,b)=>a+rg()*(b-a),P=[[-1055,-330],[-1055,755],[-180,755]];
    for(let s=0;s<P.length-1;s++){const [ax,az]=P[s],[bx,bz]=P[s+1],L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L,ix=uz,iz=-ux,N=Math.round(L/75);   // (ix,iz): inland
      let pv=null;for(let i=0;i<=N;i++){const t=i/N*L,o=i===0||i===N?0:R(-12,18),p=[Math.round(ax+ux*t+ix*o),Math.round(az+uz*t+iz*o)];
        if(pv)ridges.push({a:pv,b:p,w:Math.round(R(34,46)),h:Math.round(R(20,30))});pv=p;
        if(i>0&&i<N&&i%2){const l=R(30,55),q=R(-.6,.6),dx=ix*Math.cos(q)-iz*Math.sin(q),dz=ix*Math.sin(q)+iz*Math.cos(q);
          ridges.push({a:p,b:[Math.round(p[0]+dx*l),Math.round(p[1]+dz*l)],w:Math.round(R(22,28)),h:Math.round(R(10,16))});}}}}
  const forests=[{x:-900,z:420,r:40},{x:-640,z:640,r:40},{x:-420,z:60,r:50},{x:-210,z:130,r:45},{x:-660,z:290,r:38}];
  // ---- the start sites (west), each with its home sector: HQ, a Fortress in front, a Town and an Airbase either side
  const SITE=[[-920,-55,['Rimewatch','Hollin','Fort Sleet','Rimewatch Field'],['Icefall','Orrin','Fort Gale','Icefall Field']],
    [-900,235,['Westmere','Thornby','Fort Hail','Westmere Field'],['Eastmere','Kettlewick','Fort Boreal','Eastmere Field']],
    [-760,495,['Snowgate','Larkholm','Fort Tundra','Snowgate Field'],['Northgate','Halvard','Fort Talus','Northgate Field']],
    [-420,615,['Wolfsden','Brackwater','Fort Cairn','Wolfsden Field'],['Bearpeak','Saltmoor','Fort Flint','Bearpeak Field']]];
  const USE=[[],[1],[0,3],[0,2,3],[0,1,2,3]];   // which sites a side of 1-4 armies starts on (spread along its edge)
  const home=(s,east,used)=>{const [x,z,wn,en]=SITE[s],N=east?en:wn,L=Math.hypot(x,z),fx=-x/L,fz=-z/L,lx=-fz,lz=fx,P=(a,b)=>east?[-a,-b]:[a,b];
    if(!used)return {name:N[0],zones:[[N[0]+' Keep','fortress',...P(x,z)]]};   // an empty start site: one neutral Keep
    return {name:N[0],home:true,zones:[[N[0],'hq',...P(x,z)],[N[2],'fortress',...P(x+160*fx,z+160*fz)],[N[1],'town',...P(x+75*fx+85*lx,z+75*fz+85*lz)],
      [N[3],'airbase',...P(x+75*fx-85*lx,z+75*fz-85*lz)]]};};
  const sectors=[];
  for(const [east,k] of [[0,nw],[1,ne]])for(let s=0;s<4;s++)if(USE[k].includes(s))sectors.push(home(s,east,true));   // the HQs first, west then east
  for(const [east,k] of [[0,nw],[1,ne]])for(let s=0;s<4;s++)if(!USE[k].includes(s))sectors.push(home(s,east,false));
  // ---- the middle: the docks always, then a pair of bases (one each side) for every two armies
  const tiers=Math.ceil(n/2),MID=[
    {w:'Ashwick Shore',e:'Varrow Shore',diff:1.25,zones:[['Ashwick Docks','Varrow Docks','town',-470,-100,'port',0],['Westwind Field','Eastwind Field','airbase',-640,-60,null,3]]},
    {w:'Linden Shore',e:'Kestrel Shore',diff:1.25,zones:[['Linden Docks','Kestrel Docks','town',-150,445,'port',0],['Fairholt','Easthaven','town',-300,260,null,2]]},
    {w:'West Marches',e:'East Marches',diff:1.2,zones:[['Fort Hollowell','Fort Ravel','fortress',-560,170,null,1],['Greenhill','Brightwater','town',-520,390,null,4]]}];
  for(const east of [0,1])for(const S of MID){const zs=S.zones.filter(z=>z[6]<=tiers).map(z=>[east?z[1]:z[0],z[2],east?-z[3]:z[3],east?-z[4]:z[4]].concat(z[5]?[z[5]]:[]));
    if(zs.length)sectors.push({name:east?S.e:S.w,diff:S.diff,zones:zs});}
  sectors.push({name:'Crossway',diff:1.6,zones:[['Crossway','town',0,0]]});
  // snow behind every start site (full over the HQ, fading out through its home sector), green grass everywhere nearer the middle
  const biomes=[];for(const [x,z] of SITE){const L=Math.hypot(x,z),k=1+330/L;biomes.push({x:x*k,z:z*k,r:620,type:'arctic'},{x:-x*k,z:-z*k,r:620,type:'arctic'});}
  const m=sectorMap({id:'isthmus',name:'Great Isthmus',W:2200,H:1600,palette:'earth',
    desc:'Two to eight armies, one side against the other, on a huge map ringed by mountains. The Northmere and the Southmere open to the ocean and leave a broad isthmus of grassland between the snowy homelands; four docks give each side a port on both seas, and Crossway, the city, holds the middle. More armies, more bases.',
    blobs,carves:cv.concat(cv.map(TB)),channels:ch.concat(ch.map(TS)),ridges:ridges.concat(ridges.map(TS)),forests:forests.concat(forests.map(TB)),biomes,
    isles:[{x:-560,z:-470,rx:46,rz:32},{x:560,z:470,rx:46,rz:32}],sectors,cities:['Crossway'],bigWalls:['Crossway'],railWater:8,navy:14,large:true});
  m.maxPlayers=8;m.perN=isthmusMap;m.nw=nw;convertMap(m);return m;}
// (v25.0) Starfall: the horde-mode battlefield, where the star came down. The great crater (the Fall) lies in the north; south of
// it lie what each army left there: the Iron Covenant's ring of obelisks and its altar on the crater rim (v25.3: the Covenant did not
// fight it, they knelt to it, and they worship it still), the Tribal Skull's pyre field (they tried to burn it out), the Legion's trench line, the Ear Gaugers' crashed convoy, and last the
// Quarantine Wall. The Dawgs hold the ground behind the wall. One lane per army: starfall1 is the river lane alone (a narrow
// island, nothing sealed off), starfall3 has the shore, the pass and the river side by side. horde = {star, pits [x,z,lane]}.
function starfallMap(n){
  const LX=n===3?[-370,0,370]:[0],KIND=n===3?['shore','pass','river']:['river'],NM=n===3?[['Westgate','Fort Tidewall','Saltmarket'],['Lastlight','Fort Vigil','Emberfield'],['Eastgate','Fort Span','Riverside']]:[['Lastlight','Fort Span','Riverside']];
  const zones=[],slots=[],pits=[],ridges=[],carves=[],channels=[],spans=[],forests=[],scenery=[];
  const blobs=n===3?[{x:0,z:10,rx:575,rz:470},{x:-370,z:330,rx:205,rz:170},{x:370,z:330,rx:205,rz:170},{x:0,z:-350,rx:260,rz:150}]:[{x:0,z:10,rx:255,rz:470},{x:0,z:320,rx:235,rz:165},{x:0,z:-350,rx:225,rz:150}];
  LX.forEach((x,i)=>{const sd=x<0?-1:1;slots.push(zones.length);zones.push([NM[i][0],'hq',x,340]);zones.push([NM[i][1],'fortress',x,172]);zones.push([NM[i][2],'town',n===3?(x?x+sd*160:x+128):-192,n===3&&x?296:300]);
    pits.push([x-55,-165,i],[x+55,-250,i]);
    forests.push({x:x-90,z:-90,r:30},{x:x+95,z:-200,r:28},{x:x+80,z:250,r:26});
    if(KIND[i]==='river'){channels.push({a:[x-(n===3?175:330),-20],b:[x+330,-20],w:24});spans.push({a:[x,-78],b:[x,38]});zones.push([n===3?'Gauge Checkpoint':'Gauge Checkpoint','fortress',x+78,-118]);}
    if(KIND[i]==='shore'){carves.push({x:x-215,z:-70,r:135},{x:x-230,z:120,r:90});zones.push(['Legion Line','fortress',x+30,-62]);}
    if(KIND[i]==='pass'){zones.push(["Pilgrim's Rest",'town',x,-52]);}
    // what the armies left behind (drawn by the renderer; see the map's story above)
    const solo=n===1,K=KIND[i];
    scenery.push({k:'qwall',x0:x-150,x1:x+150,z:80,gap:x},{k:'burn',x:x+62,z:104},{k:'burn',x:x-70,z:-30});
    if(K==='pass'||solo){scenery.push({k:'pyres',x:x-45,z:-212,n:6},{k:'flag',f:'ash',x:x-80,z:-205},{k:'flag',f:'ash',x:x-8,z:-222});scenery.push({k:'train',x:x-(solo?120:95),z:122,rot:.35});}
    if(K==='shore'||solo){const x0=solo?x-170:x-120,x1=solo?x-30:x+120;scenery.push({k:'trench',x0,x1,z:-128},{k:'flag',f:'legion',x:x0+20,z:-121});
      for(const [dx,dz,r] of [[.2,10,.4],[.55,14,-.9],[.85,8,2.2]])scenery.push({k:'wreck',t:dx>.5?'htank':'mtank',col:0xa8382c,x:x0+(x1-x0)*dx,z:-128+dz,rot:r});}
    if(K==='river'){[[0,-150,1.5,'tech'],[5,-136,1.9,'ltank'],[-6,-121,.9,'tech'],[3,-104,2.6,'mtank'],[-2,-90,1.4,'tech']].forEach(([dx,z,r,t])=>scenery.push({k:'wreck',t,col:0x2a3a8a,x:x+dx,z,rot:r}));
      scenery.push({k:'flag',f:'storm',x:x+14,z:-140});}});
  for(let k=0;k<9;k++){const a=(20+k*17.5)*Math.PI/180;scenery.push({k:'obelisk',x:Math.cos(a)*56,z:-385+Math.sin(a)*56,rot:a});}   // the Covenant's ring: they did not fight it, they knelt (and worship it still)
  scenery.push({k:'flag',f:'covenant',x:-30,z:-322},{k:'flag',f:'covenant',x:30,z:-322},{k:'kneel',x:0,z:-385,r:44,n:14});
  if(n===3){zones.push(['Kennel Field','airbase',-185,425],['Stray Field','airbase',185,425]);
    for(const sx of [-1,1]){const rx=sx*187;ridges.push({a:[rx,-330],b:[rx+sx*6,-215],w:15,h:11},{a:[rx,-150],b:[rx-sx*4,-30],w:15,h:11},{a:[rx-sx*4,-30],b:[rx,125],w:15,h:10});}}
  else{zones.push(['Stray Field','airbase',128,412]);for(const sx of [-1,1])ridges.push({a:[sx*205,-300],b:[sx*212,-150],w:14,h:10},{a:[sx*208,60],b:[sx*214,170],w:14,h:9});}
  // what the armies left behind, north to south. The Covenant: a ring of obelisks round the crater (they came to kneel, not to fight)
  {const sr=((a)=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;})(77+n);
    for(let k=0;k<11;k++){const a=(20+k*14)*Math.PI/180;scenery.push({k:'obelisk',x:Math.cos(a)*112,z:-385+Math.sin(a)*112,rot:a,r:1.2});}
    scenery.push({k:'flag',army:'covenant',x:-26,z:-268,rot:.3},{k:'flag',army:'covenant',x:30,z:-272,rot:-.4},{k:'altar',x:0,z:-285,rot:0,r:2.2});
    LX.forEach((x,i)=>{
      // the Tribal Skull's pyre field: they tried to burn it out
      for(let k=0;k<4;k++)scenery.push({k:'pyre',x:x-70+k*46+sr()*10,z:-212+sr()*24,rot:sr()*6,r:1.8});scenery.push({k:'flag',army:'ash',x:x-8,z:-222,rot:.2},{k:'flag',army:'ash',x:x+62,z:-200,rot:-.5});
      // the Legion's line: trenches across the lane and the heavy tanks that died in them
      for(let k=0;k<7;k++)scenery.push({k:'trench',x:x-105+k*30,z:-128+Math.sin(k*1.3)*5,rot:Math.sin(k*1.3)*.25});
      scenery.push({k:'wreck',u:'htank',x:x-70,z:-116,rot:1.2+sr(),r:2.4},{k:'wreck',u:'mtank',x:x-12,z:-140,rot:4+sr(),r:2.2},{k:'wreck',u:'htank',x:x+44,z:-120,rot:2.2+sr(),r:2.4},{k:'flag',army:'legion',x:x-40,z:-124,rot:0});
      // the Ear Gaugers' convoy: it came down the road flat out and never braked
      for(let k=0;k<5;k++)scenery.push({k:'wreck',u:k%2?'tech':'ltank',x:x+14+Math.sin(k*2)*7,z:-98+k*-0+k*9-45,rot:1.57+(sr()-.5)*1.6,r:1.9});scenery.push({k:'flag',army:'storm',x:x+26,z:-92,rot:.6});
      // the Quarantine Wall: the last line, breached. The Dawgs hold what is behind it
      for(let k=0;k<22;k++){const wx=x-150+k*14.2;if(Math.abs(wx-x)<11||sr()<.22)continue;scenery.push({k:'wall',x:wx,z:62+Math.sin(k*.7)*3,rot:Math.sin(k*.7)*.12,r:1.6,down:sr()<.18});}
      for(let k=0;k<3;k++)scenery.push({k:'boxcar',x:x-64-k*12,z:86+k*5,rot:.35+k*.25,r:2.6});
      scenery.push({k:'burnpit',x:x+70,z:92,rot:0},{k:'sign',x:x+13,z:70,rot:0},{k:'sign',x:x-13,z:70,rot:0});});}
  // the Fall: a ring of thrown-up rock round the crater, open to the south
  for(let k=0;k<9;k++){const a0=(-65+k*37)*Math.PI/180+Math.PI/2+Math.PI*.36,a1=a0+31*Math.PI/180,R=78;if(Math.sin(a0+.27)>.55)continue;ridges.push({a:[Math.cos(a0)*R,-385+Math.sin(a0)*R],b:[Math.cos(a1)*R,-385+Math.sin(a1)*R],w:13,h:9+k%3*2});}
  return {id:'starfall'+n,name:n===3?'Starfall':'Starfall: the River',W:n===3?1260:600,H:980,ns:[2.4,2.4],palette:'earth',hidden:true,balanced:true,scaled:true,hordeMap:true,maxPlayers:n,
    desc:n===3?'Three armies hold the Quarantine Wall against what came out of the crater: the shore, the pass and the river.':'One army, one river, one bridge. Hold the far bank of the Quarantine Line.',
    blobs,carves,channels,spans,necks:[],ridges,forests,biomes:[{x:0,z:-385,r:210,type:'desert'}],cities:[],railWater:8,navy:6,zones,slots,
    horde:{star:[0,-385],pits,lanes:LX.length,scenery}};}
for(const n of [1,3]){const m=starfallMap(n);MAPS[m.id]=m;convertMap(m);}
// Spearhead (Rush): a long wooded ridge running west to east between misty seas, cut into four sectors by rocky spurs with
// passes through them. The attackers deploy at Spearhead FOB on the western tip; each sector holds two objectives for them to
// take in turn (A1/A2 ... D1, with the defenders' HQ as D2). rush.lines = the sector borders, west to east.
MAPS.spearhead={id:'spearhead',name:'Spearhead',W:1300,H:470,ns:[3.4,3.4],maxPlayers:2,hidden:true,balanced:true,scaled:true,palette:'earth',
  desc:'A long wooded ridge between misty seas, cut into four sectors by rocky spurs. Attack from the western tip or hold the line.',
  blobs:[{x:-565,z:0,rx:115,rz:150},{x:-440,z:12,rx:145,rz:188},{x:-280,z:0,rx:155,rz:195},{x:-115,z:12,rx:155,rz:195},{x:50,z:8,rx:155,rz:198},
    {x:212,z:-4,rx:155,rz:192},{x:372,z:-10,rx:145,rz:182},{x:528,z:4,rx:120,rz:158}],
  necks:[],
  carves:[{x:-470,z:-162,r:22},{x:-185,z:168,r:21},{x:132,z:-182,r:22},{x:418,z:160,r:22},{x:-330,z:-196,r:26},{x:270,z:196,r:26}],
  ridges:[{a:[-478,-192],b:[-474,-112],w:14,h:11},{a:[-472,112],b:[-478,192],w:14,h:11},
    {a:[-262,-198],b:[-266,-132],w:14,h:12},{a:[-268,-16],b:[-264,28],w:13,h:10},{a:[-270,142],b:[-266,198],w:14,h:12},
    {a:[-28,-198],b:[-24,-122],w:14,h:12},{a:[-22,122],b:[-26,198],w:14,h:12},
    {a:[222,-196],b:[226,-126],w:14,h:12},{a:[228,-20],b:[224,26],w:13,h:10},{a:[230,136],b:[226,196],w:14,h:12},
    {a:[-330,-150],b:[-296,-170],w:11,h:8},{a:[-60,-170],b:[-30,-160],w:10,h:7},{a:[180,165],b:[150,178],w:10,h:7},{a:[400,-160],b:[440,-150],w:11,h:8}],
  forests:[{x:-505,z:-145,r:45},{x:-300,z:-165,r:42},{x:-205,z:155,r:40},{x:-45,z:-150,r:50},{x:-45,z:145,r:45},{x:178,z:-160,r:45},{x:262,z:142,r:48},{x:452,z:-148,r:45},{x:470,z:150,r:38}],
  biomes:[],
  zones:[['Spearhead FOB','hq',-560,0],['Comms Outpost','fortress',-395,-72],['Ridgeway Keep','fortress',-360,86],['Quarry Redoubt','fortress',-168,-78],['Fort Gallow','fortress',-118,86],
    ['Fort Halden','fortress',62,-62],['Millbrook Redoubt','fortress',112,96],['Fort Varn','fortress',332,-72],['Bastion HQ','hq',556,6]],
  slots:[0,8],
  rush:{names:['A','B','C','D'],sectors:[[1,2],[3,4],[5,6],[7,8]],lines:[[[-478,-235],[-470,235]],[[-262,-235],[-270,235]],[[-30,-235],[-20,235]],[[222,-235],[230,235]]]}};
for(const m of Object.values(MAPS))convertMap(m);
// Every battlefield is drawn MAP_SCALE times larger than it was laid out: bases sit further apart (their own size does
// not change), islands, hills and seas grow with them. Applied once to every map's geometry after the balancing above.
const MAP_SCALE=1.5,SCALED=new WeakSet();   // 1.25 until 23.0: battlefields are 20% bigger
function scaleMap(m){if(m.scaled)return;m.scaled=true;const S=MAP_SCALE;
  m.W=Math.round(m.W*S/5)*5;m.H=Math.round(m.H*S/5)*5;
  m.zones=m.zones.map(z=>{const q=z.slice();q[2]*=S;q[3]*=S;return q;});
  const once=o=>{if(SCALED.has(o))return false;SCALED.add(o);return true;};   // features shared between maps are scaled once
  for(const b of m.blobs||[])if(once(b)){b.x*=S;b.z*=S;b.rx*=S;b.rz*=S;}
  for(const c of m.carves||[])if(once(c)){c.x*=S;c.z*=S;c.r*=S;}
  for(const r of m.ridges||[])if(once(r)){r.a=[r.a[0]*S,r.a[1]*S];r.b=[r.b[0]*S,r.b[1]*S];r.w*=S;}
  for(const n of m.necks||[])if(once(n)){n.a=[n.a[0]*S,n.a[1]*S];n.b=[n.b[0]*S,n.b[1]*S];n.w*=S;}
  for(const b of (m.biomes||[]).concat(m.forests||[]))if(once(b)){b.x*=S;b.z*=S;b.r*=S;}
  if(m.ns)m.ns=[m.ns[0]*S,m.ns[1]*S];}
for(const m of Object.values(MAPS))scaleMap(m);
// Chaos Isles: up to 16 armies on a battlefield rolled fresh for every battle (seeded, so every multiplayer screen builds
// the same one). Random islands, base mix and biome; the start slots are shuffled at the start of the battle.
function makeChaosMap(seed){seed=(Math.floor(Math.abs(Number(seed)))||1)%2147483646+1;
  for(let tries=0;;tries++,seed=seed%2147483000+7919){   // re-roll (deterministically) the rare scatter with too little room for 16 starts
  const m=genMap({id:'chaos',name:'Chaos Isles',style:'chaos',seed,W:1120,H:860,zones:66,spacing:50,maxPlayers:16,chaos:true,large:true,hidden:true,
    palette:['earth','earth','desert','arctic'][seed%4],
    desc:'Up to sixteen armies on a scatter of islands rolled fresh every battle. Starts are shuffled: allies may land on opposite shores.'});
  if(m.zones.length<40&&tries<6)continue;
  convertMap(m);scaleMap(m);return m;}}
MAPS.chaos=makeChaosMap(8);MAPS.chaos.hidden=true;
// (v25.23) Grand Strategy: a world of islands for n civilizations (4-8), with room to settle: about ten sites per civilization
function makeCivMap(seed,n){seed=(Math.floor(Math.abs(Number(seed)))||1)%2147483646+1;n=Math.max(2,Math.min(8,n|0||4));
  for(let tries=0;;tries++,seed=seed%2147483000+7919){
  const m=genMap({id:'civworld',name:'The Known World',style:'chaos',seed,W:1120,H:860,zones:Math.min(72,9*n+10),spacing:48,maxPlayers:n,large:true,hidden:true,
    palette:['earth','earth','desert','arctic'][seed%4],desc:'A world of islands for the Grand Strategy mode.'});
  if(m.zones.length<n*6&&tries<6)continue;
  m.civgen=true;convertMap(m);scaleMap(m);return m;}}
MAPS.civworld={id:'civworld',name:'The Known World',civgen:true,hidden:true,W:1120,H:860,zones:[],slots:[],desc:'A world of islands for the Grand Strategy mode.'};   // built for each game (createGame)
// carrier battles: open sea, no land. seawar = 1 v 1, seawar3 = 3 v 3 (bigger). Not on the map list: started from the
// Carrier battle buttons on the skirmish screen, and by the campaign's naval battles.
for(const [id,W,H,n] of [['seawar',860,580,2],['seawar3',1100,900,6]])
  MAPS[id]={id,name:'Open Sea',W,H,ns:[2,2],maxPlayers:n,hidden:true,carrier:true,blobs:[],necks:[],carves:[],ridges:[],zones:[],slots:[],
    mix:{hq:0,fortress:0,town:0,airbase:0,port:0},desc:'Open ocean as far as the eye can see. Two giant carriers anchored at either end.'};
MAPS.isthmus=isthmusMap(8);   // (v26.62) the eight-army layout: the map list and previews (each battle builds its own, createGame)
// (26.76) MAP EDITOR maps. An editor map is plain data: W x H metres, a height grid every CELL m (hgt, Float32, metres; under 0 is
// water), a biome paint grid every BIO_S m (bio, Uint8: 0 grass, 1 desert, 2 snow), the bases ({name,type,x,z,port,city}), props
// ({k:'rocks'|'boulders'|'ruin'|'wreck'|'bunker'|'site', site kind, x,z,rot,v}), forests ({x,z,r}), roads and railways (polylines,
// already smoothed by the editor). edMapDef turns it into a map definition the game plays like any other; a road that crosses
// water gets a high bridge (a span) over the crossing. edPack / edUnpack: the same data as JSON with the grids in base64.
const BIO_S=5;
function edH(d,x,z){const nx=Math.round(d.W/CELL)+1,nz=Math.round(d.H/CELL)+1,gx=Math.max(0,Math.min(nx-1.001,(x+d.W/2)/CELL)),gz=Math.max(0,Math.min(nz-1.001,(z+d.H/2)/CELL)),
  i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j,h=d.hgt;
  return (h[j*nx+i]*(1-fx)+h[j*nx+i+1]*fx)*(1-fz)+(h[(j+1)*nx+i]*(1-fx)+h[(j+1)*nx+i+1]*fx)*fz;}
// the biome paint as two blurred weight grids (desert, snow): soft borders that every screen reads the same way
function edBio(d){if(d._bw)return d._bw;const bx=Math.round(d.W/BIO_S)+1,bz=Math.round(d.H/BIO_S)+1,n=bx*bz,dw=new Float32Array(n),aw=new Float32Array(n);
  if(d.bio&&d.bio.length===n)for(let k=0;k<n;k++){if(d.bio[k]===1)dw[k]=1;else if(d.bio[k]===2)aw[k]=1;}
  const blur=a=>{const t=new Float32Array(n);for(let r=0;r<2;r++){for(let j=0;j<bz;j++)for(let i=0;i<bx;i++){let s=0,c=0;for(let q=-2;q<=2;q++){const ii=i+q;if(ii<0||ii>=bx)continue;s+=a[j*bx+ii];c++;}t[j*bx+i]=s/c;}
    for(let j=0;j<bz;j++)for(let i=0;i<bx;i++){let s=0,c=0;for(let q=-2;q<=2;q++){const jj=j+q;if(jj<0||jj>=bz)continue;s+=t[jj*bx+i];c++;}a[j*bx+i]=s/c;}}};
  blur(dw);blur(aw);return d._bw={bx,bz,dw,aw,s:BIO_S,W:d.W,H:d.H};}
function edBioAt(B,x,z){const gx=Math.max(0,Math.min(B.bx-1.001,(x+B.W/2)/B.s)),gz=Math.max(0,Math.min(B.bz-1.001,(z+B.H/2)/B.s)),i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j;
  const L=a=>(a[j*B.bx+i]*(1-fx)+a[j*B.bx+i+1]*fx)*(1-fz)+(a[(j+1)*B.bx+i]*(1-fx)+a[(j+1)*B.bx+i+1]*fx)*fz;let dd=L(B.dw),aa=L(B.aw);const t=dd+aa;if(t>1){dd/=t;aa/=t;}return [dd,aa];}
// high bridges where a road crosses water: straight from where it leaves the shore to where it lands, run on past both shores
function edSpans(d){const out=[];
  for(const r of d.roads||[]){const P=r.pts;if(!P||P.length<2)continue;const pts=[];
    for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/2));for(let k=i===1?0:1;k<=n;k++)pts.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}
    let i=0;while(i<pts.length){if(edH(d,pts[i][0],pts[i][1])>=0){i++;continue;}const i0=i;while(i<pts.length&&edH(d,pts[i][0],pts[i][1])<0)i++;if(i0===0||i>=pts.length)continue;
      const A=pts[Math.max(0,i0-1)],Bp=pts[i],L=Math.hypot(Bp[0]-A[0],Bp[1]-A[1]);if(L<4)continue;const ux=(Bp[0]-A[0])/L,uz=(Bp[1]-A[1])/L;
      out.push({a:[A[0]-ux*28,A[1]-uz*28],b:[Bp[0]+ux*28,Bp[1]+uz*28],ed:1});}}
  return out;}
function edMapDef(d,id){
  const zones=(d.zones||[]).map((z,i)=>[z.name||('Base '+(i+1)),z.type,Math.round(z.x),Math.round(z.z),!!z.port&&z.type!=='airbase']);
  const slots=zones.map((z,i)=>z[1]==='hq'?i:-1).filter(i=>i>=0),biomes=[];
  if(d.bio){let has1=false,has2=false;for(let k=0;k<d.bio.length;k++){if(d.bio[k]===1)has1=true;else if(d.bio[k]===2)has2=true;}
    if(has1)biomes.push({type:'desert',x:0,z:0,r:1,ed:1});if(has2)biomes.push({type:'arctic',x:0,z:0,r:1,ed:1});}
  return {id:id||'edmap',name:d.name||'Custom map',W:d.W,H:d.H,ns:[1,1],edMap:d,maxPlayers:Math.max(1,slots.length),blobs:[],necks:[],carves:[],ridges:[],channels:[],isles:[],
    forests:(d.forests||[]).map(f=>({x:f.x,z:f.z,r:f.r})),biomes,palette:'earth',spans:edSpans(d),zones,slots,balanced:true,scaled:true,hidden:true,
    cities:(d.zones||[]).filter(z=>z.city&&z.type==='town').map(z=>z.name),mix:baseMix(zones),desc:'Made in the Map Editor.'};}
const b64e=u8=>{let s='';for(let i=0;i<u8.length;i+=8192)s+=String.fromCharCode.apply(null,u8.subarray(i,i+8192));return typeof btoa!=='undefined'?btoa(s):Buffer.from(s,'binary').toString('base64');};
const b64d=s=>{const b=typeof atob!=='undefined'?atob(s):Buffer.from(s,'base64').toString('binary'),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
// heights travel as whole centimetres (Int16), the paint as bytes
function edPack(d){const h=new Int16Array(d.hgt.length);for(let i=0;i<h.length;i++)h[i]=Math.max(-32000,Math.min(32000,Math.round(d.hgt[i]*100)));
  const o=Object.assign({},d,{hgt:b64e(new Uint8Array(h.buffer)),bio:d.bio?b64e(d.bio):null,v:1});delete o._bw;return o;}
function edUnpack(o){const u=b64d(o.hgt),h=new Int16Array(u.buffer,u.byteOffset,u.length>>1),hgt=new Float32Array(h.length);for(let i=0;i<h.length;i++)hgt[i]=h[i]/100;
  return Object.assign({},o,{hgt,bio:o.bio?b64d(o.bio):null});}
// a map from the editor, ready to play: registered under id (MAPS[id]) for createGame
function edRegister(d,id){const m=edMapDef(d.hgt instanceof Float32Array?d:edUnpack(d),id);MAPS[m.id]=m;return m;}

function buildMap(seed){
  const n1=makeNoise(seed),n2=makeNoise(seed+7),n3=makeNoise(seed+13);
  const VW=GW+1,VH=GH+1,hv=new Float32Array(VW*VH);
  const ZONES_DEF=MAP.zonesFinal,BLOBS=MAP.blobs,CARVES=MAP.carves,RIDGES=MAP.ridges,NECKS=MAP.necks,SX=MAP.ns[0],SZ=MAP.ns[1],CHANNELS=MAP.channels||[],SPANS=MAP.spans||[],ISLES=MAP.isles||[];
  const zblobs=ZONES_DEF.map(z=>({x:z[2],z:z[3],rx:ZTYPES[z[1]].r+7,rz:ZTYPES[z[1]].r+7}));
  const RIB=RIDGES.map(r=>[Math.min(r.a[0],r.b[0])-r.w,Math.max(r.a[0],r.b[0])+r.w,Math.min(r.a[1],r.b[1])-r.w,Math.max(r.a[1],r.b[1])+r.w]);   // (v26.71) each ridge's box
  const CHB=CHANNELS.map(c=>[Math.min(c.a[0],c.b[0])-c.w,Math.max(c.a[0],c.b[0])+c.w,Math.min(c.a[1],c.b[1])-c.w,Math.max(c.a[1],c.b[1])+c.w]);   // (v26.62) each channel's box
  function land(x,z){
    let L=-2;
    for(const b of BLOBS){const dx=(x-b.x)/b.rx,dz=(z-b.z)/b.rz;if(1-Math.abs(dx)<=L||1-Math.abs(dz)<=L)continue;const v=1-Math.hypot(dx,dz);if(v>L)L=v;}   // ((v26.62) skip a blob that can't beat L: same result, faster)
    for(const b of zblobs){const dx=(x-b.x)/b.rx,dz=(z-b.z)/b.rz;if((1-Math.abs(dx))*0.6<=L||(1-Math.abs(dz))*0.6<=L)continue;const v=(1-Math.hypot(dx,dz))*0.6;if(v>L)L=v;}
    L+=(fbm(n1,x/SX*.045+3,z/SZ*.045+9)-.5)*.32;
    for(const c of CARVES){if(Math.abs(x-c.x)>=c.r||Math.abs(z-c.z)>=c.r)continue;const d=Math.hypot(x-c.x,z-c.z);if(d<c.r)L=Math.min(L,-(1-d/c.r)*.6-.05);}
    for(let q=0;q<CHANNELS.length;q++){const c=CHANNELS[q],B=CHB[q];if(x<B[0]||x>B[1]||z<B[2]||z>B[3])continue;const d=segDist(x,z,c.a[0],c.a[1],c.b[0],c.b[1]);if(d<c.w)L=Math.min(L,-(1-d/c.w)*.6-.05);}
    for(const b of ISLES){const v=1-Math.hypot((x-b.x)/b.rx,(z-b.z)/b.rz)+(fbm(n1,x/SX*.045+3,z/SZ*.045+9)-.5)*.16;if(v>L)L=v;}   // islands rise out of the carved water
    for(const NECK of NECKS){const nv=1-segDist(x,z,NECK.a[0],NECK.a[1],NECK.b[0],NECK.b[1])/NECK.w; if(nv*0.5>L)L=nv*0.5;}
    const ex=Math.min(x-X0,X0+WORLD_W-x,z-Z0,Z0+WORLD_H-z); L-=Math.max(0,(8-ex)/8);
    return L;
  }
  // ---- (v26.68) BIOME LANDFORMS: the ground takes the shape of its biome. Desert: trains of dunes across the prevailing wind
  // (gentle windward faces, steeper lee faces, broken into crescents) on broad swells; arctic: drumlins, long smooth hills
  // streamlined along the old ice flow. Both are passable and fade out near bases, the shore and high ground. Rock landforms
  // (desert mesas and buttes, arctic ice crags) are added after the pads (lfRock below), only in dead ground away from every
  // route between bases, passes, ridges and water. Biome weight: the map's palette, or its biome regions (like the renderer's
  // bioW, a little inside the coloured border).
  const LF_P=MAP.palette,LF_B=(MAP.biomes||[]).filter(b=>(b.type==='desert'||b.type==='arctic')&&b.type!==LF_P);
  const ED=MAP.edMap||null,EDB=ED?edBio(ED):null;   // (26.76) a Map Editor map
  const LF_ON=!MAP.carrier&&LF_P!=='moon'&&MAP.id!=='tutorial'&&!ED;   // (v26.69) temperate ground too
  const n4=makeNoise(seed+21),n5=makeNoise(seed+29),lfA=((seed>>>0)%628)/100,lfC=Math.cos(lfA),lfS=Math.sin(lfA);   // prevailing wind / ice flow
  const LFZ=ZONES_DEF.map(z=>({x:z[2],z:z[3],r:ZTYPES[z[1]].r+(z[1]==='town'?3.5:0)}));
  const LFZR=LFZ.map(o=>Math.max(o.r,BALANCE.build.radius+8));   // (v26.70) how far a base's buildings reach: rock landforms keep clear of that
  function lfW(x,z){if(EDB)return edBioAt(EDB,x,z);let d=LF_P==='desert'?1:0,a=LF_P==='arctic'?1:0;
    for(const b of LF_B){const r=Math.hypot(x-b.x,z-b.z)/b.r+(n4(x/48+3,z/48+5)-.5)*.2;if(r>=.95)continue;
      const w=r<.55?1:(.95-r)/.4,sw=w*w*(3-2*w);if(b.type==='desert')d=Math.max(d,sw);else a=Math.max(a,sw);}
    const t=d+a;if(t>1){d/=t;a/=t;}return [d,a];}
  function lfZoneK(x,z){let k=1;for(const o of LFZ){const dx=x-o.x,dz=z-o.z,R=o.r+42;if(dx>R||dx<-R||dz>R||dz<-R)continue;
    k=Math.min(k,smooth(o.r+12,R,Math.hypot(dx,dz)));if(k<=0)return 0;}return k;}
  function lfSoft(x,z,k,h0){const w=lfW(x,z),d=w[0],a=w[1],e=1-d-a;
    const f=k*(1-smooth(4.5,6.5,h0));if(f<=0)return 0;const zk=lfZoneK(x,z);if(zk<=0)return 0;
    const u=x*lfC+z*lfS,v=-x*lfS+z*lfC;let h=0;
    // (v26.69) temperate: rolling downs (long low swells, broad dry valleys between them) dotted with small hummocks
    if(e>0){const sw=fbm(n4,x*.008+17,z*.008-9,3)-.5,hm=Math.max(0,fbm(n5,x*.06+41,z*.06,2)-.55)/.45;
      h+=e*(sw*3.4+hm*hm*1.1);}
    if(d>0){const uw=u+22*(fbm(n4,x*.011,z*.011,3)-.5)+6*(n5(v*.05,u*.02)-.5),p=uw/27-Math.floor(uw/27);
      let s=p<.72?p/.72:(1-p)/.28;s=s*s*(3-2*s);
      const seg=Math.max(0,Math.min(1,(fbm(n5,v*.035,u*.012,3)-.32)*2.6));   // crests break into crescents
      h+=d*(s*2.6*seg+(fbm(n5,x*.02+7,z*.02,2)-.5)*1.6);}
    if(a>0){const dr=fbm(n4,u*.022+11,v*.07+4,3),b=Math.max(0,dr-.42)/.58;h+=a*b*b*(3-2*b)*3.4;}
    return h*zk*f;}
  function height(x,z){
    if(ED)return edH(ED,x,z);
    const L=land(x,z);
    let h;
    if(L<0) h=Math.max(-5,L*16-0.4);
    else{
      const k=Math.min(1,L*4);
      h=0.5+Math.min(L,.55)*5+(fbm(n2,x*.05,z*.05)-.45)*5*k;
      for(let q=0;q<RIDGES.length;q++){const r=RIDGES[q],B=RIB[q];if(x<B[0]||x>B[1]||z<B[2]||z>B[3])continue;const d=segDist(x,z,r.a[0],r.a[1],r.b[0],r.b[1]);if(d<r.w)h+=r.h*Math.pow(1-d/r.w,1.3)*(.75+.5*fbm(n3,x*.1,z*.1))*k;}   // ((v26.71) ridges near the point only: same result)
      if(LF_ON)h+=lfSoft(x,z,k,h);
    }
    return h;
  }
  for(let j=0;j<VH;j++)for(let i=0;i<VW;i++)hv[j*VW+i]=height(X0+i*CELL,Z0+j*CELL);
  // flatten zone pads
  for(const zd of ZONES_DEF){
    const r=ZTYPES[zd[1]].r+(zd[1]==='town'?3.5:0),cx=zd[2],cz=zd[3];   // a Town's pad is wider, to take its walls
    const base=Math.max(.9,Math.min(2.6,height(cx,cz)));
    const j0=Math.max(0,Math.floor((cz-r-10-Z0)/CELL)),j1=Math.min(VH-1,Math.ceil((cz+r+10-Z0)/CELL)),i0=Math.max(0,Math.floor((cx-r-10-X0)/CELL)),i1=Math.min(VW-1,Math.ceil((cx+r+10-X0)/CELL));   // (v26.62) only the pad's own square
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const x=X0+i*CELL,z=Z0+j*CELL,d=Math.hypot(x-cx,z-cz);
      if(d<r+9){const t=1-smooth(r-1,r+9,d);const k=j*VW+i;hv[k]=hv[k]*(1-t)+base*t;}
    }
  }
  const LFX=LF_ON?lfRock():[];
  // rock landforms in dead ground: candidates from a seeded scatter, kept only well clear of bases, of every line between bases
  // less than 260 m apart (the routes armies take), of ridges (their passes), causeways, bridges and channels, and of each other.
  // If they would cut any base off from a base it could reach before, they are all taken back out.
  function lfRock(){
    let frac=0,fe=0;for(let q=0;q<400;q++){const w=lfW(X0+((q%20)+.5)/20*WORLD_W,Z0+(Math.floor(q/20)+.5)/20*WORLD_H);if(Math.max(w[0],w[1])>.8)frac++;else if(w[0]+w[1]<.2)fe++;}
    const capB=Math.round(frac/400*WORLD_W*WORLD_H/20000),capE=Math.round(fe/400*WORLD_W*WORLD_H/60000),cap=capB+capE;if(cap<1)return [];
    let nB=0,nE=0;
    const pr=mulberry32((seed^0x1a7d0f)>>>0),lines=[],out=[];
    for(let a=0;a<LFZ.length;a++)for(let b=a+1;b<LFZ.length;b++){const A=LFZ[a],B=LFZ[b];if(Math.hypot(A.x-B.x,A.z-B.z)<260)lines.push([A.x,A.z,B.x,B.z,0]);}
    for(const N of NECKS.concat(SPANS))lines.push([N.a[0],N.a[1],N.b[0],N.b[1],N.w||6]);
    for(const c of CHANNELS)lines.push([c.a[0],c.a[1],c.b[0],c.b[1],c.w]);
    for(const r of RIDGES)lines.push([r.a[0],r.a[1],r.b[0],r.b[1],r.w+6]);
    for(let t=0;t<cap*60&&out.length<cap;t++){
      const x=X0+40+pr()*(WORLD_W-80),z=Z0+40+pr()*(WORLD_H-80),sz=pr(),hk=pr(),e=pr()*6.2832,w=lfW(x,z);
      if(land(x,z)<.22)continue;const bio=Math.max(w[0],w[1])>=.65,tem=w[0]+w[1]<.15;
      if(bio?nB>=capB:!tem||nE>=capE)continue;
      const kind=bio?(w[0]>=w[1]?'mesa':'crag'):(hk<.55?'tor':'scarp'),
        R=kind==='mesa'?10+sz*13:kind==='crag'?9+sz*9:kind==='tor'?8+sz*7:14+sz*10,
        H=kind==='mesa'?6+hk*4:kind==='crag'?8+hk*6:kind==='tor'?6+sz*3:6+(hk-.55)*7;
      if(!LFZ.every((o,i)=>Math.hypot(x-o.x,z-o.z)>LFZR[i]+R+30))continue;
      if(!lines.every(L=>segDist(x,z,L[0],L[1],L[2],L[3])>R+20+L[4]))continue;
      if(!out.every(f=>Math.hypot(x-f.x,z-f.z)>f.R+R+20))continue;
      const f={x,z,R,H,kind,e};
      if(kind==='tor'){f.sub=[];const nb=3+Math.floor(pr()*3);for(let b=0;b<nb;b++){const a=pr()*6.2832,r=b?pr()*R*.55:0;f.sub.push([x+Math.cos(a)*r,z+Math.sin(a)*r,R*(.35+pr()*.25),H*(b?.55+pr()*.4:1)]);}}
      out.push(f);if(bio)nB++;else nE++;}
    if(!out.length)return out;
    const keep=hv.slice(),before=lfLabels(),stamp=f=>{const S=f.R*1.35;
      for(let j=Math.max(0,Math.floor((f.z-S-Z0)/CELL));j<=Math.min(VH-1,Math.ceil((f.z+S-Z0)/CELL));j++)
        for(let i=Math.max(0,Math.floor((f.x-S-X0)/CELL));i<=Math.min(VW-1,Math.ceil((f.x+S-X0)/CELL));i++){
          const x=X0+i*CELL,z=Z0+j*CELL,k=j*VW+i;if(hv[k]<.3)continue;const v=lfRockH(f,x,z);if(v>0)hv[k]+=v;}};
    const cut=(A,B)=>{for(let a=0;a<LFZ.length;a++)for(let b=a+1;b<LFZ.length;b++)if(A[a]>0&&A[a]===A[b]&&B[a]!==B[b])return true;return false;};
    for(const f of out)stamp(f);
    if(!cut(before,lfLabels()))return out;
    // something cuts a route: start again and keep them one at a time, leaving out any that cut one
    hv.set(keep);const ok=[];
    for(const f of out){const snap=hv.slice();stamp(f);if(cut(before,lfLabels()))hv.set(snap);else ok.push(f);}
    return ok;}
  // height a rock landform adds at (x,z): a mesa is a flat cap on sheer walls over a talus apron; a crag is a cluster of
  // jagged ice spires on a steep base. Both are impassable (too steep, or too high).
  function lfRockH(f,x,z){const dx=x-f.x,dz=z-f.z,c=Math.cos(f.e),s=Math.sin(f.e),p=(dx*c+dz*s)/1.15,q=(-dx*s+dz*c)/.87;
    const t=Math.hypot(p,q)/f.R+(fbm(n4,x*.07+f.e,z*.07,3)-.5)*.28;if(t>=1.3)return 0;
    if(f.kind==='tor'){let m=0;for(const b of f.sub){const r=Math.hypot(x-b[0],z-b[1])/b[2]+(fbm(n5,x*.12+b[0],z*.12,2)-.5)*.3;if(r<1){const v=b[3]*Math.pow(1-r*r,.45);if(v>m)m=v;}}
      return m+f.H*.18*(1-smooth(.3,1.25,t));}   // granite tor: a stack of rounded blocks on a low rise
    if(f.kind==='scarp'){const L=Math.abs(p)/(f.R*1.6),w=f.R*.55,qq=q*1.15/.87;   // cuesta: a long tilted slab, gentle back slope up to a sheer edge
      if(L>=1.15)return 0;const end=1-smooth(.75,1.15,L+(fbm(n4,x*.05,z*.05+f.e,2)-.5)*.3);
      const back=qq<-w?0:qq<0?(qq+w)/w:1-smooth(0,Math.max(5,w*.4),qq);return f.H*end*Math.pow(Math.max(0,back),1.3);}
    if(f.kind==='mesa'){const core=1-smooth(.87,.95,t),apron=1-smooth(.95,1.3,t);
      return f.H*(.8*core+.2*apron)+core*(fbm(n5,x*.15,z*.15,2)-.5)*.6;}
    const base=1-smooth(.1,1.1,t),rd=1-Math.abs(2*fbm(n5,x*.1+f.e,z*.1,3)-1);
    return f.H*Math.pow(base,.7)*(.25+.75*rd*rd*rd);}
  // land component of each base's centre cell on the bare terrain (the same rule as pass below), 0 = not on passable land
  function lfLabels(){const lab=new Int32Array(GW*GH),ok=k=>{const i=k%GW,j=(k-i)/GW,a=hv[j*VW+i],b=hv[j*VW+i+1],c=hv[(j+1)*VW+i],d=hv[(j+1)*VW+i+1],
      mx=Math.max(a,b,c,d),mn=Math.min(a,b,c,d);return mn>.15&&(a+b+c+d)/4<7.2&&mx-mn<3.2;};
    const res=LFZ.map(()=>0),st=[];let n=0;
    LFZ.forEach((o,zi)=>{const i=Math.max(0,Math.min(GW-1,Math.floor((o.x-X0)/CELL))),j=Math.max(0,Math.min(GH-1,Math.floor((o.z-Z0)/CELL))),k0=j*GW+i;
      if(lab[k0]){res[zi]=lab[k0];return;}if(!ok(k0))return;n++;lab[k0]=n;st.push(k0);
      while(st.length){const k=st.pop(),i=k%GW,j=(k-i)/GW;
        for(const m of [i>0?k-1:-1,i<GW-1?k+1:-1,j>0?k-GW:-1,j<GH-1?k+GW:-1])if(m>=0&&!lab[m]&&ok(m)){lab[m]=n;st.push(m);}}
      res[zi]=n;});
    return res;}
  // coastal bases sit on a cove: a sheltered inlet cut from the sea toward the base, deep enough for boats to come in
  const coves=[];
  if(!MAP.noWater){const hvAt=(x,z)=>{const i=Math.max(0,Math.min(GW,Math.round((x-X0)/CELL))),j=Math.max(0,Math.min(GH,Math.round((z-Z0)/CELL)));return hv[j*VW+i];};
    const skip=(typeof COVE_SKIP!=='undefined'&&COVE_SKIP[MAP.id])||[];
    ZONES_DEF.forEach((zd,zi)=>{if(!zd[4]||zd[1]==='airbase'||skip.includes(zi))return;
      const r=ZTYPES[zd[1]].r,cx=zd[2],cz=zd[3];let best=null;
      for(let k=0;k<48;k++){const a=k/48*6.2832;for(let d=r+8;d<r+48;d+=2){if(hvAt(cx+Math.cos(a)*d,cz+Math.sin(a)*d)<-.9){if(!best||d<best.d)best={a,d};break;}}}
      if(!best)return;
      // the bay bites into the land beside the base: try straight out to sea and a little to either side, keep the one that cuts most land
      const ux=Math.cos(best.a),uz=Math.sin(best.a),R=10.5;let ax=0,az=0,bx=0,bz=0,land=-1e9;
      // an inlet that runs past the base's flank, its head level with the town square, so the town wraps around the water
      for(const [lat,ax0] of [[r+8,-3],[-(r+8),-3],[r+8,r*.5],[-(r+8),r*.5],[0,r+7]]){const hx=cx-uz*lat+ux*ax0,hz=cz+ux*lat+uz*ax0;let d=0;
        while(d<52&&hvAt(hx+ux*d,hz+uz*d)>-.9)d+=2;if(d>=52)continue;
        let l=0;for(let t=0;t<=d;t+=2)l+=Math.max(0,hvAt(hx+ux*t,hz+uz*t));if(l>land){land=l;ax=hx;az=hz;bx=hx+ux*(d+6);bz=hz+uz*(d+6);}}
      if(land<0)return;
      if(ZONES_DEF.some(o=>o!==zd&&segDist(o[2],o[3],ax,az,bx,bz)<ZTYPES[o[1]].r+R+14))return;
      if(NECKS.concat(SPANS).some(N=>segDist(N.a[0],N.a[1],ax,az,bx,bz)<R+10||segDist(N.b[0],N.b[1],ax,az,bx,bz)<R+10))return;
      if(SPANS.some(N=>segDist((ax+bx)/2,(az+bz)/2,N.a[0],N.a[1],N.b[0],N.b[1])<R+14))return;
      for(let j=Math.max(0,Math.floor((Math.min(az,bz)-R-6-Z0)/CELL));j<=Math.min(GH,Math.ceil((Math.max(az,bz)+R+6-Z0)/CELL));j++)
        for(let i=Math.max(0,Math.floor((Math.min(ax,bx)-R-6-X0)/CELL));i<=Math.min(GW,Math.ceil((Math.max(ax,bx)+R+6-X0)/CELL));i++){
          const d=segDist(X0+i*CELL,Z0+j*CELL,ax,az,bx,bz);if(d>R+5)continue;const t=smooth(R-2.5,R+5,d),k=j*VW+i;hv[k]=Math.min(hv[k],hv[k]*t-2.4*(1-t));}
      coves.push({zone:zi,ax,az,bx,bz,ux,uz,R});});}
  const pass=new Uint8Array(GW*GH),wpass=new Uint8Array(GW*GH);
  for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){
    const a=hv[j*VW+i],b=hv[j*VW+i+1],c=hv[(j+1)*VW+i],d=hv[(j+1)*VW+i+1];
    const mx=Math.max(a,b,c,d),mn=Math.min(a,b,c,d),av=(a+b+c+d)/4;
    pass[j*GW+i]=(mn>.15&&av<7.2&&mx-mn<3.2)?1:0;
    // gunboats sail where the water is deep enough (never on airless moons)
    wpass[j*GW+i]=(!MAP.noWater&&mx<-.7&&i>1&&j>1&&i<GW-2&&j<GH-2)?1:0;
  }
  const pass0=pass.slice();   // (v25.26) the terrain's own passability (before props, walls and buildings): landmass labels
  // Terrain features scattered across the island (rocks, ruins, wrecks). They block movement.
  const props=[],pr=mulberry32(seed^0x51ed),TYPES=MAP.palette==='moon'?['rocks','boulders','wreck','rocks']:['rocks','ruin','wreck','boulders','bunker','rocks','ruin','boulders'];
  const cells=(x,z,r)=>{for(let j=Math.floor((z-r-Z0)/CELL);j<=Math.floor((z+r-Z0)/CELL);j++)for(let i=Math.floor((x-r-X0)/CELL);i<=Math.floor((x+r-X0)/CELL);i++){
    if(i<0||j<0||i>=GW||j>=GH)continue;const cx=X0+(i+.5)*CELL,cz=Z0+(j+.5)*CELL;if(Math.hypot(cx-x,cz-z)<=r+.6)pass[j*GW+i]=0;}};
  const hAt=(x,z)=>{const i=Math.max(0,Math.min(GW,Math.round((x-X0)/CELL))),j=Math.max(0,Math.min(GH,Math.round((z-Z0)/CELL)));return hv[j*VW+i];};
  const PROPS=Math.round(34*WORLD_W*WORLD_H/(630*360));
  for(let k=0;k<(ED?0:PROPS*90)&&props.length<PROPS;k++){
    const x=X0+30+pr()*(WORLD_W-60),z=Z0+30+pr()*(WORLD_H-60),h=hAt(x,z);
    if(h<1.2||h>5)continue;
    if(ZONES_DEF.some(d=>Math.abs(d[2]-x)<ZTYPES[d[1]].r+26&&Math.abs(d[3]-z)<ZTYPES[d[1]].r+26&&Math.hypot(d[2]-x,d[3]-z)<ZTYPES[d[1]].r+26))continue;   // ((v26.66) box first)
    if(props.some(p=>Math.hypot(p.x-x,p.z-z)<34))continue;
    if(NECKS.concat(SPANS).some(N=>segDist(x,z,N.a[0],N.a[1],N.b[0],N.b[1])<26))continue;
    if(MAP.horde&&(MAP.horde.pits.some(q=>Math.hypot(q[0]-x,q[1]-z)<18)||Math.hypot(MAP.horde.star[0]-x,MAP.horde.star[1]-z)<45))continue;   // nothing lies on a Starfall Pit
    let ok=true;for(let a=0;a<6.28;a+=.8)if(hAt(x+Math.cos(a)*9,z+Math.sin(a)*9)<.8)ok=false;if(!ok)continue;
    const type=TYPES[props.length%TYPES.length],rot=pr()*6.283,v=pr();
    const p={type,x,z,rot,v,h:h,circles:[]};
    if(type==='rocks')p.circles.push({x,z,r:4.6});
    else if(type==='ruin')p.circles.push({x,z,r:4.8});
    else if(type==='wreck'){for(let t=-2;t<=2;t+=2)p.circles.push({x:x+Math.cos(rot)*t,z:z+Math.sin(rot)*t,r:2});}
    else if(type==='boulders')p.circles.push({x,z,r:4});
    else{p.circles.push({x,z,r:3.8});
      if(type==='bunker'){const c=Math.cos(rot),sn=Math.sin(rot);for(const lx of [-1.2,0,1.2])p.circles.push({x:x+lx*c+4.6*sn,z:z+lx*sn-4.6*c,r:.9});}}   // (v25.63) its gabion line (drawn at local z -4.6)
    for(const c of p.circles)cells(c.x,c.z,c.r);
    props.push(p);
  }
  // (v25.0) story scenery (Starfall): wrecks, walls and relics of the armies that fell here. Laid where the plan says unless a
  // base, a Pit, water or a bridge approach is in the way; the solid ones block movement like any rock
  if(MAP.horde&&MAP.horde.scenery)for(const q of MAP.horde.scenery){if(!isFinite(q.x))continue;   /* (v26.47) the wall and trench lines (x0..x1) are drawn on their own: no point prop for them */const h=hAt(q.x,q.z);if(h<.9||h>6)continue;
    if(ZONES_DEF.some(d=>Math.hypot(d[2]-q.x,d[3]-q.z)<ZTYPES[d[1]].r+16)||MAP.horde.pits.some(d=>Math.hypot(d[0]-q.x,d[1]-q.z)<13))continue;
    if(SPANS.some(N=>segDist(q.x,q.z,N.a[0],N.a[1],N.b[0],N.b[1])<12))continue;
    const p={type:'story',k:q.k,x:q.x,z:q.z,rot:q.rot||0,v:pr(),h,army:q.army,u:q.u,circles:[]};
    if(q.r){if(q.k==='wall')for(const t of [-2,2])p.circles.push({x:q.x+Math.cos(p.rot)*t,z:q.z+Math.sin(p.rot)*t,r:1.6});else p.circles.push({x:q.x,z:q.z,r:q.r});for(const c of p.circles)cells(c.x,c.z,c.r);}
    props.push(p);}
  // (v26.6) OUTPOSTS: small sets of colony buildings over the countryside, laid from the seed with their own random stream (so every
  // other prop keeps its place). Each piece is a 'site' prop: circles along its footprint, solid like any ruin
  const crush=[],trenches=[];
  if(ED){const SB=BALANCE.sites,rc=(x,z,w,d,a)=>{const L=Math.max(w,d),Sm=Math.min(w,d),n=Math.max(1,Math.ceil(L/Sm-.2)),ux=w>=d?Math.cos(a):-Math.sin(a),uz=w>=d?Math.sin(a):Math.cos(a),o=[];
      for(let i=0;i<n;i++){const t=n===1?0:-L/2+Sm/2+i*(L-Sm)/(n-1);o.push({x:x+ux*t,z:z+uz*t,r:Sm/2});}return o;};   // (26.76) the editor's props, as placed
    (ED.props||[]).forEach((q,i)=>{const x=+q.x,z=+q.z,rot=+q.rot||0,v=q.v!=null?+q.v:.5;if(!isFinite(x)||!isFinite(z))return;const p={type:q.k,x,z,rot,v,h:hAt(x,z),circles:[]};
      if(q.k==='site'){const K=SB.kinds[q.site];if(!K)return;p.k=q.site;p.set=q.site==='pylon'?9000:1000+i;p.fam='editor';p.circles=rc(x,z,K.w,K.d,rot);}
      else if(q.k==='rocks')p.circles.push({x,z,r:4.6});else if(q.k==='ruin')p.circles.push({x,z,r:4.8});else if(q.k==='boulders')p.circles.push({x,z,r:4});
      else if(q.k==='wreck'){for(let t=-2;t<=2;t+=2)p.circles.push({x:x+Math.cos(rot)*t,z:z+Math.sin(rot)*t,r:2});}
      else if(q.k==='bunker'){p.circles.push({x,z,r:3.8});const c=Math.cos(rot),sn=Math.sin(rot);for(const lx of [-1.2,0,1.2])p.circles.push({x:x+lx*c+4.6*sn,z:z+lx*sn-4.6*c,r:.9});}
      else return;
      for(const c of p.circles)cells(c.x,c.z,c.r);props.push(p);});}
  if(!ED&&MAP.palette!=='moon'&&!MAP.horde&&!MAP.carrier&&BALANCE.sites){const SB=BALANCE.sites,sr=mulberry32(seed^0x51735),bio0=MAP.palette==='desert'?'desert':MAP.palette==='arctic'?'arctic':'earth';
    const N=Math.max(4,Math.min(SB.maxSets,Math.round(SB.perArea*Math.sqrt(WORLD_W*WORLD_H/(630*360))))),sets=[];   // small maps get fewer, never more than maxSets
    const flatOK=(x,z,R)=>{const h0=hAt(x,z);if(h0<1.2||h0>5.5)return false;for(let a=0;a<6.28;a+=.7){const h=hAt(x+Math.cos(a)*R,z+Math.sin(a)*R);if(h<1||Math.abs(h-h0)>SB.flat)return false;}return true;};
    const rectC=(x,z,w,d,a)=>{const L=Math.max(w,d),S=Math.min(w,d),n=Math.max(1,Math.ceil(L/S-.2)),ux=w>=d?Math.cos(a):-Math.sin(a),uz=w>=d?Math.sin(a):Math.cos(a),o=[];
      for(let i=0;i<n;i++){const t=n===1?0:-L/2+S/2+i*(L-S)/(n-1);o.push({x:x+ux*t,z:z+uz*t,r:S/2});}return o;};
    const EN=BALANCE.entrench,rt=mulberry32(seed^0x3e9c1);   // (26.15) trenches: their own random stream, so the outposts themselves don't move
    const trOK=(ax,az,bx2,bz)=>{const h0=hAt(ax,az);for(let t=0;t<=1.001;t+=.125){const x=ax+(bx2-ax)*t,z=az+(bz-az)*t,h=hAt(x,z);if(h<1.15||Math.abs(h-h0)>1.8)return false;
        if(props.some(p=>p.circles.some(q=>Math.hypot(q.x-x,q.z-z)<q.r+EN.w)))return false;if(ZONES_DEF.some(d=>Math.hypot(d[2]-x,d[3]-z)<ZTYPES[d[1]].r+12))return false;}return true;};
    const addTrench=pts=>{for(let i=0;i+1<pts.length;i++){const [ax,az]=pts[i],[bx2,bz]=pts[i+1];if(trOK(ax,az,bx2,bz))trenches.push({a:[ax,az],b:[bx2,bz],w:EN.w});}};
    for(let k=0;k<N*140&&sets.length<N;k++){
      const x=X0+40+sr()*(WORLD_W-80),z=Z0+40+sr()*(WORLD_H-80);
      if(!flatOK(x,z,16))continue;
      if(ZONES_DEF.some(d=>Math.hypot(d[2]-x,d[3]-z)<ZTYPES[d[1]].r+SB.zoneGap))continue;
      if(sets.some(q=>Math.hypot(q.x-x,q.z-z)<SB.spacing))continue;
      if(trenches.some(t=>segDist(x,z,t.a[0],t.a[1],t.b[0],t.b[1])<26))continue;
      if(NECKS.concat(SPANS).some(N2=>segDist(x,z,N2.a[0],N2.a[1],N2.b[0],N2.b[1])<30))continue;
      if(props.some(p=>p.circles.some(c=>Math.hypot(c.x-x,c.z-z)<c.r+22)))continue;
      const bw=lfW(x,z),bio=bw[0]>.5?'desert':bw[1]>.5?'arctic':bio0;   // (26.73) the set's own biome: the palette, or the region it stands in
      const fam=SB.order[sets.length%SB.order.length],L=SB.setsBio[bio]&&SB.setsBio[bio][fam]||SB.sets[fam],lay=L[Math.floor(sr()*L.length)],rot=sr()*6.283,c=Math.cos(rot),sn=Math.sin(rot);
      const id=sets.length,pieces=[];let ok=true;
      for(const [k0,lx,lz,la] of lay){const kind=SB.bio[k0]&&SB.bio[k0][bio]||k0,K=SB.kinds[kind];if(!K)continue;
        const px=x+lx*c-lz*sn,pz=z+lx*sn+lz*c,pa=rot+(la||0);
        if(!flatOK(px,pz,Math.max(K.w,K.d)*.55)||props.some(p=>p.circles.some(q=>Math.hypot(q.x-px,q.z-pz)<q.r+Math.max(K.w,K.d)*.5+3))){ok=false;break;}
        pieces.push({type:'site',k:kind,set:id,fam,x:px,z:pz,rot:pa,v:sr(),h:hAt(px,pz),circles:rectC(px,pz,K.w,K.d,pa)});}
      if(!ok||!pieces.length)continue;
      sets.push({x,z});for(const p of pieces){for(const q of p.circles)cells(q.x,q.z,q.r);props.push(p);}
      // (26.15) a medium military outpost: a kinked fighting trench across its front
      if(fam==='military'&&rt()<EN.med){const L=EN.len[0]+rt()*(EN.len[1]-EN.len[0]),zf=EN.front[0]+rt()*(EN.front[1]-EN.front[0]),kk=(rt()-.5)*6,P=(lx,lz)=>[x+lx*c-lz*sn,z+lx*sn+lz*c];
        addTrench([P(-L/2,zf),P(-L/6,zf+kk),P(L/6,zf+kk),P(L/2,zf)]);}
      // field walls / hedgerows round a farmstead (segments, each one its own prop so a shell opens a gap)
      if(fam==='farmstead'){const WK=SB.walls[bio]||'hedge',K=SB.kinds[WK],nw=SB.walls.n[0]+Math.floor(sr()*(SB.walls.n[1]-SB.walls.n[0]+1));
        for(let i=0;i<nw;i++){const a=rot+i*1.5708+(sr()-.5)*.3,d=SB.walls.dist[0]+sr()*(SB.walls.dist[1]-SB.walls.dist[0]),wx=x+Math.cos(a)*d,wz=z+Math.sin(a)*d,wa=a+1.5708;
          for(const t of [-1,0,1]){const px=wx+Math.cos(wa)*t*K.w,pz=wz+Math.sin(wa)*t*K.w;if(hAt(px,pz)<1.1||props.some(p=>p.circles.some(q=>Math.hypot(q.x-px,q.z-pz)<q.r+K.w*.5+1.5)))continue;
            const w={type:'site',k:WK,set:id,fam,x:px,z:pz,rot:wa,v:sr(),h:hAt(px,pz),circles:rectC(px,pz,K.w,K.d,wa)};for(const q of w.circles)cells(q.x,q.z,q.r);props.push(w);}}}
      // small props tanks drive over: crates, barrels, bales, fence runs, fuel drums, signs
      {const CB=SB.crush,nc=CB.n[0]+Math.floor(sr()*(CB.n[1]-CB.n[0]+1));for(let i=0;i<nc;i++){const a=sr()*6.283,d=7+sr()*12,cx=x+Math.cos(a)*d,cz=z+Math.sin(a)*d;
        if(hAt(cx,cz)<1.1||props.some(p=>p.circles.some(q=>Math.hypot(q.x-cx,q.z-cz)<q.r+1.2)))continue;
        const kind=fam==='farmstead'?['bale','fence','crate','bale'][i%4]:fam==='military'?['crate','barrel','drums','crate'][i%4]:['barrel','sign','drums','fence'][i%4];
        crush.push({id:crush.length,k:kind,x:cx,z:cz,rot:sr()*6.283,v:sr(),down:0});}}}
    // (26.15) the landmark: the sensor relay, on the flat spot nearest the middle of the map (its own random stream, so the outposts don't move)
    if(BALANCE.relay){const rr=mulberry32(seed^0x7e1a7),RL=BALANCE.relay.lay,cx0=X0+WORLD_W/2,cz0=Z0+WORLD_H/2;let best=null;
      for(let k=0;k<700;k++){const x=X0+60+rr()*(WORLD_W-120),z=Z0+60+rr()*(WORLD_H-120),rot=rr()*6.283,d0=Math.hypot(x-cx0,z-cz0);if(best&&d0>=best.d)continue;
        if(!flatOK(x,z,20))continue;
        if(ZONES_DEF.some(d=>Math.hypot(d[2]-x,d[3]-z)<ZTYPES[d[1]].r+SB.zoneGap+10))continue;
        if(sets.some(q=>Math.hypot(q.x-x,q.z-z)<SB.spacing*.6))continue;
        if(NECKS.concat(SPANS).some(N2=>segDist(x,z,N2.a[0],N2.a[1],N2.b[0],N2.b[1])<34))continue;
        const c=Math.cos(rot),sn=Math.sin(rot),pieces=[];let ok=true;
        for(const [kind,lx,lz,la] of RL){const K=SB.kinds[kind],px=x+lx*c-lz*sn,pz=z+lx*sn+lz*c,pa=rot+(la||0);
          if(!flatOK(px,pz,Math.max(K.w,K.d)*.55)||props.some(p=>p.circles.some(q=>Math.hypot(q.x-px,q.z-pz)<q.r+Math.max(K.w,K.d)*.5+3))){ok=false;break;}
          pieces.push({type:'site',k:kind,set:sets.length,fam:'landmark',x:px,z:pz,rot:pa,v:rr(),h:hAt(px,pz),circles:rectC(px,pz,K.w,K.d,pa)});}
        if(ok)best={d:d0,x,z,pieces};}
      if(best){sets.push({x:best.x,z:best.z});for(const p of best.pieces){for(const q of p.circles)cells(q.x,q.z,q.r);props.push(p);}
        // two curved trench runs round it, a gap on each side for the way in
        const a0=rr()*6.283;for(const s0 of [0,Math.PI]){const pts=[];for(let i=0;i<=4;i++){const a=a0+s0+(i/4-.5)*1.9;pts.push([best.x+Math.cos(a)*EN.ringR,best.z+Math.sin(a)*EN.ringR]);}addTrench(pts);}}}
  }
  return {hv,VW,VH,pass,wpass,props,coves,pass0,crush,trenches,landforms:LFX,wind:[lfC,lfS]};
}

// ---------- Game ----------
function createGame(opts){
  opts=opts||{};
  const seed=opts.seed||20261017;
  const rnd=mulberry32((opts.rngSeed||seed)^0x9e3779b9);
  let mapDef=MAPS[opts.map]||DAWGS;
  if(mapDef.civgen){mapDef=makeCivMap(opts.mapSeed||opts.rngSeed||seed,opts.civ&&opts.civ.n||4);MAPS.civworld=mapDef;}
  if(mapDef.chaos){mapDef=makeChaosMap(opts.mapSeed||opts.rngSeed||seed);MAPS.chaos=mapDef;}   // a new Chaos Isles every battle
  const CVM=!!mapDef.carrier;   // a carrier battle: open sea, no bases, every army a carrier
  const mode=opts.mode==='teams'||CVM&&opts.mode!=='ffa'||opts.horde&&mapDef.horde?'teams':'ffa';   // carrier battles are team battles unless set up free for all
  // humans: faction 0..H-1 are people (multiplayer: several; otherwise just you), then the AI armies
  const humans=(opts.humans&&opts.humans.length?opts.humans:[{name:null,color:opts.playerColor,team:1}]).slice(0,mapDef.maxPlayers);
  const H=humans.length;
  let aiCfg=opts.ai||[{p:0,team:2},{p:1,team:3},{p:2,team:4}];
  aiCfg=aiCfg.slice(0,mapDef.maxPlayers-H);
  if(opts.civ)aiCfg=aiCfg.concat([{rebel:true,p:0,team:98}]);   // (v25.26) Grand Strategy: the Rebels (armed by covert operations)
  const HORDE0=opts.horde&&mapDef.horde?opts.horde:null;if(HORDE0)aiCfg=aiCfg.map(a=>Object.assign({},a,{team:1})).concat([{horde:true,team:9,p:0}]);   // (v25.0) horde mode: everyone against the Mange
  const NF=aiCfg.length+H,HF=HORDE0?NF-1:-1,RBF=opts.civ?NF-1:-1;
  // teams: in free-for-all everyone is alone
  const teamOf=humans.map((h,i)=>mode==='teams'?(h.team||1):i).concat(aiCfg.map((a,i)=>mode==='teams'?(a.team||2):H+i));
  if(mapDef.perN)mapDef=mapDef.perN(NF-(HF>=0?1:0)-(RBF>=0?1:0),mode==='teams'?teamOf.filter(t=>t===teamOf[0]).length:null);   // (v26.62) Great Isthmus: the bases for this many armies, your team in the west
  // ---- assign HQ start slots ----
  const sp=mapDef.slots.map(i=>({i,x:mapDef.zones[i][2],z:mapDef.zones[i][3]}));
  const slotOf=new Array(NF).fill(-1),used=new Set();
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const RUSH0=opts.rush&&mapDef.rush?opts.rush:null;   // Rush: you take the attackers' deploy slot (0) or the defenders' HQ (1)
  slotOf[0]=RUSH0&&RUSH0.side==='defend'?1:0;used.add(slotOf[0]);
  const order=[...Array(NF).keys()].slice(1).filter(f=>f!==HF&&f!==RBF);   // the Mange has no HQ
  if(mode==='teams'){
    // teammates of the player settle next to the player; each enemy team picks the free slot farthest from other teams
    const teams=[...new Set(teamOf)];
    for(const t of teams){
      const members=order.filter(f=>teamOf[f]===t&&slotOf[f]<0);
      if(!members.length)continue;
      let anchor=t===teamOf[0]?0:-1;
      for(const f of members){
        let best=-1,bs=-1e9;
        for(let k=0;k<sp.length;k++){if(used.has(k))continue;
          let sc;
          if(anchor>=0)sc=-dist(sp[k],sp[anchor]);
          else{sc=1e9;for(let g=0;g<NF;g++)if(slotOf[g]>=0&&teamOf[g]!==t)sc=Math.min(sc,dist(sp[k],sp[slotOf[g]]));}
          if(sc>bs){bs=sc;best=k;}}
        slotOf[f]=best;used.add(best);if(anchor<0)anchor=best;
      }
    }
  }else{
    for(const f of order){let best=-1,bs=-1;
      for(let k=0;k<sp.length;k++){if(used.has(k))continue;let m=1e9;for(let g=0;g<NF;g++)if(slotOf[g]>=0)m=Math.min(m,dist(sp[k],sp[slotOf[g]]));if(m>bs){bs=m;best=k;}}
      slotOf[f]=best;used.add(best);}
  }
  // Chaos Isles: throw the plan away and shuffle every army onto a random start
  if(mapDef.chaos){used.clear();const perm=[...sp.keys()];for(let i=perm.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[perm[i],perm[j]]=[perm[j],perm[i]];}
    for(let f=0;f<NF;f++){slotOf[f]=perm[f];used.add(perm[f]);}}
  // unused HQ slots become neutral fortresses
  const zonesFinal=mapDef.zones.map(z=>z.slice());
  const slotZone=new Set(mapDef.slots);
  mapDef.slots.forEach((zi,k)=>{if(!used.has(k))zonesFinal[zi][1]='fortress';});
  mapDef.zonesFinal=zonesFinal;
  useMap(mapDef);
  const map=buildMap(seed);let LANDC=null;
  const {hv,VW,pass,wpass}=map;
  let teamPass=null,cellZone=null,wallCell=null;
  let DECKS=[],deckCell=null,deckLive=false;   // (v24.2) high bridges: decks over water that troops cross while ships sail beneath   // walled bases: one passability grid per team (courtyards open only to the owner's team), filled once the walls are laid
  // read per game, so BALANCE can be tuned between games (and in headless tests)
  const capK=NF>6?Math.max(.36,4.8/NF):1;   // 7+ armies: each gets a smaller unit cap, so the battle stays smooth
  const UNIT_CAP=Math.round(BALANCE.unitCap*capK),AI_CAP=Math.round(BALANCE.aiUnitCap*capK);
  const ST=BALANCE.start,AG=BALANCE.aggro,EC=BALANCE.economy,CAP=BALANCE.capture,HL=BALANCE.heal,PR=BALANCE.production,
    CB=BALANCE.combat,TG=BALANCE.targeting,OR=BALANCE.orders,AIR=BALANCE.air,AIB=BALANCE.ai;
  const G={time:0,units:[],zones:[],projectiles:[],factions:[],nextId:1,map,over:null,mode,mapId:mapDef.id,mapName:mapDef.name,NF,
    listeners:{},vis:null,stats:{}};

  function on(ev,fn){(G.listeners[ev]=G.listeners[ev]||[]).push(fn);}
  function emit(ev,a,b,c){const l=G.listeners[ev];if(l)for(const f of l){try{f(a,b,c);}catch(e){listenerErr(ev,e);}}}
  // (v25.66) a listener that throws is reported (once per kind of error) and skipped: the battle carries on, and every screen keeps the
  // same sim state (the error can only be in what a screen shows, never in the sim's own step)
  const LERR=new Set();function listenerErr(ev,e){const k=ev+'|'+(e&&e.message);if(LERR.has(k))return;LERR.add(k);console.error('[Dawgs] error in a "'+ev+'" handler:',e);if(G.onError)try{G.onError(ev,e);}catch(_){}}
  function log(text,f){emit('log',text,f);}

  function isAir(u){return !!u.def.air;}
  function unitY(u){const d=u.def;if(u.inBld!=null)return heightAt(u.x,u.z)+1.9;if(u.emerge&&u.emerge.k!=='float')return emergeY(u);if(u.man&&u.man.my>0){const z=G.zones[u.man.zid];return Math.max(heightAt(u.x,u.z),(z?z.y:0)+u.man.my+(u.man.ph==='post'&&u.man.k==='wall'?.3:0));}   // posted: up on the firing step, so they show over the parapet
    if(u.mountY!=null)return u.mountY;   // a base turret on its tower or wall mount
    if(d.naval)return .15;   // ships float on the sea surface (keep this on its own line: a comment above once swallowed it)
    if(u.onDeck)return BALANCE.carrier.deck+(d.type==='dropship'||u.type==='dropship'?1.0:.6);   // parked on a carrier's flight deck, wheels (or skids) on it
    // planes cruise at one height over the whole map (G.cruiseY), whatever the ground below; only on the runway (altK 0)
    // do they sit on the ground, easing between the two as they climb out and come in to land
    if(d.plane){const k=u.altK==null?(u.landed?0:1):u.altK,cy=G.cruiseY+(u.onDeck||u.landed?0:u.ao||0);if(k>=1)return cy;return (Math.max(0,surfY(u.x,u.z))+.6)*(1-k)+cy*k;}
    if(u.type==='airship')return G.cruiseY-PLANE_ALT+(d.alt||AIR_ALT)+(G.carrierMode?BALANCE.carrier.airshipLift:0);   // the airship also flies level (higher over the carriers)
    if(d.air)return Math.max(0,heightAt(u.x,u.z))+(d.alt||AIR_ALT)*(1-(u.landK||0));   // a VTOL setting down (landK 0..1)   // helicopters keep low over the ground (never below sea level)
    return heightAt(u.x,u.z);}
  // a carrier battle's ships are platforms: the flight deck over their footprint (surfY), the terrain everywhere else
  function surfY(x,z){if(G.ships&&G.ships.length){const S=shipAt(x,z);if(S&&S.alive)return BALANCE.carrier.deck;}return heightAt(x,z);}
  function shipLocal(S,x,z){const dx=x-S.x,dz=z-S.z;return {s:(dx*S.tx+dz*S.tz)/S.L,w:(dx*S.nx+dz*S.nz)/S.B};}
  function shipPt(S,s,w){return {x:S.x+S.tx*s*S.L+S.nx*w*S.B,z:S.z+S.tz*s*S.L+S.nz*w*S.B};}
  function shipAt(x,z,pad){for(const S of G.ships){const q=shipLocal(S,x,z),p=pad||0;if(Math.abs(q.s)<=.5+p/S.L&&Math.abs(q.w)<=.5+p/S.B)return S;}return null;}
  function clampWorld(u){u.x=Math.max(X0+4,Math.min(X0+WORLD_W-4,u.x));u.z=Math.max(Z0+4,Math.min(Z0+WORLD_H-4,u.z));}
  // ---- terrain queries ----
  function heightAt(x,z){const h=baseH(x,z);if(!crLive)return h;const o=crOff(x,z);return o?Math.max(h+o,Math.min(h,.05)):h;}
  function baseH(x,z){
    let fx=(x-X0)/CELL,fz=(z-Z0)/CELL;
    fx=Math.max(0,Math.min(GW-0.001,fx));fz=Math.max(0,Math.min(GH-0.001,fz));
    const i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j;
    const a=hv[j*VW+i],b=hv[j*VW+i+1],c=hv[(j+1)*VW+i],d=hv[(j+1)*VW+i+1];
    const h=a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
    if(deckLive&&deckCell[j*GW+i]){const y=deckY(x,z);if(y!=null&&y>h)return y;}   // on a high bridge: the deck is the ground
    return h;
  }
  // ---- (v26.3) CRATERS: the sim keeps every crater (the same on every screen), heightAt adds its bowl and rim so units dip into it,
  // and the renderer draws exactly these shapes ('crater' event: slot, record or null when a slot empties). Shapes are ellipses
  // {x,z,a,b,ang}: overlapping holes merge into one longer hole. Lookups go through a grid of 8 m buckets (most hold nothing).
  const CRB=BALANCE.crater,CRS=[],CRK_T=[.86,.93,1,1.12,1.3,1.6],CRK_H=[0,.5,1,.75,.3,0],CRCS=8,crGW=Math.ceil(WORLD_W/CRCS)+1,crGH=Math.ceil(WORLD_H/CRCS)+1,crCell=new Array(crGW*crGH);
  var crSeqS=0,crLive=0,crPaved=null;   // var: heightAt can run before this line
  G.craters=CRS;G.setPaved=(m,w)=>{crPaved=m&&w>0?{m,w}:null;};G.baseHeightAt=(x,z)=>baseH(x,z);
  function crSpan(e,fn){const R=e.R,i0=Math.max(0,Math.floor((e.x-R-X0)/CRCS)),i1=Math.min(crGW-1,Math.floor((e.x+R-X0)/CRCS)),j0=Math.max(0,Math.floor((e.z-R-Z0)/CRCS)),j1=Math.min(crGH-1,Math.floor((e.z+R-Z0)/CRCS));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)fn(j*crGW+i);}
  function crPut(k,e){const r=Math.sqrt(e.a*e.b);e.c=Math.cos(e.ang);e.s=Math.sin(e.ang);e.R=Math.max(e.a,e.b)*1.6;e.D=Math.min(CRB.deep*r,CRB.deepMax);e.H=Math.min(CRB.rim*r,CRB.rimMax);
    CRS[k]=e;crLive++;crSpan(e,c=>{(crCell[c]||(crCell[c]=[])).push(k);});}
  function crDrop(k){const e=CRS[k];if(!e)return;crSpan(e,c=>{const L=crCell[c];if(L){const n=L.indexOf(k);if(n>=0)L.splice(n,1);}});CRS[k]=null;crLive--;}
  const crExtS=(e,ux,uz)=>{const p=ux*e.c+uz*e.s,q=-ux*e.s+uz*e.c;return 1/Math.sqrt((p/e.a)**2+(q/e.b)**2);};
  const crAng=(x,z)=>{let h=Math.imul(Math.round(x*16)|0,0x27d4eb2d)^Math.imul(Math.round(z*16)|0,0x165667b1);h=Math.imul(h^(h>>>15),0x85ebca6b);h^=h>>>13;return (h>>>0)/4294967296*6.2832;};
  // the ground offset (m) the craters make at (x,z): the deepest bowl wins, else the highest rim
  function crOff(x,z){const i=Math.floor((x-X0)/CRCS),j=Math.floor((z-Z0)/CRCS);if(i<0||j<0||i>=crGW||j>=crGH)return 0;const L=crCell[j*crGW+i];if(!L||!L.length)return 0;
    let lo=0,hi=0;for(let n=0;n<L.length;n++){const e=CRS[L[n]],dx=x-e.x,dz=z-e.z;if(dx>e.R||dx<-e.R||dz>e.R||dz<-e.R)continue;
      const p=(dx*e.c+dz*e.s)/e.a,q=(-dx*e.s+dz*e.c)/e.b,t2=p*p+q*q;if(t2>=2.56)continue;
      if(t2<.7396){const v=-e.D*Math.pow(1-t2/.7396,.7);if(v<lo)lo=v;}
      else{const t=Math.sqrt(t2);let m=1;while(CRK_T[m]<t)m++;const v=e.H*(CRK_H[m-1]+(CRK_H[m]-CRK_H[m-1])*(t-CRK_T[m-1])/(CRK_T[m]-CRK_T[m-1]));if(v>hi)hi=v;}}
    return lo<0?lo:hi;}
  // how far down a bowl (0 on open ground, 1 at the deepest floor) - slows units and gives infantry cover
  function crIn(x,z){if(!crLive)return 0;const o=crOff(x,z);return o<0?Math.min(1,-o/.3):0;}
  G.propHitDev=(x,z,r,d)=>propHit(x,z,r,d);G.craterIn=crIn;G.digCrater=(x,z,r)=>craterAt(x,z,r);   // devtest / tools
  function craterAt(x,z,r){if(CVM||!(r>0)||!isFinite(x)||!isFinite(z))return;r=Math.min(r,CRB.rMax);
    if(baseH(x,z)<.15)return;for(let i=0;i<6;i++){const a=i*1.047;if(baseH(x+Math.cos(a)*r,z+Math.sin(a)*r)<.12)return;}   // not on a shoreline
    if(deckLive){const ci=Math.floor((x-X0)/CELL),cj=Math.floor((z-Z0)/CELL);if(ci>=0&&cj>=0&&ci<GW&&cj<GH&&deckCell[cj*GW+ci])return;}
    for(const o of G.zones)if(o.r&&Math.abs(o.x-x)<o.r+3&&Math.abs(o.z-z)<o.r+3&&Math.hypot(o.x-x,o.z-z)<o.r+3)return;   // nor inside a base or town (paved yards)
    if(crPaved){const i=Math.floor(x-X0),j=Math.floor(z-Z0);if(i>=0&&j>=0&&i<crPaved.w&&crPaved.m[j*crPaved.w+i])return;}   // nor on the roads
    let e=null,ek=-1,bo=0;const near=new Set();crSpan({x,z,R:r},c=>{const L=crCell[c];if(L)for(const k of L)near.add(k);});
    for(const k of near){const o=CRS[k],dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz);if(d>Math.max(o.a,o.b)+r)continue;
      const ro=d>1e-3?crExtS(o,dx/d,dz/d):Math.min(o.a,o.b),ov=(ro+r-d)/Math.min(r,ro);if(ov>CRB.mergeOv&&(ov>bo||(ov===bo&&k<ek))){bo=ov;e=o;ek=k;}}
    let rec={x,z,a:r,b:r,ang:crAng(x,z)};
    if(e){const dx=x-e.x,dz=z-e.z,d=Math.hypot(dx,dz);
      if(d<1e-3){if(r<=Math.min(e.a,e.b))return;rec={x:e.x,z:e.z,a:Math.max(e.a,r),b:Math.max(e.b,r),ang:e.ang};}
      else{const ux=dx/d,uz=dz/d,ro=crExtS(e,ux,uz);
        if(d+r<=ro+.2)return;   // inside the old hole already
        const A=(ro+d+r)/2,B=Math.max(r,crExtS(e,-uz,ux));
        rec=A<=CRB.mergeMax?{x:e.x+ux*(A-ro),z:e.z+uz*(A-ro),a:A,b:B,ang:Math.atan2(uz,ux)}:null;}
      if(rec){crDrop(ek);emit('crater',ek,null);}else rec={x,z,a:r,b:r,ang:crAng(x,z)};}
    const k=crSeqS%CRB.max;crSeqS++;if(CRS[k])crDrop(k);crPut(k,rec);emit('crater',k,rec);}
  // (v26.5) a shot-down plane, helicopter or VTOL digs a crater where it hits: the sim runs the same fall the screen draws (fixed 20 ms
  // steps from the same start), so the hole is where the wreck lands, on every screen
  const AFD=.02;
  function airDown(u){if(CVM||u.onDeck||u.landed||u.type==='airship'||!(u.def.air||u.def.plane))return;
    const y0=unitY(u);if(!(y0>Math.max(0,heightAt(u.x,u.z))+1.5))return;
    const kind=u.def.plane?'plane':u.type==='vtol'?'vtol':'heli',g=kind==='plane'?4:kind==='heli'?5.5:4.2,dr=kind==='plane'?.1:.5,rs=(u.id%2?1:-1)*(kind==='plane'?1+(u.id%5)*.35:kind==='heli'?3.5:1.6);
    let x=u.x,z=u.z,y=y0,ang=u.ang,v=kind==='plane'?Math.min(u.def.speed,26)*.75:kind==='heli'?3:5,vy=0,t=0;
    while(t<30){t+=AFD;vy-=g*AFD;v*=Math.max(0,1-AFD*dr);if(kind!=='plane')ang+=rs*AFD*(kind==='vtol'?Math.min(1.8,.4+t*.6):1);
      x+=Math.cos(ang)*v*AFD;z+=Math.sin(ang)*v*AFD;y+=vy*AFD;if(y<=Math.max(heightAt(x,z),0)+.4)break;}
    const r=kind==='vtol'?CRB.vtol:CRB.crash*(kind==='heli'?CRB.crashK.heli:CRB.crashHeavy.includes(u.type)?CRB.crashK.heavy:CRB.crashK.plane);
    (G.airDown=G.airDown||[]).push({x,z,t:G.time+t,r});}
  function airDownTick(){const L=G.airDown;if(!L||!L.length)return;for(let i=L.length-1;i>=0;i--){const c=L[i];if(G.time<c.t)continue;L.splice(i,1);craterAt(c.x,c.z,c.r);}}
  // (v26.10) a finished building fills in the craters under it (its pad is laid fresh)
  function craterFill(x,z,R){if(!crLive)return;for(let k=0;k<CRS.length;k++){const e=CRS[k];if(!e)continue;if(Math.hypot(e.x-x,e.z-z)<R+Math.max(e.a,e.b)*.6){crDrop(k);emit('crater',k,null);}}}
  G.craterFill=craterFill;
  // the crater a weapon digs where it lands (0 = none)
  function craterR(p){const w=p.wpn;if(p.air||!VS[w]||VS[w].airburst)return 0;
    if(w==='shell'||w==='apshell')return p.tgt?0:CRB[w];
    if(w==='artillery')return Math.max(CRB.artilleryMin,p.splash*CRB.artillery);
    if(w==='missile')return p.splash*CRB.missile;
    if(w==='bomb'){const k=p.src&&p.src.def&&p.src.def.guided?CRB.bombGuided:Math.max(CRB.bombMin,p.splash*CRB.bombK);return k*CRB.bomb;}
    if(w==='mac')return CRB.mac*Math.sqrt(Math.max(1,p.splash/CRB.macPer));
    return 0;}
  // the deck height of a high bridge at (x,z), or null off every deck: level over the water, ramping down to the ground at each end
  function deckY(x,z){for(const D of DECKS){const t=(x-D.ax)*D.ux+(z-D.az)*D.uz;if(t<D.r0||t>D.r1)continue;if(Math.abs((x-D.ax)*D.nx+(z-D.az)*D.nz)>D.hw)continue;
      return t<D.s0?D.H-(D.H-D.g0)*(D.s0-t)/(D.s0-D.r0):t>D.s1?D.H-(D.H-D.g1)*(t-D.s1)/(D.r1-D.s1):D.H;}return null;}
  function cellOf(x,z){const i=Math.floor((x-X0)/CELL),j=Math.floor((z-Z0)/CELL);if(i<0||j<0||i>=GW||j>=GH)return -1;return j*GW+i;}
  function passable(x,z,grid){const c=cellOf(x,z);return c>=0&&(grid||pass)[c]===1;}
  // ---- vehicle terrain limits: each vehicle class reads its own grid, the army's grid minus cells too steep for it (and, for tanks,
  // cells too close to rocks and wrecks for the hull to fit). Built on first use; kept in step with every change to the army grids.
  const VSL=BALANCE.movement.slope,DER=[];let VMASK=null;
  function vmasks(){if(VMASK)return VMASK;const n=GW*GH,rg=new Float32Array(n),pp=new Uint8Array(n);
    for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const a=hv[j*VW+i],b=hv[j*VW+i+1],c=hv[(j+1)*VW+i],d=hv[(j+1)*VW+i+1];rg[j*GW+i]=deckCell&&deckCell[j*GW+i]?0:Math.max(a,b,c,d)-Math.min(a,b,c,d);}
    for(const p of map.props||[])for(const c of p.circles){const R=c.r+VSL.propPad;
      for(let j=Math.max(0,Math.floor((c.z-R-Z0)/CELL));j<=Math.min(GH-1,Math.floor((c.z+R-Z0)/CELL));j++)for(let i=Math.max(0,Math.floor((c.x-R-X0)/CELL));i<=Math.min(GW-1,Math.floor((c.x+R-X0)/CELL));i++)
        if(Math.hypot(X0+(i+.5)*CELL-c.x,Z0+(j+.5)*CELL-c.z)<=R)pp[j*GW+i]=1;}
    const mk=(lim,pad)=>{const a=new Uint8Array(n);for(let k=0;k<n;k++)a[k]=rg[k]<lim&&!(pad&&pp[k])?1:0;return a;};
    return VMASK={light:mk(VSL.light,false),tank:mk(VSL.tank,true),heavy:mk(VSL.heavy,true)};}
  function vclass(u){const d=u.def;if(d.armor==='inf'||d.air||d.naval||d.static)return null;if(d.armor==='hvy')return 'heavy';
    if(u.type==='mtank'||u.type==='spg'||u.type==='how'||u.type==='sam')return 'tank';return 'light';}
  function derived(src,cls){for(const D of DER)if(D.src===src&&D.cls===cls)return D.arr;const ok=vmasks()[cls],arr=new Uint8Array(src.length);
    for(let k=0;k<arr.length;k++)arr[k]=src[k]&&ok[k]?1:0;DER.push({src,cls,ok,arr});return arr;}
  function syncDer(k){for(const D of DER)D.arr[k]=D.src[k]&&D.ok[k]?1:0;}
  // deep water at least k cells (2.5 m each) from any land or shallows, for a hull of radius r: boats 1 cell, monitors and ships more,
  // carriers most. Built once per size from the deep-water grid (a distance transform), so ships can no longer run their bows ashore.
  const SEA={};
  const HULL={boat:3,aaboat:3,monitor:4.6,carrier:16,lcvp:2.2,destroyer:6};   // half hull length (m): how far a ship's bow and stern reach from its centre
  function seaGrid(r){const k=Math.max(1,Math.ceil(r/CELL));if(SEA[k])return SEA[k];const n=GW*GH,d=new Uint16Array(n);
    for(let c=0;c<n;c++)d[c]=wpass[c]?65535:0;
    for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const c=j*GW+i;if(!d[c])continue;let v=d[c];if(i)v=Math.min(v,d[c-1]+1);if(j)v=Math.min(v,d[c-GW]+1);if(i&&j)v=Math.min(v,d[c-GW-1]+1);if(j&&i<GW-1)v=Math.min(v,d[c-GW+1]+1);d[c]=v;}
    for(let j=GH-1;j>=0;j--)for(let i=GW-1;i>=0;i--){const c=j*GW+i;if(!d[c])continue;let v=d[c];if(i<GW-1)v=Math.min(v,d[c+1]+1);if(j<GH-1)v=Math.min(v,d[c+GW]+1);if(i<GW-1&&j<GH-1)v=Math.min(v,d[c+GW+1]+1);if(j<GH-1&&i)v=Math.min(v,d[c+GW-1]+1);d[c]=v;}
    const g=new Uint8Array(n);let any=0;for(let c=0;c<n;c++)if(d[c]>k){g[c]=1;any=1;}return SEA[k]=any?g:wpass;}
  // (v25.56) amphibious grid: the army's land grid plus every water cell (built on first use per base grid)
  const AMPHG=new Map(),AMPHS=new Set();let WATERC=null;
  function waterCells(){if(WATERC)return WATERC;WATERC=new Uint8Array(GW*GH);for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const x=X0+(i+.5)*CELL,z=Z0+(j+.5)*CELL;if(heightAt(x,z)<.12&&!(deckCell&&deckCell[j*GW+i]))WATERC[j*GW+i]=1;}return WATERC;}
  function amphGrid(base){let g=AMPHG.get(base);if(g)return g;const W=waterCells();g=new Uint8Array(base.length);for(let k=0;k<g.length;k++)g[k]=base[k]||W[k]?1:0;AMPHG.set(base,g);AMPHS.add(g);return g;}
  function gridOf(u){if(u.def.naval)return seaGrid(HULL[u.type]||(u.def.rad||2)*1.4);if(u.def.amph){const b=teamPass&&u.f!=null&&F[u.f]?teamPass[F[u.f].team]:pass;return amphGrid(b);}const base=teamPass&&!u.def.air&&u.f!=null&&F[u.f]?teamPass[F[u.f].team]:pass,c=vclass(u);return c?derived(base,c):base;}
  function nearestPassCell(c,grid){
    const pass=grid||map.pass;
    if(c>=0&&pass[c])return c;
    const ci=c<0?0:c%GW,cj=c<0?0:Math.floor(c/GW);
    for(let r=1;r<40;r++){
      for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){
        if(Math.abs(di)!==r&&Math.abs(dj)!==r)continue;
        const i=ci+di,j=cj+dj;if(i<0||j<0||i>=GW||j>=GH)continue;
        const k=j*GW+i;if(pass[k])return k;
      }
    }
    return -1;
  }
  function cellCenter(c){return {x:X0+(c%GW+.5)*CELL,z:Z0+(Math.floor(c/GW)+.5)*CELL};}
  function snapPassable(x,z,grid){if(passable(x,z,grid))return {x,z};const c=nearestPassCell(cellOf(x,z),grid);return c<0?{x,z}:cellCenter(c);}
  function los(x0,z0,x1,z1,grid){
    const d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d/0.8);
    for(let i=1;i<=n;i++){const t=i/n;if(!passable(x0+(x1-x0)*t,z0+(z1-z0)*t,grid))return false;}
    return true;
  }

  // ---- A* ----
  const N=GW*GH,gS=new Float32Array(N),par=new Int32Array(N),stamp=new Uint32Array(N),closed=new Uint32Array(N);
  let curStamp=0;const heapI=new Int32Array(N*4),heapF=new Float32Array(N*4);let hn=0;
  function hpush(i,f){let k=hn++;heapI[k]=i;heapF[k]=f;while(k>0){const p=(k-1)>>1;if(heapF[p]<=heapF[k])break;
    const ti=heapI[p],tf=heapF[p];heapI[p]=heapI[k];heapF[p]=heapF[k];heapI[k]=ti;heapF[k]=tf;k=p;}}
  function hpop(){const r=heapI[0];hn--;if(hn>0){heapI[0]=heapI[hn];heapF[0]=heapF[hn];let k=0;
    for(;;){const l=2*k+1,rr=l+1;let m=k;if(l<hn&&heapF[l]<heapF[m])m=l;if(rr<hn&&heapF[rr]<heapF[m])m=rr;if(m===k)break;
      const ti=heapI[m],tf=heapF[m];heapI[m]=heapI[k];heapF[m]=heapF[k];heapI[k]=ti;heapF[k]=tf;k=m;}}return r;}
  const DIRS=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
  let pathBudget=0;G.pathCalls=0;
  function findPath(sx,sz,tx,tz,grid,maxIt){
    G.pathCalls++;
    const pass=grid||map.pass;
    if(cellZone&&grid&&grid!==wpass&&grid!==map.pass&&!Object.values(SEA).includes(grid)){const tc=cellOf(tx,tz),zc=tc>=0?cellZone[tc]:0;   // a courtyard this army can't enter: head for its gate
      if(zc&&!pass[tc]){const z=G.zones[zc-1],o=wallWorld(z,z.wall.front+z.wall.thick+2.6,0);tx=o.x;tz=o.z;}}
    const s=nearestPassCell(cellOf(sx,sz),pass),t=nearestPassCell(cellOf(tx,tz),pass);
    if(s<0||t<0)return null;
    if(LANDC&&pass!==wpass&&!AMPHS.has(pass)&&LANDC[s]&&LANDC[t]&&LANDC[s]!==LANDC[t]&&!Object.values(SEA).includes(pass))return null;   // different landmasses (swimmers cross)
    const tc=cellCenter(t);const fx=passable(tx,tz,pass)?tx:tc.x,fz=passable(tx,tz,pass)?tz:tc.z;
    if(s===t)return [{x:fx,z:fz}];
    if(los(sx,sz,fx,fz,pass))return [{x:fx,z:fz}];
    curStamp++;hn=0;
    const ti=t%GW,tj=Math.floor(t/GW);
    const H=(c)=>{const dx=Math.abs(c%GW-ti),dz=Math.abs(Math.floor(c/GW)-tj);return Math.max(dx,dz)+0.414*Math.min(dx,dz);};
    stamp[s]=curStamp;gS[s]=0;par[s]=-1;hpush(s,H(s));
    let found=false,iter=0;
    while(hn>0){
      const c=hpop();if(closed[c]===curStamp)continue;closed[c]=curStamp;
      if(c===t){found=true;break;}
      if(++iter>(maxIt||N))break;
      const ci=c%GW,cj=Math.floor(c/GW);
      for(const d of DIRS){
        const ni=ci+d[0],nj=cj+d[1];if(ni<0||nj<0||ni>=GW||nj>=GH)continue;
        const nc=nj*GW+ni;if(!pass[nc]||closed[nc]===curStamp)continue;
        if(d[2]>1&&(!pass[cj*GW+ni]||!pass[nj*GW+ci]))continue;
        const ng=gS[c]+d[2];
        if(stamp[nc]!==curStamp||ng<gS[nc]){stamp[nc]=curStamp;gS[nc]=ng;par[nc]=c;hpush(nc,ng+H(nc)*1.05);}
      }
    }
    if(!found)return null;
    const cells=[];for(let c=t;c!==-1;c=par[c])cells.push(c);cells.reverse();
    const pts=cells.map(cellCenter);pts[pts.length-1]={x:fx,z:fz};
    // string pulling
    const out=[];let cx=sx,cz=sz,i=0;
    while(i<pts.length-1){
      let j=Math.min(pts.length-1,i+48);   // (v26.27) look at most 48 cells ahead: a long detour no longer costs n^3 line-of-sight checks
      while(j>i+1&&!los(cx,cz,pts[j].x,pts[j].z,pass))j--;
      out.push(pts[j]);cx=pts[j].x;cz=pts[j].z;i=j;
    }
    if(!out.length)out.push(pts[pts.length-1]);
    return out;
  }

  // ---- spatial hash ----
  const BS=10,BW=Math.ceil(WORLD_W/BS),BH=Math.ceil(WORLD_H/BS);
  const buckets=Array.from({length:BW*BH},()=>[]);
  const usedB=[];
  function rebuildHash(){
    for(const k of usedB)buckets[k].length=0;usedB.length=0;
    for(const u of G.units){if(!u.alive||u.aboard!=null||u.def.covert)continue;   // troops aboard a VTOL (and covert agents) are out of the world
      const i=Math.max(0,Math.min(BW-1,Math.floor((u.x-X0)/BS))),j=Math.max(0,Math.min(BH-1,Math.floor((u.z-Z0)/BS))),k=j*BW+i,b=buckets[k];
      if(!b.length)usedB.push(k);b.push(u);}
  }
  function query(x,z,r,fn){
    const i0=Math.max(0,Math.floor((x-r-X0)/BS)),i1=Math.min(BW-1,Math.floor((x+r-X0)/BS));
    const j0=Math.max(0,Math.floor((z-r-Z0)/BS)),j1=Math.min(BH-1,Math.floor((z+r-Z0)/BS));
    const r2=r*r;
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const b=buckets[j*BW+i];
      for(let k=0;k<b.length;k++){const u=b[k];const dx=u.x-x,dz=u.z-z;if(dx*dx+dz*dz<=r2&&u.alive)fn(u,dx*dx+dz*dz);}}
  }

  // ---- factions ----
  for(let f=0;f<NF;f++){
    const hu=f<H?humans[f]:null;
    let fd=hu?Object.assign({},PLAYER_FACTION,hu.name?{name:hu.name,short:hu.name}:H>1?{name:'Player '+(f+1),short:'P'+(f+1)}:{}):(aiCfg[f-H].rebel?REBEL_FACTION:aiCfg[f-H].horde?HORDE_FACTION:aiCfg[f-H].name?Object.assign({},AI_POOL[aiCfg[f-H].p%AI_POOL.length],{name:aiCfg[f-H].name,short:aiCfg[f-H].short||aiCfg[f-H].name}):AI_POOL[aiCfg[f-H].p%AI_POOL.length]);
    if(hu&&opts.civ&&opts.civ.pick!=null&&AI_POOL[opts.civ.pick]){const P=AI_POOL[opts.civ.pick];fd=Object.assign({},PLAYER_FACTION,{name:P.name,short:P.short,flag:P.flag,color:P.color,css:P.css,blurb:P.blurb,div:P.div,player:true});}
    const aggro=new Array(NF).fill(0);
    const col=hu?hu.color:aiCfg[f-H].color;   // colour picked on the setup screen
    G.factions.push(Object.assign({},fd,col&&col.css?{css:col.css,color:col.hex}:{},{id:f,team:teamOf[f],money:fd.player?ST.money.player:ST.money.ai,hr:fd.player?ST.manpower:0,aggro,alive:true,
      kills:0,losses:0,lostTo:null,autoGarrison:true,
      diff:fd.player?null:(opts.easyAI?'easy':['easy','normal','hard'].includes(aiCfg[f-H].diff)?aiCfg[f-H].diff:'hard'),
      ai:fd.player?null:{t:ST.aiThink+f*ST.aiThinkStagger,waveT:(ST.aiWave+f*ST.aiWaveStagger)*BALANCE.ai.difficulty[opts.easyAI?'easy':['easy','normal','hard'].includes(aiCfg[f-H].diff)?aiCfg[f-H].diff:'hard'].first,groups:[],qrf:{}}}));
  }
  const F=G.factions;G.FACTIONS=F;G.casCalls={};G.wings={};
  if(RBF>=0){F[RBF].ai=null;F[RBF].money=0;F[RBF].out=true;F[RBF].alive=false;}
  if(HF>=0){F[HF].ai=null;F[HF].money=0;for(const f of F)if(f.id!==HF&&!f.player){f.name='Militia '+(['II','III','IV'][f.id-H]||'');f.short='Militia';f.flag='dawgs';f.div=f.id-H+2;f.ally=true;const c=[[0x7d9a2e,'#b4cf5a'],[0x2e8a62,'#5fc493'],[0x8a8a3a,'#c9c96a']][(f.id-H)%3];f.color=c[0];f.css=c[1];}}
  // tutorial: the AI holds back (no offensives, no missiles) until releaseAI() is called
  G.aiPassive=!!opts.passiveAI;if(G.aiPassive)for(const f of F)if(f.ai)f.ai.waveT=1e9;
  G.releaseAI=()=>{if(!G.aiPassive)return;G.aiPassive=false;for(const f of F)if(f.ai)f.ai.waveT=(opts.easyAI?75:20)+f.id*8;};
  // a city's worth and yield vs a plain town's (BALANCE.cities)
  function zoneMult(z){if(z.type!=='town')return 1;const CB=BALANCE.cities;return z.city?CB.cityMult*CB.townMult:CB.townMult;}
  function zoneValue(z){return ZTYPES[z.type].value*(z.type==='town'&&z.city?BALANCE.cities.cityMult:1);}
  function wallOf(z){return z.type==='town'&&!z.city?BALANCE.walls.townSmall:z.bigWall?BALANCE.walls.townBig:BALANCE.walls[z.type];}
  function hostile(a,b){if(a===b||a==null||b==null)return false;if(G.civ){if(F[a].rebel||F[b].rebel)return true;return civWarOf(a,b);}return F[a].team!==F[b].team;}
  function allied(a,b){if(a==null||b==null)return false;if(F[a].team===F[b].team)return true;return !!G.civ&&civAllyOf(a,b);}
  // =====================================================================
  //  GRAND STRATEGY (v25.23): the nation layer on top of the RTS. Active only with opts.civ. Deterministic, ticks once a
  //  second on SIM time, changes only through commands (civtax, civres, diplo) so lockstep and the autosave replay it.
  //  Everything it does to the battle goes through existing hooks: hostile()/allied() (war and alliances), economy() (income
  //  and manpower multipliers), produce() (production speed), vDmg (morale), canField/canBuild/canPlace (tech locks),
  //  updateZones (capture needs war; unclaimed sites need a Colonist) and checkEnd (victory).
  // =====================================================================
  const CIVB=BALANCE.civ;
  const civClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const CIV_TECH={};for(const t of CIVB.techs)CIV_TECH[t.id]=t;
  const CIV_LOCK={};for(const t of CIVB.techs)for(const k of t.unlock)CIV_LOCK[k]=t.id;   // building / unit / dip:act -> tech
  function civInit(){
    const V=Object.assign({military:true,economic:true,science:true,culture:true,diplomatic:true,hegemony:true},(opts.civ&&opts.civ.victory)||{});
    G.civ={victory:V,nations:[],rel:[],state:[],deals:[],kills:[],offers:[],nextOffer:1,assemblyT:CIVB.victory.assemblyEvery,assembly:null,winner:null,log:[],
      milT:0,ecoT:{},peakZones:new Array(NF).fill(0)};
    for(let f=0;f<NF;f++){const key=F[f].flag,C=CIVB.civs[key]||CIVB.civs.dawgs,P=CIVB.personalities[(F[f].civPers)||C.pers];
      G.civ.nations.push({f,key,pers:(F[f].civPers)||C.pers,bonus:C.bonus||{},tax:F[f].player?CIVB.taxDefault:P.tax,
        m:{happiness:60,loyalty:60,morale:55,order:60,stability:60,culture:0,identity:45,influence:0,prestige:10,science:0,technology:0,innovation:35,
          treasury:0,income:0,expenses:0,trade:0,resources:0,econ:60,strength:0,readiness:50,manpower:0,intel:20,security:60},
        drv:{},res:{cur:null,prog:0,done:{}},sciRate:0,cultRate:0,inflRate:0,culture:0,warSince:{},sanctionedBy:0,riotT:CIVB.riotEvery,flipT:CIVB.flipEvery,
        aiT:CIVB.aiEvery+f*1.7,notes:[],lastInc:0,incHist:[],tributeTo:null,peakStr:0,mob:0,alertM:{},assemblyVotes:0,warns:{}});
      F[f].money=Math.max(F[f].money,CIVB.startMoney);
      G.civ.rel.push(new Array(NF).fill(0));G.civ.state.push(new Array(NF).fill('peace'));G.civ.deals.push(F.map(()=>({})));G.civ.kills.push(new Array(NF).fill(0));}
    // personality distance: like-minded civs start warmer, opposites cooler
    for(let a=0;a<NF;a++)for(let b=0;b<NF;b++)if(a!==b){const pa=G.civ.nations[a].pers,pb=G.civ.nations[b].pers;G.civ.rel[a][b]=pa===pb?10:(pa==='warlord'||pb==='warlord')?-8:0;}
    for(let f=0;f<NF;f++){const n=G.civ.nations[f];if(!F[f].player)civAutoResearch(n);}
    spyInit();
  }
  const civN=f=>G.civ&&G.civ.nations[f];
  const civHas=(f,id)=>{const n=civN(f);return !!(n&&n.res.done[id]);};
  // sum of an effect over a civ's researched techs and its national bonus
  function civEff(f,k){const n=civN(f);if(!n)return 0;let s=n.bonus[k]||0;for(const id in n.res.done){const e=CIV_TECH[id].eff;if(e[k])s+=e[k];}return s;}
  function civLocked(f,key){if(!G.civ||f==null)return null;const t=CIV_LOCK[key];return t&&!civHas(f,t)?CIV_TECH[t]:null;}
  function civWarOf(a,b){return !!(G.civ&&G.civ.state[a][b]==='war');}
  function civAllyOf(a,b){return !!(G.civ&&G.civ.state[a][b]==='ally');}
  // hooks used by the battle
  function civIncK(f){const n=civN(f);if(!n)return 1;const tx=CIVB.taxBase+CIVB.taxK*n.tax;
    return Math.max(.2,tx*(CIVB.incBase+CIVB.incK*n.m.happiness)*(1+civEff(f,'inc'))*(1-CIVB.sanctionK*n.sanctionedBy)*(1-SPB.embargo.incK*(n.embargoedBy||0))*spyMult(f,'inc'));}
  function civManK(f){const n=civN(f);if(!n)return 1;return (CIVB.manBase+CIVB.manK*n.m.happiness)*(1+civEff(f,'man'));}
  function civProdK(f){const n=civN(f);if(!n||f==null)return 1;return (CIVB.prodBase+CIVB.prodK*n.m.order)*(1+civEff(f,'prod'))*spyMult(f,'prod');}
  function civDmgK(f){const n=civN(f);if(!n||f==null)return 1;return (CIVB.dmgBase+CIVB.dmgK*n.m.morale)*(1+civEff(f,'dmg'));}
  function civBuildK(f){return (1+civEff(f,'build'))*spyMult(f,'build');}
  function civNote(f,kind,msg,imp,x,z){const n=civN(f);if(n){n.notes.unshift({t:G.time,kind,msg,imp:!!imp});if(n.notes.length>60)n.notes.length=60;}emit('civ',{f,kind,msg,imp:!!imp,x,z});}
  function civNoteAll(kind,msg,imp){for(let f=0;f<NF;f++)if(!F[f].out)civNote(f,kind,msg,imp);}
  const civAlive=f=>!F[f].out&&G.zones.some(z=>z.owner===f);
  // ---------- metrics: recomputed every second from the battle state; each keeps its drivers for the reports ----------
  function civMetrics(n,dt){const f=n.f,M=n.m,E=CIVB,D={};const zs=G.zones.filter(z=>z.owner===f);
    const cnt={hq:0,town:0,fortress:0,airbase:0,city:0,port:0},fac={};let occ=0;
    for(const z of zs){cnt[z.type]=(cnt[z.type]||0)+1;if(z.type==='town'&&z.city)cnt.city++;if(z.port)cnt.port++;
      if(z.capturedT!=null&&G.time-z.capturedT<E.occupiedT&&z.civFrom!=null&&z.civFrom!==f)occ++;
      for(const p of z.plots)if(p.fac&&p.fac.state==='ready')fac[p.fac.type]=(fac[p.fac.type]||0)+1;
      if(z.hosp)fac.hosp=(fac.hosp||0)+1;}
    const wars=F.filter(g=>g.id!==f&&!g.out&&civWarOf(f,g.id)).map(g=>g.id);
    let warMin=0;for(const g of wars)warMin=Math.max(warMin,(G.time-(n.warSince[g]||G.time))/60);
    // happiness
    const am=Math.min(E.amenityCap,(fac.market||0)*E.amenity.market+(fac.hosp||0)*E.amenity.hosp+cnt.city*E.amenity.city),wea=Math.min(E.wearinessCap,warMin*E.weariness),taxH=-(n.tax-.2)*E.taxHappy;
    D.happiness=[['Base',E.happyBase],['Taxes',taxH],['Amenities',am],[wars.length?'War weariness':'At peace',wars.length?-wea:E.peaceBonus],
      ['Treasury in debt',F[f].money<0?-E.deficit:0],['Sanctions',-E.sanctioned*n.sanctionedBy],['Occupied bases',-E.occupied*occ],['Technology',civEff(f,'happy')],['Identity',(M.identity-50)*.1]];
    // loyalty
    let foreign=0;for(const g of F)if(g.id!==f&&!g.out)foreign=Math.max(foreign,civInflOver(g.id,f));
    D.loyalty=[['Base',38],['Happiness',M.happiness*.3],['National identity',M.identity*.25],['Foreign influence',-foreign*.25],['Occupied bases',-occ*4],['Technology & bonus',civEff(f,'loyal')]];
    // morale
    const kb=civBattleBalance(f);
    D.morale=[['Base',50],['Happiness',(M.happiness-50)*.3],['Battles (last minutes)',kb],['War weariness',-wea*.4],['Technology & bonus',civEff(f,'morale')]];
    // public order
    let gf=0,gc=0;for(const z of zs){gc+=garrisonCap(z);gf+=Math.min(garrisonCap(z),z.garN||0);}
    D.order=[['Base',30],['Happiness',M.happiness*.45],['Garrisons',gc?gf/gc*16:0],['Technology & bonus',civEff(f,'order')],['Occupied bases',-occ*3]];
    // security: hostile troops inside your rings, minus your defences
    let thr=0,defs=0;for(const z of zs){thr+=z.contested?6:0;defs+=(z.defN||0);}
    D.security=[['Base',60],['Defences',Math.min(20,defs*1.5)],['Enemy troops in your bases',-Math.min(40,thr)],['Wars',-wars.length*4],['Technology & bonus',civEff(f,'sec')]];
    D.stability=[['Happiness',M.happiness*.3],['Loyalty',M.loyalty*.25],['Public order',M.order*.25],['Security',M.security*.2]];
    // culture
    const cultK=1+civEff(f,'cult'),cr=(cnt.hq*E.cult.hq+(cnt.town-cnt.city)*E.cult.town+cnt.city*E.cityCult+cnt.fortress*E.cult.fortress+cnt.airbase*E.cult.airbase+(fac.market||0)*E.marketCult)*cultK*(wars.length?.8:1);
    n.cultRate=cr;n.culture+=cr*dt;
    D.identity=[['Base',40],['Loyalty',M.loyalty*.2],['Culture rate',Math.min(15,cr*2)],['Technology & bonus',civEff(f,'identity')]];
    n.inflRate=cr*(1+civEff(f,'infl'));
    const techN=Object.keys(n.res.done).length;
    D.prestige=[['Technologies',techN*1.2],['Territory',zs.length*1.2],['Treaties',civTreatyCount(f)*2],['Battles',Math.max(-10,Math.min(15,kb*.6))],['Bonus',civEff(f,'prestige')]];
    // science
    const sr=(E.sciBase+cnt.hq*E.sci.hq+(cnt.town-cnt.city)*E.sci.town+cnt.city*E.citySci+cnt.fortress*E.sci.fortress+cnt.airbase*E.sci.airbase)*(1+civEff(f,'sci'));
    D.innovation=[['Base',30],['Stability',M.stability*.25],['Technology & bonus',civEff(f,'inno')],['Research done',techN*.6]];
    n.sciRate=spyMult(f,'sci')*sr*(1-E.innoK+E.innoK*M.innovation/50*.5+E.innoK*.5)*(1-E.stabK+E.stabK*M.stability/60);
    // economy
    let upk=0;for(const u of G.units)if(u.alive&&u.f===f&&!u.def.static&&!u.def.struct&&!u.def.rail)upk+=u.def.cost;
    let blds=0;for(const k in fac)if(k!=='hosp')blds+=fac[k];
    const expense=(upk*E.unitUpkeep+blds*E.buildUpkeep)*(1+civEff(f,'upkeep'));
    let tr=0;for(let g=0;g<NF;g++)if(g!==f&&G.civ.deals[f][g].trade)tr+=E.tradeInc*(1+cnt.port*E.portTrade*4);tr*=(1+civEff(f,'trade'));if(n.embargoedBy)tr*=SPB.embargo.tradeK;
    n.expense=expense;n.tradeInc=tr;
    const inc=(F[f].income||0)/BALANCE.economy.incomeDiv;
    M.treasury=F[f].money;M.income=Math.round((inc+tr)*60);M.expenses=Math.round(expense*60);M.trade=Math.round(tr*60);
    M.resources=cnt.fortress*3+cnt.airbase*3+cnt.port*2+cnt.town+cnt.city*2+cnt.hq*2;
    D.econ=[['Base',50],['Surplus',civClamp((inc+tr-expense)/Math.max(.5,inc+tr)*40,-30,30)],['Debt',F[f].money<0?-20:0],['Trade deals',Math.min(12,tr*8)],['Sanctions',-n.sanctionedBy*6]];
    // military
    let str=0;for(const u of G.units)if(u.alive&&u.f===f&&!u.def.static&&!u.def.rail&&!u.def.colonist&&!u.def.covert)str+=u.def.cost;
    M.strength=Math.round(str/100);M.manpower=Math.round(F[f].hr);
    D.readiness=[['Garrisons',gc?gf/gc*45:0],['Drill',zs.length?zs.reduce((s,z)=>s+(z.drill||1),0)/zs.length*10:0],['Morale',M.morale*.25],['Manpower',Math.min(10,F[f].hr/20)]];
    let radars=0;for(const z of zs)for(const p of z.plots)if(p.fac&&p.fac.type==='radar'&&p.fac.state==='ready')radars++;
    let emb=0;for(let g=0;g<NF;g++)if(g!==f&&(G.civ.deals[f][g].trade||G.civ.deals[f][g].borders||G.civ.state[f][g]!=='peace'&&G.civ.state[f][g]!=='war'))emb++;
    D.intel=[['Base',15],['Radar Stations',Math.min(30,radars*10)],['Embassies (treaties and deals)',emb*5],['Technology & bonus',civEff(f,'intel')]];
    // move each metric toward its target
    spyMods(n,D);   // temporary effects of covert operations and hybrid warfare
    const sum=k=>D[k].reduce((s,x)=>s+x[1],0);
    for(const k of ['happiness','loyalty','morale','order','security','identity','innovation','econ','readiness','intel']){const t=civClamp(sum(k),0,100);M[k]=isFinite(M[k])?M[k]+(t-M[k])*Math.min(1,E.ease*dt*(k==='morale'?2:1)):t;}
    M.stability+=(civClamp(sum('stability'),0,100)-M.stability)*Math.min(1,E.ease*dt);
    M.prestige+=(civClamp(sum('prestige'),0,100)-M.prestige)*Math.min(1,E.ease*dt*.5);
    M.culture=Math.round(n.culture);M.influence=Math.round(n.inflRate*10)/10;M.science=Math.round(n.sciRate*10)/10;M.technology=techN;
    n.drv=D;n.zones=zs.length;n.wars=wars;n.str=str;n.peakStr=Math.max(n.peakStr*.999,str);
    G.civ.peakZones[f]=Math.max(G.civ.peakZones[f],zs.length);
    // money: upkeep comes off the treasury (the income side is in economy())
    F[f].money+=(tr-expense)*dt;
    if(n.tributeTo!=null&&!F[n.tributeTo].out){const pay=inc*.2*dt;F[f].money-=pay;F[n.tributeTo].money+=pay;}
  }
  // cultural influence of civ g over civ f: how much of g's culture reaches f (neighbours more), against f's identity
  function civInflOver(g,f){const ng=civN(g),nf=civN(f);if(!ng||!nf)return 0;const near=civNeighbours(g,f)?1:.4;
    const open=G.civ.deals[g][f].borders||G.civ.deals[g][f].trade?1.25:1;return civClamp(ng.inflRate*near*open/(Math.max(.5,nf.cultRate))*20,0,100);}
  function civNeighbours(a,b){const R=CIVB.borderR;for(const z of G.zones){if(z.owner!==a)continue;for(const q of G.zones)if(q.owner===b&&Math.hypot(z.x-q.x,z.z-q.z)<R)return true;}return false;}
  function civTreatyCount(f){let n=0;for(let g=0;g<NF;g++){if(g===f)continue;const s=G.civ.state[f][g];if(s==='nap'||s==='def'||s==='ally')n++;const d=G.civ.deals[f][g];if(d.trade)n++;if(d.borders)n++;}return n;}
  // battle results: recent kills minus losses (by value), from the death events below
  function civBattleBalance(f){const n=civN(f);return civClamp(((n.kv||0)-(n.lv||0))/150,-20,20);}
  function civOnDeath(u,k){if(!G.civ||!u||u.f==null)return;const v=u.def.cost||0;const nl=civN(u.f);if(nl)nl.lv=(nl.lv||0)+v;
    if(k!=null&&k!==u.f){const nk=civN(k);if(nk)nk.kv=(nk.kv||0)+v;G.civ.kills[u.f][k]+=1;G.civ.kills[k][u.f]+=1;}}
  // ---------- research ----------
  function civTechCost(t){return CIVB.tierCost[t.t-1]*CIVB.techCost*(t.costK||1);}
  function civCanResearch(f,id){const t=CIV_TECH[id],n=civN(f);if(!t||!n)return 'Unknown technology.';if(n.res.done[id])return 'Already researched.';
    const prev=CIVB.techs.find(q=>q.cat===t.cat&&q.t===t.t-1);if(prev&&!n.res.done[prev.id])return `Needs ${prev.name} first.`;
    if(id===CIVB.victory.sciTech&&Object.keys(n.res.done).length<CIVB.arkNeeds)return `Needs ${CIVB.arkNeeds} other technologies first.`;return null;}
  function civAutoResearch(n){const P=CIVB.personalities[n.pers];
    for(const cat of P.res){const t=CIVB.techs.filter(q=>q.cat===cat).sort((a,b)=>a.t-b.t).find(q=>!civCanResearch(n.f,q.id));if(t&&rnd()<.75){n.res.cur=t.id;return;}}
    const any=CIVB.techs.filter(q=>!civCanResearch(n.f,q.id)).sort((a,b)=>a.t-b.t)[0];n.res.cur=any?any.id:null;}
  function civResearchTick(n,dt){if(!n.res.cur){if(!F[n.f].player){civAutoResearch(n);return;}
      // a human with nothing chosen banks science (it goes into the next pick) and is reminded now and then
      n.res.prog=Math.min(n.res.prog+n.sciRate*dt,CIVB.tierCost[0]*2);
      if(!(n.res.nagT>G.time)&&CIVB.techs.some(q=>!civCanResearch(n.f,q.id))){n.res.nagT=G.time+90;civNote(n.f,'tech','Your scientists are idle: choose a research project in the Nation screen (Shift+N). Science is banked meanwhile.',true);}
      return;}
    const t=CIV_TECH[n.res.cur];n.res.prog+=n.sciRate*dt;
    if(n.res.prog>=civTechCost(t)){n.res.prog=0;n.res.done[t.id]=G.time;n.res.cur=null;
      civNote(n.f,'tech',`Breakthrough: ${t.name}. ${t.desc}`,true);
      if(t.id===CIVB.victory.sciTech)civWin(n.f,'science',`${F[n.f].name} launched the Orbital Ark: a Scientific Victory.`);
      if(!F[n.f].player)civAutoResearch(n);}}
  // ---------- diplomacy ----------
  function civSetState(a,b,s){G.civ.state[a][b]=s;G.civ.state[b][a]=s;}
  function civRelAdd(a,b,v){const r=G.civ.rel;r[a][b]=civClamp(r[a][b]+v,-100,100);}
  function civRelBoth(a,b,v){civRelAdd(a,b,v);civRelAdd(b,a,v);}
  // (v25.29) what a's attitude toward b is drifting toward, as labelled parts (the diplomacy page lists them; the sum is the target)
  function civRelParts(a,b){const R=CIVB.rel,s=G.civ.state[a][b],d=G.civ.deals[a][b],o=[];
    if(G.civ.spy&&G.civ.spy.guar[b][a])o.push(['Your guarantee protects them',SPB.guar.relBonus]);if(d.embargo||G.civ.deals[b][a].embargo)o.push(['Embargo',SPB.embargo.rel]);
    const nb=civNeighbours(a,b),pa0=civN(a).pers,pb0=civN(b).pers;
    if(nb)o.push(['Shared border',R.border*(1+R.landK*(G.civ.landK||0))]);
    if(pa0==='warlord')o.push(['Warlike government',R.warlord]);else if(pa0==='zealot'&&pb0!=='zealot')o.push(['Zealots distrust other faiths',R.zealot]);
    if(nb&&(pa0==='warlord'||pa0==='zealot')&&civN(a).str>civN(b).str*1.3)o.push(['Covets your land',R.covet]);
    if(d.trade)o.push(['Trade agreement',R.trade]);
    if(d.borders)o.push(['Open borders',R.borders]);
    if(d.partner)o.push(['Strategic partnership',R.partner]);
    if(s==='nap')o.push(['Non-aggression pact',R.nap]);
    if(s==='def')o.push(['Mutual defence',R.def]);
    if(s==='ally')o.push(['Alliance',R.ally]);
    if(s==='war')o.push(['At war',R.war]);
    if(G.civ.deals[b][a].rival||d.rival)o.push(['Rivalry',R.rival]);
    if(G.civ.deals[b][a].sanction)o.push(['Your sanctions',R.sanction]);
    if(civN(a).tributeTo===b||civN(b).tributeTo===a)o.push(['Tribute',R.tribute]);
    const kl=Math.min(30,G.civ.kills[a][b]*CIVB.killRel);if(kl>0)o.push(['Blood spilled between you',-kl]);
    if(civN(a).pers===civN(b).pers)o.push(['Like-minded government',8]);
    return o;}
  function civRelTarget(a,b){let t=0;for(const p of civRelParts(a,b))t+=p[1];return civClamp(t,-100,100);}
  function civDeclareWar(a,b,quiet){if(civWarOf(a,b))return;const was=G.civ.state[a][b];
    if(was==='nap'||was==='def'||was==='ally'){civN(a).m.prestige-=CIVB.breakPrestige;for(let g=0;g<NF;g++)if(g!==a&&g!==b)civRelAdd(g,a,-10);}
    civSetState(a,b,'war');G.civ.deals[a][b]={};G.civ.deals[b][a]={};civRelBoth(a,b,-30);civN(a).warSince[b]=civN(b).warSince[a]=G.time;
    for(const fac of [F[a],F[b]])if(fac.aggro)fac.aggro[fac.id===a?b:a]+=40;
    civNoteAll('war',`${F[a].name} declared war on ${F[b].name}${was==='nap'||was==='def'||was==='ally'?' (breaking their treaty)':''}.`,true);
    if(quiet)return;
    // treaties pull others in: defence pacts and alliances of the victim; the attacker's allies
    for(let g=0;g<NF;g++){if(g===a||g===b||F[g].out)continue;
      if((G.civ.state[b][g]==='def'||G.civ.state[b][g]==='ally'||civN(g).tributeTo===b)&&!civWarOf(g,a)){civNoteAll('war',`${F[g].name} honours its treaty with ${F[b].name}.`,false);civDeclareWar(g,a,true);}
      else if((G.civ.state[a][g]==='ally'||civN(g).tributeTo===a)&&!civWarOf(g,b)&&G.civ.state[g][b]!=='def'&&G.civ.state[g][b]!=='ally'){civDeclareWar(g,b,true);}}}
  function civMakePeace(a,b){if(!civWarOf(a,b))return;civSetState(a,b,'peace');civRelBoth(a,b,15);G.civ.kills[a][b]*=.4;G.civ.kills[b][a]*=.4;
    civNoteAll('peace',`${F[a].name} and ${F[b].name} signed a peace treaty.`,true);}
  function civGive(a,b,z){if(!z||z.owner!==a)return;z.civFrom=a;captureZone(z,b);civNoteAll('land',`${F[a].name} handed ${z.name} to ${F[b].name}.`,true);}
  // how much the AI of civ `to` wants to say yes (positive = yes), and why
  function civWants(to,from,act,arg){const n=civN(to),P=CIVB.personalities[n.pers],r=G.civ.rel[to][from];const ms=civN(from).str||1,ts=n.str||1;
    let s=r+P.accept-(CIVB.accept[act]||0),why='';
    if(F[to].player)return {s:0,why:''};
    if(act==='trade'||act==='partner')s+=(P.trade-1)*30;
    if(act==='peace'){const ratio=ts/ms,lost=1-n.zones/Math.max(1,G.civ.peakZones[to]);s=(ratio<CIVB.peaceRatio?40:-10)+lost*60+((G.time-(n.warSince[from]||G.time))>CIVB.weary?30:0)-(ratio>1.4?40:0);why=s>0?'tired of the war':'still thinks it can win';}
    else if(act==='surrender'){s=50;why='accepts your surrender';}
    else if(act==='demand'){const ratio=ts/ms;s=(ratio<.5?30:-40)+(civWarOf(to,from)&&n.zones<G.civ.peakZones[to]*.6?30:0)+r*.3;why=s>0?'cannot afford to refuse':'refuses to give up its land';}
    else if(act==='def'||act==='ally'){let common=0;for(let g=0;g<NF;g++)if(g!==to&&g!==from&&(civWarOf(to,g)||G.civ.rel[to][g]<-30)&&(civWarOf(from,g)||G.civ.rel[from][g]<-30))common++;s+=common*20;}
    else if(act==='assist'){const tg=arg|0;s+=(civWarOf(to,tg)?40:0)+(G.civ.rel[to][tg]<-20?20:-20)-(ts<civN(tg).str?30:0);}
    else if(act==='exchange'){const g=arg||{},give=(g.gm||0)+(g.gh||0)*3,get=(g.rm||0)+(g.rh||0)*3;s+=(give-get)/40+(F[to].money<200&&g.gm?20:0);}
    if(civWarOf(to,from)&&act!=='peace'&&act!=='surrender'&&act!=='demand')s=-99;
    if(!why)why=s>0?'agrees':'declines';return {s,why};}
  const CIV_PROPOSE=['nap','def','ally','trade','borders','exchange','assist','peace','demand','surrender','partner'];
  // a proposal: to an AI it is answered at once; to a human it waits for an answer (an offer in G.civ.offers)
  function civAsk(from,to,act,arg){const n=civN(from),k=to+':'+act,T=F[to].player?CIVB.reaskHuman:CIVB.reask;n.askT=n.askT||{};
    if(G.time-(n.askT[k]==null?-1e9:n.askT[k])<T)return null;n.askT[k]=G.time;return civPropose(from,to,act,arg);}
  function civPropose(from,to,act,arg){
    if(from===to||F[to].out||F[from].out)return {ok:false,err:'No such civilization.'};
    const lockT=civLocked(from,'dip:'+act);if(lockT)return {ok:false,err:`Needs ${lockT.name}.`};
    const s=G.civ.state[from][to],d=G.civ.deals[from][to];
    if(act==='peace'&&s!=='war')return {ok:false,err:'You are not at war.'};
    if((act==='nap'||act==='def'||act==='ally'||act==='trade'||act==='borders'||act==='partner'||act==='exchange'||act==='assist')&&s==='war')return {ok:false,err:'You are at war: make peace first.'};
    if(act==='nap'&&s!=='peace')return {ok:false,err:'You already have a treaty.'};
    if(act==='def'&&(s==='def'||s==='ally'))return {ok:false,err:'You already have this treaty or a stronger one.'};
    if(act==='ally'&&s==='ally')return {ok:false,err:'Already allies.'};
    if((act==='trade'&&d.trade)||(act==='borders'&&d.borders)||(act==='partner'&&d.partner))return {ok:false,err:'Already agreed.'};
    if(act==='demand'){const z=G.zones[arg|0];if(!z||z.owner!==to||z.type==='hq')return {ok:false,err:'Pick one of their bases (not their capital).'};}
    if(act==='assist'){const tg=arg|0;if(!F[tg]||tg===to||tg===from||!civWarOf(from,tg))return {ok:false,err:'Ask for help against a civilization you are at war with.'};}
    if(act==='exchange'){if(!arg||typeof arg!=='object')return {ok:false,err:'Nothing to exchange.'};const g=arg;for(const k of ['gm','gh','rm','rh'])g[k]=Math.max(0,Math.min(1e5,Math.floor(+g[k]||0)));
      if(!(g.gm+g.gh+g.rm+g.rh))return {ok:false,err:'Nothing to exchange.'};if(g.gm>F[from].money||g.gh>F[from].hr)return {ok:false,err:'You cannot pay that much.'};}
    if(F[to].player&&G.civ.offers.some(o=>o.from===from&&o.to===to&&o.act===act))return {ok:false,err:'That proposal is already waiting for an answer.'};
    if(F[to].player&&!F[from].player){const id=G.civ.nextOffer++;G.civ.offers.push({id,from,to,act,arg,t:G.time});civNote(to,'offer',`${F[from].name} proposes: ${civActName(act,arg)}.`,true);return {ok:true,pending:true};}
    if(F[to].player&&F[from].player){const id=G.civ.nextOffer++;G.civ.offers.push({id,from,to,act,arg,t:G.time});civNote(to,'offer',`${F[from].name} proposes: ${civActName(act,arg)}.`,true);return {ok:true,pending:true};}
    const w=civWants(to,from,act,arg);
    if(w.s>0){civAgree(from,to,act,arg);return {ok:true,yes:true,why:w.why};}
    civRelAdd(from,to,-1);civNote(from,'dip',`${F[to].name} rejected your proposal (${civActName(act,arg)}): it ${w.why}.`,F[from].player);return {ok:true,yes:false,why:w.why};}
  function civActName(act,arg){return {nap:'a non-aggression pact',def:'a mutual defence treaty',ally:'an alliance',trade:'a trade agreement',borders:'open borders',exchange:'a resource exchange',
    assist:`military help against ${F[arg|0]?F[arg|0].name:'an enemy'}`,peace:'a peace treaty',demand:`handing over ${G.zones[arg|0]?G.zones[arg|0].name:'a base'}`,surrender:'surrender (becoming a tributary)',partner:'a strategic partnership'}[act]||act;}
  function civAgree(a,b,act,arg){const D=G.civ.deals;
    G.civ.offers=G.civ.offers.filter(o=>!(o.act===act&&(o.from===a&&o.to===b||o.from===b&&o.to===a)));   // the same offer the other way is settled too
    if(act==='nap'){civSetState(a,b,'nap');civRelBoth(a,b,6);}
    else if(act==='def'){civSetState(a,b,'def');civRelBoth(a,b,10);}
    else if(act==='ally'){civSetState(a,b,'ally');civRelBoth(a,b,15);for(let g=0;g<NF;g++)if(civWarOf(a,g)&&!civWarOf(b,g)&&g!==b)civDeclareWar(b,g,true);}
    else if(act==='trade'){D[a][b].trade=D[b][a].trade=true;civRelBoth(a,b,6);}
    else if(act==='borders'){D[a][b].borders=D[b][a].borders=true;civRelBoth(a,b,4);}
    else if(act==='partner'){D[a][b].partner=D[b][a].partner=true;D[a][b].trade=D[b][a].trade=true;D[a][b].borders=D[b][a].borders=true;civRelBoth(a,b,12);}
    else if(act==='exchange'){const g=arg||{};const pay=(x,y,m,h)=>{m=Math.min(m||0,Math.max(0,F[x].money));h=Math.min(h||0,Math.max(0,F[x].hr));F[x].money-=m;F[y].money+=m;F[x].hr-=h;F[y].hr+=h;};pay(a,b,g.gm,g.gh);pay(b,a,g.rm,g.rh);civRelBoth(a,b,3);}
    else if(act==='assist'){const tg=arg|0;if(!civWarOf(b,tg))civDeclareWar(b,tg,true);civRelBoth(a,b,6);civN(b).assist={to:a,tg,until:G.time+300};}
    else if(act==='peace')civMakePeace(a,b);
    else if(act==='demand'){civGive(b,a,G.zones[arg|0]);civRelAdd(b,a,-20);if(civWarOf(a,b))civMakePeace(a,b);}
    else if(act==='surrender'){civMakePeace(a,b);civN(a).tributeTo=b;civSetState(a,b,'nap');civNoteAll('vassal',`${F[a].name} surrendered and is now a tributary of ${F[b].name}.`,true);}
    if(act!=='surrender'&&act!=='demand')civNoteAll('dip',`${F[a].name} and ${F[b].name}: ${civActName(act,arg)} agreed.`,F[a].player||F[b].player);}
  // unilateral acts
  function civAct(f,act,to,arg){if(to==null||!F[to]||to===f||F[to].out)return {ok:false,err:'No such civilization.'};const D=G.civ.deals;
    if(CIV_PROPOSE.includes(act))return civPropose(f,to,act,arg);
    if(act==='war'){if(civWarOf(f,to))return {ok:false,err:'Already at war.'};if(civN(f).tributeTo===to)return {ok:false,err:'A tributary cannot attack its overlord.'};civDeclareWar(f,to);return {ok:true};}
    if(act==='warn'){civRelAdd(to,f,CIVB.warnRel);civN(to).warns[f]=G.time;civNote(to,'dip',`${F[f].name} issued a diplomatic warning to you.`,F[to].player);civNote(f,'dip',`You warned ${F[to].name}.`,false);return {ok:true};}
    if(act==='sanction'){const on=!D[f][to].sanction;D[f][to].sanction=on;civN(to).sanctionedBy+=on?1:-1;if(on){D[f][to].trade=D[to][f].trade=false;civRelAdd(to,f,-15);}
      civNoteAll('dip',`${F[f].name} ${on?'imposed':'lifted'} economic sanctions on ${F[to].name}.`,F[to].player||F[f].player);return {ok:true};}
    if(act==='rival'){const on=!D[f][to].rival;D[f][to].rival=on;if(on)civRelBoth(f,to,CIVB.rivalRel);civNoteAll('dip',`${F[f].name} ${on?'declared':'ended'} a rivalry with ${F[to].name}.`,F[to].player||F[f].player);return {ok:true};}
    if(act==='cancel'){const k=arg;if(k==='trade'||k==='borders'||k==='partner'){D[f][to][k]=D[to][f][k]=false;civRelBoth(f,to,-6);}
      else if(G.civ.state[f][to]===k){civSetState(f,to,'peace');civRelBoth(f,to,-10);}else return {ok:false,err:'No such treaty.'};
      civNoteAll('dip',`${F[f].name} cancelled ${civActName(k)} with ${F[to].name}.`,F[to].player||F[f].player);return {ok:true};}
    if(act==='answer'){const o=G.civ.offers.find(q=>q.id===arg.id&&q.to===f);if(!o)return {ok:false,err:'That offer has expired.'};G.civ.offers=G.civ.offers.filter(q=>q!==o);
      if(arg.yes)civAgree(o.from,o.to,o.act,o.arg);else{civRelAdd(o.from,f,-3);civNote(o.from,'dip',`${F[f].name} declined ${civActName(o.act,o.arg)}.`,F[o.from].player);}return {ok:true};}
    return {ok:false,err:'Unknown action.'};}
  // ---------- settlements: Colonists found unclaimed sites ----------
  function civSettleTick(dt){for(const u of G.units){if(!u.alive||!u.def.colonist)continue;let z=null;
      for(const q of G.zones)if(q.wild&&q.owner===null&&Math.hypot(q.x-u.x,q.z-u.z)<q.r){z=q;break;}
      if(!z){u.settleT=0;continue;}
      let blocked=false;query(z.x,z.z,z.r,o=>{if(o.alive&&hostile(o.f,u.f)&&!o.def.air&&!o.def.static)blocked=true;});if(blocked)continue;
      u.settleT=(u.settleT||0)+dt;if(u.settleT<CIVB.settleT)continue;
      z.wild=false;z.growUntil=G.time+CIVB.growT;captureZone(z,u.f);u.alive=false;emit('settled',u,z);
      civNoteAll('land',`${F[u.f].name} founded ${z.name}.`,F[u.f].player);}}
  // ---------- unrest, riots and cultural defection ----------
  function civUnrest(n,dt){const f=n.f,zs=G.zones.filter(z=>z.owner===f);if(!zs.length)return;
    if(n.m.order<CIVB.riotAt){n.riotT-=dt;if(n.riotT<=0){n.riotT=CIVB.riotEvery;const z=zs[Math.floor(rnd()*zs.length)];z.threatT=G.time+CIVB.riotT;F[f].money-=CIVB.riotCost;
      civNote(f,'unrest',`Riots in ${z.name}: production stops there for ${CIVB.riotT} s and repairs cost $${CIVB.riotCost}.`,true,z.x,z.z);}}
    if(n.m.loyalty<CIVB.flipAt){n.flipT-=dt;if(n.flipT<=0){n.flipT=CIVB.flipEvery;let best=null,bi=0;for(const g of F)if(g.id!==f&&!g.out&&!civWarOf(f,g.id)){const v=civInflOver(g.id,f);if(v>bi){bi=v;best=g.id;}}
      if(best!=null&&bi>n.m.identity*.6&&rnd()<CIVB.flipChance){let cz=null,cd=1e9;for(const z of zs){if(z.type==='hq')continue;let d=1e9;for(const q of G.zones)if(q.owner===best)d=Math.min(d,Math.hypot(q.x-z.x,q.z-z.z));if(d<cd){cd=d;cz=z;}}
        if(cz){cz.civFrom=f;captureZone(cz,best);civNoteAll('land',`${cz.name} rose up and joined ${F[best].name}: ${F[f].name}'s people had lost faith (loyalty ${Math.round(n.m.loyalty)}).`,true);}}}}}
  // ---------- trespass: troops in a civ's territory without open borders (at peace) sour relations ----------
  function civTrespass(dt){for(let a=0;a<NF;a++){if(F[a].out)continue;const cnt=new Array(NF).fill(0);
      for(const u of G.units){if(!u.alive||u.f===a||u.def.air||u.def.static||u.def.colonist||u.def.covert||u.def.rail||u.f==null||F[u.f].rebel)continue;const b=u.f;if(G.civ.state[a][b]==='war'||G.civ.state[a][b]==='ally'||G.civ.deals[a][b].borders)continue;
        for(const z of G.zones)if(z.owner===a&&Math.hypot(z.x-u.x,z.z-u.z)<z.r+12){cnt[b]++;break;}}
      for(let b=0;b<NF;b++)if(cnt[b]){civRelAdd(a,b,-CIVB.trespass*Math.min(10,cnt[b])*dt);const k='tr'+b;const n=civN(a);
        if(G.time-(n.alertM[k]||-1e9)>CIVB.trespassMsg){n.alertM[k]=G.time;civNote(a,'border',`${cnt[b]} of ${F[b].name}'s troops are inside your territory without open borders.`,F[a].player);
          if(!F[a].player&&F[b].player)civNote(b,'dip',`${F[a].name} protests: your troops are in its territory without open borders. Relations are falling.`,true);}}}}
  // ---------- relations drift ----------
  function civRelTick(dt){const k=CIVB.relDrift*dt;for(let a=0;a<NF;a++)for(let b=0;b<NF;b++){if(a===b)continue;const t=civRelTarget(a,b),r=G.civ.rel[a][b];
      const sp=k*(1+civEff(b,'diplo'));G.civ.rel[a][b]=r+Math.max(-sp,Math.min(sp,t-r));}
    for(let a=0;a<NF;a++)for(let b=0;b<NF;b++)G.civ.kills[a][b]*=Math.pow(CIVB.killDecay,dt);}
  // ---------- the AI's statecraft (its armies are run by aiThink, which only attacks civs it is at war with) ----------
  function civAI(n,dt){const f=n.f,fac=F[f];n.aiT-=dt;if(n.aiT>0)return;n.aiT=CIVB.aiEvery;const P=CIVB.personalities[n.pers];
    // tax
    if(n.m.happiness<38&&n.tax>.1)n.tax=Math.round((n.tax-.05)*100)/100;else if(fac.money<0&&n.tax<.4)n.tax=Math.round((n.tax+.05)*100)/100;else if(n.m.happiness>65&&n.tax<P.tax+.05)n.tax=Math.round((n.tax+.05)*100)/100;
    // colonists: found settlements on the free sites nearest its land
    const wild=G.zones.filter(z=>z.wild&&z.owner===null);const mine=G.units.filter(u=>u.alive&&u.f===f&&u.def.colonist);
    for(const u of mine)if(u.mode==='idle'&&!u.settleT){let best=null,bd=1e9;for(const z of wild){if(mine.some(o=>o!==u&&o.civGoal===z.id))continue;
        let d=1e9;for(const q of G.zones)if(q.owner===f)d=Math.min(d,Math.hypot(q.x-z.x,q.z-z.z));if(d<bd){bd=d;best=z;}}
      if(best){u.civGoal=best.id;orderMove([u],best.x,best.z,false);}}
    if(wild.length&&mine.length<Math.min(CIVB.colonists*P.expand,wild.length)&&fac.money>CIVB.colonistCost+150){const hq=G.zones.find(z=>z.owner===f&&(z.type==='hq'||z.type==='town'));if(hq&&!canRecruit(f,'colonist',hq.id))recruit(f,'colonist',hq.id);}
    // diplomacy with each rival
    const others=F.filter(g=>g.id!==f&&!g.out&&civAlive(g.id));
    for(const g of others){const b=g.id,r=G.civ.rel[f][b],s=G.civ.state[f][b],ratio=(n.str+1)/(civN(b).str+1);
      if(s==='war'){
        const lost=1-n.zones/Math.max(1,G.civ.peakZones[f]);
        if(lost>1-CIVB.surrenderShare&&ratio<.5){civAsk(f,b,'surrender');continue;}
        if((ratio<CIVB.peaceRatio||G.time-(n.warSince[b]||0)>CIVB.weary*P.war)&&rnd()<.4){civAsk(f,b,'peace');continue;}
        if(ratio>2&&rnd()<.15){const z=G.zones.filter(q=>q.owner===b&&q.type!=='hq').sort((p,q)=>zoneValue(q)-zoneValue(p))[0];if(z)civAsk(f,b,'demand',z.id);}
        continue;}
      // war: strong against a disliked neighbour, if not bound by treaty
      if(s==='peace'||s==='nap'&&P.war>1.3){if(r<CIVB.warRelAt/P.war&&ratio>CIVB.warRatio/P.war&&civNeighbours(f,b)&&n.wars.length<1+(P.war>1.2?1:0)&&G.time>240&&rnd()<.35){civDeclareWar(f,b);continue;}}
      // friendlier steps
      if(rnd()<.25){const D=G.civ.deals[f][b];
        if(!D.trade&&r>-5&&P.trade>=.9)civAsk(f,b,'trade');
        else if(s==='peace'&&r>5)civAsk(f,b,'nap');
        else if(!D.borders&&r>15)civAsk(f,b,'borders');
        else if(s==='nap'&&r>30&&!civLocked(f,'dip:def'))civAsk(f,b,'def');
        else if((s==='def'||s==='nap')&&r>50&&!civLocked(f,'dip:ally'))civAsk(f,b,'ally');}
      // hostile signals
      if(r<-35&&rnd()<.08&&!G.civ.deals[f][b].rival)civAct(f,'rival',b);
      if(r<-45&&P.trade<1&&rnd()<.05&&!G.civ.deals[f][b].sanction)civAct(f,'sanction',b);}
    // mobilisation notice: a rival's army grew fast
    const prev=n.lastStr||n.str;if(n.str>prev*1.3&&n.str-prev>1500)for(const g of others)if(G.civ.rel[g.id][f]<0)civNote(g.id,'mil',`Intelligence: ${fac.name} is mobilising (army up ${Math.round((n.str/prev-1)*100)}%).`,true);
    n.lastStr=n.str;}
  // ---------- World Assembly and victory ----------
  function civAssembly(){const vs=new Array(NF).fill(0),L=F.filter(g=>!g.out&&civAlive(g.id));
    for(const g of L){let best=null,br=-1e9;for(const h of L){if(h.id===g.id)continue;const r=G.civ.rel[g.id][h.id]+(civN(h.id).m.prestige*.3)+(civN(g.id).tributeTo===h.id?60:0);if(r>br){br=r;best=h.id;}}
      if(best!=null)vs[best]+=civHas(g.id,'assembly')?2:1;}
    let w=0;for(let f=1;f<NF;f++)if(vs[f]>vs[w])w=f;const tot=vs.reduce((a,b)=>a+b,0);
    G.civ.assembly={t:G.time,votes:vs,winner:w,share:tot?vs[w]/tot:0};
    civNoteAll('assembly',`World Assembly: ${F[w].name} wins the vote with ${vs[w]} of ${tot} votes.`,true);
    for(let f=0;f<NF;f++)civN(f).assemblyVotes=vs[f];}
  function civProgress(f){const V=CIVB.victory,n=civN(f),L=F.filter(g=>!g.out&&civAlive(g.id)&&g.id!==f),tot=G.zones.length,mine=G.zones.filter(z=>z.owner===f).length,P={};
    // military: milShare of every base AND at least half the other civilizations' capitals (or be the last one standing)
    let caps=0;for(let g=0;g<NF;g++)if(g!==f&&!F[g].rebel&&G.zones[G.homes[g]].owner===f)caps++;const capN=Math.max(1,Math.ceil((NF-(RBF>=0?2:1))/2));
    P.military={p:L.length?Math.min(1,mine/(tot*V.milShare))*.5+Math.min(1,caps/capN)*.5:1,caps,capN,
      txt:`${mine} of ${tot} bases (${Math.round(V.milShare*100)}% needed) and ${caps} of ${capN} rival capitals, held ${V.milHold} s; or be the last civilization standing`};
    let topInc=true;for(const g of L)if(civN(g.id).m.income>n.m.income)topInc=false;
    P.economic={p:Math.min(1,Math.max(0,F[f].money)/V.ecoTreasury)*(topInc?1:.9),txt:`Treasury $${Math.round(F[f].money)} of $${V.ecoTreasury}, ${topInc?'the largest economy':'not the largest economy'} (hold ${V.ecoHold} s)`};
    const ark=CIV_TECH[V.sciTech];P.science={p:Math.min(1,Object.keys(n.res.done).length/(CIVB.arkNeeds+1)*.85+(n.res.cur===V.sciTech?.15*n.res.prog/civTechCost(ark):0)),txt:`${Object.keys(n.res.done).length} technologies; the Orbital Ark needs ${CIVB.arkNeeds} first`};
    let lead=true;for(const g of L)if(civN(g.id).culture*V.cultLead>n.culture)lead=false;
    P.culture={p:Math.min(1,n.culture/V.cultTarget)*.7+Math.min(1,n.m.prestige/V.cultPrestige)*.3,txt:`Culture ${Math.round(n.culture)} of ${V.cultTarget}, prestige ${Math.round(n.m.prestige)} of ${V.cultPrestige}${lead?', and leading by half again':', not yet leading by half again'}`,lead};
    let pacts=0;for(const g of L){const s=G.civ.state[f][g.id];if(s==='def'||s==='ally')pacts++;}
    const A=G.civ.assembly,won=A&&A.winner===f&&A.share>.5;
    P.diplomatic={p:Math.min(1,L.length?pacts/Math.max(1,Math.ceil(L.length*V.diploShare)):0)*.6+(won?.4:A&&A.winner===f?.2:0),txt:`${pacts} defence pacts or alliances (${Math.ceil(L.length*V.diploShare)} needed) and a majority at the World Assembly`,won};
    let trib=0,al=0;for(const g of L){if(civN(g.id).tributeTo===f)trib++;else if(G.civ.state[f][g.id]==='ally')al++;}
    P.hegemony={p:L.length?Math.min(1,(trib+al*.5)/(L.length*V.hegeShare)):0,txt:`${trib} tributaries and ${al} allies (counting half) of ${L.length} rivals`};
    return P;}
  function civWin(f,kind,why){if(G.over||G.civ.winner!=null)return;G.civ.winner={f,kind};const team=F[f].team;
    G.over={team,win:F[0].team===team||(G.civ.state[0][f]==='ally'&&false),reason:why,civ:{kind,f}};if(H===1)G.over.win=f===0;emit('end',G.over);}
  function civVictoryTick(dt){const V=CIVB.victory,on=G.civ.victory;
    for(let f=0;f<NF;f++){if(F[f].out||!civAlive(f))continue;const P=civProgress(f),n=civN(f);n.prog=P;
      for(const k in P){const q=Math.floor(P[k].p*4);if(on[k]&&q>(n.progQ&&n.progQ[k]||0)&&q>=2&&q<4){(n.progQ||(n.progQ={}))[k]=q;
        civNoteAll('victory',`${F[f].name} is ${q*25}% of the way to a${k==='economic'?'n':''} ${k} victory.`,true);}}
      const L=F.filter(g=>!g.out&&civAlive(g.id)&&g.id!==f);
      if(on.military){if(!L.length)return civWin(f,'military',`${F[f].name} is the last civilization standing: a Military Victory.`);
        if(P.military.p>=1){n.milT=(n.milT||0)+dt;if(n.milT>=V.milHold)return civWin(f,'military',`${F[f].name} rules ${Math.round(V.milShare*100)}% of the world and its rivals' capitals: a Military Victory.`);}else n.milT=0;}
      if(on.economic){if(P.economic.p>=1){n.ecoT=(n.ecoT||0)+dt;if(n.ecoT>=V.ecoHold)return civWin(f,'economic',`${F[f].name} owns the world's markets: an Economic Victory.`);}else n.ecoT=0;}
      if(on.culture&&P.culture.p>=1&&P.culture.lead)return civWin(f,'culture',`${F[f].name}'s culture fills the world: a Cultural Victory.`);
      if(on.diplomatic&&P.diplomatic.p>=1)return civWin(f,'diplomatic',`${F[f].name} leads the World Assembly and its alliances: a Diplomatic Victory.`);
      if(on.hegemony&&P.hegemony.p>=1)return civWin(f,'hegemony',`The world answers to ${F[f].name}: a Hegemonic Victory.`);}
    // elimination: a civilization with no bases is gone
    for(let f=0;f<NF;f++)if(!F[f].out&&!civAlive(f)){F[f].out=true;const hq=G.zones[G.homes[f]];emit('eliminated',f,hq);civNoteAll('war',`${F[f].name} has fallen.`,true);
      for(let g=0;g<NF;g++)if(civN(g).tributeTo===f)civN(g).tributeTo=null;
      if(f===0&&H===1&&!G.over){G.over={win:false,reason:`${F[0].name} has fallen.`};emit('end',G.over);}}}
  // the whole layer, once a second
  // =====================================================================
  //  GRAND STRATEGY stage 2 (v25.26): espionage and hybrid warfare. Agents are `agent` units (def.covert): they are never put in the
  //  spatial hash, so nobody else can see, target, hit or count them. Everything else is state in G.civ.spy and the nations, changed
  //  only by {k:'spy',op,uid,to,arg} commands (and the AI), resolved with rnd(): deterministic, replayed by the autosave.
  // =====================================================================
  const SPB=CIVB.spy;
  function spyInit(){G.civ.spy={incidents:[],reveals:[],calls:[],nextCall:1,guar:F.map(()=>new Array(NF).fill(false)),known:F.map(()=>({})),detT:0,codeN:0,log:[]};
    for(const n of G.civ.nations){n.mods=[];n.dossier={};n.prep=null;n.grudge={};n.cyber={radar:0,map:0};n.embargoedBy=0;n.spyT=SPB.ai.every+n.f*3.1;}}
  const spyAgents=f=>G.units.filter(u=>u.alive&&u.def.covert&&(f==null||u.f===f));
  function spyRank(u){const R=SPB.ranks;let r=0;for(let i=0;i<R.length;i++)if((u.xp2||0)>=R[i])r=i;return r;}
  function spyCode(u){if(!u.code){u.code=SPB.codenames[G.civ.spy.codeN%SPB.codenames.length]+(G.civ.spy.codeN>=SPB.codenames.length?' '+(1+Math.floor(G.civ.spy.codeN/SPB.codenames.length)):'');G.civ.spy.codeN++;}return u.code;}
  // which civilization's territory a point is in: inside a held base's ring + inPad
  function spyWhere(x,z){let best=null,bd=1e9;for(const q of G.zones){if(q.owner==null)continue;const d=Math.hypot(q.x-x,q.z-z);if(d<q.r+SPB.inPad&&d<bd){bd=d;best=q;}}
    return best?{f:best.owner,zid:best.id}:null;}
  const spyAgentIn=(f,to)=>G.units.some(u=>u.alive&&u.def.covert&&u.f===f&&u.where&&u.where.f===to);
  function civKnows(f,g){if(!G.civ||f==null||g==null)return true;if(f===g||allied(f,g))return true;const n=civN(f);return n.dossier[g]>G.time||spyAgentIn(f,g);}
  // temporary modifiers: k = a metric (added to its drivers) or, with mult, inc / prod / build / sci (multipliers)
  function spyMod(f,k,v,dur,label,mult){const n=civN(f);if(!n)return;n.mods.push({k,v,mult:!!mult,until:G.time+dur,label});}
  function spyMods(n,D){for(const m of n.mods)if(!m.mult&&m.until>G.time&&D[m.k])D[m.k].push([m.label,m.v]);}
  function spyMult(f,k){const n=civN(f);if(!n||!n.mods)return 1;let r=1;for(const m of n.mods)if(m.mult&&m.k===k&&m.until>G.time)r*=m.v;return r;}
  function civVisK(f){const n=G.civ&&civN(f);return n&&n.cyber&&n.cyber.map>G.time?SPB.ops.cyber.mapK:1;}
  function spyRadarOut(f){const n=G.civ&&civN(f);return !!(n&&n.cyber&&n.cyber.radar>G.time);}
  function spyOdds(f,op,to,uid){const O=SPB.ops[op];if(!O)return {p:0,es:0,ef:0};if(O.self)return {p:1,es:0,ef:0};
    const u=uid!=null?G.units.find(q=>q.id===uid&&q.alive):null,rk=u?spyRank(u):0,n=civN(f),t=to!=null&&!O.home?civN(to):null;
    if(O.home)return {p:civClamp(O.p+SPB.rankP*rk,SPB.minP,SPB.maxP),es:0,ef:0};
    const iv=n.m.intel,sc=t?t.m.security:50;let p=O.p+SPB.rankP*rk+(iv-sc)/SPB.oddsK;if(!O.agent&&to!=null&&spyAgentIn(f,to))p+=SPB.agentK;
    const ek=1-SPB.rankExp*rk,ex=Math.max(0,(sc-iv)/SPB.expK);
    return {p:civClamp(p,SPB.minP,SPB.maxP),es:civClamp((O.expS||0)*ek+ex,0,1),ef:civClamp((O.expF||0)*ek+ex,0,1)};}
  function spyStealable(f,to){const me=civN(f),them=civN(to);return CIVB.techs.filter(t=>them.res.done[t.id]!=null&&me.res.done[t.id]==null&&!civCanResearch(f,t.id)).map(t=>t.id);}
  const spyHeroes=to=>G.units.filter(u=>u.alive&&u.f===to&&u.hero);
  const spyBearers=to=>G.units.filter(u=>u.alive&&u.f===to&&u.def.banner);
  const spyBuildings=z=>z.plots.filter(p=>p.fac&&p.fac.state==='ready');
  const spyKnownIn=f=>spyAgents().filter(e=>e.f!==f&&G.civ.spy.known[f][e.id]!=null&&e.where&&e.where.f===f);
  // can f do this? an error to show, or null
  function spyCan(f,c){if(!G.civ)return 'Not a Grand Strategy game.';const op=c.op,O=SPB.ops[op],to=c.to==null?null:c.to|0;
    if(op==='answer'){const k=G.civ.spy.calls.find(q=>q.id===(c.arg&&c.arg.id)&&q.g===f);return k?null:'That call has passed.';}
    if(op==='embargo'||op==='guar'){if(to==null||!F[to]||to===f||F[to].out)return 'Pick a civilization.';
      if(op==='guar'){if(civWarOf(f,to))return 'You are at war with them.';return null;}
      if(!G.civ.deals[f][to].embargo&&!G.zones.some(z=>z.owner===f&&z.port))return 'An embargo needs a port to enforce it.';return null;}
    if(!O)return 'Unknown operation.';
    if(O.tech&&!civHas(f,O.tech))return `Needs ${CIV_TECH[O.tech].name}.`;
    let u=null;
    if(O.agent||O.home){u=G.units.find(q=>q.id===c.uid&&q.alive&&q.def.covert&&q.f===f);if(!u)return 'Pick one of your agents.';if(u.op)return `${spyCode(u)} is busy.`;
      if(O.agent){if(!u.where||u.where.f===f||F[u.where.f].rebel)return `${spyCode(u)} must be inside a rival's base first.`;}
      else if(!u.where||u.where.f!==f)return `${spyCode(u)} must be inside one of your own bases.`;}
    const tgt=O.agent?u.where.f:to;
    if(!O.self&&!O.home){if(tgt==null||!F[tgt]||tgt===f||F[tgt].out)return 'Pick a civilization.';}
    const cost=op==='fund'?(c.arg&&c.arg.amt|0):O.cost;
    if(op==='fund'){if(!O.amounts.includes(cost))return 'Pick an amount.';const via=c.arg.via|0;if(!F[via]||via===f||via===tgt||F[via].out||!civWarOf(via,tgt))return 'Fund a civilization that is at war with them.';}
    if(F[f].money<cost)return `Need $${cost}.`;
    if(op==='steal'&&!spyStealable(f,tgt).length)return 'They know nothing you could use yet.';
    if(op==='sabotage'){const z=G.zones[u.where.zid];if(c.arg==='bld'&&!spyBuildings(z).length)return `${z.name} has no finished building to blow up.`;if(c.arg!=='bld'&&c.arg!=='prod')return 'Pick a target.';}
    if(op==='assassin'){const a=String(c.arg||'');if(a==='hero'&&!spyHeroes(tgt).length)return 'They have no Legendary veterans.';if(a==='flagb'&&!spyBearers(tgt).length)return 'They have no Flag Bearers.';
      if(!['hero','flagb','min:sci','min:order','min:inc'].includes(a))return 'Pick a target.';}
    if(op==='kill'){const e=G.units.find(q=>q.id===(c.arg|0)&&q.alive&&q.def.covert);if(!e||e.f===f||G.civ.spy.known[f][e.id]==null)return 'Pick an enemy agent your counter-intelligence has spotted.';}
    if(op==='cyber'&&!['radar','map','slow'].includes(c.arg))return 'Pick an attack.';
    if(op==='rebels'){const z=G.zones[c.arg|0];if(!z||z.owner!==tgt)return 'Pick one of their bases.';}
    return null;}
  function spyCmd(f,c){const err=spyCan(f,c);if(err)return {ok:false,err};const op=c.op,to=c.to==null?null:c.to|0,D=G.civ.deals,S=G.civ.spy;
    if(op==='answer'){const k=S.calls.find(q=>q.id===c.arg.id);S.calls=S.calls.filter(q=>q!==k);spyGuarAnswer(k,!!c.arg.yes);return {ok:true};}
    if(op==='guar'){const on=!S.guar[f][to];S.guar[f][to]=on;civNoteAll('dip',`${F[f].name} ${on?'guarantees':'withdraws its guarantee to'} ${F[to].name}${on?': it will go to war for it if it starts losing.':'.'}`,F[f].player||F[to].player);return {ok:true};}
    if(op==='embargo'){const on=!D[f][to].embargo;D[f][to].embargo=on;civN(to).embargoedBy+=on?1:-1;if(on){D[f][to].trade=D[to][f].trade=false;civRelAdd(to,f,SPB.embargo.rel);}
      civNoteAll('dip',`${F[f].name} ${on?'imposed':'lifted'} a naval embargo on ${F[to].name}.`,F[f].player||F[to].player);return {ok:true};}
    const O=SPB.ops[op],cost=op==='fund'?c.arg.amt|0:O.cost;F[f].money-=cost;
    if(O.agent||O.home){const u=G.units.find(q=>q.id===c.uid);u.op={k:op,to:O.agent?u.where.f:f,zid:u.where.zid,arg:c.arg,t:0,T:O.T};
      civNote(f,'covert',`${spyCode(u)} begins: ${O.name}${O.agent?' against '+F[u.op.to].name:''} (${O.T} s).`,false);return {ok:true,started:true};}
    return spyResolve(f,null,op,to,c.arg);}
  // an operation's outcome: effects, the victim's report (culprit named only if exposed), the agent's fate, incidents
  function spyResolve(f,u,op,to,arg){const O=SPB.ops[op],od=spyOdds(f,op,to,u?u.id:null);let ok=rnd()<od.p;let ex=!O.self&&!O.home&&rnd()<(ok?od.es:od.ef);
    let r=ok?spyEffect(f,u,op,to,arg):null;if(ok&&!r){ok=false;r=null;}
    const who=u?spyCode(u):'Your operatives';
    if(ok){if(u){const r0=spyRank(u);u.xp2=(u.xp2||0)+1;const r1=spyRank(u);if(r1>r0)civNote(f,'covert',`${spyCode(u)} is now a ${SPB.rankNames[r1]}.`,F[f].player);}
      civNote(f,'covert',`${O.name}${to!=null&&to!==f?' against '+F[to].name:''}: success. ${r.me}`,true);
      if(r.them&&to!=null&&to!==f)civNote(to,'covert',r.them+(ex?` ${F[f].name} was behind it.`:' The culprit is unknown.'),true,r.x,r.z);}
    else{let lost=false;if(u&&O.agent&&rnd()<SPB.arrestF){lost=true;ex=true;}
      civNote(f,'covert',`${O.name}${to!=null&&to!==f?' against '+F[to].name:''} failed.${lost?` ${who} was arrested.`:''}`,true);
      if(ex&&to!=null&&to!==f)civNote(to,'covert',`Your security foiled ${O.name.toLowerCase()} by ${F[f].name}${lost?' and arrested its agent':''}.`,true);
      if(lost)spyKill(u);}
    if(ex&&to!=null&&to!==f)spyIncident(f,to,op);
    G.civ.spy.log.push({t:G.time,f,to,op,ok,ex});if(G.civ.spy.log.length>200)G.civ.spy.log.shift();
    emit('spy',{f,to,op,ok,ex,uid:u?u.id:null});
    return {ok:true,done:true,success:ok,exposed:ex};}
  function spyKill(u){if(u&&u.alive)damage(u,u.hp+1e6,null,u.x,u.z,null,null);}
  // what an op does; returns {me, them, x, z} texts, or null when it found nothing to do
  function spyEffect(f,u,op,to,arg){const O=SPB.ops[op],oo=u&&(u.op||u.opDone),z=oo?G.zones[oo.zid]:null;
    switch(op){
      case 'steal':{const L=spyStealable(f,to);if(!L.length)return null;const id=L[Math.floor(rnd()*L.length)],t=CIV_TECH[id],n=civN(f);n.res.done[id]=G.time;if(n.res.cur===id){n.res.cur=null;n.res.prog=0;}
        if(id===CIVB.victory.sciTech)civWin(f,'science',`${F[f].name} launched the Orbital Ark: a Scientific Victory.`);
        return {me:`You now have ${t.name}.`,them:`Spies stole our research into ${t.name}.`};}
      case 'sabotage':{if(arg==='bld'){const L=spyBuildings(z);if(!L.length)return null;const p=L[Math.floor(rnd()*L.length)],nm=FACILITIES[p.fac.type].name;
          if(p.body&&p.body.alive)damage(p.body,p.body.hp+1e6,null,p.x,p.z,null,null);else removePlot(z,p);
          return {me:`The ${nm} at ${z.name} was blown up.`,them:`Sabotage at ${z.name}: the ${nm} was blown up.`,x:z.x,z:z.z};}
        z.threatT=Math.max(z.threatT,G.time+O.stall);return {me:`Production at ${z.name} is halted for ${O.stall} s.`,them:`Sabotage at ${z.name}: production halted for ${O.stall} s.`,x:z.x,z:z.z};}
      case 'incite':{spyMod(to,'order',O.order,O.dur,'Agitators');spyMod(to,'loyalty',O.loyalty,O.dur,'Agitators');z.threatT=Math.max(z.threatT,G.time+O.riot);
        return {me:`Riots in ${z.name}; their public order drops ${-O.order} for ${O.dur/60} minutes.`,them:`Agitators stirred up riots in ${z.name}: public order ${O.order}, loyalty ${O.loyalty}.`,x:z.x,z:z.z};}
      case 'assassin':{const a=String(arg);
        if(a==='hero'){const L=spyHeroes(to);if(!L.length)return null;const v=L[Math.floor(rnd()*L.length)],nm=v.hero;spyKill(v);return {me:`${nm} is dead.`,them:`Our Legendary ${v.def.name} ${nm} was assassinated.`,x:v.x,z:v.z};}
        if(a==='flagb'){const L=spyBearers(to);if(!L.length)return null;const v=L[Math.floor(rnd()*L.length)];spyKill(v);return {me:'Their Flag Bearer is dead.',them:'One of our Flag Bearers was assassinated.',x:v.x,z:v.z};}
        const k=a.slice(4),lab={sci:'science minister',order:'interior minister',inc:'finance minister'}[k];
        if(k==='order')spyMod(to,'order',O.order,O.dur,'Minister assassinated');else spyMod(to,k,O[k],O.dur,'Minister assassinated',true);
        return {me:`Their ${lab} is dead: ${k==='order'?'public order '+O.order:k==='sci'?'science -'+Math.round((1-O.sci)*100)+'%':'income -'+Math.round((1-O.inc)*100)+'%'} for ${O.dur/60} minutes.`,them:`Our ${lab} was assassinated.`};}
      case 'recon':{civN(f).dossier[to]=G.time+O.dur;G.civ.spy.reveals.push({f,x:z.x,z:z.z,r:O.revealR,until:G.time+O.reveal});
        return {me:`A full dossier on ${F[to].name} for ${O.dur/60} minutes, and eyes on ${z.name}.`,them:null};}
      case 'sweep':{let found=0,held=0;for(const e of spyAgents()){if(e.f===f||!e.where||e.where.f!==f)continue;const K=G.civ.spy.known[f];
          if(K[e.id]!=null){if(rnd()<O.knownP){spyArrest(e,f);held++;}}else if(rnd()<civClamp(O.p+SPB.rankP*spyRank(u)-SPB.rankP*spyRank(e),.1,.95)){K[e.id]=G.time;found++;civNote(e.f,'covert',`${spyCode(e)} has been spotted by ${F[f].name}'s counter-intelligence: get it out within ${SPB.arrestT} s.`,true);}}
        return {me:found||held?`${found} enemy agent${found===1?'':'s'} spotted, ${held} arrested.`:'No enemy agents found.',them:null};}
      case 'kill':{const e=G.units.find(q=>q.id===(arg|0)&&q.alive);if(!e)return null;civNote(e.f,'covert',`${spyCode(e)} was killed inside ${F[f].name}'s territory.`,true);spyKill(e);delete G.civ.spy.known[f][e.id];
        return {me:`The ${F[e.f].name} agent is dead.`,them:null};}
      case 'prop':{spyMod(to,'morale',O.morale,O.dur,'Enemy propaganda');spyMod(to,'loyalty',O.loyalty,O.dur,'Enemy propaganda');
        return {me:`Their morale ${O.morale} and loyalty ${O.loyalty} for ${O.dur/60} minutes.`,them:`A propaganda campaign is spreading among our people: morale ${O.morale}, loyalty ${O.loyalty}.`};}
      case 'home':{spyMod(f,'identity',O.identity,O.dur,'Home propaganda');spyMod(f,'morale',O.morale,O.dur,'Home propaganda');
        return {me:`National identity +${O.identity}, morale +${O.morale} for ${O.dur/60} minutes.`,them:null};}
      case 'destab':{spyMod(to,'order',O.order,O.dur,'Dissidents');spyMod(to,'stability',O.stability,O.dur,'Dissidents');let rv='';
        if(civN(to).m.order+O.order<O.revoltAt&&rnd()<O.revolt){const q=spyRevolt(to);if(q)rv=` ${q.name} revolted and went its own way.`;}
        return {me:`Their public order ${O.order}, stability ${O.stability}.${rv}`,them:`Funded dissidents are undermining us: public order ${O.order}, stability ${O.stability}.${rv}`};}
      case 'cyber':{const n=civN(to);if(arg==='radar'){n.cyber.radar=G.time+O.radar;return {me:`Their radar is down for ${O.radar} s.`,them:`Cyber attack: our radar network is down for ${O.radar} s.`};}
        if(arg==='map'){n.cyber.map=G.time+O.map;return {me:`Their sight is cut to half for ${O.map} s.`,them:`Cyber attack: our maps and sensors are scrambled for ${O.map} s.`};}
        spyMod(to,'prod',O.slowK,O.slow,'Cyber attack',true);spyMod(to,'build',O.slowK,O.slow,'Cyber attack',true);
        return {me:`Their training and building slowed for ${O.slow} s.`,them:`Cyber attack: training and building slowed by ${Math.round((1-O.slowK)*100)}% for ${O.slow} s.`};}
      case 'fund':{const via=arg.via|0,amt=arg.amt|0;F[via].money+=amt;civRelAdd(via,f,amt>=1000?12:5);civNote(via,'dip',`${F[f].name} sent you $${amt} for the war against ${F[to].name}.`,F[via].player);
        return {me:`$${amt} reached ${F[via].name}.`,them:null};}
      case 'rebels':{const zz=G.zones[arg|0];if(!zz||zz.owner!==to)return null;spyRebels(zz);return {me:`Rebels are rising near ${zz.name}.`,them:`Armed rebels have risen near ${zz.name}!`,x:zz.x,z:zz.z};}}
    return null;}
  function spyArrest(e,f){const K=G.civ.spy.known[f];delete K[e.id];civNote(e.f,'covert',`${spyCode(e)} was arrested by ${F[f].name}.`,true);civNote(f,'covert',`Counter-intelligence arrested a ${F[e.f].name} agent.`,true);
    spyKill(e);spyIncident(e.f,f,'presence');}
  // an exposed operation: relations fall, the world notices, and the victim decides how to answer
  function spyIncident(by,vs,op){const O=SPB.ops[op],rel=op==='presence'?SPB.presenceRel:O.rel;civRelAdd(vs,by,rel);for(let g=0;g<NF;g++)if(g!==by&&g!==vs&&!F[g].out)civRelAdd(g,by,-3);
    G.civ.spy.incidents.push({t:G.time,by,vs,op});if(G.civ.spy.incidents.length>120)G.civ.spy.incidents.shift();
    civNote(vs,'covert',`Exposed: ${F[by].name} was spying on us (${op==='presence'?'an agent in our territory':O.name.toLowerCase()}).`,true);
    if(F[by].player)civNote(by,'covert',`Exposed: ${F[vs].name} knows you were behind ${op==='presence'?'that agent':'the '+O.name.toLowerCase()}. Relations ${rel}.`,true);
    if(!F[vs].player)spyReact(vs,by);}
  function spyReact(vs,by){if(civWarOf(vs,by))return;const n=civN(vs),A=SPB.ai;if(n.prep)return;
    if((n.str||1)>=(civN(by).str||1)*A.prepRatio){n.prep={vs:by,until:G.time+A.prepT};spyMod(vs,'prod',A.prepProd,A.prepT,'Mobilisation',true);
      const me=civN(by);if(spyAgentIn(by,vs)||me.dossier[vs]>G.time||me.m.intel>=n.m.security+A.warnIntel)civNote(by,'mil',`Intelligence: ${F[vs].name} is quietly mobilising against you.`,true);}
    else n.grudge[by]=G.time+A.grudgeT;}
  // a base that throws off its government: neutral again, an unclaimed site; buildings looted
  function spyNeutral(z,why){const old=z.owner;if(old==null)return;z.civFrom=old;for(const p of z.plots.slice())removePlot(z,p);
    for(const u of G.units){if(u.garrison===z.id)u.garrison=null;if(u.home===z.id)u.home=null;}
    z.owner=null;z.wild=true;z.cap={f:null,p:0};z.rally=null;z.rq=[];z.capturedT=G.time;if(z.gateU&&z.gateU.alive){z.gateU.alive=false;emit('death',z.gateU);}
    emit('zone',z,old,null);civNoteAll('land',`${z.name} ${why}: it no longer belongs to ${F[old].name}.`,true);}
  function spyRevolt(g){let best=null,bs=-1e9;const hq=G.zones[G.homes[g]];for(const z of G.zones){if(z.owner!==g||z.type==='hq')continue;const s=Math.hypot(z.x-hq.x,z.z-hq.z)-(z.garN||0)*20;if(s>bs){bs=s;best=z;}}
    if(best)spyNeutral(best,'revolted');return best;}
  // rebels: a band of the Rebels faction (hostile to everyone) appears outside the base and attacks it
  function spyRebels(z){const O=SPB.ops.rebels,ids=[];let k=0;const a0=rnd()*6.2832;
    for(const t in O.band)for(let i=0;i<O.band[t];i++){const a=a0+(k%6)*.18,d=z.r+O.spawnR+Math.floor(k/6)*3;k++;const p=snapPassable(z.x+Math.cos(a)*d,z.z+Math.sin(a)*d);const u=spawnUnit(t,RBF,p.x,p.z);ids.push(u.id);}
    orderAs(RBF,'amove',ids,z.x,z.z);}
  // guarantees: g promised to fight for x; att just took one of x's bases
  function spyGuarHit(x,att){const S=G.civ.spy;for(let g=0;g<NF;g++){if(g===x||g===att||F[g].out||!S.guar[g][x]||civWarOf(g,att))continue;
      if(S.calls.some(k=>k.g===g&&k.x===x&&k.a===att))continue;
      if(F[g].player){S.calls.push({id:S.nextCall++,g,x,a:att,t:G.time});civNote(g,'call',`Your guarantee is called: ${F[att].name} has taken a base from ${F[x].name}. Honour it and go to war, or walk away.`,true);}
      else{const n=civN(g),G2=SPB.guar;spyGuarAnswer({g,x,a:att},(n.str||1)>=(civN(att).str||1)*G2.aiHonourStr||G.civ.rel[g][x]>G2.aiHonourRel);}}}
  function spyGuarAnswer(k,yes){const G2=SPB.guar;if(!k||F[k.g].out)return;
    if(yes){if(!civWarOf(k.g,k.a)){civNoteAll('war',`${F[k.g].name} honours its guarantee to ${F[k.x].name}.`,true);civDeclareWar(k.g,k.a);}return;}
    G.civ.spy.guar[k.g][k.x]=false;civN(k.g).m.prestige=Math.max(0,civN(k.g).m.prestige-G2.abandonPrestige);civRelAdd(k.x,k.g,G2.abandonRel);
    for(let h=0;h<NF;h++)if(h!==k.g&&h!==k.x&&!F[h].out)civRelAdd(h,k.g,G2.abandonAll);
    civNoteAll('dip',`${F[k.g].name} abandoned its guarantee to ${F[k.x].name}.`,true);}
  // the AI's spymaster
  function spyAI(n,dt){const f=n.f,A=SPB.ai;n.spyT-=dt;if(n.spyT>0)return;n.spyT=A.every;const P=n.pers,dk=A.diffK[F[f].diff]||1,prefs=A.prefs[P]||A.prefs.builder;
    const mine=spyAgents(f),want=Math.round((A.agents[P]||1)*dk);
    if(mine.length<want&&F[f].money>A.agentCost+A.reserve){const hq=G.zones.find(z=>z.owner===f&&(z.type==='hq'||z.type==='town'));if(hq&&!canRecruit(f,'agent',hq.id))recruit(f,'agent',hq.id);}
    const others=F.filter(g=>g.id!==f&&!g.out&&!g.rebel&&civAlive(g.id));if(!others.length)return;
    let tgt=null;for(const g of others)if(n.grudge[g.id]>G.time){tgt=g.id;break;}
    if(tgt==null){const w=others.filter(g=>civWarOf(f,g.id));if(w.length)tgt=w[Math.floor(rnd()*w.length)].id;}
    if(tgt==null){let lo=1e9;for(const g of others){const r=G.civ.rel[f][g.id]+(civAllyOf(f,g.id)?200:0);if(r<lo){lo=r;tgt=g.id;}}if(lo>15)tgt=null;}
    // counter-intelligence at home
    const known=spyKnownIn(f);
    for(const u of mine){if(u.op||u.ferry)continue;
      if(known.length&&u.where&&u.where.f===f){const c={k:'spy',op:'kill',uid:u.id,arg:known[0].id};if(!spyCan(f,c)){spyCmd(f,c);continue;}}
      if(u.where&&u.where.f!==f&&G.civ.spy.known[u.where.f][u.id]!=null){const h=G.zones.filter(z=>z.owner===f).sort((a,b)=>Math.hypot(a.x-u.x,a.z-u.z)-Math.hypot(b.x-u.x,b.z-u.z))[0];if(h)orderMove([u],h.x,h.z,false);continue;}   // spotted: get out
      if(tgt==null){if(prefs.includes('sweep')&&u.where&&u.where.f===f&&rnd()<.3*dk){const c={k:'spy',op:'sweep',uid:u.id};if(!spyCan(f,c))spyCmd(f,c);}continue;}
      if(u.where&&u.where.f===tgt){if(rnd()>A.chance*dk)continue;
        for(const op of prefs){const O=SPB.ops[op];if(!O||!O.agent)continue;const arg=op==='sabotage'?(rnd()<.5?'bld':'prod'):op==='assassin'?(spyHeroes(tgt).length?'hero':spyBearers(tgt).length?'flagb':['min:sci','min:order','min:inc'][Math.floor(rnd()*3)]):null;
          const c={k:'spy',op,uid:u.id,arg};if(!spyCan(f,c)&&F[f].money>O.cost+A.reserve){spyCmd(f,c);break;}}}
      else if(u.mode==='idle'||!u.path||!u.path.length){const zs=G.zones.filter(z=>z.owner===tgt);if(zs.length){const z=zs.sort((a,b)=>Math.hypot(a.x-u.x,a.z-u.z)-Math.hypot(b.x-u.x,b.z-u.z))[0],an=Math.atan2(u.z-z.z,u.x-z.x),p=snapPassable(z.x+Math.cos(an)*(z.r+3),z.z+Math.sin(an)*(z.r+3));orderMove([u],p.x,p.z,false);}}}   // to the ring's edge: no path into its walls
    // hybrid warfare
    if(tgt!=null&&rnd()<A.chance*dk*.5){for(const op of prefs){const O=SPB.ops[op];if(!O||O.agent||O.home)continue;let arg=null;
        if(op==='cyber')arg=['radar','map','slow'][Math.floor(rnd()*3)];
        if(op==='rebels'){const zs=G.zones.filter(z=>z.owner===tgt&&z.type!=='hq');if(!zs.length)continue;arg=zs[Math.floor(rnd()*zs.length)].id;}
        if(op==='fund'){const via=others.find(g=>g.id!==tgt&&civWarOf(g.id,tgt));if(!via)continue;arg={via:via.id,amt:F[f].money>3000?1500:500};}
        const c={k:'spy',op,to:op==='home'?null:tgt,arg};if(!spyCan(f,c)&&F[f].money>(O.cost||arg&&arg.amt||0)+A.reserve){spyCmd(f,c);break;}}}
    // merchants embargo a hated rival; friendly strong civs guarantee a threatened friend
    if(P==='merchant'&&tgt!=null&&G.civ.rel[f][tgt]<-40&&!G.civ.deals[f][tgt].embargo&&rnd()<.1*dk&&!spyCan(f,{op:'embargo',to:tgt}))spyCmd(f,{k:'spy',op:'embargo',to:tgt});
    for(const g of others)if(!G.civ.spy.guar[f][g.id]&&G.civ.rel[f][g.id]>45&&(civN(g.id).wars||[]).length&&(n.str||0)>(civN(g.id).str||0)&&rnd()<.15){spyCmd(f,{k:'spy',op:'guar',to:g.id});break;}}
  // agents cross water by ferry: ordered to another landmass, the car drops out of sight and turns up near the destination
  function spyFerry(u,x,z){const g=gridOf(u),a=nearestPassCell(cellOf(u.x,u.z),map.pass),b=nearestPassCell(cellOf(x,z),map.pass);if(a<0||b<0||!LANDC[a]||!LANDC[b]||LANDC[a]===LANDC[b])return false;
    const p=snapPassable(x,z,g);u.ferry={x:p.x,z:p.z,t:G.time+Math.hypot(p.x-u.x,p.z-u.z)/u.def.speed*SPB.ferryK+SPB.ferryT};u.path=null;setIdle(u);return true;}
  let spyAcc=0;
  function spyTick(dt){const S=G.civ.spy;
    for(const u of G.units){if(!u.alive||!u.def.covert)continue;spyCode(u);
      if(u.ferry){if(G.time<u.ferry.t){u.where=null;continue;}u.x=u.ferry.x;u.z=u.ferry.z;if(u.ax!=null){u.ax=u.x;u.az=u.z;}u.ferry=null;setIdle(u);}
      u.where=spyWhere(u.x,u.z);
      if(u.op){const o=u.op,O=SPB.ops[o.k];if(!u.where||(O.agent?u.where.f!==o.to:u.where.f!==u.f)){civNote(u.f,'covert',`${spyCode(u)} left the area: ${O.name.toLowerCase()} abandoned.`,F[u.f].player);u.op=null;continue;}
        o.t+=dt;if(o.t>=o.T){u.op=null;u.opDone=o;spyResolve(u.f,u,o.k,o.to,o.arg);u.opDone=null;}}}
    // counter-intelligence: spotting and arrests
    S.detT+=dt;const roll=S.detT>=SPB.detectEvery;if(roll)S.detT=0;
    for(const e of spyAgents()){const w=e.where;for(let g=0;g<NF;g++){const K=S.known[g];if(K[e.id]!=null&&(!w||w.f!==g))delete K[e.id];}
      if(!w||w.f===e.f||F[w.f].rebel||F[w.f].out)continue;const vs=w.f,K=S.known[vs];
      if(K[e.id]==null){if(roll){const p=SPB.detBase*civN(vs).m.security/SPB.detSec*(1-SPB.detRank*spyRank(e))*(e.op?SPB.onOpK:1);
          if(rnd()<p){K[e.id]=G.time;civNote(vs,'covert',`Counter-intelligence spotted a ${F[e.f].name} agent near ${G.zones[w.zid].name}.`,true,e.x,e.z);
            civNote(e.f,'covert',`${spyCode(e)} has been spotted in ${G.zones[w.zid].name}: get it out within ${SPB.arrestT} s or it will be arrested.`,true,e.x,e.z);}}}
      else if(G.time-K[e.id]>=SPB.arrestT)spyArrest(e,vs);}
    for(const n of G.civ.nations){n.mods=n.mods.filter(m=>m.until>G.time);
      if(n.prep&&G.time>=n.prep.until){const b=n.prep.vs;n.prep=null;if(!F[b].out&&!civWarOf(n.f,b)&&(n.str||1)>=(civN(b).str||1)){civDeclareWar(n.f,b);civNote(b,'war',`${F[n.f].name} struck after quietly mobilising against you.`,true);}}}
    S.reveals=S.reveals.filter(r=>r.until>G.time);
    S.calls=S.calls.filter(k=>{if(G.time-k.t<SPB.guar.callT)return true;spyGuarAnswer(k,false);return false;});
    for(const n of G.civ.nations)if(!F[n.f].out&&!F[n.f].player)spyAI(n,dt);}
  let civAcc=0;
  function civTick(dt){if(!G.civ)return;civSettleTick(dt);civAcc+=dt;if(civAcc<CIVB.tick)return;const s=civAcc;civAcc=0;
    {const w=G.zones.filter(z=>z.wild).length;if(G.civ.wild0==null)G.civ.wild0=w;G.civ.landK=G.civ.wild0?1-w/G.civ.wild0:1;}
    for(const n of G.civ.nations){if(F[n.f].out)continue;civMetrics(n,s);civResearchTick(n,s);civUnrest(n,s);if(!F[n.f].player)civAI(n,s);
      const k=['happiness','order','econ','loyalty'];for(const key of k){const v=n.m[key],was=n.alertM[key]==null?v:n.alertM[key];
        if(v<35&&was>=35)civNote(n.f,'unrest',{happiness:'Unrest: your people are unhappy',order:'Public order is breaking down',econ:'Economic downturn',loyalty:'Loyalty is slipping'}[key]+` (${Math.round(v)}).`,true);n.alertM[key]=v;}}
    civRelTick(s);civTrespass(s);spyTick(s);
    G.civ.offers=G.civ.offers.filter(o=>{if(G.time-o.t<CIVB.offerT)return true;civNote(o.to,'dip',`${F[o.from].name}'s proposal expired.`,false);return false;});
    G.civ.assemblyT-=s;if(G.civ.assemblyT<=0){G.civ.assemblyT=CIVB.victory.assemblyEvery;civAssembly();}
    civVictoryTick(s);}
  function civCmd(f,c){if(!G.civ)return {ok:false,err:'Not a Grand Strategy game.'};const n=civN(f);
    if(c.k==='civtax'){const v=+c.v;if(!CIVB.taxes.includes(v))return {ok:false};n.tax=v;return {ok:true};}
    if(c.k==='civres'){const e=civCanResearch(f,c.tech);if(e)return {ok:false,err:e};if(n.res.cur&&n.res.cur!==c.tech)n.res.prog*=.5;n.res.cur=c.tech;return {ok:true};}
    if(c.k==='diplo')return civAct(f,c.act,c.to==null?null:c.to|0,c.arg);
    if(c.k==='spy')return spyCmd(f,c);
    return {ok:false};}

  // starting grudges toward every enemy
  for(const a of F)for(const b of F)if(hostile(a.id,b.id))a.aggro[b.id]=AG.start+rnd()*AG.startSpread;
  const AGGRO_FLOOR=AG.floor;

  // ---- zones ----
  zonesFinal.forEach((d,i)=>{
    const t=ZTYPES[d[1]];
    G.zones.push({id:i,name:d[0],type:d[1],x:d[2],z:d[3],r:t.r,owner:null,cap:{f:null,p:0},coastal:!!d[4],port:false,garN:0,garHp:0,
      counts:new Array(NF).fill(0),contested:false,prodT:t.prod.every*(ST.zoneProdMin+rnd()*ST.zoneProdSpread),prodI:0,prodState:'idle',capturedT:-999,threatT:-999,y:heightAt(d[2],d[3])});
  });

  // ---- cities: the most central, most contested third of the towns ----
  {const CB=BALANCE.cities,towns=G.zones.filter(z=>z.type==='town'),hqs=G.zones.filter(z=>z.type==='hq'),all=G.zones;
    const cx=all.reduce((a,z)=>a+z.x,0)/all.length,cz=all.reduce((a,z)=>a+z.z,0)/all.length;
    const sc=z=>{const dc=Math.hypot(z.x-cx,z.z-cz);if(!hqs.length)return dc;const dh=hqs.map(h=>Math.hypot(h.x-z.x,h.z-z.z)).sort((a,b)=>a-b);
      return dc+(dh.length>1?Math.abs(dh[0]-dh[1])*.6:0)-Math.min(dh[0],160)*.5;};   // central, between armies, away from any start
    const order=towns.slice().sort((a,b)=>sc(a)-sc(b)),want=mapDef.cities?0:Math.min(CB.max||99,Math.round(towns.length*CB.share)),pick=mapDef.cities?towns.filter(z=>mapDef.cities.includes(z.name)):[];   // a map may name its cities
    for(const z of order){if(pick.length>=want)break;if(pick.some(o=>Math.hypot(o.x-z.x,o.z-z.z)<CB.spacing))continue;pick.push(z);}
    for(const z of order){if(pick.length>=want)break;if(!pick.includes(z))pick.push(z);}
    for(const z of towns){z.city=pick.includes(z);if(!z.city)z.r=CB.townR;z.bigWall=z.city&&(mapDef.bigWalls||[]).includes(z.name);}}
  // ---- sectors (maps with a sector plan): groups of bases; whoever holds all of one earns its bonus and runs its train ----
  const SEC=BALANCE.sectors;
  G.sectors=(CVM?[]:(mapDef.sectors||[])).map((q,i)=>({id:i,name:q.name,home:!!q.home,zones:q.zones.filter(zi=>G.zones[zi]),diff:q.diff||1,owner:null,heldT:-1e9,train:null,trainT:0,rail:null,up:{},value:0,bonus:null}));
  for(const S of G.sectors){S.value=0;for(const zi of S.zones){G.zones[zi].sector=S.id;S.value+=zoneValue(G.zones[zi]);}
    const k=S.value*S.diff;S.bonus={money:SEC.money*k,mp:SEC.mp*k,stopMoney:SEC.stopMoney*k,stopMp:SEC.stopMp*k};}
  if(!CVM)for(let f=0;f<NF;f++){if(f===HF||f===RBF)continue;const zi=mapDef.slots[slotOf[f]];G.zones[zi].owner=f;G.zones[zi].home=f;}
  G.home=mapDef.slots[slotOf[0]];G.homes=[...Array(NF).keys()].map(f=>mapDef.slots[slotOf[f]]);G.H=H;
  if(!opts.noStartZones&&!CVM)for(let round=0;round<2;round++)for(let f=0;f<NF;f++){if(f===HF||f===RBF)continue;
    const hq=G.zones[mapDef.slots[slotOf[f]]];let best=null,bd=1e9;
    for(const z of G.zones){if(z.owner!==null||slotZone.has(z.id))continue;if(hq.sector!=null&&z.sector!==hq.sector)continue;   // starting bases come from the home sector
      const d=Math.hypot(z.x-hq.x,z.z-hq.z);if(d<bd){bd=d;best=z;}}
    if(best)best.owner=f;
  }
  if(opts.civ)civInit();
  if(G.civ)for(const z of G.zones)if(z.owner===null)z.wild=true;   // Grand Strategy: unclaimed bases are sites for Colonists
  // ---- Rush: the defenders hold every objective (garrisoned below like any held base); the attackers start with their FOB,
  // money and tickets. Objectives are tagged A1, A2, B1 ... by sector.
  const RU=BALANCE.rush;G.rush=null;
  const HO=BALANCE.horde;G.horde=null;G.corpses=[];
  if(RUSH0){const att=RUSH0.side==='defend'?1:0,def=1-att,RD=mapDef.rush;
    G.rush={att,def,tickets:RU.tickets,start:RU.tickets,sector:0,lines:RD.lines,lost:0,until:rushTimeOf(0),otT:null,otLast:null,warn:0,timeUp:false,
      sectors:RD.sectors.map((zs,i)=>({name:RD.names[i],zones:zs.slice(),fell:false,fellT:null}))};
    G.rush.sectors.forEach(S=>S.zones.forEach((zi,k)=>{const z=G.zones[zi];z.rushTag=S.name+(k+1);if(z.owner===null)z.owner=def;}));
    F[att].money=RU.attMoney;F[def].money=RU.defMoney;}
  // ---- build plots: each base grows like a small settlement that follows the ground ----
  // Towns put plots along three streets leaving their wall gaps, Ports string them along the waterfront, Fortresses keep a
  // tight ring of bastions with a short approach road, Airbases line the apron and runway ends, and HQs spread a district
  // along their gate avenues. Streets bend around slopes and water; every plot is levelled into the ground.
  const plotSave=new Map();
  // (v25.17) a building blocks its real footprint (an oriented ellipse along the plot, BALANCE.plotFoot by type), not a small circle,
  // so troops walk round the long halls instead of through their ends
  function blockPlot(p,on){const t=p.fac&&p.fac.type,F=(BALANCE.plotFoot||{})[t];if(!F){p.blocked=on;blockArea(p.x,p.z,2.6,on);return;}
    p.blocked=on;const a=F[0],b=F[1],c=Math.cos(p.ang||0),sn=Math.sin(p.ang||0),R=Math.hypot(a,b)+1.2;
    for(let j=Math.floor((p.z-R-Z0)/CELL);j<=Math.floor((p.z+R-Z0)/CELL);j++)for(let i=Math.floor((p.x-R-X0)/CELL);i<=Math.floor((p.x+R-X0)/CELL);i++){
      if(i<0||j<0||i>=GW||j>=GH)continue;const k=j*GW+i,dx=X0+(i+.5)*CELL-p.x,dz=Z0+(j+.5)*CELL-p.z,u=dx*c+dz*sn,v=-dx*sn+dz*c;if(Math.abs(u)>a+.9||Math.abs(v)>b+.9)continue;   // (v26.42) the hall's full box plus a vehicle's half-width: routes go round the building, never through a gap a tank can't fit
      if(on){if(!plotSave.has(k))plotSave.set(k,pass[k]);pass[k]=0;}else if(plotSave.has(k)){pass[k]=plotSave.get(k);plotSave.delete(k);}syncCell(k);}}
  function blockArea(x,z,r,on){
    for(let j=Math.floor((z-r-Z0)/CELL);j<=Math.floor((z+r-Z0)/CELL);j++)for(let i=Math.floor((x-r-X0)/CELL);i<=Math.floor((x+r-X0)/CELL);i++){
      if(i<0||j<0||i>=GW||j>=GH)continue;const k=j*GW+i,cx=X0+(i+.5)*CELL,cz=Z0+(j+.5)*CELL;if(Math.hypot(cx-x,cz-z)>r)continue;
      if(on){if(!plotSave.has(k))plotSave.set(k,pass[k]);pass[k]=0;}else if(plotSave.has(k)){pass[k]=plotSave.get(k);plotSave.delete(k);}syncCell(k);
    }
  }
  const allPlots=[],streets=[];G.streets=streets;
  const PORT=BALANCE.port,TAU=6.2832;
  const angD=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  for(const c of map.coves)G.zones[c.zone].cove=c;
  // ground levelling: blend the heightfield toward H with weight w(x,z) in a box, then recheck which cells troops can cross
  const touched=new Set();
  function level(x0,z0,x1,z1,w,H){
    for(let j=Math.max(0,Math.floor((z0-Z0)/CELL));j<=Math.min(GH,Math.ceil((z1-Z0)/CELL));j++)for(let i=Math.max(0,Math.floor((x0-X0)/CELL));i<=Math.min(GW,Math.ceil((x1-X0)/CELL));i++){
      const t=w(X0+i*CELL,Z0+j*CELL);if(t<=0)continue;const k=j*VW+i;hv[k]=hv[k]*(1-t)+H*t;
      for(const [a,b] of [[0,0],[-1,0],[0,-1],[-1,-1]])touched.add((j+b)*GW+(i+a));}}
  const cityCell=new Uint8Array(GW*GH);   // city blocks and spur piers: re-levelled ground never opens them up again
  const nearProp=(x,z)=>map.props.some(q=>q.circles.some(c=>Math.hypot(c.x-x,c.z-z)<=c.r+.6));
  function repass(){for(const k of touched){if(k<0||k>=GW*GH)continue;if(cityCell[k]){pass[k]=0;syncCell(k);continue;}if(deckCell&&deckCell[k]===2){pass[k]=1;syncCell(k);continue;}const i=k%GW,j=(k-i)/GW;
      const a=hv[j*VW+i],b=hv[j*VW+i+1],c=hv[(j+1)*VW+i],d=hv[(j+1)*VW+i+1],mx=Math.max(a,b,c,d),mn=Math.min(a,b,c,d),av=(a+b+c+d)/4;
      const ok=mn>.15&&av<7.2&&mx-mn<3.2;if(!ok)pass[k]=0;else if(!pass[k]&&!nearProp(X0+(i+.5)*CELL,Z0+(j+.5)*CELL))pass[k]=1;if(wallCell&&wallCell[k])pass[k]=0;syncCell(k);}
    touched.clear();}
  // airbases, laid out like an airport diagram: a long runway on the flattest open line through the base, a parallel
  // taxiway with links at both ends and the middle, and the apron with its terminal stands on the far side of the taxiway.
  // In runway coordinates (s along it, q across it, runway centre q=0): taxiway q=5.5, stands q=11, terminal q=16.5.
  const airCorr=[];G.airCorr=airCorr;
  const AQ0=-6,AQ1=18;   // the cleared strip across the runway
  function inCorr(x,z,pad){for(const A of airCorr){const s=(x-A.cx)*A.ux+(z-A.cz)*A.uz,q=(x-A.cx)*A.nx+(z-A.cz)*A.nz;
    if(Math.abs(s)<=A.L/2+6+pad&&q>=AQ0-pad&&q<=AQ1+pad)return true;}return false;}
  for(const z of G.zones){if(z.type!=='airbase')continue;
    const AB=ZTYPES.airbase,L=AB.runway,half=L/2+6,toC=Math.atan2(-z.z,-z.x);
    let best=toC,bs=1e9;
    for(let k=0;k<24;k++){const ang=k/24*TAU,ux=Math.cos(ang),uz=Math.sin(ang),nx=-uz,nz=ux,cx=z.x-nx*6,cz=z.z-nz*6;let sc=angD(ang,toC)*.4;
      for(let t=-half;t<=half;t+=4)for(const q of [AQ0,0,6,12,AQ1]){const x=cx+ux*t+nx*q,zz=cz+uz*t+nz*q;
        if(x<X0+6||x>X0+WORLD_W-6||zz<Z0+6||zz>Z0+WORLD_H-6){sc+=20;continue;}
        const h=heightAt(x,zz);sc+=Math.abs(h-z.y)*.6+(h<.7?8:0)+(passable(x,zz)?0:1.5);
        for(const o of G.zones)if(o!==z&&Math.hypot(o.x-x,o.z-zz)<o.r+10)sc+=60;}
      if(sc<bs){bs=sc;best=ang;}}
    const ang=best,ux=Math.cos(ang),uz=Math.sin(ang),nx=-uz,nz=ux,cx=z.x-nx*6,cz=z.z-nz*6;
    const terms=[];for(let k=0;k<BALANCE.apron.stands[BALANCE.apron.stands.length-1];k++){const o=(k%2?-1:1)*Math.ceil(k/2)*BALANCE.apron.gap;terms.push({x:cx+nx*11+ux*o,z:cz+nz*11+uz*o,o,u:null,off:k>=BALANCE.apron.stands[0]});}   // centre-out
    z.air={ang,ux,uz,nx,nz,L,cx,cz,a:{x:cx-ux*L/2,z:cz-uz*L/2},b:{x:cx+ux*L/2,z:cz+uz*L/2},tx:cx+nx*5.5,tz:cz+nz*5.5,terms,rwyT:0};
    airCorr.push(z.air);
    // level the strip (full inside, easing out over 7 m)
    const ext=half+12,H=z.y;
    level(cx-ext-20,cz-ext-20,cx+ext+20,cz+ext+20,(x,zz)=>{const s=Math.abs((x-cx)*ux+(zz-cz)*uz),q=(x-cx)*nx+(zz-cz)*nz;
      const ds=Math.max(0,s-half-1.5),dq=Math.max(0,AQ0-2.5-q,q-AQ1-2),d=Math.hypot(ds,dq);   // a little past the perimeter
      return d>=7?0:1-smooth(0,7,d);},H);
  }
  repass();
  function streetDist(s,x,z){let d=1e9;for(let i=1;i<s.pts.length;i++)d=Math.min(d,segDist(x,z,s.pts[i-1][0],s.pts[i-1][1],s.pts[i][0],s.pts[i][1]));return d;}
  function padFits(x,z,zone,ang){
    if(!passable(x,z)||heightAt(x,z)<.75)return false;
    let lo=1e9,hi=-1e9;
    for(let b=0;b<TAU;b+=.785){const px=x+Math.cos(b)*2.8,pz=z+Math.sin(b)*2.8;if(!passable(px,pz))return false;const h=heightAt(px,pz);if(h<lo)lo=h;if(h>hi)hi=h;}
    if(hi-lo>1.7)return false;
    for(const p of allPlots)if(Math.abs(p.x-x)<9&&(Math.hypot(p.x-x,p.z-z)<BALANCE.build.spacing||footOverlap(x,z,ang==null?Math.atan2(z-zone.z,x-zone.x):ang,p,.2)))return false;
    for(const o of G.zones)if(Math.hypot(o.x-x,o.z-z)<o.r+(o===zone?3.6:6))return false;
    if(MEGA_W)for(const o of G.zones)if(o.type==='town'&&o.city&&Math.hypot(o.x-x,o.z-z)<megaR+3.4)return false;   // clear of a city wall
    for(const s of streets)if(streetDist(s,x,z)<s.w/2+2.7)return false;
    if(inCorr(x,z,3))return false;
    return true;
  }
  // walk a street outward from (x,z): each 3 m step picks the bend that keeps it level and on dry, open ground
  function walkStreet(zone,x,z,a,len,score){
    const pts=[[x,z]];let L=0;
    while(L<len){let best=null,bs=1e9;const h0=heightAt(x,z);
      for(const da of [-.4,-.2,0,.2,.4]){const na=a+da,nx=x+Math.cos(na)*3,nz=z+Math.sin(na)*3;
        if(!passable(nx,nz))continue;const h=heightAt(nx,nz);if(h<.75)continue;
        let clash=false;for(const o of G.zones)if(o!==zone&&Math.hypot(o.x-nx,o.z-nz)<o.r+9){clash=true;break;}if(clash)continue;
        if(Math.hypot(nx-zone.x,nz-zone.z)<zone.r+1||inCorr(nx,nz,2))continue;
        let sc=Math.abs(h-h0)*4+Math.abs(da)*1.1+(score?score(nx,nz,na):0);
        for(const sd of [1.571,-1.571])if(!passable(nx+Math.cos(na+sd)*4,nz+Math.sin(na+sd)*4))sc+=1.2;
        if(sc<bs){bs=sc;best=[na,nx,nz];}}
      if(!best)break;[a,x,z]=best;pts.push([x,z]);L+=3;}
    return pts;
  }
  const walkCache=new Map();
  function streetQuality(zone,a,len){const k=zone.id+':'+Math.round(a*40)+':'+len;if(walkCache.has(k))return walkCache.get(k);
    const p=walkStreet(zone,zone.x+Math.cos(a)*(zone.r+.5),zone.z+Math.sin(a)*(zone.r+.5),a,len);
    let open=0;for(const [x,z] of p)for(const sd of [1.571,-1.571])if(passable(x+Math.cos(a+sd)*5.5,z+Math.sin(a+sd)*5.5))open++;
    const q=(p.length-1)*3/len+open/(2*Math.max(1,p.length))*.6;walkCache.set(k,q);return q;}
  const MEGA_W=BALANCE.walls.types.includes('town')&&BALANCE.walls.town.mega?BALANCE.walls.town:null;
  const megaR=MEGA_W?(MEGA_W.ap+MEGA_W.thick+(MEGA_W.fat?MEGA_W.fat.out:0))/Math.cos(Math.PI/MEGA_W.n):0;   // a city wall's outermost reach
  function addStreet(zone,a,len,w,score,from){
    const MW=zone.type==='town'&&zone.city?MEGA_W:null,atGate=MW&&angD(a,zone.gate||0)<.05,R0=MW?(atGate?MW.ap+MW.thick+1:megaR+1.2):zone.r+.5;
    const sx=from?from[0]:zone.x+Math.cos(a)*R0,sz=from?from[1]:zone.z+Math.sin(a)*R0;
    const pts=walkStreet(zone,sx,sz,a,len,score);if(pts.length<3)return null;
    if(!from&&(!MW||atGate))pts.unshift([zone.x+Math.cos(a)*zone.r*.45,zone.z+Math.sin(a)*zone.r*.45]); // run in through the gate
    const s={zone:zone.id,pts,w};streets.push(s);return s;
  }
  // plot spots either side of a street, every ~7 m (sides: +1 left, -1 right)
  function lineStreet(s,out,o){o=o||{};let acc=o.start||3;
    for(let i=1;i<s.pts.length;i++){const [x0,z0]=s.pts[i-1],[x1,z1]=s.pts[i];acc+=Math.hypot(x1-x0,z1-z0);if(acc<(o.every||9.6))continue;acc=0;
      const dir=Math.atan2(z1-z0,x1-x0);
      for(const sd of o.sides||[1,-1]){const na=dir+sd*1.571,off=o.off||5.6;out.push({x:x1+Math.cos(na)*off,z:z1+Math.sin(na)*off,ang:na,tag:o.tag||"street"});}}}
  function ringSpots(zone,out,radii,n,tag,skip){
    for(const rr of radii)for(let k=0;k<n;k++){const a=zone.gate+(k+.5)/n*TAU+(rr%2)*.13;if(skip&&skip(a))continue;
      out.push({x:zone.x+Math.cos(a)*rr,z:zone.z+Math.sin(a)*rr,ang:a,tag});}}
  // best rotation for a set of gate directions (offsets), judged by how far and how openly streets can run
  function pickGate(zone,offs,len,bias){let best=0,bs=-1e9;
    for(let k=0;k<36;k++){const g=k/36*TAU;let q=0;offs.forEach((o,i)=>{q+=streetQuality(zone,g+o,len)*(i===0?1.4:1);});if(bias)q+=bias(g);if(q>bs){bs=q;best=g;}}
    return best;}
  function waterDir(zone){let best=null,bd=1e9;
    for(let k=0;k<32;k++){const a=k/32*TAU;for(let d=zone.r+2;d<zone.r+46;d+=2){if(passable(zone.x+Math.cos(a)*d,zone.z+Math.sin(a)*d,wpass)){if(d<bd){bd=d;best=a;}break;}}}
    return best;}
  // a quay down each side of the base's cove, running out toward the sea at a steady height above the water
  function coveQuays(z,out,len){const c=z.cove,px=-c.uz,pz=c.ux;
    for(const sd of [1,-1]){let sx=0,sz=0,okS=false;for(const off of [6,7.5,9,11]){sx=c.ax+px*sd*(c.R+off)-c.ux*2;sz=c.az+pz*sd*(c.R+off)-c.uz*2;if(passable(sx,sz)&&!inCorr(sx,sz,2)){okS=true;break;}}if(!okS)continue;
      for(const dir of [1,-1]){   // seaward along the cove, and inland toward the base
        const q=addStreet(z,Math.atan2(c.uz*dir,c.ux*dir),dir>0?len:len*.6,3,(x,zz)=>Math.abs(heightAt(x,zz)-1.4)*1.2,[sx,sz]);
        if(q){q.quay=true;lineStreet(q,out,{start:3,tag:'quay',sides:[sd*dir]});}}}}
  function layout(z,n){
    const out=[],T=z.type;let wa=(z.coastal&&PORT_TYPES.has(T))?(z.cove?Math.atan2(z.cove.uz,z.cove.ux):waterDir(z)):null;
    z.gate=0;
    if(T==='airbase'){
      const A=z.air;z.gate=Math.atan2(A.nz,A.nx);
      // a row behind the terminal, guard posts past each runway end, more along the far side of the runway
      for(const o of [0,-8,8,-16,16,-24,24])out.push({x:A.cx+A.nx*(AQ1+6)+A.ux*o,z:A.cz+A.nz*(AQ1+6)+A.uz*o,ang:z.gate,tag:'apron'});
      for(const e of [1,-1])for(const q of [0,7,-7])out.push({x:A.cx+A.ux*e*(A.L/2+11)+A.nx*q,z:A.cz+A.uz*e*(A.L/2+11)+A.nz*q,ang:Math.atan2(A.uz*e,A.ux*e),tag:'end'});
      for(const o of [-10,10,0,-20,20])out.push({x:A.cx+A.nx*(AQ0-6.5)+A.ux*o,z:A.cz+A.nz*(AQ0-6.5)+A.uz*o,ang:z.gate+Math.PI,tag:'far'});
      const s=addStreet(z,z.gate,22,3,null,[A.cx+A.nx*(AQ1+2.5),A.cz+A.nz*(AQ1+2.5)]);if(s){s.pts.unshift([A.cx+A.nx*16,A.cz+A.nz*16]);lineStreet(s,out,{start:0});}
    }else if(T==='fortress'){
      // one gate and a short approach road; bastions hug the walls, the rest sit just outside on level ground
      z.gate=pickGate(z,[0],18,wa!=null?g=>-angD(g,wa)*.15:null);
      const s=addStreet(z,z.gate,20,3);if(s)lineStreet(s,out,{start:2});
      if(z.cove)coveQuays(z,out,16);
      else if(wa!=null){const q=addStreet(z,wa+.9,16,3,null,[z.x+Math.cos(wa)*(z.r+3),z.z+Math.sin(wa)*(z.r+3)]);if(q)lineStreet(q,out,{tag:'quay'});}
      ringSpots(z,out,[z.r+5,z.r+9.5,z.r+14],11,'ring',a=>angD(a,z.gate)<.38);
    }else{
      // Towns and HQs: streets through the gates; Ports add a waterfront street
      const offs=T==='hq'?[0,1.571,3.1416,4.712]:[0,2.513,5.027];
      const len=T==='hq'?34:28;
      z.gate=pickGate(z,offs,len,wa!=null?g=>-angD(g,wa+Math.PI)*.12:null);
      const ranked=offs.map(o=>z.gate+o).sort((a,b)=>streetQuality(z,b,len)-streetQuality(z,a,len));
      if(z.cove)coveQuays(z,out,T==='hq'?26:22);
      else if(wa!=null){
        // waterfront: start on the shore side and run both ways along the coast, holding a steady height above the sea
        const sx=z.x+Math.cos(wa)*(z.r+4),sz=z.z+Math.sin(wa)*(z.r+4);
        for(const sd of [1.571,-1.571]){const q=addStreet(z,wa+sd,T==='hq'?26:22,3,(x,zz)=>Math.abs(heightAt(x,zz)-1.5)*1.2,[sx,sz]);if(q)lineStreet(q,out,{start:4,tag:'quay'});}
      }
      ranked.forEach((a,i)=>{const s=addStreet(z,a,i===0?len:len*.75,i===0?3.4:3);if(s)lineStreet(s,out,{start:i===0?3:1});});
      ringSpots(z,out,[z.r+6,z.r+11],T==='hq'?14:10,'ring');
    }
    ringSpots(z,out,[z.r+6,z.r+8,z.r+10.5,z.r+13,z.r+16,z.r+20,z.r+24.5],16,'fallback');
    return out;
  }
  for(const z of G.zones){
    const ZT=ZTYPES[z.type],want=Object.assign({},ZT.slots);
    if(z.coastal&&z.type==='fortress')want.fort+=PORT.fortressFortSlots;   // Port Fortress: coastal defences
    const n=want.mil+want.eco+want.fort;
    z.plots=[];z.budget=n;
    for(const c of layout(z,n)){if(z.plots.length>=n)break;if(!padFits(c.x,c.z,z,c.ang))continue;
      const pl={i:z.plots.length,x:c.x,z:c.z,y:0,ang:c.ang,fac:null,tag:c.tag};
      {const wc=nearestPassCell(cellOf(c.x,c.z),wpass);if(wc>=0){const w=cellCenter(wc);if(Math.hypot(w.x-c.x,w.z-c.z)<(z.coastal?BALANCE.mapMix.portFallbackReach+15+(z.city?45:0):30))pl.water=w;}}
      z.plots.push(pl);allPlots.push(pl);}
    // plot kinds: defences take the outskirts, spread around the base; economy the plots nearest the centre;
    // military the rest (a Port keeps its military plot nearest the water for the Dockyard)
    const have=z.plots.length,kinds=['fort','mil','eco'],share={};
    let left=have;for(const k of kinds){share[k]=Math.floor(want[k]*have/n);left-=share[k];}
    for(const k of kinds.slice().sort((a,b)=>(want[b]*have/n-share[b])-(want[a]*have/n-share[a])))if(left>0){share[k]++;left--;}
    const free=z.plots.slice(),dc=p=>Math.hypot(p.x-z.x,p.z-z.z),take=p=>free.splice(free.indexOf(p),1);
    z.port=PORT_TYPES.has(z.type)&&z.coastal&&z.plots.some(pl=>pl.water);
    if(z.port&&share.mil>0){const w=free.filter(p=>p.water).sort((a,b)=>Math.hypot(a.water.x-a.x,a.water.z-a.z)-Math.hypot(b.water.x-b.x,b.water.z-b.z))[0];w.kind='mil';take(w);share.mil--;}
    const maxD=Math.max(1,...free.map(dc)),chosen=[];
    for(let k=0;k<share.fort;k++){let best=null,bs=-1e9;
      for(const p of free){const a=Math.atan2(p.z-z.z,p.x-z.x);let sep=TAU;for(const q of chosen)sep=Math.min(sep,angD(a,Math.atan2(q.z-z.z,q.x-z.x)));
        const s=dc(p)/maxD*1.2+(chosen.length?sep:0)+(p.tag==='end'||p.tag==='ring'?.25:0);if(s>bs){bs=s;best=p;}}
      if(!best)break;best.kind='fort';chosen.push(best);take(best);}
    free.sort((a,b)=>dc(a)-dc(b));
    for(let k=0;k<share.eco&&free.length;k++){const p=free.shift();p.kind='eco';}
    for(const p of free)p.kind='mil';
    z.slots={mil:0,eco:0,fort:0};for(const pl of z.plots)z.slots[pl.kind]++;
    z.spots=z.plots;z.plots=[];   // buildings are placed freely now; these laid-out spots are suggestions (and the AI's choices)
  }
  // (v26.27) a suggested site whose biggest hall would sit on a road (a later street cut past it) steps back off the road, or is dropped
  for(const z of G.zones){if(!z.spots)continue;const keep=[];
    for(const q of z.spots){let ok=false;for(let k=0;k<=4&&!ok;k++){const x=q.x+Math.cos(q.ang)*k,zz=q.z+Math.sin(q.ang)*k,B=lotOf('motorpool',x,zz,q.ang,false);
        if(k&&(!passable(x,zz)||heightAt(x,zz)<.75))break;
        if(!streets.some(s0=>lotAny(B,(px,pz)=>streetDist(s0,px,pz)<s0.w/2))){if(k){q.x=x;q.z=zz;}ok=true;}}
      if(ok||q.water)keep.push(q);}
    z.spots=keep;}
  // level the ground under every plot (a flat yard a little wider than the plate) and recheck which cells troops can cross
  G.bridges=(mapDef.necks||[]).filter(n=>n.bridge);
  for(const n of G.bridges){const [ax,az]=n.a,[bx,bz]=n.b,L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L,nx=-uz,nz=ux;
    const wet=s0=>{const x=ax+ux*s0,z=az+uz*s0;return heightAt(x+nx*9,z+nz*9)<0&&heightAt(x-nx*9,z-nz*9)<0;};let s0=0,s1=L;while(s0<L&&!wet(s0))s0+=1;while(s1>0&&!wet(s1))s1-=1;if(s1<=s0)continue;
    const H=Math.max(1.4,Math.min(3.5,(heightAt(ax+ux*(s0-6),az+uz*(s0-6))+heightAt(ax+ux*(s1+6),az+uz*(s1+6)))/2));n.s0=s0;n.s1=s1;n.H=H;
    const loc=(x,z)=>({t:(x-ax)*ux+(z-az)*uz,d:Math.abs((x-ax)*nx+(z-az)*nz)}),span=t=>1-smooth(0,10,Math.max(s0-t,t-s1,0));
    const bx0=Math.min(ax,bx)-16,bx1=Math.max(ax,bx)+16,bz0=Math.min(az,bz)-16,bz1=Math.max(az,bz)+16;
    level(bx0,bz0,bx1,bz1,(x,z)=>{const q=loc(x,z);return q.t<s0-2||q.t>s1+2||q.d<3.6?0:smooth(3.6,6,q.d)*(1-smooth(12,16,q.d));},-2.5);   // sink the causeway's flanks
    level(bx0,bz0,bx1,bz1,(x,z)=>{const q=loc(x,z);return q.d>3.8?0:span(q.t);},H);}   // the deck strip, ramping into the land at each end
  // (v24.2) high bridges (map spans): a road deck HB.deck m over the water on piers, ramping down to the ground over HB.ramp m at
  // each end. The water under it stays open to ships (wpass is untouched); the deck cells are opened to troops and heightAt
  // reads the deck there once the battle starts (deckLive), so units drive across it and ships pass beneath.
  {const HB=BALANCE.highBridge,DW_HALF=HB.half+3.5;DECKS=[];
    for(const n of (mapDef.spans||[])){const [ax,az]=n.a,[bx,bz]=n.b,L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L,nx=-uz,nz=ux;
      const wet=t=>heightAt(ax+ux*t,az+uz*t)<0;let s0=0,s1=L;while(s0<L&&!wet(s0))s0+=1;while(s1>0&&!wet(s1))s1-=1;if(s1<=s0){n.s0=null;continue;}
      s0-=2;s1+=2;const r0=Math.max(0,s0-HB.ramp),r1=Math.min(L,s1+HB.ramp),g=t=>Math.max(.3,heightAt(ax+ux*t,az+uz*t));
      const D={n,ax,az,ux,uz,nx,nz,L,s0,s1,r0,r1,H:HB.deck,hw:HB.half,g0:g(r0),g1:g(r1)};DECKS.push(D);Object.assign(n,{s0,s1,r0,r1,H:HB.deck,high:true});}
    for(const D of DECKS){const m=(D.s0+D.s1)/2,cx=D.ax+D.ux*m,cz=D.az+D.uz*m;   // (v24.3) the pylon's caisson in mid-channel: ships go round it
      for(let j=Math.floor((cz-8-Z0)/CELL);j<=Math.floor((cz+8-Z0)/CELL);j++)for(let i=Math.floor((cx-8-X0)/CELL);i<=Math.floor((cx+8-X0)/CELL);i++){if(i<0||j<0||i>=GW||j>=GH)continue;
        const x=X0+(i+.5)*CELL-cx,z=Z0+(j+.5)*CELL-cz;if(Math.abs(x*D.ux+z*D.uz)<4&&Math.abs(x*D.nx+z*D.nz)<DW_HALF)wpass[j*GW+i]=0;}}
    G.bridges=G.bridges.concat(DECKS.map(D=>D.n));G.decks=DECKS;
    if(DECKS.length){deckCell=new Uint8Array(GW*GH);
      for(const D of DECKS)for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const x=X0+(i+.5)*CELL,z=Z0+(j+.5)*CELL,t=(x-D.ax)*D.ux+(z-D.az)*D.uz;if(t<D.r0-1||t>D.r1+1)continue;
        const d=Math.abs((x-D.ax)*D.nx+(z-D.az)*D.nz);if(d>D.hw+1.6)continue;const k=j*GW+i;
        if(d<=D.hw-.4&&t>=D.r0&&t<=D.r1){deckCell[k]=hv[j*VW+i]<.15||hv[j*VW+i+1]<.15||hv[(j+1)*VW+i]<.15||hv[(j+1)*VW+i+1]<.15?2:1;if(deckCell[k]===2)pass[k]=1;}
        else if(!deckCell[k])deckCell[k]=3;}   // 3: just beside the deck (heightAt reads the deck there too, so edges blend; troops cannot stand there over water)
      G.deckCell=deckCell;G.deckY=deckY;}}
  for(const p of allPlots){let sm=0,c=0;for(let b=0;b<TAU;b+=1.05){sm+=heightAt(p.x+Math.cos(b)*2.5,p.z+Math.sin(b)*2.5);c++;}const H=Math.max(.8,sm/c);
    level(p.x-7.5,p.z-7.5,p.x+7.5,p.z+7.5,(x,zz)=>{const d=Math.hypot(x-p.x,zz-p.z);return d>7.5?0:1-smooth(4.2,7.5,d);},H);}
  repass();
  for(const p of allPlots)p.y=heightAt(p.x,p.z);
  // ---- the city round each Town: towers inside the walls, blocks of flats outside them, getting lower further out ----
  G.city=[];G.spurs=[];
  function cityBlock(x,zz,r,on){for(let j=Math.floor((zz-r-Z0)/CELL);j<=Math.floor((zz+r-Z0)/CELL);j++)for(let i=Math.floor((x-r-X0)/CELL);i<=Math.floor((x+r-X0)/CELL);i++){
      if(i<0||j<0||i>=GW||j>=GH)continue;if(Math.hypot(X0+(i+.5)*CELL-x,Z0+(j+.5)*CELL-zz)<=r)cityCell[j*GW+i]=on?1:0;}blockArea(x,zz,r,on);}
  // city blocks a road, railway or station ended up running through (the renderer lays those, the same on every screen) come down
  G.dropProps=list=>{for(const q of list){const k=map.props.indexOf(q);if(k<0)continue;map.props.splice(k,1);
      for(const c of q.circles){const i0=Math.floor((c.x-c.r-X0)/CELL)-1,i1=Math.floor((c.x+c.r-X0)/CELL)+1,j0=Math.floor((c.z-c.r-Z0)/CELL)-1,j1=Math.floor((c.z+c.r-Z0)/CELL)+1;
        for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(i>=0&&j>=0&&i<GW&&j<GH)touched.add(j*GW+i);}}
    for(const k of [...touched])if(plotSave.has(k))touched.delete(k);repass();};
  G.dropCity=ids=>{for(const i of ids){const c=G.city[i];if(!c||c.gone)continue;c.gone=true;cityBlock(c.x,c.z,c.br*.85,false);}};
  if(mapDef.palette!=='moon'){const CITY=BALANCE.city,MW=MEGA_W,hsh=(x,z)=>{const v=Math.sin(x*12.9898+z*78.233)*43758.5453;return v-Math.floor(v);};
   const segD=(x,z,s0)=>{let m=1e9;for(let i=1;i<s0.pts.length;i++){const [ax,az]=s0.pts[i-1],[bx,bz]=s0.pts[i],dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz||1;let t=((x-ax)*dx+(z-az)*dz)/L2;t=Math.max(0,Math.min(1,t));m=Math.min(m,Math.hypot(ax+dx*t-x,az+dz*t-z));}return m;};
   const sd2=(x,z,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz||1;let t=((x-ax)*dx+(z-az)*dz)/L2;t=Math.max(0,Math.min(1,t));return Math.hypot(ax+dx*t-x,az+dz*t-z);};
   const PCs=MW?Array.from({length:MW.n},(_,q)=>[Math.cos(q/MW.n*TAU),Math.sin(q/MW.n*TAU)]):[];
   const polyOD=(a,b)=>{let od=-1e9,fk=0;for(let q=0;q<PCs.length;q++){const v=a*PCs[q][0]+b*PCs[q][1];if(v>od){od=v;fk=q;}}return [od,fk];};
   for(const z of G.zones){if(z.type!=='town'||!z.city)continue;const st=streets.filter(s0=>s0.zone===z.id),spurs=[];
     const BW=z.bigWall?wallOf(z):null,bst=BW?BW.towers.map(tw=>{const sa=tw[0]+tw[2]*BW.mega.stair,sb=tw[1]+tw[3]*BW.mega.stair;return [sa,sb,sa+tw[2]*4.2,sb+tw[3]*4.2];}):[];
     if(BW&&MW){const g=z.gate||0,P=r=>[z.x+Math.cos(g)*r,z.z+Math.sin(g)*r],g0=P(MW.ap+MW.thick+1);let gs=null,gd=4;   // (v26.77) the gate street, out through the great wall
       for(const s0 of st){if(s0.quay||s0.pts.length<2)continue;for(const p of s0.pts.slice(0,2)){const d=Math.hypot(p[0]-g0[0],p[1]-g0[1]);if(d<gd){gd=d;gs=s0;}}}
       if(gs){let k=gs.pts.findIndex(p=>Math.abs(wallLocal(z,p[0],p[1])[1])>2.5);if(k<0)k=gs.pts.length;gs.pts=gs.pts.slice(0,Math.max(k,1)).concat([P(BW.ap+BW.thick+10)]);}}
     if(BW){const RB=(BW.ap+BW.thick+BW.fat.out)/Math.cos(Math.PI/BW.n)+3;   // the rocks, ruins and wrecks inside the great wall (and under it) are cleared away
       G.dropProps(map.props.filter(q=>q.type!=='site'&&q.circles.some(c=>Math.hypot(c.x-z.x,c.z-z.z)<RB+c.r)));}
     // elevated highways off the wall top, out over the sprawl: only where the whole run is dry, open land clear of streets and pads
     if(MW)for(const k of MW.mega.spurFaces){const t=(z.gate||0)+k/MW.n*TAU,c=Math.cos(t),sn=Math.sin(t),r0=MW.ap+1,r1=r0+MW.mega.spurLen;let ok=true;
       for(let r=MW.ap+MW.thick+1;r<=r1+3&&ok;r+=2){const x=z.x+c*r,zz=z.z+sn*r;
         if(heightAt(x,zz)<.9||!passable(x,zz)||inCorr(x,zz,3))ok=false;
         else if(streets.some(q=>segD(x,zz,q)<q.w/2+2.8)||allPlots.some(p=>Math.hypot(p.x-x,p.z-zz)<6.4)||G.zones.some(o=>o!==z&&Math.hypot(o.x-x,o.z-zz)<o.r+(o.type==='town'&&o.city?megaR+4:12)))ok=false;}
       if(ok&&Math.abs(heightAt(z.x+c*r1,z.z+sn*r1)-heightAt(z.x,z.z))>3)ok=false;
       if(!ok)continue;const piers=[];for(let r=MW.ap+MW.thick+5;r<r1-5;r+=6.5){const x=z.x+c*r,zz=z.z+sn*r;piers.push([x,zz]);cityBlock(x,zz,.75,true);}
       const sp={zid:z.id,x0:z.x+c*r0,z0:z.z+sn*r0,x1:z.x+c*r1,z1:z.z+sn*r1,ang:t,piers};spurs.push(sp);G.spurs.push(sp);}
     // the stair towers up to the guard posts (and the ground at their feet), in the wall's own frame
     const stairs=MW?MW.towers.map(tw=>{const sa=tw[0]+tw[2]*MW.mega.stair,sb=tw[1]+tw[3]*MW.mega.stair;return [sa,sb,sa+tw[2]*4.2,sb+tw[3]*4.2];}):[];
     for(const ring of CITY.rings){const inner=ring.out==null,R=inner?ring.in:(MW?megaR:z.r)+ring.out,n=inner?Math.round(360/ring.step):Math.max(4,Math.round(TAU*R/ring.gap)),br=ring.half*1.42;
       for(let k=0;k<n;k++){const a=k/n*TAU+(inner?(z.gate||0):hsh(z.x+R,z.z)*.8),x=z.x+Math.cos(a)*R,zz=z.z+Math.sin(a)*R;
         if(MW){const [la,lb]=wallLocal(z,x,zz),[od,fk]=polyOD(la,lb),fat=MW.fat&&MW.fat.faces.includes(fk);
           if(inner?(od>MW.ap-(fat?MW.fat.in:MW.inner)-br-.6||Math.hypot(la,lb)<5.2+br):od<MW.ap+MW.thick+(fat?MW.fat.out:0)+br+1.4)continue;   // clear of the wall (and the square)
           if(la>0&&Math.abs(lb)<MW.gateHalf+br+1.6)continue;                                  // the way in through the gate stays open
           if(stairs.some(q=>Math.hypot(q[0]-la,q[1]-lb)<br+2.2||Math.hypot(q[2]-la,q[3]-lb)<br+1.6))continue;}
         if(BW){const [la,lb]=wallLocal(z,x,zz);let od=-1e9,fk=0;for(let q=0;q<BW.n;q++){const v=la*Math.cos(q/BW.n*TAU)+lb*Math.sin(q/BW.n*TAU);if(v>od){od=v;fk=q;}}
           if(od>BW.ap-(BW.fat.faces.includes(fk)?BW.fat.in:BW.inner)-br-2.5||bst.some(q=>Math.hypot(q[0]-la,q[1]-lb)<br+2.2||Math.hypot(q[2]-la,q[3]-lb)<br+1.6))continue;}
         if(spurs.some(p=>sd2(x,zz,p.x0,p.z0,p.x1,p.z1)<br+3.4))continue;                       // under a highway
         if(st.some(s0=>segD(x,zz,s0)<s0.w/2+br+(inner?1.4:4.4)))continue;                    // streets (and the houses that line them)
         if((z.spots||[]).some(q=>Math.hypot(q.x-x,q.z-zz)<br+5.5))continue;                  // building pads
         if(G.city.some(c=>Math.hypot(c.x-x,c.z-zz)<c.br+br+(inner?1.6:1.4)))continue;
         if(G.zones.some(o=>o!==z&&Math.hypot(o.x-x,o.z-zz)<(o.type==='town'&&o.city&&MW?megaR+br+3:o.r+12)))continue;
         if(heightAt(x,zz)<1||!passable(x,zz))continue;let ok=true,lo=1e9,hi=-1e9;
         for(let b=0;b<TAU;b+=.785){const px=x+Math.cos(b)*br,pz=zz+Math.sin(b)*br;if(!passable(px,pz)||heightAt(px,pz)<.8){ok=false;break;}const h=heightAt(px,pz);lo=Math.min(lo,h);hi=Math.max(hi,h);}
         if(!ok||hi-lo>2.4)continue;
         const q=hsh(x,zz),hh=ring.h[0]+(ring.h[1]-ring.h[0])*q;
         G.city.push({x,z:zz,y:lo,half:ring.half*(.88+.24*hsh(zz,x)),h:hh,ang:a+(hsh(x+1,zz)<.5?0:Math.PI/4),br,zone:z.id,tier:ring.tier});
         cityBlock(x,zz,br*.85,true);}}}}
  // ---- buildings: placed by Construction Rovers anywhere within range of a base ----
  const BLD=BALANCE.build;let plotSeq=1;
  // ---- trees: Construction Rovers cut them down for money (the renderer hands over where its trees stand, the same on every screen) ----
  const HV=BALANCE.harvest,TF=BALANCE.treeFall;G.trees=[];G.treesCut=[];var treeCnt=null,treeIn=null;
  function setTrees(list){if(G.trees.length||!Array.isArray(list))return;for(const p of list)if(isFinite(p[0])&&isFinite(p[1]))G.trees.push({id:G.trees.length,x:+p[0],z:+p[1],wood:HV.pool,max:HV.pool});
    treeCnt=new Uint8Array(GW*GH);treeIn=new Array(GW*GH);for(const t of G.trees){const k=treeCell(t.x,t.z);if(k<0)continue;if(treeCnt[k]<255)treeCnt[k]++;(treeIn[k]||(treeIn[k]=[])).push(t.id);}}
  // (v26.4) where the trees stand (a 2.5 m grid of standing-tree counts): cover and concealment for infantry, blasts knock them down
  function treeCell(x,z){const i=Math.floor((x-X0)/CELL),j=Math.floor((z-Z0)/CELL);return i<0||j<0||i>=GW||j>=GH?-1:j*GW+i;}
  function treeDown(t){if(t.down)return;t.down=true;const k=treeCell(t.x,t.z);if(k>=0&&treeCnt[k])treeCnt[k]--;}
  function treesNear(x,z){if(!treeCnt)return 0;const i=Math.floor((x-X0)/CELL),j=Math.floor((z-Z0)/CELL);let n=0;
    for(let b=j-1;b<=j+1;b++)for(let a=i-1;a<=i+1;a++)if(a>=0&&b>=0&&a<GW&&b<GH)n+=treeCnt[b*GW+a];return n;}
  G.treesNear=treesNear;G.treeBlast=(x,z,r)=>treeBlast(x,z,r);
  function treeBlast(x,z,rad){if(!treeIn||!(rad>0))return;const i0=Math.max(0,Math.floor((x-rad-X0)/CELL)),i1=Math.min(GW-1,Math.floor((x+rad-X0)/CELL)),j0=Math.max(0,Math.floor((z-rad-Z0)/CELL)),j1=Math.min(GH-1,Math.floor((z+rad-Z0)/CELL));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*GW+i;if(!treeCnt[k])continue;for(const id of treeIn[k]){const t=G.trees[id];if(t.down)continue;const dx=t.x-x,dz=t.z-z;if(dx*dx+dz*dz>rad*rad)continue;
      const k=1-Math.sqrt(dx*dx+dz*dz)/rad;t.k=k;t.fall=rad>=TF.shredR&&k>1-TF.shredIn?3:k>1-TF.snapIn?2:1;   // shredded, snapped or toppled
      t.wood=0;t.bx=x;t.bz=z;treeDown(t);emit('tree',t);}}}
  function treeNear(x,z,r){let best=null,bd=r*r;for(const t of G.trees){if(t.wood<=0)continue;const dx=t.x-x,dz=t.z-z,d=dx*dx+dz*dz;if(d<bd){bd=d;best=t;}}return best;}
  // one rover's harvesting: walk to the tree, cut it (money flows in as the wood comes off), then move on to the nearest one left
  function harvestTick(u,dt){
    let t=G.trees[u.harvest];
    if(!t||t.wood<=0){t=t?treeNear(t.x,t.z,HV.next):null;u.chopping=false;if(!t){u.harvest=null;return false;}u.harvest=t.id;u.hvTries=0;u.hvMoveT=0;}
    const d=Math.hypot(t.x-u.x,t.z-u.z);
    if(d<=HV.reach){if(u.mode==='move')setIdle(u);u.chopping=true;u.hvTries=0;u.ang=angLerp(u.ang,Math.atan2(t.z-u.z,t.x-u.x),dt*4);u.ax=u.x;u.az=u.z;u.cpath=null;
      if(t.wood>=t.max)G.treesCut.push(t.id);
      const take=Math.min(t.wood,HV.rate*dt);t.wood-=take;F[u.f].money+=take;F[u.f].harvested=(F[u.f].harvested||0)+take;
      if(t.wood<=1e-6){t.wood=0;treeDown(t);emit('tree',t);}
      return true;}
    u.chopping=false;
    if(u.mode!=='move'&&G.time>=(u.hvMoveT||0)){
      if((u.hvTries=(u.hvTries||0)+1)>HV.tries){u.harvest=null;return false;}   // can't get to it
      u.hvMoveT=G.time+HV.retry;const a=Math.atan2(u.z-t.z,u.x-t.x);orderMove([u],t.x+Math.cos(a)*(HV.reach-1.2),t.z+Math.sin(a)*(HV.reach-1.2),false);}
    return false;}
  // ---- attack area: units given a circle take out every enemy they can see inside it, nearest first ----
  function areaPick(u){const A=u.area;let best=null,bd=Infinity;
    for(const o of G.units){if(!o.alive||!hostile(o.f,u.f)||o.landed||o.onDeck||o.emerge||o.def.covert)continue;
      const dx=o.x-A.x,dz=o.z-A.z,rr=A.r+(o.def.rad||0);if(dx*dx+dz*dz>rr*rr)continue;
      if(!canHurt(u.def,o)||!sees(u.f,o.x,o.z))continue;
      const d=(o.x-u.x)*(o.x-u.x)+(o.z-u.z)*(o.z-u.z);if(d<bd){bd=d;best=o;}}
    return best;}
  function orderArea(units,a){
    if(!Array.isArray(a)||a.length<3||!a.every(v=>isFinite(v)))return;const x=+a[0],z=+a[1],r=Math.max(2,Math.min(60,+a[2]));
    for(const u of units){if(!u.alive||u.def.builder||u.def.static)continue;u.area={x,z,r};const t=areaPick(u);
      if(t)orderAttack([u],t);else{u.area=null;orderMove([u],x,z,true);}}}
  // ---- an HQ taken: the beaten army's other bases and its units go to whoever took it ----
  function handOver(from,to){
    if(from==null||to==null||from===to||!F[from]||!F[to])return;
    const zs=G.zones.filter(q=>q.owner===from);for(const q of zs)captureZone(q,to,true);
    let n=0;
    for(const u of G.units){if(!u.alive||u.f!==from||u.def.static||u.def.struct||u.def.bturret||u.def.rail)continue;
      u.f=to;u.forced=null;u.target=null;u.garrison=null;u.group=null;u.guard=null;u.area=null;u.job=null;u.jq=null;u.harvest=null;u.building=false;u.chopping=false;
      u.home=null;u.zoneMade=null;if(!u.def.plane)setIdle(u);n++;emit('convert',u,from);}
    log(`${F[to].name} took ${F[from].name}'s HQ: ${zs.length} base${zs.length===1?'':'s'} and ${n} unit${n===1?'':'s'} change sides`,to);
    emit('handover',from,to,zs.length,n);}
  const plotOf=(z,pi)=>z?z.plots.find(p=>p.i===pi)||null:null;
  function footH(x,zz){let sm=0,c=0;for(let b=0;b<TAU;b+=1.05){sm+=heightAt(x+Math.cos(b)*2.2,zz+Math.sin(b)*2.2);c++;}return Math.max(.8,sm/c);}
  function waterNear(x,zz){const wc=nearestPassCell(cellOf(x,zz),wpass);if(wc<0)return null;const w=cellCenter(wc);return Math.hypot(w.x-x,w.z-zz)<9.5?w:null;}
  function newPlot(z,x,zz,ang,type){const D=FACILITIES[type];
    const p={i:plotSeq++,x,z:zz,y:footH(x,zz),ang,kind:D.slot,fac:null,zone:z.id};
    const w=waterNear(x,zz);if(w)p.water=w;
    z.plots.push(p);return p;}
  function attachBody(z,p){if(!p.fac||p.fac.type==='pillbox'||p.fac.type==='aa'||p.fac.type==='flamer'||(p.body&&p.body.alive))return;const BH=BALANCE.buildingHp;
    const u=spawnUnit('bld',z.owner,p.x,p.z);u.x=p.x;u.z=p.z;u.ang=p.ang;u.plot=p;u.zone=z;u.maxHp=u.hp=Math.round((BH.base+FACILITIES[p.fac.type].cost*BH.perCost)*(p.fac.level>1?BH.lvl2:1));p.body=u;}
  function removePlot(z,p){const k=z.plots.indexOf(p);if(k<0)return;
    if(p.body&&p.body.alive){p.body.plot=null;p.body.alive=false;emit('death',p.body);}
    if(p.fac&&p.fac.unit&&p.fac.unit.alive){p.fac.unit.plot=null;p.fac.unit.alive=false;emit('death',p.fac.unit);}
    if(p.fac&&(p.blocked||p.fac.state!=='building'))blockPlot(p,false);
    z.plots.splice(k,1);p.fac=null;p.gone=true;
    for(const u of G.units)if(u.job&&u.job.pi===p.i){u.job=null;u.building=false;}
    emit('facility',p,z);}
  // where a building may go: level, dry, open ground in range of the base, clear of other buildings, bases and airfields
  // do two foundations (6.6 x 5 m slabs, turned to face ang) overlap, with gap m kept clear round each?
  function footOverlap(x,zz,ang,q,gap){const F0=BALANCE.build.foot,h0=F0[0]/2+gap,h1=F0[1]/2+gap,qa=q.ang||0,
      A=[[-Math.sin(ang),Math.cos(ang)],[Math.cos(ang),Math.sin(ang)]],Bq=[[-Math.sin(qa),Math.cos(qa)],[Math.cos(qa),Math.sin(qa)]],dx=q.x-x,dz=q.z-zz;
    for(const n of A.concat(Bq)){const ra=h0*Math.abs(A[0][0]*n[0]+A[0][1]*n[1])+h1*Math.abs(A[1][0]*n[0]+A[1][1]*n[1]),rb=h0*Math.abs(Bq[0][0]*n[0]+Bq[0][1]*n[1])+h1*Math.abs(Bq[1][0]*n[0]+Bq[1][1]*n[1]);
      if(Math.abs(dx*n[0]+dz*n[1])>ra+rb)return false;}return true;}
  // (v26.27) lots: an oriented box per building. u points along the plot facing (out from the base: the back), the open front faces -u.
  function lotOf(type,x,zz,ang,apron){const L=BALANCE.lots,F=(BALANCE.plotFoot||{})[type]||(L.smallT.includes(type)?L.small:L.def);
    const back=F[0],front=F[0]+(apron!==false&&L.prod.includes(type)?L.apron:0),c=Math.cos(ang||0),sn=Math.sin(ang||0),off=(back-front)/2;
    return {x:x+c*off,z:zz+sn*off,u:[c,sn],v:[-sn,c],d:(back+front)/2,w:F[1]};}
  const plotLot=(q,apron)=>lotOf(q.fac&&q.fac.type,q.x,q.z,q.ang,apron);
  function lotsHit(A,B,gap){const dx=B.x-A.x,dz=B.z-A.z,r=(o,n)=>(o.d+gap)*Math.abs(o.u[0]*n[0]+o.u[1]*n[1])+(o.w+gap)*Math.abs(o.v[0]*n[0]+o.v[1]*n[1]);
    for(const n of [A.u,A.v,B.u,B.v])if(Math.abs(dx*n[0]+dz*n[1])>r(A,n)+r(B,n))return false;return true;}
  function lotAny(A,fn){for(let i=-1;i<=1;i+=.5)for(let j=-1;j<=1;j+=.5)if(fn(A.x+A.u[0]*A.d*i+A.v[0]*A.w*j,A.z+A.u[1]*A.d*i+A.v[1]*A.w*j))return true;return false;}
  // the building whose lot (with its apron) covers this point, if any (pad widens it)
  function inLot(x,zz,pad){pad=pad||0;for(const z of G.zones){if(Math.abs(z.x-x)>z.r+45||Math.abs(z.z-zz)>z.r+45)continue;
      for(const q of z.plots){if(Math.abs(q.x-x)>10+pad||Math.abs(q.z-zz)>10+pad)continue;const A=plotLot(q),dx=x-A.x,dz=zz-A.z;
        if(Math.abs(dx*A.u[0]+dz*A.u[1])<A.d+pad&&Math.abs(dx*A.v[0]+dz*A.v[1])<A.w+pad)return q;}}return null;}
  G.inLot=inLot;G.lotOf=lotOf;
  // (v26.27) solid buildings: a point (with a body radius) inside any building's body box, sites included, exact to the corner
  function solidAt(x,zz,r){for(const z of G.zones){if(Math.abs(z.x-x)>z.r+42||Math.abs(z.z-zz)>z.r+42)continue;
      for(const q of z.plots){if(!q.fac||q.gone)continue;if(Math.abs(q.x-x)>7+r||Math.abs(q.z-zz)>7+r)continue;const A=plotLot(q,false),dx=x-A.x,dz=zz-A.z;
        if(Math.abs(dx*A.u[0]+dz*A.u[1])<A.d+r&&Math.abs(dx*A.v[0]+dz*A.v[1])<A.w+r)return true;}}return false;}
  G.solidAt=solidAt;
  // a free parking slot for a unit near (x,zz): rings of slots spaced by its size, on open ground, off every building lot, clear of
  // where friendly ground units stand or are heading to park, so arrivals line up instead of stacking on one spot
  function parkSlot(u,x,zz){const L=BALANCE.lots,sz=o=>o.def.armor==='inf'?L.parkInf:o.def.armor==='hvy'?L.parkHvy:L.parkVeh,s=sz(u),inf=u.def.armor==='inf';
    const near=G.units.filter(o=>o!==u&&o.alive&&o.f===u.f&&!isAir(o)&&!o.def.naval&&!o.def.static&&Math.abs((o.park?o.park.x:o.x)-x)<L.rings*s+5&&Math.abs((o.park?o.park.z:o.z)-zz)<L.rings*s+5);
    for(let ring=0;ring<L.rings;ring++){const n=ring?ring*6:1;
      for(let k=0;k<n;k++){const a=k/n*TAU+ring*.37,px=x+Math.cos(a)*ring*s,pz=zz+Math.sin(a)*ring*s;
        if(!passable(px,pz)||heightAt(px,pz)<.6||inLot(px,pz,inf?.3:1)||nearHatch(px,pz,L.hatch-.5+s*.3))continue;
        let busy=false;for(const o of near){const qx=o.park?o.park.x:o.x,qz=o.park?o.park.z:o.z,r=(s+sz(o))*.45;if(Math.abs(qx-px)<r&&Math.abs(qz-pz)<r&&Math.hypot(qx-px,qz-pz)<r){busy=true;break;}}
        if(!busy)return {x:px,z:pz};}}
    return {x,z:zz};}
  function parkMove(u,x,zz,amove){const p=parkSlot(u,x,zz);orderMove([u],p.x,p.z,amove);u.park=p;return p;}
  function siteErr(z,x,zz,ang,type){if(ang==null||!isFinite(ang))ang=Math.atan2(zz-z.z,x-z.x);
    const LT=BALANCE.lots,meL=lotOf(type,x,zz,ang),meB=lotOf(type,x,zz,ang,false);
    const d=Math.hypot(x-z.x,zz-z.z);
    if(d>z.r+BLD.radius)return `Too far from ${z.name}. Build within the dashed ring.`;
    if(d<z.r+BLD.minFromCentre)return 'Too close to the base itself.';
    // steep ground and rocks or rubble in the way no longer stop a build: the builders level and clear the site first (sitePrep)
    if(heightAt(x,zz)<.75||!dryAt(x,zz))return 'Needs dry, open ground.';
    let lo=1e9,hi=-1e9;
    for(let b=0;b<TAU;b+=.785){const px=x+Math.cos(b)*2.8,pz=zz+Math.sin(b)*2.8;const h=heightAt(px,pz);if(h<.6)return 'Too close to the water.';lo=Math.min(lo,h);hi=Math.max(hi,h);}
    if(hi-lo>6)return 'Too sheer even to level: pick a gentler spot.';
    if(wallCell){const onWall=(px,pz)=>{const c=cellOf(px,pz);return c>=0&&wallCell[c];};if(onWall(x,zz))return 'A fortress wall is in the way.';for(let b=0;b<TAU;b+=.785)if(onWall(x+Math.cos(b)*2.8,zz+Math.sin(b)*2.8))return 'A fortress wall is in the way.';}
    for(const o of G.zones){if(o!==z&&Math.hypot(o.x-x,o.z-zz)<o.r+5)return `Too close to ${o.name}.`;
      for(const q of o.plots)if(Math.abs(q.x-x)<16&&Math.abs(q.z-zz)<16&&(Math.hypot(q.x-x,q.z-zz)<BLD.spacing||lotsHit(meB,plotLot(q),LT.gap/2)||lotsHit(meL,plotLot(q,false),LT.gap/2)))return 'Too close to another building: leave its yard clear.';}
    for(const s0 of streets)if(lotAny(meB,(px,pz)=>streetDist(s0,px,pz)<s0.w/2+LT.road))return 'Keep the road clear.';
    if(wallCell&&lotAny(meL,(px,pz)=>{const c=cellOf(px,pz);return c>=0&&wallCell[c];}))return 'A fortress wall is in the way of its yard.';
    {const h=hatchSpot(z);if(lotAny(meL,(px,pz)=>Math.hypot(px-h.x,pz-h.z)<LT.hatch))return 'Keep the deploy hatch clear.';}
    if(G.trenches&&G.trenches.length&&lotAny(meB,(px,pz)=>inTrench(px,pz)))return 'A trench is in the way.';
    if(inCorr(x,zz,3))return 'Keep the airfield clear.';
    if(G.city&&G.city.some(c=>Math.hypot(c.x-x,c.z-zz)<c.br+3.2))return 'City blocks are in the way.';
    if(G.railMask){const r=BALANCE.sectors.railClear;for(let b=0;b<TAU;b+=.785){const c=cellOf(x+Math.cos(b)*r,zz+Math.sin(b)*r);if(c>=0&&G.railMask[c])return 'The railway is in the way.';}const c0=cellOf(x,zz);if(c0>=0&&G.railMask[c0])return 'The railway is in the way.';}
    return null;}
  // does this spot need site preparation (levelling steep ground, clearing rocks or rubble) before building?
  function dryAt(x,zz){const c=cellOf(x,zz);return !(c>=0&&wpass[c]);}
  const PREP_R=3.2,PREP_FADE=4.4;
  function propsAt(x,zz,r){return map.props.filter(q=>q.circles.some(c=>Math.hypot(c.x-x,c.z-zz)<c.r+r));}
  function sitePrep(x,zz){let lo=1e9,hi=-1e9,blocked=!passable(x,zz);
    for(let b=0;b<TAU;b+=.785){const px=x+Math.cos(b)*2.8,pz=zz+Math.sin(b)*2.8;if(!passable(px,pz))blocked=true;const h=heightAt(px,pz);lo=Math.min(lo,h);hi=Math.max(hi,h);}
    const props=propsAt(x,zz,PREP_R);
    if(hi-lo<=1.9&&!blocked&&!props.length)return null;
    return {level:hi-lo>1.2||blocked,clear:props.length,steep:hi-lo>1.9};}
  // flatten the ground to its average height and knock down any rocks, ruins or wrecks on the site, then reopen the cells
  function prepSite(x,zz){let s=heightAt(x,zz),n=1;for(let b=0;b<TAU;b+=.785){s+=heightAt(x+Math.cos(b)*2.8,zz+Math.sin(b)*2.8);n++;}
    const H=Math.max(.95,s/n);
    level(x-PREP_FADE,zz-PREP_FADE,x+PREP_FADE,zz+PREP_FADE,(px,pz)=>{const d=Math.hypot(px-x,pz-zz);return d>PREP_FADE?0:1-smooth(PREP_R,PREP_FADE,d);},H);
    for(const q of propsAt(x,zz,PREP_R)){const k=map.props.indexOf(q);if(k<0)continue;map.props.splice(k,1);
      for(const c of q.circles){const i0=Math.floor((c.x-c.r-X0)/CELL)-1,i1=Math.floor((c.x+c.r-X0)/CELL)+1,j0=Math.floor((c.z-c.r-Z0)/CELL)-1,j1=Math.floor((c.z+c.r-Z0)/CELL)+1;
        for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(i>=0&&j>=0&&i<GW&&j<GH)touched.add(j*GW+i);}
      emit('propgone',q);}
    for(let j=Math.floor((zz-PREP_FADE-Z0)/CELL)-1;j<=Math.floor((zz+PREP_FADE-Z0)/CELL)+1;j++)for(let i=Math.floor((x-PREP_FADE-X0)/CELL)-1;i<=Math.floor((x+PREP_FADE-X0)/CELL)+1;i++)if(i>=0&&j>=0&&i<GW&&j<GH)touched.add(j*GW+i);
    for(const k of [...touched])if(plotSave.has(k))touched.delete(k);   // neighbouring buildings keep their footprint blocked
    repass();emit('terrain',x,zz,PREP_FADE+CELL);}
  // can this army put this building at this base at all (ignoring the exact spot)?
  function canPlaceType(f,zid,type){
    {const L=G.civ&&civLocked(f,type);if(L)return `Needs ${L.name} (research it in the Nation screen).`;}
    const z=G.zones[zid],D=FACILITIES[type];
    if(!z||z.owner!==f)return 'Build near a base you own.';if(!D)return 'Unknown building.';
    if(D.only&&!D.only.includes(z.type))return `Only at: ${D.only.map(t=>ZTYPES[t].label).join(', ')}.`;
    if(D.port&&!z.port)return 'Only Port bases can build this.';
    if(z.contested)return 'Cannot build while the base is under attack.';
    if(z.plots.length>=z.budget)return `${z.name} is full: ${z.budget} buildings.`;
    if(isDefence(type)&&atCap(f))return 'Unit cap reached. Pillboxes and AA emplacements count toward it.';
    if(F[f].money<D.cost)return `Need $${D.cost}.`;
    return null;}
  function canPlace(f,zid,type,x,zz,ang){
    const e=canPlaceType(f,zid,type);if(e)return e;
    const z=G.zones[zid],se=siteErr(z,x,zz,ang,type);if(se)return se;
    if(FACILITIES[type].coastal&&!waterNear(x,zz))return 'A Dockyard must sit at the water\'s edge.';
    return null;}
  function place(f,zid,type,x,zz,ang,ids,q){
    if(!(isFinite(x)&&isFinite(zz)&&isFinite(ang)))return {ok:false,err:'Bad spot.'};
    const err=canPlace(f,zid,type,x,zz,ang);if(err)return {ok:false,err};
    const z=G.zones[zid],D=FACILITIES[type];F[f].money-=D.cost;
    const prep=sitePrep(x,zz);if(prep)prepSite(x,zz);   // level steep ground / clear the way first: it adds to the build time
    const p=newPlot(z,x,zz,ang,type);p.fac={type,level:1,state:'building',t:0,T:D.time*(prep?1.3:1),prodT:0,prodI:0,pstate:'idle',unit:null};if(prep)p.prepped=prep;
    blockPlot(p,true);   // (v26.27) the site is fenced off from the start: troops path round it, builders work from its edge
    if(q){   // queued (Shift): rovers that are busy add the site to the end of their queue; any idle ones start on it now
      const rs=(ids||[]).map(id=>G.units.find(u=>u.id===id)).filter(u=>u&&u.alive&&u.f===f&&u.def.builder);
      const busy=rs.filter(u=>u.job||(u.jq&&u.jq.length)),idle=rs.filter(u=>!busy.includes(u));
      p.queued=busy.length>0&&!idle.length;
      for(const u of busy)(u.jq=u.jq||[]).push({zid:z.id,pi:p.i});
      attachBody(z,p);emit('facility',p,z);if(idle.length)assignBuilders(f,idle.map(u=>u.id),z,p);return {ok:true,pi:p.i,queued:p.queued};}
    for(const id of ids||[]){const u=G.units.find(o=>o.id===id);if(u&&u.def.builder)u.jq=null;}   // a plain order replaces the queue
    attachBody(z,p);emit('facility',p,z);assignBuilders(f,ids||[],z,p);return {ok:true,pi:p.i};}
  // send rovers to a site: they drive to its edge and work while they stand there
  function assignBuilders(f,ids,z,p){
    const rs=ids.map(id=>G.units.find(u=>u.id===id)).filter(u=>u&&u.alive&&u.f===f&&u.def.builder);
    if(rs.length&&p.queued){p.queued=false;emit('facility',p,z);}
    rs.forEach((u,k)=>{u.harvest=null;u.chopping=false;u.job={zid:z.id,pi:p.i};u.building=false;
      const a=Math.atan2(u.z-p.z,u.x-p.x)+(k-(rs.length-1)/2)*.9;orderMove([u],p.x+Math.cos(a)*(BLD.reach-1.5),p.z+Math.sin(a)*(BLD.reach-1.5),false);u.job={zid:z.id,pi:p.i};});
    return rs.length;}
  function builders(p){let n=0;for(const u of G.units)if(u.alive&&u.building&&u.job&&u.job.pi===p.i)n++;return n;}
  // (v25.64) how fast a building's construction or upgrade is going right now, in seconds of work per second (0: on hold, i.e. no
  // rover on a construction site, or the base contested or attacked lately), exactly as updateFacilities advances it; and the time
  // it still needs at that rate (null while on hold). one: as if one rover were on it (for a site that is waiting for one)
  function buildRate(z,p,one){const f=p&&p.fac;if(!f||f.state==='ready'||z.owner===null)return 0;if(z.contested||G.time-z.threatT<CAP.threatPause)return 0;
    if(f.state!=='building')return 1;const n=one?Math.max(1,builders(p)):builders(p);if(!n)return 0;
    return Math.pow(n,BLD.stack)*(G.units.some(u=>u.alive&&u.building&&u.job&&u.job.pi===p.i&&u.job.zid===z.id&&u.flagW>G.time)?FB.wave:1)*(G.civ?civBuildK(z.owner):1);}
  function buildEta(z,p,one){const f=p&&p.fac,r=buildRate(z,p,one);return f&&r>0?Math.max(0,f.T-f.t)/r:null;}
  G.buildRate=buildRate;G.buildEta=buildEta;
  function roverSlots(z){let n=0;for(const u of G.units)if(u.alive&&u.def.builder&&u.roverHome===z.id&&u.f===z.owner)n++;if(z.rq)for(const q of z.rq)if(q.type==='rover')n++;return {n,cap:z.type==='hq'?BLD.roverAtHQ:BLD.roverPerBase};}
  function roverCount(f){let n=0;for(const u of G.units)if(u.alive&&u.f===f&&u.def.builder)n++;return n;}

  // ---- units ----
  function spawnUnit(type,f,x,z,o){
    const def=UTYPES[type];const p=def.air?{x,z}:snapPassable(x,z,def.naval?seaGrid(HULL[type]||(def.rad||2)*1.4):def.amph?amphGrid(pass):pass);
    const u={id:G.nextId++,type,def,f,x:p.x,z:p.z,ang:rnd()*6.28,hp:def.hp,maxHp:def.hp,alive:true,
      mode:'idle',path:null,pi:0,target:null,forced:null,cd:rnd()*def.rof,acqT:rnd()*.35,
      garrison:null,group:null,ax:p.x,az:p.z,cpath:null,cpi:0,repathT:0,stuckT:0,lx:p.x,lz:p.z,
      needRepath:false,dest:null,hitT:-9,born:G.time,deployed:false,deployT:0};
    if(def.sq){u.sqN=def.sqN;u.sqM=def.sq.mem.slice();}   // (v25.27) men left in the squad (v25.28: and who they are)
    if(def.armor==='inf'&&!def.static&&G.factions&&G.factions[f]&&G.factions[f].player)u.stance='hold';   // (v25.45) player infantry hold their ground by default (no skirmishing off on their own; Aggressive in the Orders tab)
    if(o)Object.assign(u,o);
    if(G.civ&&f!=null&&!def.static&&!def.struct){const k=1+civEff(f,'hp');if(k!==1){u.maxHp=u.hp=Math.round(u.maxHp*k);}}
    G.units.push(u);emit('spawn',u);
    return u;
  }
  function garrisonCount(z){let n=0;for(const u of G.units)if(u.alive&&u.garrison===z.id)n++;return n;}
  function addGarrison(z,type){
    const a=rnd()*6.28,r=z.r*(.25+rnd()*.55);let gx=z.x+Math.cos(a)*r,gz=z.z+Math.sin(a)*r;
    if(z.yard&&z.yard.length){const c=cellCenter(z.yard[Math.floor(rnd()*z.yard.length)]);gx=c.x;gz=c.z;}   // walled: somewhere in the courtyard
    const u=spawnUnit(type,z.owner,gx,gz);
    u.garrison=z.id;u.zoneMade=z.id;u.garFlag=true;return toughen(u,z);
  }
  function garrisonCap(z){return Math.max(2,Math.round(ZTYPES[z.type].garrison*BALANCE.drill.capK[(z.drill||1)-1]));}
  // the ground units this base can garrison right now, cheapest first
  function garrisonPool(z){const DRL=BALANCE.drill,L=(z.drill||1)-1,set=new Set(DRL.militia);
    for(const p of z.plots){const f=p.fac;if(!f||f.state==='building'||!FACILITIES[f.type].prod)continue;for(const t of FACILITIES[f.type].prod.seq)set.add(t);}
    return [...set].filter(t=>{const d=UTYPES[t];return d&&!d.air&&!d.naval&&!d.plane&&!d.builder&&!d.noRecruit&&rosterOf(z).includes(t)&&d.cost<=DRL.maxCost[L];}).sort((a,b)=>UTYPES[a].cost-UTYPES[b].cost);}
  // pick the next garrison unit: a mix that leans toward the best the base can field, topping up whatever it has least of
  function garrisonType(z){const pool=garrisonPool(z);if(!pool.length)return 'rifle';const have={};
    for(const u of G.units)if(u.alive&&u.zoneMade===z.id)have[u.type]=(have[u.type]||0)+1;
    let best=pool[0],bs=-1e9;pool.forEach((t,i)=>{const w=1+i*.6,sc=w/(1+(have[t]||0))+rnd()*.3;if(sc>bs){bs=sc;best=t;}});return best;}
  // garrison troops are tougher at Fortresses and HQs: that is what makes a base hard to crack
  function toughen(u,z){const k=ZTYPES[z.type].garrisonHp;if(k!==1){u.maxHp=u.hp=u.def.hp*k;}return u;}
  // ---- walled bases (BALANCE.walls): solid walls and one gate. The courtyard and gate lane are open to the owner's team
  // (to everyone while the base is neutral or its gate is down); each team paths on its own copy of the passability grid.
  function wallLocal(z,x,zz){const g=z.gate||0,c=Math.cos(g),s=Math.sin(g),dx=x-z.x,dz=zz-z.z;return [dx*c+dz*s,dz*c-dx*s];}
  function wallWorld(z,a,b){const g=z.gate||0,c=Math.cos(g),s=Math.sin(g);return {x:z.x+a*c-b*s,z:z.z+a*s+b*c};}
  function zoneOpenTo(z,t){return z.owner===null||z.breached||F[z.owner].team===t;}
  function refreshGate(z){if(!teamPass)return;for(const k of z.wallCells){for(let t=0;t<teamPass.length;t++)teamPass[t][k]=zoneOpenTo(z,t)?pass[k]:0;syncDer(k);}}
  function syncCell(k){if(teamPass){const zc=cellZone[k],z=zc?G.zones[zc-1]:null;for(let t=0;t<teamPass.length;t++)teamPass[t][k]=z&&!zoneOpenTo(z,t)?0:pass[k];}syncDer(k);}
  function makeGate(z){const WL=BALANCE.walls,p=wallWorld(z,z.wall.front+.4,0);
    const u=spawnUnit('bld',z.owner,p.x,p.z);u.x=u.lx=u.ax=p.x;u.z=u.lz=u.az=p.z;u.ang=z.gate||0;u.gateOf=z.id;
    u.maxHp=u.hp=Math.round(z.wall.gateHp*WL.gateHpLevel[(z.drill||1)-1]*(WL.gateK||1));z.gateU=u;z.breached=false;refreshGate(z);return u;}
  function gateTick(z){const WL=BALANCE.walls;
    if(z.owner!==null&&z.gateU&&!z.gateU.alive){z.gateU=null;z.breached=true;z.breachT=G.time;refreshGate(z);log(`The gate of ${z.name} is down!`,z.owner);emit('gateBreach',z);}
    if(z.owner!==null&&z.breached&&!z.gateU&&!(G.rush&&allied(z.owner,G.rush.def))&&G.time-z.breachT>WL.rebuild&&G.time-(z.threatT==null?-1e9:z.threatT)>WL.rebuildQuiet){makeGate(z);log(`${z.name}: the gate is rebuilt`,z.owner);}
    if(z.gateU&&z.gateU.alive){const mh=Math.round(z.wall.gateHp*WL.gateHpLevel[(z.drill||1)-1]*(WL.gateK||1));if(mh!==z.gateU.maxHp){z.gateU.hp*=mh/z.gateU.maxHp;z.gateU.maxHp=mh;}}
    if(z.breached){z.gateOpen=1;return;}
    const g=wallWorld(z,z.wall.front,0);let near=false;   // open while a unit allowed through is close by
    query(g.x,g.z,WL.openR,u=>{if(!near&&!u.def.air&&!u.def.naval&&!u.def.struct&&!u.def.static&&!u.inTower&&!(u.man&&u.man.ph!=='go')&&zoneOpenTo(z,F[u.f].team))near=true;});   // (v25.8) not for troops up on the walls
    if(near)z.gateHold=G.time;z.gateOpen=G.time-z.gateHold<WL.holdOpen?1:0;}
  // a walled Town has outgrown its walls: workshops lean on the outside of the barrier and houses, sheds, tank stands and
  // container yards spread beyond it. They are map props: troops walk round them, and builders clear one like a rock when
  // a new building goes up on it. Placed from a per-town seed so every player's game gets the same ones.
  if(BALANCE.walls.types.includes('town'))for(const z of G.zones){if(z.type!=='town')continue;const W=wallOf(z);
    let sd=(Math.imul(z.id+1,2654435761)+977)>>>0;const r=()=>(sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967296;
    const mine=[],R0=W.ap+W.thick+1.5,zy=heightAt(z.x,z.z);
    const put=(ang,rr,w,d,h,kind)=>{const x=z.x+Math.cos(ang)*rr,zz=z.z+Math.sin(ang)*rr,rad=Math.hypot(w,d)/2*.82;
      if(angD(ang,z.gate)<.5||!passable(x,zz))return false;const hh=heightAt(x,zz);if(hh<.9||Math.abs(hh-zy)>1.4)return false;
      for(let b=0;b<TAU;b+=1.05)if(!passable(x+Math.cos(b)*rad,zz+Math.sin(b)*rad))return false;
      for(const p of allPlots)if(Math.hypot(p.x-x,p.z-zz)<rad+4.6)return false;
      for(const st of streets)if(streetDist(st,x,zz)<st.w/2+rad+1)return false;
      if(inCorr(x,zz,rad+2))return false;
      for(const sp of G.spurs){const dx=sp.x1-sp.x0,dz=sp.z1-sp.z0,L2=dx*dx+dz*dz||1;let t=((x-sp.x0)*dx+(zz-sp.z0)*dz)/L2;t=Math.max(0,Math.min(1,t));if(Math.hypot(sp.x0+dx*t-x,sp.z0+dz*t-zz)<rad+3.2)return false;}
      for(const o of G.zones)if(o!==z&&Math.hypot(o.x-x,o.z-zz)<o.r+rad+8)return false;
      for(const q of map.props)for(const c of q.circles)if(Math.hypot(c.x-x,c.z-zz)<c.r+rad+1.2)return false;
      const p={type:kind,x,z:zz,rot:ang,v:r(),h:hh,w,d,ht:h,town:z.id,circles:[{x,z:zz,r:rad}]};
      for(let j=Math.floor((zz-rad-1-Z0)/CELL);j<=Math.floor((zz+rad+1-Z0)/CELL);j++)for(let i=Math.floor((x-rad-1-X0)/CELL);i<=Math.floor((x+rad+1-X0)/CELL);i++){
        if(i<0||j<0||i>=GW||j>=GH)continue;if(Math.hypot(X0+(i+.5)*CELL-x,Z0+(j+.5)*CELL-zz)<=rad+.3)pass[j*GW+i]=0;}
      map.props.push(p);mine.push(p);return true;};
    for(const f of [3,5,7,9]){const d=1.7+r()*.5;put(z.gate+Math.round(f*W.n/12)/W.n*TAU+(r()-.5)*.12,R0+d/2-.4,3.4+r()*1.2,d,1.5+r()*.6,'leanto');}   // lean-tos on the barrier
    for(let k=0;k<90&&mine.length<14;k++){const ang=z.gate+(r()<.6?(r()<.5?1:-1)*(.6+r()*1.4):r()*TAU),rr=R0+2.5+Math.pow(r(),1.5)*11,t=r();
      if(t<.45)put(ang,rr,2.6+r()*1.4,2.2+r()*.8,2+Math.floor(r()*2)*1.3,'block');
      else if(t<.75)put(ang,rr,2.8+r()*1.2,2+r()*.6,1.6+r()*.5,'leanto');
      else if(t<.88)put(ang,rr,3.4,2.2,1.7,'tanks');
      else put(ang,rr,3.6,2.4,1.4,'yard');}
  }
  // Every walled base stands on ground levelled to its own height across its whole wall footprint (plus a margin, then
  // easing back into the land over padFade m): no wall hangs over water or a slope, and no hill pokes through one.
  {const WL=BALANCE.walls,WT=new Set(WL.types),PADM=WL.padMargin,PADF=WL.padFade;
    for(const z of G.zones){if(!WT.has(z.type))continue;const W=wallOf(z),FO=W.fat?W.fat.out:0,R=Math.hypot(W.half,Math.max(W.front,-W.back))+W.thick+FO+PADM+PADF+2;
      const PC=[],PS=[];if(W.shape==='poly')for(let q=0;q<W.n;q++){PC.push(Math.cos(q/W.n*TAU));PS.push(Math.sin(q/W.n*TAU));}
      const out=(a,b)=>{const ab=Math.abs(b);if(W.shape==='oct')return Math.max(Math.abs(a),ab,(Math.abs(a)+ab)*.7071)-W.ap-W.thick;
        if(W.shape==='poly'){let od=-1e9,fk=0;for(let q=0;q<W.n;q++){const v=a*PC[q]+b*PS[q];if(v>od){od=v;fk=q;}}return od-W.ap-W.thick-(W.fat&&W.fat.faces.includes(fk)?W.fat.out:0);}
        return Math.max(a-W.front-W.thick,W.back-W.thick-a,ab-W.half-W.thick);};
      const H=Math.max(WL.padMinH,z.y);z.y=H;
      level(z.x-R,z.z-R,z.x+R,z.z+R,(x,zz)=>{const lb=wallLocal(z,x,zz),e=out(lb[0],lb[1])-PADM;return e<=0?1:e>=PADF?0:1-smooth(0,PADF,e);},H);}
    // (v25.25) every building plot outside the walls gets a level pad: flat out to padR, easing back into the land over padF
    {const PR=WL.plotPad||4.6,PF=WL.plotFade||4;for(const p of allPlots){if(cellZone&&false)continue;const h0=heightAt(p.x,p.z);if(h0<.6)continue;let s=0,n=0;
        for(let b=0;b<TAU;b+=.785){const h=heightAt(p.x+Math.cos(b)*2.5,p.z+Math.sin(b)*2.5);if(h>=.6){s+=h;n++;}}const H=n?(s+h0)/(n+1):h0;
        level(p.x-PR-PF,p.z-PR-PF,p.x+PR+PF,p.z+PR+PF,(x,zz)=>{const d=Math.hypot(x-p.x,zz-p.z);return d<=PR?1:d>=PR+PF?0:1-smooth(0,PF,d-PR);},H);}}
    repass();for(const p of allPlots)p.y=heightAt(p.x,p.z);
    for(const c of G.city){let lo=1e9;for(let b=0;b<TAU;b+=.785)lo=Math.min(lo,heightAt(c.x+Math.cos(b)*c.br,c.z+Math.sin(b)*c.br));c.y=lo;}}
  {const WL=BALANCE.walls,WT=new Set(WL.types);
    cellZone=new Int16Array(GW*GH);wallCell=new Uint8Array(GW*GH);
    const NTEAM=F.reduce((m,f)=>Math.max(m,f.team),0)+1;
    for(const z of G.zones){if(!WT.has(z.type))continue;const W=wallOf(z);
      Object.assign(z,{wall:W,walled:true,breached:false,breachT:-1e9,gateOpen:0,gateHold:-1e9,gateU:null,wallCells:[],yard:[]});
      const FO=W.fat?W.fat.out:0,R=Math.hypot(W.half+W.thick+1+FO,Math.max(W.front,-W.back)+W.thick+1+FO),edge=W.thick+.6;
      const PC=[],PS=[];if(W.shape==='poly')for(let q=0;q<W.n;q++){PC.push(Math.cos(q/W.n*TAU));PS.push(Math.sin(q/W.n*TAU));}
      for(let j=Math.max(0,Math.floor((z.z-R-Z0)/CELL));j<=Math.min(GH-1,Math.floor((z.z+R-Z0)/CELL));j++)
        for(let i=Math.max(0,Math.floor((z.x-R-X0)/CELL));i<=Math.min(GW-1,Math.floor((z.x+R-X0)/CELL));i++){
          const k=j*GW+i,lb=wallLocal(z,X0+(i+.5)*CELL,Z0+(j+.5)*CELL),a=lb[0],b=lb[1],ab=Math.abs(b);
          const oct=W.shape==='oct',poly=W.shape==='poly';let od=oct?Math.max(Math.abs(a),ab,(Math.abs(a)+ab)*.7071):0,fk=-1;   // octagon: distance in apothems
          if(poly){od=-1e9;for(let q=0;q<W.n;q++){const v=a*PC[q]+b*PS[q];if(v>od){od=v;fk=q;}}}   // n-gon: distance to the face it lies in front of
          const fat=poly&&W.fat&&W.fat.faces.includes(fk);
          if(oct?od>W.ap+edge:poly?od>W.ap+edge+(fat?W.fat.out:0):(a<W.back-edge||a>W.front+edge||ab>W.half+edge))continue;
          const inner=oct?od<W.ap-W.inner:poly?od<W.ap-(fat?W.fat.in:W.inner):(a>W.back+W.inner&&a<W.front-W.inner&&ab<W.half-W.inner),lane=ab<W.gateHalf&&a>0;
          const blocked=(!inner&&!lane)||(inner&&(W.blocks.some(q=>a>q[0]&&a<q[1]&&b>q[2]&&b<q[3])||(W.towers&&W.towers.some(t=>Math.abs(a-t[0])<.9&&Math.abs(b-t[1])<.9))));
          const pitB=inner&&z.type==='fortress'&&FORT_LAYOUT.v2&&FORT_LAYOUT.pits.some(q=>Math.hypot(a-q[0]*FORT_LAYOUT.k,b-q[1]*FORT_LAYOUT.k)<BALANCE.manning.battery.pitR);   // (v25.59, Keegan) the gun pits are solid: troops path round them
          if(blocked||pitB){pass[k]=0;wallCell[k]=1;continue;}
          if(cellZone[k])continue;
          cellZone[k]=z.id+1;z.wallCells.push(k);if(inner&&!lane&&pass[k]&&!(W.yardR&&Math.hypot(a,b)>W.yardR))z.yard.push(k);}
    }
    teamPass=[];for(let t=0;t<NTEAM;t++)teamPass.push(new Uint8Array(pass));
    for(const z of G.zones)if(z.walled){refreshGate(z);if(z.owner!==null)makeGate(z);}
  }
  // the highest ground on the map sets the planes' cruise height (they fly level, see unitY)
  {let mx=0;for(let k=0;k<hv.length;k++)if(hv[k]>mx)mx=hv[k];G.maxH=mx;G.cruiseY=Math.max(PLANE_ALT,mx+BALANCE.flight.planeClear);}
  // ---- sector railways: one closed loop per sector, through a station built outside the wall of every base in it ----
  // Laid once, deterministically, from the map (every multiplayer screen builds the same track). Stations sit on the wall
  // face that looks into the sector (never the gate face); the stretches between them are routed over dry, gentle ground,
  // clear of walls, building spots, rocks and airfields, and kept off other sectors' track. Track never blocks movement.
  const railMask=new Uint8Array(GW*GH);G.rails=[];G.railMask=railMask;
  if(G.sectors.length){
    const facesOf=W=>W.shape==='poly'?Array.from({length:W.n},(_,k)=>k*TAU/W.n):W.shape==='oct'?[0,1,2,3,4,5,6,7].map(k=>k*TAU/8):[0,1,2,3].map(k=>k*TAU/4);
    const faceExt=(W,phi)=>{if(W.shape==='oct')return W.ap+W.thick;
      if(W.shape==='poly'){const k=((Math.round(phi/(TAU/W.n))%W.n)+W.n)%W.n;return W.ap+W.thick+.3+(W.fat&&W.fat.faces.includes(k)?W.fat.out:0);}
      const c=Math.cos(phi),s=Math.sin(phi);return Math.abs(c)>Math.abs(s)?(c>0?W.front:-W.back)+W.thick:W.half+W.thick;};
    const spotNear=(x,zz,r)=>allPlots.some(p=>Math.abs(p.x-x)<r&&Math.hypot(p.x-x,p.z-zz)<r);
    const propNear=(x,zz,r)=>map.props.some(q=>q.circles.some(c=>Math.abs(c.x-x)<c.r+r&&Math.hypot(c.x-x,c.z-zz)<c.r+r));
    // cost of laying track on each cell (Infinity: never)
    const RC=new Float32Array(GW*GH);
    for(let k=0;k<GW*GH;k++){const i=k%GW,j=(k-i)/GW,x=X0+(i+.5)*CELL,zz=Z0+(j+.5)*CELL,h=heightAt(x,zz);
      if(cellZone[k]||wallCell[k]||i<3||j<3||i>GW-4||j>GH-4){RC[k]=Infinity;continue;}
      if(h<SEC.railMinH){RC[k]=(mapDef.railWater||SEC.railWater);continue;}   // (v23.99) water: a railway bridge, dear but possible (cramped coasts)
      const sl=Math.abs(heightAt(x+CELL,zz)-heightAt(x-CELL,zz))+Math.abs(heightAt(x,zz+CELL)-heightAt(x,zz-CELL));
      RC[k]=1+sl*SEC.railSlope+Math.max(0,h-5)*.6+(pass[k]?0:14);}
    const bump=(x,zz,r,c)=>{for(let j=Math.max(0,Math.floor((zz-r-Z0)/CELL));j<=Math.min(GH-1,Math.floor((zz+r-Z0)/CELL));j++)for(let i=Math.max(0,Math.floor((x-r-X0)/CELL));i<=Math.min(GW-1,Math.floor((x+r-X0)/CELL));i++){
      const k=j*GW+i;if(Math.hypot(X0+(i+.5)*CELL-x,Z0+(j+.5)*CELL-zz)<=r)RC[k]+=c;}};
    for(const p of allPlots)bump(p.x,p.z,4.5,9);
    for(const z of G.zones)if(z.air)for(let t=-z.air.L/2-8;t<=z.air.L/2+8;t+=3)for(let q=AQ0-4;q<=AQ1+4;q+=3)bump(z.air.cx+z.air.ux*t+z.air.nx*q,z.air.cz+z.air.uz*t+z.air.nz*q,2.2,60);
    for(const st of streets)for(const [x,zz] of st.pts)bump(x,zz,2.2,3);   // cross streets, don't run along them
    // A* over the cost grid
    const Rg=new Float64Array(GW*GH),Rp=new Int32Array(GW*GH),Rs=new Uint32Array(GW*GH),Rc=new Uint32Array(GW*GH);let Rk=0;
    const HI=[],HF=[];
    const hp=(i,f)=>{HI.push(i);HF.push(f);let k=HI.length-1;while(k>0){const p=(k-1)>>1;if(HF[p]<=HF[k])break;[HI[p],HI[k]]=[HI[k],HI[p]];[HF[p],HF[k]]=[HF[k],HF[p]];k=p;}};
    const hpop=()=>{const r=HI[0],li=HI.pop(),lf=HF.pop();if(HI.length){HI[0]=li;HF[0]=lf;let k=0;for(;;){const l=2*k+1,rr=l+1;let m=k;if(l<HI.length&&HF[l]<HF[m])m=l;if(rr<HI.length&&HF[rr]<HF[m])m=rr;if(m===k)break;[HI[m],HI[k]]=[HI[k],HI[m]];[HF[m],HF[k]]=[HF[k],HF[m]];k=m;}}return r;};
    function routeR(ax,az,bx,bz,own){const s=cellOf(ax,az),t=cellOf(bx,bz);if(s<0||t<0)return null;Rk++;HI.length=HF.length=0;
      const ti=t%GW,tj=(t-ti)/GW;Rs[s]=Rk;Rg[s]=0;Rp[s]=-1;hp(s,0);let found=false,it=0;
      while(HI.length){const c=hpop();if(Rc[c]===Rk)continue;Rc[c]=Rk;if(c===t){found=true;break;}if(++it>GW*GH)break;
        const ci=c%GW,cj=(c-ci)/GW;
        for(const d of DIRS){const ni=ci+d[0],nj=cj+d[1];if(ni<0||nj<0||ni>=GW||nj>=GH)continue;const nc=nj*GW+ni;if(Rc[nc]===Rk)continue;
          let w=RC[nc];if(nc!==t&&w===Infinity)continue;if(w===Infinity)w=1;if(railMask[nc])w+=SEC.railAvoid;if(own)w+=own[nc];
          const ng=Rg[c]+d[2]*w;if(Rs[nc]!==Rk||ng<Rg[nc]){Rs[nc]=Rk;Rg[nc]=ng;Rp[nc]=c;hp(nc,ng+Math.hypot(ni-ti,nj-tj));}}}
      if(!found)return null;const cells=[];for(let c=t;c>=0;c=Rp[c])cells.push(c);cells.reverse();
      return cells;}
    // (v23.94) a leg routed the way a railway is surveyed: a search over position AND heading (hybrid A*) whose moves are
    // straights and arcs of radius SEC.railRmin, from the end of one platform (running on along it) to the start of the next
    // (arriving along it). It can only make wide curves, so it swings out round a base to come in the right way instead of
    // hooking back at the platform. Returns points every ~1.5 m, or null (then the cell A* is used).
    const HYB={NB:16};
    // Dubins CSC (turn, straight, turn at radius R) from (p,a) to (q,b): the shortest of LSL, RSR, LSR, RSL as points every ~1.5 m
    function dubins(p,a,q,b,R){let best=null,bl=1e18;
      for(const s1 of [1,-1])for(const s2 of [1,-1]){const c1=[p[0]-Math.sin(a)*R*s1,p[1]+Math.cos(a)*R*s1],c2=[q[0]-Math.sin(b)*R*s2,q[1]+Math.cos(b)*R*s2];
        const dx=c2[0]-c1[0],dz=c2[1]-c1[1],D=Math.hypot(dx,dz);let th;
        if(s1===s2){th=Math.atan2(dz,dx);}else{if(D<2*R)continue;th=Math.atan2(dz,dx)+s1*Math.asin(2*R/D)*-1*-1;th=Math.atan2(dz,dx)-s1*Math.acos(2*R/D)+s1*Math.PI/2;}
        // tangent heading th: leave circle 1 at heading th, arrive on circle 2 at heading th
        const h=th,t1=((s1*(h-a))%TAU+TAU)%TAU,t2=((s2*(b-h))%TAU+TAU)%TAU;
        const e1=[c1[0]+Math.sin(h)*R*s1,c1[1]-Math.cos(h)*R*s1],e2=[c2[0]+Math.sin(h)*R*s2,c2[1]-Math.cos(h)*R*s2];
        const L=Math.hypot(e2[0]-e1[0],e2[1]-e1[1]);if(((e2[0]-e1[0])*Math.cos(h)+(e2[1]-e1[1])*Math.sin(h))<-.5)continue;
        if(t1>SEC.railDubinsMax||t2>SEC.railDubinsMax)continue;   // never a loop-the-loop
        const tot=R*(t1+t2)+L;if(tot<bl){bl=tot;best={s1,s2,h,t1,t2,c1,c2,e1,e2,L};}}
      if(!best)return null;const {s1,s2,t1,t2,e1,e2,L}=best,out=[];
      let ang=a,x=p[0],z=p[1];const arc=(s,t)=>{const m=Math.max(1,Math.ceil(t*R/1.5));for(let k=0;k<m;k++){ang+=s*t/m;x+=Math.cos(ang-s*t/m/2)*2*R*Math.sin(t/m/2);z+=Math.sin(ang-s*t/m/2)*2*R*Math.sin(t/m/2);out.push([x,z]);}};
      arc(s1,t1);const m=Math.max(1,Math.ceil(L/1.5));for(let k=1;k<=m;k++){out.push([e1[0]+(e2[0]-e1[0])*k/m,e1[1]+(e2[1]-e1[1])*k/m]);}x=e2[0];z=e2[1];arc(s2,t2);
      out.len=bl;return out;}
    function routeH(A,ua,B,ub,own){const NB=HYB.NB,dA=TAU/NB,R=SEC.railRmin,stepL=R*dA,HC=4,HW=Math.ceil(WORLD_W/HC)+2,HH=Math.ceil(WORLD_H/HC)+2;
      const bin=a=>((Math.round(a/dA)%NB)+NB)%NB,key=(x,z,b)=>((Math.floor((z-Z0)/HC)*HW+Math.floor((x-X0)/HC))*NB+b);
      const NX=[],NZ=[],NA=[],NP=[],NG=[],NK=[];const seen=new Map(),H=[],HFv=[];
      const push=(i,f)=>{H.push(i);HFv.push(f);let k=H.length-1;while(k>0){const p=(k-1)>>1;if(HFv[p]<=HFv[k])break;[H[p],H[k]]=[H[k],H[p]];[HFv[p],HFv[k]]=[HFv[k],HFv[p]];k=p;}};
      const pop=()=>{const r=H[0],li=H.pop(),lf=HFv.pop();if(H.length){H[0]=li;HFv[0]=lf;let k=0;for(;;){const l=2*k+1,rr=l+1;let m=k;if(l<H.length&&HFv[l]<HFv[m])m=l;if(rr<H.length&&HFv[rr]<HFv[m])m=rr;if(m===k)break;[H[m],H[k]]=[H[k],H[m]];[HFv[m],HFv[k]]=[HFv[k],HFv[m]];k=m;}}return r;};
      const a0=Math.atan2(ua[1],ua[0]),bA=Math.atan2(ub[1],ub[0]);
      const add=(x,z,a,p,g,k)=>{const i=NX.length;NX.push(x);NZ.push(z);NA.push(a);NP.push(p);NG.push(g);NK.push(k);return i;};
      const hEst=(x,z,a)=>{const d=Math.hypot(B[0]-x,B[1]-z);return d+Math.abs(Math.atan2(Math.sin(bA-a),Math.cos(bA-a)))*R*.5*Math.min(1,40/(d+1));};
      const nearEnd=(x,z)=>Math.hypot(x-A[0],z-A[1])<SEC.railEndFree||Math.hypot(x-B[0],z-B[1])<SEC.railEndFree;   // the platform ends sit by the wall: the first and last few metres may cross the base's margin
      let tail=null;const st0=add(A[0],A[1],a0,-1,0,0);push(st0,hEst(A[0],A[1],a0)*SEC.railHybW);let it=0,goal=-1;
      while(H.length&&it++<SEC.railHybMax){const i=pop(),x=NX[i],z=NZ[i],a=NA[i],kk=key(x,z,bin(a));if(seen.has(kk)&&seen.get(kk)<=NG[i]-1e-9&&i!==st0)continue;seen.set(kk,NG[i]);
        if(Math.hypot(B[0]-x,B[1]-z)<SEC.railDubinsR&&(it%3===0||it<3))for(const RR of (it>SEC.railHybMax*.5?[R,R*.55]:[R])){const dp=dubins([x,z],a,B,bA,RR);   // close enough: try to finish with one smooth Dubins curve (a tighter one late in a hard search)
          if(dp&&dp.len<Math.hypot(B[0]-x,B[1]-z)*2.2+R*2&&dp.every(q=>{const ce=cellOf(q[0],q[1]);return ce>=0&&(RC[ce]!==Infinity||nearEnd(q[0],q[1]));})){goal=i;tail=dp;break;}}
        if(goal>=0)break;
        for(const k of [-1,0,1,-2,2]){let px=x,pz=z,pa=a,c=0,okm=true;const n=4,sl=stepL/n;   // |k| 2: half the radius, only where nothing wider fits
          for(let s=0;s<n;s++){pa+=k*dA/n;px+=Math.cos(pa-k*dA/n/2)*sl;pz+=Math.sin(pa-k*dA/n/2)*sl;const ce=cellOf(px,pz);if(ce<0){okm=false;break;}const inf=RC[ce]===Infinity;if(inf&&!nearEnd(px,pz)){okm=false;break;}
            c+=sl/CELL*((inf?6:RC[ce])+(railMask[ce]?SEC.railAvoid:0)+(own?own[ce]:0));}
          if(!okm)continue;const g=NG[i]+c*CELL/1+(k?SEC.railHybTurn:0)+(Math.abs(k)>1?SEC.railHybTight:0),j=add(px,pz,pa,i,g,k),k2=key(px,pz,bin(pa));
          if(seen.has(k2)&&seen.get(k2)<=g)continue;push(j,g+hEst(px,pz,pa)*SEC.railHybW);}}
      if(goal<0)return null;const chain=[];for(let i=goal;i>=0;i=NP[i])chain.push(i);chain.reverse();
      const out=[[A[0],A[1]]];for(let c=1;c<chain.length;c++){const i=chain[c],p=chain[c-1],k=NK[i],m=5;   // densify each move
        let x=NX[p],z=NZ[p],a=NA[p];for(let s=0;s<m;s++){a+=k*dA/m;x+=Math.cos(a-k*dA/m/2)*stepL/m;z+=Math.sin(a-k*dA/m/2)*stepL/m;out.push([x,z]);}}
      if(tail)for(const q of tail)out.push(q);out.push([B[0],B[1]]);return out;}
    // the old way, kept as a fallback: every other cell, rounded off later
    const cellPts=cells=>{const out=[];for(let i=0;i<cells.length;i+=2){const p=cellCenter(cells[i]);out.push([p.x,p.z]);}const e=cellCenter(cells[cells.length-1]);out.push([e.x,e.z]);return out;};
    // string-pull an A* cell path: from each kept cell jump to the farthest later one (up to railPullMax m) that a straight run
    // reaches over easy ground, off this loop's band and other track. The line runs straight between real bends instead of
    // wandering from cell to cell round every bump in the cost grid.
    function pullPts(cells,own){const P=cells.map(c=>cellCenter(c)),g=cells.map(c=>Rg[c]),out=[[P[0].x,P[0].z]];
      // a straight run is taken when it costs little more than the A* path it replaces (railPull x, plus a little)
      const segCost=(a,b)=>{const L=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.ceil(L/(CELL*.4)));let s=0;
        for(let k=1;k<n;k++){const c=cellOf(a.x+(b.x-a.x)*k/n,a.z+(b.z-a.z)*k/n);if(c<0||RC[c]===Infinity)return Infinity;s+=RC[c]+(railMask[c]?SEC.railAvoid:0)+own[c];}
        return s*L/n/CELL;};
      for(let i=0;i<P.length-1;){let j=i+1;for(let k=P.length-1;k>i+1;k--){if(Math.hypot(P[k].x-P[i].x,P[k].z-P[i].z)>SEC.railPullMax)continue;
          if(segCost(P[i],P[k])<=(g[k]-g[i])*SEC.railPull+1.5){j=k;break;}}
        out.push([P[j].x,P[j].z]);i=j;}
      return out;}
    // a finished loop only runs over ground track may be laid on (never through a wall, a base or the sea)
    const railFits=(q,open)=>{let bad=0;for(let i=0;i<q.length-(open?1:0);i++){const a=q[i],b=q[(i+1)%q.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));
      for(let k=0;k<n;k++){const c=cellOf(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n);if(c<0||RC[c]===Infinity)if(++bad>3)return false;}}return true;};
    // a base's station: on the wall face that looks most toward the sector's middle, clear of water, spots and rocks
    // (v23.94) nb = {pv,nx}: the bases before and after this one on the loop. How far the line must turn leaving the platform
    // for the next base and arriving from the last one (the better way round); a face that makes the loop hook back is dear
    const runTurn=(P,sg,nb)=>{const X=SEC.platformLen+SEC.platformRun,a=P(-sg*X),b=P(sg*X),ux=b[0]-a[0],uz=b[1]-a[1],A=(x,z)=>Math.acos(Math.max(-1,Math.min(1,(x*ux+z*uz)/(Math.hypot(x,z)*Math.hypot(ux,uz)||1))));
      return Math.max(A(nb.nx[0]-b[0],nb.nx[1]-b[1]),A(a[0]-nb.pv[0],a[1]-nb.pv[1]));};   // the sharper of the two ends: a tip of the loop turns half at each end, never all at one
    // (v23.94) can a line run on from p heading a (or curve off either way at the minimum radius) for a train's length?
    const endClear=(p,a)=>{for(const [k,R] of [[0,1],[1,SEC.railRmin],[-1,SEC.railRmin],[1,SEC.railRmin*.5],[-1,SEC.railRmin*.5]]){let ok2=true;for(let d=SEC.railEndFree;d<=SEC.railEndFree+26;d+=2){const t=k*d/R,x=k?p[0]+(Math.sin(a+t)-Math.sin(a))*R*k:p[0]+Math.cos(a)*d,zz=k?p[1]-(Math.cos(a+t)-Math.cos(a))*R*k:p[1]+Math.sin(a)*d,c=cellOf(x,zz);if(c<0||RC[c]===Infinity){ok2=false;break;}}if(ok2)return true;}return false;};
    const runCost=(P,sg,nb)=>{const X=SEC.platformLen+SEC.platformRun,a=P(-sg*X),b=P(sg*X),h=Math.atan2(b[1]-a[1],b[0]-a[0]);
      return (nb?SEC.railHook*Math.max(0,runTurn(P,sg,nb)-SEC.railHookOK):0)+(endClear(b,h)?0:SEC.railEndPen)+(endClear(a,h+Math.PI)?0:SEC.railEndPen);};
    function station(z,cx,cz,tv,nb){const W=z.wall;if(!W)return null;const to=Math.atan2(cz-z.z,cx-z.x);let best=null,bs=1e9;
      for(const phi of facesOf(W)){if(angD(phi,0)<(W.shape==="poly"?.9:1.2))continue;const d=faceExt(W,phi)+SEC.platform+(W.mega?1.6:0),c=Math.cos(phi),s=Math.sin(phi);
        let sc=angD((z.gate||0)+phi,to)*(nb?4:12);if(tv&&!nb){const ga=(z.gate||0)+phi;sc+=SEC.railAlign*(1-Math.abs(-Math.sin(ga)*tv[0]+Math.cos(ga)*tv[1]));}   // (v23.93) a platform that runs the way the loop is going
        {const P=t=>{const p=wallWorld(z,c*d-s*t,s*d+c*t);return [p.x,p.z];};sc+=Math.min(runCost(P,1,nb),runCost(P,-1,nb));}   // hooks, and platform ends that run straight into the sea or a wall
        for(let t=-SEC.platformLen-6;t<=SEC.platformLen+6;t+=2){const p=wallWorld(z,c*d-s*t,s*d+c*t),k=cellOf(p.x,p.z);
          if(k<0||RC[k]===Infinity||heightAt(p.x,p.z)<SEC.railMinH)sc+=40;if(spotNear(p.x,p.z,3.5))sc+=6;if(propNear(p.x,p.z,1.5))sc+=10;}
        if(sc<bs){bs=sc;best={phi,d};}}
      if(!best)return null;const {phi,d}=best,c=Math.cos(phi),s=Math.sin(phi),P=t=>{const p=wallWorld(z,c*d-s*t,s*d+c*t);return [p.x,p.z];};
      const S=P(0),ga=(z.gate||0)+phi,ccw=Math.atan2(S[1]-cz,S[0]-cx)+Math.PI/2,sg=nb?(runCost(P,1,nb)<=runCost(P,-1,nb)?1:-1):Math.cos(ga+Math.PI/2-ccw)>=0?1:-1,L=SEC.platformLen,X=L+SEC.platformRun;
      return {zid:z.id,face:phi,S,E:P(-sg*L),Pl:P(sg*L),E2:P(-sg*X),Pl2:P(sg*X),nx:Math.cos(ga),nz:Math.sin(ga)};}
    const legRoute=(A,B,own)=>{const ua=[A.Pl2[0]-A.Pl[0],A.Pl2[1]-A.Pl[1]],ub=[B.E[0]-B.E2[0],B.E[1]-B.E2[1]];
      const h=routeH(A.Pl2,ua,B.E2,ub,own);if(h)return [h,h,true];const cells=routeR(A.Pl2[0],A.Pl2[1],B.E2[0],B.E2[1],own);return cells?[pullPts(cells,own),cellPts(cells)]:null;};
    const chaikinO=a=>{const o=[a[0]];for(let i=0;i<a.length-1;i++){const p=a[i],q=a[i+1];o.push([p[0]*.75+q[0]*.25,p[1]*.75+q[1]*.25],[p[0]*.25+q[0]*.75,p[1]*.25+q[1]*.75]);}o.push(a[a.length-1]);return o;};   // an open line keeps its ends
    const chaikin=a=>{const o=[];for(let i=0;i<a.length;i++){const p=a[i],q=a[(i+1)%a.length];o.push([p[0]*.75+q[0]*.25,p[1]*.75+q[1]*.25],[p[0]*.25+q[0]*.75,p[1]*.25+q[1]*.75]);}return o;};
    function shuttle(zs){const [za,zb]=zs,d=(p,r)=>Math.hypot(p[0]-r[0],p[1]-r[1]);
      const A=station(za,(za.x+zb.x)/2,(za.z+zb.z)/2,null,{pv:[zb.x,zb.z],nx:[zb.x,zb.z]}),B=station(zb,(za.x+zb.x)/2,(za.z+zb.z)/2,null,{pv:[za.x,za.z],nx:[za.x,za.z]});if(!A||!B)return null;
      if(d(A.Pl2,B.S)>d(A.E2,B.S)){[A.E,A.Pl]=[A.Pl,A.E];[A.E2,A.Pl2]=[A.Pl2,A.E2];}   // A's platform runs toward B ...
      if(d(B.E2,A.S)>d(B.Pl2,A.S)){[B.E,B.Pl]=[B.Pl,B.E];[B.E2,B.Pl2]=[B.Pl2,B.E2];}   // ... and B's runs on away from A
      const own=new Float32Array(GW*GH),lg=legRoute(A,B,own);if(!lg)return null;
      const hy=!!lg[2],okC=(x,zz)=>{const c=cellOf(x,zz);return c>=0&&RC[c]!==Infinity;};
      let q=[A.E2,A.E,A.S,A.Pl,A.Pl2],hd=[true,true,true,true,false];for(const p of lg[0].slice(1,-1)){q.push(p);hd.push(hy);}q.push(B.E2,B.E,B.S,B.Pl,B.Pl2);hd.push(false,true,true,true,true);   // the line runs on past each platform, for the train's length
      q=railRelax(railFillet(q,hd,SEC.railR,1,okC),okC);
      const pts=[q[0]];for(let i=1;i<q.length;i++){const p=pts[pts.length-1];if(Math.hypot(q[i][0]-p[0],q[i][1]-p[1])>.4)pts.push(q[i]);}
      const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
      const L={id:G.rails.length,sector:null,pts,cum,len:cum[pts.length-1],stops:[],open:1};
      for(const st of [A,B]){let bi=0,bd=1e9;pts.forEach((p,i)=>{const dd=Math.hypot(p[0]-st.S[0],p[1]-st.S[1]);if(dd<bd){bd=dd;bi=i;}});L.stops.push({zid:st.zid,s:cum[bi],st});}
      L.stops.sort((a,b)=>a.s-b.s);
      for(let s0=0;s0<L.len;s0+=1){const p=railAt(L,s0),c=cellOf(p.x,p.z);if(c>=0)railMask[c]=1;}
      return L;}
    for(const S of G.sectors){const zs=S.zones.map(i=>G.zones[i]).filter(z=>z.wall);if(zs.length<2)continue;
      const cx=zs.reduce((a,z)=>a+z.x,0)/zs.length,cz=zs.reduce((a,z)=>a+z.z,0)/zs.length;
      // v23.93: a complete loop again (after 23.73-23.91's single line). The bases go round the sector's middle in order; each
      // station sits on the wall face that looks into the sector, its platform running along the loop's way round; the legs
      // between stations keep the 23.76-23.91 rules (string-pulled runs, true arcs, kept apart from the loop's own track, no
      // doubling back at a platform), and the last leg closes the ring back to the first station
      zs.sort((a,b)=>Math.atan2(a.z-cz,a.x-cx)-Math.atan2(b.z-cz,b.x-cx));
      if(zs.length>3&&zs.length<=8){const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),m=zs.length;let best=zs.slice(),bl=1e18;   // the shortest round trip (a base in the middle joins the ring where it costs least)
        const perm=(arr,k)=>{if(k===m){let l=D(arr[m-1],arr[0]);for(let i=1;i<m;i++)l+=D(arr[i-1],arr[i]);if(l<bl-1e-6){bl=l;best=arr.slice();}return;}
          for(let i=k;i<m;i++){[arr[k],arr[i]]=[arr[i],arr[k]];perm(arr,k+1);[arr[k],arr[i]]=[arr[i],arr[k]];}};
        perm(zs.slice(),1);zs.length=0;zs.push(...best);}
      const n=zs.length,nx_=i=>(i+1)%n,pv_=i=>(i+n-1)%n;
      // (v24.3) a sector of just two bases gets a plain line between them: the stations face each other, the track runs from the
      // far end of one platform to the far end of the other, and the train shuttles back and forth (no loop)
      if(n===2){const sh=shuttle(zs);if(sh){sh.sector=S.id;S.rail=sh.id;G.rails.push(sh);continue;}}
      const buildRing=()=>{let pts=null,first=null;
      const selfX=P=>{const n2=P.length,o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);   // (v23.93) does the finished ring cross itself? (a wide arc can swing over the next stretch)
        for(let i=0;i<n2-1;i++){const a=P[i],b=P[i+1],x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),z0=Math.min(a[1],b[1]),z1=Math.max(a[1],b[1]);
          for(let j=i+2;j<n2-1;j++){if(i===0&&j===n2-2)continue;const c=P[j],d=P[j+1];if(Math.max(c[0],d[0])<x0||Math.min(c[0],d[0])>x1||Math.max(c[1],d[1])<z0||Math.min(c[1],d[1])>z1)continue;
            if(o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0)return true;}}return false;};
      for(const [v,R] of [[0,SEC.railR],[0,SEC.railR*.55],[0,SEC.railR*.3],[1,0]]){const A0=st[0];let q=[A0.S,A0.Pl,A0.Pl2],hd=[true,true,false];
        for(let i=0;i<n;i++){const hy=!!legs[i][2];for(const p of legs[i][v].slice(1,-1)){q.push(p);hd.push(hy);}const B=st[nx_(i)];   // (v23.94) a surveyed (hybrid) leg is already smooth: the fillet leaves it be
          if(nx_(i)===0){q.push(B.E2,B.E,B.S);hd.push(false,true,true);}else{q.push(B.E2,B.E,B.S,B.Pl,B.Pl2);hd.push(false,true,true,true,false);}}
        const okC=(x,zz)=>{const c=cellOf(x,zz);return c>=0&&RC[c]!==Infinity;};
        q=v?chaikinO(chaikinO(q)):railRelax(railFillet(q,hd,R,1,okC),okC);
        {const onPl=(x,zz)=>st.some(o=>{const ux=o.Pl[0]-o.E[0],uz=o.Pl[1]-o.E[1],l=Math.hypot(ux,uz)||1,t=((x-o.S[0])*ux+(zz-o.S[1])*uz)/l,w=Math.abs((x-o.S[0])*uz-(zz-o.S[1])*ux)/l;return w<1.5&&Math.abs(t)<SEC.platformLen+2;});
          if(!legs.every(l=>l[2])){const r=ringRelax(q.slice(0,-1),onPl,okC);r.push(r[0]);if(!selfX(r))q=r;}}   /* (v23.99) surveyed legs are already smooth: easing them only pulls their curves tighter */   // (v23.94) the whole ring eased into long curves
        if(v||railFits(q,true)){if(!first)first=q;if(!selfX(q)){pts=q.slice(0,-1);break;}}}   // the closing point is the first one again
        return pts?{pts,st,x:false}:first?{pts:first.slice(0,-1),st,x:true}:null;};
      // (two bases: if the way round one side of the pair has to cross itself, the stations go on the other side)
      let ring=null;
      let st=null,legs=null,ok=false;for(const side of (n===2?[2,1,-1,0]:[1])){
        const ax2=n===2?(()=>{const l=Math.hypot(zs[1].x-zs[0].x,zs[1].z-zs[0].z)||1;return [(zs[1].x-zs[0].x)/l,(zs[1].z-zs[0].z)/l];})():null;
        st=zs.map((z,i)=>{let tx=cx,tz=cz,tv=null;if(n===2&&side===2){const o=zs[1-i];return station(z,z.x*2-o.x,z.z*2-o.z,null,{pv:[o.x,o.z],nx:[o.x,o.z]});}else if(n===2&&side){tx=cx-ax2[1]*80*side;tz=cz+ax2[0]*80*side;tv=ax2;}else if(n===2){const o=zs[1-i];return station(z,(o.x+z.x)/2,(o.z+z.z)/2,null,{pv:[o.x,o.z],nx:[o.x,o.z]});}else{const a=zs[pv_(i)],b=zs[nx_(i)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;tv=[(b.x-a.x)/l,(b.z-a.z)/l];return station(z,tx,tz,tv,{pv:[a.x,a.z],nx:[b.x,b.z]});}return station(z,tx,tz,tv);});if(st.some(q=>!q)){ok=false;continue;}
        // each platform runs from the previous station's side toward the next one's
        // (the way the loop is heading as it passes: from the previous station toward the next)
        if(n>2)st.forEach((q,i)=>{const nx=st[nx_(i)].S,pv=st[pv_(i)].S,A=(x,z,ux,uz)=>Math.acos(Math.max(-1,Math.min(1,(x*ux+z*uz)/(Math.hypot(x,z)*Math.hypot(ux,uz)||1))));
          const t=(a,b)=>{const ux=b[0]-a[0],uz=b[1]-a[1];return Math.max(A(nx[0]-b[0],nx[1]-b[1],ux,uz),A(a[0]-pv[0],a[1]-pv[1],ux,uz));};   // run the platform the way that turns least
          if(t(q.Pl2,q.E2)<t(q.E2,q.Pl2)){[q.E,q.Pl]=[q.Pl,q.E];[q.E2,q.Pl2]=[q.Pl2,q.E2];}});
        else if(side===2)st.forEach((q,i)=>{const sg=i?-1:1;if(((q.Pl[0]-q.E[0])*-ax2[1]+(q.Pl[1]-q.E[1])*ax2[0])*sg<0){[q.E,q.Pl]=[q.Pl,q.E];[q.E2,q.Pl2]=[q.Pl2,q.E2];}});   // (v23.94) stations on the far ends: the loop's turn at each end runs through the platform
        else if(!side){const [A,B]=st,d=(p,r)=>Math.hypot(p[0]-r[0],p[1]-r[1]);   // last resort: the stations face each other, the loop between them
          if(d(A.Pl2,B.S)>d(A.E2,B.S)){[A.E,A.Pl]=[A.Pl,A.E];[A.E2,A.Pl2]=[A.Pl2,A.E2];}
          if(d(B.Pl2,A.S)>d(B.E2,A.S)){[B.E,B.Pl]=[B.Pl,B.E];[B.E2,B.Pl2]=[B.Pl2,B.E2];}}
        else for(const q of st)if((q.Pl[0]-q.E[0])*ax2[0]+(q.Pl[1]-q.E[1])*ax2[1]<0){[q.E,q.Pl]=[q.Pl,q.E];[q.E2,q.Pl2]=[q.Pl2,q.E2];}   // two bases: both stations on one side of the pair, the platforms running from the first base toward the second, and the way back round the far side (a racetrack)
        // this loop's own track so far, widened into a band: each later leg keeps its distance from it (so the way back doesn't
        // run down the same corridor beside the way out) and no leg cuts along a station's platform run
        let ownK=1;legs=[];ok=true;
        const own=new Float32Array(GW*GH);
        const band=(P,r)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],m=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/CELL));
          for(let t=0;t<=m;t++){const x=a[0]+(b[0]-a[0])*t/m,zz=a[1]+(b[1]-a[1])*t/m;
            for(let j=Math.max(0,Math.floor((zz-r-Z0)/CELL));j<=Math.min(GH-1,Math.floor((zz+r-Z0)/CELL));j++)for(let i2=Math.max(0,Math.floor((x-r-X0)/CELL));i2<=Math.min(GW-1,Math.floor((x+r-X0)/CELL));i2++)
              if(Math.hypot(X0+(i2+.5)*CELL-x,Z0+(j+.5)*CELL-zz)<=r)own[j*GW+i2]=SEC.railOwn*ownK;}}};
        // (v23.93) a loop never crosses itself: where a leg would cut across the loop's own track, every leg is routed again
        // with the band around its own track made dearer, up to twice
        const crosses=()=>{const segs=[];const add=P=>{for(let k=0;k<P.length-1;k++)segs.push([P[k],P[k+1]]);};
          st.forEach((q,i)=>{add([q.E2,q.E,q.S,q.Pl,q.Pl2]);add(legs[i][0]);});
          const X=(a,b,c,d)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0;};
          for(let i=0;i<segs.length;i++)for(let j=i+2;j<segs.length;j++)if(X(segs[i][0],segs[i][1],segs[j][0],segs[j][1]))return true;return false;};
        for(let pass=0;pass<4;pass++){ownK=[1,5,25,150][pass];own.fill(0);
          for(const q of st)band([q.E,q.Pl],SEC.railOwnR*.6);
          legs.length=0;ok=true;
          for(let i=0;i<n;i++){const A=st[i],B=st[nx_(i)];
            const lg=legRoute(A,B,own);if(!lg){ok=false;break;}legs.push(lg);band(lg[0],SEC.railOwnR);}
          if(!ok)break;
          // (v23.76) a platform that points the wrong way makes the line double back as it leaves or reaches the station: turn
          // that platform round, route its two legs again and keep whichever doubles back less
          {const U=q=>{const dx=q.Pl2[0]-q.E2[0],dz=q.Pl2[1]-q.E2[1],l=Math.hypot(dx,dz)||1;return [dx/l,dz/l];};
            const pen=i=>{i=(i+n)%n;const q=st[i],u=U(q);
              return Math.max(0,railTurn([q.Pl2].concat(legs[i][0].slice(1)),u,18)-SEC.railTurnOK)+Math.max(0,railTurn(legs[pv_(i)][0].slice(0,-1).concat([q.E2]),u,18,true)-SEC.railTurnOK);};
            const reband=skip=>{own.fill(0);for(const q of st)band([q.E,q.Pl],SEC.railOwnR*.6);legs.forEach((L,k)=>{if(!skip.includes(k))band(L[0],SEC.railOwnR);});};
            for(let i=0;i<n;i++){if(pen(i)<=0)continue;
              const q=st[i],old={E:q.E,Pl:q.Pl,E2:q.E2,Pl2:q.Pl2},ks=[...new Set([pv_(i),i])],oldL=ks.map(k=>legs[k]),p0=pen(i-1)+pen(i)+pen(i+1);
              [q.E,q.Pl]=[q.Pl,q.E];[q.E2,q.Pl2]=[q.Pl2,q.E2];reband(ks);let fine=true;
              for(const k of ks){const lg=legRoute(st[k],st[nx_(k)],own);if(!lg){fine=false;break;}legs[k]=lg;}
              if(!fine||pen(i-1)+pen(i)+pen(i+1)>=p0){Object.assign(q,old);ks.forEach((k,j)=>{legs[k]=oldL[j];});}
              reband([]);}}
          if(!ok)break;if(!crosses()){const R=buildRing();if(R){R.cost=(R.x?1e3:0)+ringTurn(R.pts);if(!ring||R.cost<ring.cost)ring=R;if(!R.x)break;}}}
        if(ring&&ring.cost<SEC.railGoodTurn)break;}   // (v23.94) the first layout without a hook will do; otherwise the one with the gentlest sharpest bend
      if(!ring&&ok){const R=buildRing();if(R)ring=R;}
      if(!ring)continue;
      let pts=ring.pts;st=ring.st;
      // the ring, opened at the first station's middle (a straight platform, so the seam needs no curve): straightened legs
      // rounded off with true arcs (railFillet) and relaxed; if that would cut across a wall or the sea, the old every-other-cell
      // line rounded twice
      const clean=[pts[0]];for(let i=1;i<pts.length;i++){const p=clean[clean.length-1];if(Math.hypot(pts[i][0]-p[0],pts[i][1]-p[1])>.4)clean.push(pts[i]);}pts=clean;
      {let k=0;for(let pass=0;pass<6;pass++){let rm=0;for(let i=0;i<pts.length&&pts.length>8;i++){const n2=pts.length,a=pts[(i+n2-1)%n2],b=pts[i],c=pts[(i+1)%n2],t1=Math.atan2(b[1]-a[1],b[0]-a[0]),t2=Math.atan2(c[1]-b[1],c[0]-b[0]);   // (v23.94) no spikes: a point the line doubles back through goes
          if(Math.abs(Math.atan2(Math.sin(t2-t1),Math.cos(t2-t1)))>.6){pts.splice(i,1);i--;rm++;}}k+=rm;if(!rm)break;}}
      pts.push(pts[0]);const cum=[0];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];cum.push(cum[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]));}pts.pop();
      const L={id:G.rails.length,sector:S.id,pts,cum,len:cum[pts.length],stops:[],open:0};
      for(const q of st){let bi=0,bd=1e9;pts.forEach((p,i)=>{const dd=Math.hypot(p[0]-q.S[0],p[1]-q.S[1]);if(dd<bd){bd=dd;bi=i;}});L.stops.push({zid:q.zid,s:cum[bi],st:q});}
      L.stops.sort((a,b)=>a.s-b.s);
      for(let s0=0;s0<L.len;s0+=1){const p=railAt(L,s0),c=cellOf(p.x,p.z);if(c>=0)railMask[c]=1;}
      S.rail=L.id;G.rails.push(L);}
  }
  function railAt(L,s){if(L.open){s=Math.max(0,Math.min(L.len-1e-6,s));}else s=((s%L.len)+L.len)%L.len;let lo=0,hi=L.pts.length;while(hi-lo>1){const m=(lo+hi)>>1;if(L.cum[m]<=s)lo=m;else hi=m;}
    if(L.open&&lo>=L.pts.length-1)lo=L.pts.length-2;
    const a=L.pts[lo],b=L.pts[(lo+1)%L.pts.length],seg=(L.cum[lo+1]-L.cum[lo])||1,t=(s-L.cum[lo])/seg;
    return {x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,ang:Math.atan2(b[1]-a[1],b[0]-a[0])};}
  G.railAt=railAt;
  // ---- supply trains: run the sector's loop for the army holding every base in it, paying at each station ----
  function spawnTrain(S){const L=G.rails[S.rail],st=L.stops[0],up=S.up[S.owner]||{},p=railAt(L,st.s);
    const u=spawnUnit(up.guns?'traing':'train',S.owner,p.x,p.z);u.x=p.x;u.z=p.z;u.ang=p.ang;u.rail=L.id;u.rs=st.s;u.rwait=SEC.stop;u.nextStop=1%L.stops.length;u.rdir=1;u.sector=S.id;
    if(up.armour){u.maxHp=u.hp=u.def.hp*SEC.armourMult;}
    S.train=u;emit('train',u,S);log(`${F[S.owner].name}: a supply train runs the ${S.name} line`,S.owner);return u;}
  function trainStop(u,stp){const S=G.sectors[G.rails[u.rail].sector];if(!S||S.owner!==u.f)return;const B=S.bonus,fac=F[u.f];
    fac.money+=B.stopMoney;if(fac.player)fac.hr+=B.stopMp;fac.trainPay=(fac.trainPay||0)+B.stopMoney;emit('trainStop',u,stp,B.stopMoney);}
  function railTick(u,dt){const L=G.rails[u.rail];if(!L){u.alive=false;return;}
    if(u.rwait>0)u.rwait-=dt;
    else if(L.open){const stp=L.stops[u.nextStop],step=u.def.speed*dt,d=stp.s-u.rs;   // a simple line: run to the next station, and back the other way from either end
      if(Math.abs(d)<=step){u.rs=stp.s;u.rwait=SEC.stop;trainStop(u,stp);const n=L.stops.length;let ni=u.nextStop+(u.rdir||1);if(ni<0||ni>=n){u.rdir=-(u.rdir||1);ni=u.nextStop+u.rdir;}u.nextStop=Math.max(0,Math.min(n-1,ni));}
      else{u.rdir=Math.sign(d);u.rs+=u.rdir*step;}}
    else{const stp=L.stops[u.nextStop];let tgt=stp.s;if(tgt<=u.rs)tgt+=L.len;const step=u.def.speed*dt;
      if(u.rs+step>=tgt){u.rs=stp.s;u.rwait=SEC.stop;trainStop(u,stp);u.nextStop=(u.nextStop+1)%L.stops.length;}else u.rs=(u.rs+step)%L.len;}
    const p=railAt(L,u.rs);u.x=u.lx=u.ax=p.x;u.z=u.lz=u.az=p.z;u.ang=p.ang+((u.rdir||1)<0?Math.PI:0);u.moving=u.rwait<=0;
    const d=u.def;if(!(d.dmg>0))return;   // armed trains: the gun wagons engage anything hostile in reach
    u.cd-=dt;u.acqT-=dt;if(u.acqT<=0){u.acqT=CB.acquire+rnd()*CB.acquireJitter;u.target=nearestEnemy(u,d.range);}
    const t=u.target;if(!t||!t.alive){u.target=null;return;}
    const dist=Math.hypot(t.x-u.x,t.z-u.z);if(dist<=d.range&&u.cd<=0){fire(u,t,dist);u.cd=d.rof*(CB.rofJitterMin+rnd()*CB.rofJitterSpread);}}
  // once a second: who holds each sector, its bonus, and its train
  function sectorTick(){
    for(const S of G.sectors){
      // held when one army, or one team together, has every base. The bonus is split by how many of its bases each holds;
      // the sector (and its supply train) is counted as the member holding the most of it
      const o=G.zones[S.zones[0]].owner,all=o!=null&&S.zones.every(zi=>{const q=G.zones[zi].owner;return q!=null&&allied(q,o);});
      const sh={};if(all)for(const zi of S.zones){const q=G.zones[zi].owner;sh[q]=(sh[q]||0)+1;}S.shares=all?sh:null;
      let nw=null;if(all){let bn=-1;for(const k in sh){if(sh[k]>bn||sh[k]===bn&&+k<nw){bn=sh[k];nw=+k;}}}
      if(nw!==S.owner){const old=S.owner;S.owner=nw;S.heldT=G.time;
        if(S.train&&S.train.alive){S.train.alive=false;S.train.parked=true;emit('trainParked',S.train,S);}S.train=null;S.trainT=SEC.trainFirst;
        if(nw!=null){const team=Object.keys(S.shares).length>1;log(`${team?F[nw].name+' and allies hold':F[nw].name+' holds'} all of ${S.name}: +$${(S.bonus.money*60).toFixed(0)}/min${team?' shared by bases held':''}${S.rail!=null?' and a supply train':''}`,nw);}
        else if(old!=null)log(`${F[old].name} has lost control of ${S.name}`,old);
        emit('sector',S,old,nw);}
      if(nw==null)continue;
      for(const k in S.shares){const fac=F[+k],part=S.shares[k]/S.zones.length;fac.money+=S.bonus.money*part;if(fac.player)fac.hr+=S.bonus.mp*part;}
      if(S.rail!=null){if(S.train&&!S.train.alive){S.train=null;S.trainT=SEC.respawn;emit('trainLost',S);log(`The ${S.name} supply train has been destroyed`,nw);}
        if(!S.train){S.trainT-=1;if(S.trainT<=0)spawnTrain(S);}}}
  }
  // train upgrades: bought at any base you hold in a sector that has a railway; they stay with your army for that sector
  function canTrainUp(f,zid,kind){const z=G.zones[zid];if(!z||z.owner!==f)return 'Buy it at a base you hold.';
    const S=z.sector!=null?G.sectors[z.sector]:null;if(!S)return 'This base is not part of a sector.';if(S.rail==null)return `${S.name} has no railway.`;
    if(kind!=='armour'&&kind!=='guns')return 'Unknown upgrade.';const up=S.up[f]||{};if(up[kind])return 'Already fitted on this line.';
    const cost=kind==='armour'?SEC.armourCost:SEC.gunsCost;if(F[f].money<cost)return `Need $${cost}.`;return null;}
  function trainUpgrade(f,zid,kind){const e=canTrainUp(f,zid,kind);if(e)return {ok:false,err:e};const S=G.sectors[G.zones[zid].sector];
    F[f].money-=kind==='armour'?SEC.armourCost:SEC.gunsCost;const up=S.up[f]=S.up[f]||{};up[kind]=true;
    const u=S.train;if(u&&u.alive&&u.f===f){if(kind==='armour'){u.maxHp*=SEC.armourMult;u.hp*=SEC.armourMult;}
      else{const mh=u.maxHp,r=u.hp/u.maxHp;u.type='traing';u.def=UTYPES.traing;u.maxHp=mh;u.hp=mh*r;u.cd=0;u.acqT=0;emit('trainGuns',u,S);}}
    emit('trainUp',S,f,kind);return {ok:true};}
  function landGrid(us){const u=us.find(q=>!q.def.naval&&!isAir(q));return u?gridOf(u):pass;}
  for(const z of G.zones){
    if(z.owner===null)continue;
    const n=garrisonCap(z);
    for(let i=0;i<n;i++){const u=addGarrison(z,garrisonType(z));u.home=z.id;}
  }
  if(G.rush){const hq=G.zones[G.homes[G.rush.att]];RU.squad.forEach((t,i)=>spawnUnit(t,G.rush.att,hq.x+((i%3)-1)*2.6,hq.z-9-Math.floor(i/3)*2.6));}   // Rush: the attackers' landing force
  // every army starts with a squad and a fortress that already has a barracks and a supply depot
  if(!CVM)for(let f=0;f<NF;f++){if(f===HF||f===RBF)continue;
    const hq=G.zones[mapDef.slots[slotOf[f]]];
    ST.squad.forEach((t,i)=>{const u=spawnUnit(t,f,hq.x+3+(i%3)*2.2,hq.z+5+Math.floor(i/3)*2.2);if(u.def.builder)u.roverHome=hq.id;});
    ST.facilities.forEach((type,k)=>{const s=hq.spots.find(q=>!q.used&&q.kind===FACILITIES[type].slot&&!siteErr(hq,q.x,q.z,q.ang,type))||hq.spots.find(q=>!q.used&&q.kind===FACILITIES[type].slot);if(!s)return;s.used=true;const p=newPlot(hq,s.x,s.z,s.ang,type);
      p.fac={type,level:1,state:'ready',t:0,T:1,prodT:ST.facilityFirst+k*ST.facilityStagger,prodI:0,pstate:'idle',unit:null};blockPlot(p,true);attachBody(hq,p);});
  }
  if(HF>=0)hordeInit();
  if(ST.airbaseHangar)for(const z of G.zones){if(z.type!=='airbase')continue;const s=z.spots.find(q=>!q.used&&q.kind==='mil');if(!s)continue;s.used=true;const p=newPlot(z,s.x,s.z,s.ang,'hangar');
    p.fac={type:'hangar',level:1,state:'ready',t:0,T:1,prodT:FACILITIES.hangar.time,prodI:0,pstate:'idle',unit:null};blockPlot(p,true);attachBody(z,p);}
  // an Airbase's own AA: on its fortification spots, ready at once (a held base gets it now, a neutral one when first secured)
  function airbaseAA(z){if(z.type!=='airbase'||z.owner===null||z.aaGiven)return;z.aaGiven=true;let k=0;
    for(const s of z.spots){if(k>=ST.airbaseAA)break;if(s.used||s.kind!=='fort'||z.plots.length>=z.budget)continue;s.used=true;const p=newPlot(z,s.x,s.z,s.ang,'aa');
      p.fac={type:'aa',level:1,state:'ready',t:0,T:1,prodT:0,prodI:0,pstate:'idle',unit:null};blockPlot(p,true);makePillbox(z,p);emit('facility',p,z);k++;}}
  for(const z of G.zones)airbaseAA(z);
  G.devtest=!!opts.devtest;G.devPending=G.devtest;   // set up on the first tick, once every system is initialised
  function devSetup(){const me=0,hq=G.zones[mapDef.slots[slotOf[me]]];
    for(const z of G.zones)if(z.owner===null)captureZone(z,me);
    for(const z of G.zones){if(z.owner!==me)continue;z.drill=3;z.budget=Math.max(z.budget||0,z.spots.length);airbaseAA(z);
      for(const [type,D] of Object.entries(FACILITIES).sort((a,b)=>!!b[1].coastal-!!a[1].coastal)){if(D.only&&!D.only.includes(z.type))continue;if((D.port||D.coastal)&&!z.port)continue;
        if(z.plots.some(p=>p.fac&&p.fac.type===type))continue;
        const s=z.spots.find(q=>!q.used&&q.kind===D.slot&&(!D.coastal||q.water));if(!s)continue;s.used=true;
        const p=newPlot(z,s.x,s.z,s.ang,type);p.fac={type,level:1,state:'ready',t:0,T:1,prodT:type==='hangar'?1e9:ST.facilityFirst,prodI:0,pstate:'idle',unit:null};blockPlot(p,true);
        if(isDefence(type))makePillbox(z,p);else attachBody(z,p);emit('facility',p,z);}   // tell the renderer: these buildings appear after it has drawn the map
      if(z.type==='hq'){z.silo=true;z.siloUp=null;z.mslT=0;z.msl=MSL.max;}   // (v26.11) the Nuke Silo ready built and loaded
      emit('zoneup',z);emit('zone',z,null,me);}
    // one of every unit: ground and helicopters by the HQ, planes on the Airbase, boats at the Port
    const air=G.zones.find(z=>z.owner===me&&z.type==='airbase'),port=G.zones.find(z=>z.owner===me&&z.port);let k=0;
    const CVU=['destroyer','aaboat','lcvp'];   // (26.20, Keegan) no lone Deck Riflemen or Boarding Marines: those come as the Rifle and Boarding Marine squads   // the carrier battle's own units (its planes and the monitor come in anyway)
    for(const [t,d] of Object.entries(UTYPES)){if(d.struct||d.static||d.rail||d.bturret||d.carrier||(d.noRecruit&&!d.plane&&!CVU.includes(t)))continue;
      if((d.colonist||d.covert)&&!G.civ)continue;   // (v25.89) the Agent and the Colonist belong to Grand Strategy only
      if(d.plane){if(!air)continue;const pl=air.plots.find(p=>p.fac&&p.fac.type==='hangar')||air.plots[0],x=pl?pl.x:air.x,zz=pl?pl.z:air.z;
        const u=spawnUnit(t,me,x+k%3*3,zz+3);u.homeZone=air;u.pstate='ground';u.landed=true;u.altK=0;u.term=null;u.rearmT=u.rearmMax=1;u.repairRate=0;u.ammo=u.def.ammo;u.manual=false;k++;continue;}
      if(d.naval){if(!port)continue;const wp=port.spots.find(p=>p.water)||port.plots.find(p=>p.water);if(!wp)continue;const n=k++;   // spread out along the shore, big ships further out
        spawnUnit(t,me,wp.water.x+(n%4)*7,wp.water.z+Math.floor(n/4)*9+(HULL[t]||3));continue;}
      const i=k++,u=spawnUnit(t,me,hq.x+hq.r+8+(i%6)*4.5,hq.z-12+Math.floor(i/6)*5);if(d.builder)u.roverHome=hq.id;}
    for(const f of F)if(f.id===me){f.money=f.hr=1e9;}}
  // (v25.21) the Devtest spawn tool: n units of any type, for your army or the enemy's, dropped at a map point. Ground units and
  // helicopters appear there (land units on the nearest land, boats on the nearest water); aircraft arrive airborne from their own
  // side of the map and attack the spot (interceptors patrol it, close air support goes for what is there, bombers bomb it).
  // Aircraft with no airbase of their own side to land at rearm in the air and go again, so spawned enemy bombers keep coming.
  // Enemy units hold where they land, or (attack) fight-move on your nearest base.
  function devSpawnable(t){const d=UTYPES[t];return !!d&&!d.static&&!d.struct&&!d.rail&&!d.carrier&&!d.bturret&&d.armor!=='struct'&&t!=='dropship'&&t!=='marine'&&t!=='crew'&&t!=='marineB';}   // (26.20) lone deck men: squads only
  function devSpawn(f,c){
    if(!G.devtest)return {ok:false,err:'Spawning is for the Devtest range only.'};
    const t=c.type,d=UTYPES[t];if(!devSpawnable(t))return {ok:false,err:'That can\'t be spawned.'};
    let x=+c.x,z=+c.z;if(!isFinite(x)||!isFinite(z))return {ok:false};
    const tf=c.enemy?F.findIndex((q,i)=>q&&hostile(f,i)):f;if(tf<0)return {ok:false,err:'There is no enemy army on this map.'};
    const n=Math.max(1,Math.min(20,c.n|0||1));
    if(!d.air){const gr=d.naval?seaGrid(HULL[t]||(d.rad||2)*1.4):pass,p=snapPassable(x,z,gr);
      if(!passable(p.x,p.z,gr)||Math.hypot(p.x-x,p.z-z)>30)return {ok:false,err:d.naval?'Boats go on water: click the sea, or close to it.':'Land units go on land: click the ground.'};x=p.x;z=p.z;}
    const sp=d.plane?7:d.naval?Math.max(6,(HULL[t]||3)*2.4):Math.max(2.4,(d.rad||1)*2.6),cols=Math.ceil(Math.sqrt(n)),rows=Math.ceil(n/cols),out=[];
    let ox=0,oz=0,ang=0;
    if(d.plane){const hz=G.zones[G.homes[tf]];let dx=hz?hz.x-x:-1,dz=hz?hz.z-z:0,L=Math.hypot(dx,dz);if(L<1){dx=-1;dz=0;L=1;}   // in from their own side
      const back=Math.max(90,Math.min(170,L*.7));ox=dx/L*back;oz=dz/L*back;ang=Math.atan2(-dz,-dx);}
    for(let i=0;i<n;i++){const px=(i%cols-(cols-1)/2)*sp,pz=(Math.floor(i/cols)-(rows-1)/2)*sp;
      const ux=Math.max(X0+4,Math.min(X0+WORLD_W-4,x+px+ox)),uz=Math.max(Z0+4,Math.min(Z0+WORLD_H-4,z+pz+oz));
      const u=spawnUnit(t,tf,ux,uz);u.devSpawn=true;
      if(d.plane){Object.assign(u,{ang,pstate:'out',landed:false,altK:1,ao:0,vy:0,v:d.speed,sortieT:0,ammo:d.ammo,manual:false,term:null,rearmT:0,wps:null,homeZone:null,dropping:false,inPass:false,egressT:0});
        rehome(u);u.devM=t==='intc'?{type:'patrol',x,z}:t==='cas'?{type:'cas',target:null,x,z}:{type:'bomb',x:x+px,z:z+pz};u.mission=Object.assign({},u.devM);}
      if(d.builder&&tf===f){let hb=null,bd=1e18;for(const q of G.zones)if(q.owner===tf){const dd=Math.hypot(q.x-x,q.z-z);if(dd<bd){bd=dd;hb=q;}}if(hb)u.roverHome=hb.id;}
      out.push(u);}
    if(c.enemy&&c.attack&&!d.plane){let tg=null,bd=1e18;for(const q of G.zones)if(q.owner===f){const dd=Math.hypot(q.x-x,q.z-z);if(dd<bd){bd=dd;tg=q;}}
      if(tg)orderAs(tf,'amove',out.map(u=>u.id),tg.x,tg.z);}
    return {ok:true,n,f:tf};
  }
  // (armies no longer start with a heavy airship: it is built at a base with a Helipad, one at a time)
  // ballistic missile stockpile per HQ zone
  for(const z of G.zones){z.msl=0;z.mslT=0;}
  // ---- campaign: pre-battle bonuses and the defender's fortifications ----
  function homeOf(f){return G.zones[mapDef.slots[slotOf[f]]];}
  function fortify(f,n,naa){const hq=homeOf(f);let k=0;const want=n+(naa||0);
    for(const s of hq.spots){if(k>=want)break;if(s.used||s.kind!=='fort'||hq.plots.length>=hq.budget)continue;s.used=true;const p=newPlot(hq,s.x,s.z,s.ang,k<n?'pillbox':'aa');
      p.fac={type:k<n?'pillbox':'aa',level:1,state:'ready',t:0,T:1,prodT:0,prodI:0,pstate:'idle',unit:null};blockPlot(p,true);makePillbox(hq,p);k++;}}
  function squad(f,list){const hq=homeOf(f);list.forEach((t,i)=>{const a=i/list.length*6.283;spawnUnit(t,f,hq.x+Math.cos(a)*(hq.r+4),hq.z+Math.sin(a)*(hq.r+4));});}
  function applyBonus(f,b){
    if(!b)return;
    const B=BALANCE.campaign.bonuses[b];if(!B)return;
    if(B.money)F[f].money+=B.money;
    if(B.units)squad(f,B.units);
    if(B.pillboxes||B.aa)fortify(f,B.pillboxes||0,B.aa||0);
    if(b==='sabotage'){for(let g=0;g<NF;g++)if(hostile(g,f)){F[g].money=0;
      for(const p of homeOf(g).plots.slice())if(p.fac&&p.fac.type==='depot')removePlot(homeOf(g),p);}}
  }
  if(!CVM){
  if(opts.defender!=null&&opts.defender<NF)fortify(opts.defender,BALANCE.campaign.defenderPillboxes);
  applyBonus(0,opts.bonus);
  if(opts.advantage){ // a fleet in orbit: defenders dig in on the moon
    const A=BALANCE.campaign.moonAdvantage;fortify(0,A.pillboxes,A.aa);squad(0,A.extraUnits);
    for(let g=1;g<NF;g++)if(hostile(g,0))F[g].money=Math.round(F[g].money*A.enemyFundsMult);}
  if(NF>1)applyBonus(1,opts.aiBonus);
  // conquest bomber raid: the bombed side starts short of funds and without its supply depot
  if(opts.bombed!=null&&opts.bombed<NF){const g=opts.bombed;F[g].money=Math.round(F[g].money*BALANCE.campaign.bomberWing.battleFundsMult);
    for(const p of homeOf(g).plots)if(p.fac&&p.fac.type==='depot'){blockPlot(p,false);p.fac=null;}}
  }

  // ================= carrier battles (v23.32) =================
  // One giant carrier per team, anchored along its edge of the sea, its sections commanded by the team's players. It launches
  // aircraft from its deck and gunboats from its side, defends itself with point-defence and deck guns, and is only lost
  // when its reactor goes: the reactor is sealed until enough subsystems are destroyed (the breach), or sabotaged from
  // inside by boarders. G.ships = the ships; G.carriers[f] = player f's section (x, z, ang, alive, cvName: what planes,
  // the HUD and the end of battle read).
  const CV=BALANCE.carrier;G.carrierMode=CVM;G.bridges=(mapDef.necks||[]).filter(n=>n.bridge).concat((mapDef.spans||[]).filter(n=>n.high&&n.s0!=null));   // causeways the renderer draws as bridges
  G.carriers=[];G.ships=[];
  const nearestOf=(list,p)=>{let b=null,bd=1e9;for(const q of list){const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<bd){bd=d;b=q;}}return b;};
  const liveCarriers=()=>G.carriers.filter(c=>c&&c.alive);
  const liveShips=()=>G.ships.filter(S=>S.alive);
  const foeShips=f=>G.ships.filter(S=>S.alive&&hostile(S.players[0],f));
  function deckPoint(c,i){return c.spots[i%c.spots.length];}
  const planesOf=c=>G.units.filter(u=>u.alive&&u.carrier===c);
  function stowPlane(u){u.ao=0;u.vy=0;u.reatk=false;   // aboard: a free deck spot, or below deck when the deck is full
    if(u.manualOnce&&!u.order){u.manual=false;u.manualOnce=false;}   // a one-off order is done: back to Auto
    const c=u.carrier,taken=new Set(G.units.filter(o=>o!==u&&o.alive&&o.carrier===c&&o.onDeck&&o.deckI!=null).map(o=>o.deckI));
    let i=0;while(taken.has(i))i++;u.deckI=i;u.stowed=i>=c.spots.length;u.onDeck=true;u.pstate='deck';u.landed=true;u.altK=0;
    u.mission=null;u.target=null;u.dropping=false;}
  const capOf=c=>c.ship.n>1?CV.maxPlanesTeam:CV.maxPlanes;
  function nextType(c){const ps=planesOf(c),nd=ps.filter(u=>u.type==='dropship').length,ni=ps.filter(u=>u.type==='intc').length,mi=c.ship.n>1?CV.maxIntcTeam:CV.maxIntc;
    for(let k=0;k<CV.seq.length;k++){const t=CV.seq[c.seqI%CV.seq.length];if((t!=='dropship'||nd<CV.maxDrop)&&(t!=='intc'||ni<mi))return t;c.seqI++;}return 'cas';}
  function carrierPlaneSpawn(c,type){type=type||nextType(c);c.seqI++;
    const u=spawnUnit(type,c.f,c.x,c.z);u.carrier=c;u.ammo=u.def.ammo;u.manual=false;u.rearmT=0;u.sortieT=0;stowPlane(u);u.ang=c.ang;
    const p=deckPoint(c,u.deckI);u.x=p.x;u.z=p.z;return u;}
  function carrierBoatSpawn(c,type){const S=c.ship,s=c.mid+((c.boatI=(c.boatI||0)+1)%3-1)*(c.hi-c.lo)*.3,p=shipPt(S,s,.5+CV.boatOffset/S.B);
    const u=spawnUnit(type||'boat',c.f,p.x,p.z);u.cvBoat=c;u.ang=Math.atan2(S.nz,S.nx);u.patI=c.boatI;u.patLeg=c.boatI%2;
    if(F[c.f].player&&!F[c.f].ai)u.cvPatrol=true;else{const g=c.guns.find(q=>q.alive)||c.bays.find(q=>q.alive);if(g)setGuard([u],g);}   // a player's new gunboats patrol in front of their section (the AI sends its own in waves)
    return u;}
  // ---- subsystems, crews ----
  function sysSpawn(S,k,s,w,sec,hpK){const D=CV.sys[k],p=shipPt(S,s,w),type='cv'+k;
    const u=spawnUnit(type,sec.f,p.x,p.z,{x:p.x,z:p.z,ax:p.x,az:p.z,lx:p.x,lz:p.z});
    u.ang=S.ang;u.ship=S;u.sec=sec;u.cvs={s,w};u.mountY=CV.deck+(k==='bay'?-4.5:k==='engine'?-3:0);
    if(D.hp){u.hp=u.maxHp=D.hp*(hpK||1);}S.systems.push(u);
    // the flak gun's oval
    if(k==='flak')u.zone=o=>{const q=shipLocal(S,o.x,o.z),a=.5+CV.flakZone[0]/S.L,b=.5+CV.flakZone[1]/S.B;return (q.s/a)**2+(q.w/b)**2<=1;};
    if(k==='reactor')S.reactor=u;return u;}
  function deckSpawn(type,f,S,s,w,o){const p=shipPt(S,s,w);
    const u=spawnUnit(type,f,p.x,p.z,Object.assign({x:p.x,z:p.z,ax:p.x,az:p.z,lx:p.x,lz:p.z,deck:S,mountY:CV.deck},o||{}));u.ang=S.ang;S.crew.push(u);return u;}
  // (26.25, Keegan: no single-man deck units) n boarders arrive as ceil(n/4) Boarding Marine squads, spread along the bay
  function deckBoard(n,f,S,s,w){const k=Math.max(1,Math.ceil(n/4));for(let i=0;i<k;i++)deckSpawn('bmar',f,S,s+((i%3)-1)*.012,w-Math.floor(i/3)*.04,{board:true});}
  function deckClamp(u){const S=u.deck,q=shipLocal(S,u.x,u.z),s=Math.max(-.48,Math.min(.46,q.s)),w=Math.max(-.46,Math.min(.46,q.w));
    if(s!==q.s||w!==q.w){const p=shipPt(S,s,w);u.x=p.x;u.z=p.z;}}
  function secOf(S,s){return S.secs[Math.max(0,Math.min(S.n-1,Math.floor((s+.5)*S.n)))];}
  // what a boarding party goes for: life support while it stands (it keeps the marines coming), then the reactor
  function boardObjective(u){const S=u.deck;const life=S.systems.find(q=>q.def.cvsys==='life'&&q.alive);if(life)return life;
    return S.reactor&&S.reactor.alive?S.reactor:nearestOf(S.systems.filter(q=>q.alive),u);}
  // the damage a subsystem actually takes: inner systems only from boarders, the reactor sealed until breached, shields
  // cut everything else (but not boarders, who are inside them), the section's armour upgrade
  function cvGate(t,amt,src){const S=t.ship;if(!S||!S.alive)return 0;const inside=!!(src&&src.deck===S);
    if(t.def.inner&&!inside)return 0;
    if(t===S.reactor&&!S.exposed)amt*=inside?CV.boardReactor:0;
    if(!inside&&t.def.cvsys!=='shield'&&S.shields>0)amt*=CV.shieldMult;
    const a=t.sec&&t.sec.up.arm;if(a)amt*=1-CV.buy.armour.k*a;
    return amt;}
  // deck units (marines aboard a carrier, theirs or the enemy's): walk the deck, shoot hostile crew, plant charges
  function deckTick(u,dt){
    const d=u.def,S=u.deck;u.cd-=dt;u.acqT-=dt;u.vx=u.vz=0;
    if(u.forced&&!u.forced.alive)u.forced=null;
    if(u.acqT<=0){u.acqT=.35+rnd()*.3;let t=u.forced,bd=(u.board?d.sight:CV.marineAlert)**2;
      if(!t)for(const o of S.crew){if(!o.alive||!hostile(o.f,u.f))continue;const dd=(o.x-u.x)**2+(o.z-u.z)**2;if(dd<bd){bd=dd;t=o;}}
      if(!t&&u.board){if(!u.obj||!u.obj.alive)u.obj=boardObjective(u);t=u.obj;}
      u.target=t;}
    const t=u.target&&u.target.alive?u.target:null;
    let gx=u.goal?u.goal.x:u.ax,gz=u.goal?u.goal.z:u.az,stop=.8;
    if(t){const dist=Math.hypot(t.x-u.x,t.z-u.z);
      if(t.def.cvsys){const reach=(t.def.rad||4)+CV.chargeR;   // a part of the ship: plant charges on it
        if(dist<=reach){u.ang=Math.atan2(t.z-u.z,t.x-u.x);if(u.cd<=0&&hostile(t.f,u.f)&&!d.unarmed){damage(t,CV.charge,u.f,u.x,u.z,u,'charge');u.cd=1;u.planting=G.time;}if(!u.goal)return;}
        else if(!u.goal){gx=t.x;gz=t.z;stop=reach*.8;}}
      else if(dist<=d.range){u.ang=angLerp(u.ang,Math.atan2(t.z-u.z,t.x-u.x),dt*9);
        if(u.cd<=0&&!d.unarmed){fire(u,t,dist);u.cd=d.rof*vRof(u)*(CB.rofJitterMin+rnd()*CB.rofJitterSpread);}if(!u.goal)return;}
      else if(!u.goal){gx=t.x;gz=t.z;stop=d.range*.8;}}
    const dx=gx-u.x,dz=gz-u.z,L=Math.hypot(dx,dz);
    if(L>stop){const st=Math.min(L-stop*.5,d.speed*CV.deckSpeed*dt);u.x+=dx/L*st;u.z+=dz/L*st;u.ang=Math.atan2(dz,dx);u.vx=dx/L*d.speed;u.vz=dz/L*d.speed;}
    else if(u.goal){u.ax=u.goal.x;u.az=u.goal.z;u.goal=null;}
    deckClamp(u);}
  function deckOrder(us,kind,a,b){
    for(const [i,u] of us.entries()){
      if(kind==='attack'&&a&&a.alive&&(a.deck===u.deck||a.ship===u.deck)){u.forced=a;u.goal=null;}
      else if(kind==='move'||kind==='amove'){u.forced=null;u.goal={x:a+((i%4)-1.5)*1.6,z:b+(Math.floor(i/4)-1)*1.6};}
      else if(kind==='slots'&&Array.isArray(a)&&a[i%a.length]){const p=a[i%a.length];u.forced=null;u.goal={x:p.x,z:p.z};}
      else if(kind==='stop'){u.forced=null;u.goal=null;u.ax=u.x;u.az=u.z;}}}
  // dropships: fly to a hangar bay of the enemy ship and put a boarding party aboard
  // ---- VTOL Transport (v23.76): it flies to a landing spot (tr.ph 'go'), sets down ('down', landK 0 to 1) facing tr.face, then on the
  // ground ('ground') its squad walks up the rear ramp (mode 'load') or files off it ('unload'), then it lifts off ('up').
  const VT=BALANCE.vtol;
  const canBoard=p=>p&&p.alive&&p.def.armor==='inf'&&!p.man&&!p.emerge&&!p.deck&&p.aboard==null;
  function vtolRamp(u){const c=Math.cos(u.ang),s=Math.sin(u.ang);return {x:u.x-c*VT.rampBack,z:u.z-s*VT.rampBack,c,s};}
  function board(p,v){releaseUnit(p);setIdle(p);p.target=null;p.aboard=v.id;p.aboardU=v;p.stowed=true;(v.cargo=v.cargo||[]).push(p);emit('board',p,v);}
  function unboard(p,v,n){const R=vtolRamp(v),l=((n%4)-1.5)*1.3,bk=2.6+Math.floor(n/4)*1.4,g=gridOf(p);
    const at=snapPassable(R.x,R.z,g);p.x=at.x;p.z=at.z;p.aboard=null;p.aboardU=null;p.stowed=false;setIdle(p);
    const to=snapPassable(R.x-R.c*bk-R.s*l,R.z-R.s*bk+R.c*l,g);orderMove([p],to.x,to.z,false);emit('unboard',p,v);}
  function vtolTick(u,dt){const T=u.tr;T.t+=dt;
    if(T.ph==='go'){const d=Math.hypot(u.x-T.x,u.z-T.z);
      if(d<1.6||(u.mode!=='move'&&d<4)){T.ph='down';setIdle(u);}else if(u.mode!=='move'){if(T.t>60){u.tr=null;return false;}orderMove([u],T.x,T.z,false);}
      return false;}
    setIdle(u);
    if(T.face!=null){let a=T.face-u.ang;a=Math.atan2(Math.sin(a),Math.cos(a));u.ang+=Math.max(-dt*1.6,Math.min(dt*1.6,a));}   // turn the ramp to the squad
    if(T.ph==='down'){u.landK=Math.min(1,(u.landK||0)+dt/VT.land);if(u.landK>=1){T.ph='ground';T.t=0;T.e=0;T.n=0;emit('vtolLand',u);}return true;}
    if(T.ph==='up'){u.landK=Math.max(0,(u.landK||0)-dt/VT.land);if(u.landK<=0){const a=T.after;u.tr=null;u.landK=0;emit('vtolLift',u);if(a)orderAs(u.f,a.kind,[u.id],a.a,a.b);}return true;}
    if(T.mode==='load'){u.cargo=u.cargo||[];const R=vtolRamp(u);let left=0;
      for(const p of T.us){if(seats(u.cargo)+(p.sqN||1)>u.def.carry)continue;if(!canBoard(p)||p.f!==u.f)continue;
        if(Math.hypot(p.x-R.x,p.z-R.z)<VT.loadR){board(p,u);continue;}left++;
        if(p.mode!=='move'||T.t-(p.vtT||-9)>4){p.vtT=T.t;const g=snapPassable(R.x,R.z,gridOf(p));orderMove([p],g.x,g.z,false);}}
      if(!left||seats(u.cargo)>=u.def.carry||T.t>VT.maxWait)T.ph='up';}
    else{T.e+=dt;while(T.e>=VT.exitGap&&u.cargo&&u.cargo.length){T.e-=VT.exitGap;unboard(u.cargo.shift(),u,T.n++);}if(!u.cargo||!u.cargo.length)T.ph='up';}
    return true;}
  function landSpot(x,z){const g=pass;let p=snapPassable(x,z,g);return p;}
  const seats=c=>c?c.reduce((a,p)=>a+(p.sqN||1),0):0;
  function vtolLoad(f,vid,ids){const v=unitById(vid);if(v&&v.f===f&&isLC(v))return lcLoad(f,v,ids);if(!v||v.f!==f||!v.def.vtol)return {ok:false};
    const free=v.def.carry-seats(v.cargo);if(free<=0)return {ok:false,err:'The VTOL is full.'};
    let ps=(Array.isArray(ids)?ids:[]).map(unitById).filter(p=>canBoard(p)&&p.f===f);if(!ps.length)return {ok:false,err:'Only infantry can board a VTOL.'};
    ps.sort((a,b)=>Math.hypot(a.x-v.x,a.z-v.z)-Math.hypot(b.x-v.x,b.z-v.z));{let k=0;ps=ps.filter(p=>(k+=p.sqN||1)<=free);}if(!ps.length)return {ok:false,err:'No room aboard for that squad.'};   // (v25.27) seats count men, not squads
    const cx=ps.reduce((a,p)=>a+p.x,0)/ps.length,cz=ps.reduce((a,p)=>a+p.z,0)/ps.length;let dx=v.x-cx,dz=v.z-cz,dl=Math.hypot(dx,dz);if(dl<.5){dx=Math.cos(v.ang);dz=Math.sin(v.ang);dl=1;}
    const sp=landSpot(cx+dx/dl*VT.spotOff,cz+dz/dl*VT.spotOff),face=Math.atan2(sp.z-cz,sp.x-cx);   // the ramp (at its tail) towards the squad
    if(v.tr&&v.tr.ph==='ground'){v.tr.mode='load';v.tr.us=ps;v.tr.t=0;return {ok:true,n:ps.length};}
    v.tr={ph:v.landK>0?'down':'go',x:sp.x,z:sp.z,face,mode:'load',us:ps,t:0};if(v.tr.ph==='go')orderMove([v],sp.x,sp.z,false);return {ok:true,n:ps.length};}
  function vtolUnload(f,vid,x,z){const v=unitById(vid);if(v&&v.f===f&&isLC(v))return lcUnload(f,v,x,z);if(!v||v.f!==f||!v.def.vtol||!v.cargo||!v.cargo.length)return {ok:false,err:'Nothing aboard to put down.'};
    const at=isFinite(x)&&isFinite(z)?{x:+x,z:+z}:{x:v.x,z:v.z},sp=landSpot(at.x,at.z);
    if(v.tr&&v.tr.ph==='ground'){v.tr.mode='unload';v.tr.e=0;return {ok:true};}
    v.tr={ph:v.landK>0||Math.hypot(sp.x-v.x,sp.z-v.z)<1.6?'down':'go',x:sp.x,z:sp.z,face:null,mode:'unload',us:[],t:0};if(v.tr.ph==='go')orderMove([v],sp.x,sp.z,false);return {ok:true};}
  function vtolLost(v){const landed=(v.landK||0)>.6,ps=v.cargo.slice();v.cargo.length=0;let n=0;   // shot down in the air: everyone aboard is lost
    for(const p of ps){if(!p.alive)continue;if(landed&&n<ps.length*VT.landedSurvive){unboard(p,v,n++);p.hp=Math.max(1,p.hp*.5);continue;}
      p.alive=false;p.aboard=null;p.aboardU=null;F[p.f].losses++;emit('death',p);}}

  // ---- (26.72) LANDING CRAFT in land battles. Built at a Dockyard (it remembers it: lcHome). It carries up to landCarry infantry:
  // troops board it on a shore (right-click it with infantry, or it with them), or are bought straight aboard from its card while it lies
  // at a Dockyard's quay (lcq, each takes its training time). Unload: it sails to the water nearest the spot clicked (only water it can
  // reach), runs up on the beach (tr.ph 'ground'), the troops file off onto the nearest dry land and walk on to the spot, then it sails
  // back to its Dockyard on its own (tr.ph 'home'). Sunk: everyone aboard drowns (beached: they wade ashore).
  const LCB=BALANCE.landing,SEAL=new Map();
  const isLC=u=>!!(u&&u.def.lc&&!G.carrierMode);
  const lcCap=u=>u.def.landCarry||u.def.carry;
  // which body of water each cell of a boat grid belongs to (8-connected), so a boat is only sent where it can sail
  function seaLab(g){let L=SEAL.get(g);if(L)return L;L=new Int32Array(GW*GH);let id=0;const st=[];
    for(let c0=0;c0<GW*GH;c0++){if(!g[c0]||L[c0])continue;id++;L[c0]=id;st.push(c0);
      while(st.length){const c=st.pop(),ci=c%GW,cj=(c-ci)/GW;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=GW||nj>=GH)continue;const n=nj*GW+ni;if(g[n]&&!L[n]){L[n]=id;st.push(n);}}}}
    SEAL.set(g,L);return L;}
  // the nearest water to (x,z) this boat can reach
  function lcSpot(u,x,z){const g=gridOf(u),L=seaLab(g),mc=nearestPassCell(cellOf(u.x,u.z),g),my=mc>=0?L[mc]:0;if(!my)return null;
    let c0=cellOf(x,z);if(c0<0)c0=cellOf(Math.max(X0+1,Math.min(X0+WORLD_W-1,x)),Math.max(Z0+1,Math.min(Z0+WORLD_H-1,z)));if(c0<0)return null;
    if(g[c0]&&L[c0]===my)return cellCenter(c0);const ci=c0%GW,cj=(c0-ci)/GW;
    for(let r=1;r<LCB.spotR;r++){let best=-1,bd=1e9;for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){if(Math.abs(di)!==r&&Math.abs(dj)!==r)continue;const i=ci+di,j=cj+dj;if(i<0||j<0||i>=GW||j>=GH)continue;
      const k=j*GW+i;if(g[k]&&L[k]===my){const dd=di*di+dj*dj;if(dd<bd){bd=dd;best=k;}}}if(best>=0)return cellCenter(best);}
    return null;}
  // the dry land where troops step ashore: nearest the boat, toward where they are headed
  function lcShore(u,tx,tz){let dx=tx-u.x,dz=tz-u.z,dl=Math.hypot(dx,dz);if(dl<.5){dx=Math.cos(u.ang);dz=Math.sin(u.ang);dl=1;}
    const p=snapPassable(u.x+dx/dl*3,u.z+dz/dl*3,pass);return {x:p.x,z:p.z};}
  // the Dockyard it belongs to (or the nearest one of its army's it can sail to), and whether it lies at one now
  function lcDocks(u){const out=[];for(const z of G.zones){if(z.owner!==u.f)continue;const d=dockyardOf(z);if(d)out.push({z,w:d.water});}return out;}
  function lcDocked(u){if(!isLC(u))return null;for(const o of lcDocks(u))if(Math.hypot(o.w.x-u.x,o.w.z-u.z)<LCB.dockR)return o.z;return null;}
  function lcHomeGo(u){const ds=lcDocks(u);if(!ds.length){u.tr=null;return;}
    let best=ds.find(o=>o.z.id===u.lcHome)||null;if(!best){let bd=1e9;for(const o of ds){const d=Math.hypot(o.w.x-u.x,o.w.z-u.z);if(d<bd){bd=d;best=o;}}}
    const sp=lcSpot(u,best.w.x,best.w.z);if(!sp){u.tr=null;return;}u.lcHome=best.z.id;
    u.tr={ph:'home',x:sp.x,z:sp.z,mode:null,us:[],t:0};orderMove([u],sp.x,sp.z,false);}
  function lcUnboard(p,v,n){const T=v.tr,g=gridOf(p),l=((n%4)-1.5)*1.2,c=Math.cos(v.ang),s=Math.sin(v.ang);
    const at=snapPassable(T.sx-s*l,T.sz+c*l,g);p.x=at.x;p.z=at.z;p.aboard=null;p.aboardU=null;p.stowed=false;setIdle(p);
    const to=snapPassable(T.lx-s*l*1.4,T.lz+c*l*1.4,g);orderMove([p],to.x,to.z,false);emit('unboard',p,v);}
  function lcLandTick(u,dt){
    if(u.lcq&&u.lcq.length){const z=lcDocked(u);if(z&&u.f===z.owner){const q=u.lcq[0];q.t+=dt*devK(u.f);   // troops bought aboard: they board at the quay
      if(q.t>=q.T){u.lcq.shift();const p=spawnUnit(q.type,u.f,u.x,u.z);board(p,u);emit('lcboard',p,u,z);}}}
    const T=u.tr;if(!T)return false;T.t+=dt;
    if(T.ph==='go'||T.ph==='home'){const d=Math.hypot(u.x-T.x,u.z-T.z);
      if(d<2.5||(u.mode!=='move'&&d<9)){if(T.ph==='home'){u.tr=null;setIdle(u);u.landK=0;emit('lcDock',u);return false;}
        T.ph='ground';T.t=0;T.e=0;T.n=0;setIdle(u);u.landK=1;if(T.mode==='unload'){const s=lcShore(u,T.lx,T.lz);T.sx=s.x;T.sz=s.z;}emit('lcBeach',u);return true;}
      if(u.mode!=='move'){if(T.t>(T.ph==='home'?180:120)){u.tr=null;return false;}orderMove([u],T.x,T.z,false);}
      return false;}
    if(T.ph==='up'){const a=T.after;u.tr=null;u.landK=0;if(a)orderAs(u.f,a.kind,[u.id],a.a,a.b);return false;}
    setIdle(u);   // run up on the beach
    if(T.mode==='load'){u.cargo=u.cargo||[];let left=0;
      for(const p of T.us){if(seats(u.cargo)+(p.sqN||1)>lcCap(u))continue;if(!canBoard(p)||p.f!==u.f)continue;
        if(Math.hypot(p.x-T.sx,p.z-T.sz)<LCB.loadR){board(p,u);continue;}left++;
        if(p.mode!=='move'||T.t-(p.vtT||-9)>4){p.vtT=T.t;const g=snapPassable(T.sx,T.sz,gridOf(p));orderMove([p],g.x,g.z,false);}}
      if(!left||seats(u.cargo)>=lcCap(u)||T.t>LCB.maxWait){u.tr=null;u.landK=0;}}
    else{T.e+=dt;while(T.e>=LCB.exitGap&&u.cargo&&u.cargo.length){T.e-=LCB.exitGap;lcUnboard(u.cargo.shift(),u,T.n++);}
      if(!u.cargo||!u.cargo.length){u.landK=0;lcHomeGo(u);}}
    return true;}
  function lcLoad(f,v,ids){const free=lcCap(v)-seats(v.cargo)-lcQSeats(v);if(free<=0)return {ok:false,err:'The Landing Craft is full.'};
    let ps=(Array.isArray(ids)?ids:[]).map(unitById).filter(p=>canBoard(p)&&p.f===f);if(!ps.length)return {ok:false,err:'Only infantry can board a Landing Craft.'};
    ps.sort((a,b)=>Math.hypot(a.x-v.x,a.z-v.z)-Math.hypot(b.x-v.x,b.z-v.z));{let k=0;ps=ps.filter(p=>(k+=p.sqN||1)<=free);}if(!ps.length)return {ok:false,err:'No room aboard for that squad.'};
    const cx=ps.reduce((a,p)=>a+p.x,0)/ps.length,cz=ps.reduce((a,p)=>a+p.z,0)/ps.length,sp=lcSpot(v,cx,cz);if(!sp)return {ok:false,err:'The Landing Craft cannot reach the shore near them.'};
    const sh=snapPassable(sp.x,sp.z,pass);
    v.tr={ph:Math.hypot(sp.x-v.x,sp.z-v.z)<2.5?'ground':'go',x:sp.x,z:sp.z,sx:sh.x,sz:sh.z,mode:'load',us:ps,t:0,e:0,n:0};if(v.tr.ph==='go')orderMove([v],sp.x,sp.z,false);else v.landK=1;
    for(const p of ps){p.vtT=0;const g=snapPassable(sh.x,sh.z,gridOf(p));orderMove([p],g.x,g.z,false);}
    return {ok:true,n:ps.length};}
  function lcUnload(f,v,x,z){if(!v.cargo||!v.cargo.length)return {ok:false,err:'Nothing aboard to put ashore.'};
    const here=!(isFinite(x)&&isFinite(z)),tx=here?v.x:+x,tz=here?v.z:+z,sp=lcSpot(v,tx,tz);if(!sp)return {ok:false,err:'The Landing Craft cannot reach a shore near there.'};
    const onLand=!here&&passable(tx,tz,pass),sh=snapPassable(sp.x,sp.z,pass);let lx=tx,lz=tz;
    if(!onLand){let dx=sh.x-sp.x,dz=sh.z-sp.z,dl=Math.hypot(dx,dz)||1;const p=snapPassable(sh.x+dx/dl*LCB.inland,sh.z+dz/dl*LCB.inland,pass);lx=p.x;lz=p.z;}
    v.tr={ph:'go',x:sp.x,z:sp.z,lx,lz,sx:sh.x,sz:sh.z,mode:'unload',us:[],t:0,e:0,n:0};
    if(Math.hypot(sp.x-v.x,sp.z-v.z)<2.5){v.tr.ph='ground';v.landK=1;const s=lcShore(v,lx,lz);v.tr.sx=s.x;v.tr.sz=s.z;}else orderMove([v],sp.x,sp.z,false);
    return {ok:true};}
  // troops bought straight aboard from its card (any infantry the army can field, no barracks needed): paid now, they board at a quay
  const lcQSeats=u=>(u.lcq||[]).reduce((a,q)=>a+(UTYPES[q.type].sqN||1),0);
  const lcCanBuyType=t=>{const d=UTYPES[t];return !!d&&d.armor==='inf'&&!d.noRecruit&&!d.static&&!d.mange&&!d.builder&&!d.covert&&!d.banner&&d.cost>0&&t!=='colonist'&&t!=='agent';};
  function lcBuyErr(f,v,t){if(!isLC(v)||v.f!==f||!v.alive)return 'Select one of your Landing Craft.';if(!lcCanBuyType(t))return 'Only infantry can go aboard.';
    const d=UTYPES[t];if(G.civ&&civLocked(f,t))return `${d.name}s are not researched yet.`;
    if(seats(v.cargo)+lcQSeats(v)+(d.sqN||1)>lcCap(v))return `No room aboard (${lcCap(v)} seats).`;
    if(F[f].money<d.cost)return `Need $${d.cost}.`;if(F[f].player&&F[f].hr<d.hr)return `Need ${d.hr} manpower.`;if(atCap(f))return 'Unit cap reached.';return null;}
  function lcBuy(f,vid,t){const v=unitById(vid),e=lcBuyErr(f,v,t);if(e)return {ok:false,err:e};const d=UTYPES[t];
    F[f].money-=d.cost;if(F[f].player)F[f].hr-=d.hr;(v.lcq=v.lcq||[]).push({type:t,t:0,T:Math.max(2,d.build*BALANCE.recruitQ.k)});return {ok:true,docked:!!lcDocked(v)};}
  Object.assign(G,{isLC,lcCap,lcDocked,lcQSeats,lcCanBuyType,lcBuyErr,lcSeats:u=>seats(u.cargo)});
  // (26.72) delete your own units (the command card's Delete, with a confirmation): they are lost as if killed
  function scuttle(f,ids){let n=0;for(const id of (Array.isArray(ids)?ids:[])){const u=unitById(id);
      if(!u||!u.alive||u.f!==f||u.def.static||u.def.struct||u.def.cvsys||u.def.carrier||u.def.rail||u.onDeck||u.aboard!=null||u.deck)continue;
      u.hp=0;u.alive=false;if(u.type==='airship')zepDown(u);else if(u.def.air||u.def.plane)airDown(u);
      F[f].losses++;emit('death',u);if(u.cargo&&u.cargo.length)vtolLost(u);n++;}
    return n?{ok:true,n}:{ok:false,err:'Nothing selected that can be deleted.'};}
  function boardMission(u,S,near){const bays=S.systems.filter(q=>q.def.cvsys==='bay');if(!bays.length)return null;
    const b=nearestOf(bays,near||u),p=shipPt(S,b.cvs.s,.62);return {type:'board',ship:S,bay:b,x:p.x,z:p.z,manual:!!u.manual};}
  function boardTick(u,dt){const m=u.mission,S=m.ship;
    if(!S.alive){rtb(u,'target ship sunk');return;}
    steer(u,m.x,m.z,dt);fly(u,dt);const dd=Math.hypot(m.x-u.x,m.z-u.z);u.altK=Math.min(u.altK,Math.max(.1,dd/AIR.approach));
    if(dd<8){const n=u.def.carry,b=m.bay;
      deckBoard(n,u.f,S,b.cvs.s,.42);
      u.ammo=0;emit('board',u,S,n);rtb(u,'boarding party delivered');}}
  // what a carrier's aircraft do on their own: fighters guard the ship, strike jets go for gunboats near it, then the
  // enemy ship's guns and parts, bombers for its most valuable part in reach, dropships board it
  function sysScore(o,S,u){const k=o.def.cvsys;if(!o.alive||o.def.inner||(o===S.reactor&&!S.exposed))return 0;
    if(k==='shield'&&S.shields<=0)return 0;let p=CV.pri[k]||1;if(o.hp<o.maxHp*.6)p*=1.4;
    return p*(1+((u.id*7+o.id*13)%10)/30);}   // a little spread, so a whole wing doesn't pile onto one part
  function pickSys(u,filter){let best=null,bs=0;
    for(const S of foeShips(u.f))for(const o of S.systems){if(filter&&!filter(o))continue;const sc=sysScore(o,S,u)/(1+Math.hypot(o.x-u.x,o.z-u.z)/900);if(sc>bs){bs=sc;best=o;}}
    return best;}
  function carrierMission(u){
    const c=u.carrier,d=u.def,S=c.ship;
    if(u.type==='intc'){let best=null,bd=CV.airCover;
      for(const o of airborneHostiles(u.f)){const q=shipLocal(S,o.x,o.z),dd=Math.max(0,Math.abs(q.s)-.5)*S.L+Math.max(0,Math.abs(q.w)-.5)*S.B;if(dd<bd){bd=dd;best=o;}}
      if(best)return {type:'intercept',target:best,x:best.x,z:best.z};
      const E=u.id%2?nearestOf(foeShips(u.f),c):null;   // half hold the air over the ship, half sweep the middle of the sea ahead of the strikes
      if(E)return {type:'patrol',x:(c.x+E.x)/2,z:(c.z+E.z)/2};
      return {type:'patrol',x:c.x+S.nx*CV.coverAhead,z:c.z+S.nz*CV.coverAhead};}
    if(u.type==='cas'){let best=null,bd=CV.boatThreat;
      for(const o of G.units){if(!o.alive||!o.def.naval||!hostile(o.f,u.f)||!canHurt(d,o))continue;const dd=Math.hypot(o.x-c.x,o.z-c.z);if(dd<bd){bd=dd;best=o;}}
      if(!best)best=pickSys(u,o=>o.def.cvsys==='pd'||o.def.cvsys==='gun'||o.def.cvsys==='flak')||pickSys(u);
      return best?{type:'cas',target:best,x:best.x,z:best.z}:null;}
    if(u.type==='bomb'||u.type==='pbomb'){const t=pickSys(u,o=>!!CV.sys[o.def.cvsys].hp);return t?{type:'bomb',x:t.x,z:t.z,target:t}:null;}
    if(u.type==='dropship'){const T=nearestOf(foeShips(u.f),c);return T?boardMission(u,T,c):null;}
    return null;
  }
  // a carrier plane: on deck (rearm, then launch off the deck edge by a hangar bay) -> out (mission) -> rtb -> deck
  function carrierPlane(u,dt){
    const d=u.def,c=u.carrier;u.cd-=dt;
    if(!c.alive){   // the carrier went down: planes aboard go with it, those aloft circle until they run dry
      if(u.onDeck){u.alive=false;emit('death',u);return;}
      u.strandT=(u.strandT||0)+dt;steer(u,u.x+Math.cos(u.ang+1)*10,u.z+Math.sin(u.ang+1)*10,dt);fly(u,dt);
      if(u.strandT>AIR.stranded){u.alive=false;emit('death',u);}return;}
    const S=c.ship;
    if(u.onDeck){
      const p=deckPoint(c,u.deckI);u.x=p.x;u.z=p.z;u.ang=c.ang;u.landed=true;u.altK=0;
      if(u.rearmT>0&&!u.manual&&c.alert>G.time){u.rearmT=0;u.ammo=d.ammo;u.hp=Math.max(u.hp,u.maxHp*CV.scramblePatch);}   // scramble: patch up, rearm, go
      if(u.rearmT>0){u.rearmT-=dt;u.hp=Math.min(u.maxHp,u.hp+u.repairRate*dt);if(u.rearmT<=0){u.ammo=d.ammo;u.hp=u.maxHp;}u.readyT=null;return;}
      if(u.readyT==null)u.readyT=G.time;
      let m=null;
      if(u.escortOf){const D=u.escortOf;if(!D.alive||D.onDeck||D.pstate!=='out')u.escortOf=null;else m={type:'escort',target:D,x:D.x,z:D.z};}   // called up to escort a dropship
      if(!m){if(u.manual){if(u.order){m=missionFromOrder(u,u.order);u.order=null;}}
      else if(!G.aiPassive){if(u.type!=='intc'&&!CV.waveFree.includes(u.type)&&!(c.waveUntil>G.time)&&G.time-u.readyT<CV.waveMaxWait)return;m=carrierMission(u);}}   // strike planes go out together (or after waveMaxWait)
      if(m&&c.catT<=G.time){   // launches in bursts: launchPerBay planes side by side out of one hangar bay, then the next bay
        const bays=c.bays.filter(b=>b.alive),b=bays.length?bays[c.bayI%bays.length]:null,k=c.catK=(c.catK||0)+1;
        if(k>=CV.launchPerBay){c.catK=0;c.bayI++;c.catT=G.time+CV.launchGap;}
        const lp=shipPt(S,(b?b.cvs.s:c.mid)+((k-1)-(CV.launchPerBay-1)/2)*CV.launchSpread/S.L,.46);
        u.mission=m;u.pstate='out';u.onDeck=false;u.stowed=false;u.deckI=null;u.landed=false;u.altK=.04;
        u.x=lp.x;u.z=lp.z;u.ang=Math.atan2(S.nz,S.nx);u.sortieT=0;u.dropping=false;u.inPass=false;u.egressT=0;u.form=null;u.readyT=null;
        if(u.type==='dropship'&&m.type==='board')assignEscorts(c,u);
        else if(!u.manual&&m.type!=='escort'&&u.type!=='intc'&&u.type!=='dropship'&&c.waveUntil>G.time&&Math.hypot(m.x-u.x,m.z-u.z)>CV.formMin){   // joins this wave's formation
          const fl=c.flights||(c.flights={}),q=fl[u.type];   // one V per aircraft type, so each flies at its own speed
          const F=q&&q.t>=G.time-CV.waveWindow-1&&!q.broken?q:(fl[u.type]={t:G.time,lead:null,n:0,members:[],broken:false});
          u.form={F,i:F.n++};F.members.push(u);if(!F.lead)F.lead=u;}}
      return;}
    u.landed=false;if(u.altK==null||u.altK<1)u.altK=Math.min(1,(u.altK||0)+dt/AIR.climb);planeAlt(u,dt);
    u.sortieT+=dt;
    if(u.pstate==='out'){
      const m=u.mission;if(m&&m.type==='bomb'&&m.target&&!u.dropping){if(m.target.alive){m.x=m.target.x;m.z=m.target.z;}else m.target=null;}
      if(u.sortieT>d.sortie*CV.sortieMult||u.hp<u.maxHp*CV.breakOff||u.ammo<=0||!m)rtb(u,rtbWhy(u,d,d.sortie*CV.sortieMult,CV.breakOff));
      else if(m.type==='board')boardTick(u,dt);
      else if(m.type==='escort')escortTick(u,dt);
      else if(!(u.form&&airFormTick(u,dt)))runMission(u,dt);}
    if(u.pstate==='rtb'||u.pstate==='hold'||u.pstate==='final'){u.pstate='rtb';
      steer(u,c.x,c.z,dt);fly(u,dt);const dd=Math.hypot(u.x-c.x,u.z-c.z);u.altK=Math.min(u.altK,Math.max(.15,dd/AIR.approach));
      if(dd<CV.catchR+d.speed*dt){stowPlane(u);u.rearmT=u.rearmMax=(d.rearm+(1-u.hp/u.maxHp)*d.rearm)/CV.rearmSpeed;u.repairRate=(u.maxHp-u.hp)/Math.max(1,u.rearmT);}}
  }
  // a V formation: the leader flies its own mission at the slowest member's speed; the others hold their slots off its wings
  function airFormTick(u,dt){const f=u.form,F=f.F,L=F.lead,m=u.mission;
    if(F.broken||!L||!L.alive||L.pstate!=='out'||!m||Math.hypot(m.x-u.x,m.z-u.z)<CV.formBreak||u.hp<u.maxHp*.5){if(u===L)F.broken=true;u.form=null;return false;}
    if(u===L){let mn=1e9,lag=false;for(const p of F.members)if(p.alive&&p.form&&p.form.F===F){mn=Math.min(mn,p.def.speed);if(p.form.lag>20)lag=true;}
      u.spdK=Math.min(1,mn/u.def.speed)*(lag?CV.formWait:1);return false;}   // the leader eases off while the others close up
    const row=Math.ceil(f.i/2),side=(f.i%2?1:-1)*row*CV.formGap,back=row*CV.formGap*.9,ca=Math.cos(L.ang),sa=Math.sin(L.ang);
    const sx=L.x-ca*back-sa*side,sz=L.z-sa*back+ca*side,dd=Math.hypot(sx-u.x,sz-u.z);
    f.lag=dd;steer(u,sx+ca*12,sz+sa*12,dt);u.spdK=dd>8?CV.formCatch:Math.min(1,L.def.speed*Math.min(1,mnSpeed(F)/L.def.speed)/u.def.speed);fly(u,dt);return true;}
  function mnSpeed(F){let mn=1e9;for(const p of F.members)if(p.alive&&p.form&&p.form.F===F)mn=Math.min(mn,p.def.speed);return mn;}
  // dropship escorts: up to `escorts` ready fighters (first) or attack jets from the same section
  function assignEscorts(c,D){let n=0;
    const ps=planesOf(c).filter(p=>p.onDeck&&!p.manual&&!(p.rearmT>0)&&!p.escortOf&&(p.type==='intc'||p.type==='cas')).sort((a,b)=>(a.type==='intc'?0:1)-(b.type==='intc'?0:1)||a.id-b.id);
    for(const p of ps){if(n>=CV.escorts)break;p.escortOf=D;p.escortI=n++;}}
  function escortTick(u,dt){const D=u.mission.target,d=u.def;
    if(!D||!D.alive||D.pstate!=='out'||!D.mission||D.mission.type!=='board'){u.escortOf=null;const m=G.aiPassive?null:carrierMission(u);if(m)u.mission=m;else rtb(u,'nothing left to escort');return;}
    if(u.type==='intc'){const t=pickAirTarget(u,D.x,D.z,CV.escortR);
      if(t){u.target=t;const ad=steer(u,t.x+Math.cos(t.ang)*t.def.speed*AIR.lead,t.z+Math.sin(t.ang)*t.def.speed*AIR.lead,dt);fly(u,dt);const dist=Math.hypot(t.x-u.x,t.z-u.z);
        if(dist<d.range&&ad<AIR.fireCone&&u.cd<=0&&u.ammo>0){fire(u,t,dist);u.ammo--;u.cd=d.rof*vRof(u);}return;}}
    else{const bm=D.mission;if(Math.hypot(bm.x-D.x,bm.z-D.z)<CV.escortStrike){   // close in: the attack jet goes for the guns guarding the bay
      const g=nearestOf(bm.ship.systems.filter(o=>o.alive&&(o.def.cvsys==='pd'||o.def.cvsys==='gun'||o.def.cvsys==='flak')),D);
      if(g&&Math.hypot(g.x-D.x,g.z-D.z)<CV.escortStrike*1.6){u.escortOf=null;u.mission={type:'cas',target:g,x:g.x,z:g.z};return;}}}
    const i=u.escortI||0,side=(i%2?1:-1)*CV.escortGap,ca=Math.cos(D.ang),sa=Math.sin(D.ang),sx=D.x-ca*4-sa*side,sz=D.z-sa*4+ca*side,dd=Math.hypot(sx-u.x,sz-u.z);
    u.target=null;steer(u,sx+ca*12,sz+sa*12,dt);u.spdK=dd>8?1:Math.min(1,D.def.speed/d.speed);fly(u,dt);}
  G.carrierPlaneStatus=u=>{if(!u.carrier)return null;if(!u.carrier.alive)return 'Carrier lost: ditching in '+Math.max(0,Math.ceil(AIR.stranded-(u.strandT||0)))+'s';
    if(u.onDeck)return u.rearmT>0?'On deck: rearming '+Math.ceil(u.rearmT)+'s':u.stowed?'Below deck: ready':(u.manual?'On deck: awaiting orders':'On deck: ready');
    if(u.mission&&u.mission.type==='board')return 'Boarding '+u.mission.ship.name;
    if(u.mission&&u.mission.type==='escort')return 'Escorting a dropship';
    if(u.form&&u.pstate==='out')return u.form.F.lead===u?'Leading a formation':'In formation';
    return u.pstate==='rtb'?'Returning to the carrier'+(u.rtbWhy?': '+u.rtbWhy:''):null;};
  if(CVM){
    // one ship per team, anchored along its own edge of the sea (more than two teams: round it), bow and stern along the edge
    const teams=[...new Set(F.map(f=>f.team))].sort((a,b)=>(b===F[0].team)-(a===F[0].team)),T=teams.length,nm0=(opts.rngSeed||seed)%CV.names.length;
    teams.forEach((team,ti)=>{const players=F.filter(g=>g.team===team).map(g=>g.id),n=players.length;
      // two carriers face each other across the sea; more stand on a ring as the sides of a regular polygon (3 a triangle, 4 a square,
      // 5 a pentagon...), each as long as its side allows with gaps at the corners
      const a=Math.PI+ti/T*TAU,B=CV.beam,R=Math.min(WORLD_W,WORLD_H)/2-CV.edge-B/2,L=T===2?CV.shipLen*WORLD_H:Math.min(CV.shipLen*Math.min(WORLD_W,WORLD_H)*.6,2*R*Math.tan(Math.PI/T)*.78);
      const cx=T===2?Math.cos(a)*(WORLD_W/2-CV.edge-B/2):Math.cos(a)*R,cz=T===2?Math.sin(a)*(WORLD_H/2-CV.edge-B/2):Math.sin(a)*R;
      const S={id:ti,team,players,n,x:cx,z:cz,L,B,tx:-Math.sin(a),tz:Math.cos(a),nx:-Math.cos(a),nz:-Math.sin(a),alive:true,breach:0,exposed:false,shields:0,lost:{},
        systems:[],crew:[],secs:[],reactor:null,name:CV.names[(nm0+ti*3)%CV.names.length]};
      S.ang=Math.atan2(S.tz,S.tx);G.ships.push(S);
      players.forEach((f,k)=>{const lo=-.5+k/n,hi=lo+1/n,ulo=Math.max(lo,-.43),uhi=Math.min(hi,.42),mid=(ulo+uhi)/2,p=shipPt(S,mid,.22);
        const c={id:k,f,ship:S,k,lo:ulo,hi:uhi,mid,x:p.x,z:p.z,ang:S.ang,alive:true,planeT:0,boatT:0,marT:CV.marineEvery,seqI:0,catT:0,bayI:0,alert:0,
          up:{tur:0,arm:0},repT:0,spots:[],bays:[],guns:[],
          cvName:n>1?`${S.name} ${k===0?'stern':k===n-1?'bow':'midships'}`:S.name};
        S.secs.push(c);G.carriers[f]=c;});
      const hpK=1+CV.teamHp*(n-1);
      for(const [k,D] of Object.entries(CV.sys)){
        if(D.at)for(const [s,w] of D.at)sysSpawn(S,k,s,w,secOf(S,s),D.fixed?1:hpK);
        else for(const c of S.secs){const m=n>1?D.perTeam:D.per;
          for(let i=0;i<m;i++){const s=c.lo+(i+.5)*(c.hi-c.lo)/m,u=sysSpawn(S,k,s,D.w[i%D.w.length],c);(k==='bay'?c.bays:c.guns).push(u);}}}
      S.shields=S.systems.filter(u=>u.def.cvsys==='shield').length;
      // parking: rows along each section, clear of the parts standing on the deck
      for(const c of S.secs)for(const w of CV.deckRows)for(let s=c.lo+.01;s<=c.hi-.01;s+=CV.deckGap/L){const p=shipPt(S,s,w);
        if(S.systems.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<CV.deckClear+(o.def.rad||0)))continue;c.spots.push(p);}
      // marines at their posts: by the reactor and life support in their section, else mid-section
      for(const c of S.secs)for(let i=0;i<CV.marines;i++)marineSpawn(c,i);
      for(const c of S.secs){for(let i=0;i<(n>1?CV.startPlanesTeam:CV.startPlanes);i++)carrierPlaneSpawn(c);for(let i=0;i<CV.startBoats;i++)carrierBoatSpawn(c);}
        for(let i=0;i<CV.startDestroyers;i++)ddSpawn(S.secs[(Math.floor(S.secs.length/2)+i)%S.secs.length]);});   // each ship starts with a destroyer
    // the hulls are solid: no gunboat sails through them
    for(const S of G.ships)for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const x=X0+(i+.5)*CELL,z=Z0+(j+.5)*CELL;if(shipAt(x,z,4))wpass[j*GW+i]=0;}
    for(const k in SEA)delete SEA[k];
  }
  function postOf(c,i){const S=c.ship,key=S.systems.filter(o=>o.sec===c&&(o===S.reactor||o.def.cvsys==='life'||o.def.cvsys==='bridge'));
    const o=key.length?key[i%key.length]:null,s=o?o.cvs.s:c.mid,w=o?o.cvs.w:0,a=i*2.4;
    return {s:s+Math.cos(a)*10/S.L,w:Math.max(-.4,Math.min(.4,w+Math.sin(a)*10/S.B))};}
  function marineSpawn(c,i,t){const p=postOf(c,i);if(!t){const nB=c.ship.crew.filter(u=>u.alive&&u.sec===c&&!u.board&&u.type==='bmar').length;t=nB<1?'bmar':'rifle';}   // (26.25, Keegan) squads only: one Boarding Marine squad per section, the rest rifle squads
    const u=deckSpawn(t,c.f,c.ship,p.s,p.w);u.sec=c;return u;}   // (v25.56) a section's guard: a few Boarding Marines (marines/bmEvery), the rest riflemen
  const marinesOf=c=>c.ship.crew.filter(u=>u.alive&&u.sec===c&&!u.board).length;
  // ---- the carrier's command card: repairs, turret and armour upgrades, marines, dropships ----
  function cvCan(f,item){const c=G.carriers[f],B=CV.buy[item];if(!c||!c.alive||!B)return 'No carrier.';
    const cost=cvCost(f,item);if(cost==null)return 'Fully upgraded.';
    if(item==='repair'){if(G.time<c.repT)return `Repair crews busy for ${Math.ceil(c.repT-G.time)}s.`;if(!c.ship.systems.some(o=>o.alive&&o.sec===c&&o.hp<o.maxHp))return 'Nothing to repair.';}
    if(item==='dropship'&&planesOf(c).filter(u=>u.type==='dropship').length>=CV.maxDrop)return `At most ${CV.maxDrop} dropships.`;
    if(item==='dropship'&&!c.bays.some(b=>b.alive))return 'No hangar bay left.';
    if(item==='landing'&&lcOf(c).length>=CV.lcMax+B.extra)return `At most ${CV.lcMax+B.extra} landing craft afloat.`;
    if(item==='monitor'&&G.units.filter(u=>u.alive&&u.f===f&&u.type==='monitor').length>=B.max)return `At most ${B.max} monitors afloat.`;
    if(item==='aaboat'&&G.units.filter(u=>u.alive&&u.f===f&&u.type==='aaboat').length>=B.max)return `At most ${B.max} AA gunboats afloat.`;
    if(item==='destroyer'||item==='airship'){if(G.units.filter(u=>u.alive&&u.f===f&&u.type===item).length>=B.max)return item==='airship'?'Your Zeppelin is already up: one at a time.':`At most ${B.max} destroyers afloat.`;}   // (not held back by the unit cap: these are capped by `max`)
    if(F[f].money<cost)return `Need $${cost}.`;return null;}
  function cvCost(f,item){const c=G.carriers[f],B=CV.buy[item];if(!c||!B)return null;
    if(Array.isArray(B.cost)){const lv=item==='turrets'?c.up.tur:c.up.arm;return lv<B.cost.length?B.cost[lv]:null;}return B.cost;}
  function cvBuy(f,item){const err=cvCan(f,item);if(err)return {ok:false,err};const c=G.carriers[f],B=CV.buy[item];F[f].money-=cvCost(f,item);
    if(item==='repair'){c.repT=G.time+B.cd;for(const o of c.ship.systems)if(o.alive&&o.sec===c)o.hp=Math.min(o.maxHp,o.hp+o.maxHp*B.heal);}
    else if(item==='turrets')c.up.tur++;
    else if(item==='armour')c.up.arm++;
    else if(item==='marines'){marineSpawn(c,marinesOf(c),'bmar');}   // (v25.56) bought: a Boarding Marine team (3 + a shield breacher)
    else if(item==='dropship')carrierPlaneSpawn(c,'dropship');
    else if(item==='swimmers'){const S=c.ship,p=shipPt(S,(c.lo+c.hi)/2,.5+6/S.B),u=spawnUnit('bmar',f,p.x,p.z);const E=G.ships.find(o=>o.alive&&o.players.some(q=>hostile(q,f)));if(E){const t=shipPt(E,(rnd()-.5)*.6,.5+2/E.B);orderMove([u],t.x,t.z,false);}}   // (v25.56) frogmen
    else if(item==='landing')lcSpawn(c);
    else if(item==='destroyer')ddSpawn(c);
    else if(item==='monitor')carrierBoatSpawn(c,'monitor');
    else if(item==='aaboat')carrierBoatSpawn(c,'aaboat');
    else if(item==='airship'){const p=shipPt(c.ship,c.mid,0),u=spawnUnit('airship',f,p.x,p.z),E=nearestOf(foeShips(f),c);u.hp=u.maxHp=Math.round(u.maxHp*B.hp);u.ang=E?Math.atan2(E.z-u.z,E.x-u.x):0;}
    emit('cvbuy',f,item);return {ok:true};}
  G.cvCan=cvCan;G.cvCost=cvCost;G.surfY=surfY;
  const lcOf=c=>G.units.filter(u=>u.alive&&u.lcSec===c);
  // a destroyer slides out from its section's side and patrols the outer lane (the AI keeps its destroyers there as escorts)
  function ddSpawn(c){const S=c.ship,p=shipPt(S,c.mid,.5+(CV.boatOffset+8)/S.B);const u=spawnUnit('destroyer',c.f,p.x,p.z);
    u.cvBoat=c;u.ang=Math.atan2(S.nz,S.nx);u.patI=2;u.patLeg=(c.ddI=(c.ddI||0)+1)%2;u.cvPatrol=true;return u;}
  function lcSpawn(c){const S=c.ship,s=c.mid+((c.lcI=(c.lcI||0)+1)%3-1)*(c.hi-c.lo)*.25,p=shipPt(S,s,.5+CV.boatOffset/S.B);
    const u=spawnUnit('lcvp',c.f,p.x,p.z);u.lcSec=c;u.ang=Math.atan2(S.nz,S.nx);return u;}
  // a landing craft: on its own it heads for the nearest hangar bay of the enemy ship (still standing ones first); right by a bay's mouth it runs in
  function lcTick(u){const E=nearestOf(foeShips(u.f),u);if(!E)return;
    const bays=E.systems.filter(q=>q.def.cvsys==='bay'),live=bays.filter(q=>q.alive);if(!bays.length)return;
    for(const b of bays){const m=shipPt(E,b.cvs.s,.5+8/E.B);if(Math.hypot(m.x-u.x,m.z-u.z)<CV.lcReach){lcLand(u,E,b);return;}}
    if(u.mode==='idle'){const b=nearestOf(live.length?live:bays,u),m=shipPt(E,b.cvs.s,.5+8/E.B);orderMove([u],m.x,m.z,false);}}
  function lcLand(u,E,b){const n=Math.max(1,Math.round(u.def.carry*CV.lcBoard));
    if(b.alive)damage(b,CV.lcDamage,u.f,u.x,u.z,u,'charge');
    deckBoard(n,u.f,E,b.cvs.s,.42);
    u.alive=false;u.lcN=n;emit('lcland',u,E,b);}
  function shipDown(S){S.alive=false;S.downT=G.time;
    for(const o of S.systems)if(o.alive){o.alive=false;o.sunk=true;emit('death',o);}
    for(const o of S.crew)if(o.alive){o.alive=false;emit('death',o);}
    for(const c of S.secs)c.alive=false;
    emit('cvboom',S);}
  // production on every section, the ship's state, and the end of the battle
  function carrierTick(dt){
    for(const S of G.ships){if(!S.alive)continue;
      for(const o of S.systems){if(o.alive||o.counted)continue;o.counted=true;const k=o.def.cvsys;
        S.lost[k]=(S.lost[k]||0)+1;S.breach+=CV.sys[k].breach;if(k==='shield')S.shields--;
        emit('cvsys',S,o);if(o===S.reactor){log(`${S.name}'s reactor goes critical!`,o.f);shipDown(S);break;}}
      if(!S.alive)continue;
      if(!S.exposed&&S.breach>=CV.breachNeed){S.exposed=true;emit('cvexposed',S);log(`${S.name}'s armour is breached: its reactor is exposed!`,S.players[0]);}
      if(G.time>=(S.crewT||0)){S.crewT=G.time+1;S.crew=S.crew.filter(u=>u.alive);
        for(const o of S.systems){if(!o.alive||!o.def.range)continue;const c=o.sec;
          o.rofK=(1+CV.engineRof*(S.lost.engine||0))/(1+CV.buy.turrets.k*c.up.tur);o.accPen=S.lost.sensor?CV.sensorAcc:0;}}}
    for(const c of liveCarriers()){const S=c.ship;
      F[c.f].money+=CV.income*dt;
      if(G.time>=(c.alertT||0)){c.alertT=G.time+.5;let near=false;   // anything hostile close by sounds general quarters (needs the comms relay)
        if(!S.lost.comms)query(c.x,c.z,CV.scrambleR,o=>{if(!near&&hostile(o.f,c.f)&&!o.onDeck&&!o.deck&&!o.def.static)near=true;});if(near)c.alert=G.time+2;}
      const ps=planesOf(c),air=ps.length,bays=c.bays.filter(b=>b.alive).length;
      if(!(c.waveUntil>G.time)){let n=0;for(const u of ps)if(u.onDeck&&!u.manual&&u.type!=='intc'&&!(u.rearmT>0))n++;
        if(n>=(S.n>1?CV.strikeWaveTeam:CV.strikeWave)){c.waveUntil=G.time+CV.waveWindow;emit('cvwave',c,n);}}
      if(air<capOf(c)&&bays&&!atCap(c.f)){c.planeT-=dt*CV.speed*bays*(S.lost.comms?CV.commsProd:1)*Math.max(.2,1-CV.engineProd*(S.lost.engine||0));
        if(c.planeT<=0){carrierPlaneSpawn(c);c.planeT=UTYPES[nextType(c)].build;}}
      const boats=G.units.filter(u=>u.alive&&u.cvBoat===c&&(u.type==='boat'||u.type==='aaboat')).length;
      if(!S.lost.bridge&&boats<CV.maxBoats&&!atCap(c.f)){c.boatT-=dt*CV.speed*CV.boatSpeed;if(c.boatT<=0){carrierBoatSpawn(c,(c.boatN=(c.boatN||0)+1)%CV.aaBoatEvery===0?'aaboat':'boat');c.boatT=UTYPES.boat.build;}}
      {const mons=G.units.filter(u=>u.alive&&u.cvBoat===c&&u.type==='monitor').length;   // monitors
        if(!S.lost.bridge&&mons<(S.n>1?CV.maxMonTeam:CV.maxMon)&&!atCap(c.f)){c.monT=(c.monT==null?CV.monEvery*.6:c.monT)-dt;if(c.monT<=0){carrierBoatSpawn(c,'monitor');c.monT=CV.monEvery;}}}
      if(lcOf(c).length<CV.lcMax){c.lcT=(c.lcT==null?CV.lcEvery*.5:c.lcT)-dt;if(c.lcT<=0){c.lcT=CV.lcEvery;lcSpawn(c);}}
      if(G.time>=(c.lcTk||0)){c.lcTk=G.time+.5;for(const u of lcOf(c))lcTick(u);
        for(const u of G.units)if(u.alive&&u.cvPatrol&&u.cvBoat===c&&u.mode==='idle'){   // the next leg of its patrol: to the other end of the section, in its own lane
          const lane=CV.patrolOut+(u.patI%3)*CV.patrolLane;u.patLeg=1-u.patLeg;const s=u.patLeg?c.hi-.03:c.lo+.03,p=shipPt(S,s,.5+lane/S.B);orderMove([u],p.x,p.z,true);}}
      if(!S.lost.life&&marinesOf(c)<CV.marines){c.marT-=dt;if(c.marT<=0){c.marT=CV.marineEvery;marineSpawn(c,marinesOf(c));}}
    }
    // the battle ends (and armies are out) once the last blast is over: endDelay s after the reactor goes
    for(const c of G.carriers)if(c&&!c.alive&&!F[c.f].out&&G.time-c.ship.downT>=CV.endDelay){F[c.f].out=true;F[c.f].alive=false;
      log(`${c.f===0&&H===1?'Your carrier':F[c.f].name+"'s carrier"} ${c.cvName} has been destroyed!`,c.f);emit('eliminated',c.f,{name:c.cvName,x:c.x,z:c.z,carrier:true});}
    if(G.over||opts.noEnd)return;
    const teams=new Set(liveCarriers().map(c=>F[c.f].team));
    if(teams.size<=1&&G.ships.every(S=>S.alive||G.time-S.downT>=CV.endDelay)){const team=teams.size?[...teams][0]:-1,win=F.filter(f=>f.team===team);
      G.over={team,reason:win.length?`${win.map(f=>f.name).join(', ')} ${win.length>1?'have':'has'} blown up every enemy carrier.`:'Every carrier is on the sea bed.'};
      if(H===1)G.over.win=team===F[0].team;emit('end',G.over);}
  }
  // carrier AI: buy what helps, send gunboats in waves at the enemy ship's guns and bays
  function carrierAI(fac){
    const c=G.carriers[fac.id];if(!c||!c.alive||G.aiPassive)return;const S=c.ship,E=nearestOf(foeShips(fac.id),c);if(!E)return;
    const spare=CV.aiSpare,want=[];
    if(S.crew.some(u=>u.alive&&u.board&&hostile(u.f,fac.id))&&marinesOf(c)<CV.marines*2)want.push('marines');
    if(c.ship.systems.some(o=>o.alive&&o.sec===c&&o.hp<o.maxHp*.6))want.push('repair');
    want.push('destroyer','airship','dropship','monitor','landing','turrets','armour');
    // it saves for a destroyer, then (after aiShipAfter s) the airship, then a second destroyer: other extras wait until it could afford both
    const need=it=>(it!=='airship'||G.time>CV.aiShipAfter)&&/^Need|^$/.test(cvCan(fac.id,it)||''),dd=G.units.filter(u=>u.alive&&u.f===fac.id&&u.type==='destroyer').length;
    const goal=dd<1&&need('destroyer')?'destroyer':need('airship')?'airship':need('destroyer')?'destroyer':null;const save=goal?cvCost(fac.id,goal):0;
    for(const it of want){const cost=cvCost(fac.id,it);if(cost!=null&&!cvCan(fac.id,it)&&fac.money>=cost+(it==='repair'||it==='marines'||it===goal?0:spare)+(it===goal||it==='marines'?0:save)){cvBuy(fac.id,it);break;}}
    const boats=G.units.filter(u=>u.alive&&u.f===fac.id&&u.def.naval&&!u.def.lc&&u.type!=='destroyer'&&u.type!=='aaboat');
    const fresh=boats.filter(u=>!u.cvWave&&(u.mode==='idle'||u.guard||u.cvPatrol));if(fresh.length>=CV.aiWave)for(const u of fresh){u.cvWave=true;u.guard=null;u.cvPatrol=false;}
    const wave=boats.filter(u=>u.cvWave&&u.mode!=='attack');
    if(wave.length){const t=nearestOf(E.systems.filter(o=>o.alive&&!o.def.inner&&(o.def.cvsys==='gun'||o.def.cvsys==='bay'||o.def.cvsys==='pd')),c)||nearestOf(E.systems.filter(o=>o.alive&&!o.def.inner),c);
      if(t){const p=shipPt(E,t.cvs.s,t.cvs.w>0?.5+30/E.B:-.5-30/E.B);orderMove(wave,p.x,p.z,true);}}
    // its airship: attacks the enemy ship's most valuable parts (not the flak gun), limps home to repair over its own carrier when hurt
    for(const a of G.units){if(!a.alive||a.f!==fac.id||a.type!=='airship')continue;
      if(a.hp<a.maxHp*CV.aiShipBack)a.cvHome=true;else if(a.hp>=a.maxHp*CV.aiShipGo)a.cvHome=false;
      if(a.cvHome){const p=shipPt(S,c.mid,0);if(Math.hypot(a.x-p.x,a.z-p.z)>15&&a.mode!=='move')orderMove([a],p.x,p.z,false);continue;}
      if(a.mode==='idle'||!a.forced){const t=pickSys(a,o=>o.alive&&o.def.cvsys!=='flak')||pickSys(a,o=>o.alive);if(t)orderAttack([a],t);}}
  }

  // ---- base rosters ----
  function rosterOf(z){const ZT=ZTYPES[z.type];return z.port?ZT.roster.concat(ZT.naval):ZT.roster;}
  function canField(z,t){if(t==='agent')return !!G.civ&&(z.type==='hq'||z.type==='town');if(t==='colonist')return !!G.civ&&(z.type==='hq'||z.type==='town');if(G.civ&&z.owner!=null&&civLocked(z.owner,t))return false;return rosterOf(z).includes(t);}
  // the buildings that train a unit; a base can only recruit it once it has one of them (riflemen, machine gunners and rovers need none)
  function facsFor(t){if(BALANCE.drill.militia.includes(t)||UTYPES[t].builder||UTYPES[t].colonist||UTYPES[t].covert)return [];
    return Object.keys(FACILITIES).filter(k=>k!=='hangar'&&FACILITIES[k].prod&&(FACILITIES[k].prod.seq.includes(t)||(FACILITIES[k].manual||[]).includes(t)));}
  function dockyardOf(z){return z.plots.find(p=>p.fac&&p.fac.type==='dockyard'&&p.fac.state==='ready'&&p.water)||null;}
  // where a unit can be fielded, for tooltips ("Fortress, HQ" / "Port Town, Port Fortress")
  function whereFielded(t){const out=[];
    for(const [k,ZT] of Object.entries(ZTYPES)){if(ZT.roster.includes(t))out.push(ZT.label);else if(ZT.naval.includes(t))out.push('Port '+ZT.label);}
    return out.join(', ');}
  // ---- orders ----
  function releaseUnit(u){u.garrison=null;u.group=null;}
  // ---- manning a Fortress: infantry climb the ramps and stairs to the wall walks, artillery backs into the revetments ----
  const WB=BALANCE.manning;
  function canMan(u){return !!u&&u.alive&&!u.def.static&&!u.def.plane&&!u.def.air&&!u.def.naval&&!u.def.builder&&(u.def.armor==='inf'||u.def.weapon==='artillery'||u.type==='spg');}
  // where a base can be manned, in its gate frame (a out through the gate, b across): Fortress and HQ wall walks reached up their ramps;
  // a Town's posts behind its low stone walls, an Airbase's in sandbagged nests round its edge (ground level, no route)
  // ---- city buildings come down (v23.72) ----
  const CF=BALANCE.cityFall;let cityZ=null;
  function cityHit(x,zz,rad,dmg){if(!G.city||!G.city.length||!(dmg>0))return;
    if(!cityZ){cityZ=G.zones.filter(o=>o.type==='town'&&o.city);for(const o of cityZ)o._cb=[];G.city.forEach((c,i)=>{const o=G.zones[c.zone];if(o&&o._cb)o._cb.push(i);});}
    for(const o of cityZ){if(Math.abs(o.x-x)>o.r+70||Math.abs(o.z-zz)>o.r+70)continue;
      for(const i of o._cb){const c=G.city[i];if(c.gone)continue;const d=Math.hypot(c.x-x,c.z-zz)-c.br*.8;if(d>rad)continue;
        if(c.hp==null)c.hp=c.hpMax=(CF.hp[c.tier]||CF.hp[1])+CF.perM*c.h;
        c.hp-=dmg*(1-.5*Math.max(0,d)/Math.max(rad,.1));c.hitT=G.time;if(c.hp<=0)cityFall(i);}}}
  // (v25.92) COLLATERAL DAMAGE to the countryside: ruins, abandoned bunkers, wrecks and the towns' sheds, blocks, tanks and yards
  // take blast damage like the city. When one comes down its footprint shrinks to a rubble heap (less in the way, less cover), the
  // cells reopen and every path sees it at once. All in the sim, so every machine agrees
  const PRB=BALANCE.props;let propCov=null;
  function propCover(){propCov=new Uint8Array(GW*GH);const R=PRB.coverR;
    for(const q of map.props){if(!PRB.hp[q.type]&&q.type!=='rocks'&&q.type!=='boulders'&&q.type!=='site')continue;const lv=q.fallen?1:2;
      for(const c of q.circles)for(let j=Math.floor((c.z-c.r-R-Z0)/CELL);j<=Math.floor((c.z+c.r+R-Z0)/CELL);j++)for(let i=Math.floor((c.x-c.r-R-X0)/CELL);i<=Math.floor((c.x+c.r+R-X0)/CELL);i++){
        if(i<0||j<0||i>=GW||j>=GH)continue;const k=j*GW+i;if(propCov[k]<lv&&Math.hypot(X0+(i+.5)*CELL-c.x,Z0+(j+.5)*CELL-c.z)<=c.r+R)propCov[k]=lv;}}}
  // (26.15) trench cover: cells whose centre lies inside a trench (w/2 of its centre line)
  let trCov=null;G.trenches=map.trenches||[];
  function trenchGrid(){trCov=new Uint8Array(GW*GH);for(const t of G.trenches){const [ax,az]=t.a,[bx,bz]=t.b,h=t.w/2,dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz||1;
      for(let j=Math.floor((Math.min(az,bz)-h-Z0)/CELL);j<=Math.floor((Math.max(az,bz)+h-Z0)/CELL);j++)for(let i=Math.floor((Math.min(ax,bx)-h-X0)/CELL);i<=Math.floor((Math.max(ax,bx)+h-X0)/CELL);i++){
        if(i<0||j<0||i>=GW||j>=GH)continue;const cx=X0+(i+.5)*CELL,cz=Z0+(j+.5)*CELL,u=Math.max(0,Math.min(1,((cx-ax)*dx+(cz-az)*dz)/L2));if(Math.hypot(ax+dx*u-cx,az+dz*u-cz)<=h+.4)trCov[j*GW+i]=1;}}}
  function inTrench(x,zz){if(!G.trenches.length)return false;if(!trCov)trenchGrid();const i=Math.floor((x-X0)/CELL),j=Math.floor((zz-Z0)/CELL);return i>=0&&j>=0&&i<GW&&j<GH&&trCov[j*GW+i]===1;}
  G.inTrench=inTrench;
  function coverK(x,zz){if(!propCov)propCover();const i=Math.floor((x-X0)/CELL),j=Math.floor((zz-Z0)/CELL);if(i<0||j<0||i>=GW||j>=GH)return 1;
    const v=propCov[j*GW+i];return v===2?PRB.cover.inf:v===1?PRB.cover.rubble:1;}
  function propHit(x,zz,rad,dmg){if(!(dmg>0))return;
    for(const q of map.props){const H=q.type==='site'?SITEK(q).hp:PRB.hp[q.type];if(!H||q.fallen!=null)continue;let d=1e9;for(const c of q.circles)d=Math.min(d,Math.hypot(c.x-x,c.z-zz)-c.r);if(d>rad)continue;
      if(q.hp==null)q.hp=H;q.hp-=dmg*(1-.5*Math.max(0,d)/Math.max(rad,.1));q.hitT=G.time;if(q.hp<=0)propFall(q);}}
  const SITEK=q=>BALANCE.sites.kinds[q.k]||{hp:1000,rubbleK:.5};   // (v26.6) an outpost piece's row
  function propFall(q){if(q.fallen!=null)return;if(q.type==='site')garCollapse(q);q.fallen=G.time;q.hp=0;const K=q.type==='site'?SITEK(q).rubbleK:PRB.rubbleK[q.type]||.5;
    for(const c of q.circles){const i0=Math.floor((c.x-c.r-X0)/CELL)-1,i1=Math.floor((c.x+c.r-X0)/CELL)+1,j0=Math.floor((c.z-c.r-Z0)/CELL)-1,j1=Math.floor((c.z+c.r-Z0)/CELL)+1;
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(i>=0&&j>=0&&i<GW&&j<GH)touched.add(j*GW+i);}
    q.circles0=q.circles;q.circles=q.circles.map(c=>({x:c.x,z:c.z,r:c.r*K})).filter(c=>c.r>=PRB.minR);
    for(const k of [...touched])if(plotSave.has(k))touched.delete(k);repass();if(propCov)propCover();emit('propfall',q);}
  function cityFall(i){const c=G.city[i];if(!c||c.gone)return;c.gone=true;c.fallen=G.time;c.hp=0;
    cityBlock(c.x,c.z,c.br*.85,false);cityBlock(c.x,c.z,c.br*CF.rubble,true);
    query(c.x,c.z,c.br+CF.crushR,o=>{if(isAir(o)||o.def.naval)return;if(o.man&&o.man.my>3)return;damage(o,CF.crush*c.tier,null,c.x,c.z,null,null);});
    for(const u of G.units){const m=u.man;if(!u.alive||!m||m.route!=='B'+i)continue;
      if((m.ph==='climb'||m.ph==='down')&&m.j<=4){const p=m.pts[0];u.x=p.x;u.z=p.z;m.my=0;unman(u);setIdle(u);damage(u,CF.crush*c.tier,null,c.x,c.z,null,null);}   // caught inside: thrown out at the door
      else if(m.ph==='go'){unman(u);setIdle(u);}}
    emit('cityFall',c,i);}
  // footbridges from a city's inner skyscrapers out to its wall-top road (v23.72): the renderer draws them and troops cross them to man
  // the walls. Each: ci (index in G.city), the tower's centre la,lb (wall frame), unit direction ua,ub out to the wall, r0 its radius,
  // s0 where the bridge leaves the tower, r1 where it lands on the wall top.
  function cityBridges(z){const W=z.wall,out=[];if(!W||!W.mega||!G.city)return out;const stF=W.towers.map(t=>[t[0]+t[2]*W.mega.stair,t[1]+t[3]*W.mega.stair]);
    G.city.forEach((c,ci)=>{if(c.gone||c.zone!==z.id||c.tier!==3)return;
      const [la,lb]=wallLocal(z,c.x,c.z),r0=Math.hypot(la,lb),phi=Math.atan2(lb,la);if(r0<12.5)return;
      const k=((Math.round(phi/(Math.PI*2/W.n))%W.n)+W.n)%W.n,fat=W.fat&&W.fat.faces.includes(k),odE=W.ap+(fat?-2.2:-.35),r1=odE/Math.cos(phi-k*Math.PI*2/W.n),s0=c.half*.85;
      if(r1-r0-s0<1||r1-r0-s0>7.5)return;const ua=la/r0,ub=lb/r0;
      if(stF.some(q=>{let t=(q[0]-la)*ua+(q[1]-lb)*ub;t=Math.max(0,Math.min(r1-r0,t));return Math.hypot(la+ua*t-q[0],lb+ub*t-q[1])<2.4;}))return;
      out.push({ci,la,lb,ua,ub,r0,r1,s0,half:c.half});});
    return out;}
  function manLayout(z){if(z._ml)return z._ml;const MB=BALANCE.manning;let L=null;
    if(z.wall&&z.wall.towers){const W=z.wall,h=W.towerH,routes={},walls=[];   // guard towers: up the stair to the platform, two posts on each
      W.towers.forEach((t,i)=>{const [a,b,da,db]=t,key='T'+i;
        if(W.mega){const tx=-db,tb=da,ca=a+da*W.mega.stair,cb=b+db*W.mega.stair,C=(u,v,y)=>[ca+da*u*.75+tx*v*.75,y,cb+db*u*.75+tb*v*.75];
          routes[key]=[[ca+da*4.2,0,cb+db*4.2],C(1,-1,h*.25),C(-1,-1,h*.5),C(-1,1,h*.75),C(1,1,h),[a+da*1.0,h,b+db*1.0]];}
        else routes[key]=[[a+da*4.5,0,b+db*4.5],[a+da*1.0,h,b+db*1.0]];
        for(const s of [-1,1])walls.push([a-db*.42*s,h,b+da*.42*s,key]);});
      L={routes,pits:[],walls};
      if(W.mega){const n=W.n,mh=W.mega.h,Rw=(W.ap+.5)/Math.cos(Math.PI/n),Rp=W.ap+.5;
        // a city (v23.72): the wall-top road is one closed walk; troops reach it through the inner skyscrapers: in at a ground-floor
        // door, up the lift core, out across the sky bridge onto the wall. The stair towers are the fallback once no bridge stands.
        L.loop=Array.from({length:n},(_,k)=>{const t=(k+.5)/n*Math.PI*2;return [Math.cos(t)*Rw,Math.sin(t)*Rw];});L.walkY=mh;L.stairs=Object.keys(routes);
        for(const B of cityBridges(z)){const {la,lb,ua,ub,r0,r1,s0,half}=B,P=(r,y)=>[ua*r,y,ub*r];
          routes['B'+B.ci]=[P(r0-half-1.1,0),P(r0-half*.4,0),P(r0,0),P(r0,mh),P(r0+s0,mh),P(r1,mh)];}
        for(const k of W.postFaces||BALANCE.manning.cityWallFaces){const t=k/n*Math.PI*2,c=Math.cos(t),sn=Math.sin(t);for(const s of [-1,1])walls.push([c*Rp-sn*2.2*s,mh,sn*Rp+c*2.2*s,null]);}}}
    else if(z.type==='fortress'&&z.wall)L=FORT_LAYOUT;else if(z.type==='hq'&&z.wall)L=HQ_LAYOUT;
    else if(z.type==='town'){const R=z.r-2.2,ks=[1,2,3,6,7,9].slice(0,MB.townPosts);L={routes:{},pits:[],walls:ks.map(k=>{const a=k/10*Math.PI*2;return [Math.cos(a)*R,0,Math.sin(a)*R,null];})};}
    else if(z.type==='airbase'){const R=z.r-2.5,n=MB.airbasePosts;L={routes:{},pits:[],walls:Array.from({length:n},(_,i)=>{const a=(i+.5)/n*Math.PI*2;return [Math.cos(a)*R,0,Math.sin(a)*R,null];})};}
    return z._ml=L;}
  // positions along a closed wall-walk loop: param = distance from vertex 0 measured round the loop
  function loopLen(L){let n=0;for(let i=0;i<L.length;i++){const p=L[i],q=L[(i+1)%L.length];n+=Math.hypot(q[0]-p[0],q[1]-p[1]);}return n;}
  function loopParam(L,a,b){let best=1e9,par=0,acc=0;for(let i=0;i<L.length;i++){const p=L[i],q=L[(i+1)%L.length],dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz);
      const t=Math.max(0,Math.min(1,((a-p[0])*dx+(b-p[1])*dz)/(l*l))),d=Math.hypot(p[0]+dx*t-a,p[1]+dz*t-b);if(d<best){best=d;par=acc+t*l;}acc+=l;}return par;}
  function loopDist(L,s0,s1){const T=loopLen(L);let d=((s1-s0)%T+T)%T;return d>T/2?d-T:d;}   // signed: the shorter way round
  function loopWalk(L,s0,d){const out=[],T=loopLen(L);let acc=0;const vs=[];for(let i=0;i<L.length;i++){vs.push(acc);const q=L[(i+1)%L.length],p=L[i];acc+=Math.hypot(q[0]-p[0],q[1]-p[1]);}
    // the loop's corners passed between s0 and s0+d, in order
    const pass=[];for(let i=0;i<L.length;i++){let t=((vs[i]-s0)%T+T)%T;if(d<0)t=t-T;if(d>=0?(t>0&&t<d):(t<0&&t>d))pass.push([Math.abs(t),L[i]]);}
    pass.sort((x,y)=>x[0]-y[0]);return pass.map(x=>x[1]);}
  function postFlag(u){const m=u.man;if(!m||m.ph!=='post'||m.k!=='wall')return null;const z=G.zones[m.zid],L=z&&manLayout(z),w=L&&L.walls&&L.walls[m.i];return w?w[4]||null:null;}
  // (v25.59, Keegan) fortification upgrades reach further: each Garrison Drill level adds drill.rangeK to wall troops, base turrets and battery guns
  function fortRangeK(u){if(u.plot&&u.plot.fac&&u.def.fort)return u.plot.fac.level>1?(BALANCE.defRangeK[u.type]||BALANCE.upgradedDefenceRange):1;   // upgraded pillbox / flame bunker / AA emplacement
    const zid=u.man&&u.man.ph==='post'?u.man.zid:u.def.bturret||u.fbat!=null?u.tzone:null;if(zid==null)return 1;const z=G.zones[zid];return z?1+BALANCE.drill.rangeK[(z.drill||1)-1]:1;}
  function manBonus(u){const m=u.man;if(!m||m.ph!=='post')return null;const z=G.zones[m.zid];return z&&WB.types[z.type]||null;}
  function fortPosts(z){const L=manLayout(z);if(!L)return z;if(!z.posts){z.posts=L.walls.map(()=>null);z.pitsU=L.pits.map(()=>null);}
    const ok=(id,k)=>{const u=id!=null&&G.units.find(o=>o.id===id);return u&&u.alive&&u.man&&u.man.zid===z.id&&u.man.k===k;};
    for(let i=0;i<z.posts.length;i++)if(z.posts[i]!=null&&!ok(z.posts[i],'wall'))z.posts[i]=null;
    for(let i=0;i<z.pitsU.length;i++)if(z.pitsU[i]!=null&&!ok(z.pitsU[i],'pit'))z.pitsU[i]=null;return z;}
  function unman(u){const m=u.man;if(!m)return;u.inTower=false;const z=G.zones[m.zid];
    if(z&&z.posts){const occ=m.k==='wall'?z.posts:z.pitsU;if(occ[m.i]===u.id)occ[m.i]=null;}u.man=null;}
  function fortCap(z){const L=Math.max(0,Math.min(2,(z.drill||1)-1));return z.type==='fortress'&&FORT_LAYOUT.v2?WB.fortCap[L]:z.type==='hq'&&HQ_LAYOUT.v2?WB.hqCap[L]:1e9;}
  function manAt(u,z,want){if(!z||z.owner!==u.f||!canMan(u)||!manLayout(z))return false;fortPosts(z);
    const FL=manLayout(z),k=u.def.armor==='inf'?'wall':'pit',list=k==='wall'?FL.walls:FL.pits,occ=k==='wall'?z.posts:z.pitsU;
    if(k==='pit'&&FL.noPitMan)return false;
    if(u.man&&u.man.zid===z.id){if(want&&want.i!=null&&k==='wall')return shiftTo(u,z,want.i,want.face,want.player);if(want&&want.face!=null)u.man.face=want.face;return true;}
    if(k==='wall'&&occ.filter(v=>v!=null).length>=fortCap(z))return false;
    let bi=-1,bd=1e9;if(want&&want.i!=null&&want.i<list.length&&occ[want.i]==null)bi=want.i;
    if(bi<0)for(let i=0;i<list.length;i++){if(occ[i]!=null)continue;
      if(k==='wall'&&list[i][3]&&z.wall&&z.wall.towers){const tw=z.wall.towers[+String(list[i][3]).slice(1)];if(tw&&tw[4]&&(z.drill||1)<tw[4])continue;}const w=fortW(z,list[i][0],k==='wall'?list[i][2]:list[i][1]),d=Math.hypot(w.x-u.x,w.z-u.z);if(d<bd){bd=d;bi=i;}}
    if(bi<0)return false;
    unman(u);occ[bi]=u.id;const KL=FL.k||1,pt=(x,y,zz)=>{const w=wallWorld(z,x*KL,zz*KL);return {x:w.x,z:w.z,y:z.wall&&!z.wall.light?y*wallKY(z):y};};
    let pts,route=null;
    if(k==='wall'&&FL.loop){const post=list[bi],sp=loopParam(FL.loop,post[0],post[2]);let best=null,bd2=1e9;
      const bridged=FL.stairs?Object.keys(FL.routes).filter(k=>k[0]==='B'&&G.city[+k.slice(1)]&&!G.city[+k.slice(1)].gone):null,keys=bridged&&bridged.length?bridged:Object.keys(FL.routes).filter(k=>k[0]!=='B');
      for(const key of keys){const r=FL.routes[key],top=r[r.length-1],st=loopParam(FL.loop,top[0],top[2]),d=loopDist(FL.loop,st,sp);if(Math.abs(d)<bd2){bd2=Math.abs(d);best={r,st,d,key};}}
      pts=best.r.map(q=>pt(q[0],q[1],q[2])).concat(loopWalk(FL.loop,best.st,best.d).map(q=>pt(q[0],FL.walkY,q[1]))).concat([pt(post[0],post[1],post[2])]);route=best.key;}
    else pts=k==='wall'?(list[bi][3]?FL.routes[list[bi][3]].map(q=>pt(q[0],q[1],q[2])):[]).concat([pt(list[bi][0],list[bi][1],list[bi][2])]):[pt(list[bi][0],0,list[bi][1])];
    const goal=snapPassable(pts[0].x,pts[0].z,gridOf(u));   // the foot of the stairs may sit on a blocked cell: walk to the nearest open one
    u.man={zid:z.id,k,i:bi,ph:'go',pts,j:0,my:0,after:null,goal,route,face:want&&want.face!=null?want.face:null,player:!!(want&&want.player)};
    orderMove([u],goal.x,goal.z,false);u.man.ph='go';return true;}
  // (v25.6) a soldier already on the walk moves along it to another spot (his way down stays the route he came up)
  function shiftTo(u,z,i,face,player){const m=u.man,FL=manLayout(z);if(!m||m.k!=='wall'||!FL.loop||i==null||i>=FL.walls.length)return false;
    if(z.posts[i]!=null&&z.posts[i]!==u.id)return false;if(m.ph!=='post'){if(face!=null)m.face=face;return true;}
    const KL=FL.k||1,pt=(x,y,zz)=>{const w=wallWorld(z,x*KL,zz*KL);return {x:w.x,z:w.z,y:y*wallKY(z)};},cur=FL.walls[m.i],nw=FL.walls[i];
    const s0=loopParam(FL.loop,cur[0],cur[2]),s1=loopParam(FL.loop,nw[0],nw[2]),d=loopDist(FL.loop,s0,s1);
    m.walk=[pt(cur[0],cur[1],cur[2])].concat(loopWalk(FL.loop,s0,d).map(q=>pt(q[0],FL.walkY,q[1]))).concat([pt(nw[0],nw[1],nw[2])]);m.wj=1;
    const r=m.route&&FL.routes[m.route];if(r){const top=r[r.length-1],st=loopParam(FL.loop,top[0],top[2]),dd=loopDist(FL.loop,st,s1);
      m.pts=r.map(q=>pt(q[0],q[1],q[2])).concat(loopWalk(FL.loop,st,dd).map(q=>pt(q[0],FL.walkY,q[1]))).concat([pt(nw[0],nw[1],nw[2])]);}
    z.posts[m.i]=null;z.posts[i]=u.id;m.i=i;m.ph='shift';if(face!=null)m.face=face;if(player)m.player=true;return true;}
  // one tick of a manning unit; true = handled (no normal movement or shooting this tick)
  function manTick(u,dt){const m=u.man,z=G.zones[m.zid];
    if(!z||z.owner!==u.f){if(m.my>0){const p=m.pts[0];u.x=p.x;u.z=p.z;}unman(u);setIdle(u);return false;}
    if(m.ph==='go'){const p=m.goal||m.pts[0],d=Math.hypot(u.x-p.x,u.z-p.z);
      if(d<1.3||(u.mode!=='move'&&d<4)){m.j=m.pts.length>1&&Math.hypot(u.x-m.pts[0].x,u.z-m.pts[0].z)>.3?0:1;m.ph=m.pts.length>1?'climb':'post';u.path=null;u.cpath=null;u.mode='idle';if(m.ph==='post'){u.x=p.x;u.z=p.z;u.ax=u.x;u.az=u.z;u.ang=Math.atan2(u.z-z.z,u.x-z.x);}}
      else if(u.mode!=='move'&&G.time>=(m.retryT||0)){m.tries=(m.tries||0)+1;m.retryT=G.time+2;
        if(m.tries>3){if(d<14){m.j=0;m.ph='climb';u.path=null;u.cpath=null;u.mode='idle';}else{unman(u);setIdle(u);}return false;}
        orderMove([u],p.x,p.z,false);}
      return false;}
    if(m.ph==='shift'){const q=m.walk[m.wj],dx=q.x-u.x,dz=q.z-u.z,L=Math.hypot(dx,dz),st=u.def.speed*WB.climb*dt;
      if(st>=L){u.x=q.x;u.z=q.z;m.wj++;}else{u.x+=dx/L*st;u.z+=dz/L*st;}if(L>1e-3){u.ang=Math.atan2(dz,dx);u.vx=dx/L*st/dt;u.vz=dz/L*st/dt;}u.lx=u.x;u.lz=u.z;u.ax=u.x;u.az=u.z;   // (v25.8) walk, don't slide
      if(m.wj>=m.walk.length){m.ph='post';m.walk=null;u.vx=u.vz=0;u.ang=m.face!=null?m.face:Math.atan2(u.z-z.z,u.x-z.x);}return true;}
    // (v25.6) the Fortress's towers: in at the door, a moment unseen inside, out on the walk (and the same coming down)
    if((m.ph==='climb'&&m.j===1||m.ph==='down'&&m.j===0)&&m.route&&m.route[0]==='R'){const q=m.pts[m.j];
      if(m.tw==null){m.tw=G.time+WB.towerT;u.inTower=true;}
      if(G.time<m.tw){u.vx=u.vz=0;return true;}
      m.tw=null;u.inTower=false;u.x=q.x;u.z=q.z;m.my=q.y;u.lx=u.x;u.lz=u.z;u.ax=u.x;u.az=u.z;
      if(m.ph==='climb'){m.j++;if(m.j>=m.pts.length){m.ph='post';u.ang=m.face!=null?m.face:Math.atan2(u.z-z.z,u.x-z.x);}}
      else{const a=m.after;m.my=0;unman(u);setIdle(u);if(a)orderAs(u.f,a.kind,[u.id],a.a,a.b);}
      return true;}
    if(m.ph==='climb'||m.ph==='down'){const q=m.pts[m.j],dx=q.x-u.x,dz=q.z-u.z,dy=q.y-m.my,L=Math.hypot(dx,dz,dy),st=u.def.speed*WB.climb*dt;
      if(st>=L){u.x=q.x;u.z=q.z;m.my=q.y;m.j+=m.ph==='climb'?1:-1;}else{u.x+=dx/L*st;u.z+=dz/L*st;m.my+=dy/L*st;}
      if(L>1e-3){u.ang=Math.atan2(dz,dx);const h=Math.hypot(dx,dz)/L;u.vx=dx/L*st/dt*(h>.1?1:0);u.vz=dz/L*st/dt*(h>.1?1:0);}u.lx=u.x;u.lz=u.z;u.ax=u.x;u.az=u.z;
      if(m.ph==='climb'&&m.j>=m.pts.length){m.ph='post';u.vx=u.vz=0;u.ang=m.face!=null?m.face:Math.atan2(u.z-z.z,u.x-z.x);}
      else if(m.ph==='down'&&m.j<0){const a=m.after;m.my=0;unman(u);setIdle(u);if(a)orderAs(u.f,a.kind,[u.id],a.a,a.b);}
      return true;}
    // posted: stay put and fight from here
    const P=m.pts[m.pts.length-1];u.x=P.x;u.z=P.z;u.ax=P.x;u.az=P.z;u.path=null;u.cpath=null;if(u.mode==='move')u.mode='idle';if(m.face!=null&&!(u.target&&u.target.alive))u.ang=m.face;return false;}
  // the base's own garrison takes the walls (and its artillery the revetments) on its own
  let manT=0;
  function autoMan(dt){manT+=dt;if(manT<WB.autoEvery)return;manT=0;
    batteryTick();
    for(const z of G.zones){if(z.owner==null||!manLayout(z))continue;fortPosts(z);
      if(!z.posts.some(v=>v==null)&&!z.pitsU.some(v=>v==null))continue;
      for(const u of G.units)if(u.alive&&u.garrison===z.id&&u.f===z.owner&&!u.man&&!u.emerge&&u.mode!=='move'&&canMan(u))manAt(u,z);}
    // (v25.6) a Fortress's own garrison slides along the walk toward the side the enemy comes from (troops a player placed stay put)
    for(const z of G.zones){const FL=manLayout(z);if(!FL||!FL.v2||z.owner==null||!z.posts)continue;let th=null,td=WB.threatR;
      query(z.x,z.z,WB.threatR,(o,d2)=>{if(!o.alive||!hostile(o.f,z.owner)||o.def.air||o.def.plane||o.def.naval)return;const d=Math.sqrt(d2);if(d<td&&d>8){td=d;th=o;}});
      if(!th)continue;const ta=Math.atan2(th.z-z.z,th.x-z.x),KL=FL.k||1,ang=i=>{const w=wallWorld(z,FL.walls[i][0]*KL,FL.walls[i][2]*KL);return Math.atan2(w.z-z.z,w.x-z.x);},off=i=>Math.abs(Math.atan2(Math.sin(ang(i)-ta),Math.cos(ang(i)-ta)));
      for(let i=0;i<z.posts.length;i++){const id=z.posts[i];if(id==null)continue;const u=unitById(id);if(!u||!u.man||u.man.player||u.man.ph!=='post'||u.garrison!==z.id||off(i)<WB.shiftArc)continue;
        let b=-1,bo=WB.shiftArc;for(let k=0;k<z.posts.length;k++){if(z.posts[k]!=null)continue;const o=off(k);if(o<bo){bo=o;b=k;}}if(b>=0)shiftTo(u,z,b,null,false);}}}
  // orders to units on the walls: they climb down first, then carry the order out
  function manOrders(us,kind,a,b){return us.filter(u=>{const m=u.man;if(!m)return true;
    if(m.ph==='go'||m.pts.length<2){m.my=0;unman(u);return true;}
    const af=kind==='slots'?(Array.isArray(a)&&a.length?{kind:b?'amove':'move',a:a[a.length>>1].x,b:a[a.length>>1].z}:null):{kind,a,b};
    if(m.route&&m.route[0]==='B'&&G.city[+m.route.slice(1)].gone&&(m.ph==='post'||m.j>5)){   // their skyscraper came down: back along the wall to another way down
      const z=G.zones[m.zid],i=m.i,my=m.my;if(z&&z.posts&&z.posts[i]===u.id){z.posts[i]=null;u.man=null;const P=m.pts[m.pts.length-1];
        if(manAt(u,z)&&u.man.i===i){const n=u.man;n.ph='down';n.my=my;n.j=n.pts.length-2;n.after=null;u.x=P.x;u.z=P.z;u.path=null;u.mode='idle';u.man.after=null;u.cpath=null;Object.assign(m,n);u.man=m;}else{u.man=m;z.posts[i]=u.id;}}}
    if(m.ph!=='down'){m.j=m.ph==='post'?m.pts.length-2:m.j-1;m.ph='down';}
    if(m.j<0){m.my=0;unman(u);return true;}   // (v26.31) still at the foot of the wall: step off and take the order now
    m.after=af;return false;});}
  function setIdle(u){u.mode='idle';u.path=null;u.cpath=null;u.ax=u.x;u.az=u.z;u.capV=null;u.v=Math.min(u.v||0,1);u.vx=u.vz=0;}
  function formationSlots(n,x,z,spacing,grid){
    const out=[];const cols=Math.ceil(Math.sqrt(n));
    for(let k=0;k<n;k++){const r=Math.floor(k/cols),c=k%cols,rx=x+(c-(cols-1)/2)*spacing,rz=z+(r-(Math.ceil(n/cols)-1)/2)*spacing;
      const s=snapPassable(rx,rz,grid);s.rx=rx;s.rz=rz;out.push(s);}   // rx/rz: unsnapped point, used by aircraft
    return out;
  }
  // ---- formation march (Age of Empires III style): form up, then move off together at the slowest unit's pace ----
  const FORMS=[];let formSeq=1;
  const formRole=u=>u.def.builder||u.def.weapon==='artillery'||(u.def.deploy&&!u.def.kneel)||u.def.weapon==='flak'||u.def.weapon==='sam'||u.type==='qaa'?'rear':u.def.armor==='inf'?'inf':'arm';
  // the formation's slots in its own frame: f forward (toward the goal), r to the right. Returns [{u,f,r}], front at f=0
  function formLayout(units){const by={arm:[],inf:[],rear:[]};for(const u of units)by[formRole(u)].push(u);
    for(const k in by)by[k].sort((a,b)=>b.def.hp-a.def.hp||a.id-b.id);   // toughest at the front of each block
    const out=[];let f=0;
    const block=(list,cols,cg,rg)=>{if(!list.length)return;const rows=Math.ceil(list.length/cols);
      list.forEach((u,i)=>{const row=Math.floor(i/cols),col=i%cols,inRow=Math.min(cols,list.length-row*cols);out.push({u,f:f-row*rg,r:(col-(inRow-1)/2)*cg});});
      f-=rows*rg+rg*.4;};
    block(by.arm,Math.min(OR.armourFiles,by.arm.length),OR.fileGap,OR.rowGap);                       // tanks in columns
    block(by.inf,Math.max(4,Math.ceil(Math.sqrt(by.inf.length*2.2))),OR.rankGap,OR.rankGap);         // infantry in ranks
    block(by.rear,Math.max(2,Math.ceil(Math.sqrt(by.rear.length*1.5))),OR.rearGap,OR.rearGap);       // artillery and support at the back
    const mid=f/2;for(const s of out)s.f-=mid;return out;}   // centred on the formation's middle
  function formAt(x,z,hx,hz,s,lg){const p=snapPassable(x+hx*s.f-hz*s.r,z+hz*s.f+hx*s.r,lg);return p;}
  function marchOrder(units,x,z,amove){
    let cx=0,cz=0,gn=0;for(const u of units)if(!isAir(u)){cx+=u.x;cz+=u.z;gn++;}if(!gn){for(const u of units){cx+=u.x;cz+=u.z;}gn=units.length;}cx/=gn;cz/=gn;
    const dx=x-cx,dz=z-cz,L=Math.hypot(dx,dz)||1,hx=dx/L,hz=dz/L,gnd=units.filter(u=>!isAir(u)),lg=landGrid(gnd.length?gnd:units),lay=formLayout(gnd);
    // helicopters ride over the middle of the column in a loose line abreast
    const air=units.filter(u=>isAir(u)&&!u.def.plane);air.forEach((u,k)=>lay.push({u,f:0,r:(k-(air.length-1)/2)*OR.heliGap,air:true}));
    const a0=snapPassable(cx+hx*2,cz+hz*2,lg),route=(findPath(a0.x,a0.z,x,z,lg)||[{x,z}]).map(p=>({x:p.x,z:p.z}));route.unshift({x:a0.x,z:a0.z});
    const id=formSeq++;let cap=Infinity;for(const s0 of lay)if(!s0.air)cap=Math.min(cap,s0.u.def.speed);if(!isFinite(cap))cap=Math.min(...lay.map(s0=>s0.u.def.speed));
    const F={id,units:lay.map(s0=>s0.u.id),slots:{},x,z,ax:a0.x,az:a0.z,hx,hz,amove,t:G.time,cap,phase:'form',route,seg:0,lg};
    for(const s0 of lay){const u=s0.u;F.slots[u.id]={f:s0.f,r:s0.r,air:!!s0.air};
      u.formId=id;u.capV=null;u.march={x,z};u.mode=amove?'amove':'move';u.forced=null;u.target=null;u.cpath=null;u.stuckT=0;u.lx=u.x;u.lz=u.z;u.fpT=0;
      const p=formPlace(F,u);u.path=isAir(u)?[p]:(findPath(u.x,u.z,p.x,p.z,gridOf(u))||[p]);u.pi=0;u.dest=p;}
    FORMS.push(F);}
  G._forms=FORMS;G._pf={findPath:(...a)=>findPath(...a),gridOf:u=>gridOf(u),water:()=>waterCells(),cellOf:(x,z)=>cellOf(x,z),pass:()=>pass,gw:()=>GW,landc:()=>LANDC,cc:c=>cellCenter(c),los:(...a)=>los(...a)};G._formPlace=(F,u)=>formPlace(F,u);   // (read by tests)
  // a unit's place in its formation right now
  function formPlace(F,u){const s0=F.slots[u.id],px=F.ax+F.hx*s0.f-F.hz*s0.r,pz=F.az+F.hz*s0.f+F.hx*s0.r;
    if(s0.air)return {x:px,z:pz};const g=gridOf(u);if(passable(px,pz,g))return {x:px,z:pz};
    for(const k of [.6,.3,0]){const qx=F.ax+F.hx*s0.f*k-F.hz*s0.r*k,qz=F.az+F.hz*s0.f*k+F.hx*s0.r*k;if(passable(qx,qz,g))return {x:qx,z:qz};}
    return snapPassable(px,pz,g);}
  // every tick: move the formation's point along its route and steer every unit at its place
  function formTick(dt){dt=dt||1/30;
    for(let i=FORMS.length-1;i>=0;i--){const F=FORMS[i];
      const us=F.units.map(id=>unitById(id)).filter(u=>u&&u.alive&&u.formId===F.id);
      if(!us.length){FORMS.splice(i,1);continue;}
      let ready=0,fighting=false;const lags=[];
      for(const u of us){const p=formPlace(F,u),d=Math.hypot(u.x-p.x,u.z-p.z);if(d<2.5)ready++;if(!F.slots[u.id].air)lags.push(d);
        if(F.amove&&u.target&&u.target.alive&&Math.hypot(u.target.x-u.x,u.target.z-u.z)<u.def.range+3)fighting=true;}
      lags.sort((a,b)=>a-b);const lag=lags.length?lags[Math.floor((lags.length-1)*.8)]:0;   // most of the column (one straggler stuck on a rock does not halt it)
      if(F.phase==='form'){if(ready>=us.length*OR.formReady||G.time-F.t>OR.formWait){F.phase='march';F.t=G.time;}}
      else if(!fighting){
        // the point moves on at the column's pace, slower while units are out of place, turning gradually onto each new leg
        const k=lag<=OR.lagSoft?1:lag>=OR.lagHard?0:1-(lag-OR.lagSoft)/(OR.lagHard-OR.lagSoft);let step=F.cap*OR.pace*Math.max(.12,k)*dt*(lag>=OR.lagHard?0:1);
        while(step>0&&F.seg<F.route.length-1){const q=F.route[F.seg+1],ex=q.x-F.ax,ez=q.z-F.az,el=Math.hypot(ex,ez);
          if(el<1e-3){F.seg++;continue;}const wa=Math.atan2(ez,ex),ha=Math.atan2(F.hz,F.hx);let da=wa-ha;while(da>Math.PI)da-=6.2832;while(da<-Math.PI)da+=6.2832;
          const turn=Math.max(-OR.turnRate*dt,Math.min(OR.turnRate*dt,da)),na=ha+turn;F.hx=Math.cos(na);F.hz=Math.sin(na);
          const go=Math.min(step,el)*(Math.abs(da)>1.2?.35:1);F.ax+=ex/el*go;F.az+=ez/el*go;step=0;if(el-go<.3)F.seg++;}}
      const done=F.phase==='march'&&F.seg>=F.route.length-1;
      for(const u of us){
        if(done){const p=formPlace(F,u);u.formId=null;u.capV=null;u.path=isAir(u)?[p]:(los(u.x,u.z,p.x,p.z,gridOf(u))?[p]:findPath(u.x,u.z,p.x,p.z,gridOf(u))||[p]);u.pi=0;u.dest=p;u.mode=F.amove?'amove':'move';continue;}
        if(u.mode!=='move'&&u.mode!=='amove')u.mode=F.amove?'amove':'move';
        if(!u.path||u.pi>=u.path.length){u.path=[formPlace(F,u)];u.pi=0;}
        const p=formPlace(F,u),d=Math.hypot(u.x-p.x,u.z-p.z);
        // keep pace: the column's speed when in place, faster when behind (up to catchUp x), slower when ahead; aim a little ahead of
        // the place so units roll on instead of braking onto it every tick
        const e=(p.x-u.x)*F.hx+(p.z-u.z)*F.hz;
        u.capV=F.phase==='form'?null:F.cap*OR.pace*Math.max(.45,Math.min(OR.catchUp/OR.pace,1+e*.18));
        u.fpT=(u.fpT||0)-dt;
        if(isAir(u)||u.fpT<=0){u.fpT=.5;
          if(isAir(u)||los(u.x,u.z,p.x,p.z,gridOf(u))){u.path=[p];u.pi=0;}
          else if(pathBudget>0){pathBudget--;const fp=findPath(u.x,u.z,p.x,p.z,gridOf(u),OR.fpIter);u.path=fp||[p];u.pi=0;u.fpT=fp?1.2:OR.fpRetry;}}
        else if(u.path&&u.path.length===1&&u.pi===0){u.path[0]=p;}   // between checks just slide the target along
        if(F.phase==='march'&&u.path&&u.path.length===1&&d<4)u.path[0]={x:p.x+F.hx*4,z:p.z+F.hz*4};   // near its place: steer for a point ahead of it and keep rolling
        u.dest=p;u.stuckT=0;u.lx=u.x;u.lz=u.z;}
      if(done)FORMS.splice(i,1);}}
  function orderMove(units,x,z,amove){
    units=units.filter(u=>u&&u.alive);if(!units.length)return;
    if(G.civ&&LANDC&&units.some(u=>u.def.covert)){for(const u of units)if(u.def.covert)u.ferry=null;const fer=units.filter(u=>u.def.covert&&spyFerry(u,x,z));if(fer.length){units=units.filter(u=>!fer.includes(u));if(!units.length)return;}}   // (v25.26) agents ferry across water
    for(const u of units){u.park=null;u.formId=null;u.capV=null;u.walk=u.def.armor==='inf'&&!u.def.mange&&Math.hypot(x-u.x,z-u.z)<MVC.inf.walkDist;}   // (v25.30) a short move is a walk
    {const gnd=units.filter(u=>(!isAir(u)||!u.def.plane&&units.some(q=>!isAir(q)&&!q.def.naval))&&!u.def.naval);   // a big move over open ground: march in formation (helicopters with it)
      if(gnd.filter(u=>!isAir(u)).length>=OR.formMin){let cx=0,cz=0;for(const u of gnd){cx+=u.x;cz+=u.z;}cx/=gnd.length;cz/=gnd.length;
        const same=gnd.every(u=>u.march&&Math.hypot(u.march.x-x,u.march.z-z)<12&&(u.formId!=null||u.capV));   // already marching there: leave it be
        if(same){units=units.filter(u=>!gnd.includes(u));if(!units.length)return;}
        else if(Math.hypot(x-cx,z-cz)>OR.formDist){marchOrder(gnd,x,z,amove);units=units.filter(u=>!gnd.includes(u));if(!units.length)return;}}}
    let cx=0,cz=0;for(const u of units){cx+=u.x;cz+=u.z;}cx/=units.length;cz/=units.length;
    const lg=landGrid(units),shared=findPath(cx,cz,x,z,lg);
    const veh=units.some(u=>u.def.isVeh||u.def.naval);
    {const gs=units.filter(u=>!isAir(u)&&!u.def.naval);if(gs.length){const cp=Math.min(...gs.map(u=>u.def.speed));for(const u of units)if(isAir(u)&&!u.def.plane)u.pendCap=cp;}}
    const slots=formationSlots(units.length,x,z,veh?OR.spacingVeh:OR.spacingInf,lg);
    // assign slots by sorting both on axis perpendicular to travel
    const dx=x-cx,dz=z-cz,L=Math.hypot(dx,dz)||1,px=-dz/L,pz=dx/L;
    const us=units.slice().sort((a,b)=>(a.x*px+a.z*pz)-(b.x*px+b.z*pz));
    const ss=slots.slice().sort((a,b)=>(a.x*px+a.z*pz)-(b.x*px+b.z*pz));
    us.forEach((u,i)=>{
      const s=ss[i];
      let path;
      if(isAir(u)){const sp=u.def.armor==='ship'?OR.shipSpread:OR.airSpread,p={x:x+(s.rx-x)*sp,z:z+(s.rz-z)*sp};u.path=[p];u.pi=0;u.mode=amove?'amove':'move';u.forced=null;u.target=null;u.cpath=null;u.dest=p;u.stuckT=0;u.lx=u.x;u.lz=u.z;
        if(u.pendCap){u.capV=u.pendCap;u.pendCap=null;}return;}   // flying with ground units: at their pace
      else if(u.def.naval){const sg=gridOf(u),w=snapPassable(s.x,s.z,sg);path=findPath(u.x,u.z,w.x,w.z,sg)||[w];u.path=path;u.pi=0;u.mode=amove?'amove':'move';u.forced=null;u.target=null;u.cpath=null;u.dest=w;u.stuckT=0;u.lx=u.x;u.lz=u.z;return;}
      // share the group's path only when this unit can walk straight onto it and straight off it to its slot (no wall in between),
      // otherwise it gets its own: stops units inside a walled base walking into the wall toward a path that starts outside
      else if(Math.hypot(u.x-cx,u.z-cz)>OR.sharePath||!shared||!los(u.x,u.z,shared[0].x,shared[0].z,gridOf(u))||
        (shared.length>1&&!los(shared[shared.length-2].x,shared[shared.length-2].z,s.x,s.z,gridOf(u))))path=findPath(u.x,u.z,s.x,s.z,gridOf(u));
      else{path=shared.slice(0,-1).map(p=>({x:p.x,z:p.z}));path.push({x:s.x,z:s.z});}
      u.path=path;u.pi=0;u.mode=amove?'amove':'move';u.forced=null;u.target=null;u.cpath=null;
      u.dest={x:s.x,z:s.z};u.stuckT=0;u.lx=u.x;u.lz=u.z;
    });
  }
  // Move each unit to its own point (used for line formations drawn by the player).
  function orderSlots(units,slots,amove){
    units=units.filter(u=>u&&u.alive);if(!units.length||!slots.length)return;
    const n=units.length;
    const a=slots[0],b=slots[slots.length-1];let dx=b.x-a.x,dz=b.z-a.z;const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;
    const us=units.slice().sort((p,q)=>((p.x-a.x)*dx+(p.z-a.z)*dz)-((q.x-a.x)*dx+(q.z-a.z)*dz));
    let cx=0,cz=0,sx=0,sz=0;for(const u of units){cx+=u.x;cz+=u.z;}cx/=n;cz/=n;
    for(const p of slots){sx+=p.x;sz+=p.z;}sx/=slots.length;sz/=slots.length;
    const lg=landGrid(units),shared=findPath(cx,cz,sx,sz,lg);
    us.forEach((u,i)=>{
      const s=snapPassable(slots[i].x,slots[i].z,lg);
      let path;
      if(isAir(u)){const p={x:slots[i].x,z:slots[i].z};u.path=[p];u.pi=0;u.mode=amove?'amove':'move';u.forced=null;u.target=null;u.cpath=null;u.dest=p;u.stuckT=0;u.lx=u.x;u.lz=u.z;return;}
      else if(u.def.naval){const sg=gridOf(u),w=snapPassable(slots[i].x,slots[i].z,sg);path=findPath(u.x,u.z,w.x,w.z,sg)||[w];}
      else if(shared&&Math.hypot(u.x-cx,u.z-cz)<OR.sharePath){
        path=shared.slice(0,-1).map(p=>({x:p.x,z:p.z}));
        const last=path.length?path[path.length-1]:{x:u.x,z:u.z};
        if(los(last.x,last.z,s.x,s.z,lg))path.push({x:s.x,z:s.z});else path=findPath(u.x,u.z,s.x,s.z,lg)||[{x:s.x,z:s.z}];
      }else path=findPath(u.x,u.z,s.x,s.z,lg)||[{x:s.x,z:s.z}];
      u.path=path;u.pi=0;u.mode=amove?'amove':'move';u.forced=null;u.target=null;u.cpath=null;u.dest={x:s.x,z:s.z};u.stuckT=0;u.lx=u.x;u.lz=u.z;
    });
  }
  function setRally(zid,x,z,f){const q=G.zones[zid];if(!q||q.owner!==(f||0))return;q.rally=x==null?null:{x,z};}
  // one rally point for every zone of a faction (including zones taken later). Setting it clears per-zone rallies.
  function setGlobalRally(f,x,z){if(x==null||!(isFinite(x)&&isFinite(z))){F[f].rally=null;return;}F[f].rally={x,z};for(const q of G.zones)if(q.owner===f)q.rally=null;}
  function rallyOf(z){return z.rally||(z.owner!=null&&F[z.owner].rally)||null;}
  function orderAttack(units,target){
    for(const u of units){if(!u.alive)continue;u.capV=null;u.formId=null;u.mode='attack';u.forced=target;u.target=target;u.path=null;u.cpath=null;}
  }
  // ---- guard: follow a friendly unit and protect it ----
  function setGuard(units,t){
    t.guards=(t.guards||[]).filter(g=>g.alive&&g.guard&&g.guard.t===t&&!units.includes(g));
    for(const u of units){if(!u.alive)continue;u.guard={t,sx:null,sz:null};u.gT=0;u.forced=null;t.guards.push(u);}
  }
  function guardTick(u,dt){
    const GD=BALANCE.guard,g=u.guard,t=g.t;
    if(!t.alive||!allied(t.f,u.f)){u.guard=null;setIdle(u);return;}
    u.gT-=dt;if(u.gT>0)return;u.gT=GD.every*(.85+rnd()*.3);
    const vx=g.lx==null?0:(t.x-g.lx)/GD.every,vz=g.lz==null?0:(t.z-g.lz)/GD.every;g.lx=t.x;g.lz=t.z;
    const dT=Math.hypot(u.x-t.x,u.z-t.z);
    // a threat to the one we guard: whoever just shot it, else the nearest enemy close to it that we can hurt
    let foe=t.lastHitBy&&t.lastHitBy.alive&&G.time-t.lastHitT<3&&hostile(t.lastHitBy.f,u.f)?t.lastHitBy:null;
    if(foe&&(!canHurt(u.def,foe)||Math.hypot(foe.x-t.x,foe.z-t.z)>GD.leash))foe=null;
    if(!foe){let bd=GD.radius;query(t.x,t.z,GD.radius,o=>{if(!hostile(o.f,u.f)||o.landed||o.onDeck||!canHurt(u.def,o)||!sees(u.f,o.x,o.z))return;
      const d=Math.hypot(o.x-t.x,o.z-t.z);if(d<bd){bd=d;foe=o;}});}
    if(foe&&dT<GD.leash){if(u.forced!==foe)orderAttack([u],foe);return;}
    if(u.mode==='attack'){u.forced=null;u.target=null;setIdle(u);}
    // station: a ring around it, turned with its heading, a little ahead of where it's going
    const gs=(t.guards||[]).filter(q=>q.alive&&q.guard&&q.guard.t===t),n=Math.max(1,gs.length),i=Math.max(0,gs.indexOf(u));
    const R=t.def.rad+u.def.rad+GD.pad+(n>8?u.def.rad*Math.floor(i/8):0),a=t.ang+Math.PI+(i%8+.5)/Math.min(n,8)*Math.PI*2;
    const sx=t.x+Math.cos(a)*R+vx*GD.lead,sz=t.z+Math.sin(a)*R+vz*GD.lead;
    if(Math.hypot(u.x-sx,u.z-sz)<GD.slack&&Math.hypot(vx,vz)<.3){if(u.mode!=='idle')setIdle(u);return;}
    if(g.sx!=null&&Math.hypot(sx-g.sx,sz-g.sz)<GD.slack*.5&&u.mode!=='idle')return;   // already on the way
    g.sx=sx;g.sz=sz;orderMove([u],sx,sz,true);
  }
  function orderStop(units){for(const u of units)if(u.alive){setIdle(u);u.forced=null;u.target=null;}}

  // player-facing order API (releases garrison status)
  function playerOrder(kind,ids,a,b){return orderAs(0,kind,ids,a,b);}
  // (v26.37) ATTACK GROUND: the units are given a fixed spot as their forced target, so the usual attack code walks them into range,
  // turns their turrets and keeps them firing. A round 'hits' the spot, never the marker: its blast (splash) hurts what is there,
  // and direct fire strikes any building in the way. Any weapon that can hurt something on the ground can do it.
  const AG_DEF={name:'Ground',armor:'inf',rad:1.2,hp:1},AG_CLS=['inf','veh','hvy','boat','struct','ship'];
  const agOK=d=>!!d&&d.dmg>0&&d.range>0&&!d.unarmed&&d.weapon!=='depth'&&AG_CLS.some(c=>COMBAT.eff(d.weapon,d.dmg,{armor:c})>0);
  function agMark(x,z){return {id:-(G.agSeq=(G.agSeq||0)+1),ag:true,f:-1,x:+x,z:+z,alive:true,hp:1,maxHp:1,vx:0,vz:0,ang:0,def:AG_DEF,type:'ground'};}
  G.agOK=agOK;
  function orderAs(f,kind,ids,a,b){
    if(kind==='aground'&&!(isFinite(a)&&isFinite(b)))return;   // (v26.37)
    if((kind==='move'||kind==='amove'||kind==='airarea')&&!(isFinite(a)&&isFinite(b)))return;   // ignore orders without a real map point
    let us=ids.map(id=>G.units.find(u=>u.id===id)).filter(u=>u&&u.alive&&u.f===f&&!u.def.static&&u.aboard==null);
    if(kind!=='stance'&&kind!=='airmode')us=us.filter(u=>{if(!u.tr)return true;if(u.tr.ph==='go'){u.tr=null;return true;}u.tr.ph='up';u.tr.after={kind,a,b};return false;});   // a landed VTOL lifts off first
    if(kind!=='airmode'&&kind!=='stance')for(const u of us)u.cvPatrol=false;   // the player's orders end a gunboat's patrol
    if(kind!=='airmode'&&kind!=='stance')for(const u of us){if(u.inBld!=null)garOut(u);u.garGo=null;}   // (v26.9) any other order: out of the building first
    const planes=us.filter(u=>u.def.plane);us=us.filter(u=>!u.def.plane);
    {const dk=us.filter(u=>u.deck);if(dk.length){us=us.filter(u=>!u.deck);deckOrder(dk,kind,a,b);}}
    if(kind==='airmode'){for(const u of planes){u.manual=!!a;u.manualOnce=false;if(!a)u.order=null;}return;}
    // stance: 'aggr' (default: engage anything in sight and give chase), 'hold' (fire at what is in range, never move off),
    // 'ret' (return fire: only shoot back at whoever is shooting them, from where they stand)
    if(kind==='copyjobs'){   // help another rover: join the site it is working on, then follow the rest of its queue
      const src=a;if(!src||!src.alive||!src.def||!src.def.builder||src.f!==f)return;const jobs=(src.job?[src.job]:[]).concat(src.jq||[]);if(!jobs.length)return;
      for(const u of us){if(!u.def.builder||u===src)continue;u.job=null;u.building=false;u.jq=jobs.map(q=>({zid:q.zid,pi:q.pi}));}   // updateRover starts on the first
      return;}
    if(kind==='assistq'){   // (v25.89) Shift + right-click: rovers already busy add the unfinished building to the end of their queue; idle ones start on it now
      const z=G.zones[a],p=plotOf(z,b);if(!(z&&z.owner===f&&p&&p.fac&&p.fac.state==='building'))return;
      const rs=us.filter(u=>u.def.builder),busy=rs.filter(u=>u.job||(u.jq&&u.jq.length)),idle=rs.filter(u=>!busy.includes(u));
      for(const u of busy){const q=u.jq=u.jq||[];if(!(u.job&&u.job.zid===z.id&&u.job.pi===p.i)&&!q.some(j=>j.zid===z.id&&j.pi===p.i))q.push({zid:z.id,pi:p.i});}
      if(idle.length)assignBuilders(f,idle.map(u=>u.id),z,p);return;}
    if(kind==='assist'){const z=G.zones[a],p=plotOf(z,b);if(z&&z.owner===f&&p&&p.fac&&p.fac.state==='building'){for(const u of us)if(u.def.builder)u.jq=null;assignBuilders(f,us.map(u=>u.id),z,p);}return;}
    if(kind==='harvest'){const t=G.trees[a|0];if(!t||t.wood<=0)return;for(const u of us)if(u.def.builder){u.job=null;u.building=false;u.jq=null;u.harvest=t.id;u.hvTries=0;u.hvMoveT=0;}return;}
    for(const u of us)if(u.def.builder){u.job=null;u.building=false;u.jq=null;u.harvest=null;u.chopping=false;}
    if(kind==='wave'){for(const u of us)if(u.def.banner){u.waving=a==null?!u.waving:!!a;u.aiWave=false;if(u.waving)setIdle(u);}return;}   // (v23.96) the Flag Bearer's order
    if(kind!=='airmode')for(const u of us)u.waving=false;
    if(kind==='stance'){if(!['aggr','hold','ret'].includes(a))return;for(const u of us)u.stance=a==='aggr'?null:a;return;}
    if(kind==='airstrike'||kind==='airarea'){
      // ordering a plane switches it to Manual: it flies this one task, then returns home
      const bombs=planes.filter(u=>u.type==='bomb');
      for(const u of planes){const o=kind==='airstrike'?{target:a}:{x:a,z:b};if(u.type==='bomb'&&bombs.length>1)o.slot=bombs.indexOf(u)-(bombs.length-1)/2;   // side by side
        if(kind==='airstrike'&&!canHurt(u.def,a)&&u.type!=='bomb'&&u.type!=='dropship')continue;
        if(!u.manual)u.manualOnce=true;u.manual=true;
        if(!u.onDeck&&(u.pstate==='out'||((u.pstate==='rtb'||u.pstate==='hold')&&u.ammo>0&&u.hp>u.maxHp*AIR.breakOff))){u.mission=missionFromOrder(u,o);u.pstate='out';u.dropping=false;}
        else u.order=o;}
      return;
    }
    if(kind==='guard'){const t=a&&a.alive&&!a.def.struct?a:null;if(!t||!allied(t.f,f))return;
      const gs=us.filter(u=>u!==t&&!u.def.builder);gs.forEach(releaseUnit);setGuard(gs,t);return;}
    if(kind==='aground'){   // (v26.37) attack ground
      if(planes.length)orderAs(f,'airarea',planes.map(u=>u.id),a,b);
      let gs=us.filter(u=>!u.def.builder&&agOK(u.def));if(!gs.length)return;
      for(const u of gs){u.guard=null;u.area=null;u.formId=null;u.capV=null;}
      gs=manOrders(gs,kind,a,b);gs.forEach(releaseUnit);orderAttack(gs,agMark(a,b));return;}
    for(const u of us){u.guard=null;u.area=null;u.formId=null;u.capV=null;}   // any other order ends guard duty and attack-area
    us=manOrders(us,kind,a,b);
    us.forEach(releaseUnit);
    if(kind==='move')orderMove(us,a,b,false);
    else if(kind==='amove')orderMove(us,a,b,true);
    else if(kind==='attack'){orderAttack(us,a);if(a&&a.alive)casCall(f,us.length,a,a.x,a.z);}
    else if(kind==='stop')orderStop(us);
    else if(kind==='slots')orderSlots(us,a,b);
    else if(kind==='area'){orderArea(us,a);if(Array.isArray(a)&&a.length>=2&&isFinite(a[0])&&isFinite(a[1]))casCall(f,us.length,null,+a[0],+a[1]);}
  }

  // ---- (v26.28) ORDER QUEUES and PATROL: u.oq = [{kind,a,b}] run one after another as the unit comes free; u.pat = a patrol loop ----
  const OQ_KINDS=new Set(['move','amove','attack','area','patrol','aground']),OQ_KEEP=new Set(['stance','airmode','wave','copyjobs','assistq']);
  // free for its next order: standing, not marching, garrisoning, manning, flying a transport job, aboard, building or guarding
  const oqIdle=u=>u.mode==='idle'&&u.formId==null&&!u.garGo&&!u.man&&!u.tr&&u.aboard==null&&!u.guard&&!u.area&&!u.job&&!u.harvest&&!(u.jq&&u.jq.length);
  function oqClear(f,ids){for(const id of ids){const u=unitById(id);if(u&&u.f===f){u.oq=null;u.pat=null;}}}
  function oqExec(f,kind,ids,a,b){
    if(kind==='gar')return garOrder(f,a,ids);
    if(kind==='vload')return vtolLoad(f,a,ids);
    if(kind==='vunload'){for(const id of ids)vtolUnload(f,id,a,b);return;}
    if(kind==='patrol')return patrolOrder(f,ids,a,b);
    orderAs(f,kind,ids,a,b);}
  function queueOrder(f,kind,ids,a,b){
    let us=ids.map(id=>unitById(id)).filter(u=>u&&u.f===f&&!u.def.static&&!u.def.plane);if(!us.length)return;
    if(kind==='patrol'&&isFinite(a)&&isFinite(b)){for(const u of us)if(u.pat&&u.pat.pts.length<12)u.pat.pts.push({x:+a+u.pat.ox,z:+b+u.pat.oz});us=us.filter(u=>!u.pat);if(!us.length)return;}   // Shift-click while patrolling: another stop on the loop
    const idle=us.filter(u=>oqIdle(u)&&!(u.oq&&u.oq.length)),busy=us.filter(u=>!idle.includes(u));
    if(idle.length)oqExec(f,kind,idle.map(u=>u.id),a,b);
    if(!busy.length)return;
    // a group queues its own points round the spot, as a loose formation, so they don't all pile onto one place when they get there
    let pts=null;if((kind==='move'||kind==='amove'||kind==='patrol')&&busy.length>1&&isFinite(a)&&isFinite(b)){const veh=busy.some(u=>u.def.isVeh);pts=formationSlots(busy.length,+a,+b,veh?OR.spacingVeh:OR.spacingInf,gridOf(busy[0]));}
    busy.forEach((u,i)=>{const q=u.oq||(u.oq=[]);if(q.length>=16)return;const p=pts&&pts[i];q.push({kind,a:p?p.x:a,b:p?p.z:b});});}
  // patrol: back and forth between where they stand and the spot (each keeps its place in the group), fighting what they meet
  function patrolOrder(f,ids,x,z){x=+x;z=+z;if(!isFinite(x)||!isFinite(z))return;
    const us=ids.map(id=>unitById(id)).filter(u=>u&&u.f===f&&!u.def.static&&!u.def.plane&&!u.def.builder&&u.aboard==null);if(!us.length)return;
    let cx=0,cz=0;for(const u of us){cx+=u.x;cz+=u.z;}cx/=us.length;cz/=us.length;
    for(const u of us){let ox=u.x-cx,oz=u.z-cz;const L=Math.hypot(ox,oz),m=Math.min(L,6+us.length*.8);if(L>0){ox*=m/L;oz*=m/L;}
      u.pat={pts:[{x:u.x,z:u.z},{x:x+ox,z:z+oz}],i:1,t:G.time,ox,oz};}
    orderAs(f,'amove',us.map(u=>u.id),x,z);}
  // every tick: a unit that has come free takes its next queued order; a patroller with nothing queued heads for the next stop
  function oqTick(){for(const u of G.units){if(!u.alive||!(u.oq||u.pat)||!oqIdle(u))continue;
    if(u.oq&&u.oq.length){const o=u.oq.shift();if(!u.oq.length)u.oq=null;if(o.kind==='attack'&&!(o.a&&o.a.alive))continue;oqExec(u.f,o.kind,[u.id],o.a,o.b);}
    else if(u.pat&&G.time-u.pat.t>=1){const P=u.pat;P.t=G.time;P.i=(P.i+1)%P.pts.length;const p=P.pts[P.i];orderAs(u.f,'amove',[u.id],p.x,p.z);}}}
  G.propAt=pi=>map.props[pi]||null;   // (read by the queue lines)

  // ---- combat ----
  function isVeh(u){return u.def.isVeh;}
  function nearestEnemy(u,r){
    let best=null,bs=1e9;const antiVeh=u.def.wpn!=='bullet';
    const minR2=u.def.minR*u.def.minR;
    query(u.x,u.z,r,(o,d2)=>{
      if(!hostile(o.f,u.f)||o.landed||o.onDeck||o.inTower||!canHurt(u.def,o)||d2<minR2||(typeof u.zone==='function'&&!u.zone(o)))return;
      if(u.def.melee&&(o.man&&o.man.my>0||o.mountY!=null))return;   // claws cannot reach the firing step or a turret on its tower
      if(o.ghK>.5&&o!==u.target&&d2>(r*SQB.ghillie.seen)**2)return;   // (v25.28) an adapted ghillie is only picked out up close
      if(treeCnt&&o!==u.target&&o.def.armor==='inf'&&d2>(r*TF.seen)**2&&treesNear(o.x,o.z)>=TF.forestN)return;   // (v26.4) infantry in the woods too
      let s=d2;
      if(antiVeh)s*=isVeh(o)?TG.antiVehOnVeh:TG.antiVehOnInf; else s*=isVeh(o)?TG.gunOnVeh:1;
      if(o===u.target)s*=TG.stickiness;
      if(o.def.struct||o.def.cvsys)s*=6;   // buildings (and a carrier's parts) only when nothing that fights back is near
      if(o===u.blockTgt&&G.time-u.blockT<HB.blockedMemory)s*=HB.blockedPenalty;   // shots at it keep striking a building: try another
      if(hurtShare(u.def,o)<TG.uselessBelow)s*=TG.uselessPenalty;   // e.g. rifles plinking at an airship: last resort only
      if(s<bs){bs=s;best=o;}
    });
    return best;
  }
  let raidT=-99;
  function fire(u,t,dist,D0,zm){
    const d=D0||u.def,W=VS[d.wpn];   // D0: a mount's own weapon (the Zeppelin's ball turrets and AA nodes), zm: which gun
    for(let v=0;v<(d.volley||1);v++){
      let acc=(d.acc+VET.acc[u.rank||0]-(u.accPen||0))*(isVeh(t)?CB.vsVehicleAcc:1)*(dist>d.range*CB.longRange?CB.longRangeAcc:1)*(manBonus(t)?manBonus(t).cover*(t.def.armor==='inf'&&t.cd>(t.def.rof||1)*1.5?WB.duckCover:1)*(postFlag(t)==='s'?WB.slitCover:postFlag(t)==='h'?WB.halfCover:1):1);
      if(W.homing&&t.def.evasive)acc*=t.def.evasive;   // fast interceptors shake off missiles
      if(d.sq){if(d.sq.accK&&sqHas(u,'spotter'))acc*=d.sq.accK;if(d.sq.mark&&sqHas(u,'spotter')){t.markT=G.time+d.sq.mark;t.markF=u.f;}if(u.ghK)u.ghK*=1-SQB.ghillie.lose;}   // (v25.28) spotter; firing gives a ghillie away
      if(t.markT>G.time&&allied(t.markF,u.f)&&u!==t)acc+=SQB.types.sniper.markAcc;   // a target the spotters marked
      if(u.rallyT>G.time)acc+=SQB.types.flagb.rally;   // under the colours, with the officer standing
      if(t.ghK)acc*=1-(1-SQB.ghillie.hitK)*t.ghK;   // an adapted ghillie is hard to make out
      if(t.def.cvsys&&BALANCE.carrier.sysAcc[u.type])acc*=BALANCE.carrier.sysAcc[u.type];   // a monitor's shells lobbed up onto a carrier's deck
      const aa=aaOK(d,t)&&COMBAT.eff(d.weapon,d.dmg,t.def)<=0;if(aa)acc*=d.airAcc;   // a gunboat's shell at an aircraft: mostly misses
      let hit=rnd()<acc,blockT=null;
      if(PRK.weapons.includes(d.wpn)&&!isAir(t)&&!t.def.static&&!d.lob){firePhys(u,t,dist,d,W,hit,v);continue;}   // (v25.30) a rocket flies on its own
      const sp2=W.speed,alt=Math.abs(unitY(t)-unitY(u));
      const T=Math.max(.05,Math.hypot(dist,alt)/sp2)*(d.lob||1);   // lobbed rounds (the SPG, v23.82) fly a high arc and take longer
      // lead moving aircraft
      let ex=t.x,ez=t.z;if(t.def.plane&&!t.landed){ex+=Math.cos(t.ang)*t.def.speed*T;ez+=Math.sin(t.ang)*t.def.speed*T;}
      else if(hit&&(t.vx||t.vz)){ex+=t.vx*T*HB.lead;ez+=t.vz*T*HB.lead;}   // lead a moving target
      if(!hit){const a=rnd()*6.283,m=(W.airburst?CB.flakScatter:CB.missScatter)+rnd()*(W.airburst?CB.flakSpread:CB.missSpread);ex+=Math.cos(a)*m;ez+=Math.sin(a)*m;}
      // direct fire stops on a ridge or bank that rises across its path (artillery, bombs, missiles and AA arc or fly over)
      if(!isAir(u)&&!isAir(t)&&DIRECT.has(d.wpn)&&!d.lob){const sy0=unitY(u)+(isVeh(u)?.9:.66),ey0=heightAt(ex,ez)+(isVeh(t)?.9:.6),N=HB.terrainSamples;
        let cut=1;for(let k=1;k<N;k++){const q=.15+.7*k/N,qx=u.x+(ex-u.x)*q,qz=u.z+(ez-u.z)*q;if(heightAt(qx,qz)>sy0+(ey0-sy0)*q+HB.terrainClear){ex=qx;ez=qz;hit=false;cut=q;break;}}
        // ...and on a building in the way (lower than its roof): the round strikes the wall, and damages it if it is an enemy's
        const bk=buildingInWay(u,t,u.x,u.z,ex,ez,sy0,ey0);
        if(bk&&bk.q<cut){ex=bk.x;ez=bk.z;hit=false;blockT=hostile(bk.b.f,u.f)?bk.b:null;u.blockTgt=t;u.blockT=G.time;}}
      const p={sx:u.x,sz:u.z,sy:unitY(u)+(isAir(u)?-.4:isVeh(u)?.9:.66),ex,ez,ey:isAir(t)?unitY(t):surfY(ex,ez)+(isVeh(t)?.9:.6),
        t:-v*CB.volleyStagger,T,wpn:d.wpn,lob:!!d.lob,aa,dmg:d.dmg*vDmg(u)*(aa?d.aaK:1)*(d.hardK!=null&&!COMBAT.isSoft(t.def)?d.hardK:1)*(d.closeK?(dist<d.closeK[0]?d.closeK[1]:dist>d.closeK[2]?d.closeK[3]:1):1),splash:d.splash||0,f:u.f,src:u,tgt:hit&&!t.ag?t:blockT,homing:!!W.homing&&hit&&!t.ag,air:isAir(t)};
      if(d.carrier){const GM=BALANCE.carrier.gunMounts,c=Math.cos(u.ang),sn=Math.sin(u.ang),la=(t.x-u.x)*c+(t.z-u.z)*sn,lb=-(t.x-u.x)*sn+(t.z-u.z)*c;   // fire from the mount facing the target
        let k=0,bk=-1e9;for(let i=0;i<GM.length;i++){const m=GM[i],sc=(la-m[0])*m[0]*.05+(lb-m[1])*m[1];if(sc>bk){bk=sc;k=i;}}
        const m=GM[k];p.sx=u.x+m[0]*c-m[1]*sn;p.sz=u.z+m[0]*sn+m[1]*c;p.sy=unitY(u)+m[2]+.3;p.mount=k;}
      if(zm!=null)p.zm=zm;
      G.projectiles.push(p);u.shotT=G.time;emit('shot',u,p);
    }
    // anti-air guns opening up on a bomber: sound the raid alarm
    if(t.def.armor==='hair'&&d.airOnly&&G.time-raidT>CB.raidAlarm){raidT=G.time;emit('raid',u,t);}
  }
  // (v25.30) PHYSICAL ROCKETS: aimed where the target will be (its current velocity x flight time), with an aiming error (inside
  // the target if the hit roll passed, clear of it if not). The rocket then flies a straight line on its own and strikes the first
  // thing in its way: any ground unit or building (friend or foe), the ground, or the end of its run. A target that turns, stops
  // or speeds up after the shot can make it miss; one that drives into its path is hit.
  const PRK=BALANCE.physRockets;
  function firePhys(u,t,dist,d,W,hit,v){
    const sp=W.speed;let T=dist/sp;let ax=t.x,az=t.z;
    for(let k=0;k<3;k++){ax=t.x+(t.vx||0)*T*PRK.lead;az=t.z+(t.vz||0)*T*PRK.lead;T=Math.hypot(ax-u.x,az-u.z)/sp;}   // lead
    const L=Math.max(.5,Math.hypot(ax-u.x,az-u.z)),r=Math.max(.3,t.def.rad||.5);
    const off=hit?(rnd()-.5)*r*PRK.hitSpread:(rnd()<.5?-1:1)*(r*PRK.missMin+rnd()*PRK.missSpread);   // sideways error at the aim point
    const a=Math.atan2(az-u.z,ax-u.x)+Math.atan2(off,L),run=Math.max(L*PRK.overrun,L+PRK.overMin);
    let ex=u.x+Math.cos(a)*run,ez=u.z+Math.sin(a)*run,blockT=null;
    const sy0=unitY(u)+(isAir(u)?-.4:isVeh(u)?.9:.66),aimY=heightAt(ax,az)+(isVeh(t)?.9:.55),dy=(aimY-sy0)/L;   // it flies through the aim height and carries on
    if(!isAir(u)){const N=Math.ceil(run/2);for(let k=1;k<=N;k++){const q=k/N,qx=u.x+(ex-u.x)*q,qz=u.z+(ez-u.z)*q;if(heightAt(qx,qz)>sy0+dy*run*q+.1){ex=qx;ez=qz;break;}}
      const bk=buildingInWay(u,t,u.x,u.z,ex,ez,sy0,sy0+dy*Math.hypot(ex-u.x,ez-u.z));if(bk){ex=bk.x;ez=bk.z;blockT=hostile(bk.b.f,u.f)?bk.b:null;}}
    const R=Math.hypot(ex-u.x,ez-u.z),p={sx:u.x,sz:u.z,sy:sy0,ex,ez,ey:sy0+dy*R,t:-v*CB.volleyStagger,T:Math.max(.05,R/sp),wpn:d.wpn,lob:false,aa:false,
      dmg:d.dmg*vDmg(u)*(d.hardK!=null&&!COMBAT.isSoft(t.def)?d.hardK:1),splash:d.splash||0,f:u.f,src:u,tgt:blockT,phys:{dx:(ex-u.x)/R,dz:(ez-u.z)/R,dy,R,end:blockT},homing:false,air:false};
    G.projectiles.push(p);u.shotT=G.time;emit('shot',u,p);}
  // a rocket in flight: anything it passes through this tick?
  function physStep(p){const P=p.phys,k=Math.max(0,p.t)/p.T,s0=P.s||0,s1=Math.min(P.R,k*P.R);P.s=s1;if(s1<=s0)return false;
    const steps=Math.max(1,Math.ceil((s1-s0)/.6));
    for(let i=1;i<=steps;i++){const s=s0+(s1-s0)*i/steps,x=p.sx+P.dx*s,z=p.sz+P.dz*s,y=p.sy+P.dy*s;let hitU=null;
      query(x,z,PRK.probe,o=>{if(hitU||o===p.src||isAir(o)||o.stowed||o.inTower||o.onDeck||o.def.covert)return;if(!hostile(o.f,p.f)&&(s<PRK.safe||s<P.R*PRK.friendClear))return;   // fired over friends near the shooter
        const top=heightAt(o.x,o.z)+(o.def.struct?4:isVeh(o)?PRK.vehH:PRK.infH);if(y>top+.2)return;if(inBody(o,x,z,PRK.pad))hitU=o;});
      if(hitU){p.ex=x;p.ez=z;p.ey=y;p.tgt=hitU;p.T=p.t;return true;}}
    return false;}
  // directional armor: tanks and SPGs shrug off frontal hits and suffer from flanking shots
  function armorFacing(t,sx,sz){
    if(!t.def.front||sx==null)return 1;
    const dx=sx-t.x,dz=sz-t.z,L=Math.hypot(dx,dz)||1,c=(dx*Math.cos(t.ang)+dz*Math.sin(t.ang))/L;
    return c>CB.frontCos?t.def.front:c<CB.rearCos?t.def.rear:CB.sideMult;
  }
  // ---- veterancy ----
  const VET=BALANCE.veterancy;
  const HERO_KIND={cas:'strike',bomb:'strike',pbomb:'strike',heli:'heli',lheli:'heli',ltank:'tank',mtank:'tank',htank:'tank',spg:'arty',how:'arty'};
  function heroName(u){const d=u.def,H=VET.heroes,cat=d.armor==='inf'?'inf':(d.plane||d.air)?'air':d.naval?'sea':'veh',
      used=(G.heroUsed||(G.heroUsed={}))[u.f]||(G.heroUsed[u.f]={});
    if(u.type==='intc'&&!used['@mikefly']){used['@mikefly']=1;return 'Mike Fly';}   // every army's first ace interceptor
    // the unit's own list while it has names left this round, then its kind's; once all are used they come round again with II, III...
    const own=H[HERO_KIND[u.type]||u.type]||[],pool=own.concat(H[cat].filter(x=>!own.includes(x)));
    for(let round=0;round<99;round++){let free=own.filter(x=>!used[x+':'+round]);if(!free.length)free=pool.filter(x=>!used[x+':'+round]);
      if(free.length){const nm=free[Math.floor(rnd()*free.length)];used[nm+':'+round]=1;return nm+(round?' '+['II','III','IV','V','VI'][Math.min(4,round-1)]:'');}}
    return d.name;}
  function canVet(u){const d=u&&u.def;return !!d&&!d.static&&!d.struct&&!d.rail&&!d.builder&&!d.carrier&&!d.bturret;}
  function vetNeed(u,r){return VET.ranks[r]*Math.max(VET.minCost,u.def.cost||0);}
  function worthOf(t){return t.def.cost>0?t.def.cost:VET.structValue;}
  function gainXp(u,x){if(!(x>0))return;u.xp=(u.xp||0)+x;
    while((u.rank||0)<3&&u.xp>=vetNeed(u,(u.rank||0)+1)){const r0=u.rank||0,r=r0+1,k=VET.hp[r]/VET.hp[r0];u.rank=r;
      if(r>=3&&!u.hero)u.hero=heroName(u);
      u.maxHp=Math.round(u.maxHp*k);u.hp=Math.min(u.maxHp,u.hp*k+(u.maxHp-u.hp*k)*VET.heal);emit('rankup',u,r);}}
  const FB=BALANCE.flagBearer,vDmg=u=>VET.dmg[u.rank||0]*(G.civ?civDmgK(u.f):1),vRof=u=>VET.rof[u.rank||0]/(u.flagT>G.time?FB.rof:1);   // (v23.96) under a Flag Bearer's colours: fires faster
  // (v25.51) the boarding shield: a Boarding Marine squad whose breacher stands takes `shield` less from fire within shieldArc of its
  // facing; on a carrier deck the breacher himself (from the front) and marines within shieldR of a friendly breacher take shieldK less
  function shieldK(t,sx,sz){const c=t.def.sq;
    if(c&&c.shield&&sqHas(t,'breacher')){const a=Math.atan2(sz-t.z,sx-t.x),fa=t.ang||0;return Math.abs(Math.atan2(Math.sin(a-fa),Math.cos(a-fa)))<c.shieldArc?1-c.shield:1;}
    if(t.deck&&(t.type==='marine'||t.type==='marineB')){if(t.type==='marineB')return 1-CV.shieldK;for(const o of t.deck.crew)if(o.alive&&o.type==='marineB'&&o.f===t.f&&Math.hypot(o.x-t.x,o.z-t.z)<CV.shieldR)return 1-CV.shieldK;}
    return 1;}
  function damage(t,amt,f,sx,sz,src,wpn,opt){
    if(!t.alive||t.onDeck||t.inTower)return;if(t.sub&&wpn!=='depth')return;   // (v25.56) submerged swimmers: only depth charges reach them   // aboard a carrier: the ship takes the hit (and inside a Fortress tower nothing reaches him)
    if(t.def.cvsys){amt=cvGate(t,amt,src);if(!(amt>0))return;}
    if(t.tzone!=null&&G.zones[t.tzone])G.zones[t.tzone].threatT=G.time;else if(t.zone&&t.zone.threatT!=null)t.zone.threatT=G.time;   // a base's turret, pillbox or building under fire
    if(wpn&&t.flagT>G.time){const ar=COMBAT.armorOf(t.def);opt=Object.assign({},opt,{armAdd:Math.max(FB.armMin,ar*FB.armK)});}   // (v23.96) under the colours: thicker armour
    if(wpn&&src&&src.def&&src.def.heliK&&t.def.armor==='air')amt*=src.def.heliK;   // (v26.32) AA vehicles hit helicopters (and VTOLs) harder
    if(wpn)amt=COMBAT.hit(wpn,amt,t.def,opt);   // soft/hard attack
    if(t.inBld!=null&&wpn)amt*=GBR.art.includes(wpn)?GBR.artK:GBR.flush.includes(wpn)?GBR.flushK:GBR.dmgK;   // (v26.9) inside a building
    else if(wpn&&t.def.armor==='inf'&&!t.def.static&&wpn!=='flame'&&wpn!=='charge'&&wpn!=='acid')amt*=coverK(t.x,t.z)*(inTrench(t.x,t.z)?BALANCE.entrench.coverInf:1)*(crLive&&crIn(t.x,t.z)>.4?CRB.coverInf:1)*(treeCnt&&treesNear(t.x,t.z)?TF.coverInf:1);   // (v26.3) and lying in a crater; (v25.92) cover behind ruins, bunkers, wrecks and rocks
    if(wpn&&sx!=null&&wpn!=='charge'&&wpn!=='artillery'&&wpn!=='flame')amt*=shieldK(t,sx,sz);   // (v25.51) boarding shields, armour - penetration, floor, class mod, resistance
    if((t.def.fort||t.def.bturret)&&(wpn==='artillery'||(src&&src.def&&src.def.lob)))amt*=BALANCE.fortArtillery;   // v23.88: dug-in defences shrug off part of an artillery hit (howitzer shells, the SPG's lobbed rounds)
    if(t.def.cvsys&&src&&src.type==='airship')amt*=CV.airshipVsShip;   // the airship's broadsides against a carrier (v23.46)
    if(!(amt>0)){if(src&&src.alive&&t.def.sq&&t.def.sq.shield){t.lastHitBy=src;t.lastHitT=G.time;}return;}   // (v25.60) a round stopped by the shield still tells the stack where the fire comes from
    amt*=armorFacing(t,sx,sz);
    {const mb=manBonus(t);if(mb)amt*=mb.armor;}   // behind the walls
    const hp0=Math.max(0,t.hp);t.hp-=amt;t.hitT=G.time;t.hitWpn=wpn;t.lastAttacker=f;   // (26.56) hitWpn: what last hurt it (the renderer tears soldiers apart for blasts)
    if(t.def.sq&&t.hp>0)sqDrop(t);
    if((t.def.armor==='inf'||t.def.mange&&!t.def.struct)&&!t.stowed)emit('hurt',t,amt,wpn,sx,sz);   // v23.90: blood (renderer only)
    if(t.hp<=0&&hp0>0){t.killWpn=wpn;t.killX=sx;t.killZ=sz;}
    if(src&&src.alive&&src!==t&&canVet(src)&&hostile(src.f,t.f))gainXp(src,Math.min(amt,hp0)*worthOf(t)/Math.max(1,t.maxHp)+(t.hp<=0&&hp0>0?worthOf(t)*VET.killBonus:0));   // experience
    if(src&&src.alive&&!t.def.plane){
      t.lastHitBy=src;t.lastHitT=G.time;
      // shout for help: nearby idle friends hunt the shooter too (at most every 2 s per victim)
      if(G.time-(t.alertT||-9)>RET.alertEvery){t.alertT=G.time;
        query(t.x,t.z,RET.alertR,o=>{if(o===t||o.f!==t.f||o.def.plane||o.def.static||o.mode==='move'||o.forced)return;
          if(!o.lastHitBy||!o.lastHitBy.alive||G.time-o.lastHitT>RET.memory*RET.alertRefresh){o.lastHitBy=src;o.lastHitT=G.time;}});}
    }
    if(t.garrison!==null){const z=G.zones[t.garrison];z.threatT=G.time;}
    if(t.hp<=0){
      t.alive=false;if(t.type==='airship')zepDown(t);else if(t.def.air||t.def.plane)airDown(t);
      F[t.f].losses++;if(G.rush&&allied(t.f,G.rush.att)){const c=rushCost(t);G.rush.tickets-=c;G.rush.lost+=c;}if(f!=null){F[f].kills++;F[t.f].aggro[f]+=isVeh(t)?AG.killVeh:AG.killInf;}if(G.civ)civOnDeath(t,f);
      emit('death',t);if(G.horde)hordeDeath(t,f);
      if(t.type==='marineB'&&t.deck&&!t.deck.crew.some(o=>o.alive&&o!==t&&o.type==='marineB'&&!!o.board===!!t.board&&o.f===t.f&&Math.hypot(o.x-t.x,o.z-t.z)<CV.shieldR*3)){let b=null,bd=CV.shieldR*3;for(const o of t.deck.crew)if(o.alive&&o.type==='marine'&&!!o.board===!!t.board&&o.f===t.f){const dd=Math.hypot(o.x-t.x,o.z-t.z);if(dd<bd){bd=dd;b=o;}}
        if(b){b.type='marineB';b.def=UTYPES.marineB;b.hp=Math.min(b.hp*UTYPES.marineB.hp/UTYPES.marine.hp,UTYPES.marineB.hp);b.maxHp=UTYPES.marineB.hp;emit('convert',b);}}   // (v25.51) he takes up the shield
      if(t.cargo&&t.cargo.length)vtolLost(t);
      if(t.plot){const p=t.plot;if(p.fac&&(p.fac.unit===t||p.body===t)){p.destroyed=true;p.body=null;if(p.fac.unit===t)p.fac.unit=null;
        if(F[t.zone.owner]&&F[t.zone.owner].player||f===0)log(`${FACILITIES[p.fac.type].name} destroyed at ${t.zone.name}`,f);removePlot(t.zone,p);}}
    }
  }
  // a falling bomb: heavy area damage, extra against structures, and it knocks nearby facilities out for a while
  function bombImpact(p){
    query(p.ex,p.ez,p.splash,(o,d2)=>{if(!hostile(o.f,p.f))return;const k=1-CB.heavyFalloff*Math.sqrt(d2)/p.splash;
      if(isAir(o)){if(o.def.plane&&o.landed)damage(o,p.dmg*AIR.parkedHit*k,p.f,null,null,p.src,'bomb',{anyDomain:true});return;}   // parked aircraft
      damage(o,p.dmg*k,p.f,null,null,p.src,'bomb');});
    for(const z of G.zones){if(z.owner===null||!hostile(z.owner,p.f))continue;if(Math.hypot(z.x-p.ex,z.z-p.ez)>z.r+CB.strikeZoneReach)continue;
      for(const q of z.plots){const f=q.fac;if(!f||f.state!=='ready'||isDefence(f.type))continue;
        if(Math.hypot(q.x-p.ex,q.z-p.ez)<p.splash+CB.strikePad){const was=f.downT>G.time;f.downT=G.time+UTYPES.bomb.facilityDown;if(!was)emit('bombed',q,z);}}}
  }
  // the shape a round has to strike: vehicles an oriented box, infantry a capsule, the rest a circle (see BALANCE.hitbox)
  const HB=BALANCE.hitbox,DIRECT=new Set(['bullet','hmg','autocannon','apshell','shell','rocket','hrocket','flame','shipgun','cas']);
  function inShape(t,dx,dz,boxes,pad){const c=Math.cos(t.ang),s=Math.sin(t.ang),a=dx*c+dz*s,b=-dx*s+dz*c;
    for(const q of boxes)if(Math.abs(a-q[0])<=q[2]+pad&&Math.abs(b-q[1])<=q[3]+pad)return true;return false;}
  function isBuilding(o){return o.def.struct&&o.plot&&o.gateOf==null;}
  function inBody(t,x,z,air){const r=t.def.rad||1,dx=x-t.x,dz=z-t.z,P=HB.shotPad;
    const sh=HB.shapes[t.type];if(sh)return inShape(t,dx,dz,sh,P+(air||HB.shapePad));
    if(isBuilding(t))return inShape(t,dx,dz,[[0,0,HB.structHalf,HB.structHalf]],P);
    if(t.def.armor==='inf')return dx*dx+dz*dz<=(r+HB.infPad+P)*(r+HB.infPad+P);
    if(isVeh(t)||t.def.armor==='boat'){const c=Math.cos(t.ang),s=Math.sin(t.ang),a=dx*c+dz*s,b=-dx*s+dz*c;return Math.abs(a)<=r*HB.boxL+P&&Math.abs(b)<=r*HB.boxW+P;}
    return dx*dx+dz*dz<=(r*HB.circle+P)*(r*HB.circle+P);}
  // buildings that stand in a line of fire: facility buildings (a box on their pad) and pillboxes / emplacements (a circle).
  // Listed once per tick; each shot checks only those inside its own bounding box.
  let BLK=[],blkT=-1;
  function blockers(){if(blkT===G.time)return BLK;blkT=G.time;BLK=[];
    for(const o of G.units){if(!o.alive||o.def.rail||o.def.bturret||o.def.cvsys||o.cv!=null)continue;if(isBuilding(o)||(o.def.static&&o.def.armor==='struct'&&o.gateOf==null))BLK.push(o);}return BLK;}
  function buildingInWay(u,t,x0,z0,x1,z1,y0,y1){const dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz);if(L<2)return null;
    const R=HB.structHalf*1.42,mnx=Math.min(x0,x1)-R,mxx=Math.max(x0,x1)+R,mnz=Math.min(z0,z1)-R,mxz=Math.max(z0,z1)+R;let best=null;
    for(const b of blockers()){if(b===u||b===t||b.x<mnx||b.x>mxx||b.z<mnz||b.z>mxz)continue;let q0;
      if(isBuilding(b)){const c=Math.cos(b.ang),s=Math.sin(b.ang),ax=(x0-b.x)*c+(z0-b.z)*s,az=-(x0-b.x)*s+(z0-b.z)*c,ux=dx*c+dz*s,uz=-dx*s+dz*c,H=HB.structHalf;
        let lo=-1e9,hi=1e9;for(const [p,v] of [[ax,ux],[az,uz]]){if(Math.abs(v)<1e-9){if(Math.abs(p)>H){lo=1;hi=0;}continue;}const a=(-H-p)/v,bq=(H-p)/v;lo=Math.max(lo,Math.min(a,bq));hi=Math.min(hi,Math.max(a,bq));}
        if(lo>hi||hi<0||lo>1||lo<0)continue;q0=lo;}   // starting inside one (firing out of it, or hugging its wall) does not count
      else{const r=(b.def.rad||1)*HB.circle,fx=x0-b.x,fz=z0-b.z,A=L*L,Bq=2*(fx*dx+fz*dz),C=fx*fx+fz*fz-r*r,D=Bq*Bq-4*A*C;if(D<0||C<0)continue;q0=(-Bq-Math.sqrt(D))/(2*A);if(q0<0||q0>1)continue;}
      if(q0*L<1.2||(1-q0)*L<.8)continue;
      const top=(b.plot&&b.plot.y!=null?b.plot.y:heightAt(b.x,b.z))+(isBuilding(b)?HB.structH:1.6);if(y0+(y1-y0)*q0>top)continue;   // fired over it
      if(!best||q0<best.q)best={q:q0,b,x:x0+dx*q0+dx/L*.15,z:z0+dz*q0+dz/L*.15};}
    return best;}
  const AA_ANY={anyDomain:true};
  // (v25.14) burning ground: flame rounds leave patches that keep burning hostile ground units who stand in or walk through them
  // (area denial). Patches near each other merge (refresh) instead of stacking; BALANCE.groundFire.
  function groundFire(x,z,f,src){const GF=BALANCE.groundFire;if(heightAt(x,z)<.3)return;G.fires=G.fires||[];
    for(const q of G.fires)if(q.f===f&&(q.x-x)**2+(q.z-z)**2<GF.merge*GF.merge){q.t=Math.max(q.t,GF.life);q.x+=(x-q.x)*.15;q.z+=(z-q.z)*.15;return;}
    if(G.fires.length>=GF.max)G.fires.shift();const q={id:(G.fireN=(G.fireN||0)+1),x,z,f,src,t:GF.life,r:GF.r};G.fires.push(q);emit('fire',q);}
  // (v25.27) squads: men drop as the shared health falls past each step; reinforcing at a friendly base brings them back
  const SQB=BALANCE.squads;
  function sqStep(u){return u.maxHp/u.def.sqN;}
  function sqDrop(u){const n=Math.max(1,Math.ceil(u.hp/sqStep(u)-1e-6));if(n<u.sqN){const lost=u.sqN-n,c=u.def.sq,gone=[];
      for(let i=0;i<lost&&u.sqM.length>1;i++){const k=Math.floor(rnd()*u.sqM.length);gone.push(u.sqM.splice(k,1)[0]);}
      if(!u.sqM.includes(c.mem[0])&&u.sqM.length)u.sqM[0]=c.mem[0];   // the gunner (sniper, bearer) fell: the next man takes up the weapon
      u.sqN=n;if(u.reinf)u.reinf=null;emit('sqloss',u,lost,gone);}}
  function sqHas(u,r){return !!(u.sqM&&u.sqM.includes(r));}
  function sqBase(u){for(const z of G.zones)if(z.owner===u.f&&!z.razed&&Math.hypot(z.x-u.x,z.z-u.z)<z.r+SQB.reinforce.pad)return z;return null;}
  function sqCan(u){if(!u||!u.alive||!u.def.sq||u.sqN>=u.def.sqN||u.stowed||u.aboard)return 'full';if(G.time-(u.hitT||-99)<SQB.reinforce.quiet)return 'fight';if(!sqBase(u))return 'far';return null;}
  function sqCost(u){return Math.round(u.def.one*SQB.reinforce.costK*(u.def.sqN-u.sqN));}
  function reinforce(f,ids){let n=0,cost=0;const R=SQB.reinforce;
    for(const id of ids||[]){const u=unitById(id);if(!u||u.f!==f||u.reinf||sqCan(u))continue;const c=sqCost(u);if(F[f].money<c)return {ok:false,err:`Not enough money ($${c}).`};
      F[f].money-=c;cost+=c;u.reinf={n:u.def.sqN-u.sqN,t:R.t,paid:c};n++;}
    return n?{ok:true,n,cost}:{ok:false,err:'Only damaged squads near one of your bases, out of the fight, can reinforce.'};}
  function squadTick(dt){const R=SQB.reinforce;
    for(const u of G.units){if(!u.alive||!u.def.sq)continue;const step=sqStep(u);
      if(u.hp>u.sqN*step)u.hp=u.sqN*step;   // healing tops up the men still standing, never a dead one
      const c=u.def.sq;u.visK=c.sightK&&sqHas(u,'spotter')?c.sightK:1;
      if(u.def.snipe){const GH=SQB.ghillie,still=Math.hypot(u.vx||0,u.vz||0)<.2&&u.mode!=='move';u.ghK=Math.max(0,Math.min(1,(u.ghK||0)+(still?dt/GH.t:-dt*2/GH.t)));}
      if(!u.reinf&&F[u.f].ai&&u.sqN<u.def.sqN&&((G.time*4|0)+u.id)%8===0&&!sqCan(u)&&F[u.f].money>sqCost(u)+SQB.reinforce.aiSpare)reinforce(u.f,[u.id]);   // the AI tops its squads up when it can spare the money
      const r=u.reinf;if(!r)continue;
      if(G.time-(u.hitT||-99)<1||!sqBase(u)){u.reinf=null;emit('sqreinf',u,0);continue;}   // under fire or out of reach: the men still to come are lost
      r.t-=dt;if(r.t<=0){u.sqN++;u.hp=Math.min(u.maxHp,u.hp+step);r.n--;const need=u.def.sq.mem.slice();for(const q of u.sqM){const j=need.indexOf(q);if(j>=0)need.splice(j,1);}const role=need[0]||u.def.sq.mem[0];u.sqM.push(role);emit('sqadd',u,role);if(r.n<=0||u.sqN>=u.def.sqN)u.reinf=null;else r.t=R.t;}}}
  G.sqCan=sqCan;G.sqCost=sqCost;G.sqHas=sqHas;G.damage=damage;   // damage exported for tools and Devtest
  function firesTick(dt){if(!G.fires||!G.fires.length)return;const GF=BALANCE.groundFire;let w=0;
    for(const q of G.fires){q.t-=dt;if(q.t<=0){emit('fireOut',q);continue;}G.fires[w++]=q;
      query(q.x,q.z,q.r,(o)=>{if(!hostile(o.f,q.f)||isAir(o)||o.def.struct||o.inTower||o.stowed)return;const k=o.def.armor==='inf'||o.def.mange?1:o.def.armor==='veh'?GF.vehK:GF.hvyK;
        damage(o,GF.dps*k*dt,q.f,q.x,q.z,q.src&&q.src.alive?q.src:null,'flame');});}
    G.fires.length=w;}
  function updateProjectiles(dt){
    const ps=G.projectiles;let w=0;
    for(let i=0;i<ps.length;i++){
      const p=ps[i];p.t+=dt;
      if(p.phys&&p.t>0&&p.t<p.T&&physStep(p))p.t=p.T;   // (v25.30) struck something on the way
      if(p.homing&&p.tgt&&p.tgt.alive&&!p.tgt.landed){p.ex=p.tgt.x;p.ez=p.tgt.z;p.ey=unitY(p.tgt);}
      if(p.t>=p.T){
        if(p.tgt&&p.tgt.alive&&!p.tgt.landed&&(p.air&&(VS[p.wpn].homing||VS[p.wpn].airburst||!HB.shapes[p.tgt.type])?Math.hypot(p.tgt.x-p.ex,p.tgt.z-p.ez)<Math.max(CB.airHitRadius,p.tgt.def.rad*CB.airHitRad):inBody(p.tgt,p.ex,p.ez,p.air?(p.wpn==='rocket'||p.wpn==='hrocket'?HB.airPad+HB.rocketFuse:HB.airPad):0)))damage(p.tgt,p.dmg,p.f,p.sx,p.sz,p.src,p.wpn,p.aa?AA_ANY:undefined);   // only if it actually strikes the body
        if(p.splash>0&&VS[p.wpn].airburst){ // flak: bursts damage every aircraft nearby
          query(p.ex,p.ez,p.splash,(o,d2)=>{if(!hostile(o.f,p.f)||o===p.tgt||!isAir(o)||o.landed)return;
            damage(o,p.dmg*CB.flakFalloff*(1-Math.sqrt(d2)/p.splash),p.f,p.sx,p.sz,p.src,p.wpn);});}
        else if(p.wpn==='bomb')bombImpact(p);
        else if(p.wpn==='missile')missileImpact(p);
        else if(p.gun){query(p.ex,p.ez,p.splash,(o,d2)=>{if(!hostile(o.f,p.f)||isAir(o))return;damage(o,p.dmg*(1-.45*Math.sqrt(d2)/p.splash),p.f,p.sx,p.sz,p.src,p.wpn);});}
        else if(p.splash>0){query(p.ex,p.ez,p.splash,(o,d2)=>{if(!hostile(o.f,p.f)||o===p.tgt||isAir(o))return;
          damage(o,p.dmg*CB.splashFalloff*(1-Math.sqrt(d2)/p.splash),p.f,p.sx,p.sz,p.src,p.wpn);});}
        if(p.splash>0&&!p.air&&!VS[p.wpn].airburst)cityHit(p.ex,p.ez,p.splash,p.dmg*(p.wpn==='bomb'||p.wpn==='missile'?CF.heavyK:1));   // stray and aimed shells knock the city down
        if(p.splash>0&&!p.air&&!VS[p.wpn].airburst)propHit(p.ex,p.ez,p.splash,p.dmg*(p.wpn==='bomb'||p.wpn==='missile'?PRB.heavyK:1));   // (v25.92) and the ruins and sheds in the countryside
        if(G.horde&&p.splash>=1.4&&HO.burn.includes(p.wpn))hordeBurn(p.ex,p.ez,p.splash);
        if(p.wpn==='flame'&&!p.air)groundFire(p.ex,p.ez,p.f,p.src);
        {const cr=craterR(p);if(cr>0)craterAt(p.ex,p.ez,cr);}   // (v26.3) the ground is dug out
        if(!p.air&&CRU&&p.splash>=1.2){const R=p.splash*.5;for(const c of CRU)if(!c.down&&Math.abs(c.x-p.ex)<R&&Math.abs(c.z-p.ez)<R&&Math.hypot(c.x-p.ex,c.z-p.ez)<R){c.down=2;c.ang=Math.atan2(c.z-p.ez,c.x-p.ex);emit('crush',c,null);}}   // (v26.7) blasts scatter them too
        if(!p.air&&TF.wpn[p.wpn])treeBlast(p.ex,p.ez,Math.max(TF.wpn[p.wpn],(p.splash||0)*TF.splashK));   // (v26.4) and the trees round it come down
        emit('impact',p);
      }else ps[w++]=p;
    }
    ps.length=w;
  }

  // ---- (v26.9) GARRISONS in the outpost buildings ----
  const GBR=BALANCE.garrison,GARL=map.props.some(q=>q.type==='site'&&SITEK0(q).gar)?true:false;
  function SITEK0(q){return BALANCE.sites.kinds[q.k]||{};}
  function garCap(q){return (SITEK0(q).gar||0)*GBR.perSquad;}
  function garIn(pi){let n=0;for(const u of G.units)if(u.alive&&u.inBld===pi)n++;return n;}
  function garDoor(q,k){const c=Math.cos(q.rot),s=Math.sin(q.rot),K=SITEK0(q),lz=-(K.d/2+1.8),lx=((k||0)%5-2)*.7;return {x:q.x+lx*c-lz*s,z:q.z+lx*s+lz*c};}
  function garOK(q){return !!q&&q.type==='site'&&q.fallen==null&&!!SITEK0(q).gar;}
  G.garInfo=pi=>{const q=map.props[pi];return garOK(q)?{n:garIn(pi),cap:garCap(q),f:q.garF}:null;};G.siteIndex=q=>map.props.indexOf(q);
  function garOrder(f,pi,ids){const q=map.props[pi];if(!garOK(q))return {ok:false,err:'That building can\'t be garrisoned.'};
    const n=garIn(pi);if(n&&q.garF!=null&&!allied(q.garF,f))return {ok:false,err:'Enemy troops hold that building: flush them out first (flamers, charges).'};
    const us=ids.map(id=>unitById(id)).filter(u=>u&&u.alive&&u.f===f&&u.def.armor==='inf'&&!u.def.static&&!u.def.builder&&!u.man&&u.aboard==null&&u.inBld!==pi);
    if(!us.length)return {ok:false,err:'Only infantry can garrison buildings.'};
    const room=garCap(q)-n;if(room<=0)return {ok:false,err:'That building is full.'};const go=us.slice(0,room);
    orderAs(f,'move',go.map(u=>u.id),garDoor(q).x,garDoor(q).z);for(const u of go)u.garGo=pi;return {ok:true,n:go.length,left:us.length-go.length};}
  function garOut(u){const q=map.props[u.inBld];u.inBld=null;u.visK=1;if(q){const D=garDoor(q,u.id);u.x=D.x;u.z=D.z;}setIdle(u);emit('garout',u,q);}
  function garCollapse(q){const pi=map.props.indexOf(q);for(const u of G.units)if(u.alive&&u.inBld===pi){garOut(u);damage(u,GBR.crush,null,q.x,q.z,null,null);}}
  function garTick(){for(const u of G.units){if(!u.alive)continue;
    if(u.garGo!=null){const q=map.props[u.garGo];if(!garOK(q)){u.garGo=null;continue;}const D=garDoor(q);
      if(Math.hypot(u.x-D.x,u.z-D.z)<3){const n=garIn(u.garGo);if(n>=garCap(q)||(n&&q.garF!=null&&!allied(q.garF,u.f))){u.garGo=null;emit('garfull',u,q);continue;}
        u.inBld=u.garGo;u.garGo=null;q.garF=u.f;setIdle(u);u.target=null;u.visK=SITEK0(q).vis?GBR.visTower:GBR.vis;emit('garin',u,q);}
      else if(u.mode!=='move')u.garGo=null;}
    if(u.inBld!=null){const q=map.props[u.inBld];if(!garOK(q)){garOut(u);continue;}const K=SITEK0(q),k=u.id%8,a=k/8*6.283,c=Math.cos(q.rot),sn=Math.sin(q.rot),lx=Math.cos(a)*K.w*.3,lz=Math.sin(a)*K.d*.3;
      u.x=q.x+lx*c-lz*sn;u.z=q.z+lx*sn+lz*c;u.vx=u.vz=0;u.path=null;u.cpath=null;u.ax=u.x;u.az=u.z;if(u.mode==='move')u.mode='idle';}}}
  // (26.15) SENSOR RELAY: whoever has infantry inside it (q.relF) sees visR round it and can ping (G.reveals, stamped into the fog
  // for everyone on that team); the AI pings the nearest hostile base it can't see whenever its ping is ready
  const RLY=BALANCE.relay;G.reveals=[];G.relays=[];for(let i=0;i<map.props.length;i++){const q=map.props[i];if(q.type==='site'&&SITEK0(q).relay)G.relays.push(i);}
  function relayHeld(f){for(const pi of G.relays){const q=map.props[pi];if(q.relF!=null&&allied(q.relF,f))return q;}return null;}
  function relayCan(f){if(!G.relays.length)return 'There is no sensor relay on this map.';if(!F[f])return 'No army.';if(!relayHeld(f))return 'Hold the sensor relay first: garrison infantry inside it.';
    const t=(F[f].relayCd||0)-G.time;return t>0?`The relay ping is recharging: ${Math.ceil(t)}s.`:null;}
  function relayPing(f,x,z){const e=relayCan(f);if(e)return {ok:false,err:e};x=+x;z=+z;if(!isFinite(x)||!isFinite(z))return {ok:false,err:'Pick a spot on the map.'};
    G.reveals.push({f,x,z,r:RLY.pingR,until:G.time+RLY.pingT});F[f].relayCd=G.time+RLY.cd;emit('relayping',f,x,z,RLY.pingR);return {ok:true};}
  function relayTick(){for(const pi of G.relays){const q=map.props[pi],was=q.relF;q.relF=garOK(q)&&garIn(pi)>0?q.garF:null;if(was!==q.relF)emit('relay',q,q.relF);}
    if(G.reveals.length)G.reveals=G.reveals.filter(r=>r.until>G.time);
    for(const fac of F){if(fac.player||fac.out||fac.rebel||(fac.relayCd||0)>G.time||!relayHeld(fac.id))continue;
      const hq=G.zones.find(z=>z.home===fac.id)||G.zones.find(z=>z.owner===fac.id);if(!hq)continue;let best=null,bd=1e9;
      for(const z of G.zones)if(z.owner!==null&&hostile(z.owner,fac.id)&&!sees(fac.id,z.x,z.z)){const d=Math.hypot(z.x-hq.x,z.z-hq.z);if(d<bd){bd=d;best=z;}}
      if(best)relayPing(fac.id,best.x,best.z);}}
  G.relayCan=relayCan;G.relayHeld=f=>!!relayHeld(f);G.relayNext=f=>F[f]?Math.max(0,(F[f].relayCd||0)-G.time):0;
  function garEcon(){
    for(let pi=0;pi<map.props.length;pi++){const q=map.props[pi];if(!garOK(q))continue;const K=SITEK0(q),n=garIn(pi);
      if(n&&K.depot&&q.garF!=null&&F[q.garF]){const D=GBR.depot,gf=q.garF;query(q.x,q.z,D.r,o=>{if(o.alive&&allied(o.f,gf)&&o.def.armor!=='inf'&&!isAir(o)&&!o.def.static&&o.hp<o.maxHp&&G.time-(o.hitT||-99)>D.calm)o.hp=Math.min(o.maxHp,o.hp+o.maxHp*D.rate);});}   // (26.48) a held depot repairs, it doesn't pay
      // the AI: leave a building that is coming down; garrison one near a fight
      if(n&&q.garF!=null&&F[q.garF]&&!F[q.garF].player&&q.hp!=null&&q.hp<K.hp*BALANCE.sites.heavy){for(const u of G.units)if(u.alive&&u.inBld===pi)garOut(u);continue;}
      const room=garCap(q)-n;if(room<=0)continue;
      let foes=null;
      for(const fac of F){if(fac.player||fac.out)continue;if(n&&q.garF!=null&&!allied(q.garF,fac.id))continue;
        const cand=[];query(q.x,q.z,GBR.aiR,o=>{if(o.f===fac.id&&o.alive&&o.def.armor==='inf'&&!o.def.static&&!o.def.builder&&!o.man&&o.inBld==null&&o.garGo==null&&o.aboard==null&&o.mode!=='move')cand.push(o);});
        if(!cand.length)continue;
        let fight=false;query(q.x,q.z,GBR.aiFight,o=>{if(!fight&&o.alive&&hostile(o.f,fac.id)&&!isAir(o))fight=true;});if(!fight)continue;
        cand.sort((a,b)=>a.id-b.id);garOrder(fac.id,pi,cand.slice(0,room).map(o=>o.id));break;}}}
  // ---- movement ----
  function angLerp(a,b,t){let d=b-a;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;return a+d*Math.min(1,t);}
  const MVC=BALANCE.movement;
  function moveClass(u){const d=u.def;if(MVC.byType[u.type])return MVC.byType[u.type];if(d.naval)return MVC.boat;if(d.air&&!d.plane)return MVC.heli;if(d.armor==="inf")return MVC.inf;
    if(d.armor==="hvy")return MVC.heavy;if(u.type==="mtank")return MVC.mtank;if(u.type==="spg"||u.type==="how")return MVC.tank;return MVC.light;}
  const angDf=(a,b)=>{let d=a-b;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;return d;};
  // (v26.7) small props a ground vehicle flattens by driving over them (the sim decides, so every screen agrees which are down)
  const CRU=(map.crush&&map.crush.length)?map.crush:null,CRB2=BALANCE.sites&&BALANCE.sites.crush;G.crush=CRU||[];
  const trkM=M=>M===MVC.light||M===MVC.tank||M===MVC.mtank||M===MVC.heavy;
  function crushAt(u){const R=CRB2.r+(u.def.armor==='hvy'?.6:0);for(const c of CRU){if(c.down)continue;const dx=c.x-u.x,dz=c.z-u.z;if(dx>R||dx<-R||dz>R||dz<-R||dx*dx+dz*dz>R*R)continue;
    c.down=1;c.ang=Math.atan2(dz,dx);emit('crush',c,u);}}
  const solidR=u=>u.def.armor==='inf'?BALANCE.lots.solidInf:Math.min(u.def.rad,1.3)*BALANCE.lots.solidVeh;
  function stepToward(u,x,z,dt,arrive){
    const dx=x-u.x,dz=z-u.z,dist=Math.hypot(dx,dz);
    if(dist<=arrive){u.vx=u.vz=0;return true;}
    let vx=dx/dist,vz=dz/dist,slowK=1;
    // (v26.27) look ahead: a ground unit steers round friends and foes in its way (and eases off behind a slower one) instead of driving through them
    if(!u.def.air&&!u.def.naval&&!u.def.static&&!u.emerge&&dist>arrive+.8&&(u.v||0)>.2){const L=BALANCE.lots,look=u.def.rad+L.look+(u.v||0)*.45;let ax=0,az=0;
      query(u.x,u.z,look+1.6,(o,d2)=>{if(o===u||!o.alive||o.emerge||isAir(o)||o.def.naval||o.deck||u.deck)return;const rx=o.x-u.x,rz=o.z-u.z,al=rx*vx+rz*vz;if(al<=0||al>look)return;
        const lat=rx*-vz+rz*vx,need=u.def.rad+o.def.rad+(u.def.armor==='inf'&&o.def.armor==='inf'?.25:.55);if(Math.abs(lat)>=need)return;
        const w=(1-al/look)*(1-Math.abs(lat)/need),side=Math.abs(lat)>.05?-Math.sign(lat):(u.id<o.id?1:-1);ax+=-vz*side*w*1.6;az+=vx*side*w*1.6;
        const ov=o.v||0,same=(o.vx||0)*vx+(o.vz||0)*vz;if(al<need+.6&&Math.abs(lat)<need*.7)slowK=Math.min(slowK,same>.2?Math.max(.3,same/Math.max(.1,u.v)):.45);});
      if(ax||az){const bx=vx+ax,bz=vz+az,bl=Math.hypot(bx,bz)||1;vx=bx/bl;vz=bz/bl;}}
    const M=moveClass(u),want=Math.atan2(vz,vx);
    // heading: tracked and wheeled vehicles turn at their own rate, and back up to a spot close behind them instead of turning round;
    // helicopters strafe (face their target while flying any way); infantry turn almost at once
    let face=want,rev=false;
    if(M.rev&&dist<M.revDist&&!(u.formId!=null&&u.capV)&&Math.abs(angDf(want,u.ang))>2.2){rev=true;face=want+Math.PI;}
    if(M.strafe&&u.target&&u.target.alive)face=Math.atan2(u.target.z-u.z,u.target.x-u.x);
    const turn=M.turn*dt,dA=angDf(face,u.ang);u.ang+=Math.max(-turn,Math.min(turn,dA));
    // speed: accelerate toward the top speed (lower in reverse, while still turning, and when braking to arrive)
    const top=(u.capV?Math.min(u.def.speed,u.capV):u.def.speed)*(rev?M.rev:1)*(u.walk&&M.walkK?M.walkK:1)*(u.sub?BALANCE.swim.speedK:1)*(crLive&&!u.def.air&&!u.def.naval?1-(1-(u.def.armor==='inf'?CRB.slowInf:CRB.slowVeh))*crIn(u.x,u.z):1);   // (v26.3) slower through a crater
    const facing=M.align&&!M.strafe?Math.max(0,1-M.align*(1-Math.cos(Math.min(Math.PI,Math.abs(angDf(face,u.ang)))))):1;
    const brake=Math.sqrt(2*M.dec*Math.max(0,dist-arrive*.5))+.4;
    const goal=Math.min(top*facing*slowK,brake);u.v=u.v==null?0:u.v;
    u.v=u.v<goal?Math.min(goal,u.v+M.acc*dt):Math.max(goal,u.v-M.dec*dt);
    const sp=u.v*dt,m=Math.min(sp,dist),ox=u.x,oz=u.z;
    if(CRU&&trkM(M)&&u.v>.5)crushAt(u);   // (v26.7) flattening crates, fences and bales on the way
    let mx=vx,mz=vz;const trk=M===MVC.light||M===MVC.tank||M===MVC.mtank||M===MVC.heavy;
    if(trk){mx=Math.cos(u.ang)*(rev?-1:1);mz=Math.sin(u.ang)*(rev?-1:1);}   // (v25.47) tracks and wheels: a ground vehicle only ever moves along its hull axis (forward, or straight back in reverse), never sideways
    else if(M.heading&&dist>4){const k=M.heading*Math.min(1,(dist-4)/8),bx=vx*(1-k)+Math.cos(u.ang)*k,bz=vz*(1-k)+Math.sin(u.ang)*k,bl=Math.hypot(bx,bz)||1;mx=bx/bl;mz=bz/bl;}   // a heavy ship goes where it points
    let nx=u.x+mx*m,nz=u.z+mz*m;
    const gr=gridOf(u);
    if(!u.def.air&&!passable(u.x,u.z,gr)){const e=snapPassable(u.x,u.z,gr),ex=e.x-u.x,ez=e.z-u.z,el=Math.hypot(ex,ez)||1;   // stuck inside a wall: step back out the nearest way
      u.x+=ex/el*Math.min(el,sp);u.z+=ez/el*Math.min(el,sp);return false;}
    const sr=u.def.air?0:solidR(u),inS=!u.def.air&&solidAt(u.x,u.z,sr),ok=(x2,z2)=>passable(x2,z2,gr)&&(inS||!solidAt(x2,z2,sr));   // (v26.27) building bodies are solid to the corner
    if(u.def.air){u.x=nx;u.z=nz;clampWorld(u);}
    else if(ok(nx,nz)){u.x=nx;u.z=nz;}
    else if(ok(u.x+mx*m,u.z)){u.x+=mx*m;}
    else if(ok(u.x,u.z+mz*m)){u.z+=mz*m;}
    else{for(const da of [.785,-.785,1.571,-1.571]){const sd=((u.id&1)?-da:da),c=Math.cos(sd),s2=Math.sin(sd),qx=mx*c-mz*s2,qz=mx*s2+mz*c;if(ok(u.x+qx*m*.7,u.z+qz*m*.7)){u.x+=qx*m*.7;u.z+=qz*m*.7;break;}}}   // (v26.42) slide along a building's side instead of stopping dead
    if(!u.def.air&&sp>.02){const got=Math.hypot(u.x-ox,u.z-oz);u.stk=got<sp*.15?(u.stk||0)+dt:0;if(u.stk>1.2){u.stk=0;u.cpath=null;u.repathT=0;if(u.path)u.needRepath=true;}}   // stuck against something: plan a new way round
    u.vx=(u.x-ox)/dt;u.vz=(u.z-oz)/dt;u.rev=rev;   // velocity: gunners lead with it, the renderer banks and pitches with it
    return Math.hypot(x-u.x,z-u.z)<=arrive;
  }
  // chase / go toward a point using cached sub-path
  function goToward(u,x,z,dt,arrive){
    u.repathT-=dt;
    if(!u.cpath||u.repathT<=0||Math.hypot(u.cgx-x,u.cgz-z)>4){
      if(isAir(u)||los(u.x,u.z,x,z,gridOf(u)))u.cpath=[{x,z}];
      else if(pathBudget>0){pathBudget--;u.cpath=findPath(u.x,u.z,x,z,gridOf(u))||[{x,z}];}
      else u.cpath=u.cpath||[{x,z}];
      u.cpi=0;u.cgx=x;u.cgz=z;u.repathT=1+rnd()*.6;
    }
    const wp=u.cpath[Math.min(u.cpi,u.cpath.length-1)];
    const last=u.cpi>=u.cpath.length-1;
    if(stepToward(u,wp.x,wp.z,dt,last?arrive:1.2)){if(last)return true;u.cpi++;}
    return false;
  }
  function followPath(u,dt){
    if(u.needRepath&&isAir(u)&&u.dest){u.path=[u.dest];u.pi=0;u.needRepath=false;}
    if(u.needRepath&&u.dest&&pathBudget>0){pathBudget--;u.path=findPath(u.x,u.z,u.dest.x,u.dest.z,gridOf(u));u.pi=0;u.needRepath=false;}
    if(!u.path||u.pi>=u.path.length){setIdle(u);return;}
    const wp=u.path[u.pi],last=u.pi===u.path.length-1;
    // a wall (or a gate that has closed) between us and the next waypoint: find a new way round instead of sliding along it
    u.losT=(u.losT||0)-dt;if(u.losT<=0){u.losT=.5+rnd()*.3;if(!isAir(u)&&u.dest&&!los(u.x,u.z,wp.x,wp.z,gridOf(u))){u.needRepath=true;}}
    if(stepToward(u,wp.x,wp.z,dt,last?.5:1.4)){u.pi++;if(u.pi>=u.path.length)setIdle(u);}
    // stuck detection
    u.stuckT+=dt;
    if(u.stuckT>1.5){
      if(Math.hypot(u.x-u.lx,u.z-u.lz)<.6&&!moveClass(u).noStuck){if(last)setIdle(u);else{u.needRepath=true;}}
      u.stuckT=0;u.lx=u.x;u.lz=u.z;
    }
  }
  const RET=BALANCE.retaliate;
  function leashOK(u,t){
    if(u.forced)return true;
    if(u.mode==='amove')return true;
    const ret=t===u.lastHitBy&&G.time-u.lastHitT<RET.memory;   // hunting whoever just shot us: longer leash
    if(u.garrison!==null){const z=G.zones[u.garrison];return Math.hypot(t.x-z.x,t.z-z.z)<z.r+(ret?RET.garrisonLeash:RET.garrisonPad);}
    if(u.mode==='idle')return Math.hypot(t.x-u.ax,t.z-u.az)<(ret?RET.leash:RET.idleLeash);
    return false;
  }
  // can u usefully go after the unit that shot it?
  function retaliationTarget(u){
    const a=u.lastHitBy;
    if(!a||!a.alive||G.time-u.lastHitT>RET.memory||!hostile(a.f,u.f)||a.landed||a.def.plane)return null;
    if(hurtShare(u.def,a)<.1||u.def.static)return null;
    if(a.def.naval&&!u.def.naval&&!isAir(u)&&!passable(a.x,a.z)&&u.def.range<RET.boatReach)return null;   // short-range troops can't reach boats offshore
    return a;
  }
  // ============ AIRCRAFT ============
  // Planes always move forward and turn at a limited rate, so attacks become passes: in, fire, overshoot, loop back.
  function steer(u,x,z,dt){const want=Math.atan2(z-u.z,x-u.x);let d=want-u.ang;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;
    const lim=u.def.turn*dt,turn=Math.max(-lim,Math.min(lim,d));u.ang+=turn;u.bank=(u.bank||0)*.85+(turn/dt/u.def.turn)*.15;return Math.abs(d);}
  function fly(u,dt){const sp=u.def.speed*(u.spdK||1);u.spdK=1;u.x+=Math.cos(u.ang)*sp*dt;u.z+=Math.sin(u.ang)*sp*dt;clampWorld(u);}   // spdK: this tick's throttle (formations)
  function homeOK(u){const z=u.homeZone;return !!(z&&z.owner===u.f&&z.type==='airbase');}
  // planes based at an airbase, and how many it can hold (its own apron plus each hangar)
  function planesAt(z){let n=0;for(const u of G.units)if(u.alive&&u.def.plane&&u.homeZone===z)n++;return n;}
  function planeCap(z){if(z.type!=='airbase')return 0;let n=ZTYPES.airbase.planes;
    for(const p of z.plots)if(p.fac&&p.fac.type==='hangar'&&p.fac.state==='ready')n+=p.fac.level>1?FACILITIES.hangar.planesUpgraded:FACILITIES.hangar.planes;return n;}
  // home lost: fly to the nearest friendly airbase, preferring one with room
  function rehome(u){let best=null,bd=1e9;
    for(const z of G.zones){if(z.owner!==u.f||z.type!=='airbase')continue;
      const d=Math.hypot(z.x-u.x,z.z-u.z)*(planesAt(z)<planeCap(z)?1:3);if(d<bd){bd=d;best=z;}}
    if(best){u.homeZone=best;u.strandT=0;return true;}return false;}
  function freeTerminal(z){return z.air?z.air.terms.findIndex(t=>!t.u&&!t.off):-1;}
  function releaseTerminal(u){const z=u.homeZone;if(u.term!=null&&z&&z.air&&z.air.terms[u.term]&&z.air.terms[u.term].u===u)z.air.terms[u.term].u=null;u.term=null;}
  // terminals held by planes that died or left are freed
  function airbaseUpkeep(){for(const z of G.zones)if(z.air)for(let k=0;k<z.air.terms.length;k++){const t=z.air.terms[k];
    if(t.u&&(!t.u.alive||t.u.homeZone!==z||t.u.term!==k))t.u=null;}}
  // move along the ground at taxi speed; true on arrival
  function taxiTo(u,x,z,dt,sp){const dx=x-u.x,dz=z-u.z,d=Math.hypot(dx,dz),m=Math.min(d,(sp||AIR.taxi)*dt);
    if(d>.01){u.x+=dx/d*m;u.z+=dz/d*m;u.ang=angLerp(u.ang,Math.atan2(dz,dx),dt*4);}u.bank=0;return d-m<.3;}
  // enemy aircraft this army knows about: in sight, or on its radar (radar tracks aircraft out to AIR.radarAir x its ground range)
  function onAirRadar(f,x,z){for(const r of radarsOf(f)){const R=r.r*AIR.radarAir;if((x-r.x)*(x-r.x)+(z-r.z)*(z-r.z)<=R*R)return true;}return false;}
  const airborneHostiles=(f)=>G.units.filter(o=>o.alive&&isAir(o)&&!o.landed&&hostile(o.f,f)&&(sees(f,o.x,o.z)||onAirRadar(f,o.x,o.z)));
  // early warning: new enemy aircraft in radar cover are reported (the screen sounds the alarm and pings where they are)
  // (v25.96) the Zeppelin's fall, in the sim so every screen agrees where and when it lands and what it hits
  function zepDown(u){if(G.carrierMode||u.onDeck)return;const Z=BALANCE.zepCrash,B=Z.bank,v=B[((u.id%B.length)+B.length)%B.length],c=Math.cos(u.ang),s=Math.sin(u.ang);
    (G.zepDown=G.zepDown||[]).push({x:u.x+c*v.fwd-s*v.side,z:u.z+s*v.fwd+c*v.side,ang:u.ang+v.yaw,t:G.time+v.T,f:u.f});}   // (v25.97) the same pick as the screen's
  function zepDownTick(){const L=G.zepDown;if(!L||!L.length)return;
    for(let i=L.length-1;i>=0;i--){const c=L[i];if(G.time<c.t)continue;L.splice(i,1);if(heightAt(c.x,c.z)<=0)continue;
      const Z=BALANCE.zepCrash,ca=Math.cos(c.ang),sa=Math.sin(c.ang);
      query(c.x,c.z,Z.rx,(o,d2)=>{if(isAir(o)&&!o.landed)return;const dx=o.x-c.x,dz=o.z-c.z,e=Math.hypot((dx*ca+dz*sa)/Z.rx,(-dx*sa+dz*ca)/Z.rz);if(e>1)return;
        damage(o,Z.dmg*(1-(1-Z.minK)*e),null,null,null,null,null);});
      propHit(c.x,c.z,Z.rz,Z.dmg*3);cityHit(c.x,c.z,Z.rz,Z.dmg*3);
      {const ca=Math.cos(c.ang),sa=Math.sin(c.ang),hl=Z.rx*.3;craterAt(c.x,c.z,CRB.zep);for(const k of [-1,1])craterAt(c.x+ca*hl*k,c.z+sa*hl*k,CRB.zepEnd);treeBlast(c.x,c.z,Z.rz);}}}
  function airWarnTick(){for(const fac of F){if(!fac.player||fac.out)continue;const w=fac.airWarn=fac.airWarn||{},fresh=[];
    const wide=radarsOf(fac.id).some(r=>!r.hq);   // (v25.17) any Radar Station warns of air raids anywhere on the map
    for(const o of G.units){if(!o.alive||!isAir(o)||o.landed||!hostile(o.f,fac.id)||!(wide||onAirRadar(fac.id,o.x,o.z)))continue;
      const was=w[o.id];w[o.id]=G.time;if(was!=null&&G.time-was<AIR.warnRepeat)continue;fresh.push(o);}
    if(fresh.length&&G.time-(fac.airWarnT==null?-1e9:fac.airWarnT)>AIR.warnGap){fac.airWarnT=G.time;let cx=0,cz=0;for(const o of fresh){cx+=o.x;cz+=o.z;}
      emit('airWarn',fac.id,{x:cx/fresh.length,z:cz/fresh.length,n:fresh.length,heavy:fresh.filter(o=>o.def.armor==='hair'||o.def.armor==='ship').length});}}}
  function nearFriendlyZone(f,x,z,r){return G.zones.some(q=>q.owner!==null&&allied(q.owner,f)&&Math.hypot(q.x-x,q.z-z)<q.r+r);}
  function frontZone(f){ // friendly zone closest to any hostile zone
    let best=null,bd=1e9;for(const a of G.zones){if(a.owner===null||!allied(a.owner,f))continue;
      for(const b of G.zones){if(b.owner===null||!hostile(b.owner,f))continue;const d=Math.hypot(a.x-b.x,a.z-b.z);if(d<bd){bd=d;best=a;}}}
    return best;}
  function pickAirTarget(u,x,z,r){let best=null,bs=1e9;
    for(const o of airborneHostiles(u.f)){const d=Math.hypot(o.x-x,o.z-z);if(d>r)continue;const s=d*(o.def.armor==='hair'?.3:1);if(s<bs){bs=s;best=o;}}return best;}
  // close air support only works where friendly troops are: target must sit near a friendly ground unit
  function casTarget(u,x,z,r,force){let best=null,bd=1e9;
    for(const o of G.units){if(!o.alive||!hostile(o.f,u.f)||isAir(o)||o.def.covert||!sees(u.f,o.x,o.z))continue;
      const d=Math.hypot(o.x-x,o.z-z);if(d>r)continue;const sc=d*(o.def.armor==='inf'?AIR.casInfPref:1);if(sc>=bd)continue;   // troops first
      let near=false;query(o.x,o.z,u.def.support,q=>{if(!near&&allied(q.f,u.f)&&!isAir(q)&&!q.def.static)near=true;});
      if(near||u.manual||force){bd=sc;best=o;}}
    return best;}
  // an attack order big enough to call in close air support
  function casCall(f,n,target,x,z){if(n<AIR.casCallMin)return;const l=G.casCalls[f]=(G.casCalls[f]||[]).filter(c=>G.time-c.t<AIR.casCallLife);l.push({n,target:target||null,x,z,t:G.time});}
  // where your ground forces are fighting: groups of units shot at or shooting lately, biggest first
  function fights(f){const out=[],R=AIR.casCluster;
    for(const q of G.units){if(!q.alive||!allied(q.f,f)||isAir(q)||q.def.static||q.def.builder)continue;if(G.time-(q.hitT==null?-1e9:q.hitT)>AIR.casAlert&&G.time-(q.shotT==null?-1e9:q.shotT)>AIR.casAlert)continue;
      const c=out.find(c=>Math.abs(c.x-q.x)<R&&Math.abs(c.z-q.z)<R);if(c){c.sx+=q.x;c.sz+=q.z;c.n++;c.x=c.sx/c.n;c.z=c.sz/c.n;}else out.push({x:q.x,z:q.z,sx:q.x,sz:q.z,n:1});}
    return out.sort((a,b)=>b.n-a.n);}
  function autoMission(u){
    const d=u.def;
    if(u.type==='intc'){
      const Z=u.homeZone;if(Z&&Z.scrT>G.time&&Z.scrTgt&&Z.scrTgt.alive&&!u.carrier){u.scrT=G.time+60;const o=Z.scrTgt;return {type:'intercept',target:o,x:o.x,z:o.z};}
      let best=null,bs=1e18;
      for(const o of airborneHostiles(u.f)){if(!(nearFriendlyZone(u.f,o.x,o.z,d.patrol)||onAirRadar(u.f,o.x,o.z)))continue;
        const s=Math.hypot(o.x-u.x,o.z-u.z)*(o.def.armor==='hair'||o.def.armor==='ship'?AIR.heavyNear:1);if(s<bs){bs=s;best=o;}}
      if(best)return {type:'intercept',target:best,x:best.x,z:best.z};
      const fz=frontZone(u.f);return fz?{type:'patrol',x:fz.x,z:fz.z}:null;
    }
    if(u.type==='cas'){
      const calls=(G.casCalls[u.f]||[]).filter(c=>G.time-c.t<AIR.casCallLife&&(!c.target||c.target.alive));G.casCalls[u.f]=calls;
      for(const c of calls.slice().sort((a,b)=>b.n-a.n)){   // your big attack orders first, biggest first
        const t=c.target&&c.target.alive&&!isAir(c.target)&&sees(u.f,c.target.x,c.target.z)?c.target:casTarget(u,c.x,c.z,d.support+AIR.casSearchPad,true);
        if(t)return {type:'cas',target:t,x:t.x,z:t.z};}
      for(const fg of fights(u.f)){const t=casTarget(u,fg.x,fg.z,d.support);if(t)return {type:'cas',target:t,x:fg.x,z:fg.z};}   // then the biggest fights
      return null;
    }
    if(u.type==='bomb'||u.type==='pbomb'){
      let best=null,bd=1e9;
      for(const z of G.zones){if(z.owner===null||!hostile(z.owner,u.f))continue;
        if(!z.plots.some(p=>p.fac&&p.fac.state==='ready'&&knowsPlot(u.f,p))&&z.type!=='airbase')continue;
        const d0=Math.hypot(z.x-u.x,z.z-u.z)/(z.type==='airbase'?AIR.bomberAirbasePref:1);if(d0<bd){bd=d0;best=z;}}
      if(!best)return null;
      if(best.air)return {type:'bomb',x:best.x+best.air.nx*2,z:best.z+best.air.nz*2,zone:best.id};   // the terminal apron
      const pts=best.plots.filter(p=>p.fac&&p.fac.state==='ready'&&knowsPlot(u.f,p));let cx=0,cz=0;for(const p of pts){cx+=p.x;cz+=p.z;}
      return {type:'bomb',x:cx/pts.length,z:cz/pts.length,zone:best.id};
    }
    return null;
  }
  function missionFromOrder(u,o){
    if(u.type==='dropship'){const S=o.target&&o.target.ship?o.target.ship:shipAt(o.target?o.target.x:o.x,o.target?o.target.z:o.z,30);
      if(!S||!S.alive||!hostile(S.players[0],u.f))return null;return boardMission(u,S,o.target||o);}
    if(u.type==='intc')return o.target?{type:'intercept',target:o.target,x:o.target.x,z:o.target.z,manual:true}:{type:'patrol',x:o.x,z:o.z,manual:true};
    if(u.type==='cas')return o.target?{type:'cas',target:o.target,x:o.target.x,z:o.target.z,manual:true}:{type:'cas',target:null,x:o.x,z:o.z,manual:true};
    let tx=o.target?o.target.x:o.x,tz=o.target?o.target.z:o.z;
    if(o.slot){const dx=tx-u.x,dz=tz-u.z,L=Math.hypot(dx,dz)||1;tx+=-dz/L*o.slot*AIR.raidSpacing;tz+=dx/L*o.slot*AIR.raidSpacing;}   // its own lane of the carpet
    return {type:'bomb',x:tx,z:tz,manual:true,target:u.def.guided&&o.target&&!isAir(o.target)?o.target:null};
  }
  function rtb(u,why){if(u.pstate!=='rtb'){u.rtbWhy=why||null;u.rtbAt=G.time;}u.pstate='rtb';u.target=null;}   // (26.72) why: shown on its card and over it
  const rtbWhy=(u,d,fuel,brk)=>u.sortieT>fuel?'low on fuel':u.hp<u.maxHp*brk?'badly damaged':u.ammo<=0?(d.weapon==='bomb'?'bombs dropped':d.carry?'troops delivered':'out of ammo'):'no mission';
  // bombers ready at an airbase (rearmed, on the ground, on automatic)
  function raidPool(f,z){return G.units.filter(o=>o.alive&&o.type==='bomb'&&o.f===f&&o.homeZone===z&&!o.carrier&&!o.manual&&o.pstate==='ground'&&!(o.rearmT>0));}
  // once raid-size bombers are ready they all launch at one target, each with its own lane, and form up over the base before going in
  function raidLaunch(u,z){const n=Math.min(AIR.raidMax,z.raidSize||1),pool=raidPool(u.f,z);if(pool.length<n)return null;
    const base=autoMission(u);if(!base)return null;
    const team=[u,...pool.filter(o=>o!==u)].slice(0,n),wid=G.wingSeq=(G.wingSeq||0)+1,dx=base.x-z.x,dz=base.z-z.z,L=Math.hypot(dx,dz)||1,px=-dz/L,pz=dx/L;
    G.wings[wid]={ids:team.map(o=>o.id),go:false,rx:z.x+dx/L*30,rz:z.z+dz/L*30};
    let mine=null;team.forEach((o,k)=>{const off=(k-(n-1)/2)*AIR.raidSpacing,m={type:'bomb',x:base.x+px*off,z:base.z+pz*off,zone:base.zone,wing:wid};
      if(o===u){mine=m;return;}o.mission=m;o.pstate='taxiOut';o.wps=null;releaseTerminal(o);});
    const tz=base.zone!=null?G.zones[base.zone]:null;emit('raidOut',u.f,{from:z,to:tz,n});
    return mine;}
  // a raid waits over the base until every bomber in it is airborne
  function wingWait(u,m,dt){const W=G.wings[m.wing];if(!W||W.go)return false;
    const ms=W.ids.map(id=>G.units.find(o=>o.id===id)).filter(o=>o&&o.alive);
    if(ms.every(o=>o.pstate==='out'||o.pstate==='rtb')){W.go=true;for(const o of ms)o.sortieT=0;return false;}
    const a=Math.atan2(u.z-W.rz,u.x-W.rx)+.6;steer(u,W.rx+Math.cos(a)*AIR.raidOrbit,W.rz+Math.sin(a)*AIR.raidOrbit,dt);fly(u,dt);return true;}
  const AIRBORNE=new Set(['out','rtb','hold']);
  // the gun run: a straight line of impacts walked through the target, then pull out and come round again
  const GR=BALANCE.gunRun;
  function startGunRun(u,t){const h=Math.atan2(t.z-u.z,t.x-u.x),c=Math.cos(h),s=Math.sin(h),lx=t.x+(t.vx||0)*GR.lead,lz=t.z+(t.vz||0)*GR.lead;
    u.gun={t:0,n:0,ax:lx-c*GR.len/2,az:lz-s*GR.len/2,bx:lx+c*GR.len/2,bz:lz+s*GR.len/2,h};emit('gunRun',u,u.gun);}
  function gunRunTick(u,dt){const g=u.gun,d=u.def;g.t+=dt;steer(u,g.bx+Math.cos(g.h)*20,g.bz+Math.sin(g.h)*20,dt);fly(u,dt);
    const due=Math.min(GR.rounds,Math.floor(g.t/GR.time*GR.rounds)+1);
    for(;g.n<due;g.n++){const k=g.n/(GR.rounds-1),ex=g.ax+(g.bx-g.ax)*k+(rnd()-.5)*2*GR.jitter,ez=g.az+(g.bz-g.az)*k+(rnd()-.5)*2*GR.jitter,ey=heightAt(ex,ez);
      const sy=unitY(u)-.3,T=Math.max(.05,Math.hypot(ex-u.x,ez-u.z,sy-ey)/VS.cas.speed);
      const p={sx:u.x+Math.cos(u.ang)*1.5,sz:u.z+Math.sin(u.ang)*1.5,sy,ex,ez,ey,t:0,T,wpn:'cas',dmg:d.dmg*vDmg(u),splash:d.splash,f:u.f,src:u,tgt:null,homing:false,air:false,gun:true};
      G.projectiles.push(p);u.shotT=G.time;emit('shot',u,p);}
    if(g.t>=GR.time){u.gun=null;u.ammo--;u.egressT=AIR.casEgress;u.passes=(u.passes||0)+1;}}
  function runMission(u,dt){
    const d=u.def,m=u.mission;
    if(m.type==='patrol'||m.type==='intercept'){
      let t=m.target&&m.target.alive&&!m.target.landed?m.target:null;
      if(!t){t=pickAirTarget(u,u.x,u.z,d.patrol)||(m.type==='patrol'?pickAirTarget(u,m.x,m.z,d.patrol):null);m.target=t;}
      if(!t&&m.type==='intercept'){if(m.manual){rtb(u,'no enemy aircraft left');return;}m.type='patrol';const fz=frontZone(u.f);if(fz){m.x=fz.x;m.z=fz.z;}}
      if(t){u.target=t;const lead=AIR.lead;const ad=steer(u,t.x+Math.cos(t.ang)*t.def.speed*lead,t.z+Math.sin(t.ang)*t.def.speed*lead,dt);fly(u,dt);
        const dist=Math.hypot(t.x-u.x,t.z-u.z);
        if(dist<d.range&&ad<AIR.fireCone&&u.cd<=0&&u.ammo>0){fire(u,t,dist);u.ammo--;u.cd=d.rof*vRof(u);}
      }else{u.target=null;const a=Math.atan2(u.z-m.z,u.x-m.x)+.7;steer(u,m.x+Math.cos(a)*AIR.patrolOrbit,m.z+Math.sin(a)*AIR.patrolOrbit,dt);fly(u,dt);
        if(m.manual&&u.sortieT>d.sortie*AIR.manualPatrol)rtb(u,'low on fuel');}
      return;
    }
    if(m.type==='cas'){
      let t=m.target&&m.target.alive?m.target:null;
      if(!t){t=casTarget(u,m.x,m.z,d.support+AIR.casSearchPad);m.target=t;if(!t){rtb(u,'no targets found');return;}}
      u.target=t;const dist=Math.hypot(t.x-u.x,t.z-u.z);
      if(u.gun){gunRunTick(u,dt);return;}                     // holding the line while the gun fires
      if(u.egressT>0){u.egressT-=dt;fly(u,dt);return;}           // pull out after a pass, then come around
      const ad=steer(u,t.x,t.z,dt);fly(u,dt);
      if(dist<GR.open&&ad<GR.cone&&u.ammo>0){startGunRun(u,t);u.inPass=true;}
      else if(u.inPass&&dist>GR.open*1.4){u.inPass=false;}
      if(u.ammo<=0&&!u.gun)rtb(u,'out of ammo');
      return;
    }
    if(m.type==='bomb'){
      if(m.wing!=null&&wingWait(u,m,dt))return;   // forming up
      const dist=Math.hypot(m.x-u.x,m.z-u.z);
      if(u.dropping){fly(u,dt);if(u.cd<=0&&u.ammo>0){dropBomb(u);u.ammo--;u.cd=d.rof*vRof(u);}if(u.ammo<=0)rtb(u,'bombs dropped');return;}
      const ad=steer(u,m.x,m.z,dt);fly(u,dt);
      // start the run a little before the target so the bomb line straddles it
      if(dist<d.ammo*d.rof*d.speed*.5+4&&ad<.35){u.dropping=true;u.cd=0;
        const z=m.zone!=null?G.zones[m.zone]:G.zones.find(q=>Math.hypot(q.x-m.x,q.z-m.z)<q.r+20);
        if(z&&z.owner!==null&&hostile(z.owner,u.f))emit('raid',u,u,z);}
      return;
    }
  }
  function dropBomb(u){
    const T=1.1;let ex=u.x+Math.cos(u.ang)*u.def.speed*T*.6,ez=u.z+Math.sin(u.ang)*u.def.speed*T*.6;
    if(u.def.guided){const m=u.mission,R=u.def.guideR;let tg=m&&m.target&&m.target.alive&&!isAir(m.target)?m.target:null;   // a guided bomb steers onto its target
      if(tg&&Math.hypot(tg.x-ex,tg.z-ez)>R)tg=null;
      if(!tg){let bd=R*R;query(ex,ez,R,(o,d2)=>{if(d2<bd&&hostile(o.f,u.f)&&!isAir(o)&&!o.onDeck&&canHurt(u.def,o)){bd=d2;tg=o;}});}
      if(tg){ex=tg.x;ez=tg.z;}}
    const p={sx:u.x,sz:u.z,sy:unitY(u)-1,ex,ez,ey:surfY(ex,ez),t:0,T,wpn:'bomb',dmg:u.def.dmg*vDmg(u),splash:u.def.splash,f:u.f,tgt:null,src:u};
    G.projectiles.push(p);emit('shot',u,p);
  }
  // Airbase cycle: ground (rearm at a terminal, or parked by its hangar) -> taxiOut -> takeoff -> out (mission) -> rtb
  //  -> hold (circling while every terminal is taken) -> final -> landing -> taxiIn -> ground.
  const ON_GROUND=new Set(['ground','taxiOut','takeoff','landing','taxiIn']);
  function twS(A,x,z){return (x-A.tx)*A.ux+(z-A.tz)*A.uz;}
  function twPoint(A,s){s=Math.max(-A.L/2,Math.min(A.L/2,s));return {x:A.tx+A.ux*s,z:A.tz+A.uz*s};}
  // a plane behind the terminal (built at a hangar plot) first rolls round the end of the terminal onto the apron
  function aroundTerminal(A,x,z){const q=(x-A.cx)*A.nx+(z-A.cz)*A.nz;if(q<14)return [];
    const s=(x-A.cx)*A.ux+(z-A.cz)*A.uz,side=(s<0?-1:1)*13.2,P=(ss,qq)=>({x:A.cx+A.ux*ss+A.nx*qq,z:A.cz+A.uz*ss+A.nz*qq});
    return [P(side,Math.min(q,21)),P(side,9)];}
  function followWps(u,dt,sp){if(!u.wps||!u.wps.length)return true;const w=u.wps[0];if(taxiTo(u,w.x,w.z,dt,sp||0))u.wps.shift();return !u.wps.length;}
  function scramble(u){u.wps=null;releaseTerminal(u);u.pstate='rtb';u.landed=false;u.altK=u.altK||0;u.mission=null;u.dropping=false;}
  function updatePlane(u,dt){
    if(u.carrier){carrierPlane(u,dt);return;}
    const d=u.def;u.cd-=dt;
    if(!homeOK(u)){
      // home captured: planes on the ground get airborne and head for another airbase; with none left they are lost soon
      if(ON_GROUND.has(u.pstate)||u.pstate==='final'){const had=u.homeZone;rehome(u);if(u.homeZone===had)u.homeZone=null;scramble(u);}
      else if(u.homeZone&&u.homeZone.owner!==u.f)u.homeZone=null;
    }
    const z=u.homeZone,A=z&&z.air;
    if(u.pstate==='ground'){
      u.landed=true;u.altK=0;
      if(u.rearmT>0&&u.type==='intc'&&!u.manual&&z&&z.scrT>G.time){u.rearmT=0;u.ammo=d.ammo;u.hp=Math.max(u.hp,u.maxHp*AIR.scramblePatch);}   // scramble: patch up, rearm, go
      if(u.rearmT>0){u.rearmT-=dt;u.hp=Math.min(u.maxHp,u.hp+u.repairRate*dt);if(u.rearmT<=0){u.ammo=d.ammo;u.hp=u.maxHp;}return;}
      let m=null;
      if(u.manual){if(u.order){m=missionFromOrder(u,u.order);u.order=null;}}
      else if(u.type==='bomb'&&z&&(z.raidSize||1)>1){m=raidLaunch(u,z);if(!m)return;}   // massing for a raid
      else m=autoMission(u);
      if(m){u.mission=m;u.pstate='taxiOut';u.wps=null;releaseTerminal(u);if(u.inHangar!=null){const hp=plotOf(z,u.inHangar);u.inHangar=null;if(hp)emit('hangarDoor',hp,u);}}   // the hangar door rolls up as it taxis out
      return;
    }
    if(u.pstate==='taxiOut'){u.landed=true;   // onto the taxiway, along it to the runway end, then onto the threshold
      if(!u.wps){const pre=aroundTerminal(A,u.x,u.z),from=pre.length?pre[pre.length-1]:u;u.wps=[...pre,twPoint(A,twS(A,from.x,from.z)),twPoint(A,-A.L/2),{x:A.a.x,z:A.a.z}];}
      const scr=u.scrT>G.time;   // a scramble has priority on the runway
      if(followWps(u,dt,scr?AIR.taxi*AIR.scrambleTaxi:0)&&(scr||A.rwyT<=G.time)){A.rwyT=Math.max(A.rwyT,G.time+(scr?AIR.scrambleRwy:AIR.runwayHold));u.pstate='takeoff';u.ang=A.ang;u.v=AIR.taxi;u.roll=0;u.wps=null;}
      return;}
    if(u.pstate==='takeoff'){u.landed=true;
      const acc=(d.speed*d.speed-AIR.taxi*AIR.taxi)/(2*A.L*.8)*(u.scrT>G.time?AIR.scrambleAcc:1);u.v=Math.min(d.speed,u.v+acc*dt);u.roll+=u.v*dt;
      u.x=A.a.x+A.ux*u.roll;u.z=A.a.z+A.uz*u.roll;u.ang=A.ang;u.altK=Math.max(0,(u.roll-A.L*.6)/(A.L*.4))*.15;
      if(u.roll>=A.L){u.pstate='out';u.landed=false;u.rtbWhy=null;u.sortieT=0;u.dropping=false;u.inPass=false;u.egressT=0;}
      return;}
    if(u.pstate==='landing'){u.landed=true;
      const dec=(Math.pow(d.speed*AIR.finalSpeed,2)-AIR.taxi*AIR.taxi)/(2*A.L*.85);u.v=Math.max(AIR.taxi,u.v-dec*dt);u.roll+=u.v*dt;
      u.x=A.a.x+A.ux*Math.min(u.roll,A.L);u.z=A.a.z+A.uz*Math.min(u.roll,A.L);u.ang=A.ang;u.altK=0;
      if(u.v<=AIR.taxi||u.roll>=A.L){u.pstate='taxiIn';u.wps=null;}
      return;}
    if(u.pstate==='taxiIn'){u.landed=true;const t=A.terms[u.term];   // off the runway at the nearest link, along the taxiway, into the stand
      if(!u.wps)u.wps=[twPoint(A,twS(A,u.x,u.z)),twPoint(A,twS(A,t.x,t.z)),{x:t.x,z:t.z}];
      if(followWps(u,dt)){u.wps=null;u.pstate='ground';u.ao=0;u.vy=0;u.reatk=false;u.ang=A.ang+Math.PI/2;u.mission=null;u.target=null;u.dropping=false;
        u.rearmT=u.rearmMax=d.rearm+(1-u.hp/u.maxHp)*d.rearm;u.repairRate=(u.maxHp-u.hp)/Math.max(1,u.rearmT);}
      return;}
    // airborne
    u.landed=false;if(u.altK==null||u.altK<1)u.altK=Math.min(1,(u.altK||0)+dt/AIR.climb);
    planeAlt(u,dt);
    u.sortieT+=dt;
    if(u.pstate==='out'){
      if(u.sortieT>d.sortie||u.hp<u.maxHp*AIR.breakOff||u.ammo<=0)rtb(u,rtbWhy(u,d,d.sortie,AIR.breakOff));   // fuel, damage (breaks off) or ammo
      else runMission(u,dt);
    }
    if(u.pstate==='rtb'||u.pstate==='hold'){
      if(!homeOK(u)&&!rehome(u)){   // nowhere to land: circles, then is lost
        if(u.devM&&G.devtest){Object.assign(u,{ammo:d.ammo,sortieT:0,dropping:false,inPass:false,egressT:0,strandT:0,target:null,pstate:'out',mission:Object.assign({},u.devM)});fly(u,dt);return;}   // (Devtest: spawned, no airbase of its own: rearms in the air and goes again)
        u.strandT=(u.strandT||0)+dt;steer(u,u.x+Math.cos(u.ang+1)*10,u.z+Math.sin(u.ang+1)*10,dt);fly(u,dt);
        if(u.strandT>AIR.stranded){u.alive=false;emit('death',u);}return;}
      const Z=u.homeZone,B=Z.air,fx=B.a.x-B.ux*AIR.approach,fz=B.a.z-B.uz*AIR.approach;
      if(u.pstate==='hold'){   // circle the base until a terminal and the runway are free
        const a=Math.atan2(u.z-Z.z,u.x-Z.x)+.7;steer(u,Z.x+Math.cos(a)*AIR.holdRadius,Z.z+Math.sin(a)*AIR.holdRadius,dt);fly(u,dt);
        if(freeTerminal(Z)>=0&&B.rwyT<=G.time)u.pstate='rtb';return;}
      steer(u,fx,fz,dt);fly(u,dt);
      if(Math.hypot(u.x-fx,u.z-fz)<AIR.approachR){
        const k=freeTerminal(Z);
        if(k>=0&&B.rwyT<=G.time){B.terms[k].u=u;u.term=k;B.rwyT=G.time+AIR.runwayHold+AIR.approach/(d.speed*AIR.finalSpeed);u.pstate='final';}
        else u.pstate='hold';}
      return;}
    if(u.pstate==='final'){   // straight in, descending onto the runway threshold
      const B=A,dx=B.a.x-u.x,dz=B.a.z-u.z,dist=Math.hypot(dx,dz),m=Math.min(dist,d.speed*AIR.finalSpeed*dt);
      u.ang=angLerp(u.ang,Math.atan2(dz,dx),dt*3);u.bank=0;if(dist>.01){u.x+=dx/dist*m;u.z+=dz/dist*m;}u.altK=Math.min(1,dist/AIR.approach);
      if(dist-m<1){u.pstate='landing';u.landed=true;u.v=d.speed*AIR.finalSpeed;u.roll=0;u.ang=B.ang;}
    }
  }
  // v23.93: the vertical: u.ao = height above (below) the cruise height, u.vy its rate, eased toward what the mission wants
  function planeAlt(u,dt){const FV=BALANCE.flightV,cy=G.cruiseY,m=u.mission,t=u.target&&u.target.alive?u.target:null;let want=0;
    if(u.pstate==='out'&&m){
      if(u.type==='bomb'||u.type==='pbomb'){want=FV.bombHigh;for(const z of G.zones)if(z.city&&Math.hypot(z.x-u.x,z.z-u.z)<z.r+FV.cityR)want=Math.max(want,z.y+FV.cityClear-cy);}   // above the skyline
      else if(u.type==='cas'){const dist=t?Math.hypot(t.x-u.x,t.z-u.z):1e9;
        if(u.gun)u.reatk=true;else if(u.reatk&&(u.ao||0)>FV.casHigh-2)u.reatk=false;   // after each pass it zooms back up to its perch before rolling in again
        if(t&&!isAir(t)&&(u.gun||(!u.reatk&&!(u.egressT>0)&&dist<FV.casDive))){want=Math.max(0,heightAt(t.x,t.z))+FV.casLow+Math.max(0,dist-GR.open)*.45-cy;   // the diving strafe: about a 25 degree glide onto the target
          for(const z of G.zones)if(z.city&&Math.hypot(z.x-u.x,z.z-u.z)<z.r)want=Math.max(want,z.y+FV.cityLow-cy);}   // not down among the towers
        else want=FV.casHigh+(u.egressT>0?6:0);}   // pulling up and away, then coming around high
      else if(t&&isAir(t)){const dist=Math.hypot(t.x-u.x,t.z-u.z),ty=unitY(t)-cy,side=u.id%2?1:-1;want=ty+side*FV.fightOff*Math.min(1,dist/FV.fightR)-(dist<FV.fightR?side*4:0);}}   // dive (or zoom-climb) through the target's height
    want=Math.max(want,Math.max(0,heightAt(u.x,u.z))+FV.minAGL-cy);
    const a=u.ao||0;u.vy=Math.max(-FV.dive,Math.min(FV.climb,(want-a)*1.4));u.ao=a+u.vy*dt;}
  function planeStatus(u){
    if(u.type==='bomb'&&!u.carrier){const Z=u.homeZone,n=Z&&(Z.raidSize||1);
      if(u.pstate==='ground'&&!u.manual&&!(u.rearmT>0)&&n>1)return `Massing for a raid: ${raidPool(u.f,Z).length}/${n} ready`;
      const m=u.mission,W=m&&m.wing!=null&&G.wings[m.wing];if(u.pstate==='out'&&W&&!W.go)return 'Forming up for the raid';}
    if(u.carrier){const st=G.carrierPlaneStatus(u);if(st)return st;}
    if(u.pstate==='ground'){if(u.rearmT>0)return (u.hp<u.maxHp-1?'Repairing and rearming ':'Rearming ')+Math.ceil(u.rearmT)+'s';return u.manual?'Ready: awaiting orders':'Ready';}
    if(u.pstate==='taxiOut')return u.homeZone&&u.homeZone.air&&u.homeZone.air.rwyT>G.time?'Waiting for the runway':'Taxiing out';
    if(u.pstate==='takeoff')return 'Taking off';
    if(u.pstate==='final'||u.pstate==='landing')return 'Landing';
    if(u.pstate==='taxiIn')return 'Taxiing to terminal';
    if(u.pstate==='hold')return 'Holding: terminals full'+(u.rtbWhy?' ('+u.rtbWhy+')':'');
    if(u.pstate==='rtb')return u.homeZone?'Returning to base'+(u.rtbWhy?': '+u.rtbWhy:''):'No airbase left: lost in '+Math.max(0,Math.ceil(AIR.stranded-(u.strandT||0)))+'s';
    const m=u.mission;if(!m)return 'Airborne';
    if(m.type==='patrol')return u.target?'Engaging aircraft':'On patrol';
    if(m.type==='intercept')return 'Intercepting';
    if(m.type==='cas')return u.egressT>0?'Coming around':u.inPass?'Attack pass':'Inbound to target';
    if(m.type==='bomb')return u.dropping?'Bombing run':'Inbound to target';
    return 'Airborne';
  }
  // guns on mounts of their own (the Zeppelin's): each keeps a target in its range (spread over the guns) and fires on its own cooldown
  // can this mount point at o? in range, and within its elevation limits from where it sits on the ship
  // (v25.51) Breach & Clear: a Boarding Marine squad plants a shaped charge on a building or vehicle it is fighting (within
  // reach), any armed man; it goes off after `fuse` s for `dmg`; one charge every `cd` s
  function bchargeTick(u,dt){const B=u.def.bcharge;u.bcd=(u.bcd||0)-dt;
    if(u.bBack){u.bBack.t-=dt;if(u.bBack.t<=0||stepToward(u,u.bBack.x,u.bBack.z,dt,.6))u.bBack=null;}
    if(u.bc){u.bc.t-=dt;if(u.bc.t<=0){const t=u.bc.tg;if(t&&t.alive&&Math.hypot(t.x-u.bc.x,t.z-u.bc.z)<4)damage(t,B.dmg,u.f,u.x,u.z,u,'charge');emit('bboom',u.bc.x,u.bc.z,u);u.bc=null;}return;}
    if(u.bcd>0||!u.target||!u.target.alive||(u.def.sq&&u.def.sq.armed&&!u.def.sq.armed.some(r=>sqHas(u,r))))return;const t=u.target;
    if(!(t.def.struct||t.def.static||isVeh(t))||isAir(t)||!hostile(t.f,u.f))return;
    const dd=Math.hypot(t.x-u.x,t.z-u.z),rr=B.reach*.45+(t.def.rad||1);   // (25.52) walk in to plant it (even on Hold), then pull back
    if(dd>rr){if(dd<=u.def.range+B.approach&&!u.man&&!u.deck){stepToward(u,t.x,t.z,dt,rr*.9);u.bApp=true;}return;}
    u.bApp=false;u.bc={tg:t,t:B.fuse,x:t.x,z:t.z};u.bcd=B.cd;u.bBack={x:u.x-(t.x-u.x)/dd*B.back,z:u.z-(t.z-u.z)/dd*B.back,t:B.fuse+.6};emit('bplant',u,t,B.fuse);}
  // (v25.56) carrier battles: a swimming squad that reaches an enemy hull climbs it (climbT s, hurt normally, can't fire), then boards
  // as deck marines: a breacher for the shield man, marines for the shotgunners
  function swimBoardCheck(u){if(!G.ships)return;for(const S of G.ships){if(!S.alive||!S.players.some(p=>hostile(p,u.f)))continue;const q=shipLocal(S,u.x,u.z);
      if(Math.abs(q.s)<.5&&Math.abs(q.w)<.5+BALANCE.swim.climbR/S.B){u.climb={S,t:0,T:BALANCE.swim.climbT,s:Math.max(-.45,Math.min(.43,q.s)),w:q.w<0?-.46:.46};u.sub=false;u.vx=u.vz=0;emit('climb',u,S);return;}}}
  function climbTick(u,dt){const C=u.climb;u.vx=u.vz=0;u.target=null;u.cd=Math.max(u.cd,.5);C.t+=dt;if(!C.S.alive){u.climb=null;return;}
    if(C.t<C.T)return;const roles=u.sqM||['shot'];
    {const q=deckSpawn('bmar',u.f,C.S,C.s,C.w*.9,{board:true});if(u.sqM)q.sqM=u.sqM.slice();q.hp=Math.min(q.maxHp,u.hp);}   // (26.25) the squad climbs aboard as itself
    u.climb=null;u.alive=false;u.boarded=true;emit('swimBoard',u,C.S);}
  function mountCan(u,M,o){const dx=o.x-u.x,dz=o.z-u.z,h=Math.hypot(dx,dz);if(h>M.range)return false;if(!M.pitch)return true;
    const el=Math.atan2(unitY(o)+(isAir(o)?0:.6)-(unitY(u)+(M.dy||0)),Math.max(.1,h));return el>=M.pitch[0]&&el<=M.pitch[1];}
  function mountGuns(u,dt){const d=u.def;if(!u.mg)u.mg=d.mounts.map(M=>{if(!M.D)M.D=Object.assign({},M,{wpn:M.weapon});return Array.from({length:M.n},(_,k)=>({cd:k*M.rof/M.n,t:null}));});
    d.mounts.forEach((M,i)=>{for(let k=0;k<M.n;k++){const g=u.mg[i][k];g.cd-=dt;if(g.cd>0)continue;let t=g.t;
      const ok=o=>o&&o.alive&&hostile(o.f,u.f)&&!o.landed&&o.aboard==null&&!(M.airOnly&&!isAir(o))&&!(M.infOnly&&o.def.armor!=='inf')&&canHurt(M.D,o)&&sees(u.f,o.x,o.z)&&mountCan(u,M,o)
        &&(u.stance!=='ret'||(o===u.lastHitBy&&G.time-u.lastHitT<RET.memory));
      if(!ok(t)){t=ok(u.forced)?u.forced:ok(u.target)?u.target:null;   // the target you ordered first, if this gun can reach it
        if(!t){let bd=1e9;query(u.x,u.z,M.range,(o,d2)=>{if(!ok(o))return;const sc=d2+((o.id*7+k*13)%11)*25;if(sc<bd){bd=sc;t=o;}});}g.t=t;}
      if(!t){g.cd=.3;continue;}fire(u,t,Math.hypot(t.x-u.x,t.z-u.z),M.D,i*10+k);g.cd=M.rof*(CB.rofJitterMin+rnd()*CB.rofJitterSpread);}});}
  // (v25.65) the level III AA emplacement's heavy SAM: down (reloading / waiting) -> rising -> up (fires 2, gap apart) -> dropping -> down.
  // u.samK = how far the pair is raised (0..1), read by the renderer; zm 77 marks its shots
  function aaSamTick(u,dt){const f=u.plot&&u.plot.fac,S=BALANCE.aaL3.sam;if(!f||f.level<3||f.state!=='ready'){u.samK=0;u.sam=null;return;}
    const s=u.sam||(u.sam={ph:'down',t:0,n:0,cd:0,tg:null,hold:0});s.cd-=dt;
    const ok=o=>o&&o.alive&&hostile(o.f,u.f)&&isAir(o)&&!o.landed&&o.aboard==null&&sees(u.f,o.x,o.z)&&Math.hypot(o.x-u.x,o.z-u.z)<=S.range;
    const pick=()=>{if(ok(s.tg))return s.tg;let t=null,bd=1e9;query(u.x,u.z,S.range,(o,d2)=>{if(ok(o)&&d2<bd){bd=d2;t=o;}});return t;};
    if(!S.D)S.D=Object.assign({},S,{wpn:S.weapon});
    if(s.ph==='down'){u.samK=0;if(s.cd<=0&&(s.tg=pick())){s.ph='up1';s.t=0;}}
    else if(s.ph==='up1'){s.t+=dt;u.samK=Math.min(1,s.t/S.raise);if(s.t>=S.raise){s.ph='fire';s.n=0;s.cd=0;s.hold=S.hold;}}
    else if(s.ph==='fire'){u.samK=1;const t=pick();s.tg=t;
      if(!t){s.hold-=dt;if(s.hold<=0){s.ph='drop';s.t=0;}}
      else if(s.cd<=0){fire(u,t,Math.hypot(t.x-u.x,t.z-u.z),S.D,77);s.n++;s.cd=S.gap;if(s.n>=S.shots){s.ph='drop';s.t=0;}}}
    else if(s.ph==='drop'){s.t+=dt;u.samK=Math.max(0,1-s.t/S.raise);if(s.t>=S.raise){s.ph='down';s.cd=S.reload;u.samK=0;}}}
  function updateUnit(u,dt){
    const d=u.def;
    if(u.aboard!=null){const v=u.aboardU;if(v&&v.alive){u.x=v.x;u.z=v.z;u.vx=u.vz=0;return;}u.aboard=null;u.aboardU=null;u.stowed=false;}
    if(d.vtol&&u.tr&&vtolTick(u,dt))return;
    if(d.lc&&!G.carrierMode&&lcLandTick(u,dt))return;
    if(u.chg){u.chg.T-=dt;if(u.chg.T<=0){const t=u.chg.t;u.chg=null;if(t&&t.alive){const ds=Math.hypot(t.x-u.x,t.z-u.z);if(ds<=d.range*1.15)fire(u,t,ds);}}}   // a charged shot goes
    if(d.mounts)mountGuns(u,dt);
    if(u.type==='aagun')aaSamTick(u,dt);
    if(d.amph){const was=!!u.sub;u.sub=!u.climb&&heightAt(u.x,u.z)<BALANCE.swim.subH;if(was!==u.sub){emit(u.sub?'dive':'surface',u);if(!u.sub)u.drawT=BALANCE.swim.drawT;}if(u.drawT>0)u.drawT-=dt;if(u.climb){climbTick(u,dt);return;}if(G.carrierMode&&u.sub)swimBoardCheck(u);}   // (v25.56)
    if(d.bcharge&&!u.sub&&!(u.drawT>0))bchargeTick(u,dt);
    if(!d.plane){u.vx=0;u.vz=0;}   // velocity is what this tick's movement makes it
    if(u.emerge){emergeTick(u,dt);return;}
    if(u.man&&manTick(u,dt))return;
    const posted=!!(u.man&&u.man.ph==='post')||u.inBld!=null,fzK=fortRangeK(u),rng=d.range*(u.inBld!=null?GBR.range:posted&&u.man.k==='wall'?manBonus(u).range:posted&&u.man.k==='pit'?WB.pitRange:1)*fzK;
    if(d.plane){updatePlane(u,dt);return;}
    if(u.deck){deckTick(u,dt);return;}
    if(d.builder){updateRover(u,dt);return;}
    if(d.rail){railTick(u,dt);return;}
    if(d.struct)return;
    if(d.banner)bannerTick(u);
    if(u.waving){u.target=null;u.cd=Math.max(u.cd,.3);u.ax=u.x;u.az=u.z;u.cpath=null;u.path=null;return;}   // waving the flag: pistol holstered, standing still
    if(d.sq&&d.sq.armed&&!d.sq.armed.some(r=>sqHas(u,r)))u.cd=Math.max(u.cd,.3);
    if(u.sub||u.drawT>0){u.target=null;u.acqT=Math.max(u.acqT,(u.drawT||0)+.05,.3);u.cd=Math.max(u.cd,.3);}   // (v25.56) swimming: weapons stowed on the back; surfacing: a beat to rise and draw before the first shot   // (v25.38) only the armed roles fire: the bearer holds the colours, the officer carries the pistol
    if(u.guard)guardTick(u,dt);
    u.cd-=dt;u.acqT-=dt;
    if(u.area&&!(u.forced&&u.forced.alive)){const t=areaPick(u);if(t)orderAttack([u],t);else{u.area=null;u.forced=null;if(u.mode==='attack')setIdle(u);}}   // attack area: next target in the circle
    if(u.forced&&!u.forced.alive){u.forced=null;if(u.mode==='attack')setIdle(u);}
    if(u.acqT<=0){
      u.acqT=CB.acquire+rnd()*CB.acquireJitter;
      if(u.forced)u.target=u.forced;
      else if(u.stance==='ret'){const r=retaliationTarget(u);u.target=r&&Math.hypot(r.x-u.x,r.z-u.z)<=d.range?r:null;}
      else{
        let t=nearestEnemy(u,u.mode==='move'||u.stance==='hold'||posted?rng:Math.max(d.sight,rng));
        // auto-retaliate: nothing in reach but we're being shot at from beyond it, so go after the shooter
        if(u.mode!=='move'&&!u.stance&&!posted&&(!t||Math.hypot(t.x-u.x,t.z-u.z)>d.range)){const r=retaliationTarget(u);if(r&&leashOK(u,r))t=r;}
        u.target=t;
      }
    }
    let tgt=u.target;if(tgt&&!tgt.alive)tgt=u.target=null;
    if(tgt&&typeof u.zone==='function'&&!u.zone(tgt))tgt=u.target=null;   // out of its zone (the carrier flak gun's oval)
    if(tgt&&!tgt.ag&&!canHurt(d,tgt)){if(u.forced){u.forced=null;if(u.mode==='attack')setIdle(u);}tgt=u.target=null;}
    let inRange=false,chase=false,tooClose=false;
    if(tgt){
      const dx=tgt.x-u.x,dz=tgt.z-u.z,dist=Math.hypot(dx,dz);
      if(d.minR&&dist<d.minR){tooClose=true;if(!u.forced)u.target=null;}
      else if(dist<=rng+(d.melee?(tgt.gateOf!=null&&G.zones[tgt.gateOf].wall?G.zones[tgt.gateOf].wall.thick+1.4:tgt.def.rad||0):0)){
        inRange=true;
        if(d.deploy&&u.mode!=='move'){
          // SPG: halt, deploy for d.deploy seconds, then fire
          if(!u.deployed){u.deployT+=dt;if(u.deployT>=d.deploy){u.deployed=true;u.deployT=0;}}
        }
        let aimed=true;
        if(d.turret){if(u.tang==null)u.tang=u.ang;const a=Math.atan2(dz,dx);u.tang=angLerp(u.tang,a,dt*d.turret);aimed=Math.abs(Math.atan2(Math.sin(a-u.tang),Math.cos(a-u.tang)))<CB.turretAim;}
        if(d.macArc){const a=Math.atan2(dz,dx);if(u.mode!=='move')u.ang=angLerp(u.ang,a,dt*d.macTurn);aimed=Math.abs(Math.atan2(Math.sin(a-u.ang),Math.cos(a-u.ang)))<d.macArc&&!u.chg;
          if(d.macPitch){const el=Math.atan2(unitY(tgt)+(isAir(tgt)?0:.6)-(unitY(u)+(d.macDy||0)),Math.max(.1,dist));if(el<d.macPitch[0]||el>d.macPitch[1])aimed=false;}}   // too steep for the chin gun: the ball turrets take it   // a fixed chin gun: bring the ship round
        else if(!d.turret){const a=Math.atan2(dz,dx);u.ang=angLerp(u.ang,a,dt*(isVeh(u)?4:9));   // (v25.17) turreted vehicles no longer swing the whole hull onto the target: the turret tracks it
          if(d.armor==='inf'&&!d.melee&&!d.mange&&u.mode!=='move')aimed=Math.abs(Math.atan2(Math.sin(a-u.ang),Math.cos(a-u.ang)))<.7;}   // (v25.3) a soldier standing still turns to face his target before he fires
        if(aimed&&u.cd<=0&&(!d.deploy||u.deployed)){if(d.burst&&!u.bn)emit('burst',u,d.burst[0]);if(d.charge){u.chg={T:d.charge,t:tgt};emit('charge',u,tgt,d.charge);}else fire(u,tgt,dist);let cr=d.rof;if(d.burst){u.bn=(u.bn||0)+1;if(u.bn>=d.burst[0]){u.bn=0;cr=d.burst[2];}else cr=d.burst[1];}   // bursts
          const sqF=d.sq&&d.sq.fire?(d.sq.shoot&&u.sqM?Math.max(1,u.sqM.filter(r=>d.sq.shoot.includes(r)).length):u.sqN):1,rlK=d.sq&&d.sq.reloadK&&sqHas(u,'loader')?d.sq.reloadK:1;   // (v25.27) squads
          if(d.sqBurst&&d.burst)cr=u.bn?d.burst[1]*sqF:Math.max(d.burst[1]*sqF,d.burst[0]*d.rof-(d.burst[0]-1)*d.burst[1]*sqF);   // (v25.56) squad bursts: real gaps inside a burst, the pause keeps the squad's damage per second
          if(d.mag){u.rounds=(u.rounds==null?d.mag*sqF:u.rounds)-1;if(u.rounds<=0){u.rounds=d.mag*sqF;u.bn=0;cr=d.reload*rlK*sqF;emit('reload',u,d.reload*rlK*vRof(u));}}   // magazines (v23.75)
          u.cd=cr/sqF*vRof(u)*(u.rofK||1)*(CB.rofJitterMin+rnd()*CB.rofJitterSpread);
          if(d.guns>1){ // airship: each extra gun turret picks its own target in range
            const extra=[];query(u.x,u.z,d.range,(o,d2)=>{if(o!==tgt&&hostile(o.f,u.f)&&!o.landed&&canHurt(d,o))extra.push([d2,o]);});
            extra.sort((a,b)=>a[0]-b[0]);for(let k=0;k<Math.min(d.guns-1,extra.length);k++)fire(u,extra[k][1],Math.sqrt(extra[k][0]));
            for(let k=extra.length;k<d.guns-1;k++)fire(u,tgt,dist);}}
      }else if(u.mode!=='move'){
        if((u.forced||!u.stance)&&leashOK(u,tgt))chase=true;else if(!u.forced)u.target=null;
      }
    }
    if(d.turret&&!inRange){if(u.tang==null)u.tang=u.ang;u.tang=angLerp(u.tang,u.ang,dt*d.turret*.5);}   // nothing to shoot: the turret settles forward
    if(d.static||posted)return;
    // artillery backs away from enemies inside its minimum range
    if(tooClose&&u.mode!=='move'){const a=Math.atan2(u.z-tgt.z,u.x-tgt.x);stepToward(u,u.x+Math.cos(a)*CB.minRangeBackoff,u.z+Math.sin(a)*CB.minRangeBackoff,dt,.5);return;}
    if(d.deploy){
      const wantsMove=u.mode==='move'||(!inRange&&(chase||u.mode==='amove'||u.mode==='attack'||Math.hypot(u.x-u.ax,u.z-u.az)>2.5));
      if(inRange&&u.mode!=='move')return;                         // stay planted while firing
      if(wantsMove&&u.deployed){u.bn=0;u.deployT+=dt;if(u.deployT>=d.deploy){u.deployed=false;u.deployT=0;}return;} // pack up first
      if(!wantsMove&&!u.deployed&&u.deployT>0){u.deployT=Math.max(0,u.deployT-dt);}
    }
    if(inRange&&tgt&&u.mode!=='move'&&!u.stance&&u.garrison===null&&!d.deploy&&u.cd>0&&tgt.def.range>0&&tgt.def.range<d.range-3&&canHurt(tgt.def,u)){
      const dist=Math.hypot(tgt.x-u.x,tgt.z-u.z);if(dist<d.range*CB.kiteAt){const a=Math.atan2(u.z-tgt.z,u.x-tgt.x),a0=u.ang;   // keep it at arm's length
        if(isVeh(u)&&!d.naval&&!isAir(u)){const fx=Math.cos(u.ang),fz=Math.sin(u.ang),sg=(Math.cos(a)*fx+Math.sin(a)*fz)<0?-1:1;stepToward(u,u.x+fx*sg*3,u.z+fz*sg*3,dt*.7,.2);}   // (v25.47) vehicles back off along their hull axis (reverse or drive off), never slide
        else{stepToward(u,u.x+Math.cos(a)*3,u.z+Math.sin(a)*3,dt*.7,.2);u.ang=a0;}u.ax=u.x;u.az=u.z;return;}}
    if(u.mode==='move'){followPath(u,dt);return;}
    if(u.mode==='amove'){
      if(inRange)return;
      if(chase){goToward(u,tgt.x,tgt.z,dt,d.range*CB.chaseStop);u.needRepath=true;return;}
      followPath(u,dt);return;
    }
    if(u.mode==='attack'){
      if(!inRange&&tgt)goToward(u,tgt.x,tgt.z,dt,d.range*CB.chaseStop);
      return;
    }
    // idle / garrison
    if(inRange)return;
    if(chase){goToward(u,tgt.x,tgt.z,dt,d.range*CB.chaseStop);return;}
    let hx=u.ax,hz=u.az;
    if(u.garrison!==null){const z=G.zones[u.garrison];if(Math.hypot(hx-z.x,hz-z.z)>z.r){hx=z.x;hz=z.z;}}
    if(Math.hypot(u.x-hx,u.z-hz)>2.5)goToward(u,hx,hz,dt,1.5);else u.cpath=null;
  }
  function updateRover(u,dt){
    if(u.job||(u.jq&&u.jq.length)){u.harvest=null;u.chopping=false;}
    while(!u.job&&u.jq&&u.jq.length){const q=u.jq.shift(),z=G.zones[q.zid],p=z&&plotOf(z,q.pi);   // next in its build queue
      if(!p||!p.fac||p.fac.state!=='building'||z.owner!==u.f)continue;
      if(p.queued){p.queued=false;emit('facility',p,z);}
      u.job={zid:z.id,pi:p.i};u.building=false;const a=Math.atan2(u.z-p.z,u.x-p.x);orderMove([u],p.x+Math.cos(a)*(BLD.reach-1.5),p.z+Math.sin(a)*(BLD.reach-1.5),false);u.job={zid:z.id,pi:p.i};}
    if(u.job){const z=G.zones[u.job.zid],p=plotOf(z,u.job.pi);
      if(!p||!p.fac||p.fac.state!=='building'||z.owner!==u.f){u.job=null;u.building=false;}
      else{const d=Math.hypot(p.x-u.x,p.z-u.z);
        if(d<=BLD.reach+.5&&u.mode!=='move'){u.building=true;u.ang=angLerp(u.ang,Math.atan2(p.z-u.z,p.x-u.x),dt*4);u.ax=u.x;u.az=u.z;u.cpath=null;return;}
        u.building=false;
        if(u.mode!=='move'){const a=Math.atan2(u.z-p.z,u.x-p.x);orderMove([u],p.x+Math.cos(a)*(BLD.reach-1.5),p.z+Math.sin(a)*(BLD.reach-1.5),false);}}}
    else u.building=false;
    if(!u.job&&u.harvest!=null){if(harvestTick(u,dt))return;}else u.chopping=false;
    if(u.mode==='move'){followPath(u,dt);return;}
    if(Math.hypot(u.x-u.ax,u.z-u.az)>2.5)goToward(u,u.ax,u.az,dt,1.5);else u.cpath=null;
  }
  // (v25.47) a tracked or wheeled vehicle bumped by another unit mostly rolls along its hull axis; the sideways part is cut to a quarter
  function trkPush(u,dx,dz){if(u.def.air||u.def.naval||!isVeh(u)||u.def.static)return [dx,dz];const M=moveClass(u);if(!(M===MVC.light||M===MVC.tank||M===MVC.mtank||M===MVC.heavy))return [dx,dz];
    const fx=Math.cos(u.ang),fz=Math.sin(u.ang),al=dx*fx+dz*fz;return [fx*al+(dx-fx*al)*.25,fz*al+(dz-fz*al)*.25];}
  function separate(dt){
    for(const u of G.units){
      if(!u.alive)continue;
      const r0=u.def.rad;
      query(u.x,u.z,r0+1.8,(o,d2)=>{
        if(o===u||o.id<u.id||u.emerge||o.emerge||u.deck||o.deck||(u.man&&u.man.ph!=='go')||(o.man&&o.man.ph!=='go')||isAir(o)!==isAir(u)||!!o.def.naval!==!!u.def.naval||u.def.static||o.def.static||u.def.plane||o.def.plane)return;
        let rr=r0+o.def.rad;if(u.f===o.f&&!isAir(u)){if(u.def.armor==='inf'&&o.def.armor==='inf')rr=Math.max(rr,OR.infSpace);else rr+=OR.vehSpace*.5;}if(d2>=rr*rr)return;   // personal space within an army
        const d=Math.sqrt(d2)||.01;let dx=(u.x-o.x)/d,dz=(u.z-o.z)/d;
        if(d2<1e-4){dx=Math.cos(u.id);dz=Math.sin(u.id);}
        const push=Math.min(.5,(rr-d)*.5)*Math.min(1,dt*12);
        const wu=isVeh(u)&&!isVeh(o)?.3:1,wo=isVeh(o)&&!isVeh(u)?.3:1;
        const air=isAir(u),gr=gridOf(u);
        const [ux,uz]=trkPush(u,dx,dz),[ox2,oz2]=trkPush(o,-dx,-dz);
        let nx=u.x+ux*push*wu,nz=u.z+uz*push*wu;if(air||passable(nx,nz,gr)&&!solidAt(nx,nz,solidR(u))){u.x=nx;u.z=nz;}
        nx=o.x+ox2*push*wo;nz=o.z+oz2*push*wo;if(air||passable(nx,nz,gridOf(o))&&!solidAt(nx,nz,solidR(o))){o.x=nx;o.z=nz;}
      });
    }
  }

  // ---- zones ----
  // Units recover inside friendly zones once they have been out of combat briefly.
  let healT=0;
  function heal(dt){
    for(const u of G.units){
      u.healing=false;
      if(u.def.plane)continue;
      if(G.rush&&u.gateOf!=null&&allied(u.f,G.rush.def))continue;   // Rush: a shelled gate stays shelled
      if(!u.alive||u.hp>=u.maxHp||G.time-Math.max(u.hitT||-1e9,u.shotT||-1e9)<HL.delay)continue;   // no healing for a while after being hit or firing
      if(CVM&&(u.type==='destroyer'||u.type==='airship')){   // carrier battle: destroyers and the airship repair by their own carrier
        for(const S of G.ships){if(!S.alive||!allied(S.players[0],u.f))continue;const q=shipLocal(S,u.x,u.z);
          if(Math.abs(q.s)<.55&&Math.abs(q.w)<.5+CV.repairNear/S.B){u.hp=Math.min(u.maxHp,u.hp+u.maxHp*CV.dockRepair*dt);u.healing=true;break;}}continue;}
      if(u.def.naval){for(const z of G.zones){if(!allied(z.owner,u.f))continue;
          if(z.plots.some(p=>p.fac&&p.fac.type==='dockyard'&&p.fac.state==='ready'&&p.water&&Math.hypot(p.water.x-u.x,p.water.z-u.z)<HL.portReach)){u.hp=Math.min(u.maxHp,u.hp+u.maxHp*HL.naval*dt);u.healing=true;break;}}
        continue;}
      if(u.def.repair){for(const z of G.zones){if(!allied(z.owner,u.f)||(z.type!=='hq'&&z.type!=='fortress')||Math.hypot(u.x-z.x,u.z-z.z)>z.r+10)continue;
          u.hp=Math.min(u.maxHp,u.hp+u.maxHp*u.def.repair*dt);u.healing=true;break;}continue;}
      for(const z of G.zones){
        const hosp=z.hosp===true?1:(z.hosp|0);   // hospital level (Field Hospital, Medical Center, Hospital Tower)
        if(!allied(z.owner,u.f)||Math.hypot(u.x-z.x,u.z-z.z)>z.r+(hosp?HL.hospitalReach+HL.levelReach*(hosp-1):HL.reach))continue;
        const ZT=ZTYPES[z.type];
        if(u.def.isVeh&&!ZT.repairs&&!hosp){continue;} // vehicles need a workshop
        u.hp=Math.min(u.maxHp,u.hp+u.maxHp*ZT.heal*(hosp?HL.hospitalMult*hosp:1)*dt);u.healing=true;break;
      }
    }
  }
  // base health: total HP of the garrison plus pillboxes and AA. full = a full-strength garrison at this base type.
  // full garrison HP for the health bar: this base's current cap, at the average toughness of what it can garrison
  const garFullOf=z=>{const pool=garrisonPool(z);let h=0;for(const t of pool)h+=UTYPES[t].hp;return garrisonCap(z)*(pool.length?h/pool.length:UTYPES.rifle.hp)*ZTYPES[z.type].garrisonHp;};
  // (v23.96) Flag Bearers: refresh who stands under each one's colours (u.flagT) and, while it waves, its rally (u.flagW)
  let flagAcc=0;
  function flagTick(dt){flagAcc+=dt;if(flagAcc<FB.tick)return;flagAcc=0;const until=G.time+FB.tick*1.6;
    for(const b of G.units){if(!b.alive||!b.def.banner||b.aboard!=null)continue;
      const off=sqHas(b,'officer');query(b.x,b.z,FB.radius,o=>{if(o.def.plane||o.def.struct||o.def.rail||!allied(o.f,b.f))return;o.flagT=until;if(off)o.rallyT=until;if(b.waving)o.flagW=until;});}}
  // an AI's bearer waves the flag by itself where it helps: in a ring its army is taking, or beside its rovers at work, with no enemy in pistol range
  function bannerTick(u){if(!FB.aiWave||!F[u.f].ai||u.man)return;if(u.waving&&!u.aiWave)return;
    let want=false;const near=nearestEnemy(u,u.def.range*1.6);
    if(!near){for(const z of G.zones)if(z.cap&&z.cap.f===u.f&&z.owner!==u.f&&Math.hypot(z.x-u.x,z.z-u.z)<z.r){want=true;break;}
      if(!want)query(u.x,u.z,FB.radius*.8,o=>{if(o.f===u.f&&o.def.builder&&o.building)want=true;});}
    if(want!==!!u.waving){u.waving=want;u.aiWave=want;if(want)setIdle(u);}}
  function updateZones(dt){
    for(const z of G.zones)if(z.walled)gateTick(z);
    for(const z of G.zones){z.garN=0;z.garHp=0;z.defN=0;z.defHp=0;z.garFull=garFullOf(z);}
    for(const u of G.units)if(u.alive&&u.garrison!==null){const z=G.zones[u.garrison];z.garN++;z.garHp+=u.hp;}
    for(const z of G.zones)for(const p of z.plots)if(p.fac&&p.fac.unit&&p.fac.unit.alive){z.defN++;z.defHp+=p.fac.unit.hp;}
    for(const z of G.zones)if(z.turrets)for(const u of z.turrets)if(u&&u.alive){z.defN++;z.defHp+=u.hp;}   // base turrets defend it too
    for(const z of G.zones){
      const c=z.counts;c.fill(0);const waved={};
      // who stands here: troops and vehicles in the ring (inside the walls at a walled base), plus the base's own pillboxes and
      // turrets. Aircraft and boats cannot hold ground; buildings, gates and wrecks do not count.
      query(z.x,z.z,z.r,u=>{if(u.def.air||u.def.naval||u.def.rail||u.def.static||u.def.struct||u.def.bturret||u.stowed||u.onDeck)return;if(z.walled){const k=cellOf(u.x,u.z);if(k<0||cellZone[k]!==z.id+1)return;}c[u.f]++;if(u.flagW>G.time)waved[F[u.f].team]=1;});
      for(const p of z.plots)if(p.fac&&p.fac.unit&&p.fac.unit.alive&&Math.hypot(p.x-z.x,p.z-z.z)<=z.r+3)c[p.fac.unit.f]++;
      if(z.turrets)for(const u of z.turrets)if(u&&u.alive)c[u.f]++;
      let own=0;const hostTeams=new Map(); // team -> {n, best faction}
      for(let f=0;f<NF;f++){if(!c[f])continue;
        if(z.owner!==null&&allied(f,z.owner)){own+=c[f];continue;}
        if(G.civ&&(z.wild||z.owner!==null&&!hostile(f,z.owner)))continue;   // Grand Strategy: no capturing without a war; sites need a Colonist
        const t=F[f].team,e=hostTeams.get(t)||{n:0,f:f,bn:0};e.n+=c[f];if(c[f]>e.bn){e.bn=c[f];e.f=f;}hostTeams.set(t,e);}
      z.contested=hostTeams.size>0&&(own>0||hostTeams.size>1);
      if(hostTeams.size)z.threatT=G.time;
      z.capOdds=hostTeams.size===1?[[...hostTeams.values()][0].n,own]:null;
      const rushShut=G.rush&&hostTeams.size===1&&!rushOpen(z,[...hostTeams.values()][0].f);if(rushShut)z.capOdds=null;
      if(!rushShut&&hostTeams.size===1&&[...hostTeams.values()][0].n>=CAP.outnumber*own){   // the attackers outnumber whoever is left 3 to 1
        const e=[...hostTeams.values()][0],f=e.f;
        if(z.cap.f!==null&&!allied(z.cap.f,f)&&z.cap.p>0){z.cap.p-=dt*CAP.rivalDrain;if(z.cap.p<=0){z.cap.p=0;z.cap.f=f;}}
        else{z.cap.f=f;z.cap.p+=dt*(CAP.base+CAP.perUnit*Math.min(e.n,CAP.maxUnits))*ZTYPES[z.type].capMult*(waved[F[f].team]?FB.wave:1);}   // (v23.96) a flag waved over the attackers
        if(z.cap.p>=100)captureZone(z,f);
      }else if(hostTeams.size===0||rushShut){z.cap.p=Math.max(0,z.cap.p-dt*CAP.decay);if(z.cap.p===0)z.cap.f=null;}
    }
  }
  // ---- Rush ----
  function rushActive(){const R=G.rush;return R?R.sectors[R.sector]||null:null;}
  function rushTimeOf(i){const T=RU.time;return T[Math.min(i,T.length-1)];}
  // attackers stand inside this objective (counted like a capture: in the ring, inside the walls)
  function rushIn(z,f){for(let i=0;i<NF;i++)if(z.counts[i]&&allied(i,f))return true;return false;}
  function rushOpen(z,f){const R=G.rush,S=rushActive();return !!S&&allied(f,R.att)&&S.zones.includes(z.id)&&!allied(z.owner,R.att);}
  // what losing a unit costs the attackers: troops 1, vehicles and boats 2, tanks, helicopters and planes 3; structures nothing
  function rushCost(u){const d=u.def;if(d.struct||d.static||d.bturret||d.rail||d.carrier)return 0;return RU.cost[d.armor]||0;}
  function rushSupply(z){const R=G.rush;if(!R||!allied(z.owner,R.def)||z.home!=null)return true;const S=rushActive();return !!S&&S.zones.includes(z.id);}
  function rushShell(){const S=rushActive();if(!S||S.shelled)return;S.shelled=true;for(const zi of S.zones){const g=G.zones[zi].gateU;if(g&&g.alive)g.hp=Math.min(g.hp,g.maxHp*RU.gateShell);}}
  function rushTick(){const R=G.rush;if(!R||G.over)return;rushShell();
    const S=rushActive();
    if(S&&S.zones.every(zi=>allied(G.zones[zi].owner,R.att))){S.fell=true;S.fellT=G.time;R.sector++;
      if(R.sector>=R.sectors.length){rushOver(true,`Every sector of ${mapDef.name} has fallen to ${F[R.att].name}.`);return;}
      R.tickets+=RU.bonus;R.until=G.time+rushTimeOf(R.sector);R.otT=R.otLast=null;R.warn=0;emit('rush','sector',S,R.sectors[R.sector]);log(`Sector ${S.name} has fallen. The attackers gain ${RU.bonus} reinforcements; the defenders fall back to sector ${R.sectors[R.sector].name}.`,R.att);
      rushFallBack();}
    if(R.tickets<=0){R.tickets=0;rushOver(false,`The attackers are out of reinforcements. ${F[R.def].name} held ${mapDef.name}${R.sector?` at sector ${rushActive().name}`:''}.`);return;}
    // the clock: an objective taken short of the sector buys objTime; at 0:00 the defenders win unless overtime holds it
    const N=rushActive();if(!N)return;
    const got=N.zones.filter(zi=>allied(G.zones[zi].owner,R.att)).length;
    if(got>(N.got||0)){R.until+=RU.objTime*(got-(N.got||0));N.got=got;R.warn=0;emit('rush','obj',N);}
    const left=R.until-G.time;
    if(left<=0){
      if(N.zones.some(zi=>{const z=G.zones[zi];return !allied(z.owner,R.att)&&z.cap.p>0&&z.cap.f!=null&&allied(z.cap.f,R.att)&&rushIn(z,R.att);}))R.otLast=G.time;
      if(R.otLast!=null&&G.time-R.otLast<=RU.otGrace&&-left<RU.overtime){if(R.otT==null){R.otT=G.time;emit('rush','overtime',N);}}
      else{R.timeUp=true;rushOver(false,`Time ran out at sector ${N.name}${R.otT!=null?', after overtime':''}. ${F[R.def].name} held ${mapDef.name}.`);}
    }else{R.otT=R.otLast=null;const w=left<=30?30:left<=60?60:0;if(w&&w!==R.warn){R.warn=w;emit('rush','warn',N,w);}}}
  function rushOver(attWon,why){const R=G.rush,meAtt=allied(0,R.att);G.over={win:attWon===meAtt,reason:why,rush:{attWon,sector:R.sector,tickets:R.tickets,timeUp:!!R.timeUp}};emit('end',G.over);}
  // the defenders' troops left in a fallen sector (not garrisons) fall back to the next one
  function rushFallBack(){const R=G.rush,S=rushActive();if(!S)return;const tg=S.zones.map(zi=>G.zones[zi]);
    for(const u of G.units){if(!u.alive||!allied(u.f,R.def)||u.def.static||u.def.struct||u.def.bturret||u.garrison!==null||u.def.naval||u.def.rail)continue;
      const z0=G.zones.find(q=>allied(q.owner,R.att)&&q.home==null&&Math.hypot(q.x-u.x,q.z-u.z)<q.r+RU.fallBackR);if(!z0)continue;
      const t=tg.reduce((a,b)=>Math.hypot(a.x-u.x,a.z-u.z)<Math.hypot(b.x-u.x,b.z-u.z)?a:b);u.group=null;orderMove([u],t.x+(rnd()-.5)*t.r,t.z+(rnd()-.5)*t.r,true);}}
  // ---- horde mode (v25.0): the Mange. Rounds of creatures pour from the Starfall Pits (and from the Fallen Star itself when a
  // lane's Pits are gone) at the armies' bases; between rounds there is a short break and every surviving base pays out. ----
  function hordeInit(){const D=mapDef.horde,P=NF-1;
    G.horde={f:HF,P,wave:0,phase:'prep',t:HO.prep,total:HO.waves,anger:0,queue:[],spawnT:0,waveT:0,spawned:0,raised:0,absorbed:0,kills:0,cont:false,star:{x:D.star[0],z:D.star[1]},pits:[],pay:null,thinkT:0,miteT:0};
    D.pits.forEach((q,i)=>{const u=spawnUnit('pit',HF,q[0],q[1],{lane:q[2]||0,pitI:i});u.x=u.ax=q[0];u.z=u.az=q[1];G.horde.pits.push(u);});
    for(const f of F)if(f.id!==HF)f.money=Math.round(f.money*HO.startMoney);}
  const hordeAlive=()=>{let n=0;for(const u of G.units)if(u.alive&&u.f===HF&&!u.def.struct)n++;return n;};
  function hordeBudget(w){const R=G.horde;return HO.base*Math.pow(1+HO.grow,Math.min(w,HO.waves)-1)*(1+HO.endless*Math.max(0,w-HO.waves))*Math.pow(R.P,HO.scale)*(1+R.anger)*(HO.diff[HORDE0.diff]||1);}
  function hordeCompose(w){const R=G.horde,B=hordeBudget(w),k=Math.min(1,(w-1)/Math.max(1,HO.waves-1)),list=[];
    const types=Object.keys(HO.cost).filter(t=>w>=HO.from[t]);let tot=0;const sh={};for(const t of types){sh[t]=Math.max(0,HO.mix[t][0]+(HO.mix[t][1]-HO.mix[t][0])*k);tot+=sh[t];}
    for(const t of types){const n=Math.round(B*sh[t]/tot/HO.cost[t]);for(let i=0;i<n;i++)list.push(t);}
    for(let i=0;i<Math.round(B/HO.miteEvery);i++)list.push('mite');
    for(let i=list.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[list[i],list[j]]=[list[j],list[i]];}return list;}
  // where a creature heads: the nearest base an army still holds (else the nearest living soldier)
  function hordeGoal(x,z){let b=null,bd=1e9;for(const q of G.zones){if(q.owner===null||q.owner===HF)continue;const d=Math.hypot(q.x-x,q.z-z)*(q.home!=null?1:.85);if(d<bd){bd=d;b=q;}}
    if(b)return b;let u0=null;bd=1e9;for(const u of G.units){if(!u.alive||u.f===HF||isAir(u)||u.def.naval)continue;const d=Math.hypot(u.x-x,u.z-z);if(d<bd){bd=d;u0=u;}}return u0;}
  function hordeSend(us,g){if(!g||!us.length)return;
    // (v25.8) a walled base with its gate shut: the claws throw themselves at the gate, spread across its face; the spitters and quills
    // stand off in front of it and pick off the defenders on the walls (and help on the gate)
    if(g.id!=null&&g.wall&&!g.wall.light&&g.gateU&&g.gateU.alive&&!g.breached){const W=g.wall,melee=us.filter(u=>u.def.melee),rest=us.filter(u=>!u.def.melee);
      melee.forEach((u,k)=>{const off=((k%7)-3)*W.gateHalf/3.2;orderMove([u],...Object.values(wallWorld(g,W.front+W.thick+1.2,off)),false);u.siegeGate=g.gateU.id;});
      for(let i=0;i<rest.length;i+=4){const part=rest.slice(i,i+4),R=Math.min(...part.map(u=>u.def.range))*.75,off=(rnd()-.5)*W.gateHalf*5,w=wallWorld(g,W.front+W.thick+R,off);orderMove(part,w.x,w.z,true);}
      return;}
    for(let i=0;i<us.length;i+=6){const part=us.slice(i,i+6);orderMove(part,g.x+(rnd()-.5)*(g.r||6),g.z+(rnd()-.5)*(g.r||6),true);}}
  function hordeSpawn(){const R=G.horde,lanes=mapDef.horde.lanes||1,cap=HO.cap*R.P;let n=Math.min(R.queue.length,Math.max(1,Math.ceil(R.rate*.5)));const out={};
    if(hordeAlive()>=cap)return;
    while(n-->0&&R.queue.length){const t=R.queue.pop(),lane=R.spawned%lanes;R.spawned++;
      const live=R.pits.filter(q=>q.alive&&q.lane===lane),src=live.length?live[Math.floor(rnd()*live.length)]:R.star,a=rnd()*6.283,r=(live.length?5.5:9)+rnd()*4;
      const u=spawnUnit(t,HF,src.x+Math.cos(a)*r,src.z+Math.sin(a)*r,{lane});u.rise=G.time;emit('hordeSpawn',u,src);(out[lane]=out[lane]||[]).push(u);}
    for(const k in out){const us=out[k];hordeSend(us,hordeGoal(us[0].x,us[0].z));}}
  // the round is over: every base still standing pays out, in whole numbers
  function hordePayOf(fac){let inc=0,hr=0,zn=0;for(const z of G.zones)if(z.owner===fac.id){const y=zoneYield(z);inc+=y.income;hr+=y.mp;zn++;}
    return {money:Math.round(inc/EC.incomeDiv*HO.paySec*(fac.player?1:BALANCE.ai.difficulty[fac.diff||'hard'].income)),mp:Math.round(hr/EC.manpowerDiv*HO.paySec),bases:zn};}
  function hordePay(){const R=G.horde,pay={};
    for(const fac of F){if(fac.id===HF)continue;const q=hordePayOf(fac);fac.money+=q.money;fac.hr+=q.mp;fac.earned=(fac.earned||0)+q.money;pay[fac.id]=q;}
    R.pay=pay;return pay;}
  function hordeTick(dt){const R=G.horde;if(!R||G.over)return;R.t-=dt;
    for(let i=G.corpses.length-1;i>=0;i--)if(G.time-G.corpses[i].t>HO.corpseT){emit('corpseGone',G.corpses[i]);G.corpses.splice(i,1);}
    if(R.phase==='prep'||R.phase==='break'){if(R.t<=0){R.wave++;R.phase='wave';R.queue=hordeCompose(R.wave);R.size=R.queue.length;R.rate=R.queue.length/HO.spawnT;R.spawnT=0;R.waveT=0;R.t=HO.waveCap;emit('horde','wave',R.wave,R.size);}}
    else if(R.phase==='wave'){R.waveT+=dt;R.spawnT-=dt;if(R.queue.length&&R.spawnT<=0){R.spawnT=.5;hordeSpawn();}
      const left=hordeAlive();R.left=left+R.queue.length;
      if(!R.queue.length&&left<=HO.mopUp+R.P||R.t<=0){R.queue=[];const pay=hordePay();
        if(R.wave>=R.total&&!R.cont){R.phase='won';G.over={win:true,horde:{wave:R.wave,canContinue:true},reason:`${mapDef.name} held through all ${R.total} rounds. The Mange falls back to its crater.`};emit('horde','won',R.wave,pay);emit('end',G.over);return;}
        R.phase='break';R.t=HO.breakT;emit('horde','break',R.wave,pay);}}
    // stragglers and the idle go for the nearest base again; Mites go for the dead
    // (v25.8) claws that reached a gate set about it
    for(const u of G.units){if(!u.alive||u.f!==HF||u.siegeGate==null||u.target)continue;const gu=G.units.find(o=>o.id===u.siegeGate);
      if(!gu||!gu.alive){u.siegeGate=null;continue;}const z=G.zones[gu.gateOf];if(z&&Math.hypot(gu.x-u.x,gu.z-u.z)<z.wall.thick+5)orderAttack([u],gu);}
    R.thinkT-=dt;if(R.thinkT<=0){R.thinkT=2.5;const idle=[];for(const u of G.units)if(u.alive&&u.f===HF&&!u.def.struct&&!u.def.mite&&u.mode==='idle'&&!u.target)idle.push(u);
      const by={};for(const u of idle){const g=hordeGoal(u.x,u.z);if(!g)continue;const k=g.id!=null?'z'+g.id:'u';(by[k]=by[k]||{g,us:[]}).us.push(u);}for(const k in by)hordeSend(by[k].us,by[k].g);}
    R.miteT-=dt;if(R.miteT<=0){R.miteT=.4;for(const u of G.units){if(!u.alive||!u.def.mite)continue;
        let c=null,bd=HO.miteR;for(const q of G.corpses){if(q.mite&&q.mite!==u.id)continue;const d=Math.hypot(q.x-u.x,q.z-u.z);if(d<bd){bd=d;c=q;}}
        if(c){c.mite=u.id;c.miteT=G.time;if(bd<1.6){hordeRaise(c,u);continue;}if(u.corpse!==c.id||u.mode==='idle'){u.corpse=c.id;orderMove([u],c.x,c.z,false);}}
        else if(u.mode==='idle'){u.corpse=null;const g=hordeGoal(u.x,u.z);if(g)orderMove([u],g.x+(rnd()-.5)*20,g.z+(rnd()-.5)*20,false);}}
      for(const q of G.corpses)if(q.mite&&G.time-q.miteT>3)q.mite=null;}}
  // a fallen soldier lies where he fell; a Mite that reaches him raises him as a Husk
  function hordeDeath(t,killer){const R=G.horde;
    if(t.f===HF){R.kills++;if(t.type==='pit'){R.anger+=HO.angerPit;emit('horde','pit',t,R.pits.filter(q=>q.alive).length);log(`A Starfall Pit is destroyed. The Mange is roused.`,0);}return;}
    if(t.def.armor!=='inf'||t.def.struct||t.def.static||t.stowed||t.aboard!=null)return;
    if(t.killWpn&&HO.burn.includes(t.killWpn))return;   // burned or blown apart: nothing left to raise
    if(G.corpses.length>=HO.corpseMax)G.corpses.shift();
    const c={id:G.nextId++,x:t.x,z:t.z,t:G.time,type:t.type,f:t.f,mite:null};G.corpses.push(c);emit('corpse',c,t);}
  function hordeBurn(x,z,r){for(let i=G.corpses.length-1;i>=0;i--){const c=G.corpses[i];if(Math.hypot(c.x-x,c.z-z)<=r){emit('corpseGone',c,true);G.corpses.splice(i,1);}}}
  function hordeRaise(c,mite){const R=G.horde,i=G.corpses.indexOf(c);if(i>=0)G.corpses.splice(i,1);mite.alive=false;emit('absorb',mite,c);
    const u=spawnUnit('husk',HF,c.x,c.z,{risen:c.type,rise:G.time});u.cd=1.6;R.raised++;emit('raised',u,c);}
  // a base the Mange overruns is razed: its buildings are destroyed and it falls empty (it can be retaken)
  function hordeRaze(z){const old=z.owner;z.cap={f:null,p:0};if(old===null)return;
    for(const p of z.plots.slice())removePlot(z,p);
    for(const u of G.units){if(u.garrison===z.id)u.garrison=null;if(u.home===z.id)u.home=null;}
    z.owner=null;z.razed=true;z.rally=null;z.rq=[];z.capturedT=G.time;if(z.gateU&&z.gateU.alive){z.gateU.alive=false;emit('death',z.gateU);}
    log(`${z.name} has been overrun by the Mange`,old);emit('zone',z,old,null);emit('horde','razed',z,old);}
  function hordeEnd(){const R=G.horde;let any=false;
    for(let h=0;h<H;h++){const hq=G.zones[G.homes[h]];if(hq.owner!==h){if(!F[h].out){F[h].out=true;emit('eliminated',h,hq);}}else any=true;}
    if(!any){G.over={win:false,horde:{wave:R.wave},reason:`${G.zones[G.home].name} was overrun in round ${R.wave}. The Mange spreads.`};emit('end',G.over);}}
  function hordeContinue(){const R=G.horde;if(!R||R.phase!=='won')return false;R.cont=true;G.over=null;R.phase='break';R.t=HO.breakT;emit('horde','break',R.wave,R.pay);return true;}
  function captureZone(z,f,quiet){
    if(F[f].horde){hordeRaze(z);return;}
    if(G.civ&&F[f].rebel){spyNeutral(z,'fell to armed rebels');return;}
    if(G.civ&&z.owner!=null&&z.owner!==f){z.civFrom=z.owner;if(!z.wild&&hostile(f,z.owner)){civNoteAll('land',`${F[f].name} captured ${z.name} from ${F[z.owner].name}.`,f===0||z.owner===0);spyGuarHit(z.owner,f);}}
    const old=z.owner;z.owner=f;z.cap={f:null,p:0};if(z.walled){if(z.gateU&&z.gateU.alive)z.gateU.f=f;else if(!z.breached)makeGate(z);refreshGate(z);}z.capturedT=G.time;z.prodT=ZTYPES[z.type].prod.every*PR.zoneAfterCapture;z.prodI=0;z.rally=null;z.msl=0;z.mslT=0;z.siloUp=null;
    for(const u of G.units){if(u.home===z.id)u.home=null;if(u.zoneMade===z.id)u.zoneMade=null;}
    z.drill=1;z.drillUp=null;z.apron=0;z.raidSize=1;z.apronUp=null;setStands(z);
    for(const p of z.plots.slice()){
      if(!p.fac)continue;
      if(isDefence(p.fac.type)||p.fac.state==='building'){removePlot(z,p);continue;}
      p.fac.state='ready';p.fac.prodT=FACILITIES[p.fac.type].prod?UTYPES[FACILITIES[p.fac.type].prod.seq[0]].build*PR.afterCapture:0;
      if(p.body&&p.body.alive)p.body.f=f;else attachBody(z,p);
      emit('facility',p,z);
    }
    for(const u of G.units)if(u.garrison===z.id)u.garrison=null;
    if(old===null)airbaseAA(z);   // the first army to secure an Airbase finds its AA Emplacement manned and ready
    if(old!==null){F[old].aggro[f]+=zoneValue(z)*AG.zoneLoss;F[old].lostTo={f,zone:z.id,t:G.time};}
    const verb=old===null?'secured':'captured';
    if(!quiet)log(`${F[f].name} ${verb} ${z.name}${old!==null?' from '+F[old].short:''}`,f);
    emit('zone',z,old,f);
    if(old!==null&&!quiet&&!CVM&&G.homes[old]===z.id&&f!==old)handOver(old,f);   // their HQ: everything they still had changes sides
    if(!F[f].player){
      // AI: some of the capturing force stays as garrison
      let room=garrisonCap(z);
      for(const u of G.units){
        if(room<=0)break;
        if(u.alive&&u.f===f&&!u.def.static&&!u.def.builder&&u.garrison===null&&Math.hypot(u.x-z.x,u.z-z.z)<z.r+4){
          u.garrison=z.id;u.group=null;setIdle(u);u.ax=u.x;u.az=u.z;room--;}
      }
    }
    if(old!==null&&!G.zones.some(q=>q.owner===old)&&F[old].alive){
      F[old].alive=false;log(`${F[old].name} has collapsed. Its remnants fight on.`,old);
    }
    checkEnd();
  }
  // Every owned zone builds units on a timer. They fill the garrison first,
  // then muster outside the zone as a free field force (capped per zone).
  function hasFac(z,type){let n=0;for(const p of z.plots)if(p.fac&&p.fac.type===type&&p.fac.state==='ready')n=Math.max(n,p.fac.level);return n;}
  function fieldCap(z){let n=ZTYPES[z.type].prod.cap;for(const p of z.plots)if(p.fac&&p.fac.state==='ready'&&FACILITIES[p.fac.type].prod)n+=PR.fieldPerFacility+p.fac.level;return n;}
  function sendOut(u,z){
    const ang=Math.atan2(-z.z,-z.x)+(rnd()-.5)*1.4,rr=z.r+5+rnd()*4;
    const R=rallyOf(z);
    if(R){rnd();rnd();if(u.def.air)orderMove([u],R.x,R.z,true);else parkMove(u,R.x,R.z,true);}   // (v26.27) a free slot at the rally point
    else if(u.def.naval){orderMove([u],u.x+(rnd()-.5)*14,u.z+(rnd()-.5)*14,false);}
    else if(u.def.air)orderMove([u],z.x+Math.cos(ang)*rr,z.z+Math.sin(ang)*rr,false);
    else parkMove(u,z.x+Math.cos(ang)*rr,z.z+Math.sin(ang)*rr,false);
  }
  function updateFacilities(dt){
    for(const z of G.zones){
      if(z.owner===null)continue;
      const busy=z.contested||G.time-z.threatT<CAP.threatPause;
      for(const p of z.plots){
        const f=p.fac;if(!f)continue;
        if(f.state!=='ready'){
          if(busy)continue;
          if(f.state==='building'){const n=builders(p);f.crew=n;if(!n)continue;f.t+=dt*Math.pow(n,BLD.stack)*(G.units.some(u=>u.alive&&u.building&&u.job&&u.job.pi===p.i&&u.job.zid===z.id&&u.flagW>G.time)?FB.wave:1)*(G.civ?civBuildK(z.owner):1);}else f.t+=dt;
          if(f.t<f.T)continue;
          const was=f.state;f.state='ready';f.t=0;
          if(was==='building'){if(!p.blocked)blockPlot(p,true);if(isDefence(f.type))makePillbox(z,p);{const F=(BALANCE.plotFoot||{})[f.type];craterFill(p.x,p.z,F?Math.max(F[0],F[1])+3:6);}}   // (v26.10) building over a crater fills it in
          if(isDefence(f.type)&&f.unit&&f.unit.alive){f.unit.maxHp=f.unit.hp=f.unit.def.hp*(f.level>1?BALANCE.upgradedDefenceHp:1)*(f.level>2?BALANCE.aaL3.hpK:1);}
          if(p.body&&p.body.alive&&f.level>1&&was==='upgrading'){const k=p.body.hp/p.body.maxHp;p.body.maxHp=Math.round(p.body.maxHp*BALANCE.buildingHp.lvl2);p.body.hp=p.body.maxHp*k;}
          const D=FACILITIES[f.type];f.prodT=D.prod?UTYPES[D.prod.seq[0]].build*PR.afterBuild:0;
          emit('facility',p,z);
          if(z.owner===0)log(`${D.name}${f.level>1?' upgrade':''} finished at ${z.name}`,0);
          continue;
        }
        const D=FACILITIES[f.type];if(!D.prod)continue;
        if(busy){f.pstate='paused';continue;}
        if(f.downT>G.time){f.pstate='damaged';continue;}   // knocked out by bombing
        if(G.rush&&!rushSupply(z)){f.pstate='paused';continue;}   // Rush: only the front sector and the HQ produce
        if(f.type==='hangar'){
          if(planesAt(z)>=planeCap(z)||atCap(z.owner)){f.pstate='full';continue;}
          const type=airType(z.owner,f);f.next=type;f.pstate='building';f.prodT-=dt*(G.civ?civProdK(z.owner):1)*devK(z.owner);if(f.prodT>0)continue;
          // (v25.17) a hangar outside the perimeter: the new plane rolls out onto a free apron stand inside the airbase instead of
          // taxiing through the wall (nearest stand to the hangar; the hangar itself if it is already inside or there is no stand)
          let sx=p.x,sz=p.z;{const W=z.wall,inside=!W||cellZone[cellOf(p.x,p.z)]===z.id+1;if(!inside&&z.air&&z.air.terms){let bt=null,bd=1e9;for(const t of z.air.terms){if(t.u||t.off&&!z.apronUp)continue;const d=Math.hypot(t.x-p.x,t.z-p.z);if(d<bd){bd=d;bt=t;}}if(bt){sx=bt.x;sz=bt.z;}}}
          const u=spawnUnit(type,z.owner,sx,sz);u.homeZone=z;u.pstate='ground';u.landed=true;u.altK=0;u.term=null;
          u.rearmT=u.rearmMax=PR.planeReady;u.repairRate=0;u.ammo=u.def.ammo;u.manual=false;u.ang=Math.atan2(z.z-sz,z.x-sx);u.inHangar=p.i;emit('hangarDoor',p,u);
          f.prodI++;f.prodT=UTYPES[airType(z.owner,f,true)].build*(f.level>1?BALANCE.upgradeSpeed:1)*(PR.jitterMin+rnd()*PR.jitterSpread);
          emit('produced',u,z,p);continue;
        }
        if(fieldCount(z)>=fieldCap(z)||atCap(z.owner)){f.pstate='full';continue;}
        // skip units this base can't field (e.g. heavy tanks in a Town, Monitors at a Port Town)
        let type=null;for(let k=0;k<D.prod.seq.length;k++){const t=D.prod.seq[(f.prodI+k)%D.prod.seq.length];
          if(canField(z,t)){type=t;f.prodI+=k;break;}}
        if(!type){f.pstate='locked';continue;}
        f.next=type;
        f.pstate='building';f.prodT-=dt*(G.civ?civProdK(z.owner):1)*devK(z.owner);if(f.prodT>0)continue;
        f.prodI++;
        const sp=UTYPES[type].naval&&p.water?p.water:{x:p.x+Math.cos(p.ang)*-3,z:p.z+Math.sin(p.ang)*-3};
        const u=spawnUnit(type,z.owner,sp.x,sp.z);u.home=z.id;
        emergeAt(u,z,exitSpot(z,type,null,p));sendOut(u,z);
        let nx=D.prod.seq[f.prodI%D.prod.seq.length];if(!canField(z,nx))nx=type;
        f.prodT=UTYPES[nx].build*(f.level>1?BALANCE.upgradeSpeed:1)*(PR.jitterMin+rnd()*PR.jitterSpread);
        emit('produced',u,z,p);
      }
    }
  }
  // which plane a hangar builds next: the player's choice (or cycle); AI by preference, more interceptors when enemy air is around
  function airType(f,fac,peek){
    if(F[f].player){const m=fac.mode||'cycle';if(m!=='cycle')return m;return ['intc','cas','bomb'][(fac.prodI+(peek?0:0))%3];}
    if(fac.aiNext&&!peek)return fac.aiNext;
    const c=F[f].comp,enemyAir=G.units.some(o=>o.alive&&o.def.plane&&hostile(o.f,f)&&sees(f,o.x,o.z));
    const w=[['intc',c.intc*(enemyAir?2.5:1)],['cas',c.cas],['bomb',c.bomb]];let tot=0;for(const q of w)tot+=q[1];
    let r=rnd()*tot,pick='intc';for(const q of w){r-=q[1];if(r<=0){pick=q[0];break;}}
    fac.aiNext=peek?pick:null;return pick;
  }
  function makePillbox(z,p){
    const type=p.fac.type==='aa'?'aagun':p.fac.type==='flamer'?'flamer':'pillbox';
    const u=spawnUnit(type,z.owner,p.x,p.z);u.x=p.x;u.z=p.z;u.ang=Math.atan2(p.z-z.z,p.x-z.x);
    u.plot=p;u.zone=z;p.fac.unit=u;
    if(p.fac.level>1){u.maxHp=u.hp=UTYPES[type].hp*BALANCE.upgradedDefenceHp*(p.fac.level>2?BALANCE.aaL3.hpK:1);}
  }
  const isDefence=t=>t==='pillbox'||t==='aa'||t==='flamer';
  const SLOT_NAME={mil:'a military',eco:'an economic',fort:'a fortification'};
  function canBuild(f,zid,pi,type){
    {const L=G.civ&&civLocked(f,type);if(L)return `Needs ${L.name} (research it in the Nation screen).`;}
    const z=G.zones[zid],p=plotOf(z,pi),D=FACILITIES[type];
    if(!z||z.owner!==f)return 'You do not own this zone.';
    if(!p)return 'No such plot.';if(p.fac)return 'Plot is occupied.';
    if(D.only&&!D.only.includes(z.type))return `Only at: ${D.only.map(t=>ZTYPES[t].label).join(', ')}.`;
    if(D.port&&!z.port)return 'Only Port bases can build this.';
    if(D.slot!==p.kind)return `Needs ${SLOT_NAME[D.slot]} plot. This one is ${SLOT_NAME[p.kind]} plot.`;
    if(z.contested)return 'Cannot build while the base is under attack.';
    if(D.coastal&&!p.water)return 'Needs a plot by the water.';
    if(isDefence(type)&&atCap(f))return 'Unit cap reached. Pillboxes and AA emplacements count toward it.';
    if(F[f].money<D.cost)return `Need $${D.cost}.`;
    return null;
  }
  function build(f,zid,pi,type){
    const err=canBuild(f,zid,pi,type);if(err)return {ok:false,err};
    const z=G.zones[zid],p=plotOf(z,pi),D=FACILITIES[type];
    F[f].money-=D.cost;
    p.fac={type,level:1,state:'building',t:0,T:D.time,prodT:0,prodI:0,pstate:'idle',unit:null};
    emit('facility',p,z);return {ok:true};
  }
  const maxLvl=f=>f.type==='aa'?3:2;   // (v25.65) AA emplacements go to level III (heavy SAM)
  function upgradeCost(p){return Math.round(FACILITIES[p.fac.type].cost*BALANCE.upgradeCost*(p.fac.level>=2?BALANCE.aaL3.costK:1));}
  function canUpgrade(f,zid,pi){
    const z=G.zones[zid],p=plotOf(z,pi);
    if(!z||z.owner!==f||!p||!p.fac)return 'Nothing to upgrade.';
    if(p.fac.state!=='ready')return 'Still under construction.';
    if(p.fac.level>=maxLvl(p.fac))return 'Fully upgraded.';
    if(z.contested)return 'Cannot build while the zone is under attack.';
    if(F[f].money<upgradeCost(p))return `Need $${upgradeCost(p)}.`;
    return null;
  }
  function upgrade(f,zid,pi){
    const err=canUpgrade(f,zid,pi);if(err)return {ok:false,err};
    const z=G.zones[zid],p=plotOf(z,pi);F[f].money-=upgradeCost(p);
    p.fac.level=Math.min(maxLvl(p.fac),p.fac.level+1);p.fac.state='upgrading';p.fac.t=0;p.fac.T=FACILITIES[p.fac.type].time*BALANCE.upgradeTime;
    emit('facility',p,z);return {ok:true};
  }
  function demolish(f,zid,pi){
    const z=G.zones[zid],p=plotOf(z,pi);if(!z||z.owner!==f||!p||!p.fac)return {ok:false,err:'Nothing to demolish.'};
    const refund=Math.round(FACILITIES[p.fac.type].cost*(p.fac.state==='building'?BALANCE.demolishRefund.building:BALANCE.demolishRefund.built));F[f].money+=refund;
    removePlot(z,p);return {ok:true,refund};
  }
  function fieldCount(z){let n=0;for(const u of G.units)if(u.alive&&u.home===z.id&&u.garrison===null)n++;return n;}
  const DR=BALANCE.drill;
  function drillCost(z){return DR.costs[(z.drill||1)-1];}
  function canDrill(f,zid){const z=G.zones[zid];if(!z||z.owner!==f)return 'Not your base.';if((z.drill||1)>=3)return 'Fully drilled.';
    if(z.drillUp)return 'Already upgrading.';if(z.contested)return 'Cannot upgrade while the base is under attack.';if(F[f].money<drillCost(z))return `Need $${drillCost(z)}.`;return null;}
  function drill(f,zid){const e=canDrill(f,zid);if(e)return {ok:false,err:e};const z=G.zones[zid];F[f].money-=drillCost(z);
    z.drillUp={t:0,T:DR.time[(z.drill||1)-1]};emit('zoneup',z);return {ok:true};}
  // Field Hospital: a one-off upgrade bought in a base's Base tab (triples healing, widens its reach, repairs vehicles)
  const hospLvl=z=>z.hosp===true?1:(z.hosp|0);
  const hospCost=z=>Math.round(BALANCE.heal.hospitalCost*BALANCE.heal.levelCost[Math.min(2,hospLvl(z))]);
  const hospMax=z=>z.type==='town'?BALANCE.heal.hospitalLevels:Math.min(2,BALANCE.heal.hospitalLevels);   // the Hospital Tower is a Town's alone
  function canHosp(f,zid){{const L=G.civ&&civLocked(f,'hosp');if(L)return `Needs ${L.name} (research).`;}const z=G.zones[zid];if(!z||z.owner!==f)return 'Not your base.';if(hospLvl(z)>=hospMax(z))return hospLvl(z)>=BALANCE.heal.hospitalLevels?'Hospital fully upgraded.':'Only Towns can raise a Hospital Tower.';
    if(z.hospUp)return 'Already being set up.';if(z.contested)return 'Cannot upgrade while the base is under attack.';if(F[f].money<hospCost(z))return `Need $${hospCost(z)}.`;return null;}
  function hospital(f,zid){const e=canHosp(f,zid);if(e)return {ok:false,err:e};const z=G.zones[zid],lv=hospLvl(z);F[f].money-=hospCost(z);
    z.hospUp={t:0,T:BALANCE.heal.hospitalTime*BALANCE.heal.levelTime[Math.min(2,lv)],lvl:lv+1};emit('zoneup',z);return {ok:true};}
  function hospTick(dt){for(const z of G.zones){const d=z.hospUp;if(!d)continue;if(z.owner===null){z.hospUp=null;continue;}if(z.contested)continue;
    d.t+=dt;if(d.t>=d.T){z.hosp=d.lvl||1;z.hospUp=null;emit('zoneup',z);if(F[z.owner].player)log(`${z.name}: ${['','Field Hospital','Medical Center','Hospital Tower'][z.hosp]} open`,z.owner);}}}
  function drillTick(dt){for(const z of G.zones){const d=z.drillUp;if(!d)continue;if(z.owner===null){z.drillUp=null;continue;}if(z.contested)continue;
    d.t+=dt;if(d.t>=d.T){z.drill=(z.drill||1)+1;z.drillUp=null;emit('zoneup',z);if(F[z.owner].player)log(`${z.name}: Garrison Drill ${z.drill===2?'II':'III'} complete`,z.owner);}}}
  // ---- base turrets (Garrison Drill) ----
  const TRT=BALANCE.turrets,APR=BALANCE.apron;
  if(!TRT._thin){TRT._thin=1;const M=TRT.mounts.fortress;for(const q of M.sentry.concat(M.siege)){const r=fortThinPt(q[0],q[2],FORT_LAYOUT.k);q[0]=+r[0].toFixed(3);q[2]=+r[1].toFixed(3);}}   // follow the thinner walls
  // the turret mounts a base has at Drill level L: [{a,b,h (above the base floor),tier,la (local facing)}]
  function turretMounts(z,L){const W=z.wall,out=[];L=L==null?(z.owner==null?1:(z.drill||1)):L;if(L<2||!W)return out;const cap=TRT.cap[z.type]||1;
    if(W.light){for(const t of W.towers){if((t[4]||0)>L)continue;out.push({a:t[0],b:t[1],h:W.towerH+TRT.towerTop,tier:Math.min(L>=3?2:1,cap),la:Math.atan2(-t[3],-t[2])});}}
    else{const M=TRT.mounts[z.type];if(M){for(const m of M.sentry)out.push({a:m[0],b:m[2],h:m[1]*wallKY(z)+(z.type==='fortress'?TRT.lift.fort2:TRT.lift[2]),tier:Math.min(2,cap),la:-m[3]});
      if(L>=3)for(const m of M.siege)out.push({a:m[0],b:m[2],h:m[1]*wallKY(z)+TRT.lift[3],tier:Math.min(3,cap),la:-m[3]});}}
    return out;}
  function placeTurret(z,i,m,hpK){const type='bt'+m.tier+(z.tspec[i]||''),p=wallWorld(z,m.a,m.b);const u=spawnUnit(type,z.owner,p.x,p.z);
    u.x=u.lx=u.ax=p.x;u.z=u.lz=u.az=p.z;u.mountY=z.y+m.h;u.ang=(z.gate||0)+m.la;u.tzone=z.id;u.slot=i;if(hpK!=null)u.hp=u.maxHp*hpK;z.turrets[i]=u;return u;}
  // bring a base's turrets in line with its Drill level and specialisations; rebuild destroyed ones once the timer runs out
  function syncTurrets(z,tick){z.turrets=z.turrets||[];z.tspec=z.tspec||[];z.trebT=z.trebT||[];if(z.owner==null)z.tbuild=null;const want=z.owner==null?[]:turretMounts(z);
    for(let i=0;i<Math.max(want.length,z.turrets.length);i++){const m=want[i],u=z.turrets[i];
      if(!m){if(u&&u.alive){u.alive=false;emit('turretGone',u);}z.turrets[i]=null;z.tspec[i]=null;z.trebT[i]=0;continue;}
      const type='bt'+m.tier+(z.tspec[i]||'');
      if(u&&u.alive){if(u.f===z.owner&&u.type===type)continue;const k=u.f===z.owner?u.hp/u.maxHp:1;u.alive=false;emit('turretGone',u);placeTurret(z,i,m,k);continue;}
      if(!u){placeTurret(z,i,m,null);continue;}}   // a new mount (Drill upgrade): the turret comes with it
    // destroyed turrets: nothing happens while the base is under attack; after `quiet` s of peace the crews put up scaffolding and
    // rebuild them one by one, the most powerful first
    const dead=[];want.forEach((m,i)=>{const u=z.turrets[i];if(u&&!u.alive)dead.push(i);});
    if(z.tbuild&&!dead.includes(z.tbuild.i))z.tbuild=null;
    if(!dead.length||z.contested||G.time-z.threatT<TRT.quiet)return;
    if(!z.tbuild){dead.sort((a,b)=>want[b].tier-want[a].tier||a-b);const i=dead[0];z.tbuild={i,t:0,T:TRT.buildTime[want[i].tier]||12};emit('zoneup',z);return;}
    if(!tick)return;z.tbuild.t+=1;if(z.tbuild.t>=z.tbuild.T){const i=z.tbuild.i;z.tbuild=null;const nu=placeTurret(z,i,want[i],null);emit('turretBack',nu,z);emit('zoneup',z);}}
  let trtT=0;
  function turretTick(dt){trtT-=dt;if(trtT>0)return;trtT=1;
    for(const z of G.zones){if(z.owner===null&&!(z.turrets&&z.turrets.some(u=>u&&u.alive)))continue;syncTurrets(z,true);
      const fac=z.owner!=null&&F[z.owner];if(!fac||fac.player||!fac.ai)continue;   // the AI specialises its turrets for what it is fighting
      for(let i=0;i<z.turrets.length;i++){const u=z.turrets[i];if(!u||!u.alive||z.tspec[i])continue;const c=TRT.specCost[u.def.tier];if(fac.money<c*TRT.aiAt)break;
        let air=0,veh=0,inf=0;for(const o of G.units){if(!o.alive||!hostile(o.f,fac.id)||o.def.static||o.def.covert)continue;if(isAir(o))air++;else if(isVeh(o))veh++;else inf++;}
        const tot=air+veh+inf||1,sp=air/tot>.22&&!z.tspec.includes('aa')?'aa':veh/tot>.4?'av':'ai';tspecDo(fac.id,z.id,i,sp);break;}}}
  function canTspec(f,zid,slot,spec){const z=G.zones[zid];if(!z||z.owner!==f)return 'Not your base.';const u=z.turrets&&z.turrets[slot];
    if(!u||!u.alive)return 'No turret there.';if(!TRT.specs[spec])return 'Unknown specialisation.';if(z.tspec[slot])return 'Already specialised.';
    const c=TRT.specCost[u.def.tier];if(F[f].money<c)return `Need $${c}.`;return null;}
  function tspecDo(f,zid,slot,spec){const e=canTspec(f,zid,slot,spec);if(e)return {ok:false,err:e};const z=G.zones[zid];F[f].money-=TRT.specCost[z.turrets[slot].def.tier];
    z.tspec[slot]=spec;syncTurrets(z);emit('tspec',z,slot,spec);return {ok:true};}
  // (v25.7) the Fortress Artillery Battery: each gun pit is bought on its own; the gun is built, belongs to the base (a new owner gets
  // nothing until they buy it again) and is rebuilt a while after it is destroyed, when the base is quiet
  const BAT=BALANCE.manning.battery;
  function canBattery(f,zid,i){const z=G.zones[zid];if(!z||z.owner!==f)return 'Not your base.';if(z.type!=='fortress'||!FORT_LAYOUT.v2)return 'Only a Fortress has gun pits.';
    if(!(i>=0&&i<FORT_LAYOUT.pits.length))return 'No such gun pit.';z.battery=z.battery||[];if(z.battery[i])return 'That pit already has its gun.';
    if(z.contested)return 'Cannot build while the base is under attack.';if(F[f].money<BAT.cost)return `Need $${BAT.cost}.`;return null;}
  function battery(f,zid,i){const e=canBattery(f,zid,i);if(e)return {ok:false,err:e};const z=G.zones[zid];F[f].money-=BAT.cost;z.battery[i]={t:0,T:BAT.build,u:null};emit('zoneup',z);return {ok:true};}
  function batteryTick(){for(const z of G.zones){if(!z.battery)continue;
    z.battery.forEach((b,i)=>{if(!b)return;if(z.owner==null){if(b.u&&b.u.alive)b.u.alive=false;z.battery[i]=null;return;}
      if(b.u&&b.u.alive)return;if(b.u&&!b.u.alive){b.u=null;b.t=0;b.T=BAT.rebuild;emit('zoneup',z);}
      if(z.contested)return;b.t+=WB.autoEvery;if(b.t<b.T)return;
      const q=FORT_LAYOUT.pits[i],w=fortW(z,q[0],q[1]),u=spawnUnit('fbat',z.owner,w.x,w.z);u.x=u.lx=u.ax=w.x;u.z=u.lz=u.az=w.z;u.ang=Math.atan2(w.z-z.z,w.x-z.x);u.tang=u.ang;u.tzone=z.id;u.fbat=i;{const W=z.wall,R=(W.ap+W.thick)/Math.cos(Math.PI/8)+1.4+BAT.deadPad;u.zone=o=>Math.hypot(o.x-z.x,o.z-z.z)>R;}   // (v25.8) a dead zone round the base: attackers at the walls are safe from it
      b.u=u;emit('zoneup',z);if(F[z.owner].player)log(`${z.name}: battery gun ${i+1} ready`,z.owner);});}}
  // Airbase apron: more refuel / rearm stands (the SIM's terminals)
  function apronStands(z){return APR.stands[z.apron||0];}
  function setStands(z){if(!z.air)return;const n=apronStands(z);z.air.terms.forEach((t,k)=>{t.off=k>=n;});}
  function canApron(f,zid){const z=G.zones[zid];if(!z||z.owner!==f)return 'Not your base.';if(!z.air)return 'Only Airbases have an apron.';
    if((z.apron||0)>=APR.cost.length)return 'Apron fully built.';if(z.apronUp)return 'Already building.';if(z.contested)return 'Cannot upgrade while the base is under attack.';
    const c=APR.cost[z.apron||0];if(F[f].money<c)return `Need $${c}.`;return null;}
  function apron(f,zid){const e=canApron(f,zid);if(e)return {ok:false,err:e};const z=G.zones[zid];F[f].money-=APR.cost[z.apron||0];z.apronUp={t:0,T:APR.time[z.apron||0]};emit('zoneup',z);return {ok:true};}
  function apronTick(dt){for(const z of G.zones){const d=z.apronUp;if(!d)continue;if(z.owner===null){z.apronUp=null;continue;}if(z.contested)continue;
    d.t+=dt;if(d.t>=d.T){z.apron=(z.apron||0)+1;z.apronUp=null;setStands(z);emit('zoneup',z);if(F[z.owner].player)log(`${z.name}: apron extended to ${apronStands(z)} rearm stands`,z.owner);}}}
  // Recall garrison: a base's own troops (the ones it raised) that are away (out of the ring, off its garrison, or on another
  // base's walls) march back, rejoin its garrison and take their posts again (walls and pits are manned by autoMan once they arrive)
  function garrisonAway(z){const P=BALANCE.drill.recallPad;return G.units.filter(u=>u.alive&&u.zoneMade===z.id&&u.f===z.owner&&!u.def.static&&u.aboard==null&&!u.stowed&&
    (u.garrison!==z.id||Math.hypot(u.x-z.x,u.z-z.z)>z.r+P||(u.man&&u.man.zid!==z.id)));}
  function recallGarrison(f,z){if(!z||z.owner!==f)return 0;const us=garrisonAway(z);if(!us.length)return 0;
    for(const u of us){if(u.man&&u.man.zid!==z.id){u.man.my=0;unman(u);}u.guard=null;u.area=null;u.formId=null;u.capV=null;u.group=null;u.forced=null;u.target=null;}
    const far=us.filter(u=>Math.hypot(u.x-z.x,u.z-z.z)>z.r*.6);if(far.length)orderMove(far,z.x,z.z,false);
    for(const u of us){u.garrison=z.id;u.home=z.id;if(!far.includes(u))setIdle(u);}
    emit('recall',z,us.length);return us.length;}
  let scrClock=0;
  function scrambleTick(dt){scrClock+=dt;if(scrClock<1)return;scrClock=0;
    for(const z of G.zones){if(z.type!=='airbase'||z.owner===null||!z.air)continue;const f=z.owner;let bd=AIR.scrambleR,t=null;
      for(const o of airborneHostiles(f)){if(!nearFriendlyZone(f,o.x,o.z,AIR.scrambleLand))continue;const d=Math.hypot(o.x-z.x,o.z-z.z)*(o.def.armor==='hair'||o.def.armor==='ship'?AIR.heavyNear:1);if(d<bd){bd=d;t=o;}}
      if(t){const was=z.scrT>G.time-3;z.scrT=G.time+2.5;z.scrTgt=t;if(!was)emit('scramble',z,t);}}}
  // (v26.27) settle: idle ground units that ended up on top of a friend (start garrisons, leftovers, captures) step to a free slot
  let setClock=0;
  function settleTick(dt){setClock+=dt;if(setClock<2)return;setClock=0;const L=BALANCE.lots,idle=G.units.filter(u=>u.alive&&u.mode==='idle'&&!u.def.static&&!u.def.naval&&!isAir(u)&&!u.def.builder&&!u.emerge&&!(u.path&&u.path.length)&&!u.cpath&&!u.target&&!u.man&&!u.guard&&!u.job);
    for(let i=0;i<idle.length;i++){const u=idle[i],s=u.def.armor==='inf'?L.parkInf:L.parkVeh;let clash=false;
      for(let j=0;j<i;j++){const o=idle[j];if(o.f!==u.f)continue;const r=(s+(o.def.armor==='inf'?L.parkInf:L.parkVeh))*.4;if(Math.abs(o.x-u.x)<r&&Math.abs(o.z-u.z)<r&&Math.hypot(o.x-u.x,o.z-u.z)<r){clash=true;break;}}
      if(!clash&&!nearHatch(u.x,u.z,BALANCE.lots.hatch-1))continue;const pk=parkSlot(u,u.ax,u.az);
      if(u.garrison!==null){const z=G.zones[u.garrison];if(z&&Math.hypot(pk.x-z.x,pk.z-z.z)>z.r)continue;}
      u.ax=pk.x;u.az=pk.z;u.park=pk;}}
  function produce(dt){
    scrambleTick(dt);settleTick(dt);drillTick(dt);hospTick(dt);apronTick(dt);turretTick(dt);
    for(const z of G.zones){
      if(z.owner===null){z.prodState='idle';continue;}
      const fac=F[z.owner],P=ZTYPES[z.type].prod;
      if(z.contested||G.time-z.threatT<CAP.threatPause){z.prodState='paused';continue;}
      if(G.rush&&allied(z.owner,G.rush.def)){const S=rushActive();if(!S||!S.zones.includes(z.id)){z.prodState='idle';continue;}}   // Rush: only the front sector raises troops
      // a player's Rally All flag wins over garrison top-up: every new unit heads to the flag
      // hard cap: the base keeps at most `garrison` of its own troops alive, wherever they have been sent
      const GC=garrisonCap(z);let made=0;for(const u of G.units)if(u.alive&&u.zoneMade===z.id)made++;
      if(made>=GC){z.prodState='full';continue;}
      const gNeed=garrisonCount(z)<GC&&!(fac.player&&(!fac.autoGarrison||(fac.rally&&!z.rally)));
      if(atCap(z.owner)){z.prodState='full';continue;}
      z.prodState='building';
      z.prodT-=dt*(G.civ?civProdK(z.owner):1)*devK(z.owner);if(z.prodT>0)continue;
      const type=garrisonType(z);
      if(fac.player&&fac.hr<UTYPES[type].hr){z.prodState='nomp';z.prodT=0;z.nextType=type;continue;}   // (v25.59, Keegan) garrison troops cost manpower like any recruit: wait until it is there
      if(fac.player)fac.hr-=UTYPES[type].hr;z.prodI++;z.nextType=null;
      const a=rnd()*6.28;
      const u=spawnUnit(type,z.owner,z.x+Math.cos(a)*1.5,z.z+Math.sin(a)*1.5);
      u.home=z.id;u.zoneMade=z.id;u.garFlag=true;emergeAt(u,z,exitSpot(z,type,{garrison:gNeed}));
      if(gNeed){u.garrison=z.id;toughen(u,z);const r=z.r*(.3+rnd()*.5),b=rnd()*6.28;const pk=u.def.air?{x:z.x+Math.cos(b)*r,z:z.z+Math.sin(b)*r}:parkSlot(u,z.x+Math.cos(b)*r,z.z+Math.sin(b)*r);u.ax=pk.x;u.az=pk.z;u.park=pk;}
      else sendOut(u,z);
      // dearer troops take longer to raise (a tank about twice as long as a rifleman)
      const nx=garrisonType(z);z.nextType=nx;const ev=P.every*BALANCE.drill.slow/BALANCE.drill.speed[(z.drill||1)-1]*Math.min(2.4,Math.max(1,Math.sqrt(UTYPES[nx].cost/30)));z.prodT=ev*(PR.jitterMin+rnd()*PR.jitterSpread);z.prodEvery=ev;
      emit('produced',u,z);
    }
  }

  // ---- economy ----
  // what one base earns per economy divisor: its type's income (Port Towns trade more) plus its economic buildings
  function zoneYield(z){const ZT=ZTYPES[z.type],trade=z.port&&z.type==='town'?BALANCE.port.tradeMult:1;
    const zm=zoneMult(z)*(z.growUntil>G.time?BALANCE.civ.growK:1);let income=ZT.income*trade*zm,mp=ZT.mp*zm;   // a city pays cityMult x a plain town
    for(const p of z.plots){const f=p.fac;if(!f||f.state!=='ready'||f.downT>G.time)continue;const D=FACILITIES[f.type];
      if(D.income)income+=D.income*f.level*ZT.ecoMult*(D.trade?trade:1);if(D.manpower)mp+=D.manpower*f.level*ZT.ecoMult;}
    return {income,mp};}
  let econT=0;
  function economy(dt){
    econT+=dt;if(econT<1)return;econT-=1;
    airWarnTick();zepDownTick();if(GARL)garEcon();if(G.relays.length)relayTick();
    if(G.sectors.length)sectorTick();
    if(G.rush)rushTick();
    for(const fac of F){
      let inc=0,hr=0,zn=0;
      for(const z of G.zones)if(z.owner===fac.id){const y=zoneYield(z);inc+=y.income;hr+=y.mp;zn++;}
      if(G.civ){inc*=civIncK(fac.id);hr*=civManK(fac.id);}
      if(G.rush){if(allied(fac.id,G.rush.att))inc=inc*RU.attIncome+RU.attStipend*EC.incomeDiv;else inc=inc*RU.defIncome+(RU.defStipend+RU.defStipendSector*G.rush.sector)*EC.incomeDiv;}
      if(G.horde){fac.income=inc;fac.hrInc=hr;}   // horde mode: paid in a lump when the round ends (hordePay)
      else if(fac.player){fac.money+=inc/EC.incomeDiv;fac.hr+=hr/EC.manpowerDiv;fac.income=inc;fac.hrInc=hr;}
      else{const over=Math.max(EC.aiOverMin,Math.min(EC.aiOverMax,EC.aiOverBase-EC.aiOverPerZone*zn));fac.money+=(inc/EC.incomeDiv*over+(zn<=EC.aiUnderdogZones?EC.aiUnderdogBonus:EC.aiStipend))*(opts.easyAI?.55:BALANCE.ai.difficulty[fac.diff||'hard'].income);fac.income=Math.round(inc*over);} // overextension / underdog
      for(let g=0;g<NF;g++){if(!hostile(g,fac.id))continue;fac.aggro[g]=Math.max(AGGRO_FLOOR,fac.aggro[g]-(fac.aggro[g]-AGGRO_FLOOR)*AG.decay);}
    }
  }

  // ---- recruiting ----
  function ownsType(f,t){return G.zones.some(z=>z.owner===f&&z.type===t);}
  function unitCount(f){let n=0;for(const u of G.units)if(u.alive&&u.f===f&&!u.def.struct&&!u.def.rail&&!u.def.bturret&&!u.def.cvsys)n++;return n;}
  function pendingDefences(f){let n=0;for(const q of G.zones)if(q.owner===f)for(const pl of q.plots)if(pl.fac&&pl.fac.state==='building'&&isDefence(pl.fac.type))n++;return n;}
  // the unit cap counts live units plus pillbox / AA sites under construction (each will become a unit)
  function atCap(f){return unitCount(f)+pendingDefences(f)+queued(f)>=(F[f].player?UNIT_CAP:AI_CAP);}
  function canRecruit(f,type,zid){
    const fac=F[f],def=UTYPES[type],z=G.zones[zid];
    if(!z||z.owner!==f)return 'Pick a base you own to deploy from.';
    if(G.rush&&!rushSupply(z))return `Rush: the defenders deploy only at the front (sector ${rushActive()?rushActive().name:''}) or their HQ.`;
    if(!canField(z,type)){const lab=(z.port?'Port ':'')+ZTYPES[z.type].label;
      return `${z.name} is a ${lab}: it can't field ${def.name}s. Available at: ${whereFielded(type)}.`;}
    if(z.contested)return `${z.name} is under attack. Deploy elsewhere.`;
    {const need=facsFor(type);if(need.length&&!need.some(k=>hasFac(z,k)))return `Needs a finished ${need.map(k=>FACILITIES[k].name).join(' or ')} at ${z.name}.`;}
    if(def.req==='dockyard'&&!dockyardOf(z))return `Build a Dockyard on a waterside plot of ${z.name} to launch ${def.name}s.`;
    if(def.req==='helipad'&&!hasFac(z,'helipad'))return `Needs a finished Helipad at ${z.name}.`;
    if(def.mega&&(G.units.some(u=>u.alive&&u.f===f&&u.type===type)||G.zones.some(z=>(z.rq||[]).some(q=>q.f===f&&q.type===type))))return `You already have a ${def.name} (or one on order): one at a time.`;   // (26.51) one on order counts too
    if(fac.money<def.cost)return `Need $${def.cost}.`;
    if(fac.player&&fac.hr<def.hr)return `Need ${def.hr} manpower.`;
    if(atCap(f))return 'Unit cap reached.';
    if(z.rq&&z.rq.length>=BALANCE.recruitQ.max)return `${z.name}'s training queue is full (${BALANCE.recruitQ.max}).`;
    if(def.builder){const r=roverSlots(z);if(r.n>=r.cap)return `${z.name} already has its ${r.cap} Construction Rover${r.cap>1?'s':''} (${r.n}/${r.cap}).`;}
    return null;
  }
  function recruit(f,type,zid,pi){
    const err=canRecruit(f,type,zid);if(err)return {ok:false,err};
    const fac=F[f],def=UTYPES[type],z=G.zones[zid];
    fac.money-=def.cost;if(fac.player)fac.hr-=def.hr;
    const src=exitOf(z,type,pi),T=Math.max(2,def.build*BALANCE.recruitQ.k);
    (z.rq=z.rq||[]).push({type,f,src:src.key,pi:src.p?src.p.i:null,t:0,T,to:null,id:G.nextId++});
    return {ok:true,queued:true,item:z.rq[z.rq.length-1]};
  }
  // where a unit trained at base z comes out: its production building's door, the helipad, the dockyard, or the base's deploy hatch
  // ---- where new units come out: the centre of their base (Halo Wars style) ----
  // Fortress: ground units leave the keep's vehicle bay and cross the courtyard out of the gate; aircraft rise out of the blast door in the
  // landing pad. HQ: the keep's great door. Other bases: a lift hatch by the centre. Boats still launch from the Dockyard.
  function fortW(z,lx,lz){const k=FORT_LAYOUT.k;return wallWorld(z,lx*k,lz*k);}
  function hatchSpot0(z){const a=(z.gate||0),d=z.type==='hq'?z.r*.55:Math.max(3.4,z.r*.6);   // by the centre, toward the gate (a town's bell tower stands in the middle)
    if(z.type==='hq'){const b=a+1.1;return {x:z.x+Math.cos(b)*d,z:z.z+Math.sin(b)*d,a:b};}
    return {x:z.x+Math.cos(a)*d,z:z.z+Math.sin(a)*d,a};}
  // (v26.27) the deploy hatch sits on clear, open ground: the first spot near its usual place with room all round (no walls, city
  // blocks, airfield or props), chosen once and kept, so troops and the renderer agree where it is
  function hatchSpot(z){if(z.hatch)return z.hatch;const h0=hatchSpot0(z);if(!G.zones.every(o=>o.gate!=null||o.type==='fortress'))return h0;
    const clear=(x,zz)=>{if(!passable(x,zz)||heightAt(x,zz)<.7)return false;for(let b=0;b<TAU;b+=.785){const px=x+Math.cos(b)*2.6,pz=zz+Math.sin(b)*2.6;if(!passable(px,pz)||heightAt(px,pz)<.7)return false;}
      if(wallCell){for(let b=0;b<TAU;b+=.524)for(const rr of [1.4,2.8,3.6]){const c=cellOf(x+Math.cos(b)*rr,zz+Math.sin(b)*rr);if(c>=0&&wallCell[c])return false;}}if(inCorr(x,zz,3))return false;if(G.city&&G.city.some(c=>Math.hypot(c.x-x,c.z-zz)<c.br*1.5+4.2))return false;if(map.props&&propsAt(x,zz,2.8).length)return false;return true;};
    let best=h0;for(let ring=0;ring<6;ring++){let found=null;const n=ring?ring*8:1;
      for(let k=0;k<n&&!found;k++){const a=h0.a+k/n*TAU,x=h0.x+Math.cos(a)*ring*2.2,zz=h0.z+Math.sin(a)*ring*2.2;if(Math.hypot(x-z.x,zz-z.z)>z.r+2)continue;if(clear(x,zz))found={x,z:zz,a:h0.a};}
      if(found){best=found;break;}}
    if(G.time>0)z.hatch=best;return best;}   // cached once the battle runs (the walls, city and props all exist by then)
  function nearHatch(x,zz,r){for(const z of G.zones){if(z.type==='fortress')continue;if(!z.hatch)hatchSpot(z);if(!z.hatch)continue;if(Math.abs(z.hatch.x-x)<r&&Math.abs(z.hatch.z-zz)<r&&Math.hypot(z.hatch.x-x,z.hatch.z-zz)<r)return true;}return false;}
  // (v26.27) a building's own door: where a unit it trains appears (inside, behind the roll-up door) and the lane it leaves along
  function bayExit(p,type){const L=BALANCE.lots,b=L.bay[p.fac&&p.fac.type];if(!b)return null;const def=UTYPES[type],R=BALANCE.recruitQ,k=L.bayK;
    const c=Math.cos(p.ang||0),sn=Math.sin(p.ang||0),ux=c,uz=sn,vx=-sn,vz=c,dx=p.x+vx*b[0]*k-ux*b[1]*k,dz=p.z+vz*b[0]*k-uz*b[1]*k;
    const fx=dx+ux*1.1,fz=dz+uz*1.1,lane=L.lane+(L.prod.includes(p.fac.type)?L.apron:0),off=(rnd()-.5)*(def.armor==='inf'?1.6:.6);
    const t=snapPassable(dx-ux*lane+vx*off,dz-uz*lane+vz*off,pass),dist=Math.hypot(t.x-fx,t.z-fz),ground=def.armor==='inf'?'walk':'drive';
    return {kind:ground,fx,fz,tx:t.x,tz:t.z,T:R.door+dist/Math.max(2,def.speed*R.exitSpeed),pi:p.i};}
  // the queue lane a unit trains in: the building that trains it (so a Barracks and a Motor Pool work side by side), else the base itself
  function exitOf(z,type,pi){const def=UTYPES[type],ok=fc=>fc&&fc.state==='ready'&&fc.type!=='hangar'&&FACILITIES[fc.type].prod&&(FACILITIES[fc.type].prod.seq.includes(type)||(FACILITIES[fc.type].manual||[]).includes(type));
    if(def.naval){const d=dockyardOf(z);if(d)return {key:'p'+d.i,p:d};}
    if(pi!=null){const p=plotOf(z,+pi);if(p&&ok(p.fac))return {key:'p'+p.i,p};}
    for(const p of z.plots)if(ok(p.fac))return {key:'p'+p.i,p};
    return {key:'base',p:null};}
  // the exit itself: where a unit appears, where it walks to, and how (walk / drive / rise / lift / float)
  function exitSpot(z,type,opt,bp){const def=UTYPES[type],R=BALANCE.recruitQ,FL=FORT_LAYOUT,gar=opt&&opt.garrison;
    // (v26.42, Keegan) units always come out of the settlement's own bays and doors (keep door, fortress bay, deploy hatch), never out of the outbuildings
    const ground=def.armor==='inf'?'walk':'drive';
    if(def.naval){const d=dockyardOf(z);const w=d?d.water:{x:z.x,z:z.z};return {kind:'float',fx:w.x,fz:w.z,tx:w.x,tz:w.z,T:R.float,pi:d?d.i:-1};}
    if(z.type==='fortress'){
      if(def.air){const c=fortW(z,FL.pad.x,FL.pad.z);return {kind:'rise',fx:c.x,fz:c.z,tx:c.x,tz:c.z,T:R.rise,pi:-4};}
      const a=fortW(z,FL.bay.x,0),o=(rnd()-.5)*2.4,b=gar?fortW(z,FL.courtX+rnd()*2,(rnd()<.5?-1:1)*(2.4+rnd()*1.2)):fortW(z,FL.gateOut,o);
      const t=snapPassable(b.x,b.z,pass),dist=Math.hypot(t.x-a.x,t.z-a.z);
      return {kind:ground,fx:a.x,fz:a.z,tx:t.x,tz:t.z,T:R.door+dist/Math.max(2,def.speed*R.exitSpeed),pi:-3};}
    if(z.type==='hq'&&!def.air){if(z.walled){const d=wallWorld(z,z.wall.keepDoor,0),o=wallWorld(z,z.wall.keepDoor+4.5,(rnd()-.5)*2),t=snapPassable(o.x,o.z,pass);return {kind:ground,fx:d.x,fz:d.z,tx:t.x,tz:t.z,T:R[ground]+.6,pi:-2};}
      const t=snapPassable(z.x+(rnd()-.5)*2,z.z+6.5,pass);return {kind:ground,fx:z.x,fz:z.z+1.2,tx:t.x,tz:t.z,T:R[ground]+.6,pi:-2};}
    const h=hatchSpot(z);
    if(def.air)return {kind:'rise',fx:h.x,fz:h.z,tx:h.x,tz:h.z,T:R.rise,pi:-1};
    const o=h.a+(rnd()-.5)*1.4,t=snapPassable(h.x+Math.cos(o)*3.2,h.z+Math.sin(o)*3.2,pass);
    return {kind:'lift',fx:h.x,fz:h.z,tx:t.x,tz:t.z,T:R.lift,pi:-1};}
  // put a finished unit at its exit and start its emerge animation (the sim moves it out; the renderer draws doors, hatches and the lift)
  function emergeAt(u,z,ex){
    u.x=ex.tx;u.z=ex.tz;u.lx=ex.tx;u.lz=ex.tz;u.ax=ex.tx;u.az=ex.tz;if(ex.kind!=='rise'&&ex.kind!=='float')u.ang=Math.atan2(ex.tz-ex.fz,ex.tx-ex.fx);
    u.emerge={k:ex.kind,t:0,T:ex.T,fx:ex.fx,fz:ex.fz,tx:ex.tx,tz:ex.tz,zid:z.id,pi:ex.pi};emit('emerge',u,z);return u;}
  function emergeTick(u,dt){const e=u.emerge;e.t+=dt;const k=Math.min(1,e.t/e.T),D=BALANCE.recruitQ.door;let m=0;
    if(e.k==='walk'||e.k==='drive')m=Math.max(0,Math.min(1,(e.t-D)/(e.T-D)));
    else if(e.k==='lift')m=Math.max(0,(k-.6)/.4);
    if(e.k==='lift')m=m*m*(3-2*m);else if(e.k!=='rise')m=m<.15?m*m/.3:m>.9?1-(1-m)*(1-m)/.2:m;   // ease out of the door, steady across the yard
    u.x=e.fx+(e.tx-e.fx)*m;u.z=e.fz+(e.tz-e.fz)*m;u.lx=u.x;u.lz=u.z;
    if(k>=1)u.emerge=null;}
  // how high an emerging unit sits relative to the ground (below it while it comes up a hatch)
  function emergeY(u){const e=u.emerge,k=Math.min(1,e.t/e.T);
    if(e.k==='rise'){const z=G.zones[e.zid],g=Math.max(0,heightAt(e.fx,e.fz),z&&z.type==='fortress'?z.y+.14*FORT_LAYOUT.ky:-1e9);if(k<.42)return g-2.6+2.9*(k/.42);const q=(k-.42)/.58;return g+.3+((u.def.alt||AIR_ALT)-.3)*q*q*(3-2*q);}
    if(e.k==='lift')return heightAt(u.x,u.z)-2.6+2.6*Math.min(1,k/.55);
    return heightAt(u.x,u.z);}
  const devK=f=>G.devtest&&F[f]&&!F[f].player?BALANCE.devtest.aiProdK:1;
  function queued(f){let n=0;for(const z of G.zones)if(z.rq)for(const q of z.rq)if(q.f===f)n++;for(const u of G.units)if(u.lcq&&u.alive&&u.f===f)n+=u.lcq.length;return n;}
  // the training queues: the head item of each exit trains; a lost base refunds what was waiting
  function recruitTick(dt){for(const z of G.zones){const Q=z.rq;if(!Q||!Q.length)continue;
    if(Q.some(q=>q.f!==z.owner)){for(const q of Q){F[q.f].money+=UTYPES[q.type].cost;if(F[q.f].player)F[q.f].hr+=UTYPES[q.type].hr;}z.rq=[];continue;}
    if(z.contested)continue;const seen=new Set();
    for(let i=0;i<Q.length;i++){const q=Q[i];
      const src=exitOf(z,q.type,q.pi);if(src.key!==q.src){q.src=src.key;}   // a building lost or finished: use the exit there is now
      if(seen.has(q.src))continue;seen.add(q.src);
      q.t+=dt*devK(q.f);if(q.t<q.T)continue;
      Q.splice(i,1);i--;
      const u=spawnUnit(q.type,q.f,z.x,z.z);if(UTYPES[q.type].builder)u.roverHome=z.id;if(UTYPES[q.type].lc)u.lcHome=z.id;emergeAt(u,z,exitSpot(z,q.type,null,src.p));
      if(q.to)orderAs(q.f,q.to.amove?'amove':'move',[u.id],q.to.x,q.to.z);
      emit('produced',u,z);}}}
  function unqueue(f,zid,id){const z=G.zones[zid];if(!z||!z.rq)return {ok:false};const i=z.rq.findIndex(q=>q.id===id&&q.f===f);if(i<0)return {ok:false};
    const q=z.rq.splice(i,1)[0];F[f].money+=UTYPES[q.type].cost;if(F[f].player)F[f].hr+=UTYPES[q.type].hr;return {ok:true};}

  // ---- faction AI ----
  // how much enemy air the AI can see (planes and helicopters); drives anti-air purchases
  function enemyAir(f){let n=0;for(const o of G.units)if(o.alive&&isAir(o)&&hostile(o.f,f)&&senses(f,o.x,o.z))n++;return n;}
  function aiBuildList(fac,size,zone){
    const comp=fac.comp,big=G.time>AIB.lateGame,air=enemyAir(fac.id);
    const out=[];
    for(let i=0;i<size;i++){
      let r=rnd(),acc=0,pick='rifle';
      const w={};for(const k in comp)if(UTYPES[k]&&!UTYPES[k].noRecruit&&!UTYPES[k].naval&&(!zone||canField(zone,k)))w[k]=comp[k];
      if(air){w.qaa=(w.qaa||0)*(AIB.aaReact+Math.min(air,AIB.aaReactMax));w.flak=(w.flak||0)*(AIB.aaReact+Math.min(air,AIB.aaReactMax));w.sam=(w.sam||0)*(AIB.aaReact+Math.min(air,AIB.aaReactMax));}   // react to enemy air
      if(!big)w.sam=0;
      if(!big){w.htank=0;w.heli=0;w.how=0;}
      if(G.time<AIB.earlyVehicles){w.tech=0;w.ltank=0;w.spg=0;}
      if(G.time<AIB.earlyMedium)w.mtank=0;
      const tot=Object.values(w).reduce((a,b)=>a+b,0);if(!tot){out.push('rifle');continue;}r*=tot;
      for(const k in w){acc+=w[k];if(r<=acc){pick=k;break;}}
      out.push(pick);
    }
    return out;
  }
  function listCost(l){return l.reduce((s,t)=>s+UTYPES[t].cost,0);}
  function nearestSpawn(fac,x,z,exclude){
    let best=null,bd=1e9;
    for(const q of G.zones){if(q.owner!==fac.id||q.contested||q===exclude)continue;
      const d=Math.hypot(q.x-x,q.z-z)*(q.type==='hq'||q.type==='fortress'?1:AIB.spawnPenalty);if(d<bd){bd=d;best=q;}}
    return best;
  }
  let groupId=1;
  function reserves(fac,x,z,maxD){
    return G.units.filter(u=>u.alive&&u.f===fac.id&&!u.def.static&&!u.def.guns&&!u.def.builder&&u.garrison===null&&u.group===null&&u.mode==='idle'&&Math.hypot(u.x-x,u.z-z)<maxD)
      .sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));
  }
  // garrison troops an offensive may pull out: up to garrisonRaid of each base's garrison (bases under attack keep theirs)
  function DF(fac){return AIB.difficulty[fac.diff||'hard'];}   // this army's difficulty profile
  function raidable(fac){const out=[];
    for(const z of G.zones){if(z.owner!==fac.id||z.contested)continue;
      const g=G.units.filter(u=>u.alive&&u.f===fac.id&&u.garrison===z.id&&!u.def.static&&!u.def.guns&&!u.def.builder&&u.group===null);
      out.push(...g.slice(0,Math.floor(g.length*DF(fac).raid)));}
    return out;}
  function launchGroup(fac,list,spawn,target,kind){
    const units=[];
    const res=reserves(fac,target.x,target.z,kind==='qrf'?AIB.qrfReach:AIB.attackReach);
    // escort attack groups with mobile AA when the enemy has aircraft
    if(enemyAir(fac.id)&&!list.some(t=>UTYPES[t].airOnly)&&list.length>2){
      const c=fac.comp,aa=(c.sam>c.flak&&canField(spawn,'sam'))?'sam':c.flak>0?'flak':c.sam>0&&canField(spawn,'sam')?'sam':null;if(aa)list[list.length-1]=aa;}
    // only what the muster base can field: swap the rest for something it can
    for(let i=0;i<list.length;i++)if(!canField(spawn,list[i]))list[i]=aiBuildList(fac,1,spawn)[0];
    while(list.length&&res.length){units.push(res.shift());list.pop();}
    if(kind==='attack'&&DF(fac).reckless&&!opts.easyAI){const gr=raidable(fac).sort((a,b)=>Math.hypot(a.x-target.x,a.z-target.z)-Math.hypot(b.x-target.x,b.z-target.z));
      while(list.length&&gr.length){const u=gr.shift();u.garrison=null;units.push(u);list.pop();}}
    for(const t of list){
      if(atCap(fac.id))break;   // the AI unit cap applies to new troops bought for an attack or QRF too
      if(fac.money<UTYPES[t].cost)break;
      fac.money-=UTYPES[t].cost;
      const a=rnd()*6.28,r=spawn.r+2+rnd()*4;
      units.push(spawnUnit(t,fac.id,spawn.x+Math.cos(a)*r,spawn.z+Math.sin(a)*r));
    }
    if(!units.length)return null;
    const g={id:groupId++,f:fac.id,units,target:target.id,kind,t:G.time};
    units.forEach(u=>u.group=g.id);
    orderMove(units,target.x,target.z,true);
    fac.ai.groups.push(g);
    return g;
  }
  function chooseTarget(fac,size){
    const DS=AIB.distScale;
    let best=null,bs=-1;
    const zc=new Array(NF).fill(0);for(const z of G.zones)if(z.owner!==null)zc[z.owner]++;
    const avg=G.zones.length/NF;
    const home=G.zones[G.home];
    for(const z of G.zones){
      if(z.owner!==null&&!hostile(z.owner,fac.id))continue;
      if(z.wild)continue;   // Grand Strategy: unclaimed sites are settled by Colonists, not attacked
      if(G.rush&&!rushOpen(z,fac.id))continue;   // Rush: only the current sector's objectives
      const sp=nearestSpawn(fac,z.x,z.z);if(!sp)return null;
      const d=Math.hypot(sp.x-z.x,sp.z-z.z);
      let s=zoneValue(z)/(AIB.distBase+d/DS);
      const pf=fac.prefer||{};s*=(pf[z.type]||1)*(z.port&&pf.port?pf.port:1);   // each army's favourite kind of base
      if(z.sector!=null){const S=G.sectors[z.sector],n=S.zones.length;let mine=0;for(const zi of S.zones)if(G.zones[zi].owner===fac.id)mine++;
        if(n>1)s*=1+(SEC.aiComplete-1)*mine/(n-1);if(S.owner!=null&&S.owner!==fac.id)s*=SEC.aiBreak;}   // finish a sector; break a rival's
      if(z.owner===null)s*=AIB.unclaimed;else s*=(AIB.aggroBase+fac.aggro[z.owner]/AIB.aggroDiv)*Math.pow((zc[z.owner]+1)/(avg+1),AIB.leaderExp); // gang up on the leader
      const lt=fac.lostTo;
      if(lt&&G.time-lt.t<AIB.revengeWindow){
        if(lt.zone===z.id)s*=AIB.retake;               // take it back
        else if(z.owner===lt.f)s*=AIB.titForTat;          // tit for tat on the aggressor
      }
      if(z.owner!==null&&F[z.owner].player&&!opts.easyAI)s*=DF(fac).focus;
      if(z.type==='hq'&&G.time<AIB.hqDelay)s*=AIB.hqEarly;
      if(graceAt(fac.id,z.x,z.z))s*=AIB.grace; // early grace period around the human players' homes
      else if(z.owner!==null&&F[z.owner].player&&G.time<AIB.playerEarlyTime)s*=AIB.playerEarly;
      if(fac.ai.groups.some(g=>g.target===z.id&&g.kind==='attack'))s*=AIB.dogpile;
      const def=knownDefence(fac.id,z);
      s*=size/(size+def*AIB.garrisonWeight);
      s*=AIB.jitterMin+rnd()*AIB.jitterSpread;
      if(s>bs){bs=s;best=z;}
    }
    return best;
  }
  function graceAt(f,x,z){if(G.time>=AIB.graceTime)return false;
    for(let h=0;h<H;h++)if(hostile(f,h)){const hz=G.zones[G.homes[h]];if(Math.hypot(x-hz.x,z-hz.z)<AIB.graceRadius)return true;}return false;}
  function aiThink(fac,dt){
    const ai=fac.ai;
    // the heavy airship: an AI with a Helipad and money to spare orders one (one at a time), after the opening
    if(G.time>AIB.shipStart&&fac.money>UTYPES.airship.cost*1.4&&!G.units.some(u=>u.alive&&u.f===fac.id&&u.type==='airship')&&!G.zones.some(z=>(z.rq||[]).some(q=>q.f===fac.id&&q.type==='airship'))){   // (26.51, Keegan: Devtest's AI had three up) one ordered while another is still in a queue counts too
      const hz=G.zones.find(z=>z.owner===fac.id&&!z.contested&&hasFac(z,'helipad'));if(hz)recruit(fac.id,'airship',hz.id);}
    // groups upkeep
    ai.groups=ai.groups.filter(g=>{
      g.units=g.units.filter(u=>u.alive&&u.group===g.id);
      if(!g.units.length)return false;
      const z=G.zones[g.target];
      if(g.kind==='hold'&&G.rush&&!allied(z.owner,fac.id)){const S=rushActive();if(S){const t=G.zones[S.zones.filter(zi=>allied(G.zones[zi].owner,fac.id))[0]];if(t){g.target=t.id;g.t=G.time;orderMove(g.units,t.x,t.z,true);return true;}}}
      const there=g.kind!=='hold'||g.units.filter(u=>Math.hypot(u.x-z.x,u.z-z.z)<z.r+8).length>=g.units.length*.6;   // a holding force first gets there
      const done=there&&z.owner===fac.id&&(g.kind==='attack'||!z.contested&&G.time-z.threatT>AIB.groupHold);
      if(done&&g.kind==='attack'&&DF(fac).pressOn&&!opts.easyAI&&g.units.length>=AIB.minAttack){
        // press on: leave a token garrison and march straight at the next target
        let room=Math.min(AIB.pressGarrison,garrisonCap(z)-garrisonCount(z));
        g.units=g.units.filter(u=>{if(room>0&&!u.def.air){u.group=null;u.garrison=z.id;room--;return false;}return true;});
        const nt=chooseTarget(fac,g.units.length);
        if(nt&&nt!==z){g.target=nt.id;g.t=G.time;orderMove(g.units,nt.x,nt.z,true);return true;}
      }
      if(done||G.time-g.t>AIB.groupTimeout||G.rush&&g.kind==='attack'&&allied(fac.id,G.rush.att)&&(g.units.length<AIB.minAttack||G.time-g.t>RU.aiGroupLife)){
        // leftovers: fill garrison, rest hold near the zone as a reserve
        let room=garrisonCap(z)-garrisonCount(z);
        for(const u of g.units){u.group=null;if(room>0&&z.owner===fac.id){u.garrison=z.id;room--;}if(u.mode==='idle'){u.ax=u.x;u.az=u.z;}}
        return false;
      }
      if(G.rush&&g.kind==='attack'&&z.walled&&z.gateU&&z.gateU.alive&&hostile(z.gateU.f,fac.id)&&G.time-(g.gateT||-99)>6){g.gateT=G.time;const gu=z.gateU;
        const near=g.units.filter(u=>!u.def.air&&u.forced!==gu&&Math.hypot(u.x-gu.x,u.z-gu.z)<45);const bust=near.filter(u=>u.def.isVeh||u.type==='at');
        orderAttack(bust.length>=2?bust:near.slice(0,Math.ceil(near.length*.6)),gu);}
      // re-issue to stragglers that went idle
      const idle=g.units.filter(u=>u.mode==='idle');
      if(idle.length)orderMove(idle,z.x+(rnd()-.5)*z.r,z.z+(rnd()-.5)*z.r,true);
      return true;
    });
    if(!G.zones.some(z=>z.owner===fac.id))return;
    // train upgrades for the sectors it holds, once it can spare the money
    for(const S of G.sectors){if(S.owner!==fac.id||S.rail==null)continue;const up=S.up[fac.id]||{};
      for(const k of ['armour','guns'])if(!up[k]&&fac.money>(k==='armour'?SEC.armourCost:SEC.gunsCost)*SEC.aiUpgradeAt){trainUpgrade(fac.id,S.zones[0],k);break;}}
    // quick reaction forces
    for(const z of G.zones){
      if(z.owner!==fac.id)continue;
      let threat=0,threatF=null;
      query(z.x,z.z,z.r+AIB.qrfPad,u=>{if(hostile(u.f,fac.id)&&senses(fac.id,u.x,u.z)){threat+=isVeh(u)?AIB.qrfVehThreat:1;threatF=u.f;}});
      if(!threat)continue;
      if(G.time-(ai.qrf[z.id]||-999)<AIB.qrfCooldown)continue;
      if(ai.groups.some(g=>g.target===z.id))continue;
      const size=Math.max(AIB.qrfMin,Math.min(AIB.qrfMax,Math.ceil(threat*AIB.qrfPerThreat)+1));
      const list=aiBuildList(fac,size);
      const nres=Math.min(size,reserves(fac,z.x,z.z,AIB.qrfReach).length);
      if(fac.money<listCost(list.slice(0,size-nres)))continue;
      const sp=nearestSpawn(fac,z.x,z.z,z)||nearestSpawn(fac,z.x,z.z);
      if(!sp)continue;
      ai.qrf[z.id]=G.time;
      launchGroup(fac,list,sp,z,'qrf');
      if(G.units.some(u=>u.group&&u.f===fac.id)&&threatF===0)log(`${fac.short} dispatched a response force to ${z.name}`,fac.id);
    }
    if(G.time>MSL.aiSiloAfter&&fac.money>MSL.siloCost+400&&rnd()<.05){const hq=G.zones.find(q=>q.owner===fac.id&&q.type==='hq'&&!canSilo(fac.id,q.id));if(hq)silo(fac.id,hq.id);}
    if(fac.money>AIB.buildMoney*1.5&&rnd()<.04){const z=G.zones.find(q=>q.owner===fac.id&&(q.type==='hq'||q.type==='fortress')&&!canDrill(fac.id,q.id));if(z)drill(fac.id,z.id);}
    // construction: Construction Rovers build everything
    const myRovers=G.units.filter(u=>u.alive&&u.f===fac.id&&u.def.builder),idleR=myRovers.filter(u=>!u.job&&u.mode!=='move');
    {const hq=G.zones.find(z=>z.owner===fac.id&&z.type==='hq'&&!z.contested);
      if(hq&&myRovers.length<BLD.aiRovers&&fac.money>UTYPES.rover.cost+AIB.buildMoney*.5&&!atCap(fac.id)){const home=[hq,...G.zones.filter(z=>z.owner===fac.id&&z!==hq&&!z.contested)].find(z=>{const r=roverSlots(z);return r.n<r.cap;});
        if(home){fac.money-=UTYPES.rover.cost;const a=rnd()*TAU;const u=spawnUnit('rover',fac.id,home.x+Math.cos(a)*(home.r+3),home.z+Math.sin(a)*(home.r+3));u.roverHome=home.id;}}}
    for(const u of idleR){let best=null,bd=1e9;
      for(const z of G.zones){if(z.owner!==fac.id)continue;for(const p of z.plots)if(p.fac&&p.fac.state==='building'&&!builders(p)){const d=Math.hypot(p.x-u.x,p.z-u.z);if(d<bd){bd=d;best=[z,p];}}}
      if(best)assignBuilders(fac.id,[u.id],best[0],best[1]);}
    const freeR=myRovers.filter(u=>!u.job);
    if(freeR.length&&fac.money>AIB.buildMoney&&rnd()<AIB.buildChance){const BW=AIB.buildWeights;
      const zs=G.zones.filter(z=>z.owner===fac.id&&!z.contested&&z.plots.length<z.budget);
      if(zs.length){
        const z=zs[Math.floor(rnd()*zs.length)],c=fac.comp,air=enemyAir(fac.id),eco=z.type==='town'?BW.townEco:1;
        const n=t=>z.plots.filter(pp=>pp.fac&&pp.fac.type===t).length;
        const W={barracks:c.rifle+c.mg*.5+c.at+(c.sniper||0)+(c.flagb||0),motorpool:c.tech+c.ltank+c.flak+c.mtank+c.htank+c.sam,foundry:c.how+c.spg,helipad:c.heli+(n('helipad')?0:.08),
          hangar:n('hangar')<AIB.maxHangars?c.air*(n('hangar')?1:BW.firstHangar):0,dockyard:n('dockyard')?0:(c.boat+c.monitor)*BW.dockyard*(mapDef.navy||1),flamer:G.time-z.threatT<BW.pillboxWindow?BW.pillboxThreat*.6:BW.pillbox*.6,
          depot:BW.depot*eco,market:BW.market*eco,plant:BW.plant*eco,
          pillbox:G.time-z.threatT<BW.pillboxWindow?BW.pillboxThreat:BW.pillbox,watchtower:FOG&&!n('watchtower')?.35:0,radar:FOG&&z.type==='fortress'&&!n('radar')&&G.time>240?.3:0,aa:(air?BW.aa:0)+(z.type==='airbase'?BW.airbaseAA:0)};
        const opts=[];let tot=0;
        for(const k in W){if(!(W[k]>0)||canPlaceType(fac.id,z.id,k))continue;
          // spots of the right kind that are still open (Dockyards on the water)
          let sp=z.spots.filter(s=>(s.kind===FACILITIES[k].slot||!z.spots.some(t=>t.kind===FACILITIES[k].slot))&&!canPlace(fac.id,z.id,k,s.x,s.z,s.ang));
          if(!sp.length&&FACILITIES[k].coastal){sp=[];   // (v24.2) a Dockyard goes down at the water's edge: walk from each waterside spot toward its water
            for(const s0 of z.spots){if(!s0.water)continue;const dx=s0.water.x-s0.x,dz=s0.water.z-s0.z,L=Math.hypot(dx,dz)||1,ang=Math.atan2(dz,dx);
              for(let d=4;d<L;d+=2){const x=s0.x+dx/L*d,zz=s0.z+dz/L*d;if(!canPlace(fac.id,z.id,k,x,zz,ang)){sp.push({x,z:zz,ang});break;}}}}
          if(!sp.length)continue;
          const w=W[k]*(FACILITIES[k].prod&&n(k)?BW.duplicate:1);opts.push([k,sp[Math.floor(rnd()*sp.length)],w]);tot+=w;}
        let r=rnd()*tot;for(const [k,sp,w] of opts){r-=w;if(r<=0){
          let ro=freeR[0],bd=1e9;for(const u of freeR){const d=Math.hypot(u.x-sp.x,u.z-sp.z);if(d<bd){bd=d;ro=u;}}
          place(fac.id,z.id,k,sp.x,sp.z,sp.ang,[ro.id]);break;}}
      }
    }
    // heavy airship: escorts the nearest offensive (or a defence) once the war has started, limps home to repair when hurt
    for(const sh of G.units){if(!sh.alive||sh.f!==fac.id||sh.def.armor!=='ship')continue;
      const hq=homeOf(fac.id);const base=hq.owner===fac.id?hq:G.zones.find(z=>z.owner===fac.id&&(z.type==='hq'||z.type==='fortress'));
      if(sh.hp<sh.maxHp*AIB.shipRetreat&&base){if(Math.hypot(sh.x-base.x,sh.z-base.z)>base.r&&sh.mode!=='move')orderMove([sh],base.x,base.z,false);sh.aiTask=null;continue;}
      if(sh.aiTask&&ai.groups.includes(sh.aiTask)&&sh.mode!=='idle')continue;
      if(G.time<AIB.shipStart||sh.hp<sh.maxHp*AIB.shipRepairTo&&base&&Math.hypot(sh.x-base.x,sh.z-base.z)<base.r+10)continue;   // finish repairs first
      let best=null,bd=AIB.shipEscortRange;for(const g of ai.groups){const z=G.zones[g.target];const d=Math.hypot(z.x-sh.x,z.z-sh.z);if(d<bd){bd=d;best=g;}}
      if(best){const z=G.zones[best.target];sh.aiTask=best;sh.group=null;orderMove([sh],z.x+(rnd()-.5)*AIB.shipJitter,z.z+(rnd()-.5)*AIB.shipJitter,true);}
    }
    // Rush defenders don't attack: they reinforce the objectives under threat in the current sector
    if(G.rush&&allied(fac.id,G.rush.def)){ai.waveT-=dt;if(ai.waveT>0)return;ai.waveT=RU.holdEvery*(.8+rnd()*.4)*DF(fac).cool;
      const S=rushActive();if(!S)return;let best=null,bs=-1e9;
      for(const zi of S.zones){const z=G.zones[zi];if(!allied(z.owner,fac.id))continue;let thr=0;query(z.x,z.z,z.r+60,u=>{if(hostile(u.f,fac.id))thr+=isVeh(u)?3:1;});
        const have=G.units.filter(u=>u.alive&&u.f===fac.id&&!u.def.static&&Math.hypot(u.x-z.x,u.z-z.z)<z.r+25).length,sc=thr*2-have+(G.time-z.threatT<20?6:0);if(sc>bs){bs=sc;best=z;}}
      if(!best)return;const size=Math.min(AIB.waveMax,RU.holdSize+Math.floor(G.time/120)),list=aiBuildList(fac,size),sp=nearestSpawn(fac,best.x,best.z);
      if(sp&&launchGroup(fac,list,sp,best,'hold'))log(`${fac.short} reinforced ${best.rushTag} ${best.name}`,fac.id);return;}
    // offensives
    ai.waveT-=dt;
    if(ai.waveT<=0){
      const active=ai.groups.filter(g=>g.kind==='attack').length;
      const rushA=G.rush&&allied(fac.id,G.rush.att);
      const size=Math.min(AIB.waveMax,AIB.waveBase+Math.floor(G.time/AIB.waveGrowth)+Math.floor(fac.money/AIB.waveMoney)+(rushA?RU.aiWave:0));
      const list=aiBuildList(fac,size);
      const nres=Math.min(size,G.units.filter(u=>u.alive&&u.f===fac.id&&!u.def.static&&!u.def.guns&&u.garrison===null&&u.group===null&&u.mode==='idle').length);
      // reckless: what it could field right now (idle troops, part of the garrisons, and what it can afford) is enough
      const reck=DF(fac).reckless&&!opts.easyAI;
      let can=nres;if(reck){can+=raidable(fac).length;let m=fac.money;for(const t of list.slice(0,Math.max(0,size-can))){if(m<UTYPES[t].cost)break;m-=UTYPES[t].cost;can++;}}
      const hurry=rushA&&G.rush.until-G.time<RU.aiHurry;
      if(active<DF(fac).maxAttacks+(hurry?2:0)&&(fac.money>=listCost(list.slice(0,size-nres))||reck&&can>=(rushA?Math.max(RU.aiMinWave,Math.ceil(size*.7)):AIB.minAttack)||hurry&&nres>=AIB.minAttack)){
        const tgt=chooseTarget(fac,size);
        const sp=tgt&&nearestSpawn(fac,tgt.x,tgt.z);
        if(tgt&&sp&&launchGroup(fac,list,sp,tgt,'attack')){
          const who=tgt.owner===null?'unclaimed':(tgt.owner===0&&H===1?'YOUR':F[tgt.owner].short);
          log(`${fac.short} launched an attack on ${who} ${tgt.name}`,fac.id);
          ai.waveT=(AIB.waveCooldown+rnd()*AIB.waveCooldownSpread)*DF(fac).cool*(hurry?.4:1);
        }else ai.waveT=AIB.waveRetry;
      }else ai.waveT=AIB.waveWait;
    }
  }

  // ---- ballistic missiles ----
  const MSL=BALANCE.missile;
  function missileStock(f){let n=0;for(const z of G.zones)if(z.owner===f&&z.type==='hq'&&z.silo)n+=z.msl;return n;}
  function hasSilo(f){return G.zones.some(z=>z.owner===f&&z.type==='hq'&&z.silo);}
  function canSilo(f,zid){{const L=G.civ&&civLocked(f,'silo');if(L)return `Needs ${L.name} (research).`;}const z=G.zones[zid];if(!z||z.owner!==f)return 'Not your base.';if(z.type!=='hq')return 'Only an HQ can hold a Nuke Silo.';
    if(z.silo)return 'Silo already built.';if(z.siloUp)return 'Already under construction.';if(z.contested)return 'Cannot build while the base is under attack.';
    if(F[f].money<MSL.siloCost)return `Need $${MSL.siloCost}.`;return null;}
  function silo(f,zid){const e=canSilo(f,zid);if(e)return {ok:false,err:e};const z=G.zones[zid];F[f].money-=MSL.siloCost;z.siloUp={t:0,T:MSL.siloTime};emit('zoneup',z);return {ok:true};}
  // seconds until the next missile is ready at any of f's HQs (null when every silo is full or f has no HQ)
  function missileNext(f){let t=null;for(const z of G.zones)if(z.owner===f&&z.type==='hq'&&z.silo&&z.msl<MSL.max){const r=MSL.every-z.mslT;if(t===null||r<t)t=r;}return t;}
  function updateMissiles(dt){
    for(const z of G.zones){
      if(z.type!=='hq'||z.owner===null)continue;
      if(z.siloUp&&!z.contested){z.siloUp.t+=dt;if(z.siloUp.t>=z.siloUp.T){z.silo=true;z.siloUp=null;z.mslT=0;emit('zoneup',z);if(F[z.owner].player)log(`${z.name}: Nuke Silo complete. First nuke in ${Math.round(MSL.every/60)} min.`,z.owner);}}
      if(!z.silo)continue;
      if(z.msl>=MSL.max){z.mslT=0;continue;}
      z.mslT+=dt;if(z.mslT<MSL.every)continue;
      z.mslT-=MSL.every;z.msl++;
      if(z.owner===0)log(`Tactical nuke ready at ${z.name}`,0);
      emit('missileReady',z);
    }
  }
  // where the silo sits inside an HQ (renderer uses the same spot)
  function siloSpot(z){if(z.wall&&z.wall.silo)return wallWorld(z,z.wall.silo[0],z.wall.silo[1]);const a=(z.gate||0)+Math.PI*.75;return {x:z.x+Math.cos(a)*z.r*.52,z:z.z+Math.sin(a)*z.r*.52};}
  // (v25.99) can team f see this spot right now (fog of war): its units' sight, its bases' surroundings and territory, its
  // buildings' sight, recon dossiers. Worked out on the spot from the battle's state (every screen agrees), a cell generous at
  // the edges so a spot that shows clear on your screen is never refused. Radar blips don't count: they aren't sight.
  function seesSpot(f,x,z){if(!FOG)return true;const pad=VC,inR=(cx,cz,r)=>{const rr=r+pad;return (x-cx)*(x-cx)+(z-cz)*(z-cz)<=rr*rr;};
    for(const u of G.units)if(u.alive&&allied(u.f,f)&&inR(u.x,u.z,u.def.vision*(u.visK||1)*(G.civ?civVisK(u.f):1)))return true;
    if(G.civ&&G.civ.spy)for(const r of G.civ.spy.reveals)if(allied(r.f,f)&&r.until>G.time&&inR(r.x,r.z,r.r))return true;
    for(const q of G.zones)if(q.owner!==null&&allied(q.owner,f)){if(inR(q.x,q.z,q.r+16))return true;
      for(const p of q.plots)if(p.fac&&p.fac.state!=='building'&&FACILITIES[p.fac.type].vision&&inR(p.x,p.z,FACILITIES[p.fac.type].vision*(p.fac.level>1?1.25:1)))return true;}
    const i=Math.floor((x-X0)/VC),j=Math.floor((z-Z0)/VC);
    if(i>=0&&j>=0&&i<VGW&&j<VGH){const zi=visZone[j*VGW+i];if(zi>=0&&G.zones[zi].owner!==null&&allied(G.zones[zi].owner,f))return true;}   // held territory
    return false;}
  function launchMissile(f,x,z){
    if(!(isFinite(x)&&isFinite(z)))return {ok:false,err:'Pick a spot on the map.'};
    if(!seesSpot(f,x,z))return {ok:false,err:"You can only fire a tactical nuke at a spot you can see. Scout it first: it's under the fog of war."};   // (v25.99)
    let hq=null,bd=1e9;for(const q of G.zones)if(q.owner===f&&q.type==='hq'&&q.silo&&q.msl>0){const d=Math.hypot(q.x-x,q.z-z);if(d<bd){bd=d;hq=q;}}
    if(!hq)return {ok:false,err:hasSilo(f)?'No tactical nuke ready yet.':'No Nuke Silo. Build one at your HQ (Base tab, Base upgrades).'};
    hq.msl--;
    const T=MSL.flightBase+bd/MSL.flightSpeed;
    const sp=siloSpot(hq),p={sx:sp.x,sz:sp.z,sy:hq.y+2,ex:x,ez:z,ey:Math.max(0,heightAt(x,z)),t:-MSL.launchDelay,T,wpn:'missile',dmg:MSL.dmg,splash:MSL.splash,f,src:null,tgt:null,missile:true};
    G.projectiles.push(p);emit('missile',p,hq);
    const near=G.zones.find(q=>Math.hypot(q.x-x,q.z-z)<q.r+MSL.splash);
    if(f!==0&&(near&&near.owner===0||G.units.some(u=>u.alive&&u.f===0&&Math.hypot(u.x-x,u.z-z)<MSL.splash)))log(`${F[f].short} launched a tactical nuke at your forces${near?' near '+near.name:''}!`,f);
    return {ok:true,T,from:hq};
  }
  function missileImpact(p){
    query(p.ex,p.ez,p.splash,(o,d2)=>{const foe=hostile(o.f,p.f);if(!foe&&(!MSL.friendlyFire||o.def.struct||o.gateOf!=null))return;const k=1-MSL.falloff*Math.sqrt(d2)/p.splash,by=foe?p.f:null;   // full damage at the centre, falling off to 10% at the edge
      if(isAir(o)){if(o.def.plane&&o.landed)damage(o,p.dmg*AIR.parkedHit*k,by,null,null,null,'missile',{anyDomain:true});return;}
      damage(o,p.dmg*k,by,null,null,null,'missile');});
    // (v25.94) the outer ring: from the blast radius out to outerK x it, outerDmg of the damage (falling to a third of that at the rim)
    {const R0=p.splash,R2=R0*MSL.outerK;query(p.ex,p.ez,R2,(o,d2)=>{const d=Math.sqrt(d2);if(d<=R0)return;const foe=hostile(o.f,p.f);if(!foe&&(!MSL.friendlyFire||o.def.struct||o.gateOf!=null))return;
      if(isAir(o))return;const k=MSL.outerDmg*(1-.67*(d-R0)/Math.max(1,R2-R0));damage(o,p.dmg*k,foe?p.f:null,null,null,null,'missile');});
      propHit(p.ex,p.ez,R2,p.dmg*MSL.outerDmg*PRB.heavyK);}
    for(const z of G.zones){if(z.owner===null||!hostile(z.owner,p.f))continue;if(Math.hypot(z.x-p.ex,z.z-p.ez)>z.r+CB.strikeZoneReach)continue;
      for(const q of z.plots){const f=q.fac;if(!f||f.state!=='ready'||isDefence(f.type))continue;
        if(Math.hypot(q.x-p.ex,q.z-p.ez)<p.splash+CB.strikePad){const was=f.downT>G.time;f.downT=Math.max(f.downT||0,G.time+MSL.facilityDown);if(!was)emit('bombed',q,z,'missile');}}}
  }
  // pick the most valuable target for faction f: the densest knot of enemies, or an enemy zone full of facilities
  const MW=MSL.aiWeights;
  function missileTarget(f){
    const fac=F[f],home=G.zones[G.home];
    const cands=[];
    for(const u of G.units)if(u.alive&&hostile(u.f,f)&&!isAir(u)&&!u.def.covert&&senses(f,u.x,u.z))cands.push(u);
    for(let i=cands.length-1;i>0&&cands.length>MSL.aiCandidates;i--){const j=Math.floor(rnd()*(i+1));[cands[i],cands[j]]=[cands[j],cands[i]];}
    const pts=cands.slice(0,MSL.aiCandidates).map(u=>({x:u.x,z:u.z}));
    for(const z of G.zones)if(z.owner!==null&&hostile(z.owner,f)){
      const pl=z.plots.filter(p=>p.fac&&p.fac.state==='ready'&&!isDefence(p.fac.type)&&knowsPlot(f,p));
      if(pl.length){let cx=0,cz=0;for(const p of pl){cx+=p.x;cz+=p.z;}pts.push({x:cx/pl.length,z:cz/pl.length});}}
    let best=null,bs=0;
    for(const pt of pts){
      if(!seesSpot(f,pt.x,pt.z))continue;   // (v25.99) only where it can see
      let s=0;query(pt.x,pt.z,MSL.splash*MSL.aiAim,o=>{if(hostile(o.f,f)&&!isAir(o)&&senses(f,o.x,o.z))s+=MW[o.def.armor]||1;});
      for(const z of G.zones){if(z.owner===null||!hostile(z.owner,f)||Math.hypot(z.x-pt.x,z.z-pt.z)>z.r+CB.strikeZoneReach)continue;
        for(const p of z.plots)if(p.fac&&p.fac.state==='ready'&&!isDefence(p.fac.type)&&!(p.fac.downT>G.time)&&knowsPlot(f,p)&&Math.hypot(p.x-pt.x,p.z-pt.z)<MSL.splash)s+=MSL.facilityValue;}
      if(!fac.player&&graceAt(f,pt.x,pt.z))s*=MSL.aiGrace;   // same early grace the AI gives the player's home
      // don't hit our own troops
      let own=0,ow=0;query(pt.x,pt.z,MSL.splash,o=>{if(allied(o.f,f)&&!isAir(o)&&!o.def.struct){own++;ow+=MW[o.def.armor]||1;}});
      if(own>MSL.aiOwnMax)s=0;else if(MSL.friendlyFire)s-=ow*MSL.aiOwnPenalty;   // it would hit its own side too
      if(s>bs){bs=s;best=pt;}
    }
    return bs>=(BALANCE.ai.difficulty[fac.diff||'hard'].reckless&&!opts.easyAI&&!fac.player?MSL.aiMinScoreReckless:MSL.aiMinScore)?best:null;
  }
  let mslAiT=0;
  function missileAI(dt){
    mslAiT-=dt;if(mslAiT>0)return;mslAiT=MSL.aiEvery;if(G.aiPassive)return;
    for(const fac of F){if(!fac.alive&&!G.zones.some(z=>z.owner===fac.id))continue;
      if(!(fac.ai||fac.autoMissile)||missileStock(fac.id)<=0)continue;
      const t=missileTarget(fac.id);if(t){let x=t.x+(rnd()-.5)*MSL.aiJitter,z=t.z+(rnd()-.5)*MSL.aiJitter;if(!seesSpot(fac.id,x,z)){x=t.x;z=t.z;}launchMissile(fac.id,x,z);}}
  }

  // ---- visibility for the player (fog) ----
  const VC=4,VGW=Math.ceil(WORLD_W/VC),VGH=Math.ceil(WORLD_H/VC);G.vis=new Uint8Array(VGW*VGH);
  // each base's territory (as painted on the map: the land nearest to it, weighted by its size, up to 95 m out): a team that
  // holds the base sees everything inside it
  const visZone=new Int16Array(VGW*VGH).fill(-1);
  for(let j=0;j<VGH;j++)for(let i=0;i<VGW;i++){const x=X0+(i+.5)*VC,zz=Z0+(j+.5)*VC;let best=-1,bd=1e9,raw=0;
    for(const q of G.zones){const d=Math.hypot(q.x-x,q.z-zz),w=d-q.r*1.6;if(w<bd){bd=w;best=q.id;raw=d;}}
    if(best>=0&&raw<=95&&heightAt(x,zz)>.15)visZone[j*VGW+i]=best;}
  function stampVis(x,z,r){
    const i0=Math.max(0,Math.floor((x-r-X0)/VC)),i1=Math.min(VGW-1,Math.floor((x+r-X0)/VC));
    const j0=Math.max(0,Math.floor((z-r-Z0)/VC)),j1=Math.min(VGH-1,Math.floor((z+r-Z0)/VC));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const cx=X0+(i+.5)*VC,cz=Z0+(j+.5)*VC;
      if((cx-x)*(cx-x)+(cz-z)*(cz-z)<=r*r)G.vis[j*VGW+i]=1;}
  }
  function updateVis(){
    if(G.seeAll){G.vis.fill(1);return;}   // (v25.95) someone watching sees the whole map (the player's view only: the AI keeps its own)
    G.vis.fill(0);
    const V=G.viewer||0;
    for(const u of G.units)if(u.alive&&allied(u.f,V))stampVis(u.x,u.z,u.def.vision*(u.visK||1)*(G.civ?civVisK(u.f):1));   // you see what your whole team sees
    if(G.civ&&G.civ.spy)for(const r of G.civ.spy.reveals)if(allied(r.f,V)&&r.until>G.time)stampVis(r.x,r.z,r.r);   // (v25.26) recon dossiers
    if(G.reveals)for(const r of G.reveals)if(allied(r.f,V)&&r.until>G.time)stampVis(r.x,r.z,r.r);   // (26.15) relay pings, and the relay's own sight
    if(G.relays)for(const pi of G.relays){const q=map.props[pi];if(q.relF!=null&&allied(q.relF,V))stampVis(q.x,q.z,BALANCE.relay.visR);}
    {const own=G.zones.map(z=>z.owner!==null&&allied(z.owner,V));for(let k=0;k<visZone.length;k++){const zi=visZone[k];if(zi>=0&&own[zi])G.vis[k]=1;}}   // held territory
    for(const z of G.zones)if(z.owner!==null&&allied(z.owner,V)){stampVis(z.x,z.z,z.r+16);for(const p of z.plots)if(p.fac&&p.fac.state!=='building'&&FACILITIES[p.fac.type].vision)stampVis(p.x,p.z,FACILITIES[p.fac.type].vision*(p.fac.level>1?1.25:1));}
  }
  const FOG=!!opts.fog&&!CVM; // fog of war (never in a carrier battle): a setup-screen checkbox (off by default)
  // ---- fog for the AI: with fog on, an army only knows what its own team can see right now (units' sight, bases'
  // surroundings). Enemy buildings and a base's defences are remembered from when they were last seen.
  const visCache=[];
  function teamGrid(f){let c=visCache[f];if(c&&G.time-c.t<.5)return c.g;
    const g=c&&c.g||new Uint8Array(VGW*VGH);g.fill(0);
    const st=(x,z,r)=>{const i0=Math.max(0,Math.floor((x-r-X0)/VC)),i1=Math.min(VGW-1,Math.floor((x+r-X0)/VC)),j0=Math.max(0,Math.floor((z-r-Z0)/VC)),j1=Math.min(VGH-1,Math.floor((z+r-Z0)/VC));
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const cx=X0+(i+.5)*VC,cz=Z0+(j+.5)*VC;if((cx-x)*(cx-x)+(cz-z)*(cz-z)<=r*r)g[j*VGW+i]=1;}};
    for(const u of G.units)if(u.alive&&allied(u.f,f))st(u.x,u.z,u.def.vision*(u.visK||1)*(G.civ?civVisK(u.f):1));
    if(G.civ&&G.civ.spy)for(const r of G.civ.spy.reveals)if(allied(r.f,f)&&r.until>G.time)st(r.x,r.z,r.r);
    if(G.reveals)for(const r of G.reveals)if(allied(r.f,f)&&r.until>G.time)st(r.x,r.z,r.r);
    if(G.relays)for(const pi of G.relays){const q=map.props[pi];if(q.relF!=null&&allied(q.relF,f))st(q.x,q.z,BALANCE.relay.visR);}
    for(const z of G.zones)if(z.owner!==null&&allied(z.owner,f)){st(z.x,z.z,z.r+16);for(const p of z.plots)if(p.fac&&p.fac.state!=='building'&&FACILITIES[p.fac.type].vision)st(p.x,p.z,FACILITIES[p.fac.type].vision*(p.fac.level>1?1.25:1));}
    visCache[f]={t:G.time,g};
    // remember what is seen: enemy buildings and each base's defences
    const bit=1<<f;
    for(const z of G.zones){const seen=g[Math.max(0,Math.min(VGH-1,Math.floor((z.z-Z0)/VC)))*VGW+Math.max(0,Math.min(VGW-1,Math.floor((z.x-X0)/VC)))];
      if(seen){z.intel=z.intel||[];z.intel[f]={gar:z.garN,def:z.defN,t:G.time};}
      for(const p of z.plots){const i=Math.floor((p.x-X0)/VC),j=Math.floor((p.z-Z0)/VC);if(i>=0&&j>=0&&i<VGW&&j<VGH&&g[j*VGW+i])p.seen=(p.seen||0)|bit;}}
    return g;}
  function sees(f,x,z){if(!FOG)return true;const g=teamGrid(f),i=Math.floor((x-X0)/VC),j=Math.floor((z-Z0)/VC);return i>=0&&j>=0&&i<VGW&&j<VGH&&g[j*VGW+i]===1;}
  // radar: ready, working Radar Stations of a team show where enemy units are (not what they are), through the fog
  const radarCache=[];
  function radarsOf(f){let c=radarCache[f];if(c&&G.time-c.t<.5)return c.l;const l=[];
    if(G.civ&&spyRadarOut(f)){radarCache[f]={t:G.time,l};return l;}   // (v25.26) a cyber attack has the radar network down
    for(const z of G.zones)if(z.type==='hq'&&z.owner!==null&&allied(z.owner,f)&&ST.hqRadar)l.push({x:z.x,z:z.z,r:ST.hqRadar,hq:true});   // the HQ's own radar
    for(const z of G.zones)if(z.owner!==null&&allied(z.owner,f))for(const p of z.plots){const fc=p.fac;if(fc&&fc.state!=='building'&&FACILITIES[fc.type].radar&&!(fc.downT>G.time))l.push({x:p.x,z:p.z,r:FACILITIES[fc.type].radar*(fc.level>1?1.3:1)});}
    radarCache[f]={t:G.time,l};return l;}
  function onRadar(f,x,z){for(const r of radarsOf(f))if((x-r.x)*(x-r.x)+(z-r.z)*(z-r.z)<=r.r*r.r)return true;return false;}
  // the AI reacts to radar contacts the way a player would: it knows something is there
  const senses=(f,x,z)=>sees(f,x,z)||onRadar(f,x,z);
  const knowsPlot=(f,p)=>!FOG||!!((p.seen||0)&(1<<f));
  // what an army believes defends a base: live if it can see it, else the last sighting, else a full garrison
  function knownDefence(f,z){if(z.owner===null)return 0;if(sees(f,z.x,z.z))return z.garN+z.defN;const k=z.intel&&z.intel[f];return k?k.gar+k.def:garrisonCap(z);}
  function visibleToPlayer(x,z){if(!FOG)return true;const i=Math.floor((x-X0)/VC),j=Math.floor((z-Z0)/VC);if(i<0||j<0||i>=VGW||j>=VGH)return false;return G.vis[j*VGW+i]===1;}

  // ---- win / lose ----
  function checkEnd(){
    if(G.over||opts.noEnd||CVM)return;   // carrier battles end in carrierTick
    if(G.rush){rushTick();return;}   // Rush ends on sectors and tickets, not on HQs
    if(G.horde){hordeEnd();return;}
    if(G.civ)return;   // Grand Strategy ends on its victory conditions (civVictoryTick)
    if(H>1){   // multiplayer: a player whose HQ falls is out; the game ends when one team holds every zone
      for(let h=0;h<H;h++){if(F[h].out)continue;const hq=G.zones[G.homes[h]];if(hq.owner!==h){F[h].out=true;emit('eliminated',h,hq);}}
      const o=G.zones[0].owner;
      if(o!==null&&G.zones.every(z=>z.owner!==null&&allied(z.owner,o))){const team=F[o].team;
        G.over={team,reason:`${F.filter(f=>f.team===team).map(f=>f.name).join(', ')} ${F.filter(f=>f.team===team).length>1?'hold':'holds'} all ${G.zones.length} zones of ${mapDef.name}.`};emit('end',G.over);}
      return;
    }
    const home=G.zones[G.home];
    if(home.owner!==0){G.over={win:false,reason:`${home.name} fell. Your army is scattered.`};emit('end',G.over);return;}
    if(opts.win==='hq'){
      // campaign battles end when every enemy fortress has fallen
      if(G.factions.every(f=>allied(f.id,0)||G.zones.find(z=>z.home===f.id).owner!==f.id&&allied(G.zones.find(z=>z.home===f.id).owner,0)))
        {G.over={win:true,reason:`The enemy fortress has fallen. ${mapDef.name} is yours.`};emit('end',G.over);}
      return;
    }
    if(G.zones.every(z=>z.owner!==null&&allied(z.owner,0))){
      G.over={win:true,reason:mode==='teams'?`Your team holds all ${G.zones.length} zones of ${mapDef.name}.`:`Every one of ${mapDef.name}'s ${G.zones.length} zones flies Militia green.`};emit('end',G.over);}
  }

  // ---- main tick ----
  const STEP=1/30;let acc=0,zoneT=0,visT=0,cleanT=0;
  // the end screen's timeline: each army's funds, money earned so far, kills and losses, every TL_EVERY s of battle. Earned counts
  // every rise in funds (income, captures, refunds); spending does not take it back. Kept to TL_MAX points by thinning.
  const TL_EVERY=5,TL_MAX=360;G.timeline=[];let tlT=0;
  function timelineTick(){for(let f=0;f<NF;f++){const P=F[f];if(!P)continue;if(P._lm==null)P._lm=P.money;if(P.money>P._lm)P.earned=(P.earned||0)+(P.money-P._lm);P._lm=P.money;}
    if(G.time<tlT)return;tlT=G.time+TL_EVERY*(G.timeline.length>=TL_MAX?2:1);
    G.timeline.push({t:G.time,v:F.map(P=>P?[Math.round(P.money),Math.round(P.earned||0),P.kills|0,P.losses|0]:null)});
    if(G.timeline.length>TL_MAX)G.timeline=G.timeline.filter((q,i)=>i%2===0||i===G.timeline.length-1);}
  function tick(dt){
    if(G.devPending){G.devPending=false;devSetup();}if(G.devtest){F[0].money=Math.max(F[0].money,1e9);F[0].hr=Math.max(F[0].hr,1e9);for(const fac of F)if(fac.ai){fac.money=Math.max(fac.money,1e6);fac.hr=Math.max(fac.hr||0,1e6);}}   // test range: set up on the first tick, money never runs out
    G.time+=dt;
    pathBudget=10;
    timelineTick();
    rebuildHash();
    formTick(dt);
    airbaseUpkeep();
    for(const u of G.units)if(u.alive)updateUnit(u,dt);
    oqTick();   // (v26.28) queued orders and patrols
    separate(dt);if(GARL)garTick();
    updateProjectiles(dt);firesTick(dt);airDownTick();squadTick(dt);
    recruitTick(dt);autoMan(dt);
    flagTick(dt);zoneT+=dt;if(zoneT>=.25){updateZones(zoneT);produce(zoneT);updateFacilities(zoneT);zoneT=0;}
    economy(dt);
    updateMissiles(dt);missileAI(dt);
    healT+=dt;if(healT>=.5){heal(healT);healT=0;}
    if(CVM)carrierTick(dt);if(G.horde)hordeTick(dt);if(G.civ)civTick(dt);
    for(const fac of F){if(!fac.ai)continue;fac.ai.t-=dt;if(fac.ai.t<=0){if(CVM)carrierAI(fac);else aiThink(fac,AIB.thinkEvery);fac.ai.t=AIB.thinkEvery;}}
    visT+=dt;if(visT>=.2){updateVis();visT=0;}
    cleanT+=dt;if(cleanT>=1){G.units=G.units.filter(u=>u.alive);cleanT=0;}
  }
  function update(dt,maxMs){
    if(G.over)return;
    acc+=Math.min(dt,.25);const t0=maxMs?performance.now():0;
    while(acc>=STEP){tick(STEP);acc-=STEP;if(G.over)break;if(maxMs&&performance.now()-t0>maxMs){acc=0;break;}}   // (v25.66) out of time this frame: let it go
  }
  updateVis();
  if(G.civ)for(const n of G.civ.nations)civMetrics(n,0);   // Grand Strategy: the reports have figures from the first frame

  // ---- commands: every player action as plain data, so multiplayer can send it and every machine applies it the same way ----
  const UBI=new Map();let UBI_A=null,UBI_N=-1;   // (v26.31) id index (was a search of every unit per call)
  const unitById=id=>{if(UBI_A!==G.units||UBI_N!==G.units.length){UBI.clear();for(const u of G.units)UBI.set(u.id,u);UBI_A=G.units;UBI_N=G.units.length;}const u=UBI.get(id);return u&&u.alive?u:null;};
  function applyCmd(f,c){
    if(!c||!F[f]||!F[f].player)return {ok:false};
    switch(c.k){
      case 'order':{let a=c.a;if(a&&typeof a==='object'&&a.uid!=null){a=unitById(a.uid);if(!a)return {ok:false};}
        if(c.kind==='slots'&&!Array.isArray(a))return {ok:false};
        const ids=Array.isArray(c.ids)?c.ids:[];   // (v26.28) Shift: after what they are doing; a plain order replaces any queue and patrol
        if(c.q&&OQ_KINDS.has(c.kind)){queueOrder(f,c.kind,ids,a,c.b);return {ok:true};}
        if(!OQ_KEEP.has(c.kind))oqClear(f,ids);
        if(c.kind==='patrol'){patrolOrder(f,ids,a,c.b);return {ok:true};}
        orderAs(f,c.kind,ids,a,c.b);return {ok:true};}
      case 'recruit':{const r=recruit(f,c.type,c.zid,c.pi!=null&&isFinite(c.pi)?+c.pi:null);if(r.ok&&c.to&&isFinite(c.to.x)&&isFinite(c.to.z))r.item.to={x:+c.to.x,z:+c.to.z,amove:!!c.to.amove};return r;}
      case 'unq':return unqueue(f,c.zid,c.id);
      case 'vload':{const ids=Array.isArray(c.ids)?c.ids:[];if(c.q){queueOrder(f,'vload',ids,c.vid);return {ok:true};}oqClear(f,ids);return vtolLoad(f,c.vid,ids);}
      case 'vunload':if(c.q){queueOrder(f,'vunload',[c.vid],c.x,c.z);return {ok:true};}return vtolUnload(f,c.vid,c.x,c.z);
      case 'reinforce':return reinforce(f,Array.isArray(c.ids)?c.ids:[]);
      case 'lcbuy':return lcBuy(f,c.vid,String(c.type));
      case 'scuttle':return scuttle(f,c.ids);
      case 'recall':{const z=G.zones[c.zid];const n=recallGarrison(f,z);return n?{ok:true,n}:{ok:false,err:z&&z.owner===f?`All of ${z.name}'s own troops are at their posts.`:'Not your base.'};}
      case 'man':{const z=G.zones[c.zid];if(!z||z.owner!==f||!manLayout(z))return {ok:false,err:'Only your own bases can be manned.'};
        let n=0;for(const id of (Array.isArray(c.ids)?c.ids:[])){const u=unitById(id);if(u&&u.f===f&&canMan(u)){if(u.man&&u.man.zid!==z.id){u.man.my=0;unman(u);}releaseUnit(u);if(manAt(u,z))n++;}}
        return n?{ok:true,n}:{ok:false,err:`No room left on ${z.name}'s walls, or nothing selected that can man them (infantry and artillery).`};}
      case 'manpos':{const z=G.zones[c.zid];if(!z||z.owner!==f||!manLayout(z)||!Array.isArray(c.ids)||!Array.isArray(c.posts))return {ok:false,err:'Only your own bases can be manned.'};
        const face=isFinite(c.face)?+c.face:null;let n=0;c.ids.forEach((id,k)=>{const u=unitById(id),i=c.posts[k];if(!u||u.f!==f||!canMan(u)||u.def.armor!=='inf')return;
          if(u.man&&u.man.zid!==z.id){u.man.my=0;unman(u);}if(!u.man)releaseUnit(u);if(manAt(u,z,{i:i==null?null:+i,face,player:true}))n++;});
        return n?{ok:true,n}:{ok:false,err:`No room for them there on ${z.name}'s walls.`};}
      case 'garrison':{const ids=Array.isArray(c.ids)?c.ids:[];if(c.q){queueOrder(f,'gar',ids,+c.pi);return {ok:true};}oqClear(f,ids);return garOrder(f,+c.pi,ids);}
      case 'build':return build(f,c.zid,c.pi,c.type);
      case 'ping':if(isFinite(c.x)&&isFinite(c.z))emit('ping',f,+c.x,+c.z);return {ok:true};
      case 'relayping':return relayPing(f,c.x,c.z);
      case 'draw':{if(!Array.isArray(c.pts))return {ok:false};const pts=[];for(let i=0;i+1<c.pts.length&&pts.length<400;i+=2){const x=+c.pts[i],z=+c.pts[i+1];if(isFinite(x)&&isFinite(z))pts.push(x,z);}
        if(pts.length>=4){G.drawSeq=(G.drawSeq||0)+1;emit('drew',f,pts,G.drawSeq);}return {ok:true};}
      case 'drawerase':emit('drawerase',f,c.id|0);return {ok:true};
      case 'drawclear':emit('drawclear',f);return {ok:true};
      case 'surrender':{if(!F[f]||!F[f].player||F[f].out||G.over)return {ok:false};F[f].surrender=!!c.on;
        const voters=F.filter(q=>q.player&&!q.out),yes=voters.filter(q=>q.surrender).length;emit('vote',f,!!c.on,yes,voters.length);
        if(voters.length&&yes===voters.length){G.over={win:false,surrender:true,reason:voters.length>1?`Every player voted to surrender (${yes} of ${voters.length}).`:'You surrendered.'};emit('end',G.over);}
        return {ok:true};}
      case 'place':return place(f,c.zid,c.type,+c.x,+c.z,+c.ang,Array.isArray(c.ids)?c.ids:[],!!c.q);
      case 'upgrade':return upgrade(f,c.zid,c.pi);
      case 'demolish':return demolish(f,c.zid,c.pi);
      case 'rally':setRally(c.zid,c.x,c.z,f);return {ok:true};
      case 'grally':setGlobalRally(f,c.x,c.z);return {ok:true};
      case 'missile':return launchMissile(f,c.x,c.z);
      case 'automsl':F[f].autoMissile=!!c.on;return {ok:true};
      case 'autogar':F[f].autoGarrison=!!c.on;return {ok:true};
      case 'drill':return drill(f,c.zid);
      case 'hosp':return hospital(f,c.zid);
      case 'tspec':return tspecDo(f,c.zid,c.slot,c.spec);
      case 'apron':return apron(f,c.zid);
      case 'battery':return battery(f,c.zid,+c.i);
      case 'trainup':return trainUpgrade(f,c.zid,c.kind);
      case 'civtax':case 'civres':case 'diplo':case 'spy':return civCmd(f,c);
      case 'cvbuy':return CVM?cvBuy(f,String(c.item)):{ok:false};
      case 'rename':{const z=G.zones[c.zid];if(!z||z.owner!==f)return {ok:false,err:'You can only rename your own bases.'};
        const nm=String(c.name||'').replace(/[<>&"'`\\]/g,'').replace(/\s+/g,' ').trim().slice(0,24);if(!nm)return {ok:false,err:'Type a name.'};
        const old=z.name;z.name=nm;emit('renamed',z,old,f);return {ok:true};}
      case 'donate':{const to=c.to|0,amt=Math.floor(+c.amount||0);
        if(!F[to]||to===f||!allied(f,to)||!F[to].alive)return {ok:false,err:'You can only send money to a teammate.'};
        if(!(amt>0))return {ok:false,err:'Nothing to send.'};if(F[f].money<amt)return {ok:false,err:`Need $${amt}.`};
        F[f].money-=amt;F[to].money+=amt;emit('donated',f,to,amt);return {ok:true};}
      case 'silo':return silo(f,c.zid);
      case 'hordeGo':return {ok:hordeContinue()};
      case 'devspawn':return devSpawn(f,c);
      case 'raid':{const z=G.zones[c.zid];if(z&&z.owner===f&&z.type==='airbase'){z.raidSize=Math.max(1,Math.min(AIR.raidMax,c.n|0));return {ok:true};}return {ok:false};}
      case 'hangar':{const z=G.zones[c.zid],p=plotOf(z,c.pi);if(z&&z.owner===f&&p&&p.fac&&p.fac.type==='hangar'&&['cycle','intc','cas','bomb'].includes(c.mode)){p.fac.mode=c.mode;p.fac.prodI=0;}return {ok:true};}
    }
    return {ok:false};
  }
  function stepTicks(n){for(let i=0;i<n&&!G.over;i++)tick(STEP);}
  // a quick fingerprint of the game state, to spot machines drifting apart in multiplayer
  function stateHash(){let h=G.units.length*7919;for(const u of G.units)if(u.alive)h=(h*31+Math.round(u.x*8)*3+Math.round(u.z*8)*7+Math.round(u.hp))|0;
    for(const f of F)h=(h*31+Math.round(f.money))|0;for(const z of G.zones)h=(h*31+(z.owner==null?-1:z.owner))|0;return h;}
  deckLive=!!DECKS.length;
  {LANDC=new Int32Array(GW*GH);let id=0;const st=[];   // landmass labels over every cell that is or was ever passable
    for(let c0=0;c0<GW*GH;c0++){if(LANDC[c0]||!(map.pass0[c0]||map.pass[c0]))continue;id++;LANDC[c0]=id;st.push(c0);
      while(st.length){const c=st.pop(),ci=c%GW,cj=(c-ci)/GW;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=GW||nj>=GH)continue;const n=nj*GW+ni;
        if(!LANDC[n]&&(map.pass0[n]||map.pass[n])){LANDC[n]=id;st.push(n);}}}}}   // (v24.2) from here on troops on a high bridge stand on its deck
  // ---- (v25.63) fortifications: the renderer proposes pieces at boot (the same on every screen: seeded by the base, checked only
  // against the map); each is checked here and, if it fits, every cell it touches is closed for good, so units path round it and
  // can't walk through. A piece = {fam:'gab'|'blast', mods:[[type, x, z, ang], ...]} (ang: the module's length direction)
  const fortCell=new Uint8Array(GW*GH);G.forts=[];G.fortCell=fortCell;
  function fortCells(mods,pad){const FB=BALANCE.forts,ks=new Set();
    for(const m of mods){const d=FB.mods[m[0]]||FB.mods.gab,c=Math.cos(m[3]),sn=Math.sin(m[3]),hl=d[0]+pad,hd=d[1]+pad;
      for(let u=-hl;u<=hl+1e-6;u+=.2)for(let v=-hd;v<=hd+1e-6;v+=.2){const k=cellOf(m[1]+c*u-sn*v,m[2]+sn*u+c*v);if(k>=0)ks.add(k);}
      for(const [u,v] of [[hl,hd],[hl,-hd],[-hl,hd],[-hl,-hd]]){const k=cellOf(m[1]+c*u-sn*v,m[2]+sn*u+c*v);if(k>=0)ks.add(k);}}
    return [...ks].sort((a,b)=>a-b);}
  function fortFits(P){const FB=BALANCE.forts,cs=fortCells(P.mods,.1);if(!cs.length)return null;
    for(const k of cs)if(!pass[k]||wallCell[k]||cellZone[k]||cityCell[k]||railMask[k]||fortCell[k])return null;
    const M=FB.margin;for(const k of cs){const i=k%GW,j=(k-i)/GW;for(let dj=-M;dj<=M;dj++)for(let di=-M;di<=M;di++){const ii=i+di,jj=j+dj;
      if(ii<0||jj<0||ii>=GW||jj>=GH)return null;const q=jj*GW+ii;if(!pass[q]||wallCell[q]||cellZone[q]||railMask[q])return null;}}   // stands alone in open ground
    for(const m of P.mods){const d=FB.mods[m[0]]||FB.mods.gab,c=Math.cos(m[3]),sn=Math.sin(m[3]);let lo=1e9,hi=-1e9;
      for(const [u,v] of [[d[0],d[1]],[d[0],-d[1]],[-d[0],d[1]],[-d[0],-d[1]]]){const h=heightAt(m[1]+c*u-sn*v,m[2]+sn*u+c*v);lo=Math.min(lo,h);hi=Math.max(hi,h);}
      if(lo<.2||hi-lo>FB.slope)return null;   // dry, level ground
      for(const z of G.zones)if(Math.hypot(z.x-m[1],z.z-m[2])<z.r+2)return null;   // outside every capture ring
      for(const p of allPlots)if(Math.hypot(p.x-m[1],p.z-m[2])<FB.clearPlot)return null;
      for(const u of G.units)if(u.alive&&!u.def.air&&Math.hypot(u.x-m[1],u.z-m[2])<FB.clearUnit)return null;}
    return cs;}
  G.fortify=list=>(list||[]).map(P=>{if(!P||!Array.isArray(P.mods)||!P.mods.length)return false;const cs=fortFits(P);if(!cs)return false;
    for(const k of cs){fortCell[k]=1;cityCell[k]=1;pass[k]=0;syncCell(k);}G.forts.push({fam:P.fam,mods:P.mods.map(m=>m.slice())});return true;});
  Object.assign(G,{hordeContinue,hordeBudget,hordePayOf,
    fortCap,postFlag,canBattery,cityBridges,cityHit,cityFall,zoneMult,zoneValue,wallOf,rushOpen,rushActive,rushCost,rushTimeOf,VET,canVet,vetNeed,gainXp,vmasks,vclass,gridOfUnit:u=>gridOf(u),fortRangeK:u=>fortRangeK(u),hospLvl,hospMax,hospCost,raidPool,setTrees,treeNear,TRT,APR,turretMounts,canTspec,canApron,apronStands,SEC,canTrainUp,WALL_KY,wallKY,fortThinPt,fortThin,sitePrep,manLayout,wallWorld,FORT_LAYOUT,fortW,canMan,emergeAt,exitSpot,facsFor,hatchSpot,unqueue,emergeY,canSilo,hasSilo,siloSpot,garrisonCap,garrisonPool,roverSlots,canHosp,canDrill,drillCost,onRadar,radarsOf,canPlace,canPlaceType,plotOf,builders,roverCount,BUILD:BLD,orderAs,applyCmd,stepTicks,stateHash,STEP,setViewer(f){G.viewer=f;updateVis();},planesAt,planeCap,rosterOf,canField,whereFielded,zoneYield,dockyardOf,ownsType,rallyOf,launchMissile,missileStock,missileNext,MISSILE:MSL,setAutoMissile(on){F[0].autoMissile=!!on;},planeStatus,palette:mapDef.palette||'earth',biomes:mapDef.biomes||[],forests:mapDef.forests||[],edMap:mapDef.edMap||null,edBio:mapDef.edMap?edBio(mapDef.edMap):null,spawnUnit,BALANCE,COMBAT,winRule:opts.win||'all',hostile,allied,UNIT_CAP,FACILITIES,build,canBuild,upgrade,canUpgrade,upgradeCost,demolish,fieldCap,fieldCount,hasFac,setRally,unitY,AIR_ALT,on,update,heightAt,passable,findPath,playerOrder,recruit,canRecruit,
    visibleToPlayer,fog:FOG,garrisonAway,onAirRadar,civProgress:f=>G.civ?civProgress(f):null,spyOdds,spyCan:(f,c)=>spyCan(f,c),civKnows,spyRank,spyCode,spyStealable,civVisK,spyRadarOut,civCanResearch,civTechCost,civEff,civLocked,civInflOver,civNeighbours,civIncK,civProdK,civDmgK,civActName,civWants:(to,from,act,arg)=>civWants(to,from,act,arg),civRelParts:(a,b)=>G.civ?civRelParts(a,b):[],VC,VGW,VGH,unitCount,garrisonCount,UTYPES,ZTYPES,WORLD_W,WORLD_H,X0,Z0,CELL,GW,GH});
  return G;
}

return {BALANCE,baseMix,createGame,makeCivMap,MAPS,AI_POOL,AI_BASE,PLAYER_FACTION,FACILITIES,FACTIONS,UTYPES,ZTYPES,CELL,railFillet,railRelax,railTurn,edMapDef,edRegister,edPack,edUnpack,edBioAt,edBio,BIO_S};
})();
if(typeof module!=='undefined')module.exports=SIM;



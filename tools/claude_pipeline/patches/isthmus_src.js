// (vNEW) Great Isthmus (2 to 8 armies, one side against the other), from Andrew's sketch. Two inland seas, the Northmere in the
// north-west and the Southmere in the south-east, each walled off from the ocean by a mountain rim, leave a broad isthmus of
// green grassland running from the snowy south-west, where one side starts, to the snowy north-east, where the other does. The
// four towns nearest the middle are docks, two on each sea; Crossway, the city, holds the middle. Built for each battle
// (createGame: perN) so the bases scale with the armies: every army gets a home sector (its HQ, a Town, a Fortress and an
// Airbase), a start site nobody uses keeps a lone Keep, and every two armies add a pair of bases in the middle. Laid out for the
// west side and turned half round for the east, so both sides are the same. n = armies, nw = how many start in the west (the
// player's team in a team battle; half, rounded up, in a free for all).
function isthmusMap(n,nw){
  n=Math.max(2,Math.min(8,n|0||8));nw=Math.max(n-4,Math.min(4,nw==null?Math.ceil(n/2):nw|0));const ne=n-nw;
  const T=p=>[-p[0],-p[1]],TB=b=>Object.assign({},b,{x:-b.x,z:-b.z}),TS=r=>Object.assign({},r,{a:T(r.a),b:T(r.b)});
  // ---- the land: a big middle, filled out by a chain of rounded hills along the coast (45-60 m in from the edges)
  const blobs=[{x:0,z:0,rx:1150,rz:660},{x:-650,z:-380,rx:300,rz:300},{x:650,z:-380,rx:300,rz:300},{x:-650,z:380,rx:300,rz:300},{x:650,z:380,rx:300,rz:300}];
  for(let i=0;i<13;i++){const x=-885+i*147.5;blobs.push({x,z:-585,rx:170,rz:170},{x,z:585,rx:170,rz:170});}
  for(let i=1;i<8;i++){const z=-585+i*146.25;blobs.push({x:-885,z,rx:170,rz:170},{x:885,z,rx:170,rz:170});}
  // ---- the Northmere: water capsules along its south shore, circles filling it out to the rim (90 m wide: ridges along the
  // west and north edges keep it off the ocean). The Southmere is the same turned half round.
  const ch=[[-898,-316,-865,-306],[-869,-308,-764,-283],[-763,-282,-663,-257],[-668,-258,-563,-238],[-572,-240,-462,-230],[-479,-230,-374,-240],[-378,-239,-273,-254],
    [-293,-249,-193,-289],[-224,-269,-149,-344],[-144,-348,-64,-418],[-64,-418,16,-488],[4,-475,69,-560],[63,-552,91,-598]].map(c=>({a:[c[0],c[1]],b:[c[2],c[3]],w:90}));
  const cv=[[-488,-416,271],[-776,-476,212],[-164,-488,200],[-896,-596,92],[-320,-452,236],[-44,-536,152],[-656,-452,236],[172,-644,38],[-956,-656,32],[-908,-392,80],[16,-596,92],
    [-956,-272,30],[-872,-572,116],[124,-620,68],[184,-656,31],[-608,-512,176],[-440,-512,176],[-272,-512,176]].map(c=>({x:c[0],z:c[1],r:c[2]}));
  const ridges=[{a:[-1018,-300],b:[-1018,-718],w:22,h:9},{a:[-1018,-718],b:[225,-718],w:22,h:9},{a:[-170,250],b:[-95,300],w:16,h:6},{a:[-760,90],b:[-700,30],w:14,h:6}];
  const forests=[{x:-1010,z:140,r:40},{x:-960,z:410,r:40},{x:-640,z:690,r:45},{x:-420,z:60,r:50},{x:-210,z:130,r:45},{x:-700,z:300,r:40}];
  // ---- the start sites (west), each with its home sector: HQ, a Fortress in front, a Town and an Airbase either side
  const SITE=[[-970,-30,['Rimewatch','Hollin','Fort Sleet','Rimewatch Field'],['Icefall','Orrin','Fort Gale','Icefall Field']],
    [-950,260,['Westmere','Thornby','Fort Hail','Westmere Field'],['Eastmere','Kettlewick','Fort Boreal','Eastmere Field']],
    [-810,520,['Snowgate','Larkholm','Fort Tundra','Snowgate Field'],['Northgate','Halvard','Fort Talus','Northgate Field']],
    [-470,640,['Wolfsden','Brackwater','Fort Cairn','Wolfsden Field'],['Bearpeak','Saltmoor','Fort Flint','Bearpeak Field']]];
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
    desc:'Two to eight armies, one side against the other, on a huge map. The Northmere and the Southmere leave a broad isthmus of grassland between the snowy homelands; four docks give each side a port on both seas, and Crossway, the city, holds the middle. More armies, more bases.',
    blobs,carves:cv.concat(cv.map(TB)),channels:ch.concat(ch.map(TS)),ridges:ridges.concat(ridges.map(TS)),forests:forests.concat(forests.map(TB)),biomes,
    isles:[{x:-560,z:-470,rx:46,rz:32},{x:560,z:470,rx:46,rz:32}],sectors,cities:['Crossway'],railWater:8,navy:14,large:true});
  m.maxPlayers=8;m.perN=isthmusMap;m.nw=nw;convertMap(m);return m;}

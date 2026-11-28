# Counters by name: work out from the damage model how each unit fares against every other one for the same money and show
# "Beats" / "Countered by" with real unit names, on the Recruit hover card and on the selected unit's card.
import sys
sys.path.insert(0, '/home/claude/v2619')
from common import bump
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    c = s.count(a); assert c == n, (c, a[:120]); s = s.replace(a, b)

rep("function unitTipHTML(k){", r"""// (vNEW) COUNTERS: how a unit fares against each other unit for the same money, from the damage model. Equal spend on each side; a
// side's fighting strength goes with its numbers squared (Lanchester), so the ratio is (their cost / its cost)^2 x (its hp x its dps on
// them) / (their hp x their dps on it), nudged by range. 'Beats' clearly wins (>= 1.8), 'Countered by' clearly loses (<= 0.55).
const CTR={};
function ctrDps(a,b){if(!(a.dmg>0&&a.range>0))return 0;const C=G.COMBAT;
  let v=C.hit(a.weapon,a.dmg,b)*(a.volley||1)*(a.guns||1)*(a.acc||1)/Math.max(.05,a.rof||1);
  if(a.mounts)for(const m of a.mounts)v+=C.hit(m.weapon,m.dmg,b)*(m.n||1)*(m.acc||1)/Math.max(.05,m.rof||1);
  return v>0&&isFinite(v)?v:0;}
function counters(k){if(CTR[k])return CTR[k];const A=UTYPES[k],out={beats:[],by:[]};if(!A||!(A.cost>0)||!(A.dmg>0&&A.range>0))return CTR[k]=out;
  // the fighting line only: no support units, no one-off Zeppelin; boats only count against boats (and what flies over them)
  const pool=RECRUITABLE.filter(t=>t!==A&&t.cost>0&&!t.static&&!t.mange&&!t.cvsys&&!t.builder&&!t.covert&&!t.banner&&!t.mega&&t.dmg>0&&t.range>0&&(A.naval||!t.naval)),R=[];
  for(const B of pool){const ab=ctrDps(A,B),ba=ctrDps(B,A);if(ab<=0&&ba<=0)continue;
    if(ba<=0)continue;   // a unit that can't shoot back at all isn't a match-up worth naming (tanks and AA vehicles, say)
    let r=ab<=0?0:Math.pow(B.cost/A.cost,2)*(A.hp*ab)/(B.hp*ba);
    if(ab>0&&ba>0)r*=Math.max(.6,Math.min(1.7,Math.sqrt((A.range||1)/(B.range||1))));
    if(!R.some(x=>x[0]===B.name))R.push([B.name,r]);}
  R.sort((p,q)=>q[1]-p[1]);out.beats=R.filter(x=>x[1]>=1.8).slice(0,3).map(x=>x[0]);out.by=R.filter(x=>x[1]<=.55).reverse().slice(0,3).map(x=>x[0]);
  return CTR[k]=out;}
window.__counters=counters;
function ctrHTML(k,sep,n){const c=counters(k),B=c.beats.slice(0,n||3),W=c.by.slice(0,n||3);if(!B.length&&!W.length)return '';
  return (B.length?`<span class="g">Beats</span> ${B.join(', ')}`:'')+(B.length&&W.length?sep:'')+(W.length?`<span class="w">Countered by</span> ${W.join(', ')}`:'');}
const ctrText=k=>{const c=counters(k);return (c.beats.length?'Beats '+c.beats.join(', '):'')+(c.beats.length&&c.by.length?'. ':'')+(c.by.length?'Countered by '+c.by.join(', '):'');};
function unitTipHTML(k){""")
rep("""${armed&&good.length?`<br><span class="g">Strong vs</span> ${good.join(', ')}`:''}${armed&&weak.length?`<br><span class="w">Weak vs</span> ${weak.join(', ')}`:''}""",
    """${(()=>{const h=ctrHTML(k,'<br>');return h?'<br>'+h:'';})()}""")
rep("""${gate?`<div class="sx6">${sxTile('hp',BICON.hp,Math.round(u.maxHp),'Health','Gate health: knock it to zero to breach the base')}${sxTile('arm',SICON.arm,Math.round(G.COMBAT.armorOf(d)),'Armour',SX_TIP.arm)}</div>`:statTiles(d)}</div>`;}""",
    """${gate?`<div class="sx6">${sxTile('hp',BICON.hp,Math.round(u.maxHp),'Health','Gate health: knock it to zero to breach the base')}${sxTile('arm',SICON.arm,Math.round(G.COMBAT.armorOf(d)),'Armour',SX_TIP.arm)}</div>`:statTiles(d)}${gate?'':(()=>{const h=ctrHTML(u.type,' · ',2);return h?`<div class="ctr" title="${ctrText(u.type)}">${h}</div>`:'';})()}</div>`;}""")
rep("#unitTip .vs{font-size:11.5px}#unitTip .vs .g{color:#7fe08f}#unitTip .vs .w{color:#ff8a6a}",
    "#unitTip .vs{font-size:11.5px}#unitTip .vs .g{color:#7fe08f}#unitTip .vs .w{color:#ff8a6a}\n.ucard2 .ctr{font-size:12px;line-height:1.35;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ucard2 .ctr .g{color:#7fe08f;font-weight:600}.ucard2 .ctr .w{color:#ff8a6a;font-weight:600}   /* (vNEW) counters on the unit card */")
s, nv = bump(s, 'Know Your Enemy', [
    'Counters by name: the Recruit hover card and the selected unit\'s card now say which units it Beats and which it is Countered by (a Rocket Team, for example, beats Heavy Tanks and SPGs and is countered by Machine Gun and Sniper Teams), worked out from the damage numbers for an even spend on each side, instead of the old armour-class list.',
])
open(dst, 'w', encoding='utf-8').write(s); print('ok', nv)

# 26.97 (Andrew, 2026-11-29): "you can remove grand strategy and no longer need to check for it, it has been deprecated".
# Removes the Grand Strategy mode (v25.23-25.29, off the main menu since 26.76) from the game and from the full test:
#  * sim.js: BALANCE.civ, the nation layer (civInit ... civCmd, espionage spy*), the civilization-only factions (Tidewater, Highmark,
#    Lumen, the Dawgs as an AI civ) and the Rebels, the Agent and Colonist units, the island world map (makeCivMap / civworld), and
#    every G.civ hook in the battle (hostile/allied, income, production, damage, vision, capture, tech locks, victory, commands)
#  * battle.js: the Civ-style interface (Nation screen, dock, leaders, notifications, advisor), its commands and key, the Agent and
#    Colonist icons, tips and recruit buttons
#  * menus.js: the setup screen and its launch / restart paths; keys.js: Shift+N; index.html: the screens, HUD cells and styles
#  * tools/full-test.js: no Grand Strategy mode in the "modes" run
#  Untouched: models.js (the Agent's car and the three nations' flags stay as unused art). Every other mode runs the same code paths
#  as before (the removed code only ran with opts.civ), so lockstep and replays are unchanged. An old Grand Strategy autosave can no
#  longer be resumed: Autosave.load() already drops a save whose map is gone, and says so.
#   python3 nociv_patch.py <base site> <new site>
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump

src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)

def r(k, a, b, n=1):
    s = S.f[k]; c = s.count(a); assert c == n, (k, 'found %d times, want %d' % (c, n), a[:120])
    S.f[k] = s.replace(a, b); S.changed.add(k)
def cut(k, start, end):   # delete from start (inclusive) to the first end after it (inclusive)
    s = S.f[k]; assert s.count(start) == 1, (k, 'start x%d' % s.count(start), start[:100])
    i = s.index(start); j = s.index(end, i) + len(end); S.f[k] = s[:i] + s[j:]; S.changed.add(k); return j - i
def dline(k, sub, n=1):   # delete every whole line holding sub (n of them)
    L = S.f[k].split('\n'); hit = [i for i, l in enumerate(L) if sub in l]
    assert len(hit) == n, (k, 'line x%d' % len(hit), sub[:100])
    S.f[k] = '\n'.join(l for i, l in enumerate(L) if i not in hit); S.changed.add(k)

S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Clear Field', date='2026-11-29', changes=[
    'Grand Strategy has been retired and removed from the game: the nation mode (off the main menu since 26.76), its Nation screen, research, diplomacy and espionage, the island world map, the three extra nations, the Rebels and the Agent and Colonist units. Every other mode plays exactly as before.',
    'An old Grand Strategy save can no longer be resumed: the main menu clears it when you try.',
])
S.changed.add('js/menus.js')

# ======================= sim.js =======================
k = 'js/sim.js'
dline(k, "const REBEL_FACTION={name:'Rebels'")
cut(k, "// (v25.23) Grand Strategy civilizations beyond the four rival armies", "for(const c of CIV_EXTRA)AI_POOL.push(c);\n")
cut(k, "    // Grand Strategy (v25.23): founds a new settlement", "covert:true,arm:2,vision:30},\n")
cut(k, "  // ---------------- Grand Strategy (v25.23): the nation layer.", "desc:'Influence +40%, culture +25%, prestige +10.'}]},\n")
cut(k, "// (v25.23) Grand Strategy: a world of islands for n civilizations", "desc:'A world of islands for the Grand Strategy mode.'};   // built for each game (createGame)\n")
dline(k, "if(mapDef.civgen){mapDef=makeCivMap(")
dline(k, "if(opts.civ)aiCfg=aiCfg.concat([{rebel:true,p:0,team:98}]);")
r(k, ",RBF=opts.civ?NF-1:-1;", ";")
r(k, "-(RBF>=0?1:0)", "")
r(k, "filter(f=>f!==HF&&f!==RBF)", "filter(f=>f!==HF)")
dline(k, "if(RBF>=0){F[RBF].ai=null;")
r(k, "if(f===HF||f===RBF)continue;", "if(f===HF)continue;", 3)
r(k, "aiCfg[f-H].rebel?REBEL_FACTION:", "")
dline(k, "if(hu&&opts.civ&&opts.civ.pick!=null&&AI_POOL[opts.civ.pick])")
r(k, "if(G.civ){if(F[a].rebel||F[b].rebel)return true;return civWarOf(a,b);}", "")
r(k, "if(F[a].team===F[b].team)return true;return !!G.civ&&civAllyOf(a,b);}", "return F[a].team===F[b].team;}")
cut(k, "  // =====================================================================\n  //  GRAND STRATEGY (v25.23)", "    if(c.k==='spy')return spyCmd(f,c);\n    return {ok:false};}\n")
dline(k, "  if(opts.civ)civInit();")
dline(k, "if(G.civ)for(const z of G.zones)if(z.owner===null)z.wild=true;")
r(k, "    {const L=G.civ&&civLocked(f,type);if(L)return `Needs ${L.name} (research it in the Nation screen).`;}\n", "", 2)
r(k, "*(G.civ?civBuildK(z.owner):1)", "", 2)
dline(k, "if(G.civ&&f!=null&&!def.static&&!def.struct){const k=1+civEff(f,'hp');")
dline(k, "if((d.colonist||d.covert)&&!G.civ)continue;")
r(k, "if(G.civ&&civLocked(f,t))return `${d.name}s are not researched yet.`;", "")
r(k, "if(t==='agent')return !!G.civ&&(z.type==='hq'||z.type==='town');if(t==='colonist')return !!G.civ&&(z.type==='hq'||z.type==='town');if(G.civ&&z.owner!=null&&civLocked(z.owner,t))return false;", "")
r(k, "||UTYPES[t].builder||UTYPES[t].colonist||UTYPES[t].covert)return [];", "||UTYPES[t].builder)return [];")
r(k, "&&!d.builder&&!d.covert&&!d.banner&&d.cost>0&&t!=='colonist'&&t!=='agent';", "&&!d.builder&&!d.banner&&d.cost>0;")
dline(k, "if(G.civ&&LANDC&&units.some(u=>u.def.covert))")
r(k, "*(G.civ?civDmgK(u.f):1)", "")
r(k, "if(G.civ)civOnDeath(t,f);", "")
dline(k, "if(G.civ&&(z.wild||z.owner!==null&&!hostile(f,z.owner)))continue;")
dline(k, "if(G.civ&&F[f].rebel){spyNeutral(z,'fell to armed rebels');return;}")
dline(k, "if(G.civ&&z.owner!=null&&z.owner!==f){z.civFrom=z.owner;")
r(k, "*(G.civ?civProdK(z.owner):1)", "", 3)
r(k, "{const L=G.civ&&civLocked(f,'hosp');if(L)return `Needs ${L.name} (research).`;}", "")
r(k, "{const L=G.civ&&civLocked(f,'silo');if(L)return `Needs ${L.name} (research).`;}", "")
r(k, "*(z.growUntil>G.time?BALANCE.civ.growK:1)", "")
dline(k, "      if(G.civ){inc*=civIncK(fac.id);hr*=civManK(fac.id);}")
r(k, "*(G.civ?civVisK(u.f):1)", "", 3)
dline(k, "if(G.civ&&G.civ.spy)for(const r of G.civ.spy.reveals)if(allied(r.f,f)&&r.until>G.time&&inR(")
dline(k, "if(G.civ&&G.civ.spy)for(const r of G.civ.spy.reveals)if(allied(r.f,V)")
dline(k, "if(G.civ&&G.civ.spy)for(const r of G.civ.spy.reveals)if(allied(r.f,f)&&r.until>G.time)st(")
dline(k, "if(G.civ&&spyRadarOut(f)){radarCache[f]={t:G.time,l};return l;}")
dline(k, "    if(G.civ)return;   // Grand Strategy ends on its victory conditions")
r(k, "if(G.civ)civTick(dt);", "")
dline(k, "if(G.civ)for(const n of G.civ.nations)civMetrics(n,0);")
dline(k, "      case 'civtax':case 'civres':case 'diplo':case 'spy':return civCmd(f,c);")
r(k, "civProgress:f=>G.civ?civProgress(f):null,spyOdds,spyCan:(f,c)=>spyCan(f,c),civKnows,spyRank,spyCode,spyStealable,civVisK,spyRadarOut,civCanResearch,civTechCost,civEff,civLocked,civInflOver,civNeighbours,civIncK,civProdK,civDmgK,civActName,civWants:(to,from,act,arg)=>civWants(to,from,act,arg),civRelParts:(a,b)=>G.civ?civRelParts(a,b):[],", "")
r(k, "createGame,makeCivMap,MAPS", "createGame,MAPS")
dline(k, "if(z.wild)continue;   // Grand Strategy")
# covert agents no longer exist: drop their exceptions from the world, targeting and radar
r(k, "||u.def.covert)continue;   // troops aboard a VTOL (and covert agents) are out of the world", ")continue;   // troops aboard a VTOL are out of the world")
r(k, "||o.emerge||o.def.covert)continue;", "||o.emerge)continue;")
r(k, "||o.onDeck||o.def.covert)return;", "||o.onDeck)return;")
r(k, "||isAir(o)||o.def.covert||!sees(", "||isAir(o)||!sees(")
r(k, "||o.def.static||o.def.covert)continue;", "||o.def.static)continue;")
r(k, "&&!isAir(u)&&!u.def.covert&&senses(", "&&!isAir(u)&&senses(")
r(k, "||fac.out||fac.rebel||", "||fac.out||")

# ======================= battle.js =======================
k = 'js/battle.js'
r(k, "  spy:c=>{const cc=Object.assign({k:'spy'},c);return act(cc,()=>G.spyCan(ME,cc));},\n  civtax:v=>act({k:'civtax',v}),civres:tech=>act({k:'civres',tech},()=>G.civCanResearch(ME,tech)),diplo:(act2,to,arg)=>act({k:'diplo',act:act2,to,arg}),\n", "")
dline(k, "  else if(G.civ)pushLog('Your nation rises.")
r(k, "crew:['inf',17],agent:['inf1',16],\n  colonist:['truck',19],rover:", "crew:['inf',17],\n  rover:")
r(k, "if(u.def.covert&&!G.allied(u.f,ME))return false;return G.allied(u.f,ME)||G.visibleToPlayer(u.x,u.z);}   // (v25.26) agents: only their owner sees them",
     "return G.allied(u.f,ME)||G.visibleToPlayer(u.x,u.z);}")
dline(k, "if(civUI.on){if(!e.repeat&&(k==='escape'||DKEYS.is(e,'civ')))")
dline(k, "if(G.civ&&DKEYS.is(e,'civ')&&!e.repeat)")
r(k, "G.factions.filter(f=>!f.rebel).map(f=>f.team)", "G.factions.map(f=>f.team)")
dline(k, "  agent:'<svg viewBox=")
dline(k, "  colonist:'<svg viewBox=")
r(k, "t!=='dropship'&&(!!G.civ||!(d.colonist||d.covert));};   // (v25.89) Agent and Colonist: Grand Strategy only", "t!=='dropship';};")
r(k, "&&!(G.civ&&G.civLocked(ME,t))", "")
r(k, "RECRUITABLE.filter(t=>(t.builder||t.colonist||t.covert)&&G.canField(z,t.key))", "RECRUITABLE.filter(t=>t.builder&&G.canField(z,t.key))")
dline(k, "        if(t.covert){grid+=cb({attrs:`data-rec=\"${t.key}\"`,icon:uIcon(t.key),name:'Agent'")
dline(k, "        if(t.colonist){grid+=cb({attrs:`data-rec=\"${t.key}\"`,icon:uIcon(t.key),name:'Colonist'")
dline(k, "  agent:'Agent (Grand Strategy).")
dline(k, "  colonist:'Colonist (Grand Strategy).")
r(k, "&&!t.builder&&!t.covert&&!t.banner&&", "&&!t.builder&&!t.banner&&")
r(k, "refreshCity();rushHud();hordeHud();civHud();", "refreshCity();rushHud();hordeHud();")
dline(k, "  else if(G.civ)$('#sZones').innerHTML=")
r(k, "facList.innerHTML=G.factions.filter(f=>!f.rebel).map(f=>{", "facList.innerHTML=G.factions.map(f=>{")
r(k, "uc=G.civ&&G.civKnows&&!G.civKnows(ME,f.id)?'?':G.unitCount(f.id)", "uc=G.unitCount(f.id)")
r(k, "if(G.hostile(i,f.id)&&!G.factions[i].rebel&&v>fv)", "if(G.hostile(i,f.id)&&v>fv)")
r(k, "function showEnd(o){civToggle(false);$('#civOffer').hidden=true;", "function showEnd(o){")
# the whole Civ-style interface: from its header to the blank line before the overlay section (its last line opens the Nation HUD)
s = S.f[k]; st = "// ---------- (v25.29) Grand Strategy: a Civ-style interface ----------\n"; assert s.count(st) == 1
i = s.index(st); j = s.index("\n\n// ---------- overlay ----------", i)
blk = s[i:j + 1]; assert blk.count('\n') > 400 and "if(G.civ){$('#civCell').hidden=false;" in blk.split('\n')[-2], blk.split('\n')[-2][:80]
S.f[k] = s[:i] + s[j + 1:]
r(k, "setPaused(on){modalOpen=on;if(on)civToggle(false);", "setPaused(on){modalOpen=on;")

# ======================= menus.js =======================
k = 'js/menus.js'
r(k, "POOL=SIM.AI_POOL.filter(p=>!p.civOnly);   // (v25.23) the Grand Strategy-only civilizations sit at the end of the pool", "POOL=SIM.AI_POOL;")
cut(k, "    if(o.civ){const VN={military:'Military'", "VICTORY FOR '+game.G.factions[o.civ.f].short.toUpperCase():''}`;}\n")
r(k, "{const fs=game.G.factions.filter(q=>!q.rebel);", "{const fs=game.G.factions;")
r(k, "c.tutorial?'Training':c.civ?'Grand Strategy':'Skirmish'", "c.tutorial?'Training':'Skirmish'", 2)
r(k, "window.ENV_TODMODE=(c.campaign||c.civ)?'rotate'", "window.ENV_TODMODE=c.campaign?'rotate'")
r(k, "campaign + grand strategy rotate the skies", "the campaign rotates the skies")
r(k, "${c.civ?'Grand Strategy · '+c.civ.n+' civilizations':c.carrierBattle", "${c.carrierBattle")
cut(k, "// ---- (v25.23) Grand Strategy: lead a nation on one world-sized map", "(the button is hidden; the mode is intact)\n")
r(k, "$('#edBtn').onclick=edOpen;$('#civBack').onclick=()=>show('mainMenu');", "$('#edBtn').onclick=edOpen;")
cut(k, "$('#civCards').onclick=e=>", "$('#civStart').onclick=startCiv;\n")
r(k, "mode:c.civ?'civ':c.carrierBattle", "mode:c.carrierBattle")
r(k, "if(cfg&&cfg.civ){startCiv();return;}", "", 2)

# ======================= keys.js =======================
dline('js/keys.js', "['civ', 'Screens', 'Your nation (Grand Strategy)', 'shift+n'],")

# ======================= index.html =======================
k = 'index.html'
L = S.f[k].split('\n')
a = next(i for i, l in enumerate(L) if l.startswith('#civScreen{position:fixed'))
b = next(i for i, l in enumerate(L) if l == '.cvoffer .cvPt.sm{margin-right:-4px}')
keep = [i for i in range(a, b + 1) if L[i] == '.good{color:var(--good)}.mid{color:var(--warn)}.bad{color:var(--bad)}']
assert b - a > 150 and len(keep) == 1 and L[b + 1].startswith('#score{'), (a, b)
L = L[:a] + [L[keep[0]]] + L[b + 1:]
S.f[k] = '\n'.join(L)
r(k, "#civSetupScreen.card.wide,", "")
r(k, "#civSetupScreen .setupGrid,", "", 2)
r(k, "#civSetupScreen h2,", "")
cut(k, "#civSetupScreen .col{", ".civVic .tog{line-height:1.35}\n")
cut(k, '<div id="civScreen" hidden', '<div id="civNotes" hidden aria-label="Notifications"></div>\n')
dline(k, '<div class="cell" id="civCell" hidden>')
dline(k, '<button class="go ghost" id="civMenuBtn" hidden')
cut(k, '  <section class="screen card wide" id="civSetupScreen" hidden>', '  </section>\n')
S.save()

# ======================= tools/full-test.js =======================
p = os.path.join(dst, 'tools', 'full-test.js'); t = open(p, encoding='utf-8').read()
for a2, b2 in [("(Skirmish, Carrier 1v1, Horde, Rush, Grand Strategy, Tutorial,", "(Skirmish, Carrier 1v1, Horde, Rush, Tutorial,"),
               ("\n      ['Grand Strategy', ['#civMenuBtn', '#civStart']], ['Tutorial', ['#tutBtn']], ['Devtest', ['#devBtn']]];",
                "\n      ['Tutorial', ['#tutBtn']], ['Devtest', ['#devBtn']]];")]:
    assert t.count(a2) == 1, a2; t = t.replace(a2, b2)
open(p, 'w', encoding='utf-8').write(t)
S = Site(dst); S.stamp(); S.save(); print('ok', nv)

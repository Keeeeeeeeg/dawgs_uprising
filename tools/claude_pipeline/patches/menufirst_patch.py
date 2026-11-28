# 26.39: MENU FIRST (#1). The big model data no longer holds up the page: the code loads, the menu shows, and the data files
# download behind it (in order, run as they arrive). A battle and the menu backdrop wait for them. The menu theme streams.
import sys, os, re, json; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst); p = S.f['index.html']
# ---- the data files fill in place (models.js keeps references to the empty objects it finds at load) ----
keys = []
for f in ('data/models-data.js', 'data/battle-data.js'):
    t = open(os.path.join(dst, f), encoding='utf-8').read().split('\n'); out = []
    for l in t:
        m = re.match(r'DAWGS_DATA\[("[^"]+")\]=', l)
        if m:
            assert l.endswith(';'); keys.append(json.loads(m.group(1))); l = 'DAWGS_FILL(' + m.group(1) + ',' + l[m.end():-1] + ');'
        out.append(l)
    out[0] = out[0] + ' (v26.39) Loaded after the menu shows: DAWGS_FILL fills the object the code already holds.'
    open(os.path.join(dst, f), 'w', encoding='utf-8').write('\n'.join(out))
print(len(keys), 'data keys')
# ---- the page: no blocking tags for the big files; the loader instead ----
def size(f): return os.path.getsize(os.path.join(dst, f))
for t in ['<script src="data/music.js?v=', '<script src="data/models-data.js?v=', '<script src="data/battle-data.js?v=']:
    i = p.index(t); j = p.index('</script>\n', i) + len('</script>\n'); p = p[:i] + p[j:]
for t in ['<script src="tex/marine/skint.js"></script>\n', '<script src="tex/veh/vtex.js"></script>\n', '<script src="tex/veh/vtex2.js"></script>\n']:
    assert p.count(t) == 1, t; p = p.replace(t, '')
FILES = [['data/models-data.js?v=0', size('data/models-data.js')], ['data/battle-data.js?v=0', size('data/battle-data.js')],
         ['tex/marine/skint.js', size('tex/marine/skint.js')], ['tex/veh/vtex.js', size('tex/veh/vtex.js')], ['tex/veh/vtex2.js', size('tex/veh/vtex2.js')]]
LOADER = '''<script>/* (v26.39) MENU FIRST: the big model data (about 25 MB) no longer holds up the page. The code loads, the menu shows, and
these files download behind it, each run in this order as it arrives. DAWGS_DATA starts with an empty object per key (models.js keeps
references to them) and DAWGS_FILL fills them in place. A battle (bootWith), the menu backdrop and the multiplayer loading screen wait
for DAWGS_LOAD.ready. To add a data file: put it in FILES; to add a key to data/*.js: add it to KEYS (the quick test checks both). */
window.DAWGS_DATA={};window.DAWGS_FILL=function(k,v){Object.assign(DAWGS_DATA[k]||(DAWGS_DATA[k]={}),v);};
window.DAWGS_MERGE=function(t,s){(window.DAWGS_LOAD.log||(window.DAWGS_LOAD.log=[])).push([t,s]);return Object.assign(t,s);};   /* models.js merges through this: replayed in the same order once the data is in */
(function(){
  var KEYS=%s;
  var FILES=%s;
  KEYS.forEach(function(k){DAWGS_DATA[k]={};});
  var L=window.DAWGS_LOAD={ready:false,got:0,total:0,err:null,cbs:[],onp:null,
    when:function(f){if(L.ready)f();else L.cbs.push(f);},
    pct:function(){return L.ready?100:Math.max(0,Math.min(99,Math.floor(L.got/L.total*100)));}};
  FILES.forEach(function(f){L.total+=f[1];});
  function show(){var e=document.getElementById('dataLoad');if(e){e.hidden=L.ready;var b=e.querySelector('b');if(b)b.textContent=L.err?'failed: reload the page':L.pct()+'%%';}if(L.onp)try{L.onp();}catch(x){}}
  function get(f){var url=f[0];
    return fetch(url).then(function(r){if(!r.ok&&url.indexOf('?')>0){url=url.split('?')[0];return fetch(url);}return r;}).then(function(r){
      if(!r.ok)throw new Error(r.status+' '+url);
      if(!r.body||!r.body.getReader)return r.text().then(function(t){L.got+=f[1];show();return t;});
      var rd=r.body.getReader(),parts=[],n=0;
      function pump(){return rd.read().then(function(x){if(x.done){var u=new Uint8Array(n),o=0;parts.forEach(function(q){u.set(q,o);o+=q.length;});return new TextDecoder().decode(u);}
        parts.push(x.value);n+=x.value.length;L.got+=x.value.length;show();return pump();});}
      return pump();});}
  var texts=FILES.map(get),chain=Promise.resolve();
  texts.forEach(function(pr,i){chain=chain.then(function(){return pr;}).then(function(t){var s=document.createElement('script');
    s.textContent=t+'\\n//# sourceURL='+FILES[i][0].split('?')[0];document.head.appendChild(s);});});
  chain.then(function(){(L.log||[]).forEach(function(x){Object.assign(x[0],x[1]);});   // models.js made its merges while the data was still empty: again, in the same order
    L.ready=true;show();var c=L.cbs;L.cbs=[];c.forEach(function(f){try{f();}catch(x){console.error(x);}});})
  .catch(function(x){L.err=x;show();console.error('[Dawgs] the unit models failed to load',x);});
  if(document.readyState==='loading')addEventListener('DOMContentLoaded',show);
})();
</script>
''' % (json.dumps(keys), json.dumps(FILES))
anchor = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>\n'
assert p.count(anchor) == 1; p = p.replace(anchor, anchor + LOADER)
# the menu's progress line
p = p.replace('<section class="screen card" id="settingsScreen" hidden>', '<div id="dataLoad" role="status">Loading unit models <b>0%</b></div>\n  <section class="screen card" id="settingsScreen" hidden>', 1)
assert 'id="dataLoad"' in p
k = p.index('</style>'); p = p[:k] + '''/* (v26.39) the menu's model-data progress line */
#dataLoad{position:fixed;left:50%;transform:translateX(-50%);top:max(12px,env(safe-area-inset-top,0px));white-space:nowrap;z-index:40;font-family:var(--f-mono);font-size:11px;letter-spacing:.06em;color:var(--dim);background:rgba(8,10,6,.7);border:1px solid var(--line);padding:4px 9px;pointer-events:none}
#dataLoad b{color:var(--text);font-weight:600}#dataLoad[hidden]{display:none}body:not(.inmenu) #dataLoad{display:none}
''' + p[k:]
# the page note (26.36's update never got saved: fixed here)
i = p.index('<!-- CODE LAYOUT'); j = p.index('-->', i) + 3
p = p[:i] + ('<!-- CODE LAYOUT (v26.39): the game is this page plus its scripts. js/*.js hold the code (sim.js the simulation, battle.js the renderer, '
  'input and HUD, menus.js the menus and game lifecycle, models.js the unit models and flags, keys.js the key bindings, assets.js, fx-sheets.js, '
  'blastkit.js, menu-backdrop.js); data/*.js hold the packed model data, filled in as DAWGS_FILL(key, data). The code loads through the <script> '
  'tags below; the big model data (data/*.js, tex/marine/skint.js, tex/veh/vtex.js, vtex2.js) loads after the menu shows, through the MENU FIRST '
  'loader below. Edit the file you need and publish it together with this page. Each ?v= is a fingerprint of its file, so browsers download a file '
  'again only when it changed: after editing, run the quick test with --stamp to update them. Keep onerror="dawgsRetry(this)" on the script tags. '
  'BEFORE EVERY PUBLISH run the quick test, tools/quick-test.js in this artifact (read it with the Artifact tool, then: node quick-test.js <folder '
  'holding index.html, js/ and data/> --stamp; it needs Playwright, about 40 s). It checks every file\'s syntax, the fingerprints and the changelog, '
  'boots the game, waits for the model data, runs a Devtest battle with every unit and fails on any script error. Publish only on PASS. -->') + p[j:]
S.f['index.html'] = p; S.changed.add('index.html')
n = S.f['js/models.js'].count('Object.assign(MODELS,'); S.f['js/models.js'] = S.f['js/models.js'].replace('Object.assign(MODELS,', 'DAWGS_MERGE(MODELS,'); S.changed.add('js/models.js'); print(n, 'model merges recorded')
# ---- waits ----
S.rep("function bootWith(c){\n", """function bootWith(c){
  if(window.DAWGS_LOAD&&!DAWGS_LOAD.ready){   // (vNEW) the unit models are still downloading: the loading screen waits for them
    const D=DAWGS_LOAD,upd=()=>{$('#ldStep').textContent=D.err?'The unit models failed to download. Reload the page to try again.':`Downloading unit models… ${D.pct()}%`;$('#ldFill').style.width=(D.pct()*.1).toFixed(1)+'%';};
    if(!c.multiplayer){$('#ldTitle').textContent='Loading';$('#ldKick').textContent=c.campaign?'Campaign':c.tutorial?'Training':c.civ?'Grand Strategy':'Skirmish';$('#ldMap').textContent=(MAPS[c.map]||{name:c.map||''}).name||'';$('#loadScreen').hidden=false;}
    upd();D.onp=upd;if(!c._dataWait){c._dataWait=true;D.when(()=>{D.onp=null;bootWith(c);});}return;}
""")
S.rep("  ldTimer=setInterval(()=>{const n=cfg&&cfg.net;if(!game||!n||!n.loadState){hideLoading();return;}",
      "  ldTimer=setInterval(()=>{if(!game&&window.DAWGS_LOAD&&!DAWGS_LOAD.ready&&!DAWGS_LOAD.err)return;   // (vNEW) still downloading the unit models\n    const n=cfg&&cfg.net;if(!game||!n||!n.loadState){hideLoading();return;}")
S.rep("})();if(window.__dawgsTest)MenuBG.sync=()=>{};",
      "})();{const s0=MenuBG.sync;let want=false,queued=false;MenuBG.sync=on=>{if(window.DAWGS_LOAD&&!DAWGS_LOAD.ready){want=on;if(!queued){queued=true;DAWGS_LOAD.when(()=>s0(want));}return;}s0(on);};}   /* (vNEW) the backdrop's units need the model data */if(window.__dawgsTest)MenuBG.sync=()=>{};")
# ---- the menu theme streams like the other tracks ----
S.rep("  if(window.VENTORA_MUSIC&&VENTORA_MUSIC.menu)tracks.push({id:'theme',name:'Main theme',builtin:true,data:VENTORA_MUSIC.menu});",
      "  tracks.push({id:'theme',name:'Main theme',builtin:true,url:'music/menu.mp4'});   // (vNEW) streams from the asset store (was 2 MB packed into the page)")
S.rep('window.DAWGS_ASSETS={"sfx/a_dive1.mp3"', 'window.DAWGS_ASSETS={"music/menu.mp4":"/_blob/f6063f571ee1c5a3c21e38efc2bbf678","sfx/a_dive1.mp3"')
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Menu First', [
    'The menu opens much sooner: the game used to download about 34 MB before showing anything. Now the code (about 4 MB) loads, the menu shows, and the unit models download behind it, with a small progress line at the bottom of the menu. If you start a battle before they finish, the loading screen waits for them.',
    'The main theme now streams like the other tracks instead of being packed into the page (2 MB less to wait for).',
])
S.changed.add('js/menus.js')
for k in list(S.f):
    if '(vNEW)' in S.f[k]: S.f[k] = S.f[k].replace('(vNEW)', '(v%s)' % nv); S.changed.add(k)
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)

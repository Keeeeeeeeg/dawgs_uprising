# 26.38: REBINDABLE KEYS (#6). js/keys.js holds the bindings; the battle's key handler asks DKEYS.is(e, action) instead of testing
# letters; the command card and recruit cards show the bound keys; Settings gets a Controls list.
import sys, shutil, os; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); shutil.copy('/home/claude/v2619/keys_src.js', os.path.join(dst, 'js/keys.js')); S = Site(dst)
# load it just before battle.js
S.rep('<script src="js/battle.js?v=', '<script src="js/keys.js?v=0" onerror="dawgsRetry(this)"></script>\n<script src="js/battle.js?v=')
# ---- the battle's key handler ----
R = [
 ("  if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'].includes(k)){keys.add(k);e.preventDefault();}",
  "  {const ck=['arrowup','arrowdown','arrowleft','arrowright'].includes(k)?k:DKEYS.is(e,'camUp')?'w':DKEYS.is(e,'camLeft')?'a':DKEYS.is(e,'camDown')?'s':DKEYS.is(e,'camRight')?'d':null;if(ck){keys.add(ck);KHELD[e.code]=ck;e.preventDefault();}}   // (vNEW) camera keys as bound"),
 ("  if(civUI.on){if(!e.repeat&&(k==='escape'||(k==='n'&&e.shiftKey))){", "  if(civUI.on){if(!e.repeat&&(k==='escape'||DKEYS.is(e,'civ'))){"),
 ("  if(G.civ&&k==='n'&&e.shiftKey&&!e.repeat&&!e.ctrlKey&&!e.metaKey){", "  if(G.civ&&DKEYS.is(e,'civ')&&!e.repeat){"),
 ("  if(k==='tab'){e.preventDefault();", "  if(DKEYS.is(e,'score')){e.preventDefault();"),
 ("  if(k==='r'&&placing){", "  if(DKEYS.loose(e,'rotate')&&placing){"),
 ("  if(k==='f'){const us=selUnits();", "  if(DKEYS.is(e,'fight')){const us=selUnits();"),
 ("  else if(k==='h'){A.order('stop',[...selected]);", "  else if(DKEYS.is(e,'halt')){A.order('stop',[...selected]);"),
 ("  else if(k==='q'){$('#bMissile').click();}", "  else if(DKEYS.is(e,'nuke')){$('#bMissile').click();}"),
 ("  else if(k==='v'&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey){$('#bRelay').click();}", "  else if(DKEYS.is(e,'relay')&&!e.shiftKey&&!$('#bRelay').hidden){$('#bRelay').click();}   // (vNEW) no relay to ping: the key recruits (V: Technical)"),
 ("b.innerHTML=(on?'Show bar':'Hide bar')+' <kbd>O</kbd>';", "b.innerHTML=(on?'Show bar':'Hide bar')+' <kbd>'+DKEYS.label('fold')+'</kbd>';"),
 ("Hide bar <kbd>O</kbd>", "Hide bar <kbd>⇧O</kbd>"),
 ('title="Hide or show the command bar (O)"', 'title="Hide or show the command bar (Shift+O)"'),
 ("<kbd>O</kbd><span>Fold the command bar", "<kbd>Shift+O</kbd><span>Fold the command bar"),
 ("  else if(k==='j'&&G.devtest&&!e.ctrlKey&&!e.metaKey){", "  else if(DKEYS.is(e,'spawn')&&G.devtest){"),
 ("  else if(k==='g'){if(selZone!=null", "  else if(DKEYS.is(e,'guard')){if(selZone!=null"),
 ("  else if(k==='p'){if(NET)", "  else if(DKEYS.is(e,'pause')){if(NET)"),
 ("  else if(k==='e'&&!e.ctrlKey&&!e.metaKey&&selUnits()", "  else if(DKEYS.is(e,'patrol')&&selUnits()"),
 ("  else if(k==='o'&&!e.ctrlKey&&!e.metaKey){cmdMini(", "  else if(DKEYS.is(e,'fold')){cmdMini("),
 ("  else if(k==='i'){$('#bPing').click();}", "  else if(DKEYS.is(e,'ping')){$('#bPing').click();}"),
 ("  else if(k==='f9'){e.preventDefault();", "  else if(DKEYS.is(e,'perf')){e.preventDefault();"),
 ("  else if(k==='m'&&e.shiftKey){", "  else if(DKEYS.is(e,'mute')){"),
 ("  else if(k==='m'){toggleBigMap();}", "  else if(DKEYS.is(e,'bigMap')){toggleBigMap();}"),
 ("  else if(k==='z'&&e.shiftKey){hotRecruit('sniper');}", "  else if(DKEYS.is(e,'rec_sniper')){hotRecruit('sniper');}"),
 ("  else if(k==='x'&&e.shiftKey){hotRecruit('flagb');}", "  else if(DKEYS.is(e,'rec_flagb')){hotRecruit('flagb');}"),
 ("  else if(k==='y'&&!e.shiftKey&&selUnits()", "  else if(DKEYS.is(e,'wave')&&!e.shiftKey&&selUnits()"),
 ("  else if(k==='t'&&e.shiftKey){hotRecruit('flak');}", "  else if(DKEYS.is(e,'rec_flak')){hotRecruit('flak');}"),
 ("  else if(k==='r'&&e.shiftKey){hotRecruit('qaa');}", "  else if(DKEYS.is(e,'rec_qaa')){hotRecruit('qaa');}"),
 ("  else if(k==='u'&&e.shiftKey){hotRecruit('lheli');}", "  else if(DKEYS.is(e,'rec_lheli')){hotRecruit('lheli');}"),
 ("  else if(k==='t'){toggleEmpire();}", "  else if(DKEYS.is(e,'bases')){toggleEmpire();}"),
 ("  else if(k==='a'&&(e.ctrlKey||e.metaKey)){", "  else if(DKEYS.is(e,'selMil')){"),
 ("  else if(k==='b'&&(e.ctrlKey||e.metaKey)){", "  else if(DKEYS.is(e,'selBld')){"),
 ("  else if(k==='.'&&!e.ctrlKey&&!e.metaKey){", "  else if(DKEYS.is(e,'idleRover')){"),
 ("  else if(k==='home'){cam.yaw=0;", "  else if(DKEYS.is(e,'camReset')){cam.yaw=0;"),
 ("  else if(k===' '){e.preventDefault();cam.x=homePt()", "  else if(DKEYS.is(e,'home')){e.preventDefault();cam.x=homePt()"),
 ("    const t=Object.values(UTYPES).find(u=>u.hot&&u.hot.toLowerCase()===k);if(t)hotRecruit(t.key);",
  "    const t=Object.values(UTYPES).find(u=>u.hot&&DKEYS.is(e,'rec_'+u.key));if(t)hotRecruit(t.key);   // (vNEW) by binding (Shift+V now gives the VTOL, not a Technical)"),
 ("addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));",
  "const KHELD={};   // (vNEW) which camera direction each held key drives\naddEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());if(KHELD[e.code]){keys.delete(KHELD[e.code]);delete KHELD[e.code];}});"),
 # labels on the command card and recruit cards
 ("cost:`$${t.cost}·${t.hr}`,key:t.hot,", "cost:`$${t.cost}·${t.hr}`,key:DKEYS.label('rec_'+t.key),"),
 ("cost:`$${T.cost}·${T.hr}`,key:T.hot,", "cost:`$${T.cost}·${T.hr}`,key:DKEYS.label('rec_'+T.key),"),
 ("cb({attrs:'data-cmd=\"fight\"',icon:CI.fight,name:'Fight',key:'F',", "cb({attrs:'data-cmd=\"fight\"',icon:CI.fight,name:'Fight',key:DKEYS.label('fight'),"),
 ("cb({attrs:'data-cmd=\"patrol\"',icon:CI.patrol,name:'Patrol',key:'E',", "cb({attrs:'data-cmd=\"patrol\"',icon:CI.patrol,name:'Patrol',key:DKEYS.label('patrol'),"),
]
for a, b in R: S.rep(a, b)
n = S.count("name:'Halt',key:'H',"); S.rep("name:'Halt',key:'H',", "name:'Halt',key:DKEYS.label('halt'),", n)
n = S.count("name:'Guard',key:'G',"); S.rep("name:'Guard',key:'G',", "name:'Guard',key:DKEYS.label('guard'),", n)
import re as _re
_h=S.f['js/battle.js'][S.f['js/battle.js'].index("addEventListener('keydown',e=>{\n  if(modalOpen)return;"):S.f['js/battle.js'].index("let lastGroup=null")]
_left=[m.group(0) for m in _re.finditer(r".{0,50}k==='(?!escape')[^']*'.{0,30}", _h)]
print('left in handler:', _left)
# ---- Settings > Controls ----
S.rep('    <h2 class="plHead">Music player</h2>\n', '''    <h2 class="plHead">Controls</h2>
    <p class="plNote">Click a key to change it, then press the new one (Esc cancels, Backspace leaves the action without a key). Kept in this browser. Esc, the arrow keys, 1–9 (control groups) and ` (draw) stay as they are. The help list shows the default keys.</p>
    <div class="keyList" id="keyList"></div>
    <div class="plBtns"><button class="go ghost sm" id="keyReset" type="button">Reset all keys</button></div>
    <h2 class="plHead">Music player</h2>
''')
_css='''/* (vNEW) Settings > Controls */
.keyList{display:grid;grid-template-columns:1fr;gap:2px;margin:6px 0 8px;max-height:360px;overflow:auto;padding-right:4px}
.keyList .kgHead{font-family:var(--f-display);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--dim);margin:8px 0 2px}
.keyList .kRow{display:grid;grid-template-columns:minmax(0,1fr) 92px minmax(0,.9fr);gap:8px;align-items:center;font-size:13px}
.keyList .kRow.changed .kName{color:var(--text)}.keyList .kName{color:var(--dim)}
.keyList .kBtn{font-family:var(--f-mono);font-size:12px;padding:3px 6px;background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);cursor:pointer;text-align:center}
.keyList .kBtn:hover,.keyList .kBtn:focus-visible{border-color:var(--acc,#7fe08f)}
.keyList .kWarn{font-size:11px;color:#ffd25a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media (max-width:560px){.keyList .kRow{grid-template-columns:minmax(0,1fr) 84px}.keyList .kWarn{grid-column:1/-1}}
'''
_k=S.f['index.html'].index('</style>'); S.f['index.html']=S.f['index.html'][:_k]+_css+S.f['index.html'][_k:]; S.changed.add('index.html')
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Your Keys', [
    'Rebindable keys: Settings now has a Controls list with every battle key (camera, orders, nuke, pings, screens, selection and each unit\'s recruit key). Click one and press the new key; Backspace leaves an action without a key, and Reset all keys puts them back. Keys that share a key are flagged. The command card and the recruit cards show your keys. Kept in this browser.',
    'Fixed: Shift+V recruited a Technical instead of the VTOL Transport, and V never recruited a Technical (it always tried the sensor relay, even with no relay to ping).',
    'The command bar now folds with Shift+O, so O recruits the Monitor again (it had stopped working in 26.30).',
])
S.changed.add('js/menus.js'); S.f['js/keys.js'] = open(os.path.join(dst, 'js/keys.js')).read(); S.changed.add('js/keys.js')
for k in list(S.f):
    if '(vNEW)' in S.f[k]: S.f[k] = S.f[k].replace('(vNEW)', '(v%s)' % nv); S.changed.add(k)
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)

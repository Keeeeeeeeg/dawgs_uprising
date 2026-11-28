// DAWGS UPRISING QUICK TEST: run before every publish, publish only on PASS. About 40 s (2 min with --shot).
//   node quick-test.js <folder>            the folder holding index.html, js/ and data/ exactly as you will publish them
//   node quick-test.js <folder> --stamp    first sets each script tag's ?v= to a fingerprint of that file (do this after editing)
//   node quick-test.js <folder> --shot a.png --assets <dir>
//     --shot   also renders one frame of a battle to a PNG (look at it: the HUD, units and ground should all be there)
//     --assets a folder with the game's other files (tex/, env/, mdl/, sfx/ ...): requests missing from <folder> are served from it.
//              Without it those files are simply missing (listed as a note): the game runs without them.
// Checks, in order:
//   1. files: every script the page loads exists and parses (syntax); each tag's ?v= is the fingerprint of its file (so browsers
//      download a file again exactly when it changed); GAME_VERSION and the newest CHANGELOG entry agree; no "(vNEW)" left
//   2. the page boots with no script error and the menu shows that version
//   3. a Devtest battle with every recruitable unit type on both sides (2 each), an attack-move, a Shift-queued move and a patrol,
//      run for 25 s at 3x speed with drawing switched off: no script error, and the battle clock really advanced
// Needs Playwright (require('playwright') with its Chromium). The test turns on the game's built-in test hooks by setting
// window.__dawgsTest before the page loads; players never have it set.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm'), crypto = require('crypto');
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const dir = args[0] && !args[0].startsWith('--') ? path.resolve(args[0]) : null;
if (!dir || !fs.existsSync(path.join(dir, 'index.html'))) { console.log('usage: node quick-test.js <folder with index.html, js/, data/> [--shot out.png] [--assets dir]'); process.exit(2); }
const shot = opt('--shot'), assets = opt('--assets') ? path.resolve(opt('--assets')) : null;
const t0 = Date.now(), fails = [], notes = [];

// ---- 1. files ----
const fp = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, f))).digest('hex').slice(0, 8);   // a file's fingerprint
let page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
if (args.includes('--stamp')) {
  let n = 0; page = page.replace(/"((?:js|data)\/[\w.-]+\.js)(?:\?v=[\w.]+)?"/g, (m, f) => fs.existsSync(path.join(dir, f)) ? (n++, '"' + f + '?v=' + fp(f) + '"') : m);
  fs.writeFileSync(path.join(dir, 'index.html'), page); notes.push('stamped ' + n + ' script tags with their files\' fingerprints');
}
// every js/ and data/ file the page loads: its script tags, and the model data loader's list (quoted paths)
const tags = [], seenF = new Set();
for (const m of page.matchAll(/"((?:js|data)\/[\w.-]+\.js)(?:\?v=([\w.]+))?"([^>\n]*>)?/g)) { if (seenF.has(m[1])) continue; seenF.add(m[1]);
  const isTag = page.slice(Math.max(0, m.index - 4), m.index) === 'src='; tags.push({ file: m[1], v: m[2] || null, attrs: isTag ? (m[3] || '') : null }); }
if (!tags.length) fails.push('the page loads no js/ or data/ scripts (is this the split layout?)');
let ver = null, top = null;
for (const t of tags) {
  const p = path.join(dir, t.file);
  if (!fs.existsSync(p)) { fails.push(t.file + ' is loaded by the page but missing from the folder'); continue; }
  const code = fs.readFileSync(p, 'utf8');
  try { new vm.Script(code, { filename: t.file }); } catch (e) { const ln = (e.stack || '').match(/\.js:(\d+)/); fails.push(t.file + (ln ? ' line ' + ln[1] : '') + ': ' + String(e).split('\n')[0]); }
  const g = code.match(/GAME_VERSION=\{number:'([\d.]+)'/); if (g) ver = g[1];
  const c = code.match(/CHANGELOG=\[\s*\{v:'([\d.]+)'/); if (c) top = c[1];
  if (code.includes('(vNEW)')) fails.push(t.file + ' still has "(vNEW)" in it (the version was never filled in)');
  if (t.attrs !== null && !/dawgsRetry/.test(t.attrs)) notes.push(t.file + ': its tag has no onerror="dawgsRetry(this)" fallback');
}
if (!ver) fails.push('no GAME_VERSION found in the scripts');
else {
  const off = tags.filter(t => fs.existsSync(path.join(dir, t.file)) && t.v !== fp(t.file)).map(t => t.file);
  if (off.length) fails.push('?v= is not the fingerprint of ' + off.join(', ') + ': run again with --stamp (otherwise browsers can keep an old copy)');
  if (top !== ver) fails.push('the newest CHANGELOG entry is ' + top + ' but GAME_VERSION is ' + ver);
}
notes.push('files: ' + tags.length + ' code and data files, version ' + ver);
if (fails.length) return finish();

// ---- a static server for the folder (and --assets) ----
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.bin': 'application/octet-stream' };
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html';
  const roots = [dir].concat(assets ? [assets] : []);
  for (const root of roots) { const f = path.join(root, path.normalize(u)); if (f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isFile()) {
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); return; } }
  r.writeHead(404); r.end();
});
server.listen(0, '127.0.0.1', () => browse('http://127.0.0.1:' + server.address().port + '/index.html').catch(e => { fails.push('test crashed: ' + e); finish(); }));

async function browse(url) {
  const { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const missing = new Set();
  const run = async (noRender, body) => {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    await p.addInitScript(nr => { window.__dawgsTest = true; if (nr) window.__noRender = true; window.__errs = []; const ce = console.error.bind(console);
      console.error = (...a) => { try { window.__errs.push(a.map(x => x && x.stack ? x.stack : String(x)).join(' ').slice(0, 700)); } catch (e) {} ce(...a); };
      addEventListener('error', e => window.__errs.push('uncaught: ' + (e.error && e.error.stack || e.message))); }, noRender);
    p.on('response', r => { if (r.status() >= 400) missing.add(r.url().replace(/^https?:\/\/[^/]+\//, '').split('?')[0]); });
    await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
    await p.goto(url, { waitUntil: 'load', timeout: 240000 });
    try { await body(p); } catch (e) { fails.push('test step failed: ' + String(e).split('\n')[0].slice(0, 300)); }
    const errs = await p.evaluate(() => window.__errs || []).catch(() => []);
    for (const e of new Set(errs)) if (!/Failed to load resource/.test(e)) fails.push('script error: ' + e.split('\n').slice(0, 3).join(' | '));
    await p.close(); };
  // ---- 2 + 3. boot and battle (drawing off, so it runs at speed) ----
  await run(true, async p => {
    await p.waitForFunction(() => typeof window.startDevtest === 'function', null, { timeout: 120000 });
    const bootMs = await p.evaluate(() => performance.now());
    await p.waitForFunction(() => !window.DAWGS_LOAD || window.DAWGS_LOAD.ready || window.DAWGS_LOAD.err, null, { timeout: 240000 });
    const data = await p.evaluate(() => window.DAWGS_LOAD ? { ms: performance.now(), err: window.DAWGS_LOAD.err && String(window.DAWGS_LOAD.err) } : null);
    if (data && data.err) fails.push('the model data failed to load: ' + data.err);
    const shown = await p.evaluate(() => { const e = document.getElementById('verTag'); return e ? e.textContent.trim() : ''; });
    if (!shown.includes(ver)) fails.push('the menu shows "' + shown + '", not version ' + ver);
    notes.push('boot: menu ready ' + (bootMs / 1000).toFixed(1) + ' s after the page started loading' + (data ? ', model data ' + (data.ms / 1000).toFixed(1) + ' s' : '') + ' (' + shown + ')');
    await p.evaluate(() => window.startDevtest());
    await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed, null, { timeout: 240000 });
    await p.waitForTimeout(2000);
    const r = await p.evaluate(async () => {
      const G = window.game._G(), act = window.game._act, ME = window.__ME(), c = window.game._cam(), out = {}, sleep = ms => new Promise(r => setTimeout(r, ms));
      const types = Object.keys(G.UTYPES).filter(k => { const t = G.UTYPES[k]; return !t.noRecruit && !t.static && !t.cvsys && !t.mange && t.cost > 0; });
      let ok = 0; const bad = [];
      for (const [i, t] of types.entries()) for (const en of [false, true]) {
        const res = act({ k: 'devspawn', type: t, x: c.x + (i % 8 - 4) * 12, z: c.z + (en ? 90 : 40) + Math.floor(i / 8) * 10, n: 2, enemy: en, attack: en });
        if (res && res.ok !== false) ok++; else if (!G.UTYPES[t].naval) bad.push(t + (en ? ' (enemy)' : '') + ': ' + (res && res.err)); }
      out.types = types.length; out.spawned = ok; out.bad = bad;
      const mine = G.units.filter(u => u.alive && u.f === ME && !u.def.static && !u.def.plane && !u.def.struct).slice(0, 40).map(u => u.id);
      act({ k: 'order', kind: 'amove', ids: mine, a: c.x, b: c.z + 80 });
      act({ k: 'order', kind: 'move', ids: mine.slice(0, 5), a: c.x + 10, b: c.z + 20, q: true });
      act({ k: 'order', kind: 'patrol', ids: mine.slice(5, 9), a: c.x - 20, b: c.z + 30 });
      out.queued = G.units.filter(u => u.oq && u.oq.length).length; out.patrols = G.units.filter(u => u.pat).length;
      window.__setSpeed(3); const g0 = G.time; await sleep(25000);
      out.simSeconds = +(G.time - g0).toFixed(1); out.alive = G.units.filter(u => u.alive).length; return out; });
    notes.push(`battle: ${r.types} unit types, ${r.spawned} groups spawned, ${r.simSeconds} s of battle, ${r.alive} units alive, ${r.queued} with queued orders, ${r.patrols} patrolling`);
    if (r.bad.length) fails.push('could not spawn: ' + r.bad.slice(0, 6).join('; '));
    if (!(r.simSeconds > 20)) fails.push('the battle ran only ' + r.simSeconds + ' s of game time in 25 s at 3x (stalled or erroring)');
    if (!(r.patrols > 0)) fails.push('the patrol order did not take');
  });
  // ---- optional: one rendered frame ----
  if (shot && !fails.length) await run(false, async p => {
    await p.waitForFunction(() => typeof window.startDevtest === 'function', null, { timeout: 120000 });
    await p.evaluate(() => window.startDevtest());
    await p.waitForFunction(() => window.game && window.game._G, null, { timeout: 240000 });
    await p.waitForTimeout(4000); await p.screenshot({ path: shot, timeout: 300000 }); notes.push('screenshot: ' + shot);
  });
  await b.close();
  const miss = [...missing].filter(m => !/\.(mp3|ogg|wav|mp4)$/.test(m));
  if (miss.length) notes.push(miss.length + ' other files not in the folder' + (assets ? ' or --assets' : ' (pass --assets to serve them)') + ', e.g. ' + miss.slice(0, 3).join(', '));
  finish();
}
function finish() {
  try { server.close(); } catch (e) {}
  console.log((fails.length ? 'FAIL' : 'PASS') + ' in ' + Math.round((Date.now() - t0) / 1000) + ' s');
  for (const n of notes) console.log('  · ' + n);
  for (const f of fails) console.log('  ✗ ' + f);
  process.exit(fails.length ? 1 : 0);
}

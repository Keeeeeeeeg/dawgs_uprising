// DAWGS UPRISING FULL TEST (about 10-15 min): the long checks the quick test leaves out. Run nightly on the live game, or by hand.
//   node full-test.js <folder> [--assets <dir>] [--only modes,sync,resume,perf] [--modes carrier,horde]
// <folder> holds index.html, js/ and data/ as published (and tools/). Missing art (tex/, env/ ...) is fine: it is only drawing.
//   1. modes   every mode starts from the menu like a player would (Skirmish, Carrier 1v1, Horde, Rush, Tutorial,
//              Devtest), runs 20 s of battle at 3x, and goes back to the menu, one after another in the same page (catches leaks
//              and errors in setting up and tearing down a battle)
//   2. sync    the same skirmish (same map seed) built in two separate pages and stepped 900 ticks (30 s) with no drawing: the
//              simulation's state hash must match at ticks 300, 600 and 900. Lockstep multiplayer depends on this: a mismatch is
//              a desync between players
//   3. resume  a skirmish played for 20 s, the page reloaded, "Your battle is still going" offered, Resume replays it back
//   4. perf    a Devtest battle with every unit type x4 on both sides: average simulation time per tick (fails over 25 ms)
// Fails on any script error anywhere. Prints PASS/FAIL per part. Needs Playwright.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const dir = args[0] && !args[0].startsWith('--') ? path.resolve(args[0]) : null;
if (!dir || !fs.existsSync(path.join(dir, 'index.html'))) { console.log('usage: node full-test.js <folder> [--assets dir] [--only modes,sync,resume,perf]'); process.exit(2); }
const assets = opt('--assets') ? path.resolve(opt('--assets')) : null, only = (opt('--only') || 'modes,sync,resume,perf').split(','), modeF = opt('--modes');
const T0 = Date.now(), results = [];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html';
  for (const root of [dir].concat(assets ? [assets] : [])) { const f = path.join(root, path.normalize(u)); if (f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isFile()) { r.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); return; } }
  r.writeHead(404); r.end(); });
server.listen(0, '127.0.0.1', () => main('http://127.0.0.1:' + server.address().port + '/index.html').catch(e => { results.push(['test', false, 'crashed: ' + String(e).slice(0, 300)]); done(); }));

async function main(url) {
  const { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  async function page() { const p = await ctx.newPage();
    await p.addInitScript(() => { window.__dawgsTest = true; window.__noRender = true; window.__errs = []; const ce = console.error.bind(console);
      console.error = (...a) => { try { window.__errs.push(a.map(x => x && x.stack ? x.stack : String(x)).join(' ').slice(0, 600)); } catch (e) {} ce(...a); };
      addEventListener('error', e => window.__errs.push('uncaught: ' + (e.error && e.error.stack || e.message))); });
    await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
    return p; }
  const errsOf = async p => (await p.evaluate(() => window.__errs || []).catch(() => [])).filter(e => !/Failed to load resource|ResizeObserver loop/.test(e)).map(e => e.split('\n').slice(0, 2).join(' | '));
  const ready = async p => { await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 240000 });
    await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 }); };
  const inBattle = p => p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 300000 });
  const click = async (p, sel) => { await p.waitForSelector(sel + ':visible', { timeout: 60000 }); await p.click(sel); await p.waitForTimeout(400); };
  const startNow = p => p.evaluate(() => { const b = document.getElementById('planGo'); if (b && b.offsetParent) b.click(); });
  const runFor = (p, ms) => p.evaluate(async ms => { const G = window.game._G(), t0 = G.time; window.__setSpeed(3); await new Promise(r => setTimeout(r, ms)); return +(G.time - t0).toFixed(1); }, ms);

  // ---- 1. every mode, one after another ----
  if (only.includes('modes')) { const p = await page(); await ready(p);
    const MODES = [['Skirmish', ['#playBtn', '#startGame']], ['Carrier 1v1', ['#playBtn', '#cv1']], ['Horde', ['#hordeBtn', '#hordeStart']], ['Rush', ['#rushBtn', '#rushStart']],
      ['Tutorial', ['#tutBtn']], ['Devtest', ['#devBtn']]];
    MODES.push(['Map Editor test play', ['#edBtn']]);   // (26.76) the editor: a two-HQ map, Test play, and back
    for (const [name, clicks] of MODES.filter(m => !modeF || modeF.split(',').some(f => m[0].toLowerCase().includes(f.toLowerCase())))) { const t = Date.now();
      if (await p.evaluate(s => { const b = document.querySelector(s); return !b || b.hidden; }, clicks[0])) { results.push(['mode: ' + name, true, 'skipped: not on the main menu']); continue; }
      try { for (const s of clicks) await click(p, s);
        if (name.startsWith('Map Editor')) await p.evaluate(() => { const M = MapEditor.map; M.zones = [{ name: 'West', type: 'hq', x: -300, z: 0 }, { name: 'East', type: 'hq', x: 300, z: 0 }, { name: 'Mid', type: 'town', x: 0, z: 120 }];
          M.roads = [{ pts: [[-280, 0], [0, 10], [280, 0]] }]; MapEditor.load(M); document.querySelector('#edPlay').click(); });
        await inBattle(p); await startNow(p);
        const ran = await runFor(p, 20000), errs = await errsOf(p);
        results.push(['mode: ' + name, ran > 5 && !errs.length, `${ran} s of battle in 20 s at 3x` + (errs.length ? '; errors: ' + errs.slice(0, 2).join(' || ') : '') + ` (${Math.round((Date.now() - t) / 1000)} s)`]);
        await p.evaluate(() => { window.__errs.length = 0; window.quitT(); }); await p.waitForTimeout(1500);
        if (name.startsWith('Map Editor')) { const ed = await p.evaluate(() => !!document.querySelector('#edRoot:not([hidden])')); results.push(['mode: ' + name + ' (back to the editor)', ed, ed ? 'ok' : 'the editor did not come back']);
          await p.evaluate(() => { MapEditor._st.dirty = false; document.querySelector('#edLibB').click(); }); await p.waitForTimeout(800); await p.evaluate(() => document.querySelector('#hmBack').click()); await p.waitForTimeout(800); }
        const back = await p.evaluate(() => !!document.querySelector('#mainMenu:not([hidden])'));
        if (!back) { await p.evaluate(() => { const m = document.querySelector('#menuBtn:not([hidden]),#quitBtn'); if (m) m.click(); }); await p.waitForTimeout(1000); }
        const errs2 = await errsOf(p); if (errs2.length) results.push(['mode: ' + name + ' (back to menu)', false, errs2.slice(0, 2).join(' || ')]);
        await p.evaluate(() => { window.__errs.length = 0; });
      } catch (e) { results.push(['mode: ' + name, false, String(e).split('\n')[0].slice(0, 200) + '; errors: ' + (await errsOf(p)).slice(0, 2).join(' || ')]);
        await p.goto('about:blank'); await ready(p); } }
    await p.close(); }

  // ---- 2. determinism: the same battle stepped in two pages must hash the same ----
  if (only.includes('sync')) { try {
    const p0 = await page(); await ready(p0); await click(p0, '#playBtn'); await click(p0, '#startGame'); await inBattle(p0);
    const cfg = await p0.evaluate(() => JSON.stringify(window.cfg, (k, v) => typeof v === 'function' ? undefined : v)); await p0.close();
    const hashes = [];
    for (let i = 0; i < 2; i++) { const p = await page(); await ready(p);
      await p.evaluate(c => window.bootWithT(Object.assign(JSON.parse(c), { _shown: true })), cfg); await inBattle(p);
      hashes.push(await p.evaluate(() => { window.__setSpeed(0); const G = window.game._G(), out = []; for (const n of [300, 300, 300]) { G.stepTicks(n); out.push(G.stateHash()); } return out; }));
      const errs = await errsOf(p); if (errs.length) results.push(['sync: page ' + (i + 1), false, errs.slice(0, 2).join(' || ')]); await p.close(); }
    const same = JSON.stringify(hashes[0]) === JSON.stringify(hashes[1]);
    results.push(['sync (lockstep determinism)', same, same ? 'state hashes match at ticks 300, 600, 900: ' + hashes[0].join(', ') : 'MISMATCH: ' + JSON.stringify(hashes)]);
  } catch (e) { results.push(['sync (lockstep determinism)', false, String(e).split('\n')[0].slice(0, 200)]); } }

  // ---- 3. save, reload, resume ----
  if (only.includes('resume')) { try {
    const p = await page(); await ready(p); await click(p, '#playBtn'); await click(p, '#startGame'); await inBattle(p); await startNow(p);
    await runFor(p, 20000); const t1 = await p.evaluate(() => window.game._G().time); await p.waitForTimeout(3000);
    await ready(p);
    const offered = await p.evaluate(() => !!document.querySelector('#resumeBox:not([hidden])'));
    if (!offered) results.push(['resume', false, 'after a reload the menu did not offer "Your battle is still going"']);
    else { await click(p, '#rsGo'); await p.waitForFunction(() => window.game && window.game._G && !window.game.resuming(), null, { timeout: 300000 });
      const t2 = await p.evaluate(() => window.game._G().time), errs = await errsOf(p);
      results.push(['resume', t2 >= t1 - 6 && !errs.length, `saved at ${t1.toFixed(1)} s of battle, resumed at ${t2.toFixed(1)} s` + (errs.length ? '; errors: ' + errs.slice(0, 2).join(' || ') : '')]); }
    await p.close();
  } catch (e) { results.push(['resume', false, String(e).split('\n')[0].slice(0, 200)]); } }

  // ---- 4. performance: a big Devtest battle, simulation time per tick ----
  if (only.includes('perf')) { try {
    const p = await page(); await ready(p); await p.evaluate(() => window.startDevtest()); await inBattle(p);
    const r = await p.evaluate(() => { const G = window.game._G(), act = window.game._act, c = window.game._cam(); window.__setSpeed(0);
      const types = Object.keys(G.UTYPES).filter(k => { const t = G.UTYPES[k]; return !t.noRecruit && !t.static && !t.cvsys && !t.mange && t.cost > 0 && !t.naval; });
      for (const [i, t] of types.entries()) for (const en of [false, true]) act({ k: 'devspawn', type: t, x: c.x + (i % 8 - 4) * 14, z: c.z + (en ? 100 : 30) + Math.floor(i / 8) * 12, n: 4, enemy: en, attack: true });
      G.stepTicks(60); const t0 = performance.now(); G.stepTicks(300); const ms = (performance.now() - t0) / 300;
      return { ms: +ms.toFixed(2), units: G.units.filter(u => u.alive).length }; });
    const errs = await errsOf(p);
    results.push(['perf (big battle)', r.ms <= 25 && !errs.length, `${r.ms} ms of simulation per tick with ${r.units} units (limit 25 ms; a tick is 1/30 s of game time)` + (errs.length ? '; errors: ' + errs.slice(0, 2).join(' || ') : '')]);
    await p.close();
  } catch (e) { results.push(['perf (big battle)', false, String(e).split('\n')[0].slice(0, 200)]); } }
  await b.close(); done();
}
function done() { try { server.close(); } catch (e) {}
  const bad = results.filter(r => !r[1]);
  console.log((bad.length ? 'FAIL' : 'PASS') + ' in ' + Math.round((Date.now() - T0) / 1000) + ' s · ' + (results.length - bad.length) + '/' + results.length + ' checks passed');
  for (const [n, ok, msg] of results) console.log('  ' + (ok ? '✓' : '✗') + ' ' + n + ': ' + msg);
  process.exit(bad.length ? 1 : 0); }

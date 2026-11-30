// multiplayer rejoin, with a fake room (no claude.ai needed): a 3-player battle whose host (seat 0) left before the other two
// had heard from it, then asks to rejoin from a new screen of the same account.
//   node rejointest.js <url of a site whose menus.js exposes window.__mpT> [started]
//   started: the other two have already played some turns before the rejoin (default: none played, still "loading")
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage();
  await p.addInitScript(() => { window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  await p.route(/menu-backdrop\.js/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));   // no 3D menu backdrop (it hogs the page in software GL)
  await p.goto(process.argv[2], { waitUntil: 'load' });
  await p.waitForFunction(() => !!window.__mpT, null, { timeout: 120000 });
  const started = process.argv[3] === 'started';
  const res = await p.evaluate(async started => {
    const T = window.__mpT, log = [], t0 = Date.now(), el = () => ((Date.now() - t0) / 1000).toFixed(1);
    const hub = { peers: new Map(), subs: new Map() };
    const list = id => [...hub.peers.values()].map(q => ({ peer: q.peer, by: q.by, presence: JSON.parse(JSON.stringify(q.presence)), sameTab: q.peer === id }));
    const notify = () => { for (const [id, cbs] of hub.subs) for (const cb of [...cbs]) { try { cb({ peers: list(id) }); } catch (e) { log.push('cb err ' + e.message); } } };
    const join = (id, by) => { hub.peers.set(id, { peer: id, by, presence: {} }); hub.subs.set(id, new Set()); setTimeout(notify, 0);
      return { presence(patch) { const q = hub.peers.get(id); if (q) for (const k in patch) { if (patch[k] === null) delete q.presence[k]; else q.presence[k] = JSON.parse(JSON.stringify(patch[k])); } setTimeout(notify, 0); return Promise.resolve(); },
        peers: () => list(id), onPeers(cb) { const s = hub.subs.get(id); s && s.add(cb); return () => { const s2 = hub.subs.get(id); s2 && s2.delete(cb); }; }, connected: () => true }; };
    const L = { id: 't1', rev: 1, map: 'spearhead', mode: 'teams', fog: true, started: true, seed: 5, tod: 'auto', ai: [],
      humans: [{ peer: 'A', by: 'uA', team: 1 }, { peer: 'B', by: 'uB', team: 1 }, { peer: 'C', by: 'uC', team: 2 }] };
    const names = ['Host', 'B', 'C'];
    const mkG = () => ({ STEP: 1 / 30, over: false, n: 0, applyCmd() {}, stepTicks(k) { this.n += k; }, stateHash() { return 7; } });
    const gB = join('B', 'uB'), gC = join('C', 'uC');   // the host's screen (A) is already gone
    const nB = T.makeNet(gB, L, 1, names, { myPeer: 'B' }), nC = T.makeNet(gC, L, 2, names, { myPeer: 'C' });
    const GB = mkG(), GC = mkG(), nets = [[nB, GB], [nC, GC]];
    let pumping = started;
    const pumpT = setInterval(() => { if (!pumping) return; for (const [n, G] of nets) { try { n.pump(G, 0.05); } catch (e) { log.push('pump err ' + e.message); } } }, 50);
    await new Promise(r => setTimeout(r, started ? 4000 : 1500));
    log.push(`${el()} s before rejoin: B ${JSON.stringify(nB.diag())}`);
    // the host's new screen asks to rejoin (what mpRejoin does)
    const gA = join('A2', 'uA');
    gA.presence({ rj: { s: [0], n: 0, r: -1, z: T.canZip ? 1 : 0 } });
    let hx = null;
    for (const end = Date.now() + 20000; Date.now() < end && !hx;) { await new Promise(r => setTimeout(r, 50)); for (const q of gA.peers()) { const h = q.presence.hx; if (!q.sameTab && h && h.p === 'A2' && h.f === 0) hx = h; } }
    if (!hx) { clearInterval(pumpT); return { ok: false, why: 'no answer within 20 s', log, B: nB.diag(), C: nC.diag() }; }
    log.push(`${el()} s answer: hx f=${hx.f} t=${hx.t}; B drop=${JSON.stringify(nB.diag().drop)}`);
    const body = JSON.parse(await T.unpackStr(hx.c, hx.z.join('')));
    const hist = []; for (const x of body.e) (hist[x[0]] = hist[x[0]] || []).push([x[1], x[2]]);
    if (!body.L || body.S !== 0) return { ok: false, why: 'bad body ' + JSON.stringify(body).slice(0, 200), log };
    const nA = T.makeNet(gA, body.L, 0, names, { myPeer: 'A2', rejoin: { hist, histEnd: hx.t, peerOf: body.P, drop: body.X } }), GA = mkG();
    nets.push([nA, GA]); pumping = true;
    let back = false;
    for (const end = Date.now() + 60000; Date.now() < end;) { await new Promise(r => setTimeout(r, 50)); const d = nA.diag(); if (d.live && d.turn > (d.myBack || 0) + 5) { back = true; break; } }
    await new Promise(r => setTimeout(r, 1500)); clearInterval(pumpT);
    const dA = nA.diag(), dB = nB.diag(), dC = nC.diag();
    log.push(`${el()} s after: A ${JSON.stringify({ turn: dA.turn, live: dA.live, myBack: dA.myBack, status: nA.status() })} B ${JSON.stringify({ turn: dB.turn, drop: dB.drop })} C ${JSON.stringify({ turn: dC.turn, drop: dC.drop })}`);
    return { ok: back && !dA.desync && !dB.desync && !dC.desync && Math.abs(dA.turn - dB.turn) < 20, back, log, ticks: [GA.n, GB.n, GC.n] };
  }, started);
  console.log(JSON.stringify(res, null, 1));
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5))));
  await b.close(); })();

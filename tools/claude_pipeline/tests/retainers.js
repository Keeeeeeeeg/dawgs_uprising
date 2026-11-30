// what keeps a finished battle alive: play Devtest, leave it for the main menu, GC, take a heap snapshot and print the shortest
// paths from the GC roots to the battle's THREE.Scene objects (and other big battle objects)
//   node retainers.js <url> [targetName=Scene] [paths=4]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const url = process.argv[2], target = process.argv[3] || 'Scene', NP = +(process.argv[4] || 4);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 650 } });
  await p.addInitScript(() => { window.__dawgsTest = false; });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  const cdp = await p.context().newCDPSession(p);
  await p.goto(url, { waitUntil: 'load', timeout: 240000 });
  await p.waitForFunction(() => (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready) && document.getElementById('devBtn'), null, { timeout: 240000 });
  const NB = +(process.env.BATTLES || 1);
  for (let k = 0; k < NB; k++) {
  await p.evaluate(() => document.getElementById('devBtn').click());
  await p.waitForFunction(() => !document.body.classList.contains('inmenu') && document.getElementById('loadScreen').hidden, null, { timeout: 600000, polling: 1000 });
  await p.waitForTimeout(5000);
  await p.evaluate(() => { document.getElementById('setBtn').click(); }); await p.waitForTimeout(600);
  await p.evaluate(() => { document.getElementById('quitBtn').click(); }); await p.waitForTimeout(+(process.env.QUITWAIT || 3000)); }
  await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage'); await p.waitForTimeout(500); await cdp.send('HeapProfiler.collectGarbage');
  const chunks = []; cdp.on('HeapProfiler.addHeapSnapshotChunk', e => chunks.push(e.chunk));
  await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
  const sceneName = await p.evaluate(() => THREE.Scene.name); const T2 = target === 'Scene' ? sceneName : target; console.log('Scene constructor is named', sceneName);
  await b.close();
  const snap = JSON.parse(chunks.join('')); chunks.length = 0;
  const m = snap.snapshot.meta, NF = m.node_fields.length, EF = m.edge_fields.length, nodes = snap.nodes, edges = snap.edges, S = snap.strings;
  const nT = m.node_fields.indexOf('type'), nN = m.node_fields.indexOf('name'), nE = m.node_fields.indexOf('edge_count'), nId = m.node_fields.indexOf('id'), nS = m.node_fields.indexOf('self_size');
  const eT = m.edge_fields.indexOf('type'), eN = m.edge_fields.indexOf('name_or_index'), eTo = m.edge_fields.indexOf('to_node');
  const nodeTypes = m.node_types[nT], edgeTypes = m.edge_types[eT];
  const N = nodes.length / NF, firstEdge = new Uint32Array(N + 1);
  for (let i = 0, e = 0; i < N; i++) { firstEdge[i] = e; e += nodes[i * NF + nE] * EF; } firstEdge[N] = edges.length;
  const name = i => S[nodes[i * NF + nN]], type = i => nodeTypes[nodes[i * NF + nT]];
  const ename = e => { const t = edgeTypes[edges[e + eT]], v = edges[e + eN]; return t === 'element' || t === 'hidden' ? `[${v}]` : S[v]; };
  // BFS from the root (node 0), ignoring weak edges; parent links give the shortest retaining path
  const par = new Int32Array(N).fill(-1), pe = new Int32Array(N).fill(-1); par[0] = 0; const q = [0];
  for (let h = 0; h < q.length; h++) { const i = q[h]; for (let e = firstEdge[i]; e < firstEdge[i + 1]; e += EF) { if (edgeTypes[edges[e + eT]] === 'weak') continue; const j = edges[e + eTo] / NF; if (par[j] < 0) { par[j] = i; pe[j] = e; q.push(j); } } }
  if (process.env.WEAK) {   // also the ones only weak edges lead to: a second BFS that follows weak edges too, for those
    const all = []; for (let i = 0; i < N; i++) if (type(i) === 'object' && name(i) === T2) all.push(i);
    console.log(`${all.length} "${T2}" objects in the snapshot, ${all.filter(i => par[i] >= 0).length} strongly reachable`);
    const wpar = new Int32Array(N).fill(-1), wpe = new Int32Array(N).fill(-1); wpar[0] = 0; const wq = [0];
    for (let h = 0; h < wq.length; h++) { const i = wq[h]; for (let e = firstEdge[i]; e < firstEdge[i + 1]; e += EF) { const j = edges[e + eTo] / NF; if (wpar[j] < 0) { wpar[j] = i; wpe[j] = e; wq.push(j); } } }
    for (const i of all.filter(i => par[i] < 0)) { const path = []; let j = i; while (j !== 0 && path.length < 40) { path.push(`${type(wpar[j])}:${name(wpar[j]).slice(0, 40)} --${edgeTypes[edges[wpe[j] + eT]] === 'weak' ? 'WEAK:' : ''}${ename(wpe[j])}--> `); j = wpar[j]; if (j < 0) break; }
      console.log('\n(weak) ' + (path.reverse().join('') + target).slice(-900)); }
  }
  const hits = []; for (let i = 0; i < N; i++) if (type(i) === 'object' && name(i) === T2 && par[i] >= 0) hits.push(i);
  console.log(`${hits.length} live "${T2}" objects`);
  const seen = { size: 0 };
  for (const i of hits.slice(0, 40)) {
    const path = []; let j = i; while (j !== 0 && path.length < 40) { path.push(`${type(par[j])}:${name(par[j]).slice(0, 40)} --${ename(pe[j])}--> `); j = par[j]; }
    const txt = path.reverse().join('') + target; const key = path.slice(0, 6).join('');
    console.log('\n' + txt.slice(-700)); if (++seen.size >= 40) break;
  }
})();

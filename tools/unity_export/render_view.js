// node render_view.js <map> <nAI> <x> <z> <dist> <pitch> <out.png>: a screenshot of the web game at one camera spot (for comparing with Unity)
const boot = require('./boot');
(async () => {
  const [map, nAI, x, z, d, pitch, out] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5], +process.argv[6], +process.argv[7], process.argv[8]];
  const { b, p, srv } = await boot(map, nAI, { render: true });
  
  await p.evaluate(([x, z, d, pitch]) => { const g = window.game; g._camTo(x, z, d); const c = g._cam(); c.pitch = pitch; }, [x, z, d, pitch]);
  await p.waitForTimeout(6000);
  await p.screenshot({ path: out, timeout: 400000 });
  await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.log('ERR', e); process.exit(1); });

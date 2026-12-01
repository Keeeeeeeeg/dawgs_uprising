// every main-menu backdrop scene (0 field, 1 carrier, 2 desert, 3 city, 4 ice): built, run a few seconds, drawn; script/shader errors + a picture each
//   node menuscenes.js <url> <outprefix> [scenes=0,1,2,3,4]
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  const errs = []; p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 400)); }); p.on('pageerror', e => errs.push('pageerror ' + String(e).slice(0, 400)));
  await p.addInitScript(() => { for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!C) continue; const L = C.prototype.linkProgram;
    C.prototype.linkProgram = function (pr) { L.call(this, pr); if (!this.getProgramParameter(pr, this.LINK_STATUS)) { const sh = this.getAttachedShaders(pr) || []; console.error('SHADER LINK FAILED ' + this.getProgramInfoLog(pr) + ' | ' + sh.map(x => this.getShaderInfoLog(x)).join(' | ').slice(0, 600)); } }; } });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  await p.goto(process.argv[2], { waitUntil: 'load', timeout: 240000 });
  await p.waitForFunction(() => (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready) && document.body.classList.contains('menubg'), null, { timeout: 240000 });
  await p.addStyleTag({ content: '#modal,#mainMenu,.menu,#verTag{opacity:0!important}' });
  for (const i of (process.argv[4] || '0,1,2,3,4').split(',').map(Number)) {
    const t0 = Date.now(); await p.evaluate(i => { MenuBG.scene(i); MenuBG.advance(3); }, i);
    await p.waitForTimeout(6000); await p.screenshot({ path: `${process.argv[3]}_s${i}.png`, timeout: 400000 });
    console.log('scene', i, ((Date.now() - t0) / 1000).toFixed(0) + ' s', 'errors so far', errs.length); }
  console.log(JSON.stringify([...new Set(errs.map(e => e.replace(/0x[0-9a-f]+/g, "")))], null, 1)); await b.close(); })();

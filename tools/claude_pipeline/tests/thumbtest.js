// renders the fortification card pictures straight away (thumbOne) and saves them: aagun/pillbox/flamer unit pictures + the facility ones
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 900, height: 600 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__noRender = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function', null, { timeout: 240000 });
  await p.evaluate(() => window.startDevtest()); await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed, null, { timeout: 240000 });
  const r = await p.evaluate(async () => { const out = { t: typeof window.game._th, f: 1, one: 1 };
    const H = window.game._th, thumbOne = H.one, THUMBS = H.T(), FTHUMBS = H.F(), fIcon = H.fi;
    for (const it of [['u', 'pillbox'], ['u', 'flamer'], ['f', 'aa'], ['f', 'pillbox']]) { try { thumbOne(it); } catch (e) { out['err_' + it[1]] = String(e); } }
    await new Promise(r => setTimeout(r, 3000));
    const grab = async u => { if (!u) return null; const bl = await (await fetch(u)).blob(); return await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(bl); }); };
    out.pics = { pillbox: await grab(THUMBS.pillbox), flamer: await grab(THUMBS.flamer), aagun: await grab(THUMBS.aagun), f_aa: await grab(FTHUMBS.aa), f_pillbox: await grab(FTHUMBS.pillbox) };
    out.icons = { aa: typeof fIcon === 'function' ? fIcon('aa').slice(0, 60) : null, flamer: fIcon('flamer').slice(0, 60) };
    return out; });
  for (const [k, v] of Object.entries(r.pics || {})) if (v) fs.writeFileSync(`${process.argv[3]}_${k}.png`, Buffer.from(v.split(',')[1], 'base64'));
  delete r.pics; console.log(JSON.stringify(r)); console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 3)))); await b.close(); })();

// node probe_build.js <map> <AI armies> <out.json>: what the Unity port needs to run the web game's base building (27.29).
//   rules  the BALANCE tables: facilities (cost, time, slot, production, limits), upgrades, building hit points, production and
//          training-queue timing, Garrison Drill, hospitals, Fortress battery guns, Airbase aprons, lots and footprints, and per
//          base type its slots, economy multiplier, roster and field cap
//   zones  per base: the laid-out pads (suggested sites: kind, place, facing, water), its slots and fortification budget, the
//          fixed inner slots of a walled base (where its Military buildings go, as findInnerMilSpot places them), an
//          Airbase's hangar spot, the deploy hatch, and the buildings it starts the battle with
//   mask   where a fortification may stand (the web's own canPlace, every base's buildings cleared while it asks): one bit per
//          walk-grid cell, base64; and where the site would need levelling first (build time x1.3)
const fs = require('fs'), boot = require('./boot');
(async () => {
  const [map, nAI, out] = [process.argv[2], +process.argv[3] || 1, process.argv[4]];
  const { b, p, srv } = await boot(map, nAI);
  const R = await p.evaluate(() => {
    const g = window.game, G = g._G(), B = G.BALANCE, F = G.factions, TAU = Math.PI * 2;
    const pick = (o, ks) => { const r = {}; for (const k of ks) if (o[k] !== undefined) r[k] = o[k]; return r; };
    const facs = Object.entries(B.facilities).map(([k, f]) => Object.assign({ key: k }, f, { seq: f.seq || [], manual: f.manual || [], only: f.only || [], not: f.not || [] }));
    const ztypes = Object.entries(B.zones).map(([k, z]) => ({ key: k, slots: z.slots, ecoMult: z.ecoMult, roster: z.roster, naval: z.naval || [], prodCap: z.prod.cap, garrison: z.garrison }));
    const rules = {
      facs, ztypes,
      upgradeCost: B.upgradeCost, upgradeSpeed: B.upgradeSpeed, upgradeTime: B.upgradeTime, demolishRefund: B.demolishRefund,
      buildingHp: B.buildingHp, production: B.production, recruitQ: B.recruitQ, build: B.build, lots: B.lots,
      plotFoot: Object.entries(B.plotFoot || {}).map(([k, v]) => ({ key: k, d: v[0], w: v[1] })),
      upgradedDefenceHp: B.upgradedDefenceHp, upgradedDefenceRange: B.upgradedDefenceRange, aaL3: pick(B.aaL3, ['costK', 'hpK']),
      drill: B.drill, heal: pick(B.heal, ['hospitalCost', 'levelCost', 'hospitalTime', 'levelTime', 'hospitalLevels', 'hospMult', 'hospR', 'mult', 'reach']),
      battery: B.manning && B.manning.battery, apron: B.apron, portTrade: B.port ? B.port.tradeMult : 1,
      threatPause: B.capture.threatPause, unitCap: G.UNIT_CAP,
      // (27.29) base turrets: how many tiers each base type may have, rebuild timing, specialisation prices and names
      turrets: (T => T && { cap: Object.entries(T.cap).map(([k, v]) => ({ key: k, n: v })), rebuild: T.rebuild, quiet: T.quiet, buildTime: T.buildTime, specCost: T.specCost, aiAt: T.aiAt,
        specs: Object.entries(T.specs).map(([k, v]) => ({ key: k, name: v.name })) })(B.turrets),
    };
    const wpt = w => w ? [+w.x.toFixed(2), +w.z.toFixed(2)] : null;
    // the fixed inner slots (sim.js baseMilSlots: a, b along / across the gate axis) for each walled base type
    const SLOTS = {
      hq: [[11.5, -13.5, -1, 'barracks'], [-2.0, -13.5, -1, 'motorpool'], [1.5, 14.0, 1, 'foundry'], [13.5, 10.5, 1, 'helipad']],
      fortress: [[-5.5, -13.0, -1, 'barracks'], [-5.5, 13.0, 1, 'motorpool'], [5.5, 11.5, 1, 'foundry'], [5.5, -11.5, -1, 'helipad']],
      airbase: [[14.2, -31.0, 0, 'barracks'], [14.2, 31.0, 0, 'helipad']],
      port: [[10.5, 28.5, 0, 'barracks']],
      townMega: [[7.5, -10.5, -1, 'barracks'], [7.5, 10.5, 1, 'motorpool']],
      town: [[-.8, -4.6, -1, 'barracks', 1], [-.8, 4.6, 1, 'motorpool', 1]],
    };
    const zones = G.zones.map(z => {
      const r = { id: z.id, name: z.name, type: z.type, farm: !!z.farm, slots: z.slots || { mil: 0, eco: 0, fort: 0 }, budget: z.budget || 0, spots: [], inner: [], hangar: null, hatch: null, plots: [] };
      for (const s of z.spots || []) r.spots.push({ x: +s.x.toFixed(2), z: +s.z.toFixed(2), ang: +(s.ang || 0).toFixed(4), kind: s.kind || '', tag: s.tag || '', portSy: !!s.portSy, water: wpt(s.water) });
      if (z.wall) {
        const key = (z.wall.port || z.type === 'port') ? 'port' : z.type === 'town' ? (z.wall.mega ? 'townMega' : 'town') : z.type;
        for (const s of SLOTS[key] || []) { const w = G.wallWorld(z, s[0], s[1]); r.inner.push({ x: +w.x.toFixed(2), z: +w.z.toFixed(2), ang: +((z.gate || 0) + s[2] * Math.PI / 2).toFixed(4), type: s[3], compact: !!s[4] }); }
        if (z.type === 'airbase') { const W = z.wall, a0 = 8.4, L = W.front + W.thick - a0, w = G.wallWorld(z, a0 + L / 2, 16.6); r.hangar = { x: +w.x.toFixed(2), z: +w.z.toFixed(2), ang: +(z.gate || 0).toFixed(4), b: 16.6 }; }
      }
      try { const h = G.hatchSpot(z); if (h) r.hatch = { x: +h.x.toFixed(2), z: +h.z.toFixed(2), a: +(h.a || 0).toFixed(4) }; } catch (e) { }
      // (27.29) the base's turret mounts at Garrison Drill II and III (sim.js turretMounts: world x, z, the mount's height above
      // sea level, its facing as a game angle, its tier), and a Fortress's battery gun pits (FORT_LAYOUT.pits)
      const mounts = L => { const W = z.wall, out = []; if (L < 2 || !W) return out; const T = B.turrets, cap = T.cap[z.type] || 1;
        if (W.light) { for (const t of W.towers) { if ((t[4] || 0) > L) continue; out.push({ a: t[0], b: t[1], h: W.towerH + T.towerTop, tier: Math.min(L >= 3 ? 2 : 1, cap), la: Math.atan2(-t[3], -t[2]) }); } }
        else { const M = T.mounts[z.type]; if (M) { for (const m of M.sentry) out.push({ a: m[0], b: m[2], h: m[1] * G.wallKY(z) + (z.type === 'fortress' ? T.lift.fort2 : T.lift[2]), tier: Math.min(2, cap), la: -m[3] });
          if (L >= 3) for (const m of M.siege) out.push({ a: m[0], b: m[2], h: m[1] * G.wallKY(z) + T.lift[3], tier: Math.min(3, cap), la: -m[3] }); } }
        return out.map(m => { const w = G.wallWorld(z, m.a, m.b); return { x: +w.x.toFixed(2), z: +w.z.toFixed(2), y: +((z.y || 0) + m.h).toFixed(3), ang: +((z.gate || 0) + m.la).toFixed(4), tier: m.tier }; }); };
      try { r.mounts2 = mounts(2); r.mounts3 = mounts(3); } catch (e) { r.mounts2 = []; r.mounts3 = []; }
      r.pits = [];
      try { if (z.type === 'fortress' && G.FORT_LAYOUT && G.FORT_LAYOUT.v2 && z.wall) for (const q of G.FORT_LAYOUT.pits) { const w = G.fortW(z, q[0], q[1]);
        r.pits.push({ x: +w.x.toFixed(2), z: +w.z.toFixed(2), ang: +Math.atan2(w.z - z.z, w.x - z.x).toFixed(4) }); } } catch (e) { }
      r.air = !!z.air;
      for (const q of z.plots || []) {
        if (!q.fac) continue;
        r.plots.push({ x: +q.x.toFixed(2), z: +q.z.toFixed(2), y: +(q.y || 0).toFixed(2), ang: +(q.ang || 0).toFixed(4), type: q.fac.type, level: q.fac.level || 1, state: q.fac.state,
          staticHangar: !!q.staticHangar, inBase: !!q.inBase, portSy: !!q.portSy, compact: !!q.compact, hangarB: q.hangarB != null ? q.hangarB : null, water: wpt(q.water),
          hp: q.body ? Math.round(q.body.maxHp) : 0 });
      }
      return r;
    });
    // the fortification mask: canPlace for a Watchtower (a small lot; no unit cap involved), facing out from the base
    const GW = G.GW, GH = G.GH, CELL = G.CELL, X0 = G.X0, Z0 = G.Z0, BLD = B.build;
    const fort = new Uint8Array(Math.ceil(GW * GH / 8)), prep = new Uint8Array(Math.ceil(GW * GH / 8));
    const saved = G.zones.map(z => ({ owner: z.owner, contested: z.contested, plots: z.plots })), money = F[0].money;
    for (const z of G.zones) z.plots = [];
    F[0].money = 1e9; let n = 0, ok = 0;
    for (const z of G.zones) {
      if (z.farm) continue;
      z.owner = 0; z.contested = false;
      const R0 = z.r + BLD.minFromCentre, R1 = z.r + BLD.radius;
      const i0 = Math.max(0, Math.floor((z.x - R1 - X0) / CELL)), i1 = Math.min(GW - 1, Math.floor((z.x + R1 - X0) / CELL));
      const j0 = Math.max(0, Math.floor((z.z - R1 - Z0) / CELL)), j1 = Math.min(GH - 1, Math.floor((z.z + R1 - Z0) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const k = j * GW + i; if (fort[k >> 3] & (1 << (k & 7))) continue;
        const x = X0 + (i + .5) * CELL, zz = Z0 + (j + .5) * CELL, d = Math.hypot(x - z.x, zz - z.z);
        if (d < R0 || d > R1) continue; n++;
        const ang = Math.atan2(zz - z.z, x - z.x);
        if (G.canPlace(0, z.id, 'watchtower', x, zz, ang)) continue;
        fort[k >> 3] |= 1 << (k & 7); ok++;
        if (G.sitePrep(x, zz)) prep[k >> 3] |= 1 << (k & 7);
      }
      const s = saved[z.id]; z.owner = s.owner; z.contested = s.contested;
    }
    G.zones.forEach((z, i) => { z.plots = saved[i].plots; z.owner = saved[i].owner; z.contested = saved[i].contested; });
    F[0].money = money;
    const b64 = a => { let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); return btoa(s); };
    return { rules, zones, mask: { fort: b64(fort), prep: b64(prep), tested: n, ok } };
  });
  fs.writeFileSync(out, JSON.stringify(R));
  console.log(map, 'zones', R.zones.length, 'spots', R.zones.reduce((a, z) => a + z.spots.length, 0), 'start plots', R.zones.reduce((a, z) => a + z.plots.length, 0),
    'inner', R.zones.reduce((a, z) => a + z.inner.length, 0), '| fort mask', R.mask.ok, '/', R.mask.tested);
  await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });

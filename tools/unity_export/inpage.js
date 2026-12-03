// Runs inside the web game's page (window.__dawgsTest hooks) and turns the battlefield into the files the Unity
// slice builder reads: a DWG1 mesh bank (static world by 96 m tile and material, plus instanced prop prototypes),
// materials, textures, prop instances, terrain heights + splat, lights / fog / camera, zones and the walk grids.
// Axes: game (x, y, z) -> Unity (x, y, -z); triangles are re-wound to match.
window.__dawgsExport = function () {
  const g = window.game, G = g._G(), S = g._scene(), TM = g._terrain(), UM = g._meshes(), THREE = window.THREE;
  S.updateMatrixWorld(true);
  const unitRoots = new Set(UM.values());
  const X0 = G.X0, Z0 = G.Z0, W = G.WORLD_W, H = G.WORLD_H, TILE = 96;

  // ---------- materials and textures ----------
  const mats = [], matIds = new Map(), texs = [], texIds = new Map(), hex = c => c ? c.getHexString() : '000000';
  function texId(t) {
    if (!t || !t.image) return -1;
    const key = t.image;
    if (texIds.has(key)) return texIds.get(key);
    const id = texs.length; let data = null;
    try {
      const img = t.image, c = document.createElement('canvas'), w = img.width, h = img.height;
      c.width = w; c.height = h; const x = c.getContext('2d');
      if (img.data && !(img instanceof HTMLImageElement) && !(img instanceof HTMLCanvasElement)) {
        const d = new ImageData(w, h), src = img.data, ch = src.length / (w * h);
        for (let i = 0; i < w * h; i++) { d.data[i * 4] = src[i * ch]; d.data[i * 4 + 1] = src[i * ch + (ch > 1 ? 1 : 0)]; d.data[i * 4 + 2] = src[i * ch + (ch > 2 ? 2 : 0)]; d.data[i * 4 + 3] = ch > 3 ? src[i * ch + 3] : 255; }
        x.putImageData(d, 0, 0);
      } else x.drawImage(img, 0, 0);
      if (t.flipY === false && img instanceof HTMLCanvasElement) { /* canvases keep their orientation */ }
      data = c.toDataURL('image/png').split(',')[1];
    } catch (e) { data = null; }
    let src = null; try { const u = t.image.currentSrc || t.image.src; if (u && !u.startsWith('data:') && !u.startsWith('blob:')) src = new URL(u, location.href).pathname; } catch (e) {}
    texs.push({ i: id, name: 'tex_' + id, wrap: t.wrapS === THREE.RepeatWrapping, file: 't' + id + '.png', data, src, w: t.image.width, h: t.image.height });
    texIds.set(key, id); return id;
  }
  function matId(m) {
    if (matIds.has(m)) return matIds.get(m);
    const d = {
      unlit: m.type === 'MeshBasicMaterial', color: hex(m.color), col: m.color ? [m.color.r, m.color.g, m.color.b] : [1, 1, 1],
      emi: m.emissive ? [m.emissive.r, m.emissive.g, m.emissive.b] : [0, 0, 0], tex: texId(m.map), emap: texId(m.emissiveMap),
      vc: !!m.vertexColors, transparent: !!m.transparent, opacity: m.opacity, emissive: hex(m.emissive),
      emissiveIntensity: m.emissiveIntensity == null ? 1 : m.emissiveIntensity, doubleSided: m.side === THREE.DoubleSide,
      alphaTest: m.alphaTest || 0, shininess: m.shininess == null ? -1 : m.shininess, additive: m.blending === THREE.AdditiveBlending, type: m.type
    };
    // identical materials share one id
    const sig = JSON.stringify(d);
    for (const q of mats) if (q._sig === sig) { matIds.set(m, q.id); return q.id; }
    d.id = mats.length; d._sig = sig; mats.push(d); matIds.set(m, d.id); return d.id;
  }
  const okMat = m => m && /^Mesh(Lambert|Phong|Standard|Basic|Physical|Toon)Material$/.test(m.type) && m.visible !== false;

  // ---------- geometry helpers ----------
  const entries = [];   // {h, pos, nor, col, uv, idx}
  const v3 = new THREE.Vector3(), n3 = new THREE.Vector3(), nm = new THREE.Matrix3();
  function hash32(arr) { let h = 0x811c9dc5; const u = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).toUpperCase().padStart(8, '0'); }
  function groupsOf(geo, mat) {
    const n = geo.index ? geo.index.count : geo.attributes.position.count;
    if (Array.isArray(mat)) return (geo.groups.length ? geo.groups : [{ start: 0, count: n, materialIndex: 0 }]).map(gr => ({ start: gr.start, count: Math.min(gr.count, n - gr.start), m: mat[gr.materialIndex] }));
    return [{ start: 0, count: n, m: mat }];
  }
  // growable typed arrays (plain JS arrays of numbers run a big map out of memory)
  class Buf { constructor(T) { this.T = T; this.a = new T(4096); this.length = 0; }
    push(...v) { if (this.length + v.length > this.a.length) { const b = new this.T(Math.max(this.a.length * 2, this.length + v.length)); b.set(this.a); this.a = b; } for (const x of v) this.a[this.length++] = x; }
    view() { return this.a.subarray(0, this.length); } }
  // world-baked triangles, bucketed by (tile, material)
  const buckets = new Map();
  function bucket(tx, tz, mid) {
    const k = tx + '_' + tz + '_' + mid; let b = buckets.get(k);
    if (!b) { b = { tx, tz, mat: mid, pos: new Buf(Float32Array), nor: new Buf(Float32Array), col: new Buf(Float32Array), uv: new Buf(Float32Array), idx: new Buf(Uint32Array), map: null, mapOf: null }; buckets.set(k, b); }
    return b;
  }
  function bakeMesh(o) {
    const geo = o.geometry, P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.color, U = geo.attributes.uv, I = geo.index;
    if (!P) return 0;
    nm.getNormalMatrix(o.matrixWorld);
    const flip = o.matrixWorld.determinant() < 0;
    let tris = 0;
    for (const gr of groupsOf(geo, o.material)) {
      if (!okMat(gr.m)) continue;
      const mid = matId(gr.m);
      for (let t = gr.start; t + 2 < gr.start + gr.count; t += 3) {
        const ia = I ? I.getX(t) : t, ib = I ? I.getX(t + 1) : t + 1, ic = I ? I.getX(t + 2) : t + 2;
        // centroid in world space decides the tile
        let cx = 0, cz = 0; const W3 = [];
        for (const vi of [ia, ib, ic]) { v3.fromBufferAttribute(P, vi).applyMatrix4(o.matrixWorld); W3.push([v3.x, v3.y, v3.z]); cx += v3.x; cz += v3.z; }
        if (!W3.every(w => isFinite(w[0]) && isFinite(w[1]) && isFinite(w[2]))) continue;   // degenerate geometry
        const tx = Math.floor((cx / 3 - X0) / TILE), tz = Math.floor((cz / 3 - Z0) / TILE);
        const b = bucket(tx, tz, mid);
        const order = flip ? [0, 1, 2] : [0, 2, 1];   // the z mirror flips winding; a mirrored object flips it back
        const vis = [ia, ib, ic];
        for (const k of order) {
          const vi = vis[k]; if (b.mapOf !== o) { b.mapOf = o; b.map = new Int32Array(P.count).fill(-1); } let ni = b.map[vi];
          if (ni < 0) {
            ni = b.pos.length / 3; b.map[vi] = ni;
            const w = W3[k]; b.pos.push(w[0], w[1], -w[2]);
            if (N) { n3.fromBufferAttribute(N, vi).applyMatrix3(nm).normalize(); b.nor.push(n3.x, n3.y, -n3.z); } else b.nor.push(0, 1, 0);
            if (C && gr.m.vertexColors) b.col.push(C.getX(vi), C.getY(vi), C.getZ(vi)); else b.col.push(1, 1, 1);
            if (U) b.uv.push(U.getX(vi), U.getY(vi)); else b.uv.push(0, 0);
          }
          b.idx.push(ni);
        }
        tris++;
      }
    }
    return tris;
  }
  // instanced props: one prototype per (geometry, material), instances as 13 floats each
  const protos = new Map();   // key -> {key, n, data[]}
  const protoMeshes = new Set();
  const im4 = new THREE.Matrix4(), w4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s4 = new THREE.Vector3(), p4 = new THREE.Vector3(), c4 = new THREE.Color();
  function protoMesh(o, key, gr) {
    if (protoMeshes.has(key)) return;
    protoMeshes.add(key);
    const geo = o.geometry, P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.color, U = geo.attributes.uv, I = geo.index;
    const pos = [], nor = [], col = [], uv = [], idx = [], map = new Map();
    for (let t = gr.start; t + 2 < gr.start + gr.count; t += 3) {
      const vis = [I ? I.getX(t) : t, I ? I.getX(t + 1) : t + 1, I ? I.getX(t + 2) : t + 2];
      for (const k of [0, 2, 1]) {
        const vi = vis[k]; let ni = map.get(vi);
        if (ni === undefined) {
          ni = pos.length / 3; map.set(vi, ni);
          pos.push(P.getX(vi), P.getY(vi), -P.getZ(vi));
          if (N) nor.push(N.getX(vi), N.getY(vi), -N.getZ(vi)); else nor.push(0, 1, 0);
          if (C && gr.m.vertexColors) col.push(C.getX(vi), C.getY(vi), C.getZ(vi)); else col.push(1, 1, 1);
          if (U) uv.push(U.getX(vi), U.getY(vi)); else uv.push(0, 0);
        }
        idx.push(ni);
      }
    }
    entries.push({ h: { key, mat: matId(gr.m), tx: 0, tz: 0, proto: key, nv: pos.length / 3, ni: idx.length }, pos, nor, col, uv, idx });
  }
  function instanced(o) {
    const geo = o.geometry; if (!geo.attributes.position) return 0;
    const gh = hash32(geo.attributes.position.array);
    let n = 0;
    for (const gr of groupsOf(geo, o.material)) {
      if (!okMat(gr.m)) continue;
      const key = 'p' + gh + '_' + matId(gr.m);
      protoMesh(o, key, gr);
      let pr = protos.get(key); if (!pr) { pr = { key, n: 0, data: [] }; protos.set(key, pr); }
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, im4); w4.multiplyMatrices(o.matrixWorld, im4); w4.decompose(p4, q4, s4);
        if (s4.x === 0 && s4.y === 0 && s4.z === 0) continue;   // hidden slots
        if (o.instanceColor) { c4.fromArray(o.instanceColor.array, i * 3); } else c4.setRGB(1, 1, 1);
        pr.data.push(p4.x, p4.y, -p4.z, -q4.x, -q4.y, q4.z, q4.w, s4.x, s4.y, s4.z, c4.r, c4.g, c4.b); pr.n++; n++;
      }
    }
    return n;
  }

  // ---------- (27.28) the ports' moving parts stay out of the bake: Unity builds them itself (DawgsPorts) ----------
  // the sea-gate doors (they slide open for the holder's ships), each Shipyard's slip boat (shown in its owner's colours, hidden
  // while a new boat sails out) and the slip's welding glow (on while one is being built)
  const hidden = [], portOf = {};
  const hideObj = o => { if (o.visible) { o.visible = false; hidden.push(o); } };
  // the sea-gate doors: the port kit's door meshes (by vertex count), each matched to its port by the gate's position
  try {
    const PK = window.PORT_KIT, nv = n => PK && PK.parts[n] ? atob(PK.parts[n].p).length / 6 : -1, nL = nv('seagate_doorL'), nR = nv('seagate_doorR');
    const W = new THREE.Vector3(), doors = [];
    S.traverse(o => { if (o.isMesh && o.userData.dynamic && o.geometry && o.geometry.attributes.position && (o.geometry.attributes.position.count === nL || o.geometry.attributes.position.count === nR)) doors.push(o); });
    for (const o of doors) {
      const dR = o.parent, R = dR.parent === S ? dR : dR.parent; dR.getWorldPosition(W);
      let best = null, bd = 30;
      for (const z of G.zones) if (z.seaGate) { const d = Math.hypot(z.seaGate.gx - W.x, z.seaGate.gz - W.z); if (d < bd) { bd = d; best = z; } }
      if (!best) continue; hideObj(o);
      portOf[best.id] = Object.assign(portOf[best.id] || {}, { gate: { x: R.position.x, z: R.position.z, ry: R.rotation.y, off: dR !== R ? dR.position.x : 0, n: (((portOf[best.id] || {}).gate || {}).n || 0) + 1 } });
    }
  } catch (e) { console.warn('sea gates', e); }
  // (27.28) walled bases: each gate's moving leaf (sinks into its slot for the holder's troops) leaves the bake; Unity builds it
  const leafOf = {};
  try {
    const ZV = g._ev ? g._ev('zoneVis') : null, M4 = new THREE.Matrix4();
    if (ZV) for (const z of G.zones) {
      const v = ZV[z.id], W = v && v.wall; if (!W || !W.leafL) continue;
      W.leafL.updateMatrixWorld(true);
      const pos = [], col = [];
      W.leafL.traverse(o => {
        if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
        const ge = o.geometry, P = ge.attributes.position, C = ge.attributes.color, idx = ge.index, mats = Array.isArray(o.material) ? o.material : [o.material];
        const mc = mats[0] && mats[0].color ? mats[0].color : new THREE.Color(1, 1, 1);
        const n = idx ? idx.count : P.count, V = new THREE.Vector3();
        for (let t = 0; t < n; t += 3) for (const k of [0, 2, 1]) {   // mirrored z: rewind
          const vi = idx ? idx.getX(t + k) : t + k; V.fromBufferAttribute(P, vi).applyMatrix4(o.matrixWorld);
          pos.push(+V.x.toFixed(3), +V.y.toFixed(3), +(-V.z).toFixed(3));
          const r = C ? C.getX(vi) : 1, gg = C ? C.getY(vi) : 1, b = C ? C.getZ(vi) : 1;
          col.push(+(r * mc.r).toFixed(3), +(gg * mc.g).toFixed(3), +(b * mc.b).toFixed(3));
        }
      });
      const e = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(); W.leafL.parent.matrixWorld.decompose(e, q, sc);
      leafOf[z.id] = { pos, col, drop: (W.kind === 'fort' ? 2.25 : 2.65) * sc.y };
      if (W.leafL.visible) { W.leafL.visible = false; hidden.push(W.leafL); }
    }
  } catch (e) { console.warn('gate leaves', e); }
  // (27.28) quay cranes and freighters: the crane's trolley (cable, hook, crate) and its container stack, and the freighters
  // sailing the sea lanes, leave the bake; Unity animates them (DawgsCranes). The crane's frame stays baked.
  const transit = { quays: [], lanes: [] };
  try {
    const TR = g._ev ? g._ev('TRANSIT') : null, QY = g._ev ? g._ev('QY') : null;
    if (TR && TR.quays) for (const zid in TR.quays) {
      const Q = TR.quays[zid]; if (!Q.cr) continue;
      hideObj(Q.cr.trolley); for (const c of Q.cr.stack) hideObj(c);
      const cr = Q.cr.cr; cr.updateMatrixWorld(true);
      transit.quays.push({ zid: +zid, cx: cr.position.x, cy: cr.position.y, cz: cr.position.z, ang: Q.ang, top: Q.top, scale: QY.scale, stack: Q.stack,
        bx: Q.berth[0], bz: Q.berth[1] });
    }
    if (TR && TR.sea) for (const L of TR.sea) {
      const pts = []; for (const p of L.pts) pts.push(+p[0].toFixed(2), +p[1].toFixed(2));
      transit.lanes.push({ pts, qA: L.qA ? L.qA.z.id : -1, qB: L.qB ? L.qB.z.id : -1 });
    }
    if (QY) transit.qy = { move: QY.move, crates: QY.crates, dock: QY.dock, scale: QY.scale };
    // the freighters: one instanced mesh of the Blender cargo ship
    const cargoN = g._ev(`packGeo('cargo',{HULL:hexC(0x2e3c48)}).attributes.position.count`);
    S.traverse(o => { if (o.isInstancedMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count === cargoN) { hideObj(o); transit.ships = (transit.ships || 0) + o.count; } });
  } catch (e) { console.warn('cranes', e); }
  S.traverse(o => { const D = o.userData; if (!D) return;
    if (D.vk && D.zid != null) { const w = new THREE.Vector3(); D.vk.getWorldPosition(w); hideObj(o);
      const P = portOf[D.zid] = portOf[D.zid] || {}; P.slip = { x: w.x, y: w.y, z: w.z }; }
    if (D.syFx) hideObj(o); });
  // ---------- (27.29) the bases' buildings stay out of the bake too: Unity draws them from its facility kit (DawgsFacilities), so
  // they can be built, upgraded, demolished, captured and destroyed. Their slabs and pad highlights go with them. The Port's
  // Shipyard stays in (DawgsPortVis works on it, and a Port always has it)
  try {
    const PV = g._ev('plotVis');
    for (const zid in PV) { const z = G.zones[zid]; if (!z) continue;
      for (const pi in PV[zid]) { const v = PV[zid][pi]; if (!v) continue; const pl = z.plots.find(q => q.i === +pi);
        if (pl && pl.fac && pl.fac.type === 'dockyard') continue;
        for (const k of ['fac', 'scaf', 'plate', 'hi']) if (v[k]) hideObj(v[k]); } }
  } catch (e) { console.warn('plots', e); }
  // ---------- walk the scene ----------
  const skipped = {}; let baked = 0, inst = 0;
  const skip = (o, why) => { skipped[why] = (skipped[why] || 0) + 1; };
  (function walk(o, visible) {
    if (unitRoots.has(o)) return skip(o, 'unit');
    if (o === TM) return skip(o, 'terrain');
    visible = visible && o.visible;
    if (!visible) return skip(o, 'hidden');
    if (o.isSprite || o.isPoints || o.isLine) return skip(o, o.type);
    if (o.isSkinnedMesh) return skip(o, 'skinned');
    if (o.isMesh) {
      if (o.geometry === TM.geometry || (o.geometry.attributes.position && o.geometry.attributes.position.count === TM.geometry.attributes.position.count)) skip(o, 'terrain overlay');
      else if (!Array.isArray(o.material) && !okMat(o.material)) skip(o, 'material ' + (o.material && o.material.type));
      else if (o.isInstancedMesh) inst += instanced(o);
      else baked += bakeMesh(o);
    }
    for (const c of o.children) walk(c, visible);
  })(S, true);
  for (const b of buckets.values()) {
    const key = 'W_' + b.tx + '_' + b.tz + '_m' + b.mat;
    entries.push({ h: { key, mat: b.mat, tx: b.tx, tz: b.tz, proto: '', nv: b.pos.length / 3, ni: b.idx.length }, pos: b.pos.view(), nor: b.nor.view(), col: b.col.view(), uv: b.uv.view(), idx: b.idx.view() });
    b.map = null;
  }
  buckets.clear();

  // ---------- the DWG1 bank ----------
  function bank(list) {
    const enc = new TextEncoder(); const parts = []; let size = 8;
    for (const e of list) {
      const hj = enc.encode(JSON.stringify(e.h)), nv = e.h.nv, ni = e.h.ni, bl = nv * 12 + nv * 4 + nv * 4 + nv * 8 + ni * 4;
      const body = new ArrayBuffer(bl), dv = new DataView(body); let o = 0;
      for (let i = 0; i < nv * 3; i++, o += 4) dv.setFloat32(o, e.pos[i], true);
      for (let i = 0; i < nv; i++, o += 4) { dv.setInt8(o, Math.round(Math.max(-1, Math.min(1, e.nor[i * 3])) * 127)); dv.setInt8(o + 1, Math.round(Math.max(-1, Math.min(1, e.nor[i * 3 + 1])) * 127)); dv.setInt8(o + 2, Math.round(Math.max(-1, Math.min(1, e.nor[i * 3 + 2])) * 127)); dv.setInt8(o + 3, 0); }
      for (let i = 0; i < nv; i++, o += 4) { for (let k = 0; k < 3; k++) dv.setUint8(o + k, Math.round(Math.max(0, Math.min(1, e.col[i * 3 + k])) * 255)); dv.setUint8(o + 3, 255); }
      for (let i = 0; i < nv * 2; i++, o += 4) dv.setFloat32(o, e.uv[i], true);
      for (let i = 0; i < ni; i++, o += 4) dv.setUint32(o, e.idx[i], true);
      parts.push(hj, body); size += 4 + hj.length + 4 + bl;
    }
    const out = new Uint8Array(size), dv = new DataView(out.buffer); out.set([68, 87, 71, 49]); dv.setInt32(4, list.length, true);
    let o = 8;
    for (let i = 0; i < parts.length; i += 2) { const hj = parts[i], body = new Uint8Array(parts[i + 1]); dv.setInt32(o, hj.length, true); o += 4; out.set(hj, o); o += hj.length; dv.setInt32(o, body.length, true); o += 4; out.set(body, o); o += body.length; }
    return out;
  }
  const b64 = u8 => { let s = ''; const CH = 0x8000; for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH)); return btoa(s); };
  window.__xEntries = entries;
  window.__xBank = (a, b) => b64(bank(entries.slice(a, b)).subarray(8));   // entries [a, b) without the file header

  // ---------- terrain: heights and splat from the rendered ground mesh ----------
  const TP = TM.geometry.attributes.position, TS = TM.geometry.attributes.splat;
  // the ground mesh is a regular grid: find its columns from the first row
  let VW = 1; while (VW < TP.count && Math.abs(TP.getZ(VW) - TP.getZ(0)) < 1e-4) VW++;
  const VH = TP.count / VW, gx0 = TP.getX(0), gz0 = TP.getZ(0), dx = TP.getX(1) - gx0, dz = TP.getZ(VW) - gz0;
  const tmw = TM.matrixWorld.elements, ty = tmw[13];
  function samp(x, z, attr, comp) {   // bilinear in the ground grid
    let fi = (x - gx0) / dx, fj = (z - gz0) / dz; fi = Math.max(0, Math.min(VW - 1.0001, fi)); fj = Math.max(0, Math.min(VH - 1.0001, fj));
    const i = Math.floor(fi), j = Math.floor(fj), a = fi - i, c = fj - j, k = j * VW + i;
    const get = q => comp < 0 ? attr.getY(q) : attr.array[q * attr.itemSize + comp];
    return get(k) * (1 - a) * (1 - c) + get(k + 1) * a * (1 - c) + get(k + VW) * (1 - a) * c + get(k + VW + 1) * a * c;
  }
  const RES = 1025, AR = 1024, hgt = new Float32Array(RES * RES);
  let hmin = 1e9, hmax = -1e9;
  for (let r = 0; r < RES; r++) for (let c = 0; c < RES; c++) {
    const x = X0 + c * W / (RES - 1), z = Z0 + H - r * H / (RES - 1);   // row 0 = Unity's south edge (game's far z)
    const h = samp(x, z, TP, -1) + ty; hgt[r * RES + c] = h; if (h < hmin) hmin = h; if (h > hmax) hmax = h;
  }
  const h16 = new Uint16Array(RES * RES); for (let i = 0; i < hgt.length; i++) h16[i] = Math.round((hgt[i] - hmin) / (hmax - hmin) * 65535);
  const spl = new Uint8Array(AR * AR * 4);
  for (let r = 0; r < AR; r++) for (let c = 0; c < AR; c++) {
    const x = X0 + (c + 0.5) * W / AR, z = Z0 + H - (r + 0.5) * H / AR; let w = [0, 0, 0, 0], s = 0;
    if (TS) for (let k = 0; k < 4; k++) { w[k] = Math.max(0, samp(x, z, TS, k)); s += w[k]; } else { w = [1, 0, 0, 0]; s = 1; }
    let acc = 0; for (let k = 0; k < 4; k++) { const v = k < 3 ? Math.round(w[k] / (s || 1) * 255) : 255 - acc; spl[(r * AR + c) * 4 + k] = Math.max(0, v); acc += v; }
  }

  for (const o of hidden) o.visible = true;
  // ---------- lights, fog, camera, zones ----------
  const lights = [];
  S.traverse(o => {
    if (o.isHemisphereLight) lights.push({ type: 'hemi', sky: hex(o.color), ground: hex(o.groundColor), intensity: o.intensity });
    if (o.isDirectionalLight && o.castShadow !== undefined && !lights.some(l => l.type === 'dir')) {
      const d = new THREE.Vector3().subVectors(o.target.getWorldPosition(new THREE.Vector3()), o.getWorldPosition(new THREE.Vector3()));
      lights.push({ type: 'dir', color: hex(o.color), intensity: o.intensity, dir: [d.x, d.y, d.z] });
    }
  });
  // (27.28) a Port's Shipyard (its plot, the water it launches to, the walled-port slip), its slip boat and its sea gate
  function portData(z) {
    const d = (z.plots || []).find(p => p.fac && p.fac.type === 'dockyard'), sg = z.seaGate, P = portOf[z.id] || {};
    if (!d && !sg) return null;
    const r = { dock: null, sea: null, gate: P.gate || null, slip: P.slip || null };
    if (d) r.dock = { x: d.x, z: d.z, y: d.y, ang: d.ang, wx: d.water ? d.water.x : z.x, wz: d.water ? d.water.z : z.z, sy: !!d.portSy };
    if (sg) r.sea = { gx: sg.gx, gz: sg.gz, ux: sg.ux, uz: sg.uz, cells: Array.from(z.seaGateCells || []), cove: Array.from(z.coveCells || []) };
    return r;
  }
  // (27.28) a walled base's gate (its walk-grid cells, locked to the holder; where the gate stands; its hit points), its leaf, and
  // the posts on its walls (top, the foot of the nearest stair, in the world), as the web game's manLayout gives them
  function wallData(z) {
    if (!z.wall || !z.wallCells || !z.wallCells.length) return null;
    const WL = G.BALANCE.walls, gp = G.wallWorld(z, z.wall.front + .4, z.wall.gateB || 0), go = G.wallWorld(z, z.wall.front, z.wall.gateB || 0);
    const r = { cells: Array.from(z.wallCells), gx: gp.x, gz: gp.z, ox: go.x, oz: go.z, hp: Math.round((z.wall.gateHp || 1400) * WL.gateHpLevel[0] * (WL.gateK || 1)), posts: [], cap: 0 };
    const lf = leafOf[z.id]; if (lf) { r.leafPos = lf.pos; r.leafCol = lf.col; r.drop = lf.drop; }
    try {
      const L = G.manLayout(z);
      if (L && L.walls) {
        const KL = L.k || 1, KY = z.wall && !z.wall.light ? G.wallKY(z) : 1, foot = [];
        for (const key in L.routes) { const rt = L.routes[key]; if (rt && rt.length) { const p0 = rt[0], w = G.wallWorld(z, p0[0] * KL, p0[2] * KL); foot.push({ key, x: w.x, z: w.z }); } }
        for (const w of L.walls) {
          const p = G.wallWorld(z, w[0] * KL, w[2] * KL), y = z.y + w[1] * KY + .3;
          let f = null, bd = 1e9; for (const ft of foot) { if (w[3] && ft.key !== w[3]) continue; const d = Math.hypot(ft.x - p.x, ft.z - p.z); if (d < bd) { bd = d; f = ft; } }
          if (!f) for (const ft of foot) { const d = Math.hypot(ft.x - p.x, ft.z - p.z); if (d < bd) { bd = d; f = ft; } }
          r.posts.push({ x: p.x, y, z: p.z, fx: f ? f.x : z.x, fz: f ? f.z : z.z });
        }
        const MB = G.BALANCE.manning; r.cap = z.type === 'fortress' ? MB.fortCap[0] : z.type === 'hq' ? MB.hqCap[0] : r.posts.length;
      }
    } catch (e) { console.warn('posts', z.name, e); }
    return r;
  }
  const cam = g._cam();
  const zones = G.zones.map(z => ({ name: z.name, type: z.type, x: z.x, z: z.z, r: z.r, owner: z.owner == null ? -1 : z.owner, mega: !!z.mega, gate: z.gate || 0, port: !!z.port, y: z.farm && z.y != null ? z.y : G.heightAt(z.x, z.z),
    farmSize: z.farm ? z.farm.size : '', farmBio: z.farm ? z.farm.bio : '', port2: portData(z), wall2: wallData(z),
    silo: z.type === 'hq' && G.siloSpot ? (sp => [sp.x, sp.z])(G.siloSpot(z)) : null }));   // (27.28) where an HQ's Nuke Silo goes   // (27.26) a ring farm: its size and biome; y = its level pad
  const bg = S.background && S.background.isColor ? hex(S.background) : (S.fog ? hex(S.fog.color) : '1b4a5c');
  const terrain = {
    x0: X0, z0: Z0, width: W, depth: H, hmin, hmax, res: RES, alphaRes: AR, water: 0.05,
    layers: [{ name: 'grass', tint: [1.14, 0.997, 1.01], tile: 11 }, { name: 'sand', tint: [0.82, 0.867, 0.877], tile: 9 }, { name: 'rock', tint: [0.94, 0.967, 0.726], tile: 9 }, { name: 'soil', tint: [0.941, 1.025, 0.948], tile: 11 }],
    lights, fog: S.fog ? { color: hex(S.fog.color), near: S.fog.near, far: S.fog.far } : null, bg, cam: { x: cam.x, z: cam.z, d: cam.d, yaw: cam.yaw || 0, pitch: cam.pitch || 0.98 },
    zones: zones.map(z => ({ name: z.name, type: z.type, x: z.x, z: z.z, r: z.r, owner: z.owner, mega: z.mega, gate: z.gate }))
  };
  const u8b64 = a => b64(new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
  const mapDef = { id: G.mapId, name: G.mapName, maxPlayers: window.__maxPlayers || 0,
    grid: { GW: G.GW, GH: G.GH, CELL: G.CELL, X0: G.X0, Z0: G.Z0, W: G.WORLD_W, H: G.WORLD_H },
    pass: u8b64(G._pass), wpass: u8b64(G._wpass), zones: zones.map((z, i) => ({ id: i, name: z.name, type: z.type, x: z.x, z: z.z, r: z.r, owner: z.owner, port: z.port, y: z.y, gate: z.gate, farmSize: z.farmSize, farmBio: z.farmBio, dock: z.port2 && z.port2.dock, sea: z.port2 && z.port2.sea, gateVis: z.port2 && z.port2.gate, slip: z.port2 && z.port2.slip, wall2: z.wall2, silo: z.silo })),
    factions: G.factions.map(f => ({ name: f.name, short: f.short, css: f.css, player: !!f.player, locals: !!f.locals })), transit };
  return {
    entryCount: entries.length, materials: mats.map(m => { const c = Object.assign({}, m); delete c._sig; return c; }),
    textures: texs, protos: [...protos.values()], terrain, height: u8b64(h16), splat: b64(spl), map: mapDef,
    stats: { entries: entries.length, baked, inst, protos: protos.size, mats: mats.length, texs: texs.length, skipped, VW, VH, dx, dz }
  };
};

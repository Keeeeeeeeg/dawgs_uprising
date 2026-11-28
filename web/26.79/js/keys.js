// (v26.38) KEY BINDINGS (Settings > Controls). Every rebindable battle key: its action, its default, and this browser's changes
// (localStorage 'dawgs.keys' = {action id: combo}). A combo is 'x', 'shift+x', 'ctrl+x' ('ctrl' also means Cmd on a Mac), 'space',
// 'tab', 'home', 'f9', '.'. The battle asks DKEYS.is(event, id) instead of testing letters, so a changed key works everywhere.
// Recruit keys come from the unit table (SIM.UTYPES[k].hot, '⇧' = Shift). Escape, the arrow keys, 1-9 groups and ` (draw) stay fixed.
window.DKEYS = (() => {
  const BASE = [   // [id, group, name, default]
    ['camUp', 'Camera', 'Pan up', 'w'], ['camLeft', 'Camera', 'Pan left', 'a'], ['camDown', 'Camera', 'Pan down', 's'], ['camRight', 'Camera', 'Pan right', 'd'],
    ['home', 'Camera', 'Jump to your HQ', 'space'], ['camReset', 'Camera', 'Reset the camera view', 'home'],
    ['fight', 'Orders', 'Fight-move', 'f'], ['halt', 'Orders', 'Halt', 'h'], ['guard', 'Orders', 'Guard (or enter the selected base)', 'g'], ['patrol', 'Orders', 'Patrol', 'e'],
    ['wave', 'Orders', 'Wave the flag (Colour Party)', 'y'], ['scuttle', 'Orders', 'Delete the selected units (asks first)', 'delete'], ['rotate', 'Orders', 'Turn the building you are placing (Shift: the other way)', 'r'],
    ['nuke', 'Battle', 'Tactical nuke', 'q'], ['relay', 'Battle', 'Relay ping', 'v'], ['ping', 'Battle', 'Ping', 'i'], ['pause', 'Battle', 'Pause', 'p'],
    ['selMil', 'Selection', 'Select all military', 'ctrl+a'], ['selBld', 'Selection', 'Select all builders', 'ctrl+b'], ['idleRover', 'Selection', 'Next idle rover', '.'],
    ['bigMap', 'Screens', 'Full-screen map', 'm'], ['bases', 'Screens', 'Your bases', 't'], ['score', 'Screens', 'Scoreboard', 'tab'], ['fold', 'Screens', 'Fold the command bar', 'shift+o'],
    ['perf', 'Screens', 'Performance readout', 'f9'], ['mute', 'Screens', 'Mute music', 'shift+m'], ['spawn', 'Screens', 'Devtest spawn panel', 'j'],
    ['civ', 'Screens', 'Your nation (Grand Strategy)', 'shift+n'],
  ];
  const SK = 'dawgs.keys';
  let user = {}; try { user = JSON.parse(localStorage.getItem(SK) || '{}') || {}; } catch (e) {}
  let acts = null, exact = null;
  const hotCombo = h => (h.startsWith('⇧') ? 'shift+' + h.slice(1) : h).toLowerCase();
  function all() {
    if (acts) return acts;
    acts = BASE.map(([id, group, name, def]) => ({ id, group, name, def }));
    try { for (const [k, u] of Object.entries(SIM.UTYPES)) if (u.hot && !u.noRecruit) acts.push({ id: 'rec_' + k, group: 'Recruit', name: u.name, def: hotCombo(u.hot) }); } catch (e) {}
    return acts;
  }
  const bind = id => { const a = all().find(x => x.id === id); return a ? (id in user ? user[id] : a.def) : ''; };
  function exactMap() { if (exact) return exact; exact = new Map(); for (const a of all()) { const b = bind(a.id); if (b) exact.set(b, (exact.get(b) || []).concat(a.id)); } return exact; }
  function combo(e) { let k = (e.key || '').toLowerCase(); if (k === ' ') k = 'space'; if (k === 'control' || k === 'shift' || k === 'alt' || k === 'meta') return '';
    return (e.ctrlKey || e.metaKey ? 'ctrl+' : '') + (e.shiftKey ? 'shift+' : '') + k; }
  // the key pressed is this action's: exactly, or with Shift held on top when no action has that Shift combination
  function is(e, id) { const b = bind(id), p = combo(e); if (!b || !p) return false; if (p === b) return true;
    return e.shiftKey && !b.includes('shift+') && p.replace('shift+', '') === b && !exactMap().has(p); }
  const loose = (e, id) => { const b = bind(id), p = combo(e); return !!b && !!p && p.replace('shift+', '') === b.replace('shift+', ''); };   // Shift ignored
  const label = id => fmt(bind(id));
  function fmt(b) { if (!b) return '—'; return b.split('+').map(p => p === 'shift' ? '⇧' : p === 'ctrl' ? 'Ctrl+' : p === 'space' ? 'Space' : p === 'tab' ? 'Tab' : p === 'home' ? 'Home' : p === 'delete' ? 'Del' : /^f\d+$/.test(p) ? p.toUpperCase() : p.length === 1 ? p.toUpperCase() : p[0].toUpperCase() + p.slice(1)).join(''); }
  function save() { exact = null; try { localStorage.setItem(SK, JSON.stringify(user)); } catch (e) {} render(); }
  function set(id, c) { const a = all().find(x => x.id === id); if (!a) return; if (c === a.def) delete user[id]; else user[id] = c; save(); }
  function reset() { user = {}; save(); }
  // ---- Settings > Controls ----
  let cap = null;
  function render() {
    const box = document.getElementById('keyList'); if (!box) return;
    const ex = exactMap(); let h = '', g = null;
    for (const a of all()) {
      if (a.group !== g) { g = a.group; h += `<div class="kgHead">${g}</div>`; }
      const b = bind(a.id), others = (ex.get(b) || []).filter(x => x !== a.id).map(x => all().find(y => y.id === x)).filter(Boolean);
      h += `<div class="kRow${a.id in user ? ' changed' : ''}"><span class="kName">${a.name}</span><button type="button" class="kBtn" data-key="${a.id}" aria-label="${a.name}: ${fmt(b)}. Click to change">${cap === a.id ? 'Press a key…' : fmt(b)}</button>` +
        (others.length ? `<span class="kWarn" title="Both act on this key: the first that applies in the moment wins">also ${others.map(o => o.name).join(', ')}</span>` : '<span></span>') + '</div>';
    }
    box.innerHTML = h;
    const rs = document.getElementById('keyReset'); if (rs) rs.disabled = !Object.keys(user).length;
  }
  addEventListener('click', e => { const b = e.target.closest && e.target.closest('.kBtn'); if (b) { cap = cap === b.dataset.key ? null : b.dataset.key; render(); return; }
    if (e.target.id === 'keyReset') { cap = null; reset(); } });
  addEventListener('keydown', e => { if (!cap) return; e.preventDefault(); e.stopImmediatePropagation();   // the next key press is the new key (nothing else hears it)
    const k = (e.key || '').toLowerCase(); if (k === 'escape') { cap = null; render(); return; }
    if (k === 'backspace' || k === 'delete') { const id = cap; cap = null; user[id] = ''; save(); return; }   // no key for this action
    const c = combo(e); if (!c || /^arrow|^digit|^[1-9]$|^`$/.test(c.replace(/^(ctrl\+)?(shift\+)?/, ''))) return;   // modifiers alone, or a fixed key: keep waiting
    const id = cap; cap = null; set(id, c); }, true);
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', render); else setTimeout(render, 0);
  return { is, loose, bind, label, fmt, set, reset, list: all, render };
})();

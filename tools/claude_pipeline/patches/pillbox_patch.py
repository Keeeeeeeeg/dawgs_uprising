# 26.51: the Pillbox rebuilt in Blender (blender/veh2/pillbox.py + pack/pillbox_weather.py): a tiered armoured tower with a
# rotary cannon turret, baked like the kit vehicles (tex/veh/pillbox_v_*, vtex2.js 'pillbox'). The tower stays put on its plot
# (rig.fixHull) while the turret takes the unit's aim; the viewport is its own lit amber pane (rig.glass); the old revetment and
# the plot's foundation slab give way to the model's own footing, sandbags and barriers.
import sys, shutil, os; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
# ---- the scale a static baked model is drawn at: AA_SC (the SAM sites) unless its rig says (rig.scK)
S.rep("for(const k of ['aa1','aa2','aa3'])if(VKX[k])VKX[k].rig.static=1;",
      "for(const k of ['aa1','aa2','aa3'])if(VKX[k])VKX[k].rig.static=1;\n"
      "const vkSK=R=>R.static?(R.scK||AA_SC):1;   // (vNEW) a static baked model's draw scale: the SAM sites AA_SC, the Pillbox its own rig.scK\n"
      "const VK_GLASS=new THREE.MeshBasicMaterial({color:0xffa23a});   // (vNEW) a lit pane (the Pillbox's viewport)")
S.rep("  ud.vk=t;if(R.static)m.userData.scK=AA_SC;",
      "  ud.vk=t;if(R.static)m.userData.scK=vkSK(R);\n"
      "  if(R.glass&&T.parts[R.glass]){const o=new THREE.Mesh(vkGeo(t,R.glass),VK_GLASS);m.add(o);ud.glass=o;}   // (vNEW) the viewport, lit\n"
      "  if(R.fixHull)ud.fixA=u.plot&&u.zone&&u.zone.x!=null?Math.atan2(u.plot.z-u.zone.z,u.plot.x-u.zone.x):u.ang;   // (vNEW) a tower: it faces out from its base and stays put; only the turret turns")
S.rep("sc=R.static?AA_SC*UNIT_SCALE:UNIT_SCALE,sp=(R.static?2.4:1)*sc;", "sc=vkSK(R)*UNIT_SCALE,sp=(R.static?2.4:1)*sc;")
S.rep("K=UNIT_SCALE*(VKX[t].rig.static?AA_SC:1);", "K=UNIT_SCALE*vkSK(VKX[t].rig);")
# ---- the tower stays put, the turret takes the aim
a = "m.rotation.y=-(u.fbat!=null&&!m.userData.tur&&u.tang!=null?u.tang:u.ang);   // (v25.59, Keegan) the battery gun (no separate turret) swings round onto its target"
S.rep(a, a + "\n      if(m.userData.fixA!=null)m.rotation.y=-m.userData.fixA;   // (vNEW) the Pillbox tower doesn't turn: its turret does (below)")
S.rep("    if(m.userData.tur)m.userData.tur.rotation.y=-((u.tang==null?u.ang:u.tang)-u.ang)+m.userData.yaw0;",
      "    if(m.userData.tur)m.userData.tur.rotation.y=-((u.tang==null?u.ang:u.tang)-(m.userData.fixA!=null?m.userData.fixA:u.ang))+m.userData.yaw0;")
# ---- no revetment, no foundation slab, standing on the ground (the model brings its footing, sandbags and barriers)
S.rep("const DEF_LIFT={pillbox:.73,flamer:.73};",
      "const DEF_LIFT={pillbox:.73,flamer:.73};if(VKX.pillbox)DEF_LIFT.pillbox=0;   // (vNEW) the baked Pillbox stands on the ground on its own footing")
S.rep("  if(f.type!=='pillbox'||true){const m=facMesh(f.type,f.level,zoneVis[z.id].beaconMat);",
      "  if(f.type!=='pillbox'||true){const vkp=f.type==='pillbox'&&VKX.pillbox,m=vkp?new THREE.Group():facMesh(f.type,f.level,zoneVis[z.id].beaconMat);if(vkp)v.plate.visible=false;   /* (vNEW) the baked Pillbox brings its own footing, sandbags and barriers: no revetment, no slab */")
# ---- the page and the changelog
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Watchtower', [
    'New Pillbox, modelled in Blender from Andrew\'s concept: a tiered eight-sided armoured tower with a six-barrel rotary cannon in a turret on its roof. The turret swings round onto its target and the barrels spin as it fires; the tower itself stays put, facing out from its base.',
    'It is weathered after Andrew\'s paint-over: worn olive paint chipped to bare steel along the edges, rust in the corners and running down the walls, grime low down. Closed blast shutters, a viewport lit amber from inside, hazard stripes, cables and a junction box, a roof hatch and a searchlight, and the army\'s colour in a band below the roof and on the badge on its door (at the back, facing your base).',
    'It brings its own ground: a concrete footing, a ring of sandbags round the front and sides, concrete barriers by the door and razor wire, so the old plated revetment is gone. Same strength, range and gun as before.',
])
S.changed.add('js/menus.js')
for k in list(S.f):
    if '(vNEW)' in S.f[k]: S.f[k] = S.f[k].replace('(vNEW)', '(v%s)' % nv); S.changed.add(k)
S.save()
# the baked model's files (packed by veh2/pack/pack.py from the weathered bake)
os.makedirs(os.path.join(dst, 'tex', 'veh'), exist_ok=True)
if os.path.islink(os.path.join(dst, 'tex')): pass
S = Site(dst); S.stamp(); S.save(); print('ok', nv)

# Hole check for any Blender-modelled vehicle: builds its GAME model (the low parts the game draws) and renders it with back
# faces culled against a magenta world, from all round, above and low down. The game draws front faces only, so any magenta
# seen through the vehicle is a see-through hole (faces pointing inward, or missing). Look at every picture before publishing.
#   cd blender/veh2 && python3 ../../tools/claude_pipeline/blender/holes.py <flak|qaa|rover|sam> <out dir>
import sys, os, math
sys.path.insert(0, os.getcwd())
import bpy, importlib
from mathutils import Vector
import vk2lib as V

key, OUT = sys.argv[1], os.path.abspath(sys.argv[2]); os.makedirs(OUT, exist_ok=True)
sc = bpy.context.scene; V.SCN = sc.name
for o in list(sc.objects): bpy.data.objects.remove(o, do_unlink=True)
if key in ('sam', 'rover'):                     # the Heavy AA and the rover have their own material set-up
    m = importlib.import_module(key + '2'); m.prep_mats(); out = V.build(key, getattr(m, key)); m.remap(out['hi'] + out['lo'])
else:
    import vehcommon as C
    m = importlib.import_module({'flak': 'flak2', 'qaa': 'qaa2'}.get(key, key))
    C.prep_mats(m.PREFIX, m.PAL); out = V.build(m.NAME, m.model); C.remap(m.PREFIX, out['hi'] + out['lo'])
lo = out['lo']
for o in sc.objects:
    if o.type == 'MESH': o.hide_render = o not in lo
pts = [o.matrix_world @ Vector(c) for o in lo for c in o.bound_box]
lo_v, hi_v = Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)])
ctr, rad = (lo_v + hi_v) / 2, (hi_v - lo_v).length / 2
sc.render.engine = 'BLENDER_WORKBENCH'
sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'SINGLE'; sh.single_color = (.6, .6, .55); sh.show_backface_culling = True
if sc.world is None: sc.world = bpy.data.worlds.new('holes')
sc.world.color = (1, 0, 1)
sc.render.resolution_x, sc.render.resolution_y = 900, 700; sc.render.film_transparent = False
cam = bpy.data.objects.new('holecam', bpy.data.cameras.new('holecam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 40
views = [('az%03d' % a, a, 25) for a in range(0, 360, 45)] + [('low_front', 0, 4), ('low_back', 180, 4), ('top', 90, 89)]
for n, az, el in views:
    d = rad * 2.6; a, e = math.radians(az), math.radians(el)
    cam.location = ctr + Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) * d
    cam.rotation_euler = (ctr - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(OUT, '%s_%s.png' % (key, n)); bpy.ops.render.render(write_still=True)
print('holes: %d views of the %s game model in %s (%d parts, %d tris)' % (len(views), key, OUT, len(lo), V.tri_count(lo)))

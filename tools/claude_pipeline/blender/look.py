# quick looks in the cloud (Cycles CPU): python3 cloud_look.py <which hi|lo> <tag> <views...> ; view = az,el,dist[,tx,ty,tz][,ortho]
import sys, os, time; sys.path.insert(0, '/home/claude/aa2')
import bpy, math
import vk2lib as V
bpy.ops.wm.open_mainfile(filepath='/home/claude/aa2/out/%s.blend' % os.environ['MOD'])
which, tag = sys.argv[1], sys.argv[2]; views = sys.argv[3:]
sc = V.scene(); sc.cycles.device = 'CPU'
for o in sc.objects:
    if o.type == 'MESH' and o.name != 'vk2_floor':
        o.hide_render = not o.name.endswith('_' + which)
cam = V.studio((0, 0, 1.6), 12)
t = bpy.data.materials.get(os.environ.get('PFX','x')+'team') or bpy.data.materials.get('vk2_team')
if t: [x for x in t.node_tree.nodes if x.type == 'RGB'][0].outputs[0].default_value = (.075, .1, .035, 1)
res = (int(os.environ.get('W', 960)), int(os.environ.get('H', 600)))
for i, v in enumerate(views):
    a = v.split(','); az, el, dist = float(a[0]), float(a[1]), float(a[2])
    tg = tuple(float(x) for x in a[3:6]) if len(a) >= 6 else (0, 0, 1.4)
    cd = cam.data
    if len(a) >= 7:
        cd.type = 'ORTHO'; cd.ortho_scale = float(a[6])
    else: cd.type = 'PERSP'; cd.lens = 50
    V.aim(cam, tg, dist, az, el)
    sc.render.resolution_x, sc.render.resolution_y = res; sc.cycles.samples = int(os.environ.get('SPP', 24)); sc.cycles.use_denoising = True
    sc.render.filepath = '/home/claude/aa2/look/%s_%d.png' % (tag, i); sc.render.image_settings.file_format = 'PNG'
    t0 = time.time(); bpy.ops.render.render(write_still=True); print('rendered', sc.render.filepath, '%.0fs' % (time.time() - t0))

# lays the wall kit out in a row and renders it: python3 look_cw.py <hi|lo> <tag> <views...>
import sys, os; sys.path.insert(0, '/home/claude/aa2')
import bpy, math
import vk2lib as V
bpy.ops.wm.open_mainfile(filepath='/home/claude/aa2/out/cw2.blend')
which, tag = sys.argv[1], sys.argv[2]; views = sys.argv[3:]
sc = V.scene(); sc.cycles.device = 'CPU'
L = 12.598
lay = {'seg': [(0, 0)], 'pier': [(0, L / 2), (0, -L / 2), (0, L * 1.5)], 'tower': [(0, L)], 'gate': [(0, -L)], 'segS': [(0, 2 * L)]}
col = list(sc.objects)
for o in col:
    if o.type != 'MESH' or o.name == 'vk2_floor': continue
    g = o.get('grp'); lv = o.get('lvl')
    if lv != which or g not in lay: o.hide_render = True; continue
    pos = lay[g]; o.location = (pos[0][0], pos[0][1], 0); o.hide_render = False
    for (x, y) in pos[1:]:
        c = o.copy(); c.location = (x, y, 0); sc.collection.objects.link(c)
# a second plain segment beyond the tower
for o in col:
    if o.type == 'MESH' and o.get('grp') == 'seg' and o.get('lvl') == which:
        c = o.copy(); c.location = (0, L * 2 + 0.0, 0); c.hide_render = True; sc.collection.objects.link(c)
cam = V.studio((0, 0, 3), 30)
res = (int(os.environ.get('W', 1100)), int(os.environ.get('H', 620)))
for i, v in enumerate(views):
    a = v.split(','); az, el, dist = float(a[0]), float(a[1]), float(a[2]); tg = tuple(float(x) for x in a[3:6]) if len(a) >= 6 else (0, 0, 4)
    cd = cam.data; cd.type = 'PERSP'; cd.lens = 50; V.aim(cam, tg, dist, az, el)
    sc.render.resolution_x, sc.render.resolution_y = res; sc.cycles.samples = int(os.environ.get('SPP', 16)); sc.cycles.use_denoising = True
    sc.render.filepath = '/home/claude/aa2/look/%s_%d.png' % (tag, i); sc.render.image_settings.file_format = 'PNG'
    bpy.ops.render.render(write_still=True); print('rendered', sc.render.filepath)

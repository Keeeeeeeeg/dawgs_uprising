# python3 build.py <module>: builds HIGH and GAME models into out/<module>.blend (in the kit's scene, for look.py)
import sys, os, time; sys.path.insert(0, '/home/claude/aa2')
import bpy, importlib
import vk2lib as V
mod = importlib.import_module(sys.argv[-1])
import vehcommon as C
t = time.time()
C.prep_mats(mod.PREFIX, mod.PAL)
out = V.build(mod.NAME, mod.model)
C.remap(mod.PREFIX, out['hi'] + out['lo'])
if hasattr(mod, 'tracks'):
    col = out['hi'][0].users_collection[0]
    for hi in (True, False):
        tl = mod.tracks(col, hi); tr = [o for o, L in tl]; C.remap(mod.PREFIX, tr); out['hi' if hi else 'lo'] += tr; print('track length', round(tl[0][1], 3))
for lvl in ('hi', 'lo'): print(lvl, ' '.join('%s:%d' % (o.name, V.tri_count([o])) for o in out[lvl]))
print('lo total', V.tri_count(out['lo']), 'hi total', V.tri_count(out['hi']), '%.1fs' % (time.time() - t))
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/aa2/out/%s.blend' % sys.argv[-1])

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
for lvl in ('hi', 'lo'): print(lvl, ' '.join('%s:%d' % (o.name, V.tri_count([o])) for o in out[lvl]))
print('lo total', V.tri_count(out['lo']), 'hi total', V.tri_count(out['hi']), '%.1fs' % (time.time() - t))
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/aa2/out/%s.blend' % sys.argv[-1])

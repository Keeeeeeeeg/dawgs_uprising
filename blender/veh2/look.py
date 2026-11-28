# Quick look renders of the high models (no bake): builds each vehicle in turn, shows only it, renders it with Cycles.
#   import look; look.run([('tech', tech.tech, (-.1, 0, 1.0), 8.4), ...], 'look', (1200, 675), 64)
#   status: bpy.app.driver_namespace['vk2_look']
import bpy, os, traceback
import vk2lib as V
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')

def isolate(key):
    for c in bpy.data.collections:
        if c.name == 'STUDIO': continue
        on = c.name in (key.upper(), key.upper() + '_HI')
        c.hide_render = not on; c.hide_viewport = not on

def fresh_materials():
    for m in list(bpy.data.materials):
        if m.name.startswith('vk2_') and not m.name.startswith('vk2_baked') and m.name != 'vk2_floor': bpy.data.materials.remove(m)
        elif m.name.startswith('vk2p_'): bpy.data.materials.remove(m)
    for im in list(bpy.data.images):
        if os.sep + 'ref' + os.sep in bpy.path.abspath(im.filepath) or '/ref/' in im.filepath: bpy.data.images.remove(im)
    V._REF.clear()

def run(JOBS, tag='look', res=(1200, 675), samples=64, views=((-38, 20),), build=True):
    ST = {'i': -1, 'v': 0, 'phase': 'next', 'files': [], 'err': None}; bpy.app.driver_namespace['vk2_look'] = ST
    if build: fresh_materials()
    def shoot():
        key, builder, tgt, dist = JOBS[ST['i']]; az, el = views[ST['v']]
        cam = bpy.data.objects['vk2_cam']; V.aim(cam, tgt, dist, az=az, el=el)
        p = os.path.join(OUT, '%s_%s_%d.png' % (key, tag, ST['v'])); V.render_live(p, res, samples); ST['files'].append(p)
    def tick():
        try:
            if bpy.app.is_job_running('RENDER'): return .5
            if ST['phase'] == 'shot':
                ST['v'] += 1
                if ST['v'] < len(views): shoot(); return .5
                ST['phase'] = 'next'
            if ST['phase'] == 'next':
                ST['i'] += 1; ST['v'] = 0
                if ST['i'] >= len(JOBS): ST['phase'] = 'finished'; return None
                key, builder, tgt, dist = JOBS[ST['i']]
                if build: V.build(key, builder)
                isolate(key); V.set_mode(0); V.studio(tgt, dist)
                sc = V.scene(); sc.render.engine = 'CYCLES'
                try: sc.cycles.device = 'GPU'
                except Exception: pass
                shoot(); ST['phase'] = 'shot'; return .5
        except Exception:
            ST['err'] = traceback.format_exc()[-1500:]; ST['phase'] = 'error'; return None
        return .5
    bpy.app.timers.register(tick, first_interval=.3); return ST

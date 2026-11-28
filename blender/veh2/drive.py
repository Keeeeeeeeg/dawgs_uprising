# Builds, bakes and exports kit vehicles one after another on Blender timers (the UI stays live; watch the bakes run).
#   import drive; drive.run([('sam', aa2.sam, 1.0, (.28, .3), {}, 0.0, aa2.sam_rig), ...])
#   job = (key, builder, export scale, LOD ratios (hull, turret) or None, part renames, y offset to park it at afterwards, rig fn)
#   status: bpy.app.driver_namespace['vk2_fix']
import bpy, json, os, traceback
import vk2lib as V
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
TUR = ('turret', 'gun', 'gunL', 'gunR', 'radar')
def run(JOBS):
    ST = {'job': -1, 'key': None, 'phase': 'start', 'i': 0, 'n': 0, 'err': None, 'done': [], 'log': []}
    bpy.app.driver_namespace['vk2_fix'] = ST; CUR = {}
    def begin(j):
        key, builder, k, lod, ren, off, rigf = JOBS[j]
        V.scene(); ST.update(job=j, key=key, phase='build', i=0, n=0)
        for cn in (key.upper(), key.upper() + '_HI', key.upper() + '_LO', key.upper() + '_LOD'):
            c = V.coll(cn); c.hide_viewport = False; c.hide_render = False
        b = V.build(key, builder); lo, hi = b['lo'], b['hi']
        V.uv_pack(lo); lods = []
        if lod:
            lc = V.coll(key.upper() + '_LOD', V.coll(key.upper()), clear=True); lc.hide_viewport = False
            tur = [o for o in lo if o['grp'] in TUR]; hull = [o for o in lo if o not in tur and not o['grp'].startswith(('leg', 'foot'))]   # (v4) the legs move: left out of the far LOD
            lods = [V.join(hull, 'hullL', lc, lod[0]), V.join(tur, 'turretL', lc, lod[1])]; lc.hide_viewport = True
        steps, run_, save, imgs = V.bake_queue(key, lo, hi, 2048, OUT)
        CUR.update(key=key, k=k, ren=ren, off=off, lo=lo, hi=hi, lods=lods, steps=steps, run=run_, save=save, imgs=imgs, rig=rigf)
        ST.update(phase='bake', n=len(steps)); ST['log'].append('%s: %d bake steps, lo tris %d' % (key, len(steps), V.tri_count(lo)))
        try: V.show(hi, 'MATERIAL')
        except Exception: pass
    def finish():
        key = CUR['key']; k = CUR['k']; lo = CUR['lo']; hi = CUR['hi']
        CUR['save'](); parts = {}
        for o in lo: parts[CUR['ren'].get(o['grp'], o['grp'])] = V.export_part(o, k)
        for o in CUR['lods']: parts[o['grp']] = V.export_part(o, k)
        rg = CUR['rig'](); rg['oneTex'] = True
        json.dump({'tex': key, 'parts': parts, 'rig': rg}, open(os.path.join(OUT, key + '.json'), 'w'), separators=(',', ':'))
        ST['log'].append('%s exported: %s' % (key, {p: v['n'] for p, v in parts.items()}))
        V.preview_baked(key, lo, CUR['imgs'])
        for o in lo + hi + CUR['lods']: o.location.y += CUR['off']
        V.coll(key.upper() + '_LO').hide_viewport = True; ST['done'].append(key)
    def tick():
        try:
            if bpy.app.is_job_running('RENDER') or bpy.app.is_job_running('OBJECT_BAKE'): return .5
            if ST['phase'] in ('start', 'next'):
                j = ST['job'] + 1
                if j >= len(JOBS): ST['phase'] = 'finished'; return None
                begin(j); return .2
            if ST['phase'] == 'bake':
                if ST['i'] < ST['n']: CUR['run'](CUR['steps'][ST['i']]); ST['i'] += 1; return .05
                finish(); ST['phase'] = 'next'; return .2
        except Exception:
            ST['err'] = '%s %s step %d: %s' % (ST['key'], ST['phase'], ST['i'], traceback.format_exc()[-1500:]); ST['phase'] = 'error'; return None
        return .5
    bpy.app.timers.register(tick, first_interval=.3); return ST

# renders the GAME model (lo parts) with back faces culled against a magenta world: any hole shows magenta
import bpy, math, sys
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath='/home/claude/aa2/out/how_baked.blend')
sc=bpy.context.scene
for o in sc.objects:
    if o.type=='MESH': o.hide_render = not o.name.endswith('_lo')
sc.render.engine='BLENDER_WORKBENCH'
sh=sc.display.shading; sh.light='STUDIO'; sh.color_type='SINGLE'; sh.single_color=(.6,.6,.55); sh.show_backface_culling=True
sh.background_type='VIEWPORT' if hasattr(sh,'background_type') else None
sc.world.color=(1,0,1)
sc.render.resolution_x=900; sc.render.resolution_y=700; sc.render.film_transparent=False
cam=bpy.data.objects.get('holecam') or bpy.data.objects.new('holecam',bpy.data.cameras.new('holecam')); 
if cam.name not in sc.collection.objects: sc.collection.objects.link(cam)
sc.camera=cam; cam.data.lens=50
views=[('fl',(7,6,4.5),(0,0,1.3)),('fr',(7,-6,4.5),(0,0,1.3)),('rl',(-7,6,4.5),(-1,0,1.3)),('rr',(-7,-6,4.5),(-1,0,1.3)),('top',(0,0,14),(0,0,1)),('low',(1,-8,1.2),(-.5,0,1.0))]
for n,p,t in views:
    cam.location=p; d=Vector(t)-Vector(p); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    sc.render.filepath='/home/claude/aa2/look/holes_%s.png'%n; bpy.ops.render.render(write_still=True)

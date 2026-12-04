# python preview.py <mp|af> <out.png> [spp] [hide_part,...] [cam: dist,elev,yaw]
import sys,math;sys.path.insert(0,'/home/claude/garage')
from gklib import *
import importlib
which,out=sys.argv[1],sys.argv[2];spp=int(sys.argv[3]) if len(sys.argv)>3 else 24;hide=sys.argv[4].split(',') if len(sys.argv)>4 and sys.argv[4] else []
cam=[float(v) for v in sys.argv[5].split(',')] if len(sys.argv)>5 else [15,32,-38]
s=reset();mod=importlib.import_module(which);mod.build()
for o in D.objects:
    if o.get('part') in hide:o.hide_render=True
s.cycles.samples=spp;s.cycles.use_denoising=True;s.render.resolution_x=1100;s.render.resolution_y=760
try:s.view_settings.view_transform='AgX'
except Exception:pass
w=D.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs['Color'].default_value=(.42,.46,.52,1);w.node_tree.nodes['Background'].inputs['Strength'].default_value=.8
sl=D.lights.new('sun','SUN');sl.energy=3.2;sl.angle=R(3);so=link(D.objects.new('sun',sl));so.rotation_euler=(R(50),0,R(-35))
gm=D.materials.new('g');gm.use_nodes=True;gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.08,.085,.09,1)
bpy.ops.mesh.primitive_plane_add(size=80,location=(0,0,0));bpy.context.active_object.data.materials.append(gm)
fm=D.materials.new('f');fm.use_nodes=True;fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.6,.4,.02,1)
for (w_,d_) in ((6.9,5.6),):
    for sx in (-1,1):
        box('hfx',(.18,d_,.03),(sx*w_/2,0,.015),fm,bevel=0);box('hfy',(w_,.18,.03),(0,sx*d_/2,.015),fm,bevel=0)
dist,el,yaw=cam;tgt=Vector((0,-.3,1.4));cd=D.cameras.new('c');cd.lens=40;c=link(D.objects.new('c',cd))
c.location=tgt+Vector((math.sin(R(yaw))*math.cos(R(el)),-math.cos(R(yaw))*math.cos(R(el)),math.sin(R(el))))*dist
c.rotation_euler=(tgt-c.location).to_track_quat('-Z','Y').to_euler();s.camera=c
l=D.lights.new('in','POINT');l.energy=40;l.color=(1,.75,.5);lo=link(D.objects.new('in',l));lo.location=(0,-.4,1.2)
s.render.filepath=out;bpy.ops.render.render(write_still=True)

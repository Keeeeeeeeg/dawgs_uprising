# concept-render kit: quick hard-surface blockouts in Blender (bpy), rendered with Cycles
import bpy, bmesh, math
from mathutils import Vector, Matrix, Euler
D=bpy.data
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU'
    s.cycles.samples=64;s.cycles.use_denoising=True;s.cycles.max_bounces=6
    s.render.resolution_x=1400;s.render.resolution_y=900;s.render.film_transparent=False
    try: s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
    except Exception: pass
    return s
MATS={}
def mat(name,col,rough=.6,metal=.0,emit=None,estr=0,grime=.35,scale=.6,stripes=None,bump=.15):
    if name in MATS:return MATS[name]
    m=D.materials.new(name);m.use_nodes=True;nt=m.node_tree;N=nt.nodes;L=nt.links
    bs=N['Principled BSDF'];bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
    c=col if len(col)==4 else (*col,1)
    base=N.new('ShaderNodeRGB');base.outputs[0].default_value=c
    out=base.outputs[0]
    if stripes:   # hazard stripes: diagonal bands of col and stripes[0]
        tc=N.new('ShaderNodeTexCoord');w=N.new('ShaderNodeTexWave');w.wave_type='BANDS';w.bands_direction='DIAGONAL';w.inputs['Scale'].default_value=stripes[1]
        L.new(tc.outputs['Object'],w.inputs['Vector']);cr=N.new('ShaderNodeValToRGB');cr.color_ramp.interpolation='CONSTANT'
        cr.color_ramp.elements[0].color=c;cr.color_ramp.elements[1].position=.5;cr.color_ramp.elements[1].color=(*stripes[0],1)
        L.new(w.outputs['Fac'],cr.inputs['Fac']);out=cr.outputs['Color']
    if grime>0:   # crevice dirt (AO) and blotchy wear (noise)
        ao=N.new('ShaderNodeAmbientOcclusion');ao.inputs['Distance'].default_value=.6
        nz=N.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=scale;nz.inputs['Detail'].default_value=8
        tc2=N.new('ShaderNodeTexCoord');L.new(tc2.outputs['Object'],nz.inputs['Vector'])
        r1=N.new('ShaderNodeValToRGB');r1.color_ramp.elements[0].position=.35;r1.color_ramp.elements[0].color=(1-grime,1-grime*.95,1-grime*1.05,1);r1.color_ramp.elements[1].position=.75;r1.color_ramp.elements[1].color=(1,1,1,1)
        L.new(nz.outputs['Fac'],r1.inputs['Fac'])
        r2=N.new('ShaderNodeValToRGB');r2.color_ramp.elements[0].position=0;r2.color_ramp.elements[0].color=(.35,.33,.3,1);r2.color_ramp.elements[1].position=.9;r2.color_ramp.elements[1].color=(1,1,1,1)
        L.new(ao.outputs['AO'],r2.inputs['Fac'])
        m1=N.new('ShaderNodeMix');m1.data_type='RGBA';m1.blend_type='MULTIPLY';m1.inputs['Factor'].default_value=1
        L.new(out,m1.inputs[6]);L.new(r1.outputs['Color'],m1.inputs[7])
        m2=N.new('ShaderNodeMix');m2.data_type='RGBA';m2.blend_type='MULTIPLY';m2.inputs['Factor'].default_value=grime*1.6
        L.new(m1.outputs[2],m2.inputs[6]);L.new(r2.outputs['Color'],m2.inputs[7]);out=m2.outputs[2]
        if bump>0:
            bn=N.new('ShaderNodeBump');bn.inputs['Strength'].default_value=bump;bn.inputs['Distance'].default_value=.02
            nz2=N.new('ShaderNodeTexNoise');nz2.inputs['Scale'].default_value=14;nz2.inputs['Detail'].default_value=6
            L.new(tc2.outputs['Object'],nz2.inputs['Vector']);L.new(nz2.outputs['Fac'],bn.inputs['Height']);L.new(bn.outputs['Normal'],bs.inputs['Normal'])
    L.new(out,bs.inputs['Base Color'])
    if emit:
        bs.inputs['Emission Color'].default_value=(*emit,1);bs.inputs['Emission Strength'].default_value=estr
    MATS[name]=m;return m
def obj_from(name,verts,faces,m,bevel=.04,seg=2,loc=(0,0,0),rot=(0,0,0)):
    me=D.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    o=D.objects.new(name,me);bpy.context.scene.collection.objects.link(o);o.location=loc;o.rotation_euler=rot
    if m:me.materials.append(m)
    if bevel>0:
        b=o.modifiers.new('bev','BEVEL');b.width=bevel;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=math.radians(35)
    return o
def box(name,size,loc,m,bevel=.04,rot=(0,0,0),seg=2):
    x,y,z=[s/2 for s in size]
    v=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    f=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return obj_from(name,v,f,m,bevel,seg,loc,rot)
def prism(name,prof,length,m,axis='x',loc=(0,0,0),bevel=.04,rot=(0,0,0),taper=None):
    # prof: 2D points (u,v); axis 'x': profile in (y,z), extruded along x over [-L/2,L/2]; axis 'y': profile in (x,z) along y
    n=len(prof);v=[];h=length/2
    for s in (-1,1):
        for (a,b) in prof:
            if axis=='x':v.append((s*h,a,b))
            else:v.append((a,s*h,b))
    f=[tuple(range(n))[::-1],tuple(range(n,2*n))]
    for i in range(n):j=(i+1)%n;f.append((i,j,n+j,n+i))
    return obj_from(name,v,f,m,bevel,2,loc,rot)
def frustum(name,bot,top,m,loc=(0,0,0),bevel=.05,rot=(0,0,0)):
    # bot/top: 4 points each (x,y,z) counter-clockwise from above
    v=list(bot)+list(top);f=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return obj_from(name,v,f,m,bevel,2,loc,rot)
def cyl(name,r,h,loc,m,rot=(0,0,0),verts=24,bevel=.02,r2=None):
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=verts,radius1=r,radius2=r if r2 is None else r2,depth=h)
    me=D.meshes.new(name);bm.to_mesh(me);bm.free();o=D.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    o.location=loc;o.rotation_euler=rot;me.materials.append(m)
    for p in me.polygons:p.use_smooth=True
    if bevel>0:
        b=o.modifiers.new('bev','BEVEL');b.width=bevel;b.segments=2;b.limit_method='ANGLE';b.angle_limit=math.radians(50)
    return o
def sphere(name,r,loc,m,half=False):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=32,v_segments=16,radius=r)
    if half:
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<-1e-4],context='VERTS')
    me=D.meshes.new(name);bm.to_mesh(me);bm.free();o=D.objects.new(name,me);bpy.context.scene.collection.objects.link(o);o.location=loc;me.materials.append(m)
    for p in me.polygons:p.use_smooth=True
    return o
def cut(o,cutter,solver='EXACT'):
    b=o.modifiers.new('cut','BOOLEAN');b.object=cutter;b.operation='DIFFERENCE'
    try:b.solver=solver
    except Exception:pass
    # boolean before the bevel
    while o.modifiers[0].name!='cut':bpy.context.view_layer.objects.active=o;o.modifiers.move(len(o.modifiers)-1,0)
    cutter.hide_render=True;cutter.display_type='WIRE';return o
def group(objs,parent_loc=(0,0,0),rot_z=0,scale=1):
    e=D.objects.new('grp',None);bpy.context.scene.collection.objects.link(e);e.location=parent_loc;e.rotation_euler=(0,0,rot_z);e.scale=(scale,)*3
    for o in objs:o.parent=e
    return e
def light_area(loc,size,energy,col=(1,.8,.6),rot=(0,0,0)):
    l=D.lights.new('a','AREA');l.size=size;l.energy=energy;l.color=col;o=D.objects.new('a',l);bpy.context.scene.collection.objects.link(o);o.location=loc;o.rotation_euler=rot
    try:o.visible_camera=False;o.visible_glossy=False
    except Exception:pass
    return o
def light_point(loc,energy,col=(1,.75,.45),r=.2):
    l=D.lights.new('p','POINT');l.energy=energy;l.color=col;l.shadow_soft_size=r;o=D.objects.new('p',l);bpy.context.scene.collection.objects.link(o);o.location=loc;return o
def stage(cam_loc,target,lens=38,sun_rot=(math.radians(52),0,math.radians(-38)),sun_str=3.6,ground=True):
    s=bpy.context.scene
    w=D.worlds.new('w');s.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background']
    tc=w.node_tree.nodes.new('ShaderNodeTexCoord');grad=w.node_tree.nodes.new('ShaderNodeSeparateXYZ');w.node_tree.links.new(tc.outputs['Generated'],grad.inputs[0])
    cr=w.node_tree.nodes.new('ShaderNodeValToRGB');cr.color_ramp.elements[0].position=.45;cr.color_ramp.elements[0].color=(.55,.58,.62,1);cr.color_ramp.elements[1].position=.75;cr.color_ramp.elements[1].color=(.36,.46,.62,1)
    w.node_tree.links.new(grad.outputs['Z'],cr.inputs['Fac']);w.node_tree.links.new(cr.outputs['Color'],bg.inputs['Color']);bg.inputs['Strength'].default_value=.9
    sl=D.lights.new('sun','SUN');sl.energy=sun_str;sl.angle=math.radians(2.5);sl.color=(1,.96,.9);so=D.objects.new('sun',sl);s.collection.objects.link(so);so.rotation_euler=sun_rot
    if ground:
        gm=D.materials.new('ground');gm.use_nodes=True;N=gm.node_tree.nodes;L=gm.node_tree.links;bs=N['Principled BSDF'];bs.inputs['Roughness'].default_value=.85
        tc=N.new('ShaderNodeTexCoord');br=N.new('ShaderNodeTexBrick');br.inputs['Scale'].default_value=.25;br.inputs['Mortar Size'].default_value=.012;br.offset=0
        br.inputs['Color1'].default_value=(.2,.2,.19,1);br.inputs['Color2'].default_value=(.18,.185,.175,1);br.inputs['Mortar'].default_value=(.07,.07,.065,1);br.inputs['Brick Width'].default_value=1;br.inputs['Row Height'].default_value=1
        L.new(tc.outputs['Object'],br.inputs['Vector'])
        nz=N.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=.35;nz.inputs['Detail'].default_value=10;L.new(tc.outputs['Object'],nz.inputs['Vector'])
        cr=N.new('ShaderNodeValToRGB');cr.color_ramp.elements[0].color=(.7,.68,.64,1);cr.color_ramp.elements[1].color=(1.15,1.12,1.05,1);L.new(nz.outputs['Fac'],cr.inputs['Fac'])
        mx=N.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs['Factor'].default_value=1;L.new(br.outputs['Color'],mx.inputs[6]);L.new(cr.outputs['Color'],mx.inputs[7]);L.new(mx.outputs[2],bs.inputs['Base Color'])
        bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,0));g=bpy.context.active_object;g.data.materials.append(gm)
    cd=D.cameras.new('cam');cd.lens=lens;c=D.objects.new('cam',cd);s.collection.objects.link(c);c.location=cam_loc
    d=Vector(target)-Vector(cam_loc);c.rotation_euler=d.to_track_quat('-Z','Y').to_euler();s.camera=c
    return c
def render(path):
    s=bpy.context.scene;s.render.filepath=path;bpy.ops.render.render(write_still=True)

def text(body,loc,rot,size,m,extrude=.01):
    cu=D.curves.new('t','FONT');cu.body=body;cu.size=size;cu.extrude=extrude;cu.align_x='CENTER';cu.align_y='CENTER'
    o=D.objects.new('t',cu);bpy.context.scene.collection.objects.link(o);o.location=loc;o.rotation_euler=rot;cu.materials.append(m);return o

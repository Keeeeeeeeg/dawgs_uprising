# Garage kit (27.34): game-ready baked buildings. Model with procedural Cycles materials, unwrap every part into one atlas,
# bake colour / AO / tangent normals / mask (R team colour, G glow), pack for the game (SHIPYARD_HQ-style parts: int16 mm positions,
# uint16 uv, int8 normals; Blender -Y front -> game +z front).
import bpy, bmesh, math, os, json, base64, struct
from mathutils import Vector, Matrix
D=bpy.data;R=math.radians
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=16;s.cycles.use_denoising=False
    try:s.view_settings.view_transform='Standard'
    except Exception:pass
    return s
def link(o):bpy.context.scene.collection.objects.link(o);return o
# ------------------------------------------------------------------ materials
MATS={}
def _nodes(m):
    m.use_nodes=True;nt=m.node_tree;N=nt.nodes;L=nt.links;bs=N['Principled BSDF'];return nt,N,L,bs
def _tri(N,L,tex_fn):
    """triplanar: tex_fn(vector_socket)->color/float socket; returns mixed socket"""
    tc=N.new('ShaderNodeTexCoord');sep=N.new('ShaderNodeSeparateXYZ');L.new(tc.outputs['Object'],sep.inputs[0])
    geo=N.new('ShaderNodeNewGeometry');vt=N.new('ShaderNodeVectorTransform');vt.vector_type='NORMAL';vt.convert_from='WORLD';vt.convert_to='OBJECT'
    L.new(geo.outputs['Normal'],vt.inputs[0]);ns=N.new('ShaderNodeSeparateXYZ');L.new(vt.outputs[0],ns.inputs[0])
    outs=[]
    for a,b in (('Y','Z'),('X','Z'),('X','Y')):
        c=N.new('ShaderNodeCombineXYZ');L.new(sep.outputs[a],c.inputs['X']);L.new(sep.outputs[b],c.inputs['Y']);outs.append(tex_fn(c.outputs[0]))
    ax=[]
    for k in 'XYZ':
        ab=N.new('ShaderNodeMath');ab.operation='ABSOLUTE';L.new(ns.outputs[k],ab.inputs[0]);ax.append(ab)
    # x-facing uses (Y,Z); y-facing (X,Z); z-facing (X,Y): pick by the largest normal component
    gxy=N.new('ShaderNodeMath');gxy.operation='GREATER_THAN';L.new(ax[0].outputs[0],gxy.inputs[0]);L.new(ax[1].outputs[0],gxy.inputs[1])
    m1=N.new('ShaderNodeMix');m1.data_type='RGBA';L.new(gxy.outputs[0],m1.inputs['Factor']);L.new(outs[1],m1.inputs[6]);L.new(outs[0],m1.inputs[7])
    mx=N.new('ShaderNodeMath');mx.operation='MAXIMUM';L.new(ax[0].outputs[0],mx.inputs[0]);L.new(ax[1].outputs[0],mx.inputs[1])
    gz=N.new('ShaderNodeMath');gz.operation='GREATER_THAN';L.new(ax[2].outputs[0],gz.inputs[0]);L.new(mx.outputs[0],gz.inputs[1])
    m2=N.new('ShaderNodeMix');m2.data_type='RGBA';L.new(gz.outputs[0],m2.inputs['Factor']);L.new(m1.outputs[2],m2.inputs[6]);L.new(outs[2],m2.inputs[7])
    return m2.outputs[2]
def _mul(N,L,a,b,fac=1.0):
    m=N.new('ShaderNodeMix');m.data_type='RGBA';m.blend_type='MULTIPLY';m.inputs['Factor'].default_value=fac;L.new(a,m.inputs[6])
    if isinstance(b,tuple):m.inputs[7].default_value=b
    else:L.new(b,m.inputs[7])
    return m.outputs[2]
def _mix(N,L,fac,a,b):
    m=N.new('ShaderNodeMix');m.data_type='RGBA'
    if isinstance(fac,(int,float)):m.inputs['Factor'].default_value=fac
    else:L.new(fac,m.inputs['Factor'])
    for i,v in ((6,a),(7,b)):
        if isinstance(v,tuple):m.inputs[i].default_value=v
        else:L.new(v,m.inputs[i])
    return m.outputs[2]
def _ramp(N,L,src,stops):
    r=N.new('ShaderNodeValToRGB');cr=r.color_ramp
    while len(cr.elements)<len(stops):cr.elements.new(.5)
    for e,(p,c) in zip(cr.elements,stops):e.position=p;e.color=c if len(c)==4 else (*c,1)
    L.new(src,r.inputs['Fac']);return r.outputs['Color']
def _noise(N,L,scale,detail=6,vec=None,stretch=None,rough=.55):
    n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=detail;n.inputs['Roughness'].default_value=rough
    tc=N.new('ShaderNodeTexCoord')
    if stretch:
        mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=stretch;L.new(tc.outputs['Object'],mp.inputs['Vector']);L.new(mp.outputs[0],n.inputs['Vector'])
    else:L.new(vec if vec is not None else tc.outputs['Object'],n.inputs['Vector'])
    return n.outputs['Fac']
def _seams(N,L,bw,rh,mortar=.012,offset=.5):
    def fn(v):
        b=N.new('ShaderNodeTexBrick');b.offset=offset;b.inputs['Scale'].default_value=1;b.inputs['Brick Width'].default_value=bw;b.inputs['Row Height'].default_value=rh
        b.inputs['Mortar Size'].default_value=mortar;b.inputs['Mortar Smooth'].default_value=.2
        b.inputs['Color1'].default_value=(1,1,1,1);b.inputs['Color2'].default_value=(1,1,1,1);b.inputs['Mortar'].default_value=(0,0,0,1);L.new(v,b.inputs['Vector']);return b.outputs['Color']
    return _tri(N,L,fn)
def _bw(N,L,col):   # colour -> value
    r=N.new('ShaderNodeRGBToBW');L.new(col,r.inputs[0]);return r.outputs[0]
def _normal(N,L,bs,height=None,strength=.25,bevel=.012):
    bv=N.new('ShaderNodeBevel');bv.samples=8;bv.inputs['Radius'].default_value=bevel
    if height is not None:
        bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=strength;bp.inputs['Distance'].default_value=.01
        L.new(height,bp.inputs['Height']);L.new(bv.outputs[0],bp.inputs['Normal']);L.new(bp.outputs[0],bs.inputs['Normal'])
    else:L.new(bv.outputs[0],bs.inputs['Normal'])
def _edge(N,L):   # (edge wear is added after the bake, from the baked bevel normals: pointiness is useless on low-poly parts)
    r=N.new('ShaderNodeRGB');r.outputs[0].default_value=(0,0,0,1);return r.outputs[0]
def mat(name,kind,col=(.3,.3,.3),team=0.0,glow=0.0,**k):
    if name in MATS:return MATS[name]
    m=D.materials.new(name);nt,N,L,bs=_nodes(m);m['team']=team;m['glow']=glow;c=(*col,1)
    bs.inputs['Roughness'].default_value=k.get('rough',.6)
    if kind=='concrete':
        mot=_ramp(N,L,_noise(N,L,2.2,8),[(.3,(.86,.86,.85)),(.7,(1.06,1.05,1.03))])
        st=_ramp(N,L,_noise(N,L,.7,4),[(.45,(.78,.77,.75)),(.6,(1,1,1))])
        sk=_ramp(N,L,_noise(N,L,1.0,6,stretch=(9,9,.35)),[(.35,(.8,.79,.77)),(.62,(1,1,1))])   # rain streaks
        se=_seams(N,L,k.get('bw',1.6),k.get('rh',1.0),.01)
        col_=_mul(N,L,_mul(N,L,_mul(N,L,_mix(N,L,0,c,c),mot),st),sk)
        col_=_mul(N,L,col_,_ramp(N,L,_bw(N,L,se),[(0,(.42,.42,.42)),(1,(1,1,1))]))
        ed=_edge(N,L);col_=_mix(N,L,_bw(N,L,ed),col_,(c[0]*1.18,c[1]*1.18,c[2]*1.16,1))
        pits=_ramp(N,L,_noise(N,L,38,2),[(.62,(1,1,1)),(.7,(.6,.6,.6))]);col_=_mul(N,L,col_,pits)
        L.new(col_,bs.inputs['Base Color'])
        h=N.new('ShaderNodeMath');h.operation='MULTIPLY';L.new(_bw(N,L,se),h.inputs[0]);L.new(_noise(N,L,30,3),h.inputs[1])
        _normal(N,L,bs,h.outputs[0],.35)
    elif kind=='steel':   # painted steel plate: seams, rivets, worn edges, rust spots
        mot=_ramp(N,L,_noise(N,L,3,8),[(.3,(.85,.85,.85)),(.7,(1.08,1.08,1.08))])
        se=_seams(N,L,k.get('bw',.9),k.get('rh',.55),.008)
        vor=N.new('ShaderNodeTexVoronoi');vor.inputs['Scale'].default_value=k.get('riv',16);tcv=N.new('ShaderNodeTexCoord');L.new(tcv.outputs['Object'],vor.inputs['Vector'])
        riv=_ramp(N,L,vor.outputs['Distance'],[(.0,(1,1,1)),(.09,(1,1,1)),(.11,(0,0,0))])
        near=_ramp(N,L,_bw(N,L,_seams(N,L,k.get('bw',.9),k.get('rh',.55),.05)),[(0,(1,1,1)),(.6,(0,0,0))])
        rivm=_mul(N,L,riv,near)
        col_=_mul(N,L,_mix(N,L,0,c,c),mot)
        col_=_mul(N,L,col_,_ramp(N,L,_bw(N,L,se),[(0,(.35,.35,.35)),(1,(1,1,1))]))
        rust=_ramp(N,L,_noise(N,L,k.get('rs',2.5),9,rough=.65),[(k.get('rust',.66),(0,0,0)),(k.get('rust',.66)+.06,(1,1,1))])
        rstreak=_ramp(N,L,_noise(N,L,1.2,6,stretch=(8,8,.45)),[(.5,(0,0,0)),(.7,(1,1,1))])
        rs2=_mul(N,L,rust,(1,1,1,1));col_=_mix(N,L,_bw(N,L,rs2),col_,(.16,.07,.025,1))
        col_=_mix(N,L,_bw(N,L,_mul(N,L,rstreak,(k.get('streak',.35),)*3+(1,))),col_,(.13,.065,.03,1))
        ed=_edge(N,L);col_=_mix(N,L,_bw(N,L,ed),col_,k.get('edgecol',(.32,.32,.31,1)))
        col_=_mix(N,L,_mul(N,L,rivm,(.6,.6,.6,1)),col_,(c[0]*1.5+.03,c[1]*1.5+.03,c[2]*1.5+.03,1))
        L.new(col_,bs.inputs['Base Color'])
        hh=N.new('ShaderNodeMath');hh.operation='ADD';L.new(_bw(N,L,se),hh.inputs[0]);L.new(_bw(N,L,rivm),hh.inputs[1])
        _normal(N,L,bs,hh.outputs[0],.45)
        bs.inputs['Metallic'].default_value=.4
    elif kind=='paint':   # flat paint with dirt and chipped edges
        mot=_ramp(N,L,_noise(N,L,4,8),[(.3,(.84,.84,.84)),(.7,(1.06,1.06,1.06))])
        col_=_mul(N,L,_mix(N,L,0,c,c),mot)
        dirt=_ramp(N,L,_noise(N,L,1.3,6,stretch=(5,5,.6)),[(.48,(0,0,0)),(.68,(1,1,1))])
        col_=_mix(N,L,_bw(N,L,_mul(N,L,dirt,(.45,.45,.45,1))),col_,(c[0]*.45,c[1]*.42,c[2]*.4,1))
        ed=_edge(N,L);col_=_mix(N,L,_bw(N,L,ed),col_,k.get('edgecol',(.2,.2,.2,1)))
        L.new(col_,bs.inputs['Base Color']);_normal(N,L,bs,_noise(N,L,40,2),.08)
    elif kind=='hazard':   # yellow/black chevrons (object space: point up), worn
        tc=N.new('ShaderNodeTexCoord');sp=N.new('ShaderNodeSeparateXYZ');L.new(tc.outputs['Object'],sp.inputs[0])
        ax=N.new('ShaderNodeMath');ax.operation='ABSOLUTE';L.new(sp.outputs[k.get('across','X')],ax.inputs[0])
        ad=N.new('ShaderNodeMath');ad.operation='ADD';L.new(ax.outputs[0],ad.inputs[0]);L.new(sp.outputs['Z'],ad.inputs[1])
        mu=N.new('ShaderNodeMath');mu.operation='MULTIPLY';mu.inputs[1].default_value=k.get('freq',3.2);L.new(ad.outputs[0],mu.inputs[0])
        fr=N.new('ShaderNodeMath');fr.operation='FRACT';L.new(mu.outputs[0],fr.inputs[0])
        st=_ramp(N,L,fr.outputs[0],[(.0,(.62,.38,.02)),(.5,(.62,.38,.02)),(.501,(.025,.025,.025)),(1,(.025,.025,.025))])
        st=_mul(N,L,st,_ramp(N,L,_noise(N,L,4,8),[(.3,(.8,.8,.8)),(.7,(1.05,1.05,1.05))]))
        ed=_edge(N,L);st=_mix(N,L,_bw(N,L,ed),st,(.2,.2,.19,1))
        dirt=_ramp(N,L,_noise(N,L,1.5,6,stretch=(5,5,.6)),[(.5,(0,0,0)),(.7,(.5,.5,.5))]);st=_mix(N,L,_bw(N,L,dirt),st,(.08,.06,.04,1))
        L.new(st,bs.inputs['Base Color']);_normal(N,L,bs,_noise(N,L,40,2),.08)
    elif kind=='plain':   # lamps, glass, interior, decals
        L.new(_mul(N,L,_ramp(N,L,_noise(N,L,k.get('ns',3),6),[(.3,(k.get('lo',.9),)*3),(.7,(1.04,)*3)]),c),bs.inputs['Base Color'])
        _normal(N,L,bs,None,bevel=k.get('bevel',.01))
    MATS[name]=m;return m
# ------------------------------------------------------------------ geometry
def mesh_obj(name,verts,faces,m,smooth=False,loc=(0,0,0),rot=(0,0,0),bevel=0,seg=1,part='body'):
    me=D.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    for p in me.polygons:p.use_smooth=smooth
    o=link(D.objects.new(name,me));o.location=loc;o.rotation_euler=rot;o['part']=part
    if m:me.materials.append(m)
    if bevel>0:
        b=o.modifiers.new('bev','BEVEL');b.width=bevel;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=R(40);b.harden_normals=False
    return o
def box(name,size,loc,m,bevel=.02,rot=(0,0,0),part='body',seg=1):
    x,y,z=[s/2 for s in size];v=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    return mesh_obj(name,v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m,False,loc,rot,bevel,seg,part)
def prism(name,prof,length,m,axis='x',loc=(0,0,0),bevel=.02,rot=(0,0,0),part='body'):
    n=len(prof);v=[];h=length/2
    for s in (-1,1):
        for (a,b) in prof:v.append((s*h,a,b) if axis=='x' else (a,s*h,b))
    f=[tuple(range(n))[::-1],tuple(range(n,2*n))]
    for i in range(n):j=(i+1)%n;f.append((i,j,n+j,n+i))
    return mesh_obj(name,v,f,m,False,loc,rot,bevel,1,part)
def frustum(name,bot,top,m,loc=(0,0,0),bevel=.02,part='body'):
    return mesh_obj(name,list(bot)+list(top),[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m,False,loc,(0,0,0),bevel,1,part)
def cyl(name,r,h,loc,m,rot=(0,0,0),verts=16,r2=None,part='body',caps=True,bevel=0):
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=caps,segments=verts,radius1=r,radius2=r if r2 is None else r2,depth=h)
    me=D.meshes.new(name);bm.to_mesh(me);bm.free()
    for p in me.polygons:p.use_smooth=len(p.vertices)==4
    o=link(D.objects.new(name,me));o.location=loc;o.rotation_euler=rot;me.materials.append(m);o['part']=part
    if bevel>0:
        b=o.modifiers.new('bev','BEVEL');b.width=bevel;b.segments=1;b.limit_method='ANGLE';b.angle_limit=R(50)
    return o
def dome(name,r,loc,m,part='body',seg=16,rings=6):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=rings*2,radius=r)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<-1e-4],context='VERTS')
    me=D.meshes.new(name);bm.to_mesh(me);bm.free()
    for p in me.polygons:p.use_smooth=True
    o=link(D.objects.new(name,me));o.location=loc;me.materials.append(m);o['part']=part;return o
def tube(name,pts,r,m,part='body',verts=8):
    """a pipe/cable through points (polyline), as cylinders between them"""
    out=[]
    for a,b in zip(pts[:-1],pts[1:]):
        a=Vector(a);b=Vector(b);d=b-a;L=d.length;q=d.to_track_quat('Z','Y')
        c=cyl(name,r,L,tuple((a+b)/2),m,verts=verts,part=part,caps=False);c.rotation_mode='QUATERNION';c.rotation_quaternion=q;out.append(c)
    return out
def text(name,body,loc,rot,size,m,part='body',depth=.004):
    cu=D.curves.new(name,'FONT');cu.body=body;cu.size=size;cu.extrude=depth;cu.align_x='CENTER';cu.align_y='CENTER'
    try:
        f=D.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf');cu.font=f
    except Exception:pass
    o=link(D.objects.new(name,cu));o.location=loc;o.rotation_euler=rot;cu.materials.append(m)
    dg=bpy.context.evaluated_depsgraph_get();me=D.meshes.new_from_object(o.evaluated_get(dg));mo=link(D.objects.new(name,me));mo.matrix_world=o.matrix_world.copy();mo['part']=part
    D.objects.remove(o);return mo
def cut(o,cutter):
    b=o.modifiers.new('cut','BOOLEAN');b.object=cutter;b.operation='DIFFERENCE'
    try:b.solver='EXACT'
    except Exception:pass
    bpy.context.view_layer.objects.active=o
    while o.modifiers[0].name!='cut':o.modifiers.move(len(o.modifiers)-1,0)
    cutter.hide_render=True;cutter['cutter']=1;return o
# ------------------------------------------------------------------ bake + pack
def realize():
    """apply modifiers; drop cutters; returns the mesh objects to bake"""
    dg=bpy.context.evaluated_depsgraph_get();objs=[o for o in D.objects if o.type=='MESH' and not o.get('cutter')]
    out=[]
    for o in objs:
        me=D.meshes.new_from_object(o.evaluated_get(dg));n=link(D.objects.new(o.name+'_r',me));n.matrix_world=o.matrix_world.copy()
        for k in ('part',):n[k]=o.get(k,'body')
        out.append(n)
    for o in list(D.objects):
        if o not in out:D.objects.remove(o)
    for n in out:   # drop faces nobody sees (undersides on the ground), triangulate
        bm=bmesh.new();bm.from_mesh(n.data);mw=n.matrix_world;nm=mw.to_3x3()
        dead=[f for f in bm.faces if (nm@f.normal).normalized().z<-.95 and max((mw@v.co).z for v in f.verts)<.2]
        if dead:bmesh.ops.delete(bm,geom=dead,context='FACES')
        bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(n.data);bm.free()
    out=[n for n in out if len(n.data.polygons)]
    cull_hidden(out)
    return [n for n in out if len(n.data.polygons)]
def cull_hidden(objs):
    """delete triangles buried inside another closed part (a slab's back pressed into a wall, a silo's foot inside the hangar...):
    a triangle goes when its centre and three points just inside its corners, nudged off the face, are all inside one closed part"""
    from mathutils.bvhtree import BVHTree
    solids=[]
    for o in objs:
        bm=bmesh.new();bm.from_mesh(o.data);bm.transform(o.matrix_world)
        if all(e.is_manifold for e in bm.edges) and len(bm.faces)>=4:
            vs=[v.co.copy() for v in bm.verts];lo=Vector((min(v.x for v in vs),min(v.y for v in vs),min(v.z for v in vs)));hi=Vector((max(v.x for v in vs),max(v.y for v in vs),max(v.z for v in vs)))
            solids.append((o,BVHTree.FromBMesh(bm),lo,hi))
        bm.free()
    def inside(T,p):
        n=0;q=p.copy();d=Vector((.0123,.0311,.9993)).normalized()
        for _ in range(40):
            h=T.ray_cast(q,d)
            if h[0] is None:break
            n+=1;q=h[0]+d*1e-5
        return n%2==1
    tot=0
    for o in objs:
        me=o.data;mw=o.matrix_world;nm=mw.to_3x3().inverted().transposed();dead=[]
        for poly in me.polygons:
            vs=[mw@me.vertices[i].co for i in poly.vertices];c=sum(vs,Vector())/len(vs);nn=(nm@poly.normal).normalized()
            pts=[c+nn*.004]+[v+(c-v)*.15+nn*.004 for v in vs]
            for (so,T,lo,hi) in solids:
                if so is o:continue
                if not all(lo.x-.01<=p.x<=hi.x+.01 and lo.y-.01<=p.y<=hi.y+.01 and lo.z-.01<=p.z<=hi.z+.01 for p in pts):continue
                if all(inside(T,p) for p in pts):dead.append(poly.index);break
        if dead:
            bm=bmesh.new();bm.from_mesh(me);bm.faces.ensure_lookup_table();bmesh.ops.delete(bm,geom=[bm.faces[i] for i in dead],context='FACES');bm.to_mesh(me);bm.free();tot+=len(dead)
    print('culled hidden triangles',tot)
def ring(name,inner,outer,length,m,loc=(0,0,0),part='body',bevel=0):
    """an arch rib: the band between two open profiles (x,z) with the same point count, extruded along y"""
    n=len(inner);h=length/2;v=[]
    for s_ in (-1,1):
        for (x,z) in outer:v.append((x,s_*h,z))
        for (x,z) in inner:v.append((x,s_*h,z))
    O=lambda s_,i:(0 if s_<0 else 2*n)+i;I=lambda s_,i:(0 if s_<0 else 2*n)+n+i
    f=[]
    for i in range(n-1):
        f.append((O(-1,i),O(-1,i+1),I(-1,i+1),I(-1,i)));f.append((O(1,i),I(1,i),I(1,i+1),O(1,i+1)))
        f.append((O(-1,i),O(1,i),O(1,i+1),O(-1,i+1)));f.append((I(-1,i),I(-1,i+1),I(1,i+1),I(1,i)))
    for i in (0,n-1):f.append((O(-1,i),I(-1,i),I(1,i),O(1,i)))
    return mesh_obj(name,v,f,m,False,loc,(0,0,0),bevel,1,part)
def unwrap(objs,margin=.003):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=R(60),island_margin=margin,area_weight=0.0,correct_aspect=True,scale_to_bounds=False)
    try:bpy.ops.uv.pack_islands(rotate=True,margin=margin)
    except TypeError:bpy.ops.uv.pack_islands(margin=margin)
    bpy.ops.object.mode_set(mode='OBJECT')
def bake_all(objs,out,size=2048,ao_spp=32):
    s=bpy.context.scene;mats=set()
    for o in objs:
        for sl in o.material_slots:
            if sl.material:mats.add(sl.material)
    imgs={}
    def target(kind,res,noncolor):
        im=D.images.new(kind,res,res,alpha=False,float_buffer=False);im.colorspace_settings.name='Non-Color' if noncolor else 'sRGB';imgs[kind]=im
        for m in mats:
            N=m.node_tree.nodes;t=N.get('BAKE') or N.new('ShaderNodeTexImage');t.name='BAKE';t.image=im;N.active=t
        return im
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    s.render.bake.margin=6;s.render.bake.use_clear=True
    # colour
    im=target('col',size,False);s.cycles.samples=1;bpy.ops.object.bake(type='DIFFUSE',pass_filter={'COLOR'},margin=6);im.filepath_raw=out+'_col.png';im.file_format='PNG';im.save()
    # ambient occlusion
    im=target('ao',size//2,True);s.cycles.samples=ao_spp;s.world=s.world or D.worlds.new('w');bpy.ops.object.bake(type='AO',margin=6);im.filepath_raw=out+'_ao.png';im.file_format='PNG';im.save()
    # tangent normals (bevel + bump)
    im=target('nor',size,True);s.cycles.samples=8;bpy.ops.object.bake(type='NORMAL',normal_space='TANGENT',margin=6);im.filepath_raw=out+'_nor.png';im.file_format='PNG';im.save()
    # mask: R team colour, G glow
    saved={}
    for m in mats:
        N=m.node_tree.nodes;L=m.node_tree.links;o_=N['Material Output'];bs=N['Principled BSDF'];em=N.new('ShaderNodeEmission');em.name='MASKEM'
        em.inputs['Color'].default_value=(float(m.get('team',0)),float(m.get('glow',0)),0,1);em.inputs['Strength'].default_value=1;L.new(em.outputs[0],o_.inputs['Surface'])
    im=target('mask',size//2,True);s.cycles.samples=1;bpy.ops.object.bake(type='EMIT',margin=4);im.filepath_raw=out+'_mask.png';im.file_format='PNG';im.save()
    for m in mats:
        N=m.node_tree.nodes;L=m.node_tree.links;L.new(N['Principled BSDF'].outputs[0],N['Material Output'].inputs['Surface']);N.remove(N['MASKEM'])
def export(objs,pivots):
    """parts -> {name:{p,uv,nm,n}}; a part's positions are relative to its pivot (Blender coords), converted to game axes"""
    parts={}
    for o in objs:
        pn=o.get('part','body');pv=Vector(pivots.get(pn,(0,0,0)));me=o.data;mw=o.matrix_world;nm3=mw.to_3x3().inverted().transposed()
        uvl=me.uv_layers.active.data;cn=me.corner_normals
        P=parts.setdefault(pn,{'p':bytearray(),'uv':bytearray(),'nm':bytearray(),'n':0})
        for poly in me.polygons:
            for li in poly.loop_indices:
                v=mw@me.vertices[me.loops[li].vertex_index].co-pv;n=(nm3@Vector(cn[li].vector)).normalized();u=uvl[li].uv
                g=(v.x,v.z,-v.y);gn=(n.x,n.z,-n.y)
                P['p']+=struct.pack('<3h',*[max(-32767,min(32767,round(c*1000))) for c in g])
                P['uv']+=struct.pack('<2H',max(0,min(65535,round(u.x*65535))),max(0,min(65535,round(u.y*65535))))
                P['nm']+=struct.pack('<3b',*[max(-127,min(127,round(c*127))) for c in gn])
                P['n']+=1
    return {k:{'p':base64.b64encode(bytes(v['p'])).decode(),'uv':base64.b64encode(bytes(v['uv'])).decode(),'nm':base64.b64encode(bytes(v['nm'])).decode(),'n':v['n']} for k,v in parts.items()}
def stats(objs):
    t={}
    for o in objs:t[o.get('part','body')]=t.get(o.get('part','body'),0)+len(o.data.polygons)
    return t

# Dawgs Uprising: turn every face of a model to face OUT, judged by what it can see: rays from a face's centre over the
# hemisphere in front of it and the one behind it; a face whose back looks out at the open sky far more than its front is inside
# out and gets flipped. (recalc_face_normals can't tell for open shells and loose plates: the cab's loft, the radar's frames.)
import bmesh, math, random
from mathutils import Vector
from mathutils.bvhtree import BVHTree
def _dirs(n, k):
    t = n.orthogonal().normalized(); b = n.cross(t); out = []
    for i in range(k):   # a fixed spread of directions over the hemisphere round n (cosine-ish)
        u = (i + .5) / k; phi = i * 2.399963; r = math.sqrt(u)
        out.append((t * (r * math.cos(phi)) + b * (r * math.sin(phi)) + n * math.sqrt(max(0, 1 - u))).normalized())
    return out
def orient(objs, k=16, eps=.003, log=print):
    vs, fs = [], []
    for o in objs:
        M = o.matrix_world; base = len(vs)
        vs += [M @ v.co for v in o.data.vertices]; fs += [[base + i for i in p.vertices] for p in o.data.polygons]
    tree = BVHTree.FromPolygons(vs, fs)
    tot = 0
    for o in objs:
        M = o.matrix_world; N3 = M.to_3x3().inverted().transposed()
        bm = bmesh.new(); bm.from_mesh(o.data); flip = []
        for f in bm.faces:
            c = M @ f.calc_center_median(); n = (N3 @ f.normal).normalized()
            if n.length < .5: continue
            esc = []
            for s in (1, -1):
                e = 0
                for d in _dirs(n * s, k):
                    if tree.ray_cast(c + n * s * eps, d)[0] is None: e += 1
                esc.append(e)
            if esc[1] >= esc[0] + max(3, k // 4): flip.append(f)
        if flip: bmesh.ops.reverse_faces(bm, faces=flip)
        bm.to_mesh(o.data); bm.free(); o.data.update(); tot += len(flip)
        log('faces turned out', o.name, len(flip))
    return tot

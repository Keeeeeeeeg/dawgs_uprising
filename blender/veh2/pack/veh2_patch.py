# v25.77: the Technical and the Construction Rover on the baked pipeline (Blender kit blender/veh2), with Blender thumbnails.
#   python3 veh2_patch.py in.html out.html
import sys, re
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old); assert n == cnt, (n, old[:110]); s = s.replace(old, new)

rep('<script src="tex/veh/vtex.js"></script>', '<script src="tex/veh/vtex.js"></script>\n<script src="tex/veh/vtex2.js"></script>')
rep("""  }else if(u.type==='rover'){
    m=new THREE.Group();""", """  }else if(u.type==='rover'&&VKX.rover){   // (v25.77) the baked Construction Rover: the crane house slews with the boom, the boom luffs
    const R=VKX.rover.rig,P=R.pivot,add=(n,par)=>{const o=new THREE.Mesh(vkGeo('rover',n),vkMat('rover','',u.f));o.castShadow=true;par.add(o);return o;};
    m=new THREE.Group();add('hull',m);const arm=new THREE.Group();arm.position.set(P[0],P[1],P[2]);m.add(arm);add('turret',arm).position.set(-P[0],-P[1],-P[2]);
    const boom=new THREE.Group();arm.add(boom);add('boom',boom).position.set(-P[0],-P[1],-P[2]);
    m.userData.arm=arm;m.userData.boom=boom;m.scale.setScalar(1.2);
  }else if(u.type==='rover'){
    m=new THREE.Group();""")
rep("""const BTHUMB=['rifle','mg','at','sniper','flagb','bmar','marine','marineB','crew','ltank','mtank','htank','aagun'],""",
    """const BTHUMB=['rifle','mg','at','sniper','flagb','bmar','marine','marineB','crew','ltank','mtank','htank','aagun','tech','rover'],""")

m = re.search(r"const GAME_VERSION=\{number:'(\d+)\.(\d+)(?:\.\d+)?',name:'[^']*',date:'[^']*'\};", s)
ver = '%s.%d' % (m.group(1), int(m.group(2)) + 1)
s = s.replace(m.group(0), "const GAME_VERSION={number:'%s',name:'Workhorses',date:'2026-11-24'};" % ver)
rep("const CHANGELOG=[\n", "const CHANGELOG=[\n" + """  {v:'%s',by:'Andrew',name:'Workhorses',date:'2026-11-24',changes:[
    'The Technical is rebuilt in the tanks\\' style: a detailed armoured 4x4 (bolted fender flares, louvred hood, bull bar and winch, caged lamps, coil-over springs, chunky off-road tyres, jerrycans and a spare wheel) with baked textures, worn paint and your army\\'s colour on the hood band, doors and gun shield. Its gun mount stands higher so the heavy MG clears the cab roof all the way round, with the gunner on a step behind it. Each wheel rides its own spring.',
    'The Construction Rover is rebuilt the same way: a five-axle truck crane with a detailed cab, checker-plate deck, outriggers and a telescopic yellow boom. The whole crane house now slews with the boom while it builds.',
    'Both have new pictures on their buttons and cards, and burn out as textured wrecks.',
  ]},
""" % ver, 1)
open(dst, 'w', encoding='utf-8').write(s); print('built', ver)

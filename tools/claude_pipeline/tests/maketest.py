# test copy of a site with extra hooks: python3 maketest.py <site> <copy>
import sys, os, shutil, re
src, dst = sys.argv[1], sys.argv[2]
if os.path.exists(dst): shutil.rmtree(dst)
shutil.copytree(src, dst, symlinks=True)
for d in ('js',):
    p = os.path.join(dst, d)
    if os.path.islink(p): r = os.path.realpath(p); os.remove(p); shutil.copytree(r, p)
B = open(os.path.join(dst, 'js/battle.js')).read()
a = "_transit:()=>TRANSIT}"; assert B.count(a) == 1
B = B.replace(a, "_transit:()=>TRANSIT,_th:{one:x=>thumbOne(x),T:()=>THUMBS,F:()=>FTHUMBS,fi:t=>fIcon(t)}}")
open(os.path.join(dst, 'js/battle.js'), 'w').write(B)
H = open(os.path.join(dst, 'index.html')).read()
H, n = re.subn(r'js/battle\.js\?v=[0-9a-f]+', 'js/battle.js', H); assert n == 1
open(os.path.join(dst, 'index.html'), 'w').write(H); print('test copy', dst)

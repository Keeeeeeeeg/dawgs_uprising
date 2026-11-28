# 26.36: per-file fingerprints on the script tags (#2), shader error checks only in tests + the scene's materials compiled on the
# battle's first frame (#3)
import sys; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
a = "const renderer=new THREE.WebGLRenderer({canvas:glCanvas,antialias:true,powerPreference:'high-performance'});"
S.XX
S.rep("  _f2=performance.now();if(!replaying||frameNo%20===0)renderer.render(scene,camera);",
      "  if(frameNo===1)renderer.compile(scene,camera);   // (vNEW) every material in the battle compiled up front, not as each first comes into view\n  _f2=performance.now();if(!replaying||frameNo%20===0)renderer.render(scene,camera);")
mb = "new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})"
assert S.count(mb) == 1
i = S.f['js/menu-backdrop.js'].index(mb); j = S.f['js/menu-backdrop.js'].index(';', i)
stmt = S.f['js/menu-backdrop.js'][S.f['js/menu-backdrop.js'].rfind('\n', 0, i)+1:j+1]
print('backdrop stmt:', stmt[:160])
p = S.f['index.html']
p = p.replace("Edit the file you need and publish it together with this page, and set every ?v= on these tags to the new version so browsers fetch the new files instead of an old copy.",
              "Edit the file you need and publish it together with this page. Each tag's ?v= is a fingerprint of its file, so browsers download a file again only when it changed: after editing, run the quick test with --stamp (below) to update them.")
p = p.replace("(read it with the Artifact tool, then: node quick-test.js <folder holding index.html, js/ and data/>; it needs Playwright, about 40 s).",
              "(read it with the Artifact tool, then: node quick-test.js <folder holding index.html, js/ and data/> --stamp; it needs Playwright, about 40 s).")
assert '--stamp; it needs' in p and 'only when it changed' in p
S.f['index.html'] = p
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Light Updates', [
    'Updates download less: each game file now carries a fingerprint of its own contents, so after an update your browser fetches only the files that changed (usually 1 to 2 MB) instead of all eleven (about 11 MB).',
    'Fewer stutters when something appears for the first time: the battle\'s materials are prepared on its first frame, and the game no longer makes the graphics driver stop and report on every new shader (the quick test still checks them).',
])
S.changed.add('js/menus.js')
for k in list(S.f):
    if '(vNEW)' in S.f[k]: S.f[k] = S.f[k].replace('(vNEW)', '(v%s)' % nv); S.changed.add(k)
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)

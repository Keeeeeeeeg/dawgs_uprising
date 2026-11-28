# 26.40: the model data loads as ordinary <script src> elements (in order, async=false) instead of fetched text run as inline scripts,
# so the page relies on nothing the old static tags didn't (a host that only allows its own marked inline scripts would block those)
import sys; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst); p = S.f['index.html']
i = p.index("  function get(f){var url=f[0];"); j = p.index("  .catch(function(x){L.err=x;show();", i)
new = """  function load(f){return new Promise(function(res,rej){   // an ordinary script tag: async=false keeps them running in this order
    function add(u,again){var s=document.createElement('script');s.async=false;s.src=u;
      s.onload=function(){L.got+=f[1];show();res();};
      s.onerror=function(){if(!again&&u.indexOf('?')>0)add(u.split('?')[0],true);else rej(new Error('could not load '+u));};
      document.head.appendChild(s);}
    add(f[0],false);});}
  Promise.all(FILES.map(load)).then(function(){(L.log||[]).forEach(function(x){Object.assign(x[0],x[1]);});   // models.js made its merges while the data was still empty: again, in the same order
    L.ready=true;show();var c=L.cbs;L.cbs=[];c.forEach(function(f){try{f();}catch(x){console.error(x);}});})
"""
p = p[:i] + new + p[j:]
p = p.replace("these files download behind it, each run in this order as it arrives.", "these files download behind it as ordinary script tags, run in this order (v26.40).")
S.f['index.html'] = p; S.changed.add('index.html')
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Steady Load', [
    'The unit models now download as ordinary script files (in the background, in order) rather than being fetched and run as page text, so loading depends on nothing the game did not already rely on. The progress line moves file by file.',
])
S.changed.add('js/menus.js')
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)

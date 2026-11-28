# 26.34: every split script tag retries its file without ?v= if the host refuses it, in the same place in the load order
import sys, re; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst); p = S.f['index.html']
tags = re.findall(r'<script src="(?:js|data)/[\w.-]+\.js\?v=[\d.]+"></script>', p); assert len(tags) == 11, len(tags)
p = re.sub(r'(<script src="(?:js|data)/[\w.-]+\.js\?v=[\d.]+")></script>', r'\1 onerror="dawgsRetry(this)"></script>', p)
GUARD = ('<script>/* (vNEW) if the host ever refuses a script\'s ?v= tag, load the same file without it, at the same place in the load order */'
         'function dawgsRetry(s){var u=s.getAttribute(\'src\');if(u.indexOf(\'?\')<0||s.dataset.retry)return;document.write(\'<script data-retry="1" src="\'+u.split(\'?\')[0]+\'"><\\/script>\');}</script>\n')
i = p.index('<script src="js/assets.js'); p = p[:i] + GUARD + p[i:]
p = p.replace('so browsers fetch the new files instead of an old copy. -->', 'so browsers fetch the new files instead of an old copy. Keep onerror="dawgsRetry(this)" on each of these tags. -->')
S.f['index.html'] = p; S.changed.add('index.html')
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Safe Load', [
    'Loading safety for the split files: if the host ever refuses the version tag (?v=) on one of the game\'s script files, the page loads the same file without it, in the same place, instead of stopping.',
])
S.f['index.html'] = S.f['index.html'].replace('(vNEW)', '(v%s)' % nv)
S.changed.add('js/menus.js'); S.set_v(nv); S.save(); print('ok', nv)

# A split game site (index.html + js/*.js + data/*.js) as one editable set: rep() finds the one file that holds an anchor.
import os, re, glob, shutil
class Site:
    def __init__(self, d):
        self.d = d; self.f = {}
        for p in [os.path.join(d, 'index.html')] + sorted(glob.glob(os.path.join(d, 'js', '*.js'))):
            k = os.path.relpath(p, d); self.f[k] = open(os.path.join(d, k), encoding='utf-8').read()
        self.changed = set()
    def where(self, a):
        hits = [(k, v.count(a)) for k, v in self.f.items() if a in v]
        return hits
    def rep(self, a, b, n=1):
        hits = self.where(a); tot = sum(c for _, c in hits)
        assert tot == n, ('anchor found %d times' % tot, hits, a[:120])
        for k, _ in hits: self.f[k] = self.f[k].replace(a, b); self.changed.add(k)
    def count(self, a): return sum(c for _, c in self.where(a))
    def save(self, d=None):
        d = d or self.d
        for k in (self.f if d != self.d else self.changed):
            os.makedirs(os.path.dirname(os.path.join(d, k)) or d, exist_ok=True)
            open(os.path.join(d, k), 'w', encoding='utf-8').write(self.f[k])
    def version(self):
        for v in self.f.values():
            m = re.search(r"GAME_VERSION=\{number:'([\d.]+)'", v)
            if m: return m.group(1)
    def set_v(self, ver):   # every ?v= on the page's own script tags
        self.f['index.html'] = re.sub(r'(<script src="(?:js|data)/[\w.-]+\.js)\?v=[\d.]+"', r'\1?v=%s"' % ver, self.f['index.html']); self.changed.add('index.html')
    def stamp(self):   # ?v= = a fingerprint of each file's contents, so only changed files download again
        import hashlib
        def h2(f):
            b = self.f[f].encode('utf-8') if f in self.f else open(os.path.join(self.d, f), 'rb').read()
            return f + '?v=' + hashlib.sha256(b).hexdigest()[:8]
        self.f['index.html'] = re.sub(r'(")((?:js|data)/[\w.-]+\.js)\?v=[\w.]+"', lambda m: m.group(1) + h2(m.group(2)) + '"', self.f['index.html']); self.changed.add('index.html')
def copy_site(src, dst):
    if os.path.exists(dst): shutil.rmtree(dst)
    os.makedirs(dst)
    for name in os.listdir(src):
        s = os.path.join(src, name)
        if name in ('js', 'data', 'tools', 'bin') or name == 'index.html':
            if os.path.isdir(s): shutil.copytree(s, os.path.join(dst, name))
            else: shutil.copy(s, os.path.join(dst, name))
        else: os.symlink(os.path.realpath(s), os.path.join(dst, name))

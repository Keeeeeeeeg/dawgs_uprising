# stage a split build for publishing: index.html + every js/, data/, bin/, tools/ file that differs from the previous build
#   python3 stage.py <new dir> <previous dir> <staging dir>   -> prints the `files` map for the Artifact publish
import sys, os, shutil, filecmp, json
new, old, out = sys.argv[1:4]
if os.path.exists(out): shutil.rmtree(out)
os.makedirs(out); shutil.copy(os.path.join(new, 'index.html'), out); files = {}
for d in ('js', 'data', 'bin', 'tools'):
    if not os.path.isdir(os.path.join(new, d)): continue
    for f in sorted(os.listdir(os.path.join(new, d))):
        k = d + '/' + f; a, b = os.path.join(new, k), os.path.join(old, k)
        if os.path.exists(b) and filecmp.cmp(a, b, shallow=False): continue
        os.makedirs(os.path.join(out, d), exist_ok=True); shutil.copy(a, os.path.join(out, k)); files[k] = k
print(json.dumps(files))

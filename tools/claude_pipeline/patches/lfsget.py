# replace LFS pointer files under web/live with their content from GitHub's media host (sha256-checked)
import sys, os, hashlib, subprocess
root = '/home/claude/gh/repo/web/live'
for rel in sys.argv[1:]:
    p = os.path.join(root, rel); b = open(p, 'rb').read()
    if not b.startswith(b'version https://git-lfs'): print('ok (already)', rel); continue
    oid = [l for l in b.decode().splitlines() if l.startswith('oid sha256:')][0][11:]
    tmp = p + '.part'
    subprocess.run(['curl', '-sS', '-L', '--retry', '3', '-o', tmp, 'https://media.githubusercontent.com/media/Keeeeeeeeg/dawgs_uprising/main/web/live/' + rel], check=True)
    h = hashlib.sha256(open(tmp, 'rb').read()).hexdigest()
    if h != oid: print('HASH MISMATCH', rel); os.unlink(tmp); continue
    os.replace(tmp, p); print('got', rel, os.path.getsize(p), flush=True)

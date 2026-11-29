#!/usr/bin/env python3
"""Is web/live the same as the published game? Compares the artifact's file list with a local copy, file by file (sha256).

    python3 sync_check.py <list.json> [web/live] [--quiet]

<list.json>: the live artifact's file list saved from the artifact tool's list action (list_files): the raw JSON, or the
tool result as Claude Code saves a large one (a list of content blocks whose text holds that JSON). File paths may be wrapped
in the tool's untrusted-document tags; they are stripped.
Files in Git LFS that were not pulled (pointer files) are compared by the sha256 in the pointer, so nothing needs downloading.

Prints the files that differ, the ones missing here and the ones only here, then a summary. Exit 0 = in sync, 1 = not.
"""
import hashlib, json, os, re, sys

TAG = re.compile(r'</?untrusted-document-[0-9a-f]+>')
LOCAL_ONLY_OK = {'README.md', 'VERSION'}


def load_list(path):
    raw = json.load(open(path, encoding='utf-8'))
    def find(x):
        if isinstance(x, dict):
            if isinstance(x.get('files'), list):
                return x
            for v in x.values():
                r = find(v)
                if r: return r
        elif isinstance(x, list):
            for v in x:
                r = find(v)
                if r: return r
        elif isinstance(x, str) and '"files"' in x:
            try:
                return find(json.loads(x))
            except ValueError:
                return None
        return None
    d = find(raw)
    if not d:
        sys.exit('no "files" list found in ' + path)
    return d


def local_sha(p):
    with open(p, 'rb') as f:
        head = f.read(200)
        if head.startswith(b'version https://git-lfs.github.com/spec/'):
            m = re.search(rb'oid sha256:([0-9a-f]{64})', head + f.read(300))
            return m.group(1).decode() if m else None
        h = hashlib.sha256(head)
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
        return h.hexdigest()


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not args:
        sys.exit(__doc__)
    d = load_list(args[0]); root = args[1] if len(args) > 1 else 'web/live'; quiet = '--quiet' in sys.argv
    live = {}
    for f in d['files']:
        live[TAG.sub('', f['path'])] = f
    same, differ, missing, noref = [], [], [], []
    for p, f in sorted(live.items()):
        lp = os.path.join(root, p)
        if not f.get('sha256'):
            noref.append(p); continue            # a file served from another artifact (ref): nothing to compare
        if not os.path.isfile(lp):
            missing.append(p); continue
        (same if local_sha(lp) == f['sha256'] else differ).append(p)
    here = []
    for dp, _, fs in os.walk(root):
        for n in fs:
            rel = os.path.relpath(os.path.join(dp, n), root).replace(os.sep, '/')
            if rel not in live and rel not in LOCAL_ONLY_OK:
                here.append(rel)
    print('artifact version %s: %d files; %s: %d the same, %d differ, %d missing here, %d only here%s' % (
        d.get('version', '?'), len(live), root, len(same), len(differ), len(missing), len(here),
        (', %d served from other artifacts (not compared)' % len(noref)) if noref else ''))
    if not quiet:
        for title, xs in (('differ', differ), ('missing here', missing), ('only here', here)):
            if xs:
                print('\n%s (%d):' % (title, len(xs)))
                for x in xs: print('  ' + x)
    ok = not (differ or missing or here)
    print('\nIN SYNC' if ok else '\nNOT IN SYNC: refresh these files from the artifact, then commit them as "sync from live <game version>"')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())

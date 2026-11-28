#!/usr/bin/env python3
"""Repo guard: run by CI on every push and pull request, and handy before a commit.

    python3 tools/repo_guard.py            check every tracked file
    python3 tools/repo_guard.py --staged   check what is staged for the next commit (git add first)

Fails (exit 1) on:
  - raw audio (.wav .flac .aif .aiff) outside unity-slice/Assets/Dawgs/Audio/: raw library sounds (Sonniss GDC bundles) are
    licensed for use in the game, never for redistribution, and this repo is public
  - any path naming Sonniss
  - likely secrets (.env files, private keys, credentials JSON)
  - files over 50 MB that are not in Git LFS (GitHub refuses files over 100 MB)
Warns on:
  - __pycache__ / .pyc, Blender review renders (blender/**/out/, look/, holes/), files of 10-50 MB outside LFS
"""
import os, re, subprocess, sys

ROOT = subprocess.run(['git', 'rev-parse', '--show-toplevel'], capture_output=True, text=True, check=True).stdout.strip()
AUDIO_OK = ('unity-slice/Assets/Dawgs/Audio/',)
RAW_AUDIO = re.compile(r'\.(wav|flac|aif|aiff)$', re.I)
SECRET = re.compile(r'(^|/)(\.env(\..*)?|id_rsa|id_ed25519|.*\.pem|credentials[^/]*\.json|.*\.p12|.*\.pfx)$', re.I)
JUNK = re.compile(r'(^|/)__pycache__/|\.pyc$|^blender/.*/(out|look|holes)/')
MB = 1024 * 1024


def git(*a):
    return subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=True, check=True).stdout


def files():
    if '--staged' in sys.argv:
        out = git('diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z')
    else:
        out = git('ls-files', '-z')
    return [f for f in out.split('\0') if f]


def lfs_set(paths):
    """the paths that go through Git LFS: already stored there, or matched by an LFS rule in .gitattributes"""
    try:
        have = set(git('lfs', 'ls-files', '--name-only').splitlines())
    except Exception:   # git-lfs not installed
        have = set()
    r = subprocess.run(['git', 'check-attr', '--stdin', '-z', 'filter'], cwd=ROOT, input='\0'.join(paths), capture_output=True, text=True, check=True)
    f = r.stdout.split('\0')
    return have | {f[i] for i in range(0, len(f) - 2, 3) if f[i + 2] == 'lfs'}


def main():
    fails, warns, fs = [], [], files()
    lfs = lfs_set(fs)
    for f in fs:
        p = os.path.join(ROOT, f)
        if RAW_AUDIO.search(f) and not f.startswith(AUDIO_OK):
            fails.append('raw audio outside the Unity audio folder (raw library sounds must not be published): ' + f)
        if 'sonniss' in f.lower():
            fails.append('path names Sonniss (raw library files must not be published): ' + f)
        if SECRET.search(f):
            fails.append('looks like a secret (keys, tokens, .env): ' + f)
        if JUNK.search(f):
            warns.append('cache or review render (ignored for new files; remove it when convenient): ' + f)
        if os.path.isfile(p) and f not in lfs:
            size = os.path.getsize(p)
            if size > 50 * MB:
                fails.append('%.0f MB and not in Git LFS (add an LFS rule in .gitattributes): %s' % (size / MB, f))
            elif size > 10 * MB:
                warns.append('%.0f MB and not in Git LFS: %s' % (size / MB, f))
    for w in warns[:40]:
        print('warning:', w)
    if len(warns) > 40:
        print('warning: ... and %d more' % (len(warns) - 40))
    for e in fails:
        print('FAIL:', e)
    print('repo guard: %s (%d failures, %d warnings)' % ('FAIL' if fails else 'PASS', len(fails), len(warns)))
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(main())

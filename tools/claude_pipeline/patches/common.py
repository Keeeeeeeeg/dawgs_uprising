# shared by the patch scripts: bump whatever version the base has, add the changelog entry, tag code comments with it
import re, datetime
def bump(s, name, changes, by='Andrew', date='2026-11-27'):
    m = re.search(r"GAME_VERSION=\{number:'(\d+)\.(\d+)',name:'[^']*',date:'[^']*'\}", s)
    assert m, 'no GAME_VERSION'
    mj, mn = int(m.group(1)), int(m.group(2)) + 1
    if mn > 99: mj, mn = mj + 1, 0   # 25.99 -> 26.0, as the changelog has always rolled over
    nv = '%d.%d' % (mj, mn)
    s = s.replace(m.group(0), "GAME_VERSION={number:'%s',name:'%s',date:'%s'}" % (nv, name, date))
    esc = lambda t: t.replace('\\', '\\\\').replace("'", "\\'")
    entry = "  {v:'%s',by:'%s',name:'%s',date:'%s',changes:[\n%s  ]},\n" % (nv, by, esc(name), date, ''.join("    '%s',\n" % esc(c) for c in changes))
    assert s.count("CHANGELOG=[\n") == 1
    s = s.replace("CHANGELOG=[\n", "CHANGELOG=[\n" + entry)
    return s.replace('(vNEW)', '(v%s)' % nv), nv

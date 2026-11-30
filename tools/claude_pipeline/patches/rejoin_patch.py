# 27.10 (Andrew, 2026-11-30, artifact comment): "I cannot join this multiplayer game that I hosted".
# The crash reports for that battle (wrls61v9, Great Clench, 3 players + 3 AI, all on 27.9) show the host's screen left the battle
# while the other two were still building the map (35 s on one of them), before either had heard from it. Rejoining then could
# never work:
#  * the player in charge only hands an army back once it has been dropped, and an army never heard from is dropped only after
#    REJOIN.loadGrace (150 s, meant for slow builders) while the rejoining screen gives up after REJOIN.waitMs (45 s);
#  * with no turn played yet (histEnd 0) the player in charge never answered at all (serve() returned when n >= histEnd), and it
#    only lets a rejoining player back in once it has history (n > 0).
# Now an army whose old screen has gone is dropped as soon as its own account asks for it back (REJOIN.askedMs, 1.5 s), a rejoin
# into a battle that hasn't started its first turn gets the battle's settings straight away, and the player is let back in once
# their screen is built (r >= 0) even with no history to replay.
#   python3 rejoin_patch.py <base site> <new site>
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump

src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Back In', date='2026-11-30', changes=[
    'Multiplayer: rejoining works when you left a battle before it got going. A host whose screen closed while the other players were still loading the map could not get back in (the others waited two and a half minutes before letting the army go, and the rejoin gave up after 45 seconds). Now the army is handed back as soon as its own player asks for it, even if no turn has been played yet.',
])
S.changed.add('js/menus.js')
k = 'js/menus.js'
def r(a, b, n=1):
    s = S.f[k]; c = s.count(a); assert c == n, ('found %d, want %d' % (c, n), a[:120])
    S.f[k] = s.replace(a, b); S.changed.add(k)

r("""  waitMs:45000,       // give up asking to rejoin after this long without an answer (v25.89: 45 s, the other side may be catching up)
""", """  waitMs:45000,       // give up asking to rejoin after this long without an answer (v25.89: 45 s, the other side may be catching up)
  askedMs:1500,       // (v27.10) ms an army's old screen must be gone before its own player, asking to rejoin, gets it back (not dropAfter/loadGrace)
""")
r("""      for(let s=0;s<H;s++){if(s===me||isOut(s)||!lostAt[s]||Date.now()-lostAt[s]<(seen[s]?REJOIN.dropAfter:REJOIN.loadGrace))continue;""",
  """      for(let s=0;s<H;s++){if(s===me||isOut(s)||!lostAt[s]||Date.now()-lostAt[s]<(askedBack(s)?REJOIN.askedMs:seen[s]?REJOIN.dropAfter:REJOIN.loadGrace))continue;""")
r("""  // ---- in charge: send a rejoining player the battle so far, then let them back in ----
  function seatFor(p,r){""",
  """  // ---- in charge: send a rejoining player the battle so far, then let them back in ----
  // (v27.10, Andrew: "I cannot join this multiplayer game that I hosted") the army's own player asks for it back from a new screen
  // while its old screen is gone: drop it now instead of waiting out dropAfter, or loadGrace for a screen never heard from (a host
  // who left while the others were still building the map waited 150 s, and the rejoin gave up after 45)
  function askedBack(s){const owner=L.humans[s]&&L.humans[s].by;if(!owner)return false;
    for(const p of peers){const r=p.presence&&p.presence.rj;if(p.sameTab||!r||typeof r!=='object'||p.by!==owner||p.peer===peerOf[s])continue;
      if((Array.isArray(r.s)?r.s:[r.s]).map(Number).includes(s))return true;}
    return false;}
  function seatFor(p,r){""")
r("""    if(s>=0&&isOut(s)&&n>0&&Number.isInteger(at)&&at>=turn-REJOIN.acceptWithin){setBack(s,turn+D+REJOIN.backMargin,p.peer);publish(true);}
    if(n>=histEnd)return;   // they have everything played so far; more goes out as it's played""",
  """    if(s>=0&&isOut(s)&&(n>0||at>=0)&&Number.isInteger(at)&&at>=turn-REJOIN.acceptWithin){setBack(s,turn+D+REJOIN.backMargin,p.peer);publish(true);}   // (v27.10) at >= 0: their screen is built (no history to take when no turn has been played)
    if(n>=histEnd&&!(s>=0&&n===0&&!(at>=0)))return;   // they have everything played so far; more goes out as it's played (v27.10: none played yet, still send the battle's settings)""")

S.save(); S.stamp(); S.save()
print('ok', nv)

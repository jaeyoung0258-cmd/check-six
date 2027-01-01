"""5번의 폭탄이 어디에 떨어지는지, 그림과 말이 언제 나오는지 적는다. 조준이나 BRIDGE 를 고쳤을 때
  python3 bomb.py 8170 mid .3
    포트   솜씨(mis.py 와 같음)   원이 금색이 되고 나서 누를 때까지의 초. 99 면 안 누른다(늦게 저절로 떨어지고, 오기택이 끊는다)"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import *; import mis
L = Lab(int(sys.argv[1]), '?1950&test', w=844, h=390, dpr=1, ios=True, ls={'check-six-1950': {'gfx': '1'}}); L.g.set_default_timeout(600000); L.ready(t=600000); L.hold()
K = dict(mis.KIND[sys.argv[2]])
if len(sys.argv) > 3: K['lag'] = float(sys.argv[3])
L.ev("() => { post.draw = () => {}; }"); L.ev(mis.BOT, K); L.step(2)
L.ev("([n, i, p]) => { WAR.S.same = 0; TOUR.start(n, i, p); }", [5, 1, 0]); L.g.wait_for_function("() => fight && WAR.S.on && fight.play.run"); L.step(3)
L.ev("""() => { window.LOG = []; const P = fight.play, d0 = BRIDGE.drop; window.NOW = () => +P.t.toFixed(2); const B = () => { const a = BRIDGE.near(fight.me.pos); return { p: Math.round(a.v), h: Math.round(fight.me.pos[1] - BRIDGE.S.y), V: Math.round(fight.me.V) }; };
  BRIDGE.drop = (o, n, m) => { const a = BRIDGE.aim(o), b = BRIDGE.near(a.p); LOG.push(['놓음', NOW(), o === fight.me ? '나' : '요기', 'v', +b.v.toFixed(1), 'u', +b.u.toFixed(1), '걸림', +a.t.toFixed(2), m ? 'fix' : '', JSON.stringify(B())]); return d0(o, n, m); };
  const s0 = BRIDGE.step; BRIDGE.step = (dt, f) => s0(dt, q => { LOG.push(['떨어짐', NOW(), q.by === fight.me ? '나' : '요기', '상판', q.deck, 'v', +q.v.toFixed(1), 'i', q.i]); f?.(q); });
  const c0 = BRIDGE.cut; BRIDGE.cut = (...a) => { const r = c0(...a); if (r) LOG.push(['끊김', NOW(), a[0]]); return r; };
  const z0 = WAR.shot; WAR.shot = (...a) => { LOG.push(['그림', NOW(), a[1], JSON.stringify(B())]); return z0(...a); }; const t0 = WAR.tip; WAR.tip = (...a) => { LOG.push(['도움말', NOW(), a[0]]); return t0(...a); }; let on = 0, ok = 0; window.look5_ = () => { const b = P.bomb; if (!!b !== on) { on = !!b; LOG.push(['단추', NOW(), on, JSON.stringify(B())]); } const k = b?.ok(); if (!!k !== !!ok) { ok = k; LOG.push(['금색', NOW(), !!k, JSON.stringify(B())]); } }; }""")
n = ''
for k in range(160):
    L.step(30, 60); s = L.ev("() => { look5_(); return [NOW(), LOG.splice(0), COMM.S.cur?.id || '', WAR.S.n, WAR.S.on]; }")
    for x in s[1]: print(*x, flush=True)
    if s[2] != n: n = s[2]; n and print(s[0], '말', n, flush=True)
    if L.errs: print('오류', L.errs[:2]); break
    if s[3] > 0 or not s[4]: break
print('끝', s[0]); L.close()

"""미그나 내 비행기가 눈에 보이는 채로 순간이동하는 곳을 찾는다. python3 pops.py 종류 [시작 단계] [초] [씨앗]
 화면에 보이고(가장자리 밖이면 안 센다) 흰 막으로 가려지지 않은 프레임에서, 날아간 거리보다 12m 넘게 튄 것만 적는다"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pads import *
WATCH = """() => { window.POPS = []; window.FLOW = []; let L = null; const real = SCENE.after; SCENE.after = dt => { real(dt); const w = fight, P = w?.play; if (!P || SCENE.S.state !== 'fly') { L = null; return; } const S = SCENE.S, o = w.foe, me = w.me, d = S.dt || 0, white = Math.max(smooth(S.white), S.whiteK), see = p => { const q = spot(p); return q.on && q.x > -10 && q.x < W + 10 && q.y > -10 && q.y < H + 10; }, on = !o.sunk && o.rail?.k !== 'park', now = { w, o: o.pos, me: me.pos, on, see: on && see(o.pos), white, V: o.V, f: o.f, mV: me.V, mf: me.f, beat: P.beat, mode: P.mode, r: len(sub(o.pos, me.pos)), t: P.time };
  if (L && L.w === w && d > 0) { const j = len(sub(now.o, add(L.o, mul(L.f, L.V * d)))), jm = len(sub(now.me, add(L.me, mul(L.mf, L.mV * d)))), hid = Math.max(white, L.white) > .75; if ((L.see || now.see) && (j > 12 + L.V * d * .8 || L.on !== on) && !hid) POPS.push(['미그', +now.t.toFixed(1), L.beat + '>' + P.beat, L.mode + '>' + P.mode, Math.round(j) + 'm', Math.round(L.r) + '>' + Math.round(now.r) + 'm', L.on === on ? '' : on ? '나타남' : '사라짐', 'white ' + white.toFixed(2)]); if (jm > 8 + L.mV * d * .8 && !hid) POPS.push(['나', +now.t.toFixed(1), L.beat + '>' + P.beat, Math.round(jm) + 'm', 'white ' + white.toFixed(2)]); if (S.white > .5 && L.sw <= .5) POPS.push(['흰 화면', +now.t.toFixed(1), L.beat + '>' + P.beat]); }
  now.sw = S.white; L = now; }; }"""
def run(kind, at='', cap=300, fps=60):
    L = Lab(8130, '?1950', w=844, h=390, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.ready(t=200000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.ev(BOT, KIND[kind]); L.ev(WATCH); L.step(2); L.ev("() => { SCENE.start(); }")
    if at: L.ev(f"() => SCENE.again('{at}')")
    t = 0; last = ''
    while t < cap:
        L.step(30, fps); t += 30 / fps; s = L.ev(INFO)
        if s[0] != last: print(f'  {t:5.1f}s {s[0]:6s} 남은 {s[1]} 내 몸 {s[2]}', flush=True)
        last = s[0]
        if s[3] in ('end', 'coda'): break
    P = L.ev("() => POPS"); print(kind, at, '끝' if s[3] in ('end', 'coda') else '안 끝남', f'{t:.0f}s', 'errs', L.errs[:2]); 
    for p in P: print('   ', *p)
    L.close()
if __name__ == '__main__':
    a = sys.argv; run(a[1], a[2] if len(a) > 2 and a[2] != '-' else '', float(a[3]) if len(a) > 3 else 300)

"""난이도 재기. 사람 흉내(늦은 반응, 흔들리는 손)를 낸 자동 조종으로 여러 번 돌린다. 그리지 않는다"""
import sys, json
from lab2 import *
from play1 import AUTO
HUMAN = """(o) => { const real = SCENE.keys, H = []; let nx = 0, ny = 0, tx = 0, ty = 0, tn = 0, dodge = true, run = -1; Object.assign(AP, o); SCENE.keys = () => { const P = fight.play; if (P.n !== run) { run = P.n; AP.dodge = Math.random() < o.pd; } const k = real(), t = P.time; H.push([performance.now() * 0 + (window.simT = (window.simT || 0) + 1), k.x, k.y, k.fire]); while (H.length > o.lag + 1) H.shift(); const q = H[0]; if (++tn % 24 === 0) { tx = (Math.random() - .5) * 2 * o.noise; ty = (Math.random() - .5) * 2 * o.noise; } nx += (tx - nx) * .12; ny += (ty - ny) * .12; if (SCENE.S.state === 'fly') { k.x = Math.max(-1, Math.min(1, q[1] + nx)); k.y = Math.max(-1, Math.min(1, q[2] + ny)); k.fire = q[3]; } return k; }; }"""
KIND = {'good': dict(lag=6, noise=.10, gain=5, err=.032, pd=1, skill=1), 'mid': dict(lag=13, noise=.22, gain=3.4, err=.045, pd=.75, skill=.8), 'poor': dict(lag=19, noise=.38, gain=2.6, err=.07, pd=.45, skill=.6), 'idle': dict(lag=1, noise=0, gain=0, err=0, pd=0, skill=0)}
def one(kind, n=3, cap=330):
    out = []
    for i in range(n):
        L = Lab(8130, '?1950'); L.ready(t=200000); L.hold(); L.ev(AUTO); L.ev(HUMAN, KIND[kind]); L.ev("() => { renderer.render = () => {}; }"); L.step(2); L.ev("() => { window.LOG = []; const e0 = SCENE.event; const ev = MIG52.go; SCENE.start(); }")
        t = 0; dead = []; last = ''; marks = []
        while t < cap:
            L.step(30, 60); t += .5; s = L.ev("() => { const P = fight.play; return [P.beat, P.armor | 0, fight.me.hp | 0, SCENE.S.state, P.hits, fight.me.fired, P.tries || 0, P.sp | 0, P.n]; }")
            if s[0] != last: marks.append((round(t, 1), s[0], s[1], s[2], s[7])); last = s[0]
            if s[3] == 'end': break
        ds = [m for m in marks if m[1] == 'dead']; res = dict(kind=kind, win=s[3] == 'end', t=round(t), dead=len(ds), marks=marks); out.append(res); print(kind, 'win' if res['win'] else 'NO', f"{t:.0f}s dead {len(ds)}", ' '.join(f"{a}:{b}[{c},{d}{',s'+str(e) if b in('dead',) else ''}]" for a, b, c, d, e in marks), L.errs[:2], flush=True); L.close()
    return out
if __name__ == '__main__':
    for k in sys.argv[1].split(','): one(k, int(sys.argv[2]) if len(sys.argv) > 2 else 3, float(sys.argv[3]) if len(sys.argv) > 3 else 330)

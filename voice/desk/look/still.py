"""연출 설계 문서에 넣을 정지 화면. 기총 카메라에 잡힌 미그(날개 기울임), 미그에서 뒤를 본 무스탕. 저장소에는 넣지 않는다"""
from pose import *
import time
which = sys.argv[1]; big = len(sys.argv) > 2 and sys.argv[2] == 'full'
cfg = dict(V=118, T=[90, 91, 92, 93], x0=0, xt=0, x1=0, y0=0, lift=0, rad=0, z0=0, dir=1, bob=0, beat='gorge', pos=[-2290, 850, -1795], f=[.912, 0, .41], cam=dict(p=[0, 1, 0], q=[100, 1, 0], fov=20))
RIDE = r"""() => { const P = fight.play, me = fight.me, o = fight.foe; window.Q = { me: [0, 0, 0], foe: [110, 4, 0], bm: 0, bf: 0, pm: .03, pf: .03, ym: 0, yf: 0 };
  P.ride = (q, w, dt) => { const s = q === me ? 'me' : 'foe', v = Q[s], b = (q === me ? Q.bm : Q.bf) * PI / 180, y = (q === me ? Q.ym : Q.yf) * PI / 180, pt = q === me ? Q.pm : Q.pf; if (q === me) K.t += dt; const F = norm(add(mul(K.F, Math.cos(y)), mul(K.R, Math.sin(y)))), R = norm(cross(F, UP));
    q.pos = add(K.base, add(mul(K.F, K.V * K.t + v[0]), add([0, v[1], 0], mul(K.R, v[2])))); q.f = F; q.u = q.cu = norm(add(mul(UP, Math.cos(b)), mul(R, Math.sin(b)))); q.nose = norm(add(F, mul(q.u, pt))); q.u = q.cu = flat(q.u, q.nose); q.V = K.V; q.n = 1; q.w = 0; q.stall = 0; q.shake = 0; q.thr = .8; q.ground = groundAt(q.pos[0], q.pos[2]); }; }"""
CAM = r"""c => { K.cam = t => ({ p: c.p, q: c.q, fov: c.fov, up: c.up ? norm(add(UP, mul(K.R, c.up))) : undefined }); }"""
w, h = (1600, 900) if which == 'rear' else (1280, 960)
if not big: w, h = w // 2, h // 2
L = lab(w=w, h=h); L.ev(HIDE); t0 = time.time(); L.ev("() => { SCENE.start(); draw_(false); }"); L.step(int(8.5 * 60), 60); L.ev(JS, cfg); L.ev(RIDE); print('ready', round(time.time() - t0), flush=True)
def shot(name, q, cam, back=0.0, warm=26):
    L.ev("([q, b]) => { Object.assign(Q, q); K.t = b; trails.me = []; trails[fight.foe.slot] = []; }", [q, back]); L.ev(CAM, cam); L.ev("() => draw_(false)"); L.step(warm, 30); L.ev("() => { post.cut(); draw_(true); trails.me = []; trails[fight.foe.slot] = []; }"); L.step(1, 30); L.ev("() => { trails.me = []; trails[fight.foe.slot] = []; }"); L.step(1, 240); p = L.shot(name, 95); print(name, round(time.time() - t0), flush=True); return p
P = []
exec(open(f'/home/claude/work/look/still_{which}.py', encoding='utf-8').read())
print(L.errs[:3]); L.close()

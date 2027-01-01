"""배럴롤로 머리 위를 넘는 장면을 게임 화면으로 찍는다(저장소에는 넣지 않는다)"""
import sys, os, json
os.environ.setdefault('CS_OUT', '/home/claude/work/look/out/')
sys.path.insert(0, '/home/claude/check-six/tools/test/fifty')
from lab2 import *
JS = r"""
(cfg) => {
  const w = fight, P = w.play, me = w.me, o = w.foe, C = cfg;
  P.step = () => {}; P.mind = () => ({ L: UP, thr: 1, fire: false }); P.count = () => {}; P.off = () => false; P.ring = null; P.rev = null; w.fx.length = 0;
  P.beat = C.beat; P.t = 0; me.move = null; me.hp = 100; me.fire = 0;
  const F = norm(C.f), R = cross(F, UP); window.K = { t: 0, F, R, base: C.pos.slice(), V: C.V, cam: null, cfg: C };
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, s5 = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
  /* 무스탕 기준 자리 [앞, 위, 오른쪽]과 굴린 각 */
  window.relOf = t => {
    const T = C.T, a = PI * (s5(T[0], T[1], t) + s5(T[2], T[3], t));      // 0 → π(꼭대기) → 2π
    const x = lerp(C.x0, C.xt, s5(0, T[1] + .15, t)) + (C.x1 - C.xt) * s5(T[2] - .1, T[3] + 1.1, t);
    const wide = C.rad, y = C.lift * (1 - Math.cos(a)) / 2 + C.y0, z = wide * Math.sin(a) * 1.0 + C.z0 * (1 - s5(0, T[0] + .5, t)) ;
    return [[x, y, z], a];
  };
  const mePos = t => add(K.base, mul(K.F, K.V * t));
  const at = t => { const [q, a] = relOf(t); return add(mePos(t), add(mul(K.F, q[0]), add([0, q[1], 0], mul(K.R, q[2])))); };
  P.ride = (q, w_, dt) => {
    if (q === me) { K.t += dt; const t = K.t, b = C.bob * Math.sin(t * 1.3); q.pos = add(mePos(t), [0, 0, 0]); q.f = K.F; q.nose = norm(add(K.F, [0, .035, 0])); q.u = q.cu = norm(add(UP, mul(K.R, b))); q.V = K.V; q.n = 1; q.w = 0; q.stall = 0; q.shake = 0; q.ground = groundAt(q.pos[0], q.pos[2]); return; }
    const t = K.t, h = 1 / 60, p0 = at(t - h), p1 = at(t + h), f = norm(sub(p1, p0)), a = relOf(t)[1], U0 = add(mul(UP, Math.cos(a)), mul(K.R, -Math.sin(a) * C.dir)); q.pos = at(t); q.f = f; q.V = len(sub(p1, p0)) / (2 * h); q.nose = norm(add(f, mul(U0, .05))); q.u = q.cu = flat(U0, q.nose); q.n = 1.6; q.w = 0; q.stall = 0; q.shake = 0; q.ground = groundAt(q.pos[0], q.pos[2]);
  };
  me.rail = { k: 'free' }; o.rail = { k: 'free' };
  SCENE.S.shot = { in: 0, st: 2, t1: 9, cam(dt) { const c = K.cam || C.cam, t = K.t, p = v => add(vis(me).pos || me.pos, add(mul(K.F, v[0]), add([0, v[1], 0], mul(K.R, v[2])))), e = typeof c === 'function' ? c(t) : c, pos = p(e.p), to = p(e.q); const f = norm(sub(to, pos)); view.f = f; view.u = UP; view.fov = e.fov; view.shake = 0; cam.pit = 0; CX = W / 2; CY = H / 2; aimCamera(pos, f, e.up || UP, e.fov, true); return true; } };
  SCENE.S.slow = null; paused = false;
}
"""
HIDE = "() => { const s = document.createElement('style'); s.textContent = 'body > *:not(canvas):not(#view):not(#stage) { }'; document.head.append(s); for (const id of ['pad','ff','hud','cv','hold','orders','order','msg','note','tip','help','top','menu']) if (document.getElementById(id)) document.getElementById(id).style.visibility = 'hidden'; drawHud = () => {}; }"
def lab(gfx='2', w=960, h=540, dpr=1):
    L = Lab(8130, '?1950', w=w, h=h, dpr=dpr, touch=False, ls={'check-six-1950': {'gfx': gfx}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; }"); L.step(2); return L

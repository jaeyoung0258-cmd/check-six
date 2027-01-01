#!/usr/bin/env python3
"""表紙の左右の柱の絵を、ゲームの絵のまま撮る。機体の見た目や、柱の絵の構図を変えた時に走らせる

  python3 tools/pillars.py              임무(左)と맞대결(右)の両方
  python3 tools/pillars.py duty         1つだけ。duty、duel、wide
  python3 tools/pillars.py wide try=-32,-64,27,-16,.5,25     試し撮り。pillar_wide_try.jpg だけを作業用の場所(CS_OUT)に書く。数は cam の roll,f,u,r,mix,fov

出来る物: pillar_duty.webp、pillar_duel.webp(630×1800。携帯と普通の画面) と、_2 の付いた物(1008×2880。細かい画面のパソコン)。pillar_wide.webp(1000×860) は、縦長の画面の맞대결。その後で tools/stamp.py
左は 1950年代の編(?1950)の初めの空を飛ぶ무스탕。左右を裏返してあり、機首が題のある内側を向く。右は南海の上で MiG-29 を追う F-16C
構図は 630×1170 の枠(H0)で決め、その上に TOP、下に残りの空を足してある。携帯の柱はほぼこの枠のまま、タブレットの細長い柱では足した所まで見える。どちらでも機体の横幅は切れない
要る物は試験と同じ(tools/test/README.md)"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, 'tools', 'test'))
from hands import *
import io
from PIL import Image, ImageOps
W_, H_, DPR, H0, TOP = 630, 1800, 1.6, 1170, 250
# 左。q = [機首から見た方位, 仰ぎ, 隔たり m, 枠の中の横と縦のずれ(割合), 枠の画角, 傾き, 枠の横÷縦, 画面の画角, カメラの向く先の高さ(画面の割合)]
widen = lambda fov, h=H_, h0=H0: math.degrees(2 * math.atan(math.tan(math.radians(fov / 2)) * h / h0))
DUTY = [-24, -5, 31, .02, .14, 40, 9, W_ / H0, widen(40), (TOP + H0 / 2) / H_]
DUTY_JS = """q => { const a0 = aimCamera; aimCamera = function (p, f, u, fov, shift) { if (!fight || !fight.me) return a0(p, f, u, fov, shift);
  const at = vis(fight.me).pos || fight.me.pos, n = norm([fight.me.f[0], 0, fight.me.f[2]]), r = norm(cross(n, UP)), az = q[0] * PI / 180, el = q[1] * PI / 180, pos = add(at, mul(add(add(mul(n, Math.cos(az) * Math.cos(el)), mul(r, Math.sin(az) * Math.cos(el))), [0, Math.sin(el), 0]), q[2])), F = norm(sub(at, pos)), R = norm(cross(F, UP)), U = cross(R, F), tan = Math.tan(q[5] * PI / 360), G = norm(sub(add(at, add(mul(R, -q[3] * 2 * tan * q[2] * q[7]), mul(U, -q[4] * 2 * tan * q[2]))), pos));
  CX = W / 2; CY = H * q[9]; view.f = G; view.u = spin(UP, G, q[6] * PI / 180); return a0(pos, G, view.u, q[8], true); };
  const s = document.createElement('style'); s.textContent = '#ff,#ffHome,#ffList,#hud,#top,#cover,#pad{display:none!important}'; document.head.append(s); post.cut(); }"""
# 右。同じ円(半径 R、中心は at から phi の向き)の上を、s m だけ離れて2機が飛ぶ。az 初めの向き  aoa 迎え角  mist 翼の上の雲  trail 翼の先の筋の長さ  cam 手前の機体から見たカメラの場所と、目の向く先(mix 0 手前、1 奥)
DUEL = {'at': [-1500, 2600, 4000], 'az': 350, 'phi': 60, 'R': 300, 'me': {'id': 'f16c', 's': 0, 'aoa': .17, 'mist': .5, 'trail': 70}, 'foe': {'id': 'mig29', 's': 62, 'aoa': .25, 'mist': .9, 'trail': 190}, 'cam': {'f': -64, 'u': 27, 'r': -16, 'mix': .5, 'fov': widen(36), 'roll': 10, 'cy': (TOP + .345 * H0) / H_}}
# 縦長の画面の맞대결。同じ2機を、傾けて横に並べる。右下に字が載る
TRY = next((a[4:] for a in sys.argv[1:] if a.startswith('try=')), ''); q_ = [float(x) for x in (TRY or '-32,-64,27,-16,.5,25').split(',')]
WIDE = {**DUEL, 'cam': {'roll': q_[0], 'f': q_[1], 'u': q_[2], 'r': q_[3], 'mix': q_[4], 'fov': q_[5], 'cy': .40}}
DUEL_JS = """async q => { const st = document.createElement('style'); st.textContent = '#cover,#top,#hud,#poster,#pad,#swipe,#mist{display:none!important}'; document.head.append(st); FRONT.draw = () => {}; const M = MAPS[0]; WX.set(M.wx); setHour(M.hour); FRONT.EXP = EXPO[M.hour]; FRONT.S.sun = 1; FRONT.S.haze = null; await Promise.all([board('me', q.me.id), board('foe', q.foe.id)]); FRONT.hide();
  const az = q.az * PI / 180, ph = q.phi * PI / 180, T0 = [Math.sin(az), 0, -Math.cos(az)], U0 = flat(UP, T0), N0 = add(mul(U0, Math.cos(ph)), mul(cross(T0, U0), Math.sin(ph))), R = q.R, G = 7, P = s => add(q.at, mul(add(mul(T0, Math.sin(s / R)), mul(N0, 1 - Math.cos(s / R))), R)), T = s => norm(add(mul(T0, Math.cos(s / R)), mul(N0, Math.sin(s / R)))), N = s => norm(add(mul(T0, -Math.sin(s / R)), mul(N0, Math.cos(s / R)))), lift = (s, f) => flat(norm(add(mul(N(s), G), UP)), f);
  const place = (side, e) => { const c = craft[side], v = seen[side] ||= {}, f = T(e.s), u0 = lift(e.s, f), n = norm(add(mul(f, Math.cos(e.aoa)), mul(u0, Math.sin(e.aoa)))), u = flat(u0, n), r = cross(n, u), p = P(e.s); setSeat(c, false); Object.assign(v, { pos: p, n, u, r, k: 1, thr: 1 }); c.root.visible = true; c.root.scale.setScalar(1); c.root.position.fromArray(p); orient(c.root, n, u, r); c.surfaces(.72, .2, 0, .1); stores(side, LOADOUT[c.id]?.n); return { p, f, u0, r0: cross(f, u0) }; };
  const trail = (v, e, tip) => { for (const s of [-1, 1]) { let a = add(v.pos, add(mul(v.n, tip[0]), add(mul(v.u, tip[1]), mul(v.r, s * tip[2])))); for (let i = 1; i <= 60; i++) { const ds = i / 60 * e.trail, f = T(e.s - ds), li = lift(e.s - ds, f), b = add(add(add(P(e.s - ds), mul(cross(f, li), s * tip[2])), mul(li, tip[1])), mul(f, tip[0])), z = dot(sub(b, view.pos), view.fwd); if (z > 2) fx.streak(a, b, Math.max(.06 + ds / 420, z * pxSize() * 1.6), 2, [1, .98, .95], .8 * (1 - i / 60) ** 1.1); a = b; } } };
  FRONT.draw = dt => { if (craft.me?.id !== q.me.id || craft.foe?.id !== q.foe.id) return; for (const s in craft) if (craft[s]) craft[s].root.visible = false; const A = place('me', q.me), B = place('foe', q.foe), C = q.cam, eye = add(add(add(A.p, mul(A.f, C.f)), mul(A.u0, C.u)), mul(A.r0, C.r)), F = norm(sub(add(mul(A.p, 1 - C.mix), mul(B.p, C.mix)), eye)), up = spin(flat(UP, F), F, C.roll * PI / 180); CX = W / 2; CY = H * C.cy; view.f = F; view.u = up; view.fov = C.fov; view.shake = 0; cam.pit = 0; aimCamera(eye, F, up, C.fov, true); world.update(camera, dt);
    const m = mul(add(A.p, B.p), .5), E = air.sunAt(m[1]), d = norm(add(mul([SUN.x, SUN.y, SUN.z], .5), add(mul(view.r, -.55), add(mul(view.up, .55), mul(view.fwd, -.55))))); light(m); sunLight.color.setRGB(E[0] * 1.1, E[1] * 1.07, E[2] * 1.01); sunLight.target.position.fromArray(m); sunLight.position.set(m[0] + d[0] * 40, m[1] + d[1] * 40, m[2] + d[2] * 40);      // 照らす向きは、日と、カメラの左肩の上からの光の間
    post.hole.w = 0; fx.begin(); fx.px.value = pxSize(); fx.eye = view.pos; fx.fwd = view.fwd; WX.draw(); for (const [side, e] of [['me', q.me], ['foe', q.foe]]) { const o = { type: e.id, p: AIRCRAFT[e.id] }; jets(o, seen[side], 1); burn.mist(o, seen[side], e.mist); trail(seen[side], e, LOOK[e.id].tip); } moveBits(dt, fx); fx.end(); }; post.cut(); dirty = true; }"""
def save(im, name):      # 左は大半が空と雲のなだらかな色なので、縞が出ないように質を上げる
    if TRY: im.save(f'{OUT}pillar_{name}_try.jpg', quality=88); return
    for w, tail, q in ((1000, '', 76),) if name == 'wide' else ((630, '', 90), (1008, '_2', 88)) if name == 'duty' else ((630, '', 76), (1008, '_2', 74)): f = f'{ROOT}/pillar_{name}{tail}.webp'; im.resize((w, round(w * im.height / im.width)), Image.LANCZOS).save(f, 'WEBP', quality=q, method=6); print(os.path.basename(f), os.path.getsize(f) // 1024, 'KB')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS); U = here(); errs = []; ALL = ('duty', 'duel', 'wide')
    for name in [a for a in sys.argv[1:] if a in ALL] or ALL:
        size, dpr = ((1000, 860), 1) if name == 'wide' else ((W_, H_), 1 if TRY else DPR); c = b.new_context(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=dpr, locale='ko-KR', timezone_id='Asia/Seoul'); c.add_init_script("for (const k of ['check-six-1950', 'dogfight-prefs']) localStorage.setItem(k, JSON.stringify({ v: 2, gfx: 2 }));"); g = c.new_page(); watch(g, errs)
        if name == 'duty': g.goto(U + '?1950', wait_until='domcontentloaded'); g.wait_for_function("document.body.classList.contains('ready') && typeof SCENE === 'object' && SCENE.S.state === 'cover' && !!fight", timeout=300000); g.evaluate(DUTY_JS, DUTY)
        else: g.goto(U, wait_until='domcontentloaded'); g.wait_for_function(READY, timeout=300000); g.evaluate('FRONT.S.hold = FRONT.END; 0'); g.evaluate(DUEL_JS, WIDE if name == 'wide' else DUEL)
        # 雲は何コマか重ねて細かくなるので、描いた枚数で待つ
        g.evaluate("(() => { let n = 0; const f = () => { n++; window.drawn_ = n; dirty = true; requestAnimationFrame(f); }; requestAnimationFrame(f); })()"); g.wait_for_function('window.drawn_ > 24', timeout=600000); im = Image.open(io.BytesIO(g.screenshot(type='png'))).convert('RGB'); save(ImageOps.mirror(im) if name == 'duty' else im, name); note(name, im.size); c.close()
    b.close()
done(errs)

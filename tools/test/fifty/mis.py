"""임무를 저절로 날려 본다. 환경 변수 PORT=문 번호(나란히 돌릴 때), FROM=초 그때부터 찍기, KILL=초 그때부터 상대를 저절로 떨어뜨리기(뒤의 장면만 볼 때)
  python3 mis.py 번호 [구간] [솜씨] [초] [찍는 간격 | 0] [gfx] [배율] [줄 번호] [이름]
 솜씨: good mid poor idle(아무것도 안 함). 간격이 0 이면 그리지 않고 빨리 돌린다"""
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
KIND = {'poor': dict(lag=.62, pd=.55, pr=.25, pm=.5, err=1.5), 'mid': dict(lag=.45, pd=.80, pr=.5, pm=.6, err=1.2), 'good': dict(lag=.32, pd=.95, pr=.85, pm=.75, err=1.0), 'idle': dict(lag=9, pd=0, pr=0, pm=0, err=0, idle=1)}
BOT = """(o) => { window.BOT = Object.assign({ t: 0, plan: null, flick: null, ring: null, moves: 0, flicks: 0, seenB: {}, pressed: [] }, o); const real = SCENE.keys, B = BOT;
 SCENE.keys = () => { const k = real(), w = fight, P = w.play, me = w.me, e = w.foe, S = GRIP.S; if (!WAR.S.on || CODA.S.on || WAR.S.state !== 'fly') return k; const dt = WAR.S.dt || 1/60; B.t += dt;
  for (const id in WAR.S.btn) { const b = WAR.S.btn[id]; if (b.hidden) { delete B.seenB[id]; continue; } B.seenB[id] ||= B.t; if (!B.idle && (id === 'drop' ? b.classList.contains('hot') && Math.random() < .3 : B.t - B.seenB[id] > 1.1)) { delete B.seenB[id]; B.pressed.push([id, +P.T.toFixed(1)]); WAR.press(id); } }
  if (P.hold || WAR.S.shot || B.idle) return k; k.quick = 10; k.x = k.y = 0; k.fire = false; const off = P.off(e), rel = WAR.rel(me, e), front = !off && rel[0] > 20; if (!S.chase) { B.off = (B.off || 0) + dt; if (B.off > B.lag * 2.5) GRIP.follow(2); } else B.off = 0; k.help = GRIP.following() ? 1 : 0;
  if (P.ring && P.ring !== B.ring) { B.ring = P.ring; const T = P.ring.T, react = B.lag * (.8 + .6 * Math.random()), wait = Math.max(react, Math.min(T - .75, T - .62 - Math.random() * .25)); B.plan = Math.random() < B.pd ? { at: B.t + wait, how: Math.random() < B.pm ? 'move' : 'flick' } : null; }
  if (B.plan && B.t >= B.plan.at) { const q = B.plan; B.plan = null; if (q.how === 'move' && !me.move) { const R = { far: 'break', fast: 'barrel', near: 'scissors' }, good = R[P.shape] || 'break', L = ['break', 'barrel', 'scissors', 'spiral', 'hiyo', 'splits'], id = Math.random() < B.pr ? good : L[Math.random() * L.length | 0]; B.moves++; doMove(id); } else { B.flicks++; B.flick = { t: 0, s: Math.random() < .5 ? -1 : 1, T: .75 + .25 * Math.random() }; } }
  if (B.flick) { const q = B.flick; q.t += dt; if (q.t > q.T) B.flick = null; else { k.x = q.s; k.y = .45; k.help = 0; } }
  if (front && !me.move && !B.flick) { const s = aimAt(me, e, 0), g8 = me.p.sight.gate / s.r + .003; k.fire = P.cam ? s.r < 330 && s.off < .09 : s.r < me.p.sight.v && s.err < g8 * B.err; } if (P.cam) { P.trig = k.fire; k.fire = false; } return k; }; }"""
INFO = "() => { const w = fight, P = w.play, S = WAR.S; return { on: S.on, n: S.n, st: SCENE.S.state, ws: S.state, coda: CODA.S.on ? CODA.id : '', T: +(P.T || 0).toFixed(1), t: +(P.t || 0).toFixed(1), k: P.kills, m: P.mine, hp: w.me.hp | 0, h: Math.round(w.me.pos[1] - (w.me.ground || 0)), V: Math.round(w.me.V), at: [w.me.pos[0] | 0, w.me.pos[2] | 0], foe: w.foe.alive && !w.foe.sunk ? [w.foe.slot, Math.round(len(sub(w.foe.pos, w.me.pos)))] : 0, md: P.h ? P.h.mode : '', live: w.them.filter(o => o.alive && !o.sunk).length, us: w.us.filter(o => o.alive && !o.sunk).length, same: S.same, n_: +w.me.n.toFixed(1), i: TOUR.S.i, run: !!P.run, lost: w.us.filter(o => !o.alive && o.why).map(o => o.slot + ':' + o.why + ':' + (o.hitBy?.by?.slot || '') + ':' + (o.hitBy?.how || '')).join() }; }"
if __name__ == "__main__":
    a = sys.argv; no = int(a[1]); part = int(a[2]) if len(a) > 2 else 0; kind = a[3] if len(a) > 3 else 'mid'; cap = float(a[4]) if len(a) > 4 else 240; every = float(a[5]) if len(a) > 5 else 0; gfx = a[6] if len(a) > 6 else '1'; dpr = float(a[7]) if len(a) > 7 else 1; line = int(a[8]) if len(a) > 8 else 0; name = a[9] if len(a) > 9 else f'm{no}_{part}'
    L = Lab(int(os.environ.get('PORT', 8130)), '?1950', w=844, h=390, dpr=dpr, ios=True, ls={'check-six-1950': {'gfx': gfx}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }"); L.ev(BOT, KIND[kind]); L.step(2); t0 = time.time(); L.ev("([n, i, p]) => TOUR.start(n, i, p)", [no, line, part]); print('준비', round(time.time() - t0, 1), 's', L.errs[:3], flush=True)
    t = 0; P = []; last = None; nxt = .6; log = 0
    while t < cap:
        L.step(15, 60); t += .25; L.ev("() => { const e = document.getElementById('dkGo'); if (e && e.offsetParent && (DESK.S.id !== 'r' || " + ('true' if os.environ.get('ALL') else 'false') + ") && DESK.S.u > 2.2 && !DESK.S.go) e.click(); }"); s = L.ev(INFO); key = (s['n'], s['coda'], s['same'], s['on'], s['i'])
        if key != last or t >= log: print(f"{t:6.1f}", json.dumps(s, ensure_ascii=False).replace('"', ''), flush=True); last = key; log = t + 10
        if os.environ.get('KILL') and t >= float(os.environ['KILL']) and int(t * 4) % 6 == 0: L.ev("() => { const P = fight.play; if (WAR.S.on && P.prowl) for (const o of fight.them) if (o.alive && !o.sunk && !o.rail) { o.guard = 1; o.hp = 0; o.why = 'fire'; } }")
        if every and t >= nxt: L.ev("() => draw_(true)"); L.step(3, 120); P.append(L.shot(f'{name}_{len(P):02d}', 86)) if t >= float(os.environ.get('FROM', 0)) else None; L.ev("() => draw_(false)"); nxt = t + every
        if s['st'] == 'end' or not s['on'] and not s['coda'] and s['st'] == 'tour' and t > 3: break
        if L.errs: print('ERR', L.errs[:3], flush=True); break
        if s['coda'] == 'brr' and not os.environ.get('ALL'): cap = min(cap, t + 5)      # 결과가 나오면 거기까지
    print('끝', t, L.ev("() => [BOT.moves, BOT.flicks, BOT.pressed]"), L.errs[:4], [l for l in L.logs if 'rror' in l or 'warn' in l][:4]); 
    if P: sheet(P, L.out + f'{name}.jpg', cols=3, w=600); print(len(P), '장')
    L.close()

"""2편(?1975) 임무를 저절로 날려 보고 찍는다
  python3 tools/test/part2.py [구간] [솜씨] [초] [찍는 간격 | 0] [배율]
 솜씨: good mid poor idle(아무것도 안 함) early(콧노래가 끊기면 바로 꺾음). 간격 0 이면 그리지 않고 빨리 돌린다
 환경 변수 SKIP=초 거기까지는 그리지 않고 계산만 해서 건너뛰기, KG=남길 기름, FROM=초 그때부터 찍기, KILL=초 그때부터 상대를 저절로 떨어뜨리기, CS_OUT 그림을 둘 곳, GFX 화질(0 낮음, 1 보통), TAP=1 표지의 단추를 손가락으로 눌러서 시작하기, DIE=초 그때 내가 떨어지게 하기(다시 하기를 보려고), LOOP=1 표지로 돌아올 때까지"""
import json, os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fifty')); os.environ.setdefault('CS_OUT', '/tmp/part2/')
from lab2 import Lab, sheet
from mis import INFO, KIND
KIND = {**KIND, 'early': dict(lag=.32, pd=.9, pr=.7, pm=.7, err=1.0, soon=1), 'idle': {**KIND['mid'], 'idle': 1}, 'dove': {**KIND['mid'], 'dove': 1}}      # idle 손을 놓고 있다  dove 쫓아는 가는데 한 발도 안 쏜다
BOT = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'part2_bot.js'), encoding='utf8').read()
MORE = "() => ({ sing: HUMMER.on ? 1 : 0, cuts: LOOKOUT.S.cuts, early: LOOKOUT.S.early, th: LOOKOUT.S.st, kg: BINGO.S.kg | 0, fox: JETS.S.foxes, hit: JETS.S.hits, msl: fight?.me.msl?.n, lock: fight?.me.msl?.on ? 1 : 0, cue: cue.ok, say: COMM.S.cur?.s || '', card: !!document.getElementById('rp75'), goal: COMM.S.goal ? COMM.S.goal.s + ' ' + (COMM.S.goal.n ?? '') : '' })"
def lab(dpr=1, **k): return Lab(8130, '?1975', w=844, h=390, dpr=dpr, ios=True, ls={'check-six-1975': {'gfx': os.environ.get('GFX', '1')}}, **k)
DRAW = "() => { { const d = post.draw; window.DRAW = true; post.draw = (...a) => DRAW ? d.apply(post, a) : undefined; window.draw_ = on => { window.DRAW = on; }; } }"
if __name__ == '__main__':
    a = sys.argv; part = int(a[1]) if len(a) > 1 else 0; kind = a[2] if len(a) > 2 else 'mid'; cap = float(a[3]) if len(a) > 3 else 200; every = float(a[4]) if len(a) > 4 else 0; dpr = float(a[5]) if len(a) > 5 else 1
    L = lab(dpr); L.g.set_default_timeout(400000); L.ready(t=300000); L.ev("() => new Promise(r => { const t = setInterval(() => { if (SCENE.S.state === 'cover' && WAR.S.on && !SCENE.S.dark) { clearInterval(t); r(); } }, 200); })"); L.hold(); L.ev("() => addEventListener('error', e => { window.STACK = (e.error?.stack || '').slice(0, 900); })"); L.ev(DRAW); L.ev(BOT, KIND[kind]); L.step(2); L.ev("() => draw_(false)"); t0 = time.time(); (L.g.locator('#ffList button').nth(int(os.environ.get('MIS', 101)) - 101).tap(timeout=60000), L.g.wait_for_function('() => TOUR.S.on', timeout=60000)) if os.environ.get('TAP') else L.ev("([m, p]) => TOUR.start(m, TOUR2.flyAt(m), p)", [int(os.environ.get('MIS', 101)), part]); print('준비', round(time.time() - t0, 1), 's', L.errs[:3], flush=True)
    if os.environ.get('SKIP'):
        from part2_stat import FAST
        L.ev('() => { window.sees_ = WAR.VIEW.sees; }'); L.ev(FAST); L.step(2)
        for _ in range(int(os.environ['SKIP'])): L.ev('() => fast_(60)')
        L.ev('k => { WAR.VIEW.sees = sees_; if (k) BINGO.S.kg = k; }', int(os.environ.get('KG', 0))); print('건너뜀', L.ev('() => [fight.play.T | 0, fight.them.filter(o => o.alive).length, fight.me.hp | 0, BINGO.S.kg | 0]'), flush=True)
    t = 0; P = []; last = None; nxt = .6; log = 0
    while t < cap:
        L.step(15, 60); t += .25; s = {**L.ev(INFO), **L.ev(MORE)}; key = (s['n'], s['same'], s['on'], s['say'], s['cuts'], s['fox'], s['k'])
        if key != last or t >= log: print(f"{t:6.1f}", json.dumps({k: s[k] for k in ('n', 'same', 't', 'k', 'm', 'hp', 'h', 'V', 'foe', 'md', 'live', 'sing', 'cuts', 'early', 'th', 'kg', 'fox', 'hit', 'msl', 'lock', 'cue', 'goal', 'say')}, ensure_ascii=False).replace('"', ''), flush=True); last = key; log = t + 10
        if os.environ.get('KILL') and t >= float(os.environ['KILL']) and int(t * 4) % 6 == 0: L.ev("() => { const P = fight.play; if (WAR.S.on && !P.peace) { const o = fight.them.find(o => o.alive && !o.sunk && !o.rail); if (o) { o.hp = 0; o.why = 'fire'; o.hitBy = { by: fight.me, how: 'gun', t: fight.t }; } } }")
        if os.environ.get('DIE') and t >= float(os.environ['DIE']): os.environ['DIE'] = ''; L.ev("() => { const me = fight.me; me.hp = 0; me.why = 'fire'; me.hitBy = { by: fight.them.find(o => o.alive) }; me.alive = false; }")
        if every and t >= nxt: L.ev("() => draw_(true)"); L.step(3, 120); P.append(L.shot(f'p{part}_{len(P):02d}', 86)) if t >= float(os.environ.get('FROM', 0)) else None; L.ev("() => draw_(false)"); nxt = t + every
        if s['card'] and not os.environ.get('LOOP'): cap = min(cap, t + 4)
        if s['card'] and os.environ.get('LOOP'): L.ev("() => { window.CARD_ = (window.CARD_ || 0) + 1; }"); (L.g.locator('#rp75 button').tap(timeout=60000) if L.ev('() => CARD_') == 16 else None)
        if os.environ.get('LOOP') and L.ev("() => !ffFact.hidden && !ffFact.classList.contains('off')"): L.g.wait_for_timeout(1100); L.g.touchscreen.tap(420, 300); L.g.wait_for_timeout(900)
        if os.environ.get('LOOP') and s['st'] == 'cover' and t > 9: print('표지로 돌아옴', t); break
        if L.errs: print('ERR', L.errs[:3], flush=True); break
    print(L.ev('() => window.STACK || ""')); print('끝', t, L.ev("() => [BOT.moves, BOT.flicks, BOT.pressed, BOT.foxes]"), L.errs[:4], [l for l in L.logs if 'rror' in l or 'warn' in l][:6])
    if P: sheet(P, L.out + f'p{part}.jpg', cols=3, w=600); print(len(P), '장')
    L.close()

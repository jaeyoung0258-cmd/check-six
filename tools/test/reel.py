"""戦いの後の「내 기동」(reel.js)を、カットごとに撮って1枚に並べる。カメラの割り方や文字、機動を直したら見る
  python3 reel.py [f86:mig15] [pick=0,1] [size=874x402] [lang=ko-KR] [seed=7] [hour=]
  戦いは画面なしで早送りし、決まった順に機動を押す。撮る機動は pick の番号(点の高い順)。画像は reel_<機体>_<番号>.jpg"""
from pad import *
PLAN = [[14, 'boom'], [34, 'barrel'], [44, 'immel'], [52, 'hiyo'], [62, 'splits'], [74, 'scissors'], [84, 'spiral'], [96, 'break'], [104, 'loyo'], [112, 'extend']]
RUN = """o => { const w = fight, L = o.plan.slice(), said = []; paused = true; let n = 0; while (w.t < 120 && !w.over && n++ < 120 * 121) { const me = w.me, foe = w.foe, up = L[0]?.[1] === 'boom' && w.t >= L[0][0] - 3;      // 급강하 は相手より高くないと始まらない。3秒前に上へ置いて、それまでは自分の手でゆるく上がる
    if (up && !w.up_) { w.up_ = 1; me.pos[1] += Math.max(0, boomLack(me, foe)) + 120; me.V = Math.max(me.V, me.best.vs * .9); }
    if (L.length && w.t >= L[0][0] && !me.move && w.hot) { const q = L.shift(), r = startMove(w, me, foe, q[1], { x: 0, y: 0 }); said.push(q[1] + (r.ok ? '' : '(' + r.no + ')')); if (!r.ok && q[2] !== 0) L.unshift([w.t + 1, q[1], 0]); }
    stepFight(w, pilot(me, foe, { x: 0, y: up ? (me.f[1] < .2 ? .5 : -.1) : 0, help: 1, quick: 2.4, fire: false }, 'auto', STEP, w), STEP); w.fx.length = 0; me.hp = Math.max(me.hp, 60); foe.hp = Math.max(foe.hp, 60); }
  w.foe.hp = 0; w.foe.why = 'fire'; paused = false; return said.join(' '); }"""
pos, o = args(pick='0', size='874x402', lang='ko-KR', seed=7, hour=''); pair = pos[0] if pos else 'f86:mig15'; w, h = size(o['size'])
with Pad(w, h, touch=w < 1000 or h > 800, draw=True, lang=o['lang']) as p:
    ev = p.ev; o['hour'] and ev(f"(() => {{ prefs.hour = '{o['hour']}'; setHour('{o['hour']}'); }})()"); p.start(pair, arms=False, seed=o['seed'], keep=False); print('누른 기동', ev(RUN, dict(plan=PLAN))); p.until("mode === 'end'", 180000); p.wait(2500)
    print('다시 볼 기동', ev("REEL.S.list.map(q => `${q.id} ${q.t0.toFixed(0)}~${q.t1.toFixed(0)}초`).join(', ')")); ok(ev("!$('reel').hidden"), '결과 화면에 다시 보기 버튼이 있음'); ev('REEL.open(0)'); p.until("mode === 'reel'"); p.wait(1500)
    for n in (int(v) for v in o['pick'].split(',')):
        ev(f'REEL.go({n})'); p.wait(800); cuts, I = ev('REEL.S.cuts.map(c => [c.kind, c.at, c.dur])'), []; print(n, ' '.join(f'{k}({d:.1f}초)' for k, _, d in cuts))
        for i, (kind, at, dur) in enumerate(cuts):
            for u in ((.35, 1.2) if kind == 'whole' else (.75,) if kind == 'wide' else (.55,)): ev(f'REEL.S.t = {at + dur * u}; REEL.S.k = Math.min(REEL.S.k, {i}); 0'); p.wait(1700 if w < 1000 else 2600); I.append(p.g.screenshot(type='jpeg', quality=84))
        print('그림', sheet(I, f"{OUT}reel_{pair.split(':')[0]}_{n}.jpg", cols=2 if w > h else 4, wide=1500))
    sys.exit(result(p.errs))

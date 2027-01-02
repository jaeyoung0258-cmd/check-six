"""한 구간을 여러 번 처음부터 해 보고, 첫 도전에서 몇 번 넘어가는지와 걸린 시간을 센다. 난이도를 고치기 전과 뒤를 견줄 때
  python3 tries.py '{"at": [3, 1, 1], "times": 6, "kind": "mid", "port": 8180, "cap": 260}'
    at [임무, 줄, 구간]   times 몇 번   kind 솜씨(mis.py 와 같음)   cap 한 번의 최대 초   js 시작하기 전에 돌릴 것   trace 초 그 간격으로 표적과 거리를 적는다
    on 1 이면 그 줄의 남은 구간까지 이어서 한다   rounds 발 탄을 이만큼만 싣고 나간다(0 은 그대로). 다 쓴 때와 요기에게 넘긴 때를 적는다
  끝에 구간마다 입은 손상의 합과 맞은 번 수, 제일 낮았던 기체를 적는다"""
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import *; import mis
q = {"at": [3, 1, 1], "times": 6, "kind": "mid", "port": 8180, "cap": 260, "js": None, "trace": 0, "on": 0, "rounds": 0, **json.loads(sys.argv[1])}
L = Lab(q['port'], '?1950&test', w=844, h=390, dpr=1, ios=True, ls={'check-six-1950': {'gfx': '1'}}); L.g.set_default_timeout(600000); L.ready(t=600000); L.hold()
L.ev("() => { post.draw = () => {}; }"); L.ev(mis.BOT, mis.KIND[q['kind']])
L.ev("""() => { window.T_ = { bad: '', kills: [], hit: 0 }; const cf = COMM.fail; COMM.fail = (s, ...a) => { T_.bad = T_.bad || s; return cf(s, ...a); }; }""")
# 손상과 탄은 한 걸음마다 적는다. 탄은 싸움이 시작될 때 한 번만 줄인다
L.ev("""(cap) => { let w0 = null, h0 = 100, g0 = null, a0 = 0; const st = COMM.step; COMM.step = dt => { st(dt); const w = fight, P = w?.play, S = WAR.S; if (!S.on || !P || !T_.W) return; const me = w.me; if (w !== w0) { w0 = w; h0 = me.hp; a0 = 0; w.cut_ = 0; }
  if (cap && !w.cut_ && !P.mute && P.run) { w.cut_ = 1; const all = me.guns.reduce((s, q) => s + q.g.rounds, 0); for (const G of me.guns) G.ammo = Math.min(G.ammo, Math.ceil(cap * G.g.rounds / all)); me.ammo = me.guns.reduce((s, q) => s + q.ammo, 0); a0 = me.ammo; }
  let Q = T_.W[T_.W.length - 1]; if (!Q || Q.n !== S.n) T_.W.push(Q = { n: S.n, d: 0, k: 0, lo: 100 }); const g = h0 - me.hp; if (g > .01 && g < 90 && !S.dead) { Q.d += g; Q.k++; } h0 = me.hp; Q.lo = Math.min(Q.lo, h0);
  if (me.ammo > a0 + 5 && a0) T_.E.push(Math.round(P.T) + '초 탄이 늘었다'); if (!me.ammo && a0) T_.E.push(Math.round(P.T) + '초 탄 없음'); a0 = me.ammo; if (P.give && P.give !== g0) T_.E.push(Math.round(P.T) + '초 넘김'); g0 = P.give; }; }""", q['rounds'])
if q['js']: L.ev(q['js'])
n, i, p = q['at']; ok = 0; R = []
for k in range(q['times']):
    L.ev("() => { T_.bad = ''; T_.kills = []; T_.k = 0; T_.W = []; T_.E = []; }"); L.step(2); L.ev("([n, i, p]) => { CODA.stop(); TOUR.start(n, i, p); }", q['at']); L.g.wait_for_function("() => fight && WAR.S.on && fight.play.run"); t = 0; end = '시간'; s = None
    while t < q['cap']:
        L.step(15, 60); t += .25; s = L.ev("() => { const w = fight, P = w?.play; if (P && P.kills > T_.k) { T_.k = P.kills; T_.kills.push([+P.t.toFixed(0), P.mine]); } return { i: TOUR.S.i, n: WAR.S.n, on: WAR.S.on, hp: w?.me?.hp | 0, dead: !!WAR.S.dead, bad: T_.bad, same: WAR.S.same, left: COMM.S.goal?.left | 0, K: T_.kills }; }")
        if q['trace'] and abs(t / q['trace'] - round(t / q['trace'])) < .01: print('  ', round(t), L.ev("() => { const w = fight, P = w.play, e = w.foe, me = w.me, r = e && WAR.rel(me, e); return [e?.slot, e?.alive && !e.sunk ? e.hp | 0 : 'x', r ? Math.round(r[3] ?? len(sub(e.pos, me.pos))) : 0, r ? Math.round(r[0]) : 0, P.h ? P.h.mode + ' ' + P.h.o.slot : '-', me.hp | 0, Math.round(me.V), COMM.S.goal?.left | 0, GRIP.S.chase, me.move?.id || '', w.them.filter(o => o.alive && !o.sunk).map(o => o.slot + ':' + Math.round(len(sub(o.pos, me.pos)))).join(' ')].join(' | '); }"), flush=True)
        if L.errs: end = '오류 ' + str(L.errs[0])[:1500]; L.errs.clear(); break
        if s['bad'] or s['dead']: end = '실패 ' + (s['bad'] or '떨어짐'); break
        if s['i'] != i or s['n'] > p and not q['on']: end = '넘어감'; ok += 1; break
    R.append(t); print(k + 1, end, round(t), '초', 'hp', s['hp'], '남은', s['left'], '격추', s['K'], '|', ', '.join(f"{w['n']}구간 손상 {w['d']:.0f}({w['k']}번) 최저 {w['lo']:.0f}" for w in L.ev("() => T_.W")), *L.ev("() => T_.E"), flush=True)
print(q['at'], q['kind'], f"{ok}/{q['times']}", '평균', round(sum(R) / len(R)), '초'); L.close()

"""2편 임무 3(배를 쫓는 밤)의 싸움을 그리지 않고 빨리 돌려, 로켓 한 통마다 몇 발이 맞고 몇 초에 가라앉는지 잰다
  python3 tools/test/part2_sea.py [솜씨] [초] [몇 번] [자세히]
 환경 변수 FULL=1 조명탄을 켜기 전 어두운 데부터, BOT_='{"far":1000}' 조종사의 값 바꾸기, PRE='처음에 돌릴 JS'"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from part2 import lab, KIND, BOT
from part2_stat import FAST, LOOK
REC = """() => { window.SEA = {}; window.note_ = () => { const w = fight, P = w.play, me = w.me, s = SEA, B = w.boats; if (!B) return; if (s.w !== w) Object.assign(s, { w, v: [], k: [], h: [], hp: 100, n: 0, tl: [], g: 0 }); s.n++;
  if (me.firing) s.g++; if (me.hp < s.hp - 2) { s.h.push([Math.round(P.T), Math.round(s.hp - me.hp)]); s.hp = me.hp; }
  for (const v of SQUID.X.L) if (!v.rec_) { v.rec_ = 1; const t = v.aim; s.v.push({ T: +P.T.toFixed(1), b: B.indexOf(t), r: Math.round(len(sub(t.pos, me.pos))), v }); }
  for (const o of B) if (!o.alive && !o.k_) { o.k_ = 1; s.k.push([+P.T.toFixed(1), B.indexOf(o), o.hitBy?.how || o.why, o.vols.size, o.gun_]); }
  if (s.n % 60 === 0) { const e = w.foe, q = bearOn(w, me, e); s.tl.push([Math.round(P.T), B.indexOf(e), Math.round(q.r), q.K ? +q.fit.toFixed(2) : '-', +q.off.toFixed(2), Math.round(me.V), Math.round(me.pos[1]), me.run ? me.run.phase || '' : '', +e.fear?.toFixed(2), +e.V.toFixed(1), B.map(o => Math.round(o.hp) + (o.fire ? '*' : '')).join('/'), Math.round(me.hp), me.firing ? 'gun' : '', COMM.S.cur?.s || '']); } }; }"""
if __name__ == '__main__':
    a = sys.argv; kind = a[1] if len(a) > 1 else 'mid'; cap = float(a[2]) if len(a) > 2 else 300; n = int(a[3]) if len(a) > 3 else 1; deep = len(a) > 4
    L = lab(); L.g.set_default_timeout(400000); L.ready(t=300000); L.ev("() => new Promise(r => { const t = setInterval(() => { if (SCENE.S.state === 'cover' && WAR.S.on && !SCENE.S.dark) { clearInterval(t); r(); } }, 200); })"); L.hold(); L.ev(BOT, {**KIND[kind], **json.loads(os.environ.get('BOT_', '{}'))}); L.ev(FAST); L.ev(REC); L.ev("() => { post.draw = () => {}; }")
    if not os.environ.get('FULL'): L.ev("() => { const g0 = SQUID.N3.parts[0]; SQUID.N3.parts[0] = function* (w, P) { P.same = P.same || 1; yield* g0(w, P); }; }")
    if os.environ.get('PRE'): L.ev('() => { ' + os.environ['PRE'] + ' }')
    for i in range(n):
        L.ev("() => { window.ENDED = ''; return TOUR.start(103, TOUR2.flyAt(103), 0); }"); L.step(2); t = 0
        while t < cap:
            L.ev("() => fast_(60)"); t += 1; s = L.ev(LOOK)
            if s['dead'] or s['ended'] or L.errs: break
        r = json.loads(L.ev("() => JSON.stringify({ v: SEA.v.map(q => [q.T, q.b, q.r, q.v.hit + '/' + q.v.n]), k: SEA.k, h: SEA.h, g: SEA.g / 60, left: Math.round(Math.min(...fight.boats.filter(o => o.alive).map(o => o.pos[2])) - 1650), one: SQUID.X.one, hp: fight.boats.map(o => Math.round(o.hp)) })"))
        print(i, kind, f"{t}초 {s['ended'] or ('떨어짐' if s['dead'] else '끝나지 않음')} 내 체력 {s['hp']} 선까지 {r['left']}", '가라앉음[초,배,무엇,통 수,기관포]', r['k'], '배 체력', r['hp'], '한 통에', r['one'], f"\n   로켓[초,배,거리,맞음] {r['v']}  기관포 {r['g']:.1f}초  맞음 {r['h']}", L.errs[:2], L.ev('() => window.STACK || ""'), flush=True)
        if deep:
            for q in json.loads(L.ev('() => JSON.stringify(SEA.tl)')): print(*q, sep='\t')
        if L.errs: break
    L.close()

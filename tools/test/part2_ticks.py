"""2편의 임무를 그림만 빼고 모두 움직이며(카메라, 글자, 연기까지) 끝까지 여러 번 돌려서 오류를 찾는다
  python3 tools/test/part2_ticks.py 임무 [솜씨 mid|poor|good] [몇 번]
 fast_() 로 돌리는 시험은 카메라가 멈춰 있어서, 보고 있을 때만 나는 오류를 못 잡는다. 이쪽은 게임 1분에 3초쯤 걸린다
  AGAIN=2 는 두 번 지고 다시 하는 판부터 돌린다
 환경 변수 MASH=씨앗 마구 누르기, GOD=1 안 떨어짐, CAP=한 번에 돌릴 게임 초(480), LIMIT=벽시계 초(600), SAMPLE='() => …' 게임 0.5초마다 돌릴 것, INFO='() => …' 한 판이 끝날 때 적을 것, EAR=1 한 말마다 음성이 붙었는지 세기(part2_voice.py 로 만든 사본을 켜 두고)"""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from part2 import KIND, BOT
from part2_walk import MASH
from lab2 import Lab

EAR = """() => { const E = window.EAR_ = { said: 0, voiced: 0, mute: {}, cold: {}, old: {} }, s0 = COMM.say; COMM.say = (L, o) => { const r = s0(L, o); if (typeof L === 'string') { E.old[L] = 1; return r; } const q = COMM.S.q.at(-1); E.said++; if (!q?.id) E.mute[`${L.who}|${L.s}`] = 1; else { E.voiced++; const k = VOXTAB[q.id][0]; if (!COMM.S.buf[k]) E.cold[q.id] = k; } return r; }; }"""      # mute 음성이 없는 말  cold 음성은 있는데 꾸러미를 안 연 말  old 1편의 번호로 한 말
def main():
    a = sys.argv; mis, kind, n = int(a[1]), a[2] if len(a) > 2 else 'mid', int(a[3]) if len(a) > 3 else 1; cap, limit, bad = float(os.environ.get('CAP', 480)), float(os.environ.get('LIMIT', 600)), 0
    L = Lab(8130, '?1975', dpr=1, ios=True, ls={'check-six-1975': {'gfx': '1'}}); L.g.set_default_timeout(400000); L.ready(t=300000); t0 = time.time()
    L.ev("() => new Promise(r => { const t = setInterval(() => { if (SCENE.S.state === 'cover' && WAR.S.on && !SCENE.S.dark) { clearInterval(t); r(); } }, 200); })"); L.hold(); L.ev(BOT, KIND[kind])
    L.ev("() => { addEventListener('error', e => { window.STACK = (e.error?.stack || '').slice(0, 1200); }); addEventListener('unhandledrejection', e => { window.STACK = (e.reason?.stack || String(e.reason)).slice(0, 1200); }); post.draw = () => {}; }")
    if os.environ.get('MASH'): L.ev(MASH, [int(os.environ['MASH']), int(os.environ.get('GOD', 0))])
    if os.environ.get('AGAIN'): L.ev("([m, k]) => { const N = TOUR.M[m].line.find(q => q.fly).fly, g0 = N.parts[0]; N.parts[0] = function* (w, P) { P.same = Math.max(P.same || 0, k); yield* g0(w, P); }; }", [mis, int(os.environ['AGAIN'])])
    if os.environ.get('EAR'): L.ev(EAR)
    for i in range(n):
        L.ev("m => { window.ENDED = ''; window.fight0 = window.fight; TOUR.start(m, TOUR2.flyAt(m), 0); }", mis); sim = 0; s = []; end = 0; was = []
        while sim < cap and time.time() - t0 < limit and not L.errs:
            L.step(15, 30); sim += .5; s = L.ev("() => [window.ENDED || '', fight ? +fight.t.toFixed(0) : -1, fight?.me?.alive, fight?.me?.hp | 0, TOUR.S.i, SCENE.S.state, '내가 잡은 것 ' + (TOUR2.T?.mine ?? TOUR2.sumOf()), '지킬 것 ' + (fight?.ward ? fight.ward.hp | 0 : '-'), COMM.S.goal ? COMM.S.goal.s + ' ' + (COMM.S.goal.n ?? '') : '']")
            if os.environ.get('SAMPLE') and not end: L.ev(os.environ['SAMPLE'])
            if not end and (s[0] or s[2] is False): end, was = sim, [s[0] or '떨어짐', s[1], *s[6:], f'체력 {s[3]}']
            if end and sim > end + 45: break      # 끝 장면과 보고서까지
        print(mis, kind, i, *was, '| 그 뒤', s[0], s[1], s[5], L.errs[:1], L.ev("() => window.STACK || ''"), flush=True)
        if os.environ.get('INFO'): print('   ', L.ev(os.environ['INFO']), flush=True)
        if L.errs: bad = 1; break
    if os.environ.get('EAR'): print('   말', L.ev('() => window.EAR_'), L.ev("() => Object.entries(COMM.S.buf).filter(q => q[0][0] !== '~').map(q => q[0])"), flush=True)
    L.close(); return bad
if __name__ == '__main__': sys.exit(main())

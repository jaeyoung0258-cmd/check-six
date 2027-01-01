"""python3 twin_run.py phone|pc|pad   공개판, 합친 판을 같은 순서로 돌려 화면을 견준다"""
from twin import *
kind = sys.argv[1] if len(sys.argv) > 1 else 'phone'; W, H, touch = {'phone': (874, 402, True), 'pc': (1280, 720, False), 'pad': (1080, 810, True), 'tall': (402, 874, True)}[kind]
def run(port, tag):
    L = Twin(port, w=W, h=H, touch=touch); L.ready(t=400000); L.hold(); P = []
    def shot(n): P.append((n, L.shot(f'{kind}_{tag}_{n}', 92)))
    def reseed(k): L.ev("k => { let a = k; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }", k)
    reseed(3); L.step(60, 30); L.g.wait_for_timeout(800); L.step(4, 30); shot('cover')
    L.ev("() => { const b = document.getElementById('cvSolo'); b.click(); }"); L.g.wait_for_timeout(1500); L.step(30, 30); L.g.wait_for_timeout(500); L.step(2, 30); shot('solo')
    L.ev("() => { document.querySelector('.bk')?.click(); }"); L.g.wait_for_timeout(900); L.step(10, 30)
    L.ev("() => { document.getElementById('set')?.click(); }"); L.g.wait_for_timeout(1200); L.step(10, 30); shot('set')
    L.ev("() => { const b = [...document.querySelectorAll('#setting .bk, #setting button')][0]; b?.click(); }"); L.g.wait_for_timeout(800); L.step(5, 30)
    reseed(11); L.ev("() => { startRun(0); }"); 
    for i in range(90):
        L.step(10, 30); L.g.wait_for_timeout(25)
        if L.ev("() => mode === 'fight' && !!fight?.run && !RU.ride && !KC.on && fight.t > 1.2"): break
    L.g.wait_for_timeout(600); reseed(12); L.step(20, 30); shot('fight1'); L.step(75, 30); shot('fight2')
    if touch:
        L.ev("() => { GRIP.S.chase = 0; }"); r = L.ev("() => Object.fromEntries([...document.querySelectorAll('#pad>button,#thr,#pad>*')].map(e => { const q = e.getBoundingClientRect(); return [e.id || e.className, [q.x, q.y, q.width, q.height].map(v => Math.round(v * 10) / 10).concat(e.hidden || getComputedStyle(e).visibility === 'hidden' ? 0 : 1)]; }))")
    else: r = {}
    L.ev("() => { doMove('break', 1); }"); L.step(40, 30); shot('move'); L.step(60, 30); shot('move2')
    L.ev("() => { openMoves(true); }"); L.step(2, 30); shot('moves'); L.ev("() => { openMoves(false); }"); L.step(20, 30)
    L.ev("() => { pause(true); }"); L.step(40, 30); L.g.wait_for_timeout(300); L.step(2, 30); shot('stop')
    s = L.ev("() => ({ me: fight.me.pos.map(v => +v.toFixed(2)), foe: fight.foe.pos.map(v => +v.toFixed(2)), t: +fight.t.toFixed(3) })"); e = L.errs[:4]; L.close(); return P, r, s, e
A = run(8140, 'pub'); B = run(8141, 'mrg'); print('공개판', A[2], A[3]); print('합친판', B[2], B[3]); print('버튼 자리가 같나', A[1] == B[1], len(A[1])); 
if A[1] != B[1]: print([(k, A[1].get(k), B[1].get(k)) for k in set(A[1]) | set(B[1]) if A[1].get(k) != B[1].get(k)])
if '-c' in sys.argv: C = run(8140, 'ctl'); print('공개판 다시', C[2])
for i, (n, p) in enumerate(A[0]): print(n, '차이(평균, 12 넘는 점 %)', diff(p, B[0][i][1], n), '| 공개판끼리', diff(p, C[0][i][1], n) if '-c' in sys.argv else '')

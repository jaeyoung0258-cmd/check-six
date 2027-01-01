"""2편에서 나는 동안 멈춤 단추를 손가락으로 눌러, 시간과 소리가 서는지, 계속하기와 다시 하기와 표지로가 탈 없이 되는지 본다
  python3 tools/test/part2_halt.py 임무 [몇 초 날고 나서 …]      예) part2_halt.py 103 6 40
 CS_OUT 아래에 멈추기 전과 멈춘 창을 찍는다. serve.py 8130 을 먼저 켤 것"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from part2 import KIND, BOT
from lab2 import Lab
mis, AT = int(sys.argv[1]), [float(x) for x in sys.argv[2:]] or [6]; w, h = (int(x) for x in os.environ.get('SIZE', '844x390').split('x'))
L = Lab(8130, '?1975', w=w, h=h, dpr=1, ios=True, ls={'check-six-1975': {'gfx': '1'}}); L.g.set_default_timeout(400000); L.ready(t=300000); bad = 0
L.ev("() => new Promise(r => { const t = setInterval(() => { if (SCENE.S.state === 'cover' && WAR.S.on && !SCENE.S.dark) { clearInterval(t); r(); } }, 200); })"); L.g.touchscreen.tap(w * .7, 50); L.g.wait_for_timeout(300); L.hold(); L.ev(BOT, KIND['mid'])
L.ev("""() => { addEventListener('error', e => { (window.STACK ||= []).push((e.error?.stack || e.message || '').slice(0, 420)); }); addEventListener('unhandledrejection', e => { (window.STACK ||= []).push((e.reason?.stack || String(e.reason)).slice(0, 420)); });
 const d = post.draw; window.DRAW = false; post.draw = (...a) => DRAW ? d.apply(post, a) : undefined; wake(); const A = {}; for (const k of ['talk', 'hood', 'out']) if (bus[k]) { const a = ac.createAnalyser(); a.fftSize = 2048; bus[k].connect(a); A[k] = a; }
 window.RMS_ = () => { const R = {}, t = new Float32Array(2048); for (const k in A) { A[k].getFloatTimeDomainData(t); let s = 0; for (const v of t) s += v * v; R[k] = +Math.sqrt(s / 2048).toFixed(4); } return R; }; }""")
def say(ok, s):
    global bad; bad += not ok; print('  ' + ('됨' if ok else '안 됨'), s, flush=True)
def tap(sel):
    L.g.wait_for_timeout(500); q = L.ev("s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return r.width && document.elementFromPoint(x, y)?.closest(s) ? [x, y] : null; }", sel)
    if q: L.g.touchscreen.tap(*q); L.step(2, 30)
    return bool(q)
def shot(n): L.ev('() => { DRAW = true; }'); L.step(3, 30); p = L.shot(n, 90); L.ev('() => { DRAW = false; }'); return p
def until(js, T=90):
    t = 0
    while not L.ev(js) and t < T: L.step(6, 30); t += .2; L.g.wait_for_timeout(4)
    return t < T
SHOWN = "() => { const e = document.querySelector('#hold'), r = e.getBoundingClientRect(); return !SCENE.S.dark && !!fight?.play?.run && !paused && r.width > 0 && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > .5 && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('#hold') === e; }"
def go(T):
    L.ev("m => { window.ENDED = ''; CODA.stop(); TOUR.start(m, TOUR2.flyAt(m), 0); }", mis); until("() => !SCENE.S.dark && !!fight?.play?.run && !RISE.S.on"); t = 0
    while t < T: L.step(6, 30); t += .2
    return until(SHOWN)
def level():
    m = {}
    for _ in range(6):
        L.g.wait_for_timeout(70)
        for k, v in L.ev('() => RMS_()').items(): m[k] = max(m.get(k, 0), v)
    return m
NOW = "() => [TOUR.S.id, TOUR.S.i, +(fight?.t || 0).toFixed(2), paused, !document.getElementById('ffStop').hidden]"
for T in AT:
    print(mis, T, '초', flush=True); say(go(T), '멈춤 단추가 나와 있음'); shot(f'halt{mis}_{int(T)}a'); a = L.ev(NOW)
    say(tap('#hold'), '누름'); b = L.ev(NOW); say(b[3] and b[4], f'멈춤 창이 뜸 ({a[2]}초)'); shot(f'halt{mis}_{int(T)}b'); L.step(30, 30); L.g.wait_for_timeout(500); c = L.ev(NOW); say(c[2] == b[2], '시간이 섬'); q = L.ev('() => ac.state'); say(q == 'suspended', f'소리도 섬 ({q})')
    say(tap('#ffOn'), '계속하기'); L.step(20, 30); d = L.ev(NOW); q = L.ev('() => ac.state'); say(not d[3] and not d[4] and d[2] > c[2] and q == 'running', f'이어서 날고 소리도 남 ({q})')
    until(SHOWN); tap('#hold'); say(tap('#ffRe'), '다시 하기'); L.step(3, 30); ok = until("() => !SCENE.S.dark && !paused && !!fight?.play?.run && !RISE.S.on"); L.step(60, 30); e = L.ev(NOW); say(ok and e[0] == mis, f'다시 시작한 곳 {e}')
    until(SHOWN); tap('#hold'); say(tap('#ffNew'), '표지로'); L.step(60, 30); L.g.wait_for_timeout(900); L.step(30, 30); L.g.wait_for_timeout(400)
    f = L.ev("() => [paused, TOUR.S.on, HUMMER.S.on || !!HUMMER.S.node, document.documentElement.className, !!document.getElementById('rp75'), !!document.querySelector('.ffB.lume:not([hidden])'), [...document.querySelectorAll('#ffList button')].filter(b => b.offsetParent).map(b => b.textContent.trim()).slice(0, 2)]"); q = level()
    say(not f[0] and not f[1] and not f[2] and not f[4] and not f[5] and len(f[6]) > 0, f'첫 화면 {f} 소리 {q}'); c_ = L.ev("() => [COMM.S.cur?.s || '', COMM.S.q.length]"); say(c_ == ['', 0], f'표지에 남은 대사 없음 {c_}'); shot(f'halt{mis}_{int(T)}c')
print('오류', L.errs[:3], L.ev('() => window.STACK || []')[:3], '안 된 것', bad); L.close()

"""2편에서 나는 동안 손으로 누를 것이 다 나와 있는지 본다. 미사일 단추, 사격, 따라가기, 기동, 멈춤, 기름 눈금
  python3 tools/test/part2_hands.py [임무,임무...] [포트]      (serve.py 8130 을 먼저 켬)
 1편의 war.js 가 html 의 클래스를 바꾸면서 2편의 미사일 단추와 기름 눈금이 몇 시간 동안 안 보인 적이 있다. war.js 가 바뀐 main 을 합치면 돌릴 것
 임무 5 는 구름 속에서 미사일을 못 쓰므로, 그동안은 미사일 단추와 기름 눈금이 없는 것이 맞다"""
import os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fifty')); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.environ.setdefault('CS_OUT', '/tmp/part2/')
from lab2 import Lab
SEE = """() => { const at = id => { const e = document.getElementById(id); if (!e) return 0; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return e.hidden || s.display === 'none' || s.visibility === 'hidden' || +s.opacity < .3 || r.width < 8 || r.right < 0 || r.left > innerWidth || r.bottom < 0 || r.top > innerHeight ? 0 : 1; };
 const P = fight?.play; return { fly: !!(WAR.S.on && P && fight !== window.OLD_ && !P.hold && !P.mute && !WAR.S.shot && !CODA.S.on && !RISE.S.on && WAR.S.seen > .9), 미사일: at('msl'), 사격: at('fire'), 따라가기: at('chase'), 기동: at('mvb') || at('move') || at('moves0') ? 1 : 0, 기름: at('gas'), n: fight?.me?.msl?.n ?? null, T: +(P?.T || 0).toFixed(1) }; }"""
def main():
    mis = [int(x) for x in sys.argv[1].split(',')] if len(sys.argv) > 1 else [101, 102, 103, 104, 105, 106, 107, 108, 109, 110]; port = int(sys.argv[2]) if len(sys.argv) > 2 else 8130; bad = 0
    L = Lab(port, os.environ.get('Q', '?1975'), w=844, h=390, dpr=1, ios=True, ls={'check-six-1975': {'gfx': '0'}}); L.g.set_default_timeout(400000); lost = []; L.g.on('response', lambda q: q.status >= 400 and lost.append(q.url.split('/', 3)[-1])); L.ready(t=300000)
    L.ev("() => new Promise(r => { const t = setInterval(() => { if (SCENE.S.state === 'cover' && WAR.S.on && !SCENE.S.dark) { clearInterval(t); r(); } }, 200); })"); L.hold(); L.ev("() => { post.draw = () => {}; }")
    for m in mis:
        L.ev("m => { window.OLD_ = fight; window.ENDED = ''; TOUR.start(m, TOUR2.flyAt(m), 0); }", m); got = None
        on = 0
        for _ in range(160):
            L.step(15, 30); s = L.ev(SEE); on = on + 1 if s['fly'] else 0
            if on > 2: L.g.wait_for_timeout(700); L.step(4, 30); got = L.ev(SEE); break      # 단추가 서서히 나타나는 시간
            L.ev("() => { if (RISE.S.on && RISE.S.t > .5) RISE.skip(); }")
        want = ['사격', '따라가기', '기동'] + (['미사일', '기름'] if got and got['n'] else []); miss = [k for k in want if not (got or {}).get(k)]; bad += bool(miss) or got is None; print(m, '안 보이는 것:' if miss else '다 보임', *miss, got, flush=True)
    print('오류', [e for e in L.errs if '404' not in e][:3], '없는 파일', sorted(set(lost))); L.close(); return bad + len(set(lost))
if __name__ == '__main__': sys.exit(main())

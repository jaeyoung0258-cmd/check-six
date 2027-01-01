"""멀티를 연습 상대와 한 판씩: 종류와 시대마다 대기실에서 시작해, 시계를 빨리 돌려 끝까지 가 본다. 도중의 오류와 멈춤을 찾는다.
  python3 spar.py [종류 0 기본, 1 직접 조종, 2 함께 출격. 안 쓰면 셋 다] [한 판에서 볼 시간(초) 75]
사람 쪽은 자리를 비운 것으로 두어 연습 상대와 같은 손이 난다(versus.js 의 brain). 창을 셋까지 나란히 돌려도 된다. 공개한 판은 앞에 URL=https://... 을 붙인다"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab import Lab
KINDS = [int(sys.argv[1])] if len(sys.argv) > 1 and sys.argv[1] != '-' else [0, 1, 2]; SEC = float(sys.argv[2]) if len(sys.argv) > 2 else 75; RATE = 6; BAD = []
# 시계와 그리기의 박자를 함께 빠르게 한다. 그림은 그리지 않는다
FAST = """(() => { const real = performance.now.bind(performance), t0 = real(), d0 = Date.now(), run = () => t0 + (real() - t0) * %d; performance.now = run; Date.now = () => d0 + Math.round(run() - t0);
  window.requestAnimationFrame = f => setTimeout(() => f(run()), 3); window.cancelAnimationFrame = clearTimeout; })();""" % RATE
class Fast(Lab):
    def page(s): g = super().page(); s.c.add_init_script(FAST); return g
L = Fast(844, 390, True, dpr=1, lang='ko-KR', url=os.environ.get('URL') or f"http://127.0.0.1:{os.environ.get('CS_PORT', '8130')}/index.html"); L.open(); L.wait(300)
L.ev("window.ERR = []; addEventListener('error', e => ERR.push(String(e.error?.stack || e.message).slice(0, 500))); { const ce = console.error; console.error = (...a) => { ERR.push(a.map(x => String(x?.stack || x)).join(' ').slice(0, 500)); ce(...a); }; } renderer.render = () => {}; 0")
SEE = "({ mode, t: fight ? +fight.t.toFixed(1) : null, me: fight?.me?.type, foe: (fight?.them || []).map(o => o.type).join(), over: !!fight?.over, m: MEET.S.T?.M?.n, hp: fight ? [Math.round(fight.me.hp), Math.round(fight.foe?.hp)] : null, err: ERR.slice(0, 2) })"
for k in KINDS:
    for era in range(9):
        L.ev("ERR.length = 0; mode === 'menu' || toMenu(); 0"); L.wait(500)
        for _ in range(4):
            if L.ev("page === 'meet'"): L.ev("$('mtHome').click(); 0"); L.wait(400)      # 기종을 고르는 칸에서 시대를 고르는 칸으로, 거기서 표지로
        L.ev("MEET.open(); 0"); L.wait(700)
        L.ev(f"$('mtMode').children[{k}].click(); 0"); L.wait(300); n = L.ev("[...$('mtEra').children].filter(b => !b.hidden).length")
        if era >= n: break
        L.ev(f"[...$('mtEra').children].filter(b => !b.hidden)[{era}].click(); 0"); L.wait(200); L.ev("$('mtSpar').click(); 0"); who = f'종류 {k} 시대 {era}'
        try: L.until("$('meet').classList.contains('ride') && !PICKUI.busy", 40000); L.wait(250); L.ev("$('mtGo').click(); 0"); L.until("mode === 'fight' && !!fight?.net || ERR.length", 40000)
        except Exception as e: BAD.append(who + ' 시작 못 함'); print('틀림', who, '시작 못 함', L.ev(SEE)); continue
        last = None; seen = 0
        L.ev("window.AWAY = setInterval(() => { if (mode === 'fight' && fight?.net) MEET.S.away = true; }, 20); 0")
        while seen < SEC / RATE + 12:
            L.wait(500); seen += .5; s = L.ev(SEE)
            if s['err'] or s['mode'] == 'end' or (s['t'] or 0) > SEC or (s['m'] or 1) > 2: break
        L.ev("clearInterval(AWAY); 0"); ok = not s['err'] and (s['mode'] == 'end' or (s['t'] or 0) > 8 or (s['m'] or 1) > 1); print('확인' if ok else '틀림', who, s); ok or BAD.append(f'{who} {s}')
print('문제', len(BAD)); [print(' ', b) for b in BAD]; L.close(); sys.exit(1 if BAD else 0)

"""部屋がうまくいかない時の画面と釦。理由の字が出るか、もう一度の釦が利くか、直ったらつながるか
  python3 rooms.py [gone full stuck down odd again]      絵は room_*.jpg
  gone 誘った人がいない  full 部屋がいっぱい  stuck 相手はいるのにつながらない  down 仲介につながらない  odd 版が違う  again 読み込み直し"""
from hands import *
U = here(); relay(); BAD = []
DEAD = {'host': '127.0.0.1', 'port': 9999, 'path': '/', 'secure': False, 'lines': [['ws://127.0.0.1:9998', 100]]}
NOICE = {**GOOD, 'relay': False, 'config': {'iceServers': [], 'iceTransportPolicy': 'relay'}}
class P:
    def __init__(s, b, name, conf=GOOD, lang='ko-KR'):
        s.name = name; s.c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, has_touch=True, is_mobile=True, locale=lang, timezone_id='Asia/Seoul'); s.g = s.c.new_page(); s.errs = []; s.g.on('pageerror', lambda e: s.errs.append(str(e)[:300])); s.conf(conf)
    def conf(s, c): s.c.add_init_script(f'window.__p2p = {json.dumps(c)};')
    def go(s, u):
        s.g.goto(u, wait_until='domcontentloaded'); s.ready(); return s
    def ready(s): s.g.wait_for_function(READY, timeout=240000); s.g.evaluate(DARK)
    def tap(s, sel): q = s.g.evaluate("s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; }", sel); assert q[2] > 0, sel + ' 안 보임'; s.g.touchscreen.tap(q[0], q[1])
    def host(s, code=None):
        if code: s.g.evaluate(f"P2P.code = '{code}'; sessionStorage.setItem('dogfight-room', '{code}'); 0")
        s.tap('#cvMulti'); s.g.wait_for_timeout(400); s.tap('#cvVs'); return s
    def see(s, tag=''): q = s.g.evaluate("({ page, st: P2P.state, via: P2P.via, inv: P2P.invited, hash: location.hash, bad: MEET.S.bad, seats: MEET.S.T?.roster().length || 0, say: $('mtSay').textContent, ask: $('mtAsk').textContent, askShown: !!$('mtAsk').offsetWidth, neu: !!$('mtNew').offsetWidth && $('mtNew').textContent, go: $('mtGo').textContent + ($('mtGo').disabled ? ' (꺼짐)' : '') })"); note(s.name, tag, json.dumps(q, ensure_ascii=False)); return q
    def until(s, js, sec=30, what=''):
        try: s.g.wait_for_function(js, timeout=sec * 1000); return True
        except Exception: note(s.name, '못 기다림', what or js, s.see()); BAD.append(f'{s.name} {what or js}'); return False
    def shot(s, n): s.g.evaluate('window.__see = 1; dirty = true; 0'); s.g.wait_for_timeout(2200); s.g.screenshot(path=f'{OUT}room_{n}.jpg', type='jpeg', quality=82); s.g.evaluate('window.__see = 0')
    def wait(s, ms): s.g.wait_for_timeout(ms)
    def close(s): BAD.extend(s.errs); s.c.close()
MET = "(MEET.S.T?.roster().length || 0) > 1"
def gone(b):
    G = P(b, 'G').go(U + '#' + 'gnn234'); G.until("page === 'meet'", 20); G.see('열자마자'); G.until("MEET.S.bad === 'gone'", 25, 'gone'); G.see('아무도 없음'); G.shot('gone'); G.tap('#mtAsk'); G.wait(700); G.see('다시 해 보기 누름'); G.until("MEET.S.bad === 'gone'", 25, 'gone 다시')
    H = P(b, 'H').go(U).host('gnn234'); t = time.time(); ok = G.until(MET, 40, '늦게 온 방장'); H.until(MET, 10); note('방장이 늦게 와도 만남', ok, round(time.time() - t, 1)); G.see(); H.see(); G.shot('gone_met'); H.close(); G.until("MEET.S.bad === 'gone' || P2P.state === 'wait'", 25); G.wait(8000); G.see('방장이 나감')
    G.tap('#mtNew') if G.g.evaluate("!!$('mtNew').offsetWidth") else None; G.wait(2500); q = G.see('새 방 만들기 누름'); G.shot('gone_new'); (q['hash'] == '#gnn234' or q['inv']) and BAD.append('새 방이 안 만들어짐'); G.close()
def full(b):
    H = P(b, 'H').go(U).host('fuu234'); G = P(b, 'G').go(U + '#fuu234'); G.until(MET, 40); H.until(MET, 10); X = P(b, 'X').go(U + '#fuu234'); X.until("MEET.S.bad === 'full'", 30, 'full'); X.see('셋째'); X.shot('full'); X.g.evaluate("window.__st = []; setInterval(() => { const v = $('mtSay').textContent.slice(0, 12); if (__st.at(-1)?.[1] !== v) __st.push([Math.round(performance.now()), v]); }, 100); 0"); X.wait(16000); note('16초 동안 바뀐 글', X.g.evaluate('__st')); H.see('방장은 그대로'); G.see('둘째도 그대로'); X.tap('#mtAsk'); X.wait(6000); X.see('다시 해 보기 누름')
    G.close(); t = time.time(); ok = X.until(MET, 40, '자리가 나면 들어감'); note('자리가 난 뒤 들어감', ok, round(time.time() - t, 1)); X.see(); H.see(); X.close(); H.close()
def stuck(b):
    H = P(b, 'H', NOICE).go(U).host('stt234'); G = P(b, 'G', NOICE).go(U + '#stt234'); G.until("MEET.S.bad === 'stuck'", 40, 'stuck'); G.see('상대는 있는데 못 이음'); G.shot('stuck'); H.wait(3000); H.see('방장 쪽'); H.shot('stuck_host'); G.tap('#mtAsk'); G.wait(500); G.see('다시 해 보기 누름'); G.close(); H.close()
def down(b):
    G = P(b, 'G', DEAD).go(U + '#dnn234'); G.until("page === 'meet'", 20); G.see('열자마자'); G.until("MEET.S.bad === 'down'", 40, 'down'); G.see('서버가 안 됨'); G.shot('down'); G.tap('#mtAsk'); G.wait(600); G.see('누른 뒤'); G.until("MEET.S.bad === 'down'", 40, 'down'); G.see('또 안 됨'); G.close()
def odd(b):
    H = P(b, 'H').go(U).host('edd234'); G = P(b, 'G'); G.c.route('**/table.js*', lambda r: r.fulfill(body=open(os.path.join(ROOT, 'table.js'), encoding='utf8').read().replace('V = ', 'V = 90 + ', 1), content_type='text/javascript')); G.go(U + '#edd234'); G.until("MEET.S.bad === 'odd'", 30, 'odd'); G.see('판이 다름'); G.shot('odd'); H.see('방장 쪽'); G.close(); H.close()
def again(b):
    H = P(b, 'H').go(U).host('agg234'); G = P(b, 'G').go(U + '#agg234'); G.until(MET, 40); note('만남'); G.see(); H.g.reload(wait_until='domcontentloaded'); H.ready(); t = time.time(); H.until("page === 'meet'", 20, '방장이 새로 고침'); H.until(MET, 40); G.until(MET, 40); note('방장 새로 고침 뒤 만남', round(time.time() - t, 1)); q = H.see(); q['inv'] and BAD.append('방장이 손님이 됨'); G.see()
    G.g.reload(wait_until='domcontentloaded'); G.ready(); t = time.time(); G.until(MET, 40); note('손님 새로 고침 뒤 만남', round(time.time() - t, 1)); G.see(); H.see(); G.tap('#mtHome'); G.wait(900); note('손님이 나감', G.g.evaluate("[page, deck, location.href, P2P.state]")); H.wait(1500); H.see('혼자 남음'); G.close(); H.close()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, headless=True, args=ARGS)
    for k in sys.argv[1:] or ['gone', 'full', 'stuck', 'down', 'odd', 'again']:
        note('=====', k)
        try: globals()[k](b)
        except Exception as e: note('실패', repr(e)[:600]); BAD.append(f'{k} {repr(e)[:160]}')
    b.close()
done(BAD)

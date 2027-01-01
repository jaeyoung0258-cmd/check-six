"""何人かが1つの部屋でつながるか。つなぐ所(p2p.js、relay.js)だけを軽いページで開き、ゲームは読まない。手元の仲介サーバーを使う
  python3 net/many.py [meet rate mixed heir crash full norelay nopeer]      人数は N=2,4,8 のように環境変数で
  meet 全員が会えて、全員どうしが直接つながるまで  rate 1秒に届く数と送る量  mixed 1人だけ直接つなげない  heir 先の人が抜けた後も続き、同じ番号で新しい人が入れる  crash 先の人が何も言わずに消える  full 席が無い、空けば入れる
  norelay 伝言板が無い  nopeer PeerJS が無い"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from hands import *
U = here() + 'tools/test/net/bare.html'; relay(); BAD = []; NS = [int(v) for v in os.environ.get('N', '2,4,8').split(',')]; ABC_ = '23456789abcdefghjkmnpqrstuvwxyz'
NOICE = {**GOOD, 'config': {'iceServers': [], 'iceTransportPolicy': 'relay'}}; NORELAY = {**GOOD, 'relay': False}; NOPEER = {**GOOD, 'port': 9999}
COUNT = """window.B_ = { rtc: 0, n: 0, ws: 0, m: 0 }; { const f = RTCDataChannel.prototype.send, g = WebSocket.prototype.send; RTCDataChannel.prototype.send = function (d) { B_.rtc += d.byteLength ?? d.length; B_.n++; return f.call(this, d); }; WebSocket.prototype.send = function (d) { if (this.url.includes(':9011')) { B_.ws += d.byteLength ?? d.length; B_.m++; } return g.call(this, d); }; }"""
code = lambda: ''.join(random.choice(ABC_) for _ in range(6))
class Man:
    def __init__(s, b, name, conf=GOOD, q=''):
        s.name = name; s.c = b.new_context(); s.g = s.c.new_page(); s.errs = []; s.g.on('pageerror', lambda e: s.errs.append(str(e)[:300])); s.c.add_init_script(f'window.__p2p = {json.dumps(conf)};' + COUNT); s.g.goto(U + q, wait_until='load')
    def js(s, x, *a): return s.g.evaluate(x, *a)
    def enter(s, c, first=False, cap=8):      # 30Hz で姿を送り続ける。M は、試合の進みのような、たまにしか変わらない物の代わり
        s.js("""async ([c, first, cap]) => { P2P.code = c; P2P.invited = !first; window.L = await P2P.enter(); L.room?.(cap, first); window.t0 = performance.now(); window.k = 0; window.M_ = 0; window.seen = {}; window.gap = {}; L.presence({ a: [10, 'n', 1], q: [0, {}] });
          const S = Array.from({ length: 24 }, () => 1234.56); setInterval(() => L.presence({ f: { r: 'x', q: ++k, s: S }, q: [performance.now(), {}] }), 33); setInterval(() => { const t = performance.now(); for (const p of L.peers()) { if (p.sameTab) continue; const q = seen[p.peer] || (seen[p.peer] = { n: 0, k: -1, at: t, G: [], M: [] }), v = p.presence.f?.q; if (v !== undefined && v !== q.k) { q.n++; q.G.push(t - q.at); q.at = t; q.k = v; } if (p.presence.M !== undefined && p.presence.M !== q.M.at(-1)) q.M.push(p.presence.M); } }, 4); }""", [c, first, cap]); return s
    def until(s, x, sec=30, what=''):
        try: s.g.wait_for_function(x, timeout=sec * 1000); return True
        except Exception: note(s.name, '못 기다림', what or x, s.see()); BAD.append(f'{s.name} {what or x}'); return False
    def see(s): return s.js("({ st: P2P.state, via: P2P.via, n: L.peers().length, ...L.info(), relay: undefined, mates: L.info().mates.map(q => q.u + (q.here ? ' here' : '') + (q.quick ? ' quick' : '')) })")
    def close(s): BAD.extend(s.errs); s.c.close()
ALL = lambda n: f"L.peers().length === {n}"; DIRECT = lambda n: f"L.peers().length === {n} && P2P.via === 'direct'"
def crowd(b, n, conf=GOOD, c=None, cap=8, each=None):
    c = c or code(); P = [Man(b, 'ABCDEFGH'[i], (each or {}).get(i, conf)) for i in range(n)]; t = time.time(); [p.enter(c, i == 0, cap) for i, p in enumerate(P)]; return P, c, t
def met(P, x, what, t, sec=30): ok = all([p.until(x, sec, what) for p in P]); note(f'{len(P)}명', what, '됨' if ok else '안 됨', f'{time.time() - t:.1f}초'); return ok
def meet(b):
    for n in NS: P, c, t = crowd(b, n); met(P, ALL(n), '모두 만남', t); met(P, DIRECT(n), '모두 직접', t); [p.close() for p in P]
def flow(P, sec=5):
    [p.js("for (const k in seen) Object.assign(seen[k], { n: 0, G: [] }); Object.assign(B_, { rtc: 0, n: 0, ws: 0, m: 0 }); 0") for p in P]; t = time.time(); P[0].g.wait_for_timeout(sec * 1000); d = time.time() - t; out = []
    for p in P: q = p.js("({ B: { ...B_ }, S: Object.values(seen).map(q => { const G = q.G.slice(1).sort((a, b) => a - b); return [q.n, G[G.length * .95 | 0], G.at(-1)]; }) })"); S = q['S']; out.append([min(s[0] for s in S) / d, max(s[1] for s in S), max(s[2] for s in S), q['B']['rtc'] / d / 1000, q['B']['n'] / d, q['B']['ws'] / d / 1000, q['B']['m'] / d])
    f = lambda i, g=max: round(g(q[i] for q in out), 1); note(f'{len(P)}명', f'한 사람에게서 1초에 적어도 {f(0, min)}번, 간격 95% {f(1)}ms 최대 {f(2)}ms, 한 사람이 보내는 양 직접 {f(3)}KB/s {f(4)}번, 중계 {f(5)}KB/s {f(6)}번'); return out
def rate(b):
    for n in NS: P, c, t = crowd(b, n); met(P, DIRECT(n), '모두 직접', t) and flow(P); [p.js("M_ = 1; L.presence({ M: 'go' }); 0") for p in P[:1]]; met(P[1:], "Object.values(seen).some(q => q.M.includes('go'))", '바뀐 것이 모두에게', time.time(), 3); [p.close() for p in P]
def mixed(b):
    for n in [v for v in NS if v > 2]: P, c, t = crowd(b, n, each={n - 1: NOICE}); met(P, ALL(n), '한 사람만 직접이 안 될 때 모두 만남', t); P[0].g.wait_for_timeout(3000); flow(P); note('끼리는 직접', P[0].see()['mates'], '안 되는 사람', P[-1].see()['via']); [p.close() for p in P]
def heir(b, crash=False):
    for n in [v for v in NS if v > 2] if NS else [4]:
        P, c, t = crowd(b, n); met(P, DIRECT(n), '모두 직접', t); A = P.pop(0); t = time.time()
        if crash:
            try: A.g.goto('chrome://crash', timeout=3000)
            except Exception: pass
        else: A.js("L.leave(); 0")
        P[0].js(f"L.room(8, true); 0"); met(P, ALL(n - 1), '먼저 온 사람이 사라짐, 남은 사람끼리', t); met(P, DIRECT(n - 1), '계속 직접', t, 3); P[0].until("L.info().door", 40, '문을 이어받음'); note('문을 이어받음', f'{time.time() - t:.1f}초'); t = time.time(); N = Man(b, 'N').enter(c); P.append(N); met(P, DIRECT(n), '새 사람이 같은 번호로', t, 40); [p.close() for p in P]; crash or A.close()
def crash(b): heir(b, True)
def full(b):
    P, c, t = crowd(b, 3, cap=3); met(P, ALL(3), '셋이 만남', t); X = Man(b, 'X').enter(c); t = time.time(); X.until("P2P.state === 'full'", 15, '자리 없음'); note('자리 없음', f'{time.time() - t:.1f}초'); X.js("window.H_ = []; setInterval(() => { if (H_.at(-1) !== P2P.state) H_.push(P2P.state); }, 30); 0"); X.g.wait_for_timeout(9000); h = X.js('H_'); note('9초 동안 바뀐 상태', h); h == ['full'] or BAD.append(f'full 이 흔들림 {h}'); all(p.js(ALL(3)) for p in P) or BAD.append('안에 있던 사람이 흔들림')
    P.pop(1).close(); t = time.time(); P.append(X); met(P, ALL(3), '자리가 나서 들어감', t); [p.close() for p in P]
def norelay(b):
    for n in NS: P, c, t = crowd(b, n, NORELAY); met(P, DIRECT(n), '전언판 없이 모두 직접', t); [p.close() for p in P]
def nopeer(b):
    for n in NS: P, c, t = crowd(b, n, NOPEER); met(P, ALL(n), '중계만으로 모두 만남', t); flow(P); [p.close() for p in P]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, headless=True, args=ARGS)
    for k in sys.argv[1:] or ['meet', 'rate', 'mixed', 'heir', 'crash', 'full', 'norelay', 'nopeer']:
        note('=====', k)
        try: globals()[k](b)
        except Exception as e: note('실패', repr(e)[:600]); BAD.append(f'{k} {repr(e)[:160]}')
    b.close()
done(BAD)

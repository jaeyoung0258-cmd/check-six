"""처음 하는 사람처럼 이어서 해 본다. 이야기, 브리핑, 출격, 결과, 다음 임무의 첫 화면까지 그대로 지나가면서, 무엇이 언제 나왔는지 적고 찍는다
  python3 walk.py '{"at": [1, 0, 0], "to": [2, 1], "kind": "mid", "cap": 700, "every": 4, "gfx": 1, "name": "w1", "port": 8160}'
    at [임무, 줄, 구간] 여기서 시작   to [임무, 줄] 여기에 들어가면 끝   kind 솜씨(mis.py 와 같음)   cap 최대 초   every 찍는 간격   cut 1 이면 화면이 바뀔 때마다 0.6초 뒤에도 찍는다
    from/until 찍을 구간(초)   kill 초 그때부터 상대를 저절로 떨어뜨린다   js 시작하기 전에 돌릴 것   duel 0 이면 5번의 맞대결을 저절로 하지 않는다   dpr, w, h
    이야기 장면이나 밖에서 찍는 장면에 조종사 눈앞의 캄캄함이나 맞은 붉은빛이 0.7초 넘게 남으면 '어두움' 으로 적힌다
    lang en, ja 면 그 말로 돈다. 그때 화면에 나온 한글은 '한글', 화면 밖에 0.7초 넘게 나가 있는 글자는 어느 말에서나 '넘침' 으로 적힌다
    '채워짐' 은 같은 출격 도중에 탄이나 체력이 늘어난 때. tour.js 에서 put 으로 옮긴 자리를 shift_ 로 바꿀 것
  CS_OUT 아래에 <이름>.log(일어난 일)와 <이름>_1.jpg … (찍은 것, 한 장에 스무 칸)를 남긴다"""
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import *; import mis, play1
q = {"at": [1, 0, 0], "to": None, "kind": "mid", "cap": 600, "every": 4, "gfx": 1, "cut": 1, "dpr": 1, "w": 844, "h": 390, "port": 8160, "from": 0, "until": 1e9, "kill": None, "js": None, "duel": 1, "cols": 4, "rows": 5, "cell": 420, "read": 1, "lang": "ko", "pc": 0, **json.loads(sys.argv[1])}; q.setdefault('name', f"w{q['at'][0]}_{q['at'][1]}")
HOOK = """() => { window.LOG = []; window.CK = 0; window.CUTS = []; const put = (k, ...a) => LOG.push([+CK.toFixed(2), k, ...a]), wrap = (o, f, h) => { const z = o[f]; if (typeof z === 'function') o[f] = (...a) => { h(...a); return z.apply(o, a); }; };
 const st = COMM.step; const H_ = { h: null, t: 0, m: '' }; let last = null, hp = 100, k = 0, m = 0, key = '', alive = {}; COMM.step = dt => { st(dt); const c = COMM.cur; if (c !== last) { if (c) put('말', c.id || '', (LINES.WHO[c.who] || [''])[0], c.s, +c.T.toFixed(2)); last = c; } };
 const ad = advance; wrap(COMM, 'goal', (s, o) => put('목표', s, o && { n: o.n, of: o.of, left: o.left | 0, h: o.head })); wrap(COMM, 'fail', s => put('실패', s)); wrap(COMM, 'done', s => put('완료', s)); wrap(WAR, 'tip', s => put('도움말', s)); wrap(COMM, 'note', (a, b) => put('알림', a, b)); wrap(WAR, 'btn', (id, s) => put('단추', id, s)); wrap(WAR, 'hide', id => WAR.S.btn[id] && !WAR.S.btn[id].hidden && put('단추 내림', id)); wrap(WAR, 'caption', s => put('자막', s)); wrap(WAR, 'fail', (s, id) => put('실패', s, id)); wrap(SCORE, 'play', s => put('곡', s)); wrap(SCORE, 'stop', () => put('곡 멎음')); wrap(SCORE, 'cut', () => put('곡 끊김')); wrap(post, 'cut', () => CUTS.push(CK));
 let FILL = { at: '', n: 0 }; window.look_ = dt => { CK += dt; const w = fight, S = SCENE.S, a = [TOUR.S.id, TOUR.S.i, S.state, S.dark ? '암전' : '', CODA.S.on ? CODA.id || '' : '', WAR.S.on ? WAR.S.n : '-', WAR.S.state].join(' '); if (a !== key) { put('자리', a); key = a; } if (w?.play && WAR.S.on) { if (w.me.hp < hp - .5 && hp - w.me.hp < 99) put('맞음', hp | 0, w.me.hp | 0); const at = TOUR.S.id + '.' + TOUR.S.i; if (FILL.at === at && !RISE.S.on && (w.me.hp > hp + 3 || w.me.ammo > FILL.n + 5)) put('채워짐', at, WAR.S.n, '체력', hp | 0, w.me.hp | 0, '탄', FILL.n, w.me.ammo); FILL = { at, n: w.me.ammo }; hp = w.me.hp; const h = w.play.h; if (h !== H_.h) { if (H_.h && CK - H_.t > 14) put('공격이 길다', H_.m, +(CK - H_.t).toFixed(1)); H_.h = h; H_.t = CK; H_.m = h ? h.mode + ' ' + h.o.slot : ''; } if (w.play.kills !== k) { put('격추', w.play.kills, '내가', w.play.mine); k = w.play.kills; } for (const o of w.us || []) { if (alive[o.slot] && !o.alive && !o.sunk) put('우리 편 떨어짐', o.slot, o.why); alive[o.slot] = o.alive; } } }; }"""
# 화면에 나오는 글자를 지켜본다. 캔버스에 쓰는 것은 fillText 에서, 나머지는 보이는 글에서
TONGUE = """l => { const seen = {}, put = (k, s, ...a) => { const q = k + s, o = seen[q] ||= { t: CK }; if (!o.on && CK - o.t >= (k === '넘침' ? .7 : 0)) { o.on = 1; LOG.push([+CK.toFixed(2), k, s, ...a]); } }, K = /[가-힣]/, P = CanvasRenderingContext2D.prototype, f = P.fillText; P.fillText = function (s, x, y, ...r) { s = String(s); if (this.canvas.isConnected && this.globalAlpha > .1) { if (l !== 'ko' && K.test(s)) put('한글', s); const m = this.getTransform(), w = this.measureText(s).width * m.a, a = this.textAlign, x0 = m.a * x + m.e - (a === 'center' ? w / 2 : a === 'right' || a === 'end' ? w : 0), c = this.canvas; if (m.b === 0 && y * m.d + m.f > 0 && y * m.d + m.f < c.height && x0 + w > 0 && x0 < c.width && (x0 < -2 || x0 + w > c.width + 2)) put('넘침', s, Math.round(x0 / m.a), Math.round((x0 + w) / m.a)); } return f.call(this, s, x, y, ...r); };
 const lk = look_; let dk = 0; window.look_ = dt => { lk(dt); dk = SCENE.outer() && (+$('dark').style.opacity > .03 || +$('hurt').style.opacity > .15) ? dk + dt : 0; if (dk > .7) put('어두움', (CODA.S.on && CODA.id || '밖에서') + CK.toFixed(0), $('dark').style.opacity, $('hurt').style.opacity); if (l !== 'ko') for (const q of document.body.innerText.split('\\n')) if (K.test(q) && q.trim() !== '한국어') put('한글', q.trim()); for (const e of document.querySelectorAll('button, #dkCard, #dkCard *, #ffFact, #ffFact p, .ffB span, #ffCap, h1, h2')) { if (!e.offsetParent || !e.textContent.trim()) continue; const r = e.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) && +getComputedStyle(e).opacity > .1) put('넘침', e.textContent.trim().slice(0, 60), Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.bottom)); else if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth && getComputedStyle(e).overflowX !== 'visible') put('넘침', e.textContent.trim().slice(0, 60), e.scrollWidth, e.clientWidth); } }; }"""
CLICK = "() => { const e = document.getElementById('dkGo'); if (e && e.offsetParent && DESK.S.u > (DESK.S.id === 'r' ? %s : 1.4) && !DESK.S.go) { LOG.push([+CK.toFixed(2), '누름', e.textContent.trim().slice(0, 20)]); e.click(); } }"
STATE = "() => { const w = fight, P = w?.play; return { id: TOUR.S.id, i: TOUR.S.i, st: SCENE.S.state, dark: !!SCENE.S.dark, coda: CODA.S.on ? CODA.id || '' : '', war: WAR.S.on, part: WAR.S.n, T: +(P?.t || 0).toFixed(1), hp: w?.me?.hp | 0, V: Math.round(w?.me?.V || 0), h: Math.round((w?.me?.pos[1] || 0) - (w?.me?.ground || 0)), run: !!P?.run, n: LOG.length, cut: CUTS[CUTS.length - 1] || 0, ck: CK }; }"
def stamp(path, s):
    from PIL import Image, ImageDraw
    im = Image.open(path).convert('RGB'); d = ImageDraw.Draw(im); d.rectangle([0, im.height - 15, 8 + 6.2 * len(s), im.height], fill=(0, 0, 0)); d.text((4, im.height - 13), s, fill=(255, 220, 90)); im.save(path, quality=86)
def main():
    out = os.environ.get('CS_OUT', 'work/out/'); os.makedirs(out, exist_ok=True); L = Lab(q['port'], '?1950&test', w=q['w'], h=q['h'], dpr=q['dpr'], ios=not q['pc'], touch=not q['pc'], out=out, ls={'check-six-1950': {'gfx': str(q['gfx'])}, **({'dogfight-prefs': {'v': 1, 'lang': q['lang']}} if q['lang'] != 'ko' else {})}); L.g.set_default_timeout(600000); L.ready(t=600000); L.hold()
    L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); const t = WAR.take; WAR.take = () => { const o = post.draw; post.draw = R0; try { t(); } finally { post.draw = o; } }; }"); (L.ev(play1.AUTO), L.ev("() => { AP.dodge = 1; AP.skill = 1; }")) if q['duel'] else 0; L.ev(mis.BOT, mis.KIND[q['kind']]); L.ev(HOOK); L.ev(TONGUE, q['lang'])
    if q['js']: L.ev(q['js'])
    L.step(2); L.ev("([n, i, p]) => TOUR.start(n, i, p)", q['at']); t0 = time.time(); P = []; nxt = .6; done_cut = 0; shown = 0; idle = 0; ends = ''
    F = open(f"{out}{q['name']}.log", 'w')
    def flush():
        nonlocal shown
        for e in L.ev("n => LOG.slice(n)", shown): F.write(' '.join(json.dumps(x, ensure_ascii=False) if isinstance(x, (dict, list)) else str(x) for x in e) + '\n'); shown += 1
        F.flush()
    while True:
        s = L.ev(STATE); t = s['ck']
        if t >= q['cap']: ends = '시간'; break
        if q['to'] and [s['id'], s['i']] >= q['to']: ends = '도착'; break
        if s['dark']: L.g.wait_for_timeout(120); L.step(1, 30); L.ev("() => look_(0)"); idle += 1          # 다음 것을 받는 어두운 화면. 시계는 세지 않는다
        elif s['coda']: idle = 0; L.step(3, 12); L.ev("() => look_(.25)")
        else: idle = 0; L.step(15, 60); L.ev("() => look_(.25)")
        if idle > 900: ends = '멈춤'; break
        if q['read']: L.ev(CLICK % q.get('stay', 4))
        if q['kill'] is not None and t >= q['kill'] and int(t * 4) % 6 == 0: L.ev("() => { const P = fight.play; if (WAR.S.on && P.prowl) for (const o of fight.them) if (o.alive && !o.sunk && !o.rail) { o.guard = 1; o.hp = 0; o.why = 'fire'; o.hitBy = { by: fight.me, how: 'gun', t: fight.t }; } }")
        fresh = q['cut'] and s['cut'] > done_cut and t - s['cut'] > .55
        if not s['dark'] and (t >= nxt or fresh) and q['from'] <= t <= q['until']:
            L.ev("() => draw_(true)"); L.step(2 if s['coda'] else 3, 60); f = L.shot(f"{q['name']}_f{len(P):03d}", 88); L.ev("() => draw_(false)"); stamp(f, f"{t:.1f}  {s['id']}.{s['i']} {s['coda'] or 'p' + str(s['part'])} hp{s['hp']} V{s['V']} h{s['h']}"); P.append(f); nxt = (t if t >= nxt else nxt) + (q['every'] if t >= nxt else 0); done_cut = max(done_cut, s['cut']) if fresh else done_cut
        if s['n'] > shown: flush()
        if L.errs: F.write('오류 ' + json.dumps(L.errs[:3], ensure_ascii=False) + '\n'); print('오류', L.errs[:3], flush=True); L.errs.clear(); q['bad'] = q.get('bad', 0) + 1
        if q.get('bad', 0) > 5: ends = '오류'; break
        if s['st'] == 'end' or s['st'] == 'cover': ends = '끝'; break
    flush(); s = L.ev(STATE); F.write(f"끝 {ends} {json.dumps(s, ensure_ascii=False)}\n봇 {json.dumps(L.ev('() => [BOT.moves, BOT.flicks, BOT.pressed]'), ensure_ascii=False)}\n"); F.close(); n = q['cols'] * q['rows']
    for k in range(0, len(P), n): sheet(P[k:k + n], f"{out}{q['name']}_{k // n + 1}.jpg", cols=q['cols'], w=q['cell'])
    for f in P: os.remove(f)
    print(q['name'], ends, s, len(P), '장', round(time.time() - t0), '초', flush=True); L.close()
if __name__ == '__main__': main()

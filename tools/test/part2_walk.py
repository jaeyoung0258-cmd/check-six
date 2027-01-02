"""2편을 처음 하는 사람처럼 이어서 해 본다. 표지에서 임무를 누르고, 이야기, 싸움, 보고서, 별, 다음 임무의 첫 장면까지 그대로 지나가면서 무엇이 언제 나왔는지 적고 찍는다
  python3 tools/test/part2_walk.py 시작임무 끝임무 이름 [솜씨] [찍는 간격]      끝임무에 들어가 이야기가 끝나면 멈춘다. 0 이면 표지로 돌아올 때까지
 환경 변수 FLY=1 이면 시작임무의 나는 부분부터, WIN=초 이면 싸움이 시작되고 그 초에 적을 모두 떨어뜨림(장면만 볼 때), GFX, W, H, CELL(한 칸 너비), SAY=1 이면 모든 말을 적음
 MASH=씨앗 이면 자동 조종 위에 아무렇게나 누르는 손을 얹음(기동을 쉬지 않고 튕기고, 스틱을 휘젓고, 나온 단추를 아무 때나 누름). GOD=1 이면 죽지 않음. 장면으로 넘어가는 순간에 기동 중이어도 튕기지 않는지 볼 때
 CS_OUT 아래에 <이름>.log 와 <이름>_1.jpg … (한 장에 스무 칸)를 남긴다. 끝에 아무 일도 없이 지나간 틈을 적는다"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from part2 import lab, KIND, BOT
from part2_stat import FAST
from lab2 import Lab, sheet
HOOK = """() => { window.LOG = []; window.CK = 0; window.CUT = 0; const put = (k, ...a) => LOG.push([+CK.toFixed(1), k, ...a]), wrap = (o, f, h) => { const z = o[f]; if (typeof z === 'function') o[f] = (...a) => { h(...a); return z.apply(o, a); }; };
 const st = COMM.step; let last = null, key = ''; COMM.step = dt => { st(dt); CK += dt; const c = COMM.S.cur; if (c !== last) { if (c) put('말', (LINES.WHO[c.who] || [''])[0], c.s); last = c; } }; wrap(COMM, 'goal', s => s && put('목표', s)); wrap(COMM, 'fail', s => put('실패', s)); wrap(COMM, 'done', s => put('완료', s)); wrap(WAR, 'btn', (id, s) => put('단추', s)); wrap(post, 'cut', () => { CUT = CK; put('화면 바뀜'); });
 window.look_ = () => { const a = [TOUR.S.id, TOUR.S.i, SCENE.S.state, SCENE.S.dark ? '암전' : '', CODA.S.on ? CODA.id || '' : '', RISE.S.on ? '여는 장면' : '', document.getElementById('rp75') ? '보고서' : '', ffFact.hidden ? '' : '있었던 일'].join(' '); if (a !== key) { put('자리', a); key = a; } }; }"""
STATE = "() => { const w = fight, P = w?.play; return { id: TOUR.S.id, i: TOUR.S.i, st: SCENE.S.state, dark: !!SCENE.S.dark, coda: CODA.S.on ? CODA.id || '' : '', rise: !!RISE.S.on, card: !!document.getElementById('rp75'), fact: !ffFact.hidden, war: WAR.S.on && !CODA.S.on && !!P?.run && !RISE.S.on && !WAR.S.shot && !P.mute && !P.peace && !document.getElementById('rp75'), T: +(P?.T || 0).toFixed(0), hp: w?.me?.hp | 0, n: LOG.length, ck: CK, cut: CUT }; }"
KILL = "() => { for (const o of fight.them) if (o.alive && !o.sunk) { o.hp = 0; o.why = 'msl'; o.hitBy = { by: fight.me, how: 'msl', t: fight.t }; } }"
MASH = """([seed, god]) => { let r = seed * 7919 + 13; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, real = SCENE.keys, IDS = ['break', 'scissors', 'immel', 'splits', 'hiyo', 'loyo', 'barrel', 'spiral', 'break']; window.MASHED = { moves: 0, btn: 0, on: 0 }; let nx = 0, tk = 0, kx = 0, ky = 0, f = false, wild = 0;
 SCENE.keys = () => { const k = real(), dt = WAR.S.dt || 1 / 60; if (!WAR.S.on || CODA.S.on || !fight?.play) return k; nx -= dt; tk -= dt; if (tk < 0) { tk = .2 + R() * 1.6; wild = R() < .45; kx = R() * 2 - 1; ky = R() * 2 - 1; f = R() < .6; }
  if (nx < 0) { nx = .2 + R() * 2.2; if (!$('moves')?.hidden || R() < .5) { doMove(IDS[R() * IDS.length | 0]); MASHED.moves++; } for (const id in WAR.S.btn) if (!WAR.S.btn[id].hidden && R() < .3) { WAR.press(id); MASHED.btn++; } } if (wild && !fight.play.hold && !WAR.S.shot) { k.x = kx; k.y = ky; k.fire = f; } return k; };
 const st = COMM.step; COMM.step = dt => { st(dt); if (god && WAR.S.on && fight?.me && fight.me.hp < 30) fight.me.hp = 60; if (fight?.me?.move) MASHED.on += dt; }; }"""
def main():
    a = sys.argv; first, last, name = int(a[1]), int(a[2]), a[3]; kind = a[4] if len(a) > 4 else 'mid'; every = float(a[5]) if len(a) > 5 else 3; cell = int(os.environ.get('CELL', 480)); win = float(os.environ['WIN']) if os.environ.get('WIN') else None
    L = Lab(8130, os.environ.get('Q', '?1975'), w=int(os.environ.get('W', 844)), h=int(os.environ.get('H', 390)), dpr=1, ios=True, ls={'check-six-1975': {'gfx': os.environ.get('GFX', '1')}}); L.g.set_default_timeout(400000); L.ready(t=300000); t0 = time.time()
    L.ev("() => new Promise(r => { const t = setInterval(() => { if (SCENE.S.state === 'cover' && WAR.S.on && !SCENE.S.dark) { clearInterval(t); r(); } }, 200); })"); L.hold(); L.ev(BOT, KIND[kind]); L.ev('() => { window.sees_ = WAR.VIEW.sees; }'); L.ev(FAST); L.ev(HOOK); os.environ.get('MASH') and L.ev(MASH, [int(os.environ['MASH']), int(os.environ.get('GOD', 0))]); L.ev("() => { window.note_ ||= () => {}; { const d = post.draw; window.DRAW = true; post.draw = (...a) => DRAW ? d.apply(post, a) : undefined; window.draw_ = on => { window.DRAW = on; }; } draw_(false); }")
    if os.environ.get('FLY'): L.ev('m => { TOUR.start(m, TOUR2.flyAt(m), 0); }', first)
    else: L.step(2, 30); L.ev("n => { document.querySelectorAll('#ffList button')[n].click(); }", first - 101)
    P, nxt, shown, idle, card, mic, done, seen, fact, war0, end = [], .5, 0, 0, 0, 0, 0, 0, 0, None, ''
    out = os.environ.get('CS_OUT', '/tmp/part2/'); F = open(f'{out}{name}.log', 'w', encoding='utf8')
    def flush():
        nonlocal shown
        for e in L.ev('n => LOG.slice(n)', shown): F.write(' '.join(str(x) for x in e) + '\n'); shown += 1
        F.flush()
    while time.time() - t0 < float(os.environ.get('LIMIT', 900)):
        s = L.ev(STATE); t = s['ck']
        if s['st'] == 'cover' and seen: end = '표지'; break
        if last and s['id'] == last and s['war'] and last != first: end = '도착'; break
        if s['dark']: L.g.wait_for_timeout(100); L.step(1, 30); L.ev('() => look_()'); idle += 1; seen = 1
        elif s['war']:
            idle = 0; seen = 1; war0 = t if war0 is None else war0; L.ev('() => { fast_(60); if (SAGA.S.st) SAGA.S.st.t += 1; look_(); }')
            if win is not None and t - war0 > win and int(t) % 2 == 0: L.ev(KILL)
        elif s['fact']:          # 실제로 있었던 일 한 장. 진짜 시계로 넘어가므로, 조금 기다렸다가 눌러서 넘긴다
            L.g.wait_for_timeout(150); L.step(1, 30); L.ev('() => look_()'); fact += 1; idle = 0
            if fact == 9: L.ev("() => dispatchEvent(new PointerEvent('pointerdown'))")
        else: idle = 0; fact = 0; L.step(6, 24); L.ev('() => { CK += 0; look_(); }'); war0 = None if not s['war'] else war0
        if idle > 900: end = '멈춤'; break
        if s['card']:
            card = card or t
            if t - card > 7: L.ev("() => document.querySelector('#rp75 button')?.click()"); card = t + 99
        else: card = 0
        m = L.ev("() => WAR.S.btn.mic && !WAR.S.btn.mic.hidden ? 1 : 0")
        if m: mic = mic or t
        else: mic = 0
        if m and t - mic > .9: L.ev("() => WAR.press('mic')"); mic = t
        fresh = s['cut'] > done and t - s['cut'] > .5; gap = every if not s['war'] else max(every * 5, 15)
        if not s['dark'] and (t >= nxt or fresh):
            L.ev('() => { const s = WAR.VIEW.sees; WAR.VIEW.sees = sees_; draw_(true); window.S1 = s; }'); L.step(3, 60); f = L.shot(f'{name}_f{len(P):03d}', 88); L.ev('() => { draw_(false); WAR.VIEW.sees = S1; }')
            from PIL import Image, ImageDraw
            im = Image.open(f).convert('RGB'); d = ImageDraw.Draw(im); c = f"{t:.1f}s {s['id']}.{s['i']} {s['coda']}{'싸움' if s['war'] else ''}".encode('ascii', 'ignore').decode(); d.rectangle([0, 0, 8 + 6.3 * len(c), 14], fill=(0, 0, 0)); d.text((4, 2), c, fill=(255, 220, 90)); im.save(f, quality=86); P.append(f); nxt = t + gap; done = max(done, s['cut'])
        if s['n'] > shown: flush()
        if L.errs: F.write('오류 ' + json.dumps(L.errs[:3], ensure_ascii=False) + '\n'); print('오류', L.errs[:3], flush=True); break
    flush(); F.close()
    for k in range(0, len(P), 20): sheet(P[k:k + 20], f'{out}{name}_{k // 20 + 1}.jpg', cols=4, w=cell)
    for f in P: os.remove(f)
    R = [l.split(' ', 2) for l in open(f'{out}{name}.log', encoding='utf8') if l[0].isdigit()]; G = [(round(float(b[0]) - float(a[0]), 1), a[0], ' '.join(a[1:]).strip()[:40]) for a, b in zip(R, R[1:]) if float(b[0]) - float(a[0]) > 5]
    os.environ.get('MASH') and print('누른 것', L.ev('() => MASHED'))
    print(name, end or '시간', len(P), '장', round(time.time() - t0), '초', '| 조용한 틈:', [g for g in G][:14], flush=True); L.close()
if __name__ == '__main__': main()

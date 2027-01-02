"""기동 の間、自分の機体が画面から消えないか、地面に隠れないか、カメラが急に回らないかを、絵を描かずに数える
  python3 cam.py [싸움=12] [초=40] [씨앗=1] [alt=300-6000] [size=874x402] [input=0] [view=0]
  自由対戦で機動を次々につないで 30 fps で進め、機動のカメラ(flair.js)が働いている場面だけを数える。alt を低くすると(200-900)、谷や地面の近くを飛ぶ
  급강하 は相手より高くないと押せないので、そこだけは先にスティックを引いて上がってから押す(10 秒で届かなければ、あきらめる)
  input=1 なら時々スティック、적 보기、사격 も触り、view=1 なら視点も切り替える。SITE=直す前のフォルダー を付けて同じ씨앗で走らせると、前後を比べられる
  見る所: 화면 밖 と 땅에 가림 は 0 に近いほどよい。도는 빠르기 は 1 秒に 9 ラジアンを超えると目が回る"""
from pad import *
MOVES = ['boom', 'hiyo', 'loyo', 'break', 'barrel', 'scissors', 'spiral', 'immel', 'splits', 'extend']; PAIRS = ['p51:yak9p', 'f86:mig15', 'f16c:mig29', 'f5e:mig21', 'f4e:mig23', 'f15k:mig29', 'kf21:mig29', 'fa50:su25']
pos, o = args(alt='300-6000', size='874x402', input=0, view=0); games, secs, seed = int(pos[0]) if pos else 12, float(pos[1]) if len(pos) > 1 else 40, int(pos[2]) if len(pos) > 2 else 1; low, high = (float(v) for v in o['alt'].split('-')); W, H = size(o['size']); R = random.Random(seed)
SAME = "s => { let a = s >>> 0; Math.random = () => { a = a + 0x6D2B79F5 >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }"      # 毎回同じ試合になるように
# 機体の6点(中心, 機首, 尾, 両翼端, 尾翼の先)が画面に何個あるか、地面に遮られていないのが何個かを見る
EYE = """() => { window.requestAnimationFrame = () => 0; POWER.draw = () => {}; GUIDE.frame = () => {}; let last = null;
  const look = () => { const me = fight.me, v = vis(me), L = me.p.len, b = me.p.b, c = view.pos, P = [v.pos, mad(v.pos, v.n, L * .48), mad(v.pos, v.n, -L * .45), mad(v.pos, v.r, b * .48), mad(v.pos, v.r, -b * .48), mad(mad(v.pos, v.n, -L * .40), v.u, L * .18)]; let on = 0, clear = 0;
    for (const p of P) { const s = spot(p); if (s.z > 1 && s.x >= 0 && s.x <= W && s.y >= 0 && s.y <= H) on++; let ok = 1; for (let i = 1; i < 48 && ok; i++) { const k = i / 48, x = c[0] + (p[0] - c[0]) * k, y = c[1] + (p[1] - c[1]) * k, z = c[2] + (p[2] - c[2]) * k; if (Math.max(groundAt(x, z), 0) > y) ok = 0; } clear += ok; }
    const D = norm(sub(c, v.pos)), r = [FLAIR.S.w, on, clear, me.move ? me.move.id + me.move.st : '-', last ? between(last.D, D) : 0, last ? between(flat(last.U, view.fwd), view.up) : 0]; last = { D, U: view.up }; return r; };
  window.__up = 0; const climb = s => { const me = fight.me, low = boomLack(me, fight.foe) > 0 && (__up -= s) > 0 && !me.move; held[low && me.f[1] < .55 ? 'add' : 'delete']('KeyW'); if (!low) { __up = 0; doMove('boom'); } };
  window.__run = (n, ms) => { const L = []; for (let i = 0; i < n; i++) { if (__up > 0 && fight && !fight.over && fight.me.alive && fight.foe) climb(ms / 1000); beat(lastT + ms); if (!fight || mode !== 'fight' || fight.over || !fight.me.alive) return L; for (const q of fight.all) q.hp = 100; const r = look(); if (r[0] > .02 && !cam.pit) L.push(r); } return L; }; }"""
BEGIN = "o => { prefs.me = o.me; prefs.foe = o.foe; prefs.map = o.map; const M = MAPS[o.map], w = newFight({ ...o, us: o.n, them: o.n, assist: true, at: M.spots[o.spot % M.spots.length] }); w.alt = o.alt; w.map = o.map; w.limit = 1e9; begin(w); view.open = 0; GRIP.S.chase = 2; moveCamera(0, true); }"
HAND = "([a, b, c, v]) => { for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) held.delete(k); if (a) held.add(a); thumb.look = !!b; thumb.fire = !!c; if (v && fight && !fight.over) toggleView(); }"
n = off = hid = fast = flip = 0; spin, roll, ex, by, quick = [], [], [], {}, {}
with Pad(W, H) as p:
    ev = p.ev; ev("crew().then(() => 0)"); ev(SAME, seed); ev(EYE)
    for g in range(games):
        pair = R.choice(PAIRS); me, foe = pair.split(':'); ev('L => Promise.all(L.map(k => needKit(k))).then(() => 0)', [me, foe]); q = dict(me=me, foe=foe, map=R.randrange(6), start=R.choice(['behind', 'front', 'front']), alt=R.uniform(low, high), seed=R.randrange(1, 10**6), spot=R.randrange(3), n=R.choice([1, 1, 1, 2]), skill=R.choice(['rookie', 'vet']), arms=R.random() < .2); ev(BEGIN, q); t, nxt = 0, 1.0
        while t < secs:
            if t >= nxt: ev("([m, s]) => { if (fight && !fight.over && fight.me.alive) m === 'boom' && typeof boomLack === 'function' ? __up = 10 : doMove(m, s === null ? undefined : s); }", [R.choice(MOVES), R.choice([None, None, 1, -1])]); nxt = t + R.choice([.6, 1.2, 2.5, 4, 6, 9])
            if o['input']: ev(HAND, [R.choice([None] * 7 + ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']), R.random() < .12, R.random() < .15, o['view'] and R.random() < .006])
            for w, on, clear, mv, a, b in ev('([n, m]) => __run(n, m)', [9, 1000 / 30]):
                n += 1; a *= 30; b *= 30; spin.append(a); roll.append(b); off += on <= 3; hid += clear <= 3; fast += a > 9; flip += b > 8
                if a > 9 or b > 8: quick[mv] = quick.get(mv, 0) + 1
                if on <= 3 or clear <= 3: by[mv] = by.get(mv, 0) + 1; len(ex) < 6 and ex.append((pair, f'맵 {q["map"]}', f'{t:.1f}초', mv, f'보이는 점 {on}/6, 안 가린 점 {clear}/6'))
            t += .3
            if ev("!fight || mode !== 'fight' || !!fight.over || !fight.me.alive"): break
    top = lambda L, k: round(sorted(L)[min(len(L) - 1, int(len(L) * k))], 1) if L else 0; pc = lambda v: f'{v} ({100 * v / max(1, n):.2f}%)'
    print(f'장면 {n}  화면 밖 {pc(off)}  땅에 가림 {pc(hid)}'); print(f'둘레를 도는 빠르기(rad/s) 99% {top(spin, .99)}, 99.9% {top(spin, .999)}, 최고 {top(spin, 1)}, 9 넘음 {fast}   기울기가 도는 빠르기 99.9% {top(roll, .999)}, 최고 {top(roll, 1)}, 8 넘음 {flip}')
    if quick: print('급하게 돈 기동과 단계', dict(sorted(quick.items(), key=lambda q: -q[1])))
    if by: print('문제가 난 기동과 단계', dict(sorted(by.items(), key=lambda q: -q[1]))); print('\n'.join('  ' + ' '.join(e) for e in ex))
    sys.exit(result(p.errs))

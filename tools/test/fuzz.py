"""指3本ででたらめに触って遊び続け、手を全部離した時に押されたまま残る物がないか、エラーが出ないかを見る
  python3 fuzz.py free|team|run|vs [秒] [種]      자유 대전 の1対1、2対2、연속 출격、맞대결(練習の相手)。既定は 60 秒
  はじく、引きずる、2本同時、一時停止、画面を離れる、まで混ぜる。stick.py は信号が抜けた時だけを見る物で、こちらは釦どうしの組み合わせを見る"""
from pad import *
pos, _ = args(); kind, secs, seed = pos[0] if pos else 'free', float(pos[1]) if len(pos) > 1 else 60, int(pos[2]) if len(pos) > 2 else 1; R = random.Random(seed); seen, did = {}, {}
HELD = "JSON.stringify({ 스틱: stick.id !== null, 헛엄지: stick.mute, 사격: thumb.fire, 미사일: thumb.msl, 플레어: thumb.flare, 감속: thumb.brake, 레버: GRIP.S.id !== null, '적 보기': !!GRIP.S.lookAt && !GRIP.S.latch, 따라가기: !!GRIP.S.at, 방향판: !$('moves').hidden, 기동: $('move').classList.contains('hit') })"
if kind not in ('free', 'team', 'run', 'vs'): sys.exit(__doc__)
with Pad() as p:
    ev = p.ev; clip = lambda x, y: (min(870, max(3, x)), min(399, max(3, y)))
    if kind == 'run': ev('startRun(0, { era: 2, no: 8, wave: 0 }); 0'); p.until("mode === 'fight' && !!fight?.run && !RU.busy", 120000)
    elif kind == 'vs': ev("MEET.own.duo = 0; MEET.open(); 0"); p.wait(2500); ev("$('mtSpar').click(); 0"); p.until("$('meet').classList.contains('ride') && !PICKUI.busy", 90000); ev("$('mtGo').click(); 0"); p.until("mode === 'fight' && !!fight?.net", 120000)
    else: again = lambda: p.start(start='behind', us=1 if kind == 'free' else 2, them=1 if kind == 'free' else 2, alt=4500); again()
    ev("setInterval(() => { if (fight && mode === 'fight') { fight.me.hp = Math.max(fight.me.hp, 70); fight.me.fire = 0; if (!fight.net) fight.limit = 9999; } }, 100); 0"); t0 = time.time(); n = 0
    while time.time() - t0 < secs:
        n += 1; r, i = R.random(), R.randrange(3)
        if ev('mode') != 'fight':
            if kind in ('run', 'vs'): print('싸움 끝', ev('mode'), f'{time.time() - t0:.0f}초'); break
            [p.up(q) for q in list(p.F)]; again(); did['새 싸움'] = did.get('새 싸움', 0) + 1; continue
        if ev('!!RU.pick'):      # 강화 고르기
            [p.up(q) for q in list(p.F)]; p.wait(700); ev("$('cards').querySelector('button')?.click(); 0"); p.wait(900); did['강화'] = did.get('강화', 0) + 1; continue
        if r < .10 and i not in p.F:
            x, y, w, _ = p.at('move')
            if w > 2: a, d = R.uniform(0, 6.28), R.uniform(10, 70); x, y = x + R.gauss(0, 12), y + R.gauss(0, 12); p.down(i, x, y); R.random() < .3 and p.wait(220); p.move(i, x + d * math.cos(a) / 2, y + d * math.sin(a) / 2); p.move(i, x + d * math.cos(a), y + d * math.sin(a)); p.up(i); m = ev("fight?.me?.move?.id || '-'"); seen[m] = seen.get(m, 0) + 1
        elif r < .45 and i not in p.F:
            k = R.choice(['fire', 'fire', 'msl', 'flare', 'look', 'chase', 'boom', 'thr', 'move', 'swap', 'order', None, None, 'stick', 'stick'])
            if k is None: p.down(i, R.uniform(4, 870), R.uniform(80, 398))
            elif k == 'stick': p.down(i, R.uniform(180, 330), R.uniform(220, 390))
            else: x, y, w, _ = p.at(k); w > 2 and p.down(i, *clip(x + R.gauss(0, 16), y + R.gauss(0, 16)))
        elif r < .80 and i in p.F: x, y = p.F[i]; p.move(i, *clip(x + R.uniform(-50, 50), y + R.uniform(-50, 50)))
        elif r < .96 and i in p.F: p.up(i)
        elif .96 <= r < .97: [p.up(q) for q in list(p.F)]; ev('pause(true); 0'); p.wait(120); ev('pause(false); 0'); did['멈춤'] = did.get('멈춤', 0) + 1
        elif .97 <= r < .975: ev("dispatchEvent(new Event('blur')); 0"); p.wait(60); ev('if (paused) pause(false); 0')
        if R.random() < .06:
            [p.up(q) for q in list(p.F)]; p.wait(40); held = lambda: [k for k, v in json.loads(ev(HELD)).items() if v]; left = held(); did['다 뗌'] = did.get('다 뗌', 0) + 1
            if left == ['방향판']: p.wait(2000); left = held()      # 軽く押した板は 1.8 秒だけ残る。それより長く残れば誤り
            if ev("mode === 'fight' && !RU.pick"): left and ok(False, '다 뗐는데 눌린 채 남음', left)
    print(kind, f'동작 {n}번, 튕긴 뒤 걸린 기동', seen, did); sys.exit(result(p.errs))

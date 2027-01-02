"""機動を1つ始めて、少しずつ進めながら撮り、1枚に並べる。機動の形、カメラ、飛行機雲や光の具合を目で見る時に
  python3 film_move.py <기동> [f86:mig15] [at=14] [sec=8] [gap=.5] [size=874x402] [sit=] [alt=3000] [n=1] [seed=7] [hour=late] [cols=4] [up=] [big=] [dpr=1] [view=out] [gfx=] [mov=0] [name=]
      예: python3 film_move.py boom f16c:mig29 sec=10 up=1.2      python3 film_move.py splits f86:mig15 sit=high size=1366x768
  기동 は boom hiyo loyo break barrel scissors spiral immel splits extend。編隊の機動 cross split sand brack drag は n=2
  at 秒まで自動操縦で戦わせてから始める。機動が始まらなければ(理由が出る)at か seed を変えるか、sit に訓練の状況(guns rush over slow hot lag high pass tired)を入れてその姿勢から始める
  up は、相手より上に置く高さ(급강하 に要る高さの倍)。급강하 は相手より高くないと始まらないので、何も書かなければ 1.2
  big=4,9 と書けば、その番号のコマを、元の大きさのまま film_<name>_4.png にも残す。dpr=2 にすると、細い線まで実機に近い。view=pit は操縦席から。gfx=2 は画質の段(0〜3)。撮る間は、遅くても画を粗くしない
  mov=1 なら、並べる代わりに、釦を押す1秒前から sec 秒までを毎秒 30 コマの動画 film_<name>.mp4 にする(ffmpeg が要る。音は入らない)。ちらつきや、カメラの跳ねは、止めた絵では分からない
  コマの下の数字: 番号, 機動と段階, w カメラの効き, off 機首から相手までの角度, r 距離, k 急降下の見せ方の強さ(plunge.js)。画像は film_<name>.jpg"""
from pad import *
from PIL import Image, ImageDraw
import subprocess
pos, o = args(at=14.0, sec=8.0, gap=.5, size='874x402', sit='', alt=3000, n=1, seed=7, hour='late', cols=4, up=0.0, big='', dpr=1, view='out', gfx='', mov=0, name=''); mid = pos[0] if pos else sys.exit(__doc__); pair = pos[1] if len(pos) > 1 else 'f86:mig15'; (w, h), (me, foe) = size(o['size']), pair.split(':')
SET = """o => { const w = fight; paused = true; let n = 0; while (w.t < o.at && !w.over && n++ < 2e4) { stepFight(w, pilot(w.me, w.foe, { x: 0, y: 0, help: 1, quick: 2.4, fire: false }, 'auto', STEP, w), STEP); w.fx.length = 0; for (const p of w.all) p.hp = 100; }
  if (o.sit) { const D = stageDrill(o.sit, { me: o.me, foe: o.foe, skill: 'rookie', seed: o.seed, at: [w.me.pos[0], w.me.pos[2]], assist: true }); for (const [a, b] of [[w.me, D.me], [w.foe, D.foe]]) Object.assign(a, { pos: b.pos.slice(), f: b.f.slice(), u: b.u.slice(), cu: b.cu.slice(), nose: b.nose.slice(), V: b.V, n: b.n, best: b.best, Vs: b.Vs, trace: [], move: null, stall: 0, w: 0 }); Object.assign(w.foe.ai, D.foe.ai); w.hot = true; w.drill = null; }
  if (o.up) w.me.pos[1] = w.foe.pos[1] + boomNeed(w.me, w.foe) * o.up;
  paused = false; for (const p of w.all) showPlane(p.slot, p, 0, true); GRIP.S.chase = 2; GUIDE.frame = () => {}; GUIDE.hide(); moveCamera(0, true);
  window.requestAnimationFrame = () => 0; const D = POWER.draw; let skip = 1; POWER.draw = () => { if (!skip) D(); }; window.__go = (n, ms) => { POWER.S.rest = 1e9; for (let i = 0; i < n; i++) { skip = i < n - 1; beat(lastT + ms); for (const q of fight.all) q.hp = Math.max(q.hp, 60); } }; }"""
NOW = "(() => { const s = aimAt(fight.me, fight.foe, 0); return [fight.me.move ? fight.me.move.id + fight.me.move.st : '-', +FLAIR.S.w.toFixed(2), +s.off.toFixed(2), Math.round(s.r), !!fight.over, (PLUNGE.S.k ? ' k' + PLUNGE.S.k.toFixed(2) : '') + (FLAIR.S.slow ? ' SLOW' : '') + (fight.me.stall ? ' STALL' : '')]; })()"
with Pad(w, h, touch=w < 1000 or h > 800, draw=True, dpr=o['dpr']) as p:
    ev = p.ev; ev(f"(() => {{ prefs.hour = '{o['hour']}'; setHour('{o['hour']}'); prefs.view = '{o['view']}'; if ('{o['gfx']}') {{ prefs.gfx = '{o['gfx']}'; setGfx(); }} }})()"); p.start(pair, arms=False, us=o['n'], them=o['n'], alt=o['alt'], seed=o['seed'], keep=False); ev(SET, dict(at=o['at'], sit=o['sit'], seed=o['seed'], me=me, foe=foe, up=o['up'] or (1.2 if mid == 'boom' else 0))); p.wait(300); ev('__go(20, 33)')
    if mid in ('cross', 'split', 'sand', 'brack', 'drag'): ev("band = 'pair'; 0")
    f = f"{OUT}film_{o['name'] or mid + '_' + me}"; F = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-vf', 'crop=trunc(iw/2)*2:trunc(ih/2)*2', f + '.mp4'], stdin=subprocess.PIPE) if o['mov'] else None
    def shoot(n):
        for _ in range(n): ev('__go(1, 1000 / 30)'); F.stdin.write(p.g.screenshot(type='jpeg', quality=92))
    if F: shoot(30)
    ev(f"doMove('{mid}'); 0"); got = ev('[fight.me.move?.id || null, note && note.s]'); print('시작', got); I, L = [], []
    if F: shoot(round(o['sec'] * 30)); F.stdin.close(); F.wait(); print('영상', f + '.mp4'); ok(got[0] is not None, '기동이 시작됨', got[1] or ''); sys.exit(result(p.errs))
    for i in range(int(o['sec'] / o['gap'])):
        ev(f"__go({max(1, round(o['gap'] * 30))}, {1000 / 30})"); q = ev(NOW); L.append(q); im = Image.open(io.BytesIO(p.g.screenshot(type='jpeg', quality=88))); I.append(im); str(i) in str(o['big']).split(',') and p.g.screenshot(path=f"{OUT}film_{o['name'] or mid + '_' + me}_{i}.png")
        if q[4]: break
    k = min(1, 1680 / (w * o['cols'])); W, H = int(w * k), int(h * k); out = Image.new('RGB', (W * min(o['cols'], len(I)), H * -(-len(I) // o['cols'])))
    for j, (im, q) in enumerate(zip(I, L)): im = im.resize((W, H), Image.LANCZOS); ImageDraw.Draw(im).text((4, H - 12), f'{j} {q[0]} w{q[1]} off{q[2]} r{q[3]}{q[5]}', fill=(255, 255, 0)); out.paste(im, (j % o['cols'] * W, j // o['cols'] * H))
    f = f"{OUT}film_{o['name'] or mid + '_' + me}.jpg"; out.save(f, quality=86); print('그림', f, out.size); print(' '.join(f'{j}:{q[0]}' for j, q in enumerate(L))); ok(got[0] is not None, '기동이 시작됨', got[1] or ''); sys.exit(result(p.errs))

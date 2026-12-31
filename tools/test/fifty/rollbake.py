"""終わりの名前の横で回す、撮っておいた物を作る。任務を1度飛ばして、ゲームが縮めたコマをそのまま受け取る。python3 rollbake.py ld1220|ld727|ld55|ld73|ld44 [솜씨] [초]
   -> war/f_*.webp と、roll.js の BASE_N"""
import sys, os, io, re, base64, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
import mis; from lab2 import *; from PIL import Image
def put(name, im, n):      # war/ 에 넣고, roll.js 의 칸 수를 고친다
    R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'); im.convert('RGB').save(f'{R}/war/f_{name[1:]}.webp', quality=64, method=6); p = f'{R}/roll.js'; s = open(p, encoding='utf-8').read(); s, k = re.subn(rf'({name}: )\d+', rf'\g<1>{n}', s); assert k == 1, k; open(p, 'w', encoding='utf-8').write(s); print(name, n, os.path.getsize(f'{R}/war/f_{name[1:]}.webp') // 1024, 'KB')
if sys.argv[1] == 'pick':      # TRY 로 여러 번 찍은 것 가운데 고른다: rollbake.py pick f55 a
    b = f'/home/claude/work/out/{sys.argv[2]}_{sys.argv[3]}'; put(sys.argv[2], Image.open(b + '.png'), int(open(b + '.txt').read())); sys.exit()
card = sys.argv[1]; kind = sys.argv[2] if len(sys.argv) > 2 else 'good'; lim = float(sys.argv[3]) if len(sys.argv) > 3 else 200; AT = {'ld44': (1, 0, 0, 'f418'), 'ld73': (2, 3, 0, 'f73'), 'ld1220': (3, 0, 1, 'f1220'), 'ld727': (7, 2, 1, 'f727'), 'ld55': (8, 0, 1, 'f55')}[card]
L = Lab(8130, '?1950', w=608, h=456, dpr=1, ios=True, ls={'check-six-1950': {'gfx': '1'}}); g = L.g; g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = renderer.render.bind(renderer); window.draw_ = on => { renderer.render = on ? R0 : () => {}; }; draw_(false); }"); L.ev(mis.BOT, mis.KIND[kind]); L.step(2); L.ev("([n, i, p]) => TOUR.start(n, i, p)", AT[:3]); t = 0
while t < lim:
    L.step(15, 60); t += .25
    if t % 15 == 0: print(round(t), L.ev("() => [WAR.S.n, fight?.play?.t, !!WAR.reel, CODA.id]"), flush=True)
    if card not in ('ld73', 'ld44') and L.ev("() => WAR.S.n") > AT[2] and L.ev("() => !!WAR.reel"): break
    if card == 'ld44' and L.ev("() => !!WAR.reel"): break
    if card == 'ld73' and L.ev("() => !!WAR.film"): L.ev("() => { WAR.reel = WAR.film; }"); break
print('찍힘', t, L.ev("() => WAR.reel && [WAR.reel.L.length, +WAR.reel.T.toFixed(2), +WAR.reel.fov.toFixed(1), 'good ' + (WAR.reel.good || 0).toFixed(3)]")); L.step(20, 60); L.ev("() => { for (const e of document.querySelectorAll('#hud, #ff, #pad')) e.style.opacity = 0; draw_(true); CODA.begin(['snap'], () => { window.OVER_ = 1; }); }")
while not L.ev("() => !!window.OVER_"): L.step(1, 30)
g.wait_for_function("c => !!ROLL.S.got[c]", arg=card, timeout=60000); r = L.ev("async c => { const q = ROLL.S.got[c], b = new Uint8Array(await q.b.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return { n: q.n, s: btoa(s), type: q.b.type }; }", card); im = Image.open(io.BytesIO(base64.b64decode(r['s']))).convert('L'); print(r['n'], r['type'], im.size, len(r['s']) * 3 // 4 // 1024, 'KB', L.errs[:3]); TRY = os.environ.get('TRY'); im.save(f'/home/claude/work/out/{AT[3]}{"_" + TRY if TRY else ""}.png'); L.close()
if TRY: open(f'/home/claude/work/out/{AT[3]}_{TRY}.txt', 'w').write(str(r['n'])); sys.exit()      # 여러 번 찍어 보고 고를 때
if AT[3] != 'f418': put(AT[3], im, r['n'])

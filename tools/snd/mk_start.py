"""출격 때의 시동 소리(war/start.mp3). 시동 전동기가 무겁게 돌리고, 몇 번 기침하다가 걸린다. 소리 만드는 법은 mk_dusk.py 의 발동기와 같다
     v12  머스탱(12기통)   rad  T-6 와 95식 연습기(9기통)       길이는 rise.js 의 ignite 와 맞춘다(1.55초에 걸린다)
   python3 tools/snd/mk_start.py [들어 볼 폴더]   war/start.mp3 와 rise.js 의 STAB 을 쓴다"""
import os, re, subprocess, sys, tempfile
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(HERE, 'mk_dusk.py'), encoding='utf8').read(); exec(compile(src[:src.index('def path(i, P):')], 'mk_dusk', 'exec'))
T, CATCH = 5.6, 1.55; lev = lambda x: float(np.sqrt(np.mean(np.asarray(x) ** 2)))
def engine(cyl, seed, idle, bright):
    code = src[src.index('def radial('):src.index('"""카메라에서 듣는 소리로')]; per = cyl / 2
    code = code.replace('4.5', str(per)).replace('% 9', f'% {cyl}').replace('range(9)', f'range({cyl})'); g = dict(globals()); g['CYL'] = [1., .9, .95, .84, 1.04, .92, .97, .86, .99, .90, 1.02, .88][:cyl] if cyl == 12 else CYL; g['LATE'] = [0, .3, -.2, .4, .1, -.3, .2, 0, -.1, .3, -.2, .1][:cyl] if cyl == 12 else LATE; exec(code, g)
    w = lambda t: np.where(t < .30, .02, np.where(t < CATCH, 1.15 * (.55 + .45 * np.abs(np.sin(t * 7.5))) * sm(.30, .55, t), 1.3 + (idle - 1.3) * sm(0, 1.25, t - CATCH) * (1 - .10 * np.exp(-np.maximum(0, t - CATCH - .9) / .5) * np.sin((t - CATCH) * 19))))
    fire = lambda q: 0. if q < CATCH - .42 else (.22 if q < CATCH else float(.55 + .45 * sm(0, .55, q - CATCH)) * 1.0 if q < CATCH + .55 else 1.0); pop = lambda q: .30 if CATCH - .42 < q < CATCH + .5 else .05 if q < CATCH + 1.3 else .006
    x, m = g['radial'](0, T, w, fire, pop, seed); n = len(x); t = T_(n); x = x / lev(x[sec(3.2):sec(4.8)]) * .20; m = m / (lev(m[sec(3.2):sec(4.8)]) + 1e-9) * .040
    # 시동 전동기: 낮게 앓는 톱니 소리. 압축에 걸릴 때마다 느려진다
    v = np.maximum(w(t), .02) / 1.15; ph = np.cumsum(v * 148) / SR; s = sum(a * np.sin(2 * np.pi * ph * k + k) for k, a in ((1, .5), (2, .34), (3, .22), (5, .14), (8, .10), (13, .05))); s = (s + .5 * bp(nz(n), 700, 3000, 1) * (.6 + .4 * np.sin(2 * np.pi * ph * .125))) * sm(.24, .34, t) * (1 - sm(CATCH + .02, CATCH + .22, t)) * (.6 + .4 * v); s = lp(s, 4200, 1) * .062
    ck = np.zeros(n); i = sec(.22); k = sec(.05); ck[i:i + k] += bp(nz(k), 900, 5200, 1) * np.exp(-T_(k) / .006) * .5
    y = np.tanh((x * bright + m + s + ck) * 1.05) / 1.05; q = sec(.35); L = np.stack([y, np.roll(y, sec(.0007)) * .96], 1); L = field(L) if 'field' in globals() else L; L = np.asarray(L)[:n]; L *= (sm(0, .02, t) * (1 - sm(T - .55, T, t)))[:, None]; return L * .92 / np.abs(L).max()
out = sys.argv[1] if len(sys.argv) > 1 else None; blob = b''; tab = {}
for k, a in (('v12', (12, 51, 17.0, 1.0)), ('rad', (9, 44, 11.0, 1.0))):
    y = engine(*a); f = tempfile.mktemp('.wav'); from scipy.io import wavfile; wavfile.write(f, SR, (np.concatenate([np.zeros((sec(PRE), 2)), y]) * 32000).astype(np.int16)); m = f[:-4] + '.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-c:a', 'libmp3lame', '-b:a', '112k', '-write_xing', '0', '-id3v2_version', '0', '-map_metadata', '-1', m], check=True); b = open(m, 'rb').read(); tab[k] = [len(blob), len(b)]; blob += b; print(k, len(y) / SR, 'rms %.3f' % lev(y), len(b)); out and os.replace(f, f'{out}/start_{k}.wav')
open(os.path.join(HERE, '..', '..', 'war', 'start.mp3'), 'wb').write(blob); p = os.path.join(HERE, '..', '..', 'rise.js'); t = open(p, encoding='utf8').read(); t = re.sub(r'const STAB = \{/\*start\*/.*?\};', 'const STAB = {/*start*/ ' + ', '.join(f'{k}: [{a}, {b}]' for k, (a, b) in tab.items()) + ' };', t); open(p, 'w', encoding='utf8').write(t); print(tab)

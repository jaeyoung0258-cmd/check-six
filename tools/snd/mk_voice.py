"""無線の声を作る: python3 mk_voice.py <kokoro の置き場所> [出力先=../../snd] [作るファイル,...]
合成は Kokoro v1.0(Apache-2.0、https://github.com/thewh1teagle/kokoro-onnx の model-files-v1.0)。作った声を無線機の音に通し、16kHz モノラルの MP3 を1つずつ作ってつなぐ。
どの声も、頭 55ms が送信を始める音、終わり 90ms が切れる音(voice.js の TALK_IN / TALK_OUT)。目次は sndtab.js に書き戻す"""
import os, re, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, resample_poly
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import lines as L
SR, IN, OUT = 16000, .055, .090
rng = np.random.default_rng(6)
def band(x, a, b, n=4): return sosfilt(butter(n, [a, b], 'band', fs=SR, output='sos'), x)
def peak(x, f, q, db):
    A, w = 10 ** (db / 40), 2 * np.pi * f / SR; al, c = np.sin(w) / (2 * q), np.cos(w); b = np.array([1 + al * A, -2 * c, 1 - al * A]); a = np.array([1 + al / A, -2 * c, 1 - al / A]); return sosfilt(np.array([[*(b / a[0]), 1, a[1] / a[0], a[2] / a[0]]]), x)
def trim(x, sr):
    e = np.sqrt(np.convolve(x ** 2, np.ones(int(sr * .012)) / int(sr * .012), 'same')); m = e.max() * .012; i = np.where(e > m)[0]; return x[max(0, i[0] - int(sr * .020)):i[-1] + int(sr * .030)]      # 頭の f や th は小さいので、低い線で切る
def squeeze(x, sr, gap=.10):                       # 途中の間を詰める。無線の言い方は速い
    n = int(sr * .010); e = np.array([np.sqrt((x[i:i + n] ** 2).mean()) for i in range(0, len(x) - n, n)]); q = e < e.max() * .016; keep = np.ones(len(e), bool); i = 0
    while i < len(e):
        if q[i]:
            j = i
            while j < len(e) and q[j]: j += 1
            if (j - i) * .010 > gap: keep[i + int(gap / .010 / 2):j - int(gap / .010 / 2)] = False
            i = j
        else: i += 1
    return np.concatenate([x[k * n:(k + 1) * n] for k in range(len(e)) if keep[k]] or [x])
def press(x, th=.09, ratio=5.0, up=.003, down=.090):   # 送信機の自動音量
    e = 0.; g = np.empty(len(x)); a, b = np.exp(-1 / (SR * up)), np.exp(-1 / (SR * down)); y = np.abs(x)
    for i, v in enumerate(y): e = v + (e - v) * (a if v > e else b); g[i] = 1 if e < th else (th / e) ** (1 - 1 / ratio)
    return x * g
def radio(x, who):
    if who == 'jet':                               # 操縦席の声は、受話器を通しただけ
        y = band(x, 260, 5200, 3); y = press(y / np.abs(y).max() * .7); y = np.tanh(y / np.abs(y).max() * 1.3); y *= .125 / np.sqrt((y ** 2).mean()); f = int(SR * .004); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); return np.concatenate([np.zeros(int(SR * .01)), y, np.zeros(int(SR * .02))])
    base = who == 'v_ctl'; y = band(x, 340 if base else 380, 3400 if base else 3300, 4); y = peak(y, 1750, .8, 4.0); y = peak(y, 2900, .9, 5.0)
    if not base: y = peak(y, 820, 2.2, 4.5); d = int(SR * .00105); y[d:] = y[d:] + .30 * y[:-d]      # 酸素マスクの中でこもる
    y = press(y / np.abs(y).max() * .8); y = np.tanh(y / np.abs(y).max() * (1.9 if base else 2.5)); y = band(y, 300, 3700, 3); y *= .150 / np.sqrt((y ** 2).mean())
    n = len(y) + int(SR * (IN + OUT)); a, z = int(SR * IN), int(SR * OUT); hiss = band(rng.normal(size=n + 800), 500, 3000, 2)[800:]; hiss /= hiss.std(); o = hiss * (.0085 if base else .0125)
    if not base: t = np.arange(n) / SR; o = o * (1 + .35 * np.sin(2 * np.pi * 2.1 * t + rng.random() * 6)) + .004 * np.sin(2 * np.pi * 400 * t) * (hiss * .2 + 1)      # 400Hz の電源のうなり
    o[a:a + len(y)] += y; k = np.zeros(n); i = int(SR * .018); k[i:i + int(SR * .016)] = .11 * np.exp(-np.arange(int(SR * .016)) / (SR * .006)); k[-z:] = .125 * np.exp(-np.arange(z) / (SR * .038)) + .02; o = o + hiss * k; f = int(SR * .004); o[-f:] *= np.linspace(1, 0, f); return o * .80
def mp3(x):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '32k', '-write_xing', '0', '-id3v2_version', '0', '-write_id3v1', '0', '-f', 'mp3', '-'], input=np.clip(x, -.98, .98).astype(np.float32).tobytes(), capture_output=True, check=True); return p.stdout
def unmp3(b): p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'mp3', '-i', '-', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], input=b, capture_output=True); return np.frombuffer(p.stdout, np.float32)
def main():
    from kokoro_onnx import Kokoro
    dl, out = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '../../snd'); only = sys.argv[3].split(',') if len(sys.argv) > 3 else list(L.FILES); K = Kokoro(f'{dl}/kokoro-v1.0.onnx', f'{dl}/voices-v1.0.bin'); tab = os.path.join(HERE, '../../sndtab.js'); src = open(tab, encoding='utf-8').read(); total = 0
    for f in only:
        blob, rows = b'', []
        for who, items in L.FILES[f]:
            mix, deep, pace = L.VOICES[who]; style = sum(K.get_voice_style(v).astype(np.float32) * w for v, w in mix.items())
            for key, say, speed, pitch in items:
                p = pitch * deep; x, sr = K.create(say, voice=style, speed=speed * pace / p, lang='en-gb' if who == 'zz' else 'en-us'); x = squeeze(trim(x.astype(np.float64), sr), sr); x = resample_poly(x, 200, int(round(200 * sr / SR * p))); y = radio(x, who); b = mp3(y); d = unmp3(b); m = np.abs(d).max(); s = np.where(np.abs(d) >= m * .03)[0][0]; e = np.where(np.abs(d) >= m * .012)[0][-1]; rows.append(f'{key}: [{len(blob)}, {len(b)}, {round((e - s) / SR + .0015, 3):g}]'.replace(' 0.', ' .')); blob += b
        open(f'{out}/{f}.mp3', 'wb').write(blob); total += len(blob); src, n = re.subn(rf'(?m)^  {f}: \{{.*?\}}(,?)$', lambda m: f'  {f}: {{ ' + ', '.join(rows) + f' }}{m.group(1)}', src); print(f, len(rows), 'lines', len(blob), 'bytes', 'tab' if n else 'NO TAB ROW')
    open(tab, 'w', encoding='utf-8').write(src); print('total', total)
if __name__ == '__main__': main()

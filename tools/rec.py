#!/usr/bin/env python3
"""人が録音した声を、ゲームの録音の置き場(rec/)へ入れる。
   使い方   python3 tools/rec.py 録音.m4a teacher        言葉の間を1秒ほど空けて、原稿の上から順に、通しで読んだ物
            python3 tools/rec.py 口笛.m4a whistle        口笛は1本のまま
            python3 tools/rec.py 頁.jpg hand             手書きの頁の写真。紙の色を抜いて、字だけを残す
   する事   無音で切り分ける → 前後を詰める → 大きさをそろえる → 無線の声なら、無線の音にする → rec/名前_番号.mp3 → rec.js の HAVE に足す
   数が合わない時は何も書かずに、切れ目の時刻を並べて終わる。--gap 0.5(無音の長さ)か --cut 3.2,7.8,…(自分で切る時刻)を付けてやり直す
   ほかの組の録音は触らない。同じ組をもう一度入れると、その組だけが入れ替わる"""
import sys, re, json, subprocess, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
# 組: (言葉の数, 無線の音にするか)。番号は原稿(시안 の data.js の SCRIPT)の順
SETS = {'teacher': (10, False), 'brother': (6, True), 'instructor': (5, True), 'leader': (4, True), 'radio': (14, True), 'whistle': (1, None), 'hand': (1, None)}
RADIO = 'highpass=f=330,lowpass=f=3100,equalizer=f=1700:t=q:w=1.1:g=5,acompressor=threshold=-24dB:ratio=9:attack=2:release=60:makeup=8,asoftclip=type=tanh:threshold=0.55,highpass=f=300,lowpass=f=3400'
VOICE = 'highpass=f=70,acompressor=threshold=-22dB:ratio=3:attack=8:release=140:makeup=3'

def run(*a): return subprocess.run(a, capture_output=True, text=True)
def seconds(f): return float(json.loads(run('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'json', str(f)).stdout)['format']['duration'])
def loud(f):                                   # 全体の大きさ(dB)。無音の境目を決めるのに使う
    m = re.search(r'mean_volume: (-?[\d.]+)', run('ffmpeg', '-i', str(f), '-af', 'highpass=f=90,volumedetect', '-f', 'null', '-').stderr); return float(m[1]) if m else -30.
def pieces(f, gap):                            # 声のある所の [初め, 終わり]
    T, out, at = seconds(f), [], 0.; log = run('ffmpeg', '-i', str(f), '-af', f'highpass=f=90,silencedetect=noise={loud(f) - 14:.1f}dB:d={gap}', '-f', 'null', '-').stderr
    S = [float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', log)]; E = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
    for i, s in enumerate(S):
        if s - at > .12: out.append([at, s])
        at = E[i] if i < len(E) else T
    if T - at > .12: out.append([at, T])
    return [q for q in out if q[1] - q[0] > .12]

def main():
    if len(sys.argv) < 3 or sys.argv[2] not in SETS: sys.exit(__doc__)
    src, name = pathlib.Path(sys.argv[1]), sys.argv[2]; n, radio = SETS[name]; opt = dict(zip(sys.argv[3::2], sys.argv[4::2])); out = ROOT / 'rec'; out.mkdir(exist_ok=True)
    if name == 'hand':
        from PIL import Image, ImageFilter, ImageOps
        im = ImageOps.exif_transpose(Image.open(src)).convert('L'); im.thumbnail((1600, 1600)); paper = im.filter(ImageFilter.GaussianBlur(40)); a = Image.new('L', im.size); a.putdata([min(255, max(0, int((p - q - 14) * 4.2))) for p, q in zip(paper.getdata(), im.getdata())])
        ink = Image.new('RGBA', im.size, (43, 46, 53, 0)); ink.putalpha(a); ink.save(out / 'hand.webp', quality=82); print('rec/hand.webp', im.size); return add(name, ['hand'])
    if name == 'whistle': L = [[0, seconds(src)]] if '--all' in sys.argv else [[pieces(src, .8)[0][0], pieces(src, .8)[-1][1]]]
    elif '--cut' in opt: c = [0.] + [float(x) for x in opt['--cut'].split(',')] + [seconds(src)]; L = [[a, b] for a, b in zip(c, c[1:])]
    else: L = pieces(src, float(opt.get('--gap', .7)))
    if len(L) != n: sys.exit(f'{name} は {n} 個のはずが、{len(L)} 個に分かれた\n' + '\n'.join(f'  {i + 1:2d}  {a:6.2f} - {b:6.2f}' for i, (a, b) in enumerate(L)))
    done = []
    for i, (a, b) in enumerate(L):
        nm = name if n == 1 else f'{name}_{i + 1:02d}'; a = max(0, a - .06); d = b - a + .12; tone = 'anull' if radio is None else RADIO if radio else VOICE
        r = run('ffmpeg', '-y', '-ss', f'{a:.3f}', '-t', f'{d:.3f}', '-i', str(src), '-af', f'{tone},loudnorm=I=-17:TP=-1.5:LRA=7,aresample=32000,afade=t=in:d=0.02,areverse,afade=t=in:d=0.05,areverse', '-ac', '1', '-b:a', '80k' if radio is None else '56k', '-map_metadata', '-1', str(out / f'{nm}.mp3'))
        if r.returncode: sys.exit(r.stderr[-600:])
        done.append(nm); print(f'rec/{nm}.mp3  {d:.2f}s  {(out / (nm + ".mp3")).stat().st_size // 1024}KB')
    add(name, done)

def add(name, done):                           # rec.js の HAVE を書き直す
    p = ROOT / 'rec.js'; s = p.read_text(encoding='utf8'); m = re.search(r'const HAVE = \[(.*?)\];', s); have = [x for x in re.findall(r"'([\w]+)'", m[1]) if x.split('_')[0] != name] + done
    p.write_text(s[:m.start()] + 'const HAVE = [/*rec*/' + ', '.join(f"'{x}'" for x in sorted(have)) + '];' + s[m.end():], encoding='utf8'); print('HAVE', len(have)); run(sys.executable, str(ROOT / 'tools/stamp.py'))

if __name__ == '__main__': main()

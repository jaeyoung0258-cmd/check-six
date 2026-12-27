#!/usr/bin/env python3
"""ゲームのポータルへ出す版をまとめる。1回で zip が3つできる

  python3 tools/portal.py             dist/check-six-poki.zip         Poki の SDK 付き
                                      dist/check-six-crazygames.zip   CrazyGames の SDK 付き
                                      dist/check-six-offline.zip      通信のない所用。index.html をそのまま開く(展示会など)
                                      dist/plain/                     SDK なし。開いて試すための物(非公開のページにも、これを上げる)
  python3 tools/portal.py poki plain  いる物だけ

中身は、番地の終わりに ?portal を付けて開いた時と同じ(連続出撃と 오늘의 출격 だけ、名前は別名)。three.js まで束ねるので、SDK のほかに外へは何も取りに行かない
要る物: node、python の numpy。束ねる道具(esbuild、terser、acorn、three など)は、初めての時に ~/.cache/check-six へ入れる。CS_LIB に node_modules の場所を渡せば、それを使う
"""
import base64, glob, json, os, re, shutil, subprocess, sys, zipfile, zlib
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT); DIST = 'dist'
NEEDS = ['esbuild@0.28', 'terser@5', 'acorn@8', 'acorn-walk@8', 'magic-string@0.30', 'parse5@7', 'three@0.159.0']
def lib():
    d = os.environ.get('CS_LIB')
    if d: return d
    home = os.path.expanduser('~/.cache/check-six'); d = os.path.join(home, 'node_modules')
    if not os.path.isdir(os.path.join(d, 'parse5')): os.makedirs(home, exist_ok=True); open(os.path.join(home, 'package.json'), 'w').write('{"private":true}'); subprocess.run(['npm', 'i', '--silent', '--no-audit', '--no-fund', *NEEDS], cwd=home, check=True)
    return d

def pack_plane(src):
    """planes/<機種>.json を縮める。戻し方は lite.js の readPack"""
    rows = json.load(open(src, encoding='utf8')); out = b''; head = [{**rows[0]}]
    def col(a, t):
        n = np.dtype(t).itemsize; a = a.reshape(len(a), -1).astype(np.int64); d = np.diff(a, axis=0, prepend=np.zeros((1, a.shape[1]), np.int64)); d = d.astype({1: np.int8, 2: np.int16, 4: np.int32}[n]).astype(np.int64); z = ((d << 1) ^ (d >> 63)).astype({1: np.uint8, 2: np.uint16, 4: np.uint32}[n]); b = b''
        for k in range(a.shape[1]): v = z[:, k].copy().view(np.uint8).reshape(-1, n); b += b''.join(v[:, j].tobytes() for j in range(n))
        return b
    for r in rows[1:]:
        get = lambda k, t, dim: np.frombuffer(base64.b64decode(r[k]), t).reshape(-1, dim); p, n, u, i = get('p', np.int16, 3), get('n', np.int8, 3), get('u', np.uint16, 2), get('i', np.uint32 if r.get('w') else np.uint16, 1)
        out += col(p, np.int16) + col(n, np.int8) + col(u, np.uint16) + col(i, np.uint32 if r.get('w') else np.uint16); head.append({**{k: v for k, v in r.items() if k not in 'pnui'}, 'n': [len(p), len(i)]})
    head[0]['size'] = len(out); h = json.dumps(head, separators=(',', ':')).encode(); return len(h).to_bytes(4, 'little') + h + zlib.compress(out, 9)

def pack_all(out):
    """offline 版。file:// で開いた頁は、隣のファイルを fetch で読めない。中身を字にして script として読ませる(portal.mjs の pull)"""
    os.makedirs(out + '/pack'); keep = {'index.html', 'game.js', 'CREDITS.txt', 'poster.webp', 'poster_tall.webp', 'thumbs.webp'}
    for d, _, F in list(os.walk(out)):
        for f in F:
            p = os.path.relpath(os.path.join(d, f), out)
            if p in keep or p.startswith(('pack/', 'lang-')): continue
            b = base64.b64encode(open(f'{out}/{p}', 'rb').read()).decode(); open(f'{out}/pack/{re.sub(r"[^A-Za-z0-9_]", "_", p)}.js', 'w').write(f"PACK('{p}','{b}')"); os.remove(f'{out}/{p}')
    for d in ('planes', 'snd', 'fonts'): os.rmdir(f'{out}/{d}')

def names_left(out):
    """実物の名前が残っていないか。文字のファイルをまるごと見る(CREDITS.txt は、許諾のために元の題を書く)"""
    W = r"\b(?:F-?51|P-?51|F-?86|K?F-?5[ABE]?|F-?4[DE]|A-?37B?|K?F-?16|F-?15K?|FA-?50|F-?35|KF-?21|Yak(?:-?9P?)?|Il-?(?:10|28)|MiG(?:-?\d+)?|Su-?(?:7|25)|A-5|Q-5|B-?(?:29|47|52)|RB-?47|C-?54|Tu-?(?:2|16)|An-?2|RC-?135|USAF|ROKAF|KPAF|DPRK|U\.S\. AIR|AIR FORCE|Korea|Seoul|Mustang|Sabre|Phantom|Falcon|Boramae|Dragonfly|Superfortress|Stratofortress|Fagot|Fresco|Farmer|Fishbed|Flogger|Fulcrum|Fitter|Frogfoot|Fantan|Sidewinder|AIM-?\d+\w*|IRIS-T|R-?60M|R-?73|PL-?2|M61(?:A\d)?(?![\w.]| ?\d)|M39(?:A\d)?(?![\w.]| ?\d)|GSh-?\d*|NR-?(?:23|30)|N-?37|NS-?23|GAU|Vulcan|Lockheed|Boeing|Northrop|McDonnell|Mikoyan|Sukhoi|Ilyushin|Yakovlev|Tupolev|Antonov|Soviet|Russia|mig\d\d\w*|yak9p?|f86|p51|f5e|f16c|kf21|f15k|f35a|fa50|su25)\b|제공|한국|북한|공군|미그|세이버|머스탱|팬텀|보라매|대한민국|소련"
    L = []
    for f in sorted(glob.glob(out + '/*.html') + glob.glob(out + '/*.js') + glob.glob(out + '/*.json')):
        s = open(f, encoding='utf8').read(); L += [f'{os.path.basename(f)}: {s[max(0, m.start() - 40):m.end() + 30]!r}' for m in re.finditer(W, s) if not (re.match(r'[A-Z][a-z]-\d+$', m[0]) and s[max(0, m.start() - 1)] in '?:(,=&|+*/' and s[m.end():m.end() + 1] in ':),;&|?*/+-')]      # 縮めた変数の名前が、たまたま機体の名前と同じ形になった所(Il-28)は除く
    return L

def bundle(out, name):
    """zip にする。中の日付は決まった値にして、同じ中身なら同じ zip になるようにする"""
    p = f'{DIST}/{name}.zip'
    with zipfile.ZipFile(p, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in sorted(os.path.relpath(os.path.join(d, f), out) for d, _, F in os.walk(out) for f in F): i = zipfile.ZipInfo(f, (2026, 1, 1, 0, 0, 0)); i.external_attr = 0o644 << 16; i.compress_type = zipfile.ZIP_DEFLATED; z.writestr(i, open(f'{out}/{f}', 'rb').read(), compresslevel=9)
    return p

def stage(kind, L):
    out = f'{DIST}/{ {"crazy": "crazygames"}.get(kind, kind) }'; shutil.rmtree(out, ignore_errors=True); os.makedirs(out + '/planes'); os.makedirs(out + '/snd'); os.makedirs(out + '/fonts')
    subprocess.run(['node', 'tools/portal.mjs', out, kind], check=True, env={**os.environ, 'CS_LIB': L}); T = json.load(open(out + '/list.json')); os.remove(out + '/list.json')
    code = lambda s: re.sub(r'(?<![A-Za-z0-9#])(' + '|'.join(sorted(T['codes'], key=len, reverse=True)) + r')(?![A-Za-z0-9])', lambda m: T['codes'][m[1]], s); js = open(out + '/game.js', encoding='utf8').read()
    copy = lambda a, b: shutil.copyfile(a, f'{out}/{b}'); mark = lambda f: f'plain/{f}' if os.path.exists(f'plain/{f}') else None
    for f in ('far', 'near', 'relief', 'puff', 'cloud', 'billow', 'boom_a', 'boom_b'): copy(f + '.webp', f + '.webp')
    for f in ('poster.webp', 'poster_tall.webp', 'thumbs.webp'): copy('plain/' + f, f)
    copy('coast.json', 'coast.json')
    for f in sorted(glob.glob('planes/*.json')):
        id = os.path.basename(f)[:-5]
        if id == 'a37': continue      # この版には出てこない
        open(f'{out}/planes/{code(id)}.bin', 'wb').write(pack_plane(f))
        for q in ('', '_m', '_h', '_d'):
            if os.path.exists(f'planes/{id}{q}.webp'): copy(mark(f'{id}{q}.webp') or f'planes/{id}{q}.webp', f'planes/{code(id)}{q}.webp')
    for f in T['sounds']:
        b = open(f'snd/{f}.mp3', 'rb').read(); real = f
        if f in T['cuts']: b = b''.join(b[a:a + n] for a, n in T['cuts'][f])
        open(f'{out}/snd/{code(f)}.mp3', 'wb').write(b)
    for f in ['lat', 'num', 'hud', 'hudb', *[f'{k}-{l}' for l in T['langs'] for k in ('text', 'title')]]: copy(f'fonts/{f}.woff2', f'fonts/{f}.woff2')
    return out, T
if __name__ == '__main__':
    want = [a for a in sys.argv[1:] if not a.startswith('-')] or ['poki', 'crazy', 'offline', 'plain']; L = lib(); os.makedirs(DIST, exist_ok=True)
    for kind in want:
        out, T = stage(kind, L)
        if kind == 'offline': pack_all(out)
        n = sum(os.path.getsize(os.path.join(d, f)) for d, _, F in os.walk(out) for f in F); print(f'{kind}: {out} {n / 1048576:.1f}MB', end=' ')
        if kind != 'plain': z = bundle(out, 'check-six-' + os.path.basename(out)); print(z, f'{os.path.getsize(z) / 1048576:.1f}MB', end='')
        left = names_left(out); print('\n   残った名前' if left else '\n   実物の名前なし', len(left) or ''); [print('     ', q) for q in left[:30]]

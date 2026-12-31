#!/usr/bin/env python3
"""空に立てる字(letters.js の LETTER)に、足りない字を書き足し、使わなくなった字を除く。エースの名前を変えた時や、言語を足した時に走らせる
題と副題の字(LATIN)は、英字と数字を全部入れてあるので、副題を変えても走らせなくてよい(cover.js の SUBTITLE)

  python3 tools/letters.py path/to/node_modules [日本語の書体.ttf]

使う字は、年の数字と、lang/*.js にあるエースの名前(run_5 run_6 run_9 run_10 と、双子の組の名前 runui_69)。英字は大文字にして立てる
英数字は Saira Condensed 700、ハングルは前に書き出した物(Wanted Sans)をそのまま使う。縦は 1000 で1字の高さ。LATIN は Saira Condensed 600 で、大文字の高さが 1000
"""
import glob, os, re, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); NM = sys.argv[1]; JA = sys.argv[2] if len(sys.argv) > 2 else ''
want = set('0123456789')
for f in glob.glob(SITE + '/lang/*.js'):
    s = open(f, encoding='utf8').read()
    for k in ['run_5', 'run_6', 'run_9', 'run_10', 'runui_69']: m = re.search(rf"^{k}: '([^']*)'", s, re.M); want |= set(m[1].upper().replace(' ', '')) if m else set()
want |= set(''.join(re.findall(r"'([^']+)'", re.search(r"^const NAMES = \[(.*?)\];", open(SITE + '/last.js', encoding='utf8').read(), re.M)[1])).replace(' ', ''))      # 17장 の空に立てる名前
p = SITE + '/letters.js'; s = open(p, encoding='utf8').read(); i = s.index('const LETTER = {\n') + len('const LETTER = {\n'); j = s.index('\n};', i)
have = dict(re.findall(r"^  '(.)': (\[.*?\]),?$", s[i:j], re.M))
def draw(font, c, scale, track, dy=0):
    g = font.getBestCmap()[ord(c)]; S = font.getGlyphSet(); q = SVGPathPen(S, ntos=lambda v: str(round(v))); S[g].draw(TransformPen(q, (scale, 0, 0, scale, 0, dy))); d = q.getCommands(); d = re.sub(r'H(-?\d+)', 'H\\1', d)
    out, x, y = [], 0, 0      # 縦横だけの線も L にそろえ、曲線は1つずつの Q に分ける
    for op, a in re.findall(r'([MLHVQCZ])([^MLHVQCZ]*)', d):
        v = [int(n) for n in re.findall(r'-?\d+', a)]
        if op == 'Z': out.append('Z'); continue
        if op == 'H': x = v[0]; out.append(f'L{x} {y}'); continue
        if op == 'V': y = v[0]; out.append(f'L{x} {y}'); continue
        assert op != 'C', '3次曲線の書体は使えない'
        n = 4 if op == 'Q' else 2
        for k in range(0, len(v), n): w = v[k:k + n]; out.append(('L' if op == 'M' and k else op) + ' '.join(map(str, w))); x, y = w[-2:]
    return f"[{round(font['hmtx'][g][0] * scale + track)}, '{''.join(out)}']"
saira = TTFont(f'{NM}/@fontsource/saira-condensed/files/saira-condensed-latin-700-normal.woff2'); ja = TTFont(JA) if JA else None
new = {}
for c in sorted(want):
    if c in have: new[c] = have[c]
    elif ord(c) < 0x80: new[c] = draw(saira, c, 800 / 688, 14)
    elif ja and ord(c) in ja.getBestCmap(): new[c] = draw(ja, c, 900 / ja['head'].unitsPerEm, 0, 0)
    else: print('書体に無い字', c)
s = s[:i] + ',\n'.join(f"  '{c}': {v}" for c, v in new.items()) + s[j:]
semi = TTFont(f'{NM}/@fontsource/saira-condensed/files/saira-condensed-latin-600-normal.woff2'); caps = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ-0123456789:,/'; dash = "[400, 'M46 392L354 392L354 546L46 546Z']"      # 型番の横線は、大文字の高さの真ん中に来るように手で書いた物
# 結果の画面(pick.js の finale)で : , / も使う
i = s.index('const LATIN = {\n') + len('const LATIN = {\n'); j = s.index('\n};', i)
s = s[:i] + ',\n'.join(f"  {c if c.isalpha() else repr(c)}: {dash if c == '-' else draw(semi, c, 1000 / 688, 0)}" for c in caps) + s[j:]
open(p, 'w', encoding='utf8').write(s); print(len(new), '字', ''.join(new), '除いた字', ''.join(set(have) - set(new)), 'LATIN', len(caps))

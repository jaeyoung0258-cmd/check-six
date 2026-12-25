#!/usr/bin/env python3
"""画面に出る字だけを抜き出して、fonts/ の書体を作り直す。

  pip install fonttools brotli
  npm i wanted-sans @fontsource/b612 @fontsource/saira-condensed      (置き場所を引数で渡す)
  python3 tools/fonts.py path/to/node_modules

text  本文の한글と英数字(Wanted Sans 可変 400-800)   title 見出し(Wanted Sans Bold)
hud, hudb  計器の数字(B612。エアバスの操縦席の表示装置のために作られた書体)
lat, num は Saira Condensed で、中身は変わらないのでここでは作らない
"""
import glob, io, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NM = sys.argv[1]
ASCII = ''.join(map(chr, range(0x20, 0x7f)))
EXTRA = '°±·×÷‘’“”…\u2060←↑→↓○▲▼■□●'

used = set()
for f in glob.glob(SITE + '/*.js') + [SITE + '/index.html']:
    used |= {c for c in open(f, encoding='utf8').read() if '\uac00' <= c <= '\ud7a3' or '\u3131' <= c <= '\u318e'}

def make(font, chars, out, family, tight=0):      # tight: 字の間を詰める分(1/2048 em)
    o = subset.Options(); o.drop_tables += ['STAT', 'HVAR']; o.layout_features = ['kern', 'liga'] + ([] if tight else ['tnum']); o.flavor = 'woff2'; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]; o.notdef_outline = True; o.glyph_names = False; o.hinting = False
    s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in chars]); s.subset(font)
    if tight: font['hmtx'].metrics = {g: (a - tight if a else 0, b) for g, (a, b) in font['hmtx'].metrics.items()}
    for r in font['name'].names:
        if r.nameID in (1, 3, 4, 6, 16): font['name'].setName(family if r.nameID != 6 else family.replace(' ', ''), r.nameID, r.platformID, r.platEncID, r.langID)
    subset.save_font(font, f'{SITE}/fonts/{out}.woff2', o); print(out, len(font.getBestCmap()), os.path.getsize(f'{SITE}/fonts/{out}.woff2'))

W = NM + '/wanted-sans/fonts/'
v = TTFont(W + 'variable/WantedSansVariable.ttf'); v = instancer.instantiateVariableFont(v, {'wght': (400, 500, 800)}); b = io.BytesIO(); v.save(b); b.seek(0); v = TTFont(b)
make(v, ASCII + EXTRA + ''.join(sorted(used)), 'text', 'Six Text')
make(TTFont(W + 'ttf/WantedSans-Bold.ttf'), ASCII + EXTRA + ''.join(sorted(used)), 'title', 'Six Title', 20)
for w, out in ((400, 'hud'), (700, 'hudb')): make(TTFont(f'{NM}/@fontsource/b612/files/b612-latin-{w}-normal.woff2'), ASCII + '°±·×−–', out, 'Six Hud')
print('한글', len(used))

#!/usr/bin/env python3
"""画面に出る字だけを抜き出して、fonts/ の書体を作り直す。文(lang/)や名前(names.js)を変えた時に走らせる

  pip install fonttools brotli
  npm i wanted-sans @fontsource/b612 @fontsource/saira-condensed @expo-google-fonts/east-sea-dokdo @expo-google-fonts/song-myung @expo-google-fonts/gowun-batang      (置き場所を引数で渡す)
  python3 tools/fonts.py path/to/node_modules

text-言語   本文(Wanted Sans 可変 400-800)   title-言語  見出し(Wanted Sans Bold)
            言語ごとに分けてあり、読むのは選ばれた言語の物だけ。英語版は英数字だけなので小さい
hud, hudb   計器の数字(B612。エアバスの操縦席の表示装置のために作られた書体)
hand, say, form-言語   비행 일지 の書体。鉛筆の字(East Sea Dokdo)、이름표 없는 목소리(Song Myung)、帳簿に刷った字(Gowun Batang)
            lang/ の鍵の頭が pen_、say_、leaf_ の文に出る字だけ。開いてすぐ要るので、なるべく小さくする
lat, num    Saira Condensed。中身は変わらないのでここでは作らない
"""
import glob, io, os, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NM = sys.argv[1]
ASCII = ''.join(map(chr, range(0x20, 0x7f)))
EXTRA = '°±·×÷−–‘’“”…\u2011\u2060←↑→↓○▲▼■□●'
LANGS = [os.path.basename(f)[:-3] for f in sorted(glob.glob(SITE + '/lang/*.js'))]

def words(lang):      # その言語の文に出る、ASCII の外の字
    s = open(f'{SITE}/lang/{lang}.js', encoding='utf8').read() + ''.join(re.findall(rf"\b{lang}: '([^']*)'", open(SITE + '/names.js', encoding='utf8').read()))
    s = re.sub(r'/\*.*?\*/|//[^\n]*', '', s, flags=re.S); return {c for c in s if ord(c) > 0x7e and not c.isspace()}

def make(font, chars, out, family, tight=0):      # tight: 字の間を詰める分(1/2048 em)
    font.recalcTimestamp = False      # 字が同じなら、ファイルも同じになるように
    o = subset.Options(); o.drop_tables += ['STAT', 'HVAR']; o.layout_features = ['kern', 'liga'] + ([] if tight else ['tnum']); o.flavor = 'woff2'; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]; o.notdef_outline = True; o.glyph_names = False; o.hinting = False
    s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in chars]); s.subset(font)
    if tight: font['hmtx'].metrics = {g: (a - tight if a else 0, b) for g, (a, b) in font['hmtx'].metrics.items()}
    for r in font['name'].names:
        if r.nameID in (1, 3, 4, 6, 16): font['name'].setName(family if r.nameID != 6 else family.replace(' ', ''), r.nameID, r.platformID, r.platEncID, r.langID)
    subset.save_font(font, f'{SITE}/fonts/{out}.woff2', o); print(out, len(font.getBestCmap()), os.path.getsize(f'{SITE}/fonts/{out}.woff2'))

W = NM + '/wanted-sans/fonts/'
v = TTFont(W + 'variable/WantedSansVariable.ttf'); v = instancer.instantiateVariableFont(v, {'wght': (400, 500, 800)}); b = io.BytesIO(); v.save(b)
for lang in LANGS:
    used = ASCII + EXTRA + ''.join(sorted(words(lang)))
    b.seek(0); make(TTFont(b), used, f'text-{lang}', 'Six Text'); make(TTFont(W + 'ttf/WantedSans-Bold.ttf'), used, f'title-{lang}', 'Six Title', 20)
for w, out in ((400, 'hud'), (700, 'hudb')): make(TTFont(f'{NM}/@fontsource/b612/files/b612-latin-{w}-normal.woff2'), ASCII + '°±·×−–', out, 'Six Hud')
# 数の読み(diary.js の read)はコードで組み立てるので、その字も足す
LEAF = {'pen_': ('east-sea-dokdo/400Regular/EastSeaDokdo_400Regular', 'hand', 'Pencil', '0123456789|한두세네다섯여일곱덟아홉열스물무서른abcdefghijklmnopqrstuvwxyz'), 'say_': ('song-myung/400Regular/SongMyung_400Regular', 'say', 'Voice', '“”'), 'leaf_': ('gowun-batang/400Regular/GowunBatang_400Regular', 'form', 'Form', '0123456789')}
for lang in LANGS:
    rows = re.findall(r'(?m)^(\w+_)\w*: (.*)$', open(f'{SITE}/lang/{lang}.js', encoding='utf8').read())
    for head, (file, out, family, more) in LEAF.items():
        used = {c for k, v in rows if k == head for c in v if not c.isspace()} | set(more) | {' '}; make(TTFont(f'{NM}/@expo-google-fonts/{file}.ttf'), sorted(used), f'{out}-{lang}', family)

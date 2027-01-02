#!/usr/bin/env python3
"""画面に出る字だけを抜き出して、fonts/ の書体を作り直す。文(lang/)や名前(names.js)を変えた時に走らせる

  pip install fonttools brotli
  npm i wanted-sans @fontsource/b612 @fontsource/saira-condensed @expo-google-fonts/{east-sea-dokdo,gaegu,gamja-flower,nanum-pen-script,nanum-brush-script,song-myung,gowun-batang,klee-one,zen-kurenaido,yomogi,shippori-mincho,zen-kaku-gothic-new}      (置き場所を引数で渡す)
  python3 tools/fonts.py path/to/node_modules

text-言語   本文(Wanted Sans 可変 400-800)   title-言語  見出し(Wanted Sans Bold)
            言語ごとに分けてあり、読むのは選ばれた言語の物だけ。英語版は英数字だけなので小さい
hud, hudb   計器の数字(B612。エアバスの操縦席の表示装置のために作られた書体)
hand, pen, mine, crew, note, say, form-言語   비행 일지 の書体。鉛筆(1권)、ボールペン(2권)、빈 장 に書き足した字、整備の쪽지、赤い字、이름표 없는 목소리、帳簿に刷った字
            lang/ の鍵の頭が pen_、ink_、mine_、slip_、red_、say_、leaf_ の文に出る字だけ。その頭の鍵がまだ無い書体は作らない
            鉛筆だけは2つに分ける。hand は、開いて4秒で空を見せるまでと 1장に要る字。hand2 は、2장から後にだけ出る字で、裏で読む
text-ja, textb-ja   日本語の本文(Zen Kaku Gothic New の中と太)   tongue-ko, tongue-ja   言語を選ぶ所の「한국어」「日本語」だけ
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
LANGS = ['ko', 'en', 'ja']

# 1950年代の編は韓国語だけで、文を lang/ ではなく自分のファイルに持っている
FIFTY = 'tour orders lines saga comm desk rise fifty war coda roll yang gam strip apron'.split()
def fifty(): return ''.join(re.findall('[\uac00-\ud7a3]', ''.join(re.sub(r'/\*.*?\*/|(?m://[^\n]*$)', '', open(f'{SITE}/{f}.js', encoding='utf8').read(), flags=re.S) for f in FIFTY if os.path.exists(f'{SITE}/{f}.js'))))

# 2편(?1975)も、文を自分のファイルに持っている。text-ko に無い字だけを two-ko に入れ、その編を開いた時だけ読む(tour2.js)。これだけ作るなら python3 tools/fonts.py node_modules two
SECOND = [f for f in re.findall(r"'(\w+)'", re.search(r'SECOND_ONLY = \[([^\]]*)\]', open(f'{SITE}/index.html', encoding='utf8').read())[1]) if f != 'voxtwo']      # 2편 파일의 목록은 index.html 의 것을 그대로 쓴다
TWO = re.compile(r"/\*two\*/'[^']*'/\*end\*/")      # tour2.js の中の、字の並び
def second(): return set(re.findall('[\uac00-\ud7a3]', ''.join(re.sub(r'/\*.*?\*/|(?m://[^\n]*$)', '', TWO.sub('', open(f'{SITE}/{f}.js', encoding='utf8').read()), flags=re.S) for f in SECOND if os.path.exists(f'{SITE}/{f}.js')))) - {chr(c) for c in TTFont(f'{SITE}/fonts/text-ko.woff2').getBestCmap()}

def words(lang):      # その言語の文に出る、ASCII の外の字
    s = open(f'{SITE}/lang/{lang}.js', encoding='utf8').read() + ''.join(re.findall(rf"\b{lang}: '([^']*)'", open(SITE + '/names.js', encoding='utf8').read())) + (fifty() if lang == 'ko' else '')
    s = re.sub(r'/\*.*?\*/|//[^\n]*', '', s, flags=re.S); return {c for c in s if ord(c) > 0x7e and not c.isspace()}

def make(font, chars, out, family, tight=0):      # tight: 字の間を詰める分(1/2048 em)
    font.recalcTimestamp = False      # 字が同じなら、ファイルも同じになるように
    o = subset.Options(); o.drop_tables += ['STAT', 'HVAR']; o.layout_features = ['kern', 'liga'] + ([] if tight else ['tnum']); o.flavor = 'woff2'; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]; o.notdef_outline = True; o.glyph_names = False; o.hinting = False
    s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in chars]); s.subset(font)
    if tight: font['hmtx'].metrics = {g: (a - tight if a else 0, b) for g, (a, b) in font['hmtx'].metrics.items()}
    for r in font['name'].names:
        if r.nameID in (1, 3, 4, 6, 16): font['name'].setName(family if r.nameID != 6 else family.replace(' ', ''), r.nameID, r.platformID, r.platEncID, r.langID)
    subset.save_font(font, f'{SITE}/fonts/{out}.woff2', o); print(out, len(font.getBestCmap()), os.path.getsize(f'{SITE}/fonts/{out}.woff2'))

# 1950年代の編の日本語(fifty_ja.js)。text-ja に無い字だけを fifty-ja に入れ、その編を日本語で開いた時だけ読む(fifty_ja.js の終わり)。これだけ作るなら python3 tools/fonts.py node_modules fifty
MORE = re.compile(r"/\*more\*/'[^']*'/\*end\*/")
def fifty_ja():
    p = f'{SITE}/fifty_ja.js'; t = open(p, encoding='utf8').read(); s = re.sub(r'/\*.*?\*/|(?m://[^\n]*$)', '', MORE.sub('', t), flags=re.S); have = {chr(c) for c in TTFont(f'{SITE}/fonts/text-ja.woff2').getBestCmap()}
    more = ''.join(sorted({c for c in s if ord(c) > 0x7e and not c.isspace() and not '\uac00' <= c <= '\ud7a3' and c != '\u200b'} - have))
    for w, out in (('500Medium/ZenKakuGothicNew_500Medium', 'fifty-ja'), ('700Bold/ZenKakuGothicNew_700Bold', 'fiftyb-ja')): make(TTFont(f'{NM}/@expo-google-fonts/zen-kaku-gothic-new/{w}.ttf'), more, out, 'Six Text')
    open(p, 'w', encoding='utf8').write(MORE.sub(f"/*more*/'{more}'/*end*/", t)); print(more)
# 日本語の本文(text-ja, textb-ja)と、上の足りない字。lang/ja.js や names.js の日本語を直した時は、これだけ作ればよい。python3 tools/fonts.py node_modules ja
def japanese():
    used = ASCII + EXTRA + '、。「」（）　・〜！？' + ''.join(sorted(words('ja')))
    for w, out in (('500Medium/ZenKakuGothicNew_500Medium', 'text-ja'), ('700Bold/ZenKakuGothicNew_700Bold', 'textb-ja')): make(TTFont(f'{NM}/@expo-google-fonts/zen-kaku-gothic-new/{w}.ttf'), used, out, 'Six Text')
    fifty_ja()
if 'fifty' in sys.argv[2:]: fifty_ja(); sys.exit()
if 'ja' in sys.argv[2:]: japanese(); sys.exit()

W = NM + '/wanted-sans/fonts/'
v = TTFont(W + 'variable/WantedSansVariable.ttf'); v = instancer.instantiateVariableFont(v, {'wght': (400, 500, 800)}); v.recalcTimestamp = False; b = io.BytesIO(); v.save(b)
only = 'two' in sys.argv[2:]
for lang in () if only else ('ko', 'en'):
    used = ASCII + EXTRA + ''.join(sorted(words(lang)))
    b.seek(0); make(TTFont(b), used, f'text-{lang}', 'Six Text'); make(TTFont(W + 'ttf/WantedSans-Bold.ttf'), used, f'title-{lang}', 'Six Title', 20)
b.seek(0); two = ''.join(sorted(second())); make(TTFont(b), two, 'two-ko', 'Six Text'); make(TTFont(W + 'ttf/WantedSans-Bold.ttf'), two, 'twob-ko', 'Six Title', 20); print(two)
q = f'{SITE}/tour2.js'; t = open(q, encoding='utf8').read(); open(q, 'w', encoding='utf8').write(TWO.sub(f"/*two*/'{two}'/*end*/", t))
if only: sys.exit()
for w, out in ((400, 'hud'), (700, 'hudb')): make(TTFont(f'{NM}/@fontsource/b612/files/b612-latin-{w}-normal.woff2'), ASCII + '°±·×−–', out, 'Six Hud')
# 비행 일지 の書体: 名前の頭 = (元のファイル, 書体の名前, 使う鍵の頭)
G = NM + '/@expo-google-fonts/'
HAND = ('east-sea-dokdo/400Regular/EastSeaDokdo_400Regular', 'gaegu/400Regular/Gaegu_400Regular', 'nanum-pen-script/400Regular/NanumPenScript_400Regular', 'nanum-brush-script/400Regular/NanumBrushScript_400Regular', 'song-myung/400Regular/SongMyung_400Regular', 'gowun-batang/400Regular/GowunBatang_400Regular', 'gamja-flower/400Regular/GamjaFlower_400Regular')
JAPAN = ('klee-one/600SemiBold/KleeOne_600SemiBold', 'zen-kurenaido/400Regular/ZenKurenaido_400Regular', 'yomogi/400Regular/Yomogi_400Regular', 'yomogi/400Regular/Yomogi_400Regular', 'shippori-mincho/600SemiBold/ShipporiMincho_600SemiBold', 'zen-kaku-gothic-new/400Regular/ZenKakuGothicNew_400Regular', 'zen-kurenaido/400Regular/ZenKurenaido_400Regular')
LATER = re.compile(r'pen_(\d+_|\d+[a-z]|date([3-9]|44)|day[2-9]|a[3-9]|f9)')
# 数の読み(diary.js の read)はコードで組み立てるので、その字も足す。日本語は、日付と天気の間の全角の空きも
COUNT = {'ko': '0123456789한두세네다섯여일곱덟아홉열스물무서른', 'en': '0123456789abcdefghijklmnopqrstuvwxyz', 'ja': '0123456789一二三四五六七八九十つ\u3000'}
UNIT = {'ko': 'm초-', 'en': 'ms-', 'ja': 'm秒-'}      # 뒷면 の数に付く単位
for lang in LANGS:
    text = re.sub(r'(?s)/\*.*?\*/', '', open(f'{SITE}/lang/{lang}.js', encoding='utf8').read()); rows = re.findall(r'(?m)^((\w+?)_\w*): (.*)$', text); of = lambda *H: {c for n, k, v in rows if k in H for c in v if not c.isspace()}; rule = {c for n, k, v in rows if re.fullmatch(r'pen_n\d', n) for c in v if not c.isspace()}      # rule: 右上の表の見出し。2권 ではボールペンで書く
    for (out, family, head, more), file in zip((('hand', 'Pencil', ('pen', 'call', 'prac', 'pock'), COUNT[lang] + '|DEFK' + UNIT[lang]), ('pen', 'Pen', ('ink',), COUNT[lang] + '|' + UNIT[lang]), ('crew', 'Crew', ('slip',), ''), ('note', 'Note', ('red',), COUNT[lang]), ('say', 'Voice', ('say',), '“”「」'), ('form', 'Form', ('leaf', 'card', 'gear', 'prac', 'pock'), '0123456789한국어English'), ('mine', 'Mine', ('mine',), COUNT[lang])), JAPAN if lang == 'ja' else HAND):
        if out == 'hand': now = {c for n, k, v in rows if k == 'pen' and not LATER.match(n) for c in v if not c.isspace()} | set(more) | {' '}; make(TTFont(G + file + '.ttf'), sorted(now), f'hand-{lang}', family); make(TTFont(G + file + '.ttf'), sorted((of(*head) - now) | {' '}), f'hand2-{lang}', family + '2')
        elif of(*head): make(TTFont(G + file + '.ttf'), sorted(of(*head) | set(more) | {' '} | (rule if out == 'pen' else set())), f'{out}-{lang}', family)
japanese()
make(TTFont(G + HAND[5] + '.ttf'), '한국어', 'tongue-ko', 'Tongue'); make(TTFont(G + JAPAN[5] + '.ttf'), '日本語', 'tongue-ja', 'Tongue')

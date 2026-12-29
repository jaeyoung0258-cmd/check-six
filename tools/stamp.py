#!/usr/bin/env python3
"""公開する前に1度走らせる。ファイルの中身から作った短い印を index.html の VER に書き、番地に付ける。
中身が変わったファイルだけが新しい番地になるので、更新した直後に古いファイルと混ざらず、変わっていない大きなファイルは読み直されない

  python3 tools/fonts.py path/to/node_modules      画面の文を変えた時だけ
  python3 tools/stamp.py
"""
import datetime, glob, hashlib, os, re
SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(SITE)
# 설정の「정보」に出す日付(韓国の日付)。印を作る前に書き換える
day = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime('%Y.%m.%d')
t = open('setup.js', encoding='utf8').read(); t, n = re.subn(r"const DAY = '[\d.]+';", f"const DAY = '{day}';", t); assert n == 1
open('setup.js', 'w', encoding='utf8').write(t)
files = sorted(f for p in ('*.js', 'lang/*.js', '*.json', 'planes/*', 'plain/*', 'snd/*.mp3', 'rec/*', 'war/*', '*.webp', 'fonts/*.woff2') for f in glob.glob(p))
ver = {f: hashlib.sha256(open(f, 'rb').read()).hexdigest()[:7] for f in files}
s = open('index.html', encoding='utf8').read()
s, n = re.subn(r'window\.VER = \{[^}]*\};', 'window.VER = {' + ','.join(f'"{f}":"{v}"' for f, v in ver.items()) + '};', s); assert n == 1
s = re.sub(r'url\(([\w./-]+\.webp)(?:\?v=\w+)?\)', lambda m: f'url({m[1]}?v={ver[m[1]]})' if m[1] in ver else m[0], s)
s = re.sub(r'\b(src|srcset)="([\w./-]+\.webp)(?:\?v=\w+)?"', lambda m: f'{m[1]}="{m[2]}?v={ver[m[2]]}"' if m[2] in ver else m[0], s)
open('index.html', 'w', encoding='utf8').write(s); print(len(ver), 'files stamped')

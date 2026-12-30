#!/usr/bin/env python3
"""公開の前に電話で試す版(비공개 확인판)をまとめる。1950年代の編だけを、番地に何も付けずに開くようにする

  python3 tools/preview.py            dist/1950/ にできる。中身をそのままアーティファクトとして上げる(非公開のまま)

中に入れるファイルは tools/preview_1950.txt。読むファイルが変わったら、頭から終わりまで1度動かして、呼ばれた物を書き直す
index.html では、公開版だけの札(og や icon)と印(VER)を外し、題と説明を差し替える
"""
import os, re, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT); OUT = 'dist/1950'
TITLE = 'CHECK SIX 1950년대 편 확인판'
ABOUT = '1950년대 한반도를 배경으로 한 공중전 게임의 확인판. F-51D 머스탱, 미그-15, F-86F 세이버로 동해안, 승호리 철교, 청천강, 양양 하늘을 나는 임무를 번호 순서로 이어서 하거나 골라서 할 수 있다. 진짜 지형과 새벽부터 노을까지의 빛, 눈 덮인 초가집, 필름과 칠판 장면. 폰을 가로로 들고 왼손으로 조종하고 오른손으로 쏜다. 3D flight combat game, WebGL.'
shutil.rmtree(OUT, ignore_errors=True); files = open('tools/preview_1950.txt', encoding='utf8').read().split()
for f in [*files, 'war/CREDITS.txt']: os.makedirs(os.path.dirname(f'{OUT}/{f}') or OUT, exist_ok=True); shutil.copyfile(f, f'{OUT}/{f}')
s = open('index.html', encoding='utf8').read()
def cut(a, b, n=1):
    global s; s, k = re.subn(a, lambda m: b, s, count=0, flags=re.S); assert k == n, (a[:60], k)
cut(r'<!-- 公開版だけ。.*?(?=<script>\nwindow\.SITE)', '')
cut(r'const FIFTY = !!window\.ONLY50', 'window.ONLY50 = 1; const FIFTY = !!window.ONLY50')
cut(r'window\.SITE = LITE \? 0 : 1;', 'window.SITE = 0;'); cut(r'window\.VER = \{[^}]*\};', 'window.VER = {};')
cut(r'<title>[^<]*</title>', f'<title>{TITLE}</title>\n<meta name="claude:search" content="{ABOUT}">')
s = re.sub(r'(\.(?:webp|woff2|js))\?v=\w+', r'\1', s); open(f'{OUT}/index.html', 'w', encoding='utf8').write(s)
n = [os.path.join(d, f) for d, _, F in os.walk(OUT) for f in F]; print(len(n), 'files', round(sum(map(os.path.getsize, n)) / 1e6, 1), 'MB')

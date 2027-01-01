#!/usr/bin/env python3
"""言語ごとの文(lang/*.js)がそろっているかを調べる。文を足したり消したりした後に走らせる

  python3 tools/words.py

見る事: どの言語にも同じ鍵があるか、使っていない鍵や無い鍵を呼んでいないか、値の入る所({0} など)の数が合うか、
        {@名前} が names.js にあるか、別の言語の字が混ざっていないか、使わないと決めた言葉(BAN)が残っていないか。問題があれば 1 で終わる
任務の文(MISSION)は、任務を閉めている間(missions.js の DUTY_OPEN)、日本語に無くてもよい。開けたら、日本語にも要る
"""
import glob, os, re, sys
SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(SITE)
L = {}
for f in sorted(glob.glob('lang/*.js')): L[os.path.basename(f)[:-3]] = dict(re.findall(r'^(\w+): (.*?),?$', open(f, encoding='utf8').read(), re.M))
base = L['ko']; bad = 0
OPEN = re.search(r'const DUTY_OPEN = true', open('missions.js', encoding='utf8').read()); MISSION = lambda k: not OPEN and re.match(r'(briefs|shadow|station)_', k)
def tell(head, items, soft=0):      # soft: 知らせるだけ。原稿を先に入れて、使うコードを後から書く時
    global bad
    if items: bad += 0 if soft else len(items); print(f'{head}: {len(items)}'); [print('   ', i) for i in items[:40]]
code = ''.join(open(f, encoding='utf8').read() for f in glob.glob('*.js') if not f.startswith('peerjs') and f not in ('words.js', 'names.js')) + open('index.html', encoding='utf8').read()
used = set(re.findall(r"\$t\('(\w+)'(?! \+)", code)) | set(re.findall(r'data-(?:l|h|l-[\w-]+)="(\w+)"', code)); used |= {k for k in base if re.search(r'^lang_', k)}
used |= set(re.findall(r"'((?:pen|ink|mine|slip|red|memo|say|rad|leaf|name)_\w+)'(?! \+)", code)) | set(re.findall(r'\b((?:say|rad)_\w+): ', code))      # 비행 일지 は、鍵を表に並べて持つ
for p in set(re.findall(r"\$t\('(\w+)' \+", code)) - {'lang_'}: used |= {k for k in base if k.startswith(p)}
names = set(re.findall(r'(?:^|[ {,])(\w+): (?:\'|\{ ko)', open('names.js', encoding='utf8').read(), re.M))
tell('無い鍵を呼んでいる', sorted(used - set(base))); tell('どこからも呼んでいない鍵', [k for k in base if k not in used and not k.endswith('_p')], 1)
holes = lambda v: set(re.findall(r'\{(\d)', v))
BAN = ['알아서']      # 勝手にやってくれる、簡単そう、と読める
tell('ko: 쓰지 않기로 한 말', [f'{k} {v[:60]}' for k, v in base.items() if any(w in v for w in BAN)])
for l, D in L.items():
    tell(f'{l}: 足りない鍵', [k for k in base if k not in D and not k.endswith('_p') and (l != 'ja' or not MISSION(k))]); tell(f'{l}: 余っている鍵', [k for k in D if k not in base and not k.endswith('_p')])
    tell(f'{l}: names.js に無い名前', sorted({n for v in D.values() for n in re.findall(r'\{@(\w+)', v)} - names))
    if l == 'ko': continue
    tell(f'{l}: 値の入る所が違う', [f'{k}  {base[k][:60]}  /  {v[:60]}' for k, v in D.items() if k in base and v.startswith("'") and base[k].startswith("'") and holes(v) - holes(base[k])])
    tell(f'{l}: ハングルが残っている', [f'{k} {v[:60]}' for k, v in D.items() if k != 'lang_ko' and re.search('[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]', v)])
print({l: len(D) for l, D in L.items()}, '問題なし' if not bad else f'要確認 {bad}'); sys.exit(1 if bad else 0)

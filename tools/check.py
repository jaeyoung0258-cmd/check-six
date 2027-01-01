#!/usr/bin/env python3
"""公開する前に走らせる確かめ。問題があれば止まる

  python3 tools/check.py

見る物
  文法            node --check
  消えた式        1行に多くを書くので、行の途中に // の説明を挟むと、その後ろの式が丸ごと消える。文法としては正しいので、ほかの道具では見つからない(結果の画面が出なくなったことがある)
  重なった名前    全部のファイルが1つの場を分け合うので、いちばん外側で同じ名前を2度決めると、片方が黙って消えるか、読み込みが止まる
  無い部品        $('番地') で呼ぶ物が、どこでも作られていない
  合流の印        git の合流で重なった所が、直されないまま残っている
"""
import glob, json, os, re, subprocess, sys
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SCAN = r"""
const fs = require('fs'), out = {};
for (const f of process.argv.slice(1)) {
  const s = fs.readFileSync(f, 'utf8'), n = s.length, names = [], notes = [], word = /[A-Za-z_$][\w$]*/y; let d = 0, i = 0, prev = '', decl = null, expect = false;
  function str(q) { i++; while (i < n) { if (s[i] === '\\') { i += 2; continue; } if (q === '`' && s[i] === '$' && s[i + 1] === '{') { i += 2; let k = 1; while (i < n && k) { if (s[i] === '{') k++; else if (s[i] === '}') k--; else if ('"\'`'.includes(s[i])) { str(s[i]); continue; } i++; } continue; } if (s[i] === q) { i++; return; } i++; } }
  while (i < n) {
    const c = s[i];
    if (c === '/' && s[i + 1] === '/') { const a = i; while (i < n && s[i] !== '\n') i++; notes.push([s.slice(0, a).split('\n').length, s.slice(a, i)]); continue; }
    if (c === '/' && s[i + 1] === '*') { i = s.indexOf('*/', i) + 2; continue; }
    if ('"\'`'.includes(c)) { str(c); prev = 's'; continue; }
    if (c === '/' && !/[\w)\]s]/.test(prev)) { i++; let cls = false; while (i < n) { if (s[i] === '\\') { i += 2; continue; } if (s[i] === '[') cls = true; if (s[i] === ']') cls = false; if (s[i] === '/' && !cls) { i++; break; } i++; } while (/[a-z]/.test(s[i])) i++; prev = 's'; continue; }
    if (/[A-Za-z_$]/.test(c)) { word.lastIndex = i; const w = word.exec(s)[0]; i += w.length; if (!d) { if (['const', 'let', 'var'].includes(w)) { decl = 'v'; expect = true; } else if (w === 'function' || w === 'class') { decl = 'f'; expect = true; } else if (expect) { names.push(w); expect = false; if (decl === 'f') decl = null; } } prev = ['return', 'typeof', 'case', 'in', 'of', 'delete', 'void'].includes(w) ? '(' : 'w'; continue; }
    if (!d && expect && (c === '{' || c === '[')) { let j = i, k = 0; do { if ('{['.includes(s[j])) k++; if ('}]'.includes(s[j])) k--; j++; } while (k); for (const m of s.slice(i, j).matchAll(/(?:^|[,{\[]|:\s*)\s*([A-Za-z_$][\w$]*)\s*(?=[,}\]=])/g)) names.push(m[1]); i = j; expect = false; continue; }
    if ('([{'.includes(c)) d++; if (')]}'.includes(c)) d--; if (!d && c === ',' && decl === 'v') expect = true; if (!d && c === ';') { decl = null; expect = false; }
    if (!/\s/.test(c)) prev = c; i++;
  }
  out[f] = { names, notes };
}
console.log(JSON.stringify(out));"""
bad = []; html = open('index.html', encoding='utf8').read(); order = re.findall(r"'(\w+)'", re.search(r'const CODE = \[(.*?)\];', html, re.S)[1]) + re.findall(r"'(\w+)'", re.search(r'const FIFTY_ONLY = \[(.*?)\];', html, re.S)[1]) + re.findall(r"'(\w+)'", re.search(r'const SECOND_ONLY = \[(.*?)\];', html, re.S)[1]); files = [m + '.js' for m in order]
for f in subprocess.run(['git', 'grep', '-lE', '^(<{7}|>{7}) '], capture_output=True, text=True).stdout.split(): bad.append(f'{f}: 合流の印が残っている')
for f in files:
    if not os.path.exists(f): bad.append(f'{f} が無い')
files = [f for f in files if os.path.exists(f)]
for f in files:
    r = subprocess.run(['node', '--check', f], capture_output=True, text=True)
    if r.returncode: bad.append(f'{f}: 文法 {r.stderr.strip().splitlines()[:3]}')
main = '\n' * html[:html.rindex('<script>')].count('\n') + html[html.rindex('<script>') + 8:html.rindex('</script>')]; open('/tmp/_index.js', 'w', encoding='utf8').write(main)
o = json.loads(subprocess.run(['node', '-e', SCAN, *files, '/tmp/_index.js'], capture_output=True, text=True, check=True).stdout)
CODE = re.compile(r"\$\('|;\s*(const|let|if|for|return)\b|\)\s*=>|\bconst \w+ *=|\.hidden *=|;\s*[\w.$()']+\s*[=(]")
for f, q in o.items():
    for n, t in q['notes']:
        if CODE.search(t): bad.append(f'{f}:{n}: 説明の中に式がある  {t[:130]}')
seen = {}; TWINS = {'cockpit.js', 'pits.js', 'pits2.js', 'pitglow.js', 'game.js'}      # 操縦席の部品は、わざと後の物で上書きする
for f, q in o.items():
    for w in set(q['names']): seen.setdefault(w, set()).add(f)
for w, L in seen.items():
    if len(L) > 1 and not L <= TWINS: bad.append(f'{w} が {", ".join(sorted(L))} の両方にある')
src = {f: open(f, encoding='utf8').read() for f in files}; made = set(re.findall(r'\bid="([\w-]+)"', html))
for s in src.values(): made |= set(re.findall(r'\bid="([\w-]+)"', s)) | set(re.findall(r"\.id = '([\w-]+)'", s)) | set(re.findall(r"\w\('([\w-]+)'", s))
heads = tuple(q for s in src.values() for q in re.findall(r'\bid="([\w-]+)\$\{', s))      # id="l-${...}" のように、後ろを足して作る物
for f, s in src.items():
    for k in sorted(set(re.findall(r"\$\('([\w-]+)'\)", s)) - made): k.startswith(heads) or bad.append(f"{f}: $('{k}') の部品が無い")
print('\n'.join(bad) if bad else f'{len(files)}個のファイル、問題なし'); sys.exit(bool(bad))

"""ネットに上がった版が、リポジトリの gh-pages と1文字まで同じかを見る。上げてから 1~2 分おいて走らせる
  python3 live_files.py pub      공개판      python3 live_files.py try [이름]      시험판 모두, 이름을 쓰면 그 하나(/try/이름/)
  違うファイルが出たら、まだ配られている途中なので少し待ってもう一度。同じファイルがずっと違う時は GitHub Pages の配布が止まっている。何も書き換えない"""
import concurrent.futures as cf, hashlib, os, ssl, subprocess, sys, urllib.parse, urllib.request
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')); URL = 'https://jaeyoung0258-cmd.github.io/check-six/'; kind = sys.argv[1] if len(sys.argv) > 1 else ''
if kind not in ('pub', 'try'): sys.exit(__doc__)
git = lambda *a: subprocess.run(['git', *a], cwd=ROOT, capture_output=True, check=True).stdout
git('fetch', '-q', 'origin', '+refs/heads/gh-pages:refs/remotes/origin/gh-pages'); files = [f for f in git('ls-tree', '-r', '--name-only', '-z', 'origin/gh-pages').decode().split('\0') if f]
only = 'try/' + (sys.argv[2] + '/' if len(sys.argv) > 2 else ''); files = [f for f in files if f.startswith(only)] if kind == 'try' else [f for f in files if not f.startswith(('try/', 'tools/', '.'))]
CA = os.path.expanduser('~/.ccr/ca-bundle.crt'); ctx = ssl.create_default_context(cafile=CA if os.path.exists(CA) else None)      # 手元の箱では中継の証明書が要る
def look(f):
    mine = git('show', 'origin/gh-pages:' + f); why = ''
    for _ in range(3):
        try: got = urllib.request.urlopen(urllib.request.Request(URL + urllib.parse.quote(f) + '?x=' + hashlib.md5(mine).hexdigest()[:6], headers={'User-Agent': 'Mozilla/5.0'}), timeout=40, context=ctx).read(); return None if got == mine else f'{f}  저장소 {len(mine)}, 인터넷 {len(got)}'
        except Exception as e: why = str(e)[:80]
    return f'{f}  {why}'
if not files: sys.exit('견줄 파일이 없다. python3 tools/try.py list 로 이름을 본다')
with cf.ThreadPoolExecutor(8) as ex: bad = [q for q in ex.map(look, files) if q]
print({'pub': '공개판', 'try': '시험판'}[kind], git('log', '-1', '--format=%h %s', 'origin/gh-pages').decode().strip()[:90]); print(f'{len(files)}개 견줌, 다른 것 {len(bad)}'); print('\n'.join('  ' + b for b in bad[:10])); sys.exit(bool(bad))

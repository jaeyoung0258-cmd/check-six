#!/usr/bin/env python3
"""공개 전에 휴대폰으로 해 볼 판을 gh-pages 의 try/가지이름/ 폴더에 올린다. 가지마다 폴더가 따로라서 하나를 올려도 다른 시험판은 그대로 남는다. 공개판의 파일도 건드리지 않는다

  python3 tools/stamp.py && python3 tools/try.py        지금 폴더의 파일을 지금 가지의 이름으로 올린다
  python3 tools/try.py name=duel2                       가지 이름 대신 쓸 이름을 정한다
  python3 tools/try.py off [이름]                       그 시험판만 내린다. 이름이 없으면 지금 가지의 것
  python3 tools/try.py list                             지금 올라가 있는 것을 본다. 아무것도 바꾸지 않는다

주소는 https://jaeyoung0258-cmd.github.io/check-six/try/가지이름/ . 가지 이름의 / 는 - 로 바꾼다. 올린 뒤 1~3분 걸린다
https://jaeyoung0258-cmd.github.io/check-six/try/ 에는 올라가 있는 시험판의 목록이 나온다. 예전 초대 링크(try/#방)로 온 사람은 공개판의 같은 방으로 보낸다
sw.js 는 넣지 않는다. index.html 의 TRIAL 이 이 주소에서 sw.js 등록도 끈다
REMOTE=/tmp/x.git 를 앞에 붙이면 origin 대신 그곳에 올려 본다(tools/test/try_apart.py 가 쓴다)"""
import datetime, html, json, os, re, shutil, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT); HOME = 'https://jaeyoung0258-cmd.github.io/check-six/'; REMOTE = os.environ.get('REMOTE', 'origin')
run = lambda *a, **k: subprocess.run(a, check=True, capture_output=True, text=True, **k).stdout.strip()
SKIP = ('tools/', '.github/', 'dist/', 'try/', 'README.md', 'sw.js', '.gitignore', '.nojekyll'); NOTE = 'try.json'      # NOTE: 시험판 폴더마다 하나. 이것이 있는 폴더만 시험판으로 친다
LIST = '''<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>CHECK SIX 시험판</title>
<script>if (location.hash || location.search) location.replace("../" + location.search + location.hash)</script>
<style>body{margin:0;padding:20px max(20px,env(safe-area-inset-right)) 28px max(20px,env(safe-area-inset-left));background:#122647;color:#f2fff4;font:16px/1.5 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all}h1{margin:0 0 12px;font-size:18px}a{display:block;max-width:720px;margin:0 0 8px;padding:10px 16px;border-radius:4px;background:#1d3763;color:inherit;text-decoration:none}a:focus-visible{outline:3px solid #ffc83a}b{font-size:18px}small{display:block;color:#b9c8dc;font-size:14px}</style></head>
<body><h1>CHECK SIX 시험판</h1>
%s<a href="../"><b>공개판</b></a>
</body></html>
'''
def tip():      # 인터넷의 gh-pages 를 받아 그 커밋을 돌려준다. 여럿이 한 폴더에서 돌려도 섞이지 않게 저마다 다른 이름으로 받는다
    ref = f'refs/try/{os.getpid()}'; run('git', 'fetch', '-q', REMOTE, '+refs/heads/gh-pages:' + ref); at = run('git', 'rev-parse', ref); run('git', 'update-ref', '-d', ref); return at
def trials(top):
    L = {d: json.load(open(f'{top}/{d}/{NOTE}', encoding='utf8')) for d in os.listdir(top) if os.path.exists(f'{top}/{d}/{NOTE}')} if os.path.isdir(top) else {}
    return dict(sorted(L.items(), key=lambda q: q[1]['day'], reverse=True))
def build(out, name):
    for f in run('git', '-c', 'core.quotepath=off', 'ls-files', '-co', '--exclude-standard').splitlines():
        if f.startswith(SKIP) or not os.path.exists(f): continue
        os.makedirs(os.path.dirname(f'{out}/{f}'), exist_ok=True); shutil.copyfile(f, f'{out}/{f}')
    p = out + '/index.html'; s = open(p, encoding='utf8').read(); s, n = re.subn(r'(<meta property="og:(?:url|image)" content=")' + re.escape(HOME), rf'\g<1>{HOME}try/{name}/', s); assert n == 2 and 'window.TRIAL' in s
    s = s.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="robots" content="noindex">', 1); open(p, 'w', encoding='utf8').write(s)
    day = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime('%Y-%m-%d %H:%M'); json.dump({'branch': branch, 'commit': run('git', 'rev-parse', '--short', 'HEAD'), 'say': run('git', 'log', '-1', '--format=%s')[:60], 'day': day}, open(f'{out}/{NOTE}', 'w', encoding='utf8'), ensure_ascii=False)
def put(name, off):      # 한 번 해 본다. 그 사이에 다른 스레드가 gh-pages 를 바꿨으면 False
    base = tip(); tmp = tempfile.mkdtemp(); run('git', 'worktree', 'add', '-q', '--detach', tmp, base)
    try:
        top = tmp + '/try'; os.makedirs(top, exist_ok=True); had = trials(top)
        if off and name not in had: sys.exit(f'{name} 시험판은 올라가 있지 않다. 있는 것: {" ".join(had) or "없음"}')
        for f in os.listdir(top):      # 나누기 전에 try/ 바로 아래에 펼쳐 두던 판을 치운다
            if f not in had: shutil.rmtree(f'{top}/{f}') if os.path.isdir(f'{top}/{f}') else os.remove(f'{top}/{f}')
        shutil.rmtree(f'{top}/{name}', ignore_errors=True); off or build(f'{top}/{name}', name); now = trials(top); e = html.escape
        open(top + '/index.html', 'w', encoding='utf8').write(LIST % ''.join(f'<a href="{e(d)}/"><b>{e(d)}</b><small>{e(q["day"])} {e(q["say"])}</small></a>\n' for d, q in now.items()))
        run('git', 'add', '-A', '-f', 'try', cwd=tmp); touched = run('git', '-c', 'core.quotepath=off', 'diff', '--cached', '--no-renames', '--name-only', cwd=tmp).splitlines()
        wrong = [f for f in touched if not f.startswith('try/') or f.split('/')[1] in had and f.split('/')[1] != name]; assert not wrong, f'다른 판의 파일이 바뀌려고 한다 {wrong[:3]}'
        if not touched: print('바뀐 것이 없다', f'{HOME}try/{name}/'); return True
        for k in ('user.name', 'user.email'): run('git', 'config', k, run('git', 'config', k), cwd=tmp)
        run('git', 'commit', '-q', '-m', f'시험판 {name} 내림' if off else f"시험판 {name}({run('git', 'rev-parse', '--short', 'HEAD')})", cwd=tmp)
        r = subprocess.run(['git', 'push', '-q', REMOTE, 'HEAD:refs/heads/gh-pages'], cwd=tmp, capture_output=True, text=True)
        if r.returncode: moved = tip() != base; return False if moved else sys.exit('올리지 못했다\n' + r.stderr)
        size = sum(os.path.getsize(os.path.join(d, f)) for d, _, F in os.walk(tmp) for f in F if '/.git' not in d) / 1e6
        print(f'{name} 내림' if off else f'{len(touched)}개 파일을 올렸다 {HOME}try/{name}/'); print('올라가 있는 시험판:', ' '.join(now) or '없음', f'  공개판까지 모두 {size:.0f}MB'); size > 900 and print('GitHub Pages 의 한도는 1GB 다. 안 쓰는 시험판을 내린다'); return True
    finally: run('git', 'worktree', 'remove', '--force', tmp)
if __name__ == '__main__':
    A = sys.argv[1:]; O = dict(a.split('=', 1) for a in A if '=' in a); A = [a for a in A if '=' not in a]; off = A[:1] == ['off']; branch = run('git', 'branch', '--show-current')
    if set(O) - {'name'} or A and not off and A != ['list'] or len(A) > 2: sys.exit(__doc__)
    if A == ['list']:
        base = tip(); L = [f for f in run('git', 'ls-tree', '-r', '--name-only', base, 'try/').splitlines() if re.fullmatch(rf'try/[^/]+/{NOTE}', f)]
        for f in L: q = json.loads(run('git', 'show', base + ':' + f)); print(HOME + f[:-len(NOTE)], q['commit'], q['day'], q['say'])
        sys.exit(0 if L else '올라가 있는 시험판이 없다')
    name = re.sub(r'[^0-9A-Za-z._-]+', '-', O.get('name') or (A[1] if len(A) > 1 else branch)).strip('-.')
    if not name or name == 'index.html': sys.exit('시험판 이름이 없다. name=이름 을 붙인다')
    if name in ('main', 'gh-pages') and not off: sys.exit(f'{name} 은 시험판으로 올리지 않는다')
    if not off and subprocess.run([sys.executable, 'tools/check.py']).returncode: sys.exit('고칠 곳이 있어 올리지 않았다')
    for _ in range(4):
        if put(name, off): break
    else: sys.exit('gh-pages 가 계속 바뀌어 올리지 못했다. 잠시 뒤에 다시')

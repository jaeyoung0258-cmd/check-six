#!/usr/bin/env python3
"""공개 전에 휴대폰으로 해 볼 판을 gh-pages 의 try 폴더에 올린다. 공개판의 첫 화면(gh-pages 의 나머지 파일)은 건드리지 않는다

  python3 tools/stamp.py && python3 tools/try.py        지금 폴더의 파일을 그대로 올린다
  python3 tools/try.py off                              시험판을 내린다. try 주소로 온 사람은 공개판의 같은 자리(초대 링크의 방도)로 보낸다

주소는 https://jaeyoung0258-cmd.github.io/check-six/try/ . 올린 뒤 1~3분 걸린다
sw.js 는 넣지 않는다. index.html 의 TRIAL 이 이 주소에서 sw.js 등록도 끈다"""
import os, re, shutil, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT); HOME = 'https://jaeyoung0258-cmd.github.io/check-six/'
run = lambda *a, **k: subprocess.run(a, check=True, capture_output=True, text=True, **k).stdout.strip()
GO = '<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><meta name="robots" content="noindex"><title>CHECK SIX</title><script>location.replace("../" + location.search + location.hash)</script><a href="../">CHECK SIX</a></html>\n'
SKIP = ('tools/', '.github/', 'dist/', 'README.md', 'sw.js', '.gitignore', '.nojekyll')
if 'off' not in sys.argv and subprocess.run([sys.executable, 'tools/check.py']).returncode: sys.exit('고칠 곳이 있어 올리지 않았다')
run('git', 'fetch', '-q', 'origin', '+refs/heads/gh-pages:refs/remotes/origin/gh-pages'); tmp = tempfile.mkdtemp(); run('git', 'worktree', 'add', '-q', '--detach', tmp, 'origin/gh-pages')
try:
    shutil.rmtree(tmp + '/try', ignore_errors=True)
    if 'off' not in sys.argv:
        for f in run('git', 'ls-files', '-co', '--exclude-standard').splitlines():
            if f.startswith(SKIP) or not os.path.exists(f): continue
            os.makedirs(os.path.dirname(f'{tmp}/try/{f}'), exist_ok=True); shutil.copyfile(f, f'{tmp}/try/{f}')
        p = tmp + '/try/index.html'; s = open(p, encoding='utf8').read(); s, n = re.subn(r'(<meta property="og:(?:url|image)" content=")' + re.escape(HOME), rf'\g<1>{HOME}try/', s); assert n == 2 and 'window.TRIAL' in s
        s = s.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="robots" content="noindex">', 1); open(p, 'w', encoding='utf8').write(s)
    else: os.makedirs(tmp + '/try'); open(tmp + '/try/index.html', 'w', encoding='utf8').write(GO)
    run('git', 'add', '-A', 'try', cwd=tmp); touched = [f for f in run('git', 'diff', '--cached', '--name-only', cwd=tmp).splitlines()]
    assert all(f.startswith('try/') for f in touched), '공개판 파일이 바뀌려고 한다'
    if not touched: print('바뀐 것이 없다'); sys.exit()
    for k in ('user.name', 'user.email'): run('git', 'config', k, run('git', 'config', k), cwd=tmp)
    run('git', 'commit', '-q', '-m', '시험판을 내림' if 'off' in sys.argv else f"시험판({run('git', 'branch', '--show-current')} {run('git', 'rev-parse', '--short', 'HEAD')})", cwd=tmp); run('git', 'push', '-q', 'origin', 'HEAD:refs/heads/gh-pages', cwd=tmp); print(len(touched), '개 파일을 올렸다', HOME + 'try/')
finally: run('git', 'worktree', 'remove', '--force', tmp)

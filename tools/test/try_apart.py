"""시험판(tools/try.py)이 서로를 지우지 않는지 본다. 진짜 gh-pages 가 아니라 임시로 베낀 저장소에 올려 본다. 1분쯤 걸린다
  python3 try_apart.py
두 이름을 한꺼번에 올리고, 하나를 다시 올리고, 하나를 내리면서 나머지 판과 공개판의 파일이 그대로인지 견준다"""
import os, shutil, subprocess, sys, tempfile
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')); BOX = tempfile.mkdtemp(); X = BOX + '/x.git'; BAD = []
git = lambda *a, d=ROOT: subprocess.run(['git', *a], cwd=d, capture_output=True, text=True, check=True).stdout.strip()
def ok(c, w, *a): print('맞음' if c else '틀림', w, *a, flush=True); c or BAD.append(w)
go = lambda *a: subprocess.Popen([sys.executable, 'tools/try.py', *a], cwd=ROOT, env={**os.environ, 'REMOTE': X}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
def done(*P): L = [(p.communicate()[0], p.returncode) for p in P]; [ok(c == 0, '끝남', '' if c == 0 else t[-400:]) for t, c in L]; return L
def see():      # 폴더 이름 → 내용의 표시. 공개판은 try 를 뺀 나머지
    top = dict(reversed(q.split(None, 2)[2].split('\t')) for q in git('ls-tree', 'gh-pages', d=X).splitlines()); t = top.pop('try', None)
    return sorted(top.items()), dict(reversed(q.split(None, 2)[2].split('\t')) for q in git('ls-tree', t, d=X).splitlines()) if t else {}
def borrow():      # 파일은 베끼지 않고 이 저장소의 것을 빌려 쓴다. 얕게 받은(shallow) 저장소여도 된다
    own = os.path.join(ROOT, git('rev-parse', '--git-common-dir')); git('init', '-q', '--bare', X); open(X + '/objects/info/alternates', 'w').write(own + '/objects\n'); git('config', 'receive.shallowUpdate', 'true', d=X)
    if os.path.exists(own + '/shallow'): shutil.copyfile(own + '/shallow', X + '/shallow')
try:
    git('fetch', '-q', 'origin', '+refs/heads/gh-pages:refs/remotes/origin/gh-pages'); borrow(); git('update-ref', 'refs/heads/gh-pages', git('rev-parse', 'origin/gh-pages'), d=X); pub, old = see()
    keep = {d for d in old if subprocess.run(['git', 'cat-file', '-e', f'gh-pages:try/{d}/try.json'], cwd=X, capture_output=True).returncode == 0}; print('지금 있는 시험판', sorted(keep) or '없음')
    done(go('name=apart-a'), go('name=apart-b')); p, t = see(); ok(p == pub, '공개판 그대로'); ok(set(t) == keep | {'apart-a', 'apart-b', 'index.html'}, '한꺼번에 올린 둘이 모두 있음', sorted(t)); ok(all(t[d] == old[d] for d in keep), '원래 있던 시험판 그대로')
    page = git('show', 'gh-pages:try/apart-a/index.html', d=X); ok('check-six/try/apart-a/"' in page and 'noindex' in page, '주소와 noindex'); ok('sw.js' not in git('ls-tree', '--name-only', 'gh-pages:try/apart-a', d=X).split(), 'sw.js 없음')
    done(go('name=apart-a')); p, u = see(); ok(p == pub and u['apart-b'] == t['apart-b'], 'a를 다시 올려도 b는 그대로')
    done(go('off', 'apart-a')); p, u = see(); ok(p == pub and 'apart-a' not in u and u.get('apart-b') == t['apart-b'], 'a를 내려도 b는 그대로'); page = git('show', 'gh-pages:try/index.html', d=X); ok('apart-b/' in page and 'apart-a/' not in page, '목록도 맞음')
    q = go('off', 'apart-zzz'); q.communicate(); ok(q.returncode != 0 and see() == (p, u), '없는 이름은 내리지 않음')
finally: shutil.rmtree(BOX, ignore_errors=True)
print('문제', len(BAD), BAD); sys.exit(bool(BAD))

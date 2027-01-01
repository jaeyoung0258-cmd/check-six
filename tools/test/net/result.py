"""2台の試験(net.yml)の結果を読む。今のコミットで動いた物だけを見る
  python3 tools/test/net/result.py wait [秒=540]      終わるまで待って、仕事ごとの結果
  python3 tools/test/net/result.py log                終わった仕事の記録を work/out/job_*.log に。RESULT の行が答え
  python3 tools/test/net/result.py now                待たずに、今の様子と記録
--any を付けると、コミットが違っても一番新しい物を見る"""
import json, os, subprocess, sys, time
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')); OUT = os.environ.get('CS_OUT') or os.path.join(ROOT, 'work/out'); os.makedirs(OUT, exist_ok=True)
R = 'https://api.github.com/repos/jaeyoung0258-cmd/check-six'
def get(u, raw=False):
    r = subprocess.run(['curl', '-sS', '-L', '-m', '60', u], capture_output=True)
    return r.stdout if raw else json.loads(r.stdout or b'{}')
def last(branch=None, name='net', sha=None):
    branch = branch or subprocess.run(['git', '-C', ROOT, 'branch', '--show-current'], capture_output=True, text=True).stdout.strip()
    for r in get(f'{R}/actions/runs?per_page=20&branch={branch}').get('workflow_runs', []):
        if r['name'] == name and (not sha or r['head_sha'].startswith(sha)): return r
def jobs(rid): return get(f'{R}/actions/runs/{rid}/jobs?per_page=50').get('jobs', [])
if __name__ == '__main__':
    A = [a for a in sys.argv[1:] if a[:2] != '--']; what = A[0] if A else 'now'; T = time.time(); lim = float(A[1]) if len(A) > 1 else 540
    sha = subprocess.run(['git', '-C', ROOT, 'rev-parse', 'HEAD'], capture_output=True, text=True).stdout.strip() if '--any' not in sys.argv else None
    while True:
        r = last(sha=sha)
        if r and r['status'] == 'completed' or time.time() - T > lim or what != 'wait': break
        time.sleep(12)
    if not r: print('이 커밋으로 돌린 시험이 없음'); sys.exit(1)
    print(r['id'], r['status'], r['conclusion'], r['created_at'], r['head_sha'][:7])
    for j in jobs(r['id']):
        print('---', j['id'], j['name'], j['status'], j['conclusion'])
        if what in ('log', 'now') and j['conclusion'] not in (None, 'skipped'):
            t = get(f"{R}/actions/jobs/{j['id']}/logs", raw=True).decode('utf8', 'replace'); f = os.path.join(OUT, 'job_' + j['name'].replace(' ', '_').replace('/', '_') + '.log'); open(f, 'w').write(t); print(f); [print('   ', q[29:][:300]) for q in t.split('\n') if 'RESULT' in q]

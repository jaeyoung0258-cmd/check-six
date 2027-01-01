"""확인판에 올릴 파일을 고른다. python3 pub.py 올라가 있는 판의 커밋"""
import subprocess, os, sys, json
os.chdir('/home/claude/check-six'); base=sys.argv[1]; D='dist/1950'; ch=[]; sh=lambda *a: subprocess.run(['git','show',*a],capture_output=True)
old=set(sh(f'{base}:tools/preview_1950.txt').stdout.decode().split('\n'))|{'index.html'}
for r,_,fs in os.walk(D):
    for f in fs:
        p=os.path.relpath(os.path.join(r,f),D); b=open(os.path.join(r,f),'rb').read(); q=sh(f'{base}:{p}')
        if q.returncode or q.stdout!=b or p not in old: ch.append((p,len(b)))
print(len(ch), sum(s for _,s in ch)); print(json.dumps([{'as':p,'path':os.path.abspath(f'{D}/{p}')} for p,_ in sorted(ch)]))

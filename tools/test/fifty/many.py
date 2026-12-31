"""여러 판을 나란히. python3 many.py 종류,종류 판수 초 [시작 단계] [동시에]"""
import os, sys, subprocess, concurrent.futures as cf
HERE=os.path.dirname(os.path.abspath(__file__))
kinds=sys.argv[1].split(','); n=int(sys.argv[2]); cap=sys.argv[3]; at=sys.argv[4] if len(sys.argv)>4 else ''; k=int(sys.argv[5]) if len(sys.argv)>5 else 4
def run(kind): r=subprocess.run(['python3',HERE+'/pads.py',kind,'1',cap]+([at] if at and at!='-' else []),capture_output=True,text=True); return kind,r.stdout.strip() or r.stderr[-600:]
with cf.ThreadPoolExecutor(k) as ex:
    for f in cf.as_completed([ex.submit(run,q) for q in kinds for _ in range(n)]): print(f.result()[1],flush=True)

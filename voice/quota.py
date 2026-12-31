"""어떤 듣는 모델이 지금 대답하는지 한 번씩만 물어본다"""
import json,os,sys,urllib.request,urllib.error,time
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import make,importlib
from concurrent.futures import ThreadPoolExecutor
Q=json.load(open(os.path.join(HERE,'quota.json'),encoding='utf8')); import base64,subprocess
def wav(p): return base64.b64encode(subprocess.run(['flac','-d','-s','-c',os.path.join(HERE,p)],capture_output=True,check=True).stdout).decode()
A=wav(Q['clip']); R={}
def one(m):
    b={'contents':[{'role':'user','parts':[{'text':Q['ask']},{'inline_data':{'mime_type':'audio/wav','data':A}}]}]}
    r=urllib.request.Request(make.BASE+f'/models/{m}:generateContent',data=json.dumps(b).encode(),headers={'x-goog-api-key':make.KEY,'Content-Type':'application/json'},method='POST'); t=time.time()
    try:
        with urllib.request.urlopen(r,timeout=120) as f: d=json.load(f); R[m]=['ok',round(time.time()-t,1),''.join(p.get('text','') for p in d['candidates'][0]['content'].get('parts',[]))[:600]]
    except urllib.error.HTTPError as e: R[m]=[e.code,e.read().decode('utf8','replace')[:420]]
    except Exception as e: R[m]=[type(e).__name__,str(e)[:200]]
    print(m,R[m],flush=True)
with ThreadPoolExecutor(6) as x: list(x.map(one,Q['models']))
json.dump(R,open(os.path.join(HERE,'heard','quota.json'),'w'),ensure_ascii=False,indent=1)

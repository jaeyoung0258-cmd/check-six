"""고른 것을 final2 에 놓고, 빠르기와 긁는 정도를 정해 how.json 에 적고, lines.js 의 글을 그 말로 바꾼다.  put.py 고른것.json   {번호: [파일, 자막, {…}]}"""
import sys,json,os,re,shutil,numpy as np; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import book,said,rough,gm
O='/home/claude/work/final2/'; G='/home/claude/check-six/lines.js'
def how(p,loud,w=None):
    d=rough.grit(said.V+p); p0,d=gm.one((p,w or ''))if w else (p,d); real=d.get('real') or d.get('rate') or 6; h=d.get('hnr') or 8
    want=7.4 if loud else 6.9; k=float(np.clip(want/real,1,1.22 if loud else 1.16)); r=float(np.clip((h-5.5)*.09,0,.42)); return {'fast':round(k,3),'rough':round(r,2)}
def put(C):
    os.makedirs(O,exist_ok=True); H=json.load(open(O+'how.json')) if os.path.exists(O+'how.json') else {}; s=open(G,encoding='utf8').read()
    for n,v in C.items():
        k=n.split('_')[0]; p,t=v[0],v[1]; shutil.copy(said.V+p,O+n+'.flac'); H[n]={**how(p,bool(book.LINES[k][0]['loud']),t),**(v[2] if len(v)>2 else {})}
        if n==k: q=re.search(rf"(\b{k}: ')((?:[^'\\]|\\.)*)(')",s); w=q[2].split('|')[0]; s=s[:q.start(2)]+w+'|'+t.replace("'","\\'")+s[q.end(2):]
    json.dump(H,open(O+'how.json','w'),ensure_ascii=False,indent=0); open(G,'w',encoding='utf8').write(s); return H
if __name__=='__main__': H=put(json.load(open(sys.argv[1]))); print({k:H[k] for k in json.load(open(sys.argv[1]))})

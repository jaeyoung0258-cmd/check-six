"""고른 것을 final2 에 놓고 how.json 과 lines.js 를 맞춘다.  put3.py 고른것.json   {번호: [파일, 자막, 남길 말 또는 "", {fast,deep,rough,gap}]}"""
import sys,json,os,re,shutil,numpy as np,soundfile as sf; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice','/home/claude/work/script']
import said,gm,gm3,chop,sol
O='/home/claude/work/final2/'; G='/home/claude/check-six/lines.js'; DEEP={'won':1.06,'tell':1.06,'deok':1.10}
def put(C,logs,deep=DEEP,verb=1):
    os.makedirs(O,exist_ok=True); H=json.load(open(O+'how.json')) if os.path.exists(O+'how.json') else {}; s=open(G,encoding='utf8').read(); M=said.table(logs)
    for n,v in C.items():
        k=n.split('_')[0]; p,t,keep,o=(list(v)+['',{}])[:4] if len(v)<4 else v; S=sol.book.LINES[k][0]; r=sol.role(S); loud=bool(S['loud']); w=gm3.tidy(M.get(p,t)); note=''
        if keep: y,h=chop.cut(p,w,keep); sf.write(O+n+'.flac',y,24000); w=keep; note=h
        else: shutil.copy(said.V+p,O+n+'.flac'); y,_=sf.read(O+n+'.flac')
        a=np.sqrt(np.convolve(y**2,np.ones(240)/240,'same')); on=a>np.percentile(a,95)*.05; i=np.where(on)[0]; span=(i[-1]-i[0])/24000; q=np.diff(i); gap=q[q>2900].sum()/24000; real=len(gm.syl(w))/max(.2,span-gap)
        q={'deep':deep.get(r,1.0),'fast':round(float(np.clip((7.0 if loud else 6.0)/real,1,1.18 if loud else 1.08)),3),'rough':0}
        if not loud: q['gap']=.9 if k[0] in 'np' else .5
        q.update(o or {}); H[n]=q
        m=re.search(rf"(\b{n}: ')((?:[^'\\]|\\.)*)(')",s)
        if m: s=s[:m.start(2)]+m[2].split('|')[0]+'|'+t.replace("'","\\'")+s[m.end(2):]
        elif n!=k: m=re.search(rf"(\b{k}: '((?:[^'\\]|\\.)*)')",s); s=s[:m.end()]+f", {n}: '{m[2].split('|')[0]}|{t}'"+s[m.end():]
        if verb: print(n,q,note)
    json.dump(H,open(O+'how.json','w'),ensure_ascii=False,indent=0); open(G,'w',encoding='utf8').write(s)
if __name__=='__main__': put(json.load(open(sys.argv[1])),sys.argv[2].split(','))

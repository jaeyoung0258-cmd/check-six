"""장면마다 고른 통째 녹음에서 줄을 잘라 내어 게임에 넣을 생소리로 만든다.  assemble5.py 낼폴더 장면:이름[,대신할 이름…] …  (줄:이름 으로 한 줄만 바꿀 수도 있다)"""
import sys,json,os,glob,shutil,numpy as np,soundfile as sf; sys.path[:0]=['/home/claude/work/script','/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import chap5 as C,warmix as Z,assemble as A,post; T='/home/claude/work/vox/voice/talk/'; CUT='/home/claude/work/script/cut/'; _L={}
LOUD=lambda who,i,st: i[0] in 'g' or any(k in st for k in ('shout','scream','bark','roar','very fast','loud','furious','panicked'))
DEEP={'W':1.04,'w':1.04,'S':1.03,'H':1.0,'s':1.03}      # 원호는 조금 더 낮게. 같은 사람으로 들리게 이야기할 때도
SHIFT={}      # 한 목소리로 두세 사람을 할 때, 사람마다 조금씩 다르게 {번호: 낮추는 배수}
for i in ('r603','r605','r614'): SHIFT[i]=1.06      # 길남
for i in ('r609','r611'): SHIFT[i]=.97              # 만복
def table(n):
    if n not in _L: _L[n]={l['id']:l for l in json.load(open(CUT+n+'.json'))}
    return _L[n]
def raw(n,q):
    who,i,t,st=q; l=table(n).get(i)
    if not l: return None,0
    lo=LOUD(who,i,st); y=Z.cut(T+n+'.flac',A.tight(l['parts'],.16 if lo else .46),DEEP.get(who,1.0)*SHIFT.get(i,1.0)); return y,l['ok']
def build(out,pick,over={},least=.45):
    os.makedirs(out,exist_ok=True); [os.remove(f) for f in glob.glob(out+'/*.wav')]; R=[]; miss=[]
    for k,names in pick.items():
        for q in C.rows(k):
            best=None
            for n in ([over[q[1]]] if q[1] in over else []) + names:
                y,ok=raw(n,q)
                if y is None: continue
                if best is None or ok>best[2]+.25: best=(n,y,ok)
                if ok>=least or q[1] in over: break
            if best is None: miss.append(q[1]); continue
            n,y,ok=best; sf.write(f'{out}/{q[1]}.wav',y,24000); R.append((q[1],n,ok,len(y)/24000))
    print('줄',len(R),'빠짐',miss,'또렷함',round(float(np.mean([r[2] for r in R])),3),'흐린 줄',[(r[0],r[1],r[2]) for r in R if r[2]<.5]); return R
if __name__=='__main__':
    pick,over={},{}
    for a in sys.argv[2:]:
        k,v=a.split(':')
        if k in C.S: pick[k]=v.split(',')
        else: over[k]=v
    build(sys.argv[1],pick,over)

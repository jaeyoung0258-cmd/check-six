"""후보마다 줄을 잘라 같은 틈으로 이어 붙인다. 게임 소리는 빼고 무전 소리만 입힌다"""
import sys,json,os,numpy as np,soundfile as sf,subprocess; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import warmix as Z,cutlines as C,war3,war4,post; R=Z.R
isnew=lambda n: n[0] in 'fgabh' and n[1:].isdigit() and int(n[1:])>=21
T='/home/claude/work/vox/voice/talk/'; V='/home/claude/work/vox/voice/duet/'
GAP={'c1':.9,'c5':1.6,'c6':.9,'d1':1.8,'d2':.9,'d3':.9,'d4':2.0}
def lines(n):      # {번호: (파일, 덩어리들)}
    if os.path.exists(T+n+'.flac'):
        L=json.load(open(f'/home/claude/work/rough/cut_{n}.json')); return {q[1]:(T+n+'.flac',l['parts'],l['ok']) for q,l in zip(war3.N,L) if l}      # 두 대본의 차례와 번호는 같다
    s,t=n.split('_'); out={}
    for k,q in enumerate(war3.N):
        p=f'{V}{s}/{t}_{k:02d}_{q[0]}.flac'
        if os.path.exists(p): x=C.ear.load(p,24000).astype('f8'); B=C.blocks(x); out[q[1]]=(p,[list(b) for b in B],1)
    return out
_L=lines
def one(k,src):      # src 가 w2/1_10_W 처럼 적혀 있으면 주고받기 녹음 한 조각
    if '/' in src: p=V+src+'.flac'; return p,[list(b) for b in C.blocks(C.ear.load(p,24000).astype('f8'))],1
    return lines(src)[k]
def tight(parts,most):      # 짧은 쉼은 그대로 두고, most 보다 긴 쉼만 줄인다
    Q=[list(parts[0])]
    for a,b in parts[1:]:
        if a-Q[-1][1]<=max(.24,most): Q[-1][1]=b
        else: Q.append([a,b])
    return [(max(0,a-.04),b+(.05 if i+1<len(Q) else .17),max(.02,most-.08) if i+1<len(Q) else 0,1.0,0) for i,(a,b) in enumerate(Q)]
def dry(n,dw=1.04,dd=1.0,fx=True):
    L=lines(n); out=[np.zeros(int(.2*R))]; at={}
    for q in war3.N:
        if q[1] not in L: continue
        p,parts,_=L[q[1]]; calm=q[1] in ('c5','c6','d1','d2','d4'); y=Z.cut(p,tight(parts,.5 if calm else .14),dw if q[0]=='W' else dd)
        z=(Z.seat(y,0 if not calm else -2,sh=.1) if q[0]=='W' else Z.line(y,0 if not calm else -2,sh=.06,dirt=-12)) if fx else post.up(y)*Z.lin(-18-post.loud(post.up(y)))
        out.append(np.zeros(int(GAP.get(q[1],.02)*R))); at[q[1]]=sum(len(o) for o in out)/R; out.append(z)
    return np.concatenate(out),at
if __name__=='__main__':
    for n in sys.argv[1:]: y,at=dry(n); sf.write(f'/home/claude/work/ear/sample_dry_{n}.wav',y,R); print(n,round(len(y)/R,1),'초',{k:round(v,1) for k,v in at.items()})

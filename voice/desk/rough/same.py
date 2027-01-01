"""줄마다, 그 사람의 목소리와 얼마나 같은지 잰다. 너무 먼 줄은 다른 사람이 끼어든 것으로 들린다"""
import sys,json,collections,numpy as np; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
sys.path.append('/home/claude/check-six/tools/voice')
import who,person,scenes as Sc; from scipy.signal import resample_poly
def group(s,k):      # 같은 사람끼리. 단역 한 목소리가 여럿을 맡으면 높이를 바꾸므로 장면째로 본다
    return {('HW','W'):'원호',('DW1','W'):'원호',('DW2','W'):'원호',('M4B','W'):'원호',('OW','W'):'원호',('NN','w'):'원호',('WY','W'):'원호',('HD','D'):'덕수',('DW1','D'):'덕수',('DW2','D'):'덕수',('M4B','D'):'덕수',('GDO','D'):'덕수',('HW','H'):'형',('HD','H'):'형',('SR','S'):'형',('NN','s'):'형',('OW','O'):'기택',('GDO','O'):'기택'}.get((s,k),s+k)
def em(y): return who.emb(resample_poly(y,2,3).astype('f4'))
if __name__=='__main__':
    G=collections.defaultdict(list); T={}
    for s,(vo,rows) in Sc.S.items():
        for r in rows:
            if r=='---': continue
            y,f=person.raw(r[1],s)
            if y is None or len(y)<4800: continue
            G[group(s,r[0])].append((r[1],s,f,y)); T[r[1]]=r[2]
    for g,L in G.items():
        M=[q for q in L if q[2][0] in 'agf'] or L; ref=em(np.concatenate([q[3] for q in M])[:24000*60]); R=sorted((round(float(em(q[3])@ref),2),round(len(q[3])/24000,1),q[0],q[1],q[2][:-5]) for q in L); v=[r[0] for r in R]; print('##',g,len(R),'줄 가운데값',np.median(v),'| 먼 줄:',' '.join(f'{i}({f} {t}초 {a})' for a,t,i,s,f in R if a<.50)[:700])

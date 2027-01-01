"""조용한 줄에서, 문장부호도 없는 데서 끊어 읽은 횟수를 센다(또박또박 읽는 티)"""
import sys,json,re,numpy as np,soundfile as sf; sys.path.insert(0,'/home/claude/work/ear'); sys.path.insert(0,'/home/claude/work/oldvoice'); import book
V='/home/claude/work/vox/voice/live/'
def gaps(p,mn=.11):
    x,r=sf.read(V+p); n=int(r*.01); e=np.sqrt((x[:len(x)//n*n].reshape(-1,n)**2).mean(1)+1e-12); e=np.convolve(e,np.ones(3)/3,'same'); on=e>np.percentile(e,95)*.05; i=np.where(on)[0]
    if len(i)<5: return []
    return [round((b-a)*.01,2) for a,b in zip(i[:-1],i[1:]) if (b-a)*.01>mn]
def extra(p,k):
    G=gaps(p); want=len(re.findall(r'[.,?!]',book.say(k)[:-1])); return max(0,len(G)-want),sum(G)
if __name__=='__main__':
    C=json.load(open('final.json'))['top']; from spec import tone; import collections
    H=collections.Counter()
    for k,L in C.items():
        if tone(k)=='shout': continue
        q=[(extra(r[1],k),r[0],r[1]) for r in L[:4]]; H[q[0][0][0]]+=1
        if q[0][0][0]>=2: print(k,book.say(k)[:40],q)
    print(H)

import sys,json,re,numpy as np; sys.path.insert(0,'/home/claude/work/ear'); from demo import load; import post,book
C=np.array([125,160,200,250,315,400,500,630,800,1000,1250,1600,2000,2500,3150,4000,5000,6300,8000,10000])
T=np.array([57.7,58.3,60.0,60.1,60.3,61.4,62.1,60.5,56.8,53.7,53.0,52.0,48.7,48.1,46.8,45.6,44.5,44.3,43.7,43.4])      # 남자 말소리의 평균 스펙트럼(1/3 옥타브)
def bands(y,r):
    n=int(r*.02); e=np.sqrt((y[:len(y)//n*n].reshape(-1,n)**2).mean(1)); y=y[:len(e)*n][np.repeat(e>e.max()*.1,n)]; w=2048; k=len(y)//w
    if k<2: return None
    P=(np.abs(np.fft.rfft(y[:k*w].reshape(k,w)*np.hanning(w),axis=1))**2).mean(0); f=np.fft.rfftfreq(w,1/r); return np.array([10*np.log10(P[(f>=c/2**(1/6))&(f<c*2**(1/6))].sum()+1e-12) for c in C])
if __name__=='__main__':
    LV='/home/claude/work/vox/voice/live/'
    print('Hz        ',' '.join(f'{c:5d}' for c in C)); print('바라는 꼴 ',' '.join(f'{x:5.0f}' for x in T-T[6]))
    for pre in ('sa','sb'):
        S=json.load(open(f'/home/claude/work/ear/choose_{pre}.json')); G={}
        for k,r in S.items(): G.setdefault(book.LINES[k][0]['role'],[]).append((k,r[0][1]))
        for role,L in G.items():
            B=[b for b in (bands(load(LV+p),24000) for k,p in L if k not in ('r416','r419','r421','r415')) if b is not None]; b=np.mean(B,0) if B else None
            if b is None: continue
            b=b-10*np.log10((10**(b/10)).sum())+10*np.log10((10**(T/10)).sum()); print(pre,role.ljust(6),' '.join(f'{x:5.0f}' for x in b-T))

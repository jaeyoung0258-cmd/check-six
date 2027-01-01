"""한 녹음에서 말의 일부만 남긴다. 말끝에 붙은 '젠장' 같은 것을 떼어 낼 때.  cut(파일, 그때 한 말, 남길 말) → (소리, 다시 들은 말)"""
import sys,re,numpy as np; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/script','/home/claude/work/oldvoice']
import ear,gm,said
from scipy.signal import resample_poly
def times(y16):      # 글자마다의 시각
    s=ear.R.create_stream(); s.accept_waveform(16000,np.concatenate([np.zeros(4800,'f4'),y16,np.zeros(8000,'f4')]).astype('f4')); ear.R.decode_stream(s); r=s.result; C=[]; tk,ts=list(r.tokens),list(r.timestamps)
    for i,(w,t) in enumerate(zip(tk,ts)):
        q=re.sub(r'[^가-힣0-9]','',gm.fix(w)); nx=ts[i+1] if i+1<len(ts) else t+.15*max(1,len(q))
        for j,c in enumerate(q): C.append((c,max(0,t-.3+(min(nx,t+.6)-t)*j/max(1,len(q)))))
    return C
def align(a,C):      # said 의 글자 → 들은 글자의 시각
    b=[c for c,_ in C]; n,m=len(a),len(b); M=np.zeros((n+1,m+1)); M[:,0]=np.arange(n+1)*.9; M[0]=np.arange(m+1)*.9
    co=lambda p,q: 0 if p==q else (ear.cost(p,q) if '가'<=p<='힣' and '가'<=q<='힣' else 1)
    for i in range(1,n+1):
        for j in range(1,m+1): M[i,j]=min(M[i-1,j-1]+co(a[i-1],b[j-1]),M[i-1,j]+.9,M[i,j-1]+.9)
    T=[None]*n; i,j=n,m
    while i and j:
        if M[i,j]==M[i-1,j-1]+co(a[i-1],b[j-1]): T[i-1]=C[j-1][1]; i-=1; j-=1
        elif M[i,j]==M[i-1,j]+.9: i-=1
        else: j-=1
    k=[i for i,t in enumerate(T) if t is not None]; return np.interp(np.arange(n),k,[T[i] for i in k]) if k else None
def quiet(x,a,b,r=24000):      # a~b 사이에서 제일 조용한 자리
    n=int(r*.01); a,b=max(0,a),max(a+.03,b); i,j=int(a*r)//n,min(len(x)//n-1,int(b*r)//n); e=np.array([np.sqrt((x[k*n:k*n+n]**2).mean()+1e-12) for k in range(i,max(i+1,j))]); e=np.convolve(np.pad(e,1,'edge'),[.25,.5,.25],'valid'); k=i+int(np.argmin(e)); return k*n+n//2
def cut(p,w,keep):
    x=ear.load((said.V+p) if not p.startswith('/') else p,24000).astype('f8'); S=gm.syl(w); K=gm.syl(keep); i=S.find(K); assert i>=0,(w,keep); j=i+len(K)-1; T=align(S,times(resample_poly(x,2,3).astype('f4'))); a,b=0,len(x)
    if i>0: a=quiet(x,T[i-1]+.05,T[i]+.06)
    if j<len(S)-1: b=quiet(x,T[j]+.10,T[j+1]+.06)
    y=x[a:b].copy(); f=int(.012*24000); 
    if a: y[:f]*=np.linspace(0,1,f)
    if b<len(x): y[-f*2:]*=np.linspace(1,0,f*2)
    return y,ear.hear(resample_poly(y,2,3).astype('f4'))
if __name__=='__main__':
    M=said.table(['k']); 
    for p,k in (('kA_r2d/r213_3.flac','하나 떨어졌다!'),('kA_r2d/r214_3.flac','둘! 하나 남았다 하나!'),('kA_r2/r202_3.flac','야 저 먼지 좀 봐! 길바닥이 온통 먼지네'),('kA_r2w/r203_4.flac','저거 다 트럭이잖냐. 끝이 안 보이네, 아주!'),('kA_r3o/r306_0.flac','하나 먹었')):
        if p in M:
            try: y,h=cut(p,M[p],k); print(M[p],'→',h,round(len(y)/24000,2))
            except AssertionError as e: print('없음',e)

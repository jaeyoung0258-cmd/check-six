"""한 배역의 두 녹음을 이어 붙인다. 앞 녹음의 첫 마디 + 뒤 녹음의 나머지. 후시녹음에서 하듯이"""
import sys,json,numpy as np,soundfile as sf; sys.path.insert(0,'/home/claude/work/ear'); sys.path.insert(0,'/home/claude/work/oldvoice'); import post,ear,book
V='/home/claude/work/vox/voice/live/'
def parts(p,mn=.07):
    x,r=sf.read(V+p); n=int(r*.005); e=np.sqrt((x[:len(x)//n*n].reshape(-1,n)**2).mean(1)+1e-12); e=np.convolve(e,np.ones(3)/3,'same'); on=e>np.percentile(e,95)*.07; i=np.where(on)[0]; G=np.split(i,np.where(np.diff(i)*.005>mn)[0]+1); G=[g for g in G if len(g)*.005>.09]; return x,r,[(max(0,g[0]*n-int(.012*r)),min(len(x),(g[-1]+1)*n+int(.05*r))) for g in G]
def fade(y,r): y=y.copy(); a,b=int(.008*r),int(.035*r); y[:a]*=np.linspace(0,1,a); y[-b:]*=np.linspace(1,0,b); return y
def join(h,hn,t,tn,gap=.05):
    x,r,A=parts(h); y,_,B=parts(t); a=x[A[0][0]:A[hn-1][1]]; b=y[B[tn][0]:B[-1][1]]; q=lambda z: np.sqrt(np.sort(z**2)[-len(z)//3:].mean()); b=b*q(a)/q(b); return np.concatenate([fade(a,r),np.zeros(int(gap*r)),fade(b,r)]),r
if __name__=='__main__':
    for p in sys.argv[1:]: x,r,A=parts(p); print(p,[(round(a/r,2),round(b/r,2)) for a,b in A],ear.hear(__import__('scipy.signal',fromlist=['x']).resample_poly(x,2,3).astype('f4')))

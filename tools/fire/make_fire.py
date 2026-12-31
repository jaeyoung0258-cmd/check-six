"""空中の爆発を1つ、流体として解き、6つの向きから照らした36枚の絵にする。war/blaze_*.webp は N=176 SC=1.55 EXPAND=2.3 COOL=1.1 VC=30 BUOY=.14 SEED=4 で作った
   boom_a の形: RGB = 右、上、手前から照らした明るさ、A = さえぎる分 / boom_b の形: RGB = 左、下、奥から照らした明るさ、A = 火の明るさ(平方根)"""
import numpy as np, numba as nb, math, sys, time, os
from scipy import fft
from scipy.ndimage import zoom, gaussian_filter
from PIL import Image
N=int(os.environ.get('N',128)); SEED=int(os.environ.get('SEED',4)); OUT=sys.argv[1] if len(sys.argv)>1 else 'work/fire/'; TOT=2.9; DT=1/60.
nb.set_num_threads(2)
@nb.njit(parallel=True,fastmath=True,cache=True)
def advect(A,U,V,W,s):
    n=A.shape[0]; O=np.empty_like(A)
    for i in nb.prange(n):
        for j in range(n):
            for k in range(n):
                x=i-s*U[i,j,k]*.5; y=j-s*V[i,j,k]*.5; z=k-s*W[i,j,k]*.5
                xi=min(max(int(x),0),n-1); yi=min(max(int(y),0),n-1); zi=min(max(int(z),0),n-1)
                x=i-s*U[xi,yi,zi]; y=j-s*V[xi,yi,zi]; z=k-s*W[xi,yi,zi]
                x=min(max(x,0.),n-1.001); y=min(max(y,0.),n-1.001); z=min(max(z,0.),n-1.001); a=int(x); b=int(y); c=int(z); p=x-a; q=y-b; r=z-c
                O[i,j,k]=((A[a,b,c]*(1-r)+A[a,b,c+1]*r)*(1-q)+(A[a,b+1,c]*(1-r)+A[a,b+1,c+1]*r)*q)*(1-p)+((A[a+1,b,c]*(1-r)+A[a+1,b,c+1]*r)*(1-q)+(A[a+1,b+1,c]*(1-r)+A[a+1,b+1,c+1]*r)*q)*p
    return O
@nb.njit(parallel=True,fastmath=True,cache=True)
def fixup(A,F,B,U,V,W,s):       # MacCormack: 戻してみた誤差の半分を足し、まわりの値の範囲に収める
    n=A.shape[0]; O=np.empty_like(A)
    for i in nb.prange(n):
        for j in range(n):
            for k in range(n):
                v=F[i,j,k]+.5*(A[i,j,k]-B[i,j,k]); x=min(max(i-s*U[i,j,k],0.),n-1.001); y=min(max(j-s*V[i,j,k],0.),n-1.001); z=min(max(k-s*W[i,j,k],0.),n-1.001); a=int(x); b=int(y); c=int(z); lo=1e9; hi=-1e9
                for d in range(2):
                    for e in range(2):
                        for f in range(2):
                            q=A[a+d,b+e,c+f]
                            if q<lo: lo=q
                            if q>hi: hi=q
                O[i,j,k]=min(max(v,lo),hi)
    return O
def carry(A,U,V,W,s): F=advect(A,U,V,W,s); return fixup(A,F,advect(F,U,V,W,-s),U,V,W,s)
kx=fft.fftfreq(N)*2*np.pi; kz=fft.rfftfreq(N)*2*np.pi; KX,KY,KZ=np.meshgrid(kx,kx,kz,indexing='ij'); K2=KX**2+KY**2+KZ**2; K2[0,0,0]=1; KX,KY,KZ,K2=[q.astype(np.float32) for q in (KX,KY,KZ,K2)]
def solve(U,V,W,D):
    a,b,c=[fft.rfftn(q,workers=2) for q in (U,V,W)]; d=fft.rfftn(D,workers=2); p=(KX*a+KY*b+KZ*c+1j*d)/K2; return [fft.irfftn(q,s=(N,N,N),workers=2).astype(np.float32) for q in (a-KX*p,b-KY*p,c-KZ*p)]
def noise(cells,r): g=r.standard_normal((cells,)*3).astype(np.float32); q=fft.rfftn(np.pad(g,0)); z=np.zeros((N,N,N//2+1),np.complex64); h=cells//2; idx=np.r_[0:h,-h:0]; full=fft.fftn(g); Z=np.zeros((N,N,N),np.complex64); ix=np.ix_(idx,idx,idx); Z[ix]=full[ix]; v=fft.ifftn(Z,workers=2).real; return (v/v.std()).astype(np.float32)
r=np.random.default_rng(SEED); c=(np.arange(N)+.5)/N*2-1; X,Y,Z=np.meshgrid(c,c,c,indexing='ij'); X,Y,Z=[q.astype(np.float32) for q in (X,Y,Z)]
F=np.zeros((N,)*3,np.float32); Y0=-.14
SC=float(os.environ.get("SC",1.0))
for i in range(9):
    d=r.normal(size=3); d/=np.linalg.norm(d); o=d*r.uniform(.06,.19)*(i>0)*SC; R=r.uniform(.075,.125)*(1.45 if i==0 else 1)*SC; F=np.maximum(F,np.clip(1.5-np.sqrt((X-o[0])**2+(Y-Y0-o[1])**2+(Z-o[2])**2)/R*(1+.20*np.clip(noise(14,r),-1.3,1.6)),0,1))
RR=np.sqrt(X**2+(Y-Y0)**2+Z**2)+1e-4; T=F*1.0; S=F*.25; jet=1+.55*noise(5,r)+.35*noise(9,r); jet=np.clip(jet,.15,2.6); v0=N*2.05; prof=np.clip(RR/.13,0,1)*np.clip((.30-RR)/.12,0,1); U,V,W=[(q/RR*prof*v0*jet).astype(np.float32) for q in (X,Y-Y0,Z)]
P=[noise(10,r)*v0*.16,noise(10,r)*v0*.16,noise(10,r)*v0*.16]; P2=[noise(24,r)*v0*.10 for _ in range(3)]; en=np.clip((.36-RR)/.12,0,1); U+=(P[0]+P2[0])*en; V+=(P[1]+P2[1])*en; W+=(P[2]+P2[2])*en
U,V,W=solve(U,V,W,np.zeros_like(F)+0) if False else (U,V,W)
def curl(U,V,W): g=lambda a,x:(np.roll(a,-1,x)-np.roll(a,1,x))*.5; return g(W,1)-g(V,2),g(U,2)-g(W,0),g(V,0)-g(U,1)
COOL=float(os.environ.get('COOL',1.3)); VC=float(os.environ.get('VC',22)); EXPAND=float(os.environ.get('EXPAND',1.5)); lobe=np.clip(1+.55*noise(9,r)+.35*noise(18,r),.1,3.2).astype(np.float32); Q=np.clip(.75*noise(30,r)+.75*noise(58,r),-1.8,2.2).astype(np.float32); BUOY=float(os.environ.get('BUOY',.22)); frames=[]; times=[(i/35)**(1/.645)*TOT for i in range(36)]; t=0; k=0; t0=time.time()
def view(F,T,S):          # 手前(+z)から見る。6つの向きの光の届き方を、足し合わせて求める
    rho=np.clip(S*1.0+F*.35,0,None)*(128/N); sg=.17; e=np.clip(T,0,None)**1.8*np.clip(rho*(N/128)*2.2,0,1); od=rho*sg
    tr=lambda a,rev:np.exp(-.62*((np.cumsum(a[::-1] if rev else a,0)[::-1] if rev else np.cumsum(a,0))-a*.5))
    lx=tr(od,True); lX=tr(od,False); ly=tr(od.transpose(1,0,2),True).transpose(1,0,2); lY=tr(od.transpose(1,0,2),False).transpose(1,0,2); lz=tr(od.transpose(2,0,1),True).transpose(1,2,0); lZ=tr(od.transpose(2,0,1),False).transpose(1,2,0)
    o=od[:,:,::-1]; cum=np.cumsum(o,2); Tv=np.exp(-(cum-o)); w=Tv*(1-np.exp(-o)); al=1-np.exp(-cum[:,:,-1]); f=lambda L:(w*L[:,:,::-1]).sum(2); em=(Tv*(1-np.exp(-o*1.3))*e[:,:,::-1]).sum(2)
    return [q.T[::-1].astype(np.float32) for q in (f(lx),f(ly),f(lz),f(lX),f(lY),f(lZ),al,em)]
while k<36:
    while k<36 and t>=times[k]-1e-6: frames.append(view(F,T,S)); k+=1
    if k>=36: break
    burn=F*(1-math.exp(-DT*(11. if t<.16 else 4.5))); F=F-burn; T=T+burn*1.15; S=S+burn*1.55; D=(burn/DT*EXPAND*np.clip(1+.60*Q,.05,2.4)*math.exp(-t*1.5)).astype(np.float32); D-=D.mean()
    T=T-DT*(1.25*np.clip(T,0,2)**4+.55*T)*np.clip(1-.95*Q,.55,3.6)*COOL; T=np.clip(T,0,2.2); S=S*(1-DT*.10*(1+t)); buoy=(T*N*1.35-S*N*.05)*DT*BUOY; V=V+buoy
    wx,wy,wz=curl(U,V,W); m=np.sqrt(wx*wx+wy*wy+wz*wz)+1e-5; g=lambda a,x:(np.roll(a,-1,x)-np.roll(a,1,x))*.5; gx,gy,gz=g(m,0),g(m,1),g(m,2); q=np.sqrt(gx*gx+gy*gy+gz*gz)+1e-5; gx/=q; gy/=q; gz/=q; ep=VC*DT*np.clip(S*2+T,0,1); U+=ep*(gy*wz-gz*wy); V+=ep*(gz*wx-gx*wz); W+=ep*(gx*wy-gy*wx)
    dr=math.exp(-DT*(3.4 if t<.35 else 1.5 if t<.9 else .8)); U*=dr; V*=dr; W*=dr
    U,V,W=solve(U,V,W,D); s=DT; u,v,w=U,V,W; U,V,W=[carry(q,u,v,w,s) for q in (u,v,w)]; F,T,S=[np.clip(carry(q,u,v,w,s),0,None) for q in (F,T,S)]; Q=advect(Q,u,v,w,s); t+=DT
    if int(t*60)%30==0: print(round(t,2),k,round(time.time()-t0),float(S.max()),float(T.max()),float(np.abs(u).max()*DT),flush=True)
np.save(OUT+'frames.npy',np.array(frames)); print('done',time.time()-t0,len(frames))

"""1952年1月15日の朝の山。南江の上流(北緯39.11、東経127.0)の実際の標高から、谷を1本、飛べる形に整える
  段1: 水の流れを抜き出して、なめらかな追跡路にし、標高をゲームの座標へ移す"""
import numpy as np, math, json
from scipy.ndimage import gaussian_filter1d, map_coordinates, gaussian_filter
D='work/dem/'; S=.72; VZ=1.25; LA0,LO0=39.112,127.000; KX=math.cos(math.radians(LA0))*111320*S; KZ=111320*S
ll2=lambda la,lo:((lo-LO0)*KX,-(la-LA0)*KZ)
f=np.load(D+'flow.npz'); acc=f['acc']; down=f['down']; n,m=acc.shape; ll=lambda i,j:(40-(i+.5)/1200,125+(j+.5)/1200); rc=lambda la,lo:(int((40-la)*1200),int((lo-125)*1200))
i0,j0=rc(39.1035,127.044); w=acc[i0-8:i0+9,j0-10:j0+11]; k=np.unravel_index(w.argmax(),w.shape); p=(i0-8+k[0],j0-10+k[1]); P=[p]
while True:
    q=int(down[P[-1]]); 
    if q<0: break
    P.append(divmod(q,m)); la,lo=ll(*P[-1])
    if lo<126.946 and la>39.134: break
P=P[::-1]; X=np.array([ll2(*ll(*p)) for p in P]); print('river pts',len(X),'from',ll(*P[0]),'to',ll(*P[-1]))
d=np.r_[0,np.cumsum(np.hypot(*np.diff(X,axis=0).T))]; print('river length game m',d[-1])
s=np.arange(0,d[-1],20.); R=np.c_[np.interp(s,d,X[:,0]),np.interp(s,d,X[:,1])]
def smooth(R,sig):
    pad=200; A=np.vstack([2*R[0]-R[pad:0:-1],R,2*R[-1]-R[-2:-pad-2:-1]]); return np.c_[gaussian_filter1d(A[:,0],sig),gaussian_filter1d(A[:,1],sig)][pad:-pad]
Q=smooth(R,14)
# 峠の向こうまで、日の方へつなぐ
az=math.radians(119); e=Q[-1]; ext=np.array([e+np.array([math.sin(az),-math.cos(az)])*20*i for i in range(1,130)]); Q=np.vstack([Q,ext]); Q=smooth(Q,18)
def resample(Q,h):
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))]; s=np.arange(0,d[-1],h); return np.c_[np.interp(s,d,Q[:,0]),np.interp(s,d,Q[:,1])]
Q=resample(Q,20)
# 曲がりを生かす。直線から外れた分を大きくし、ゆるい S を足す
base=smooth(Q,75); off=Q-base; t=np.gradient(base,axis=0); t/=np.hypot(*t.T)[:,None]; nrm=np.c_[-t[:,1],t[:,0]]; a=(off*nrm).sum(1); u=np.arange(len(Q))*20.
Q=base+nrm*(a*1.0+0)[:,None]
def radius(Q):
    d1=np.gradient(Q,axis=0); d2=np.gradient(d1,axis=0); k=(d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0])/np.hypot(*d1.T)**3; return 1/np.maximum(np.abs(k),1e-9),k
r,k=radius(Q); print('len',len(Q)*20,'min radius',r[20:-20].min())
h=np.degrees(np.arctan2(np.gradient(Q[:,0]),-np.gradient(Q[:,1])))
for i in range(0,len(Q),20): print(i*20,'xy %.0f %.0f'%tuple(Q[i]),'head %.0f'%h[i],'R %.0f'%min(9999,r[i]))
np.save('work/land/path0.npy',Q)
# 曲がった所だけを伸ばし、いちばん急な曲がりでも半径 820m を超えるようにする
def relax(Q,Rmin,it=6000):
    Q=Q.copy()
    for _ in range(it):
        r,_k=radius(Q); bad=r<Rmin; bad[:3]=bad[-3:]=False
        if not bad.any(): break
        w=gaussian_filter1d(bad.astype(float),4); w=np.clip(w*2,0,1); M=.5*(np.roll(Q,1,0)+np.roll(Q,-1,0)); M[0]=Q[0]; M[-1]=Q[-1]; Q=Q+(M-Q)*w[:,None]*.9
    return Q,_
Q=smooth(R,10); Q=np.vstack([Q,ext]); Q=smooth(Q,14); Q=resample(Q,25); Q,it=relax(Q,820); Q=resample(smooth(Q,3),20); r,k=radius(Q); h=np.degrees(np.arctan2(np.gradient(Q[:,0]),-np.gradient(Q[:,1])))
print('--- relaxed', it, 'len',len(Q)*20,'min R',r[20:-20].min())
for i in range(0,len(Q),15): print(i*20,'xy %.0f %.0f'%tuple(Q[i]),'head %.0f'%h[i],'R %.0f'%min(9999,r[i]))
np.save('path0.npy',Q)

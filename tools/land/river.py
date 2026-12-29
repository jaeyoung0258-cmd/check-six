"""段0: Copernicus DEM(GLO-30)の標高から、くぼみを埋めて水の流れをたどり、南江の上流の道筋を出す。make1.py の前に走らせる
  標高の元: https://copernicus-dem-30m.s3.amazonaws.com/ の N38・N39 × E125〜E128。work/dem/ に N38_00_E126.tif のような名前で置く
  ここにある道具は、レポジトリの一番上で走らせる。途中の物は work/ に置く(git には入れない)。順は river → make1 → make2 → make3、雲海は make_sea、木は make_tree"""
import numpy as np, rasterio, math, heapq, numba as nb
D='work/dem/'
def tile(la,lo):
    with rasterio.open(f'{D}N{la}_00_E{lo}.tif') as r: return r.read(1).astype(np.float32)
import os
A=np.block([[tile(39,126),tile(39,127)],[tile(38,126),tile(38,127)]])      # 40〜38N、126〜128E
W=np.vstack([np.full((3600,3600),0,np.float32),tile(38,125)]); 
f125=D+'N39_00_E125.tif'
if not os.path.exists(f125): os.system(f'curl -s -m 200 -o {f125} "https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N39_00_E125_00_DEM/Copernicus_DSM_COG_10_N39_00_E125_00_DEM.tif"')
W[:3600]=tile(39,125); F=np.hstack([W,A]); s=3   # 40..38N 125..128E
H=F[:F.shape[0]//s*s,:F.shape[1]//s*s].reshape(F.shape[0]//s,s,F.shape[1]//s,s).min((1,3)).astype(np.float64); print(H.shape)
np.save(D+'wide90.npy',H.astype(np.float32))
@nb.njit(cache=True)
def fill(H):
    n,m=H.shape; N=n*m; G=np.full(N,1e9); done=np.zeros(N,np.uint8); order=np.empty(N,np.int64); down=np.full(N,-1,np.int64)
    hk=np.empty(N*2); hv=np.empty(N*2,np.int64); c=0
    def push(hk,hv,c,k,v):
        i=c; hk[i]=k; hv[i]=v
        while i>0:
            p=(i-1)//2
            if hk[p]<=hk[i]: break
            hk[p],hk[i]=hk[i],hk[p]; hv[p],hv[i]=hv[i],hv[p]; i=p
        return c+1
    def pop(hk,hv,c):
        v=hv[0]; c-=1; hk[0]=hk[c]; hv[0]=hv[c]; i=0
        while True:
            l=2*i+1; r=l+1; b=i
            if l<c and hk[l]<hk[b]: b=l
            if r<c and hk[r]<hk[b]: b=r
            if b==i: break
            hk[b],hk[i]=hk[i],hk[b]; hv[b],hv[i]=hv[i],hv[b]; i=b
        return v,c
    for i in range(n):
        for j in range(m):
            if i==0 or j==0 or i==n-1 or j==m-1 or H[i,j]<=0.5:
                q=i*m+j; G[q]=H[i,j]; done[q]=1; c=push(hk,hv,c,G[q],q)
    t=0
    while c>0:
        q,c=pop(hk,hv,c); order[t]=q; t+=1; i=q//m; j=q%m
        for di in range(-1,2):
            for dj in range(-1,2):
                a=i+di; b=j+dj
                if a<0 or b<0 or a>=n or b>=m: continue
                p=a*m+b
                if done[p]: continue
                done[p]=1; G[p]=max(H[a,b],G[q]+1e-4); down[p]=q; c=push(hk,hv,c,G[p],p)
    acc=np.ones(N)
    for k in range(t-1,-1,-1):
        q=order[k]
        if down[q]>=0: acc[down[q]]+=acc[q]
    return G,down,acc
G,down,acc=fill(H); n,m=H.shape; acc=acc.reshape(n,m); down=down.reshape(n,m); np.savez(D+'flow.npz',acc=acc.astype(np.float32),down=down)
rc=lambda la,lo:(int((40-la)*1200),int((lo-125)*1200)); ll=lambda i,j:(40-i/1200,125+j/1200)
i0,j0=rc(38.985,126.0); w=acc[i0-40:i0+40,j0-40:j0+40]; print('near bridge max acc km2', w.max()*0.0926*0.072)
k=np.unravel_index(w.argmax(),w.shape); p=(i0-40+k[0],j0-40+k[1]); print('river point',ll(*p))
# 上流へ
up={}
path=[p]; cur=p
from scipy.ndimage import maximum_filter
mx=maximum_filter(H,size=27)
while True:
    i,j=cur; best=None
    for di in (-1,0,1):
        for dj in (-1,0,1):
            a,b=i+di,j+dj
            if 0<=a<n and 0<=b<m and down[a,b]==i*m+j and (best is None or acc[a,b]>acc[best]): best=(a,b)
    if best is None or acc[best]<60: break
    path.append(best); cur=best
P=np.array(path); np.save(D+'namgang.npy',P); print(len(P))
d=0
for t in range(0,len(P),90):
    i,j=P[t]; print(t, '%.3f %.3f'%ll(i,j), 'h %.0f'%H[i,j], 'peak1.2km %.0f'%mx[i,j], 'relief %.0f'%(mx[i,j]-H[i,j]), 'acc %.0f km2'%(acc[i,j]*0.0067))
i,j=P[-1]; print('source','%.3f %.3f'%ll(i,j),H[i,j])

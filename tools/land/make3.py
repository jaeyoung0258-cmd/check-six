"""段3: 遠くの山までつなぎ、日の当たる所、空の見える分、雪に照り返した光、木の場所を焼いてファイルに出す"""
import numpy as np, math, numba as nb, time, os
from scipy.ndimage import map_coordinates, gaussian_filter, zoom
from PIL import Image
D='work/dem/'; S=.72; VZ=1.25; LA0,LO0=39.112,127.000; KX=math.cos(math.radians(LA0))*111320*S; KZ=111320*S; N=1024; CELL=10.; CX,CZ=250.,-350.; FN=1024; FC=64.; OUT='war/'; os.makedirs(OUT,exist_ok=True)
W90=np.load(D+'wide90.npy')     # 40..38N 125..128E 1200/deg (最小値)
A=np.load(D+'mid.npy')
def coord(n,c,ce): return ce+(np.arange(n)+.5-n/2)*c
fx,fz=np.meshgrid(coord(FN,FC,CX),coord(FN,FC,CZ)); lo=LO0+fx/KX; la=LA0-fz/KZ; r=(40-la)*3600-.5; c=(lo-126)*3600-.5
B=gaussian_filter(A,1.1); F1=map_coordinates(B,[r,c],order=1,mode='nearest')*VZ; r9=(40-la)*1200-.5; c9=(lo-125)*1200-.5; F2=map_coordinates(W90,[r9,c9],order=1,mode='constant',cval=0)*VZ
ok=(r>=0)&(r<7199)&(c>=0)&(c<7199); FH=np.where(ok,F1,F2); wide=gaussian_filter(FH,450/FC); FH=FH+np.maximum(0,FH-wide)*.22
Q_=np.load('path0.npy'); F_=np.load('floor.npy'); ip=int(7440/20); pX,pZ=Q_[ip]; r_=np.hypot(fx-pX,fz-pZ); a_=np.degrees(np.arctan2(fx-pX,-(fz-pZ))); wg=np.clip(1-(np.abs(a_-125.5)-24)/16,0,1)*np.clip((r_-200)/400,0,1); lim=F_[ip]+20+r_*.048; FH=np.where((wg>0)&(FH>lim),FH+(lim+(FH-lim)*.08-FH)*wg,FH)
print('far',FH.min(),FH.max())
G=np.load('near.npy').astype(np.float64); d=np.load('near_d.npy'); sp=np.load('near_s.npy'); river=np.load('river.npy').astype(np.float64)
nx,nz=np.meshgrid(coord(N,CELL,CX),coord(N,CELL,CZ)); up=map_coordinates(FH,[(nz-CZ)/FC+FN/2-.5,(nx-CX)/FC+FN/2-.5],order=3); q=np.arange(N); e=np.minimum(q,N-1-q); E=np.minimum.outer(e,e); k=np.clip(E/46.,0,1); k=k*k*(3-2*k); G=up*(1-k)+G*k
# 近い範囲の中の遠い山の高さも、近い方に合わせる(影と光の計算のため)
ins=(np.abs(fx-CX)<N*CELL/2-CELL)&(np.abs(fz-CZ)<N*CELL/2-CELL); FH2=FH.copy(); FH2[ins]=map_coordinates(gaussian_filter(G,2.2),[(fz[ins]-CZ)/CELL+N/2-.5,(fx[ins]-CX)/CELL+N/2-.5],order=1)
az,el=math.radians(125.5),math.radians(7.7); L=np.array([math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)]); ch=math.hypot(L[0],L[1]); ax,ay=L[0]/ch,L[1]/ch
@nb.njit(cache=True)
def samp(H,x,y):
    n,m=H.shape
    if x<0 or y<0 or x>m-1.001 or y>n-1.001: return -1e9
    j=int(x); i=int(y); u=x-j; v=y-i; return (H[i,j]*(1-u)+H[i,j+1]*u)*(1-v)+(H[i+1,j]*(1-u)+H[i+1,j+1]*u)*v
@nb.njit(parallel=True,cache=True)
def sunny(Hn,cn,Hf,cf,ax,ay,t,soft):      # 近い格子の日。遠くは遠い格子で見る
    n,m=Hn.shape; nf=Hf.shape[0]; O=np.zeros((n,m),np.float32)
    for i in nb.prange(n):
        for j in range(m):
            h0=Hn[i,j]+1.5; b=-1.; s=1.2
            while s*cn<26000.:
                x=j+ax*s; y=i+ay*s; h=samp(Hn,x,y); D=s*cn
                if h<-1e8: h=samp(Hf,(x+.5-m/2)*cn/cf+nf/2-.5,(y+.5-n/2)*cn/cf+nf/2-.5)
                if h>-1e8:
                    g=(h-h0-D*D/12742000.)/D
                    if g>b: b=g
                s+=max(1.,s*.012)
            O[i,j]=min(1.,max(0.,(t-b)/soft+.5))
    return O
@nb.njit(parallel=True,cache=True)
def skyful(H,c,dirs,far):
    n,m=H.shape; O=np.zeros((n,m),np.float32)
    for i in nb.prange(n):
        for j in range(m):
            tot=0.
            for k in range(dirs):
                a=6.2831853*(k+.5)/dirs; dx=math.cos(a); dy=math.sin(a); b=0.; s=1.3
                while s*c<far:
                    x=j+dx*s; y=i+dy*s; h=samp(H,x,y)
                    if h<-1e8: break
                    g=(h-H[i,j])/(s*c)
                    if g>b: b=g
                    s*=1.22
                tot+=1./(1.+b*b)          # cos^2 of horizon angle
            O[i,j]=tot/dirs
    return O
t0=time.time(); sv=sunny(G,CELL,FH2,FC,ax,ay,math.tan(el),.022); sk=skyful(G,CELL,20,2600.); print('light',time.time()-t0)
gy,gx=np.gradient(G,CELL); nn=np.sqrt(gx*gx+gy*gy+1); ndl=np.clip((-gx*L[0]-gy*L[1]+L[2])/nn,0,1); lit=ndl*sv; sl=np.hypot(gx,gy); snow=1-np.clip((sl-1.05)/.4,0,1)*.75
bn=(gaussian_filter(lit*snow,9)*.45+gaussian_filter(lit*snow,24)*.35+gaussian_filter(lit*snow,60)*.2)*(1-sk*.75)*2.6; print('bounce max',bn.max())
def nz(cells,seed):
    r=np.random.default_rng(seed); g=r.standard_normal((cells+4,cells+4)); u=np.linspace(1,cells+1,N,endpoint=False); U,V=np.meshgrid(u,u); return map_coordinates(g,[V,U],order=3,mode='nearest')
cur=gaussian_filter(G,6)-G      # くぼんだ所
# 林。谷に沿ってまとまり、間は雪のまま残す
v=.62*nz(26,5)+.55*nz(64,6)+.34*nz(150,8)+cur*.075; tree=np.clip((v-.02)/.62,0,1); tree=tree*tree*(3-2*tree); tree*=np.clip((1.16-sl)/.28,0,1)*np.clip((1180-G)/260,0,1)*np.clip((np.abs(d)-82)/26,0,1); tree=np.where(np.abs(d)<2600,tree,tree*.8); print('forest',float((tree[np.abs(d)<350]>.5).mean()))
# ファイルへ
def h16(H,lo,step,path):      # 16bit の灰色の PNG。oxipng があれば縮める
    import cv2
    q=np.clip(np.round((H-lo)/step),0,65535).astype(np.uint16); cv2.imwrite(path,q,[cv2.IMWRITE_PNG_COMPRESSION,9])
    try: import oxipng; d=oxipng.optimize_from_memory(open(path,'rb').read(),level=6,strip=oxipng.StripChunks.all(),bit_depth_reduction=False,deflate=oxipng.Deflaters.zopfli(12)); open(path,'wb').write(d)
    except ImportError: pass
    print(path,os.path.getsize(path)//1024,'KB'); return q
def rgb(a,b,c,path,q=86): Image.fromarray((np.clip(np.stack([a,b,c],-1),0,1)*255+.5).astype(np.uint8)).save(path,quality=q,method=6); print(path,os.path.getsize(path)//1024,'KB')
h16(G,250.,.25,OUT+'hill.png'); rgb(sv,sk,np.sqrt(np.clip(bn,0,1)),OUT+'hill_l.webp',88); rgb(tree,river,np.clip(np.abs(d)/2550.,0,1),OUT+'hill_m.webp',82)
# 遠い山。雲の下に沈む所は平らに寝かせる
low=620.; F3=np.maximum(FH2,low); sf=sunny(F3,FC,F3,FC,ax,ay,math.tan(el),.03); kf=skyful(F3,FC,12,9000.); FQ=h16(F3,low,.5,OUT+'range.png'); rgb(sf,kf,np.zeros_like(sf),OUT+'range_l.webp',84)
np.save('near_final.npy',G.astype(np.float32)); np.save('far_final.npy',F3.astype(np.float32)); Q=np.load('path0.npy'); F=np.load('floor.npy')
import json; json.dump({'path':[[round(a,1),round(b,1),round(c,1)] for a,b,c in zip(Q[::2,0],Q[::2,1],F[::2])]},open(OUT+'path.json','w')); print('path',os.path.getsize(OUT+'path.json'))
im=np.stack([.17*sk+1.05*lit+.5*bn,.23*sk+.78*lit+.33*bn,.42*sk+.45*lit+.18*bn],-1)*(1-np.clip((sl-1.15)/.35,0,1)[...,None]*.62); im*=1-.45*tree[...,None]; Image.fromarray((np.clip(im**.8,0,1)*255).astype(np.uint8)).save('work/out/near_lit.jpg',quality=88)

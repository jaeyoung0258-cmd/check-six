"""36枚を 6×6 の1枚に。python3 pack.py frames.npy 左 上 大きさ(枠に対する割合) 火の倍率。war/ の物は 0 0 .74 .60"""
import numpy as np, sys, os
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
F=np.load(sys.argv[1]); x0,y0,sz=[float(v) for v in sys.argv[2:5]]; gain=float(sys.argv[5]); T=int(sys.argv[6]) if len(sys.argv)>6 else 256; OUT='war/'; n=F.shape[2]; g=(np.arange(T)+.5)/T*sz; box=lambda a,ax:(lambda q:(q[0]+q[-1])/2/n)(np.where((a>.25).any(ax))[0]); CX=np.array([box(f[6],0) for f in F]); CY=np.array([box(f[6],1) for f in F]); fit=lambda c:np.polyval(np.polyfit(np.arange(36),c,4),np.arange(36)); CX,CY=fit(CX),fit(CY); print('center',CX.round(2)[[0,10,20,35]],CY.round(2)[[0,10,20,35]]); A=np.zeros((T*6,T*6,4),np.uint8); B=A.copy()
for i in range(36):
    im=[map_coordinates(q,np.meshgrid((CY[i]-sz/2+g)*n-.5,(CX[i]-sz/2+g)*n-.5,indexing='ij'),order=3,mode='constant').clip(0,None) for q in F[i]]; lx,ly,lz,lX,lY,lZ,al,em=im; y,x=(i//6)*T,(i%6)*T; e=np.minimum(np.linspace(0,1,T),np.linspace(1,0,T)); m=np.clip(np.minimum.outer(e,e)/.045,0,1); al=al.clip(0,1)*m; k=1.18
    for c,q in enumerate((lx,ly,lz)): A[y:y+T,x:x+T,c]=(q*k*m).clip(0,1)*255
    for c,q in enumerate((lX,lY,lZ)): B[y:y+T,x:x+T,c]=(q*k*m).clip(0,1)*255
    A[y:y+T,x:x+T,3]=al*255; B[y:y+T,x:x+T,3]=np.sqrt((em*gain*m/3).clip(0,1))*255
for q,name in ((A,'blaze_a'),(B,'blaze_b')): Image.fromarray(q,'RGBA').save(OUT+name+'.webp',quality=86,method=6,exact=True); print(name,os.path.getsize(OUT+name+'.webp')//1024,'KB')
[print(i,[round(float(A[(i//6)*T:(i//6)*T+T,(i%6)*T:(i%6)*T+T,3][e].max())/255,2) for e in (int(T*.05),-int(T*.05))],[round(float(A[(i//6)*T:(i//6)*T+T,(i%6)*T:(i%6)*T+T,3][:,e].max())/255,2) for e in (int(T*.05),-int(T*.05))]) for i in (3,12,24,30,35)]; Image.fromarray(np.dstack([A[...,:3]])).resize((900,900)).save('work/out/blaze_a.jpg',quality=85)

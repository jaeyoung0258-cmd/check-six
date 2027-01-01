"""활주로를 놓을 만한 땅. 물이 아니고, 숲이 적고, 1.3km 가 평평하고, 뒤쪽에 산이 보이는 곳"""
import numpy as np, sys
from PIL import Image
from scipy import ndimage as nd
W='/home/claude/check-six/war/'
L={'spring44':('dae','dae_apr'),'june50':('east','east_jun'),'july50':('dae','dae_jul'),'home52':('east','east_win'),'morn52':('sun','sun_win'),'july53':('east','east_aug'),'autumn55':('east','east_oct')}
N,C=1024,20
def tall(p):
    im=np.array(Image.open(p)); 
    return im
im=Image.open(W+'dae_h.png'); print(im.mode, im.size)
for r,(h,s) in L.items():
    H=np.array(Image.open(W+h+'_h.png')).astype(float)*.05
    m=np.array(Image.open(W+s+'_m.webp').convert('RGB').resize((N,N),Image.BILINEAR)).astype(float); a=np.array(Image.open(W+s+'_a.webp').convert('RGB').resize((N,N),Image.BILINEAR)).astype(float)
    water=m[...,1]>112; dry=nd.distance_transform_edt(~water)*C; tree=m[...,0]/255
    c=np.random.default_rng(1); out=[]
    for _ in range(60000):
        x,z=(c.random(2)-.5)*16000; j,k=int(x/C+N/2),int(z/C+N/2)
        if dry[k,j]<90 or tree[k,j]>.12 or H[k,j]<2: continue
        for az in range(0,360,15):
            D=(np.sin(np.radians(az)),-np.cos(np.radians(az))); ss=np.arange(-760,560,40); X=((x+D[0]*ss)/C+N/2).astype(int); Z=((z+D[1]*ss)/C+N/2).astype(int)
            if X.min()<5 or Z.min()<5 or X.max()>N-6 or Z.max()>N-6: continue
            hh=H[Z,X]
            if np.ptp(hh)>14 or dry[Z,X].min()<60 or tree[Z,X].max()>.22: continue
            # 뒤(카메라가 보는 쪽)의 산: 지평선의 높이 각
            best=[]
            for e in (-14,-7,0,7,14):
                q=np.radians(az+180+e); d=np.arange(900,8000,200); XX=((x+np.sin(q)*d)/C+N/2).astype(int); ZZ=((z-np.cos(q)*d)/C+N/2).astype(int); ok=(XX>0)&(ZZ>0)&(XX<N)&(ZZ<N); best.append(((H[ZZ[ok],XX[ok]]-H[k,j])/d[ok]).max() if ok.any() else 0)
            near=min(best); out.append((np.ptp(hh)*.03-min(np.mean(best),.09)*8, round(float(np.ptp(hh)),1), int(x), int(z), az, round(float(np.mean(best)),3), int(H[k,j]), round(float(tree[Z,X].max()),2), int(dry[Z,X].min()), tuple(int(v) for v in a[k,j])))
    out.sort(); print(r, len(out)); used=[]
    for q in out:
        if all(np.hypot(q[2]-u[2],q[3]-u[3])>900 for u in used): used.append(q); print('   ',q[1:])
        if len(used)>=6: break

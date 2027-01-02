# 모래색 팬텀(1973년 사막). 본디 그림의 세 가지 색과 배의 회색을 갈라서 모래색, 흙색, 옅은 풀색, 배의 옅은 하늘색으로 바꾼다
# 표식은 그 자리 둘레의 색으로 메우고, 덧칠한 네모로 덮은 것처럼 색을 조금 다르게 둔다
import numpy as np, cv2, sys
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt, binary_dilation, binary_closing
P='/home/user/check-six/planes/'
im=Image.open(P+'f4e.webp').convert('RGB'); a=np.asarray(im).astype(np.float32)/255; n=a.shape[0]
up=lambda f,k: np.asarray(Image.open(P+f).convert(k).resize((n,n),Image.BICUBIC)).astype(np.float32)/255
d=up('f4e_d.webp','RGBA'); m=up('f4e_m.webp','RGB'); metal=m[...,2]; mark=d[...,3]
S=a.sum(-1)+1e-4; c=a/S[...,None]; L=S/3
# 낱낱의 점이 어느 칠인가. 색의 비율로 가른다
REF=np.array([[.327,.392,.281],[.335,.392,.273],[.419,.332,.249],[.333,.339,.328]])
def sm(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
rg=c[...,0]-c[...,1]; gb=c[...,1]-c[...,2]
brown=sm(rg,.005,.045); green=sm(-rg,.015,.040)*sm(gb,.04,.075)
grey=np.clip(1-brown-green,0,1)
# 두 색이 만나는 자리는 섞여서 회색처럼 보인다. 넓은 회색만 진짜로 친다
from scipy.ndimage import binary_opening, binary_fill_holes
big=binary_opening(grey>.5,np.ones((13,13),bool)); big=binary_dilation(big,iterations=5)&(grey>.25); tiny=(grey>.12)&~big; near=distance_transform_edt(tiny|big,return_distances=False,return_indices=True); near2=distance_transform_edt(tiny,return_distances=False,return_indices=True)
for q in (brown,green): q[tiny]=(q>.5).astype(np.float32)[near[0],near[1]][tiny]
grey=np.clip(1-brown-green,0,1)
print('비율',brown.mean().round(3),green.mean().round(3),grey.mean().round(3))
Image.fromarray((np.stack([brown,green,grey],-1)*255).astype(np.uint8)).resize((1000,1000),Image.LANCZOS).save('/tmp/part2/sand_cls.jpg',quality=85)
g=(green>.6)&(mark<.02); h,e=np.histogram(L[g],60,(.08,.45)); print('풀색 밝기',[(round(float(e[i]),3),int(h[i]//1000)) for i in range(60)])
# ---- 새 색 ----
SAND=np.array([.735,.635,.475]); EARTH=np.array([.505,.385,.275]); PALE=np.array([.525,.548,.415]); SKYB=np.array([.615,.675,.690])
B2=2048/1000
BOX=[(484,54,580,104,'r'),(420,219,516,268,'r'),(812,62,898,88,'t'),(100,228,188,254,'t'),(190,350,364,436,'r'),(190,520,364,604,'r'),(76,676,192,752,'f'),(304,676,418,752,'f'),(880,20,906,34,'s'),(98,186,120,198,'s')]
kill=np.zeros((n,n),bool); patch=np.zeros((n,n),np.float32); yy,xx=np.mgrid[0:n,0:n].astype(np.float32)
for x0,y0,x1,y1,k in BOX:
    x0,y0,x1,y1=[int(v*B2) for v in (x0,y0,x1,y1)]; w=np.zeros((n,n),bool); w[y0:y1,x0:x1]=mark[y0:y1,x0:x1]>.02; 
    if k=='f': w[y0:y1,x0:x1]|=(L[y0:y1,x0:x1]>.47)
    w=binary_fill_holes(binary_dilation(w,iterations=4)); kill|=w
    if k=='s': continue
    # 덧칠한 자리. 표식보다 조금 크게, 붓으로 칠한 듯 가장자리가 고르지 않다
    q=cv2.dilate(w.astype(np.uint8),np.ones((15,15),np.uint8)); q=cv2.morphologyEx(q,cv2.MORPH_CLOSE,np.ones((61,61),np.uint8)).astype(np.float32); rng=np.random.default_rng(x0+y0); no=gaussian_filter(rng.standard_normal((n//8,n//8)),1.2); no=cv2.resize(no.astype(np.float32),(n,n),interpolation=cv2.INTER_CUBIC); no/=no.std(); q=sm(gaussian_filter(q,3.0)+no*.10,.42,.60); patch=np.maximum(patch,q)
idx=distance_transform_edt(kill,return_distances=False,return_indices=True); fill=lambda f: f[idx[0],idx[1]]
dark=green*(1-sm(L,.235,.265)); mid=green-dark; W=np.stack([dark,mid,brown,grey],-1); W=fill(W); Wb=np.stack([gaussian_filter(W[...,i],2.2) for i in range(4)],-1); k=gaussian_filter(kill.astype(np.float32),1.5)[...,None]; W=W*(1-k)+Wb*k; W/=W.sum(-1,keepdims=True)
LR=np.array([.204,.293,.335,.375]); base=(W*LR).sum(-1); Lf=fill(L); Lb=gaussian_filter(np.where(kill,0,L/base),30)/np.maximum(gaussian_filter((~kill).astype(np.float32),30),1e-6); f=np.where(kill,np.clip(Lb,.6,1.2),L/base)
# 배의 회색은 본디 밝기 차이가 크다(.37~.66). 밝은 데가 바탕이다
f=np.clip(f,.10,1.85); gk=W[...,3]; f=f*(1-gk)+np.clip(np.where(kill,np.clip(gaussian_filter(np.where(kill,0,L),30)/np.maximum(gaussian_filter((~kill).astype(np.float32),30),1e-6),.3,1),L)/.60,.06,1.08)*gk
C=(W[...,:3]@np.stack([EARTH,SAND,PALE]))+gk[...,None]*SKYB
new=C*(.10+.90*np.clip(f,0,1.5))[...,None]
# 햇볕과 모래에 닳은 자국
rng=np.random.default_rng(73); nz=lambda s: (lambda z: z/z.std())(cv2.resize(gaussian_filter(rng.standard_normal((n//4,n//4)),s).astype(np.float32),(n,n),interpolation=cv2.INTER_CUBIC))
wear=nz(18)*.5+nz(5)*.35+nz(1.6)*.15; new*=(1+.045*wear)[...,None]; dust=sm(nz(26)+.4*nz(7),.3,1.9)*.20; new=new*(1-dust[...,None])+np.array([.70,.60,.45])*(.55+.45*np.clip(f,0,1.2))[...,None]*dust[...,None]
pc=np.where(gk[...,None]>.5,SKYB*1.05,SAND*1.07)*(1+.03*nz(3))[...,None]; new=new*(1-patch[...,None]*.90)+pc*np.clip(.35+.65*f,.5,1.05)[...,None]*patch[...,None]*.90
# 굽은 쇠, 배기구, 표(빨간 경고, 노란 화살표)는 본디 것
keep=np.clip(sm(metal,.30,.55)+np.where(kill,0,mark),0,1); S2=a.max(-1)-a.min(-1); col=sm(S2,.26,.36)*(~kill); keep=np.clip(keep+col,0,1); blk=sm(L,.115,.07)*(~kill); keep=np.clip(keep+blk,0,1)
# 그림 맨 아래의 낱낱의 색 칸은 부품의 색이라 그대로 둔다. 바깥 칠을 쓰는 두 칸만 바꾼다
yp=int(960*B2); keep[yp:,:]=1
out=new*(1-keep[...,None])+a*keep[...,None]
for u,v in ((.172,.971),(.516,.971)): x,y=int(u*n),int(v*n); print('칸',a[y,x].round(3))
def cell(u,v,colr):
    x,y=int(u*n),int(v*n); out[y-16:y+17,x-28:x+29]=colr
Image.fromarray((np.clip(out,0,1)*255+.5).astype(np.uint8)).save('/tmp/part2/f4e_s73.png'); Image.fromarray((np.clip(out,0,1)*255+.5).astype(np.uint8)).resize((1400,1400),Image.LANCZOS).save('/tmp/part2/sand_f4.jpg',quality=88)

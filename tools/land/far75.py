"""먼 그림의 물가(_n)를 손실 없이 다시 담는다. 세 칸을 한 장에 넣고 손실 압축하면 나무 칸의 얼룩이 물가 칸으로 번져서, 작은 섬 한가운데가 물로 보인다
   쓰는 법  far75.py 땅 철 [철…]     보기) far75.py bng bng_feb bng_apr    far75.py gang gang_may
   산속의 큰 호수는 먼 그림에서도 물로 칠한다(가까운 그림의 끝에서 호수가 끊겨 보이지 않게). 높이가 똑같은 넓은 자리를 호수로 본다"""
import os, sys, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, maximum_filter, minimum_filter, label, sum as total, binary_dilation
sys.path.insert(0,'/tmp/r/src'); from realm import *
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../war/')
land=sys.argv[1]; G,h,f=heights(land); sea=f<1.; lake=np.zeros_like(sea)
if land=='gang':
    flat=(maximum_filter(f,3)-minimum_filter(f,3)<.6)&~sea; lab,n=label(flat); big=total(flat,lab,range(1,n+1))>=14; core=np.isin(lab,np.nonzero(big)[0]+1)
    for k in np.unique(lab[core]): m=lab==k; lv=f[m].mean(); lake|=binary_dilation(m,iterations=3)&(np.abs(f-lv)<1.2)
    print('호수',int(lake.sum()*(FP/1000)**2),'km2')
wet=sea|lake; d=distance_transform_edt(~wet)-distance_transform_edt(wet)
g=np.clip(.5-gaussian_filter(d,.5 if lake.any() else .7)*FP/3000.,0,1); b=np.clip(gaussian_filter(np.where(sea,0.,1.),3),0,1)
for s in sys.argv[2:]:
    p=W+s+'_n.webp'; old=np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255.; bad=((old[...,1]>.5)&(g<.47)).sum(), ((old[...,1]<.5)&(g>.53)).sum()
    r=np.round(np.clip(old[...,0],0,1)*~wet*10)/10.
    a=np.stack([r,g,np.round(b*32)/32.],-1); im=Image.fromarray((a*255+.5).astype(np.uint8)); n0=os.path.getsize(p); im.save(p,'WEBP',lossless=True,quality=100,method=6); print(s,'뒤집힌 점',bad,n0//1024,'->',os.path.getsize(p)//1024,'KB')

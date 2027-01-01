"""먼 그림의 물가(_n)를 손실 없이 다시 담는다. 세 칸을 한 장에 넣고 손실 압축하면 나무 칸의 얼룩이 물가 칸으로 번져서, 작은 섬 한가운데가 물로 보인다"""
import os, sys, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
sys.path.insert(0,'/tmp/r/src'); from realm import *
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../war/')
G,h,f=heights('bng'); sea=f<1.; d=distance_transform_edt(~sea)-distance_transform_edt(sea)
g=np.clip(.5-gaussian_filter(d,.7)*FP/3000.,0,1); b=np.clip(gaussian_filter(np.where(sea,0.,1.),3),0,1)
for s in sys.argv[1:]:
    p=W+s+'_n.webp'; old=np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255.; bad=((old[...,1]>.5)&(g<.47)).sum(), ((old[...,1]<.5)&(g>.53)).sum()
    r=np.round(np.clip(old[...,0],0,1)*~sea*10)/10.
    a=np.stack([r,g,np.round(b*32)/32.],-1); im=Image.fromarray((a*255+.5).astype(np.uint8)); n0=os.path.getsize(p); im.save(p,'WEBP',lossless=True,quality=100,method=6); print(s,'뒤집힌 점',bad,n0//1024,'->',os.path.getsize(p)//1024,'KB')

"""가까운 그림의 다섯 색을 미리 받아 둔다"""
import sys; sys.path.insert(0,'/tmp/r/src'); from realm import *
G=grids(LAND['des']); i='S2B_36RVT_20201020_1_L2A'
for n in sys.argv[1].split(','):
    a=bands(i,G['a'],(n,),Resampling.average)[n]; np.save(f'/tmp/r/cache/des_oct_{n}.npy',a.astype(np.float32)); print(n,a.shape,np.nanpercentile(a,[1,25,50,75,99]).round(3),np.isnan(a).mean().round(3),flush=True)

"""구운 판을 눈으로 본다. python3 dev.py 파일.npz 출력.jpg [밝기]"""
import numpy as np, sys
from PIL import Image
q=np.load(sys.argv[1]); c=q['c'].astype(np.float32); k=float(sys.argv[3]) if len(sys.argv)>3 else 1.
x=np.maximum(c[...,:3],0)*k*.9; y=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); y=np.clip(y,0,1)**(1/2.2); a=np.clip(c[...,3:],0,1); bg=np.array([.45,.58,.75]); y=y*a+bg*(1-a) if c[...,3].min()<.5 else y
Image.fromarray((y*255).astype(np.uint8)).save(sys.argv[2],quality=93); z=q['z']; print(c.shape, 'z', z[z>0].min(), np.percentile(z[z>0],[5,50,95]), 'max', c[...,:3].max(), np.median(c[-200:,:,:3],axis=(0,1)))

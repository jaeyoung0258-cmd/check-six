import numpy as np, sys
from PIL import Image
q=np.load(sys.argv[1]); s=q['sky'].astype(np.float32); u=q['sun'].astype(np.float32); a=q['a'].astype(np.float32); n=len(s); z=int(sys.argv[3]) if len(sys.argv)>3 else 3
def dev(x): x=np.maximum(x,0)*.9; y=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return np.clip(y,0,1)**(1/2.2)
R=[]
for k in (1,0):
    row=[]
    for i in range(n): c=s[i]+u[i]*k; c=c+(1-a[i][...,None])*np.array([.44,.36,.33] if k else [.075,.10,.17]); row.append(dev(c))
    R.append(np.concatenate(row,1))
R.append(np.concatenate([np.repeat(1-q['sh'][i].astype(np.float32)[...,None],3,-1) for i in range(n)],1))
im=(np.concatenate(R,0)*255).astype(np.uint8); Image.fromarray(im).resize((im.shape[1]*z//2,im.shape[0]*z//2),Image.LANCZOS).save(sys.argv[2],quality=92); print(s.shape,q['keys'].tolist())

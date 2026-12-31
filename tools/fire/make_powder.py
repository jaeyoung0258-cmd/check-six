"""雪煙と煙を4種類。ほどけた綿のような塊を手前から見た絵。puff.webp と同じ形: RG = 面の向き、B = 明るい所と暗い所、A = 濃さ"""
import numpy as np, sys, os
from scipy import fft
from PIL import Image
N=160; OUT=sys.argv[1] if len(sys.argv)>1 else 'war/'
def fbm(r,lo,hi,p):
    k=fft.fftfreq(N)*N; X,Y,Z=np.meshgrid(k,k,k[:N//2+1].copy(),indexing='ij'); m=np.sqrt(X*X+Y*Y+Z*Z); m[0,0,0]=1; a=np.where((m>=lo)&(m<=hi),m**(-p),0); q=(r.standard_normal(m.shape)+1j*r.standard_normal(m.shape))*a; v=fft.irfftn(q,s=(N,)*3,workers=2); return (v/v.std()).astype(np.float32)
c=(np.arange(N)+.5)/N*2-1; X,Y,Z=np.meshgrid(c,c,c,indexing='ij'); T=[]
for i,(sx,sy) in enumerate([(1,.86),(.92,1),(1.05,.74),(.86,.92)]):
    r=np.random.default_rng(50+i); n=fbm(r,2,60,2.55); f=fbm(r,10,78,2.1); R=np.sqrt((X/sx)**2+(Y/sy)**2+(Z/.9)**2); d=np.clip((.60-R+.150*n+.045*f)/.34,0,1); d=d*d*(3-2*d); d*=np.clip((.97-np.maximum(np.abs(X),np.abs(Y)))/.10,0,1); od=d*.062*(128/N)*1.35
    tr=lambda a,ax,rev:np.exp(-.55*(np.flip(np.cumsum(np.flip(a,ax),ax),ax) if rev else np.cumsum(a,ax))); o=np.flip(od,2); cum=np.cumsum(o,2); w=np.exp(-(cum-o))*(1-np.exp(-o)); al=1-np.exp(-cum[:,:,-1]); g=lambda L:(w*np.flip(L,2)).sum(2)/np.maximum(al,1e-3)
    a,b,e,h,F=g(tr(od,0,True)),g(tr(od,0,False)),g(tr(od,1,True)),g(tr(od,1,False)),g(tr(od,2,True)); nx=np.clip((a-b)*1.25,-1,1); ny=np.clip((e-h)*1.25,-1,1); det=np.clip(.5+(F-np.median(F[al>.3]))*1.6,0,1); T.append([q.T[::-1] for q in (nx*.5+.5,ny*.5+.5,det,al)]); print(i,al.max(),F.min(),F.max())
S=256; im=np.zeros((S*2,S*2,4),np.uint8)
for i,(a,b,d,l) in enumerate(T):
    y,x=(i//2)*S,(i%2)*S
    for k,q in enumerate((a,b,d,l)): im[y:y+S,x:x+S,k]=np.asarray(Image.fromarray(np.float32(q)).resize((S,S),Image.BICUBIC)).clip(0,1)*255
Image.fromarray(im,'RGBA').save(OUT+'powder.webp',quality=88,method=6,exact=True); print(os.path.getsize(OUT+'powder.webp')//1024,'KB')
a=im.astype(float)/255; n=np.dstack([a[...,0]*2-1,a[...,1]*2-1,np.full(a.shape[:2],.7)]); n/=np.linalg.norm(n,axis=2,keepdims=True); L=np.array([.6,.5,.62]); L/=np.linalg.norm(L); l=np.clip((n@L)*.45+.62+(a[...,2]-.5)*.5,.2,1.25)[...,None]; col=l*l*np.array([1,.84,.6])*.75+np.array([.30,.42,.62])*.5; bg=np.array([.25,.36,.58]); q=bg*(1-a[...,3:])+col*a[...,3:]; Image.fromarray((q.clip(0,1)**.8*255).astype(np.uint8)).resize((900,900)).save('work/out/powder.jpg',quality=90)

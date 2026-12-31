"""雲海の上の面。丸い塊をいろいろな大きさで積み、その朝の日(方位 125.5、高度 7.7)の届く分を先に計算して1枚に収める。6km ごとにつながる"""
import numpy as np, math, numba as nb, time, os
from scipy.ndimage import gaussian_filter
from PIL import Image
N=1024; TILE=6000.; PX=TILE/N; OUT='war/'
@nb.njit(parallel=True,cache=True)
def domes(N,G,P,R,warpx,warpy):      # いちばん近い点までの隔たりで作る丸屋根。重なる所はなめらかにつなぐ
    O=np.zeros((N,N))
    for i in nb.prange(N):
        for j in range(N):
            x=(j/N+warpx[i,j])*G; y=(i/N+warpy[i,j])*G; cx=int(math.floor(x)); cy=int(math.floor(y)); s=0.; b=0.
            for a in range(-2,3):
                for c in range(-2,3):
                    gx=(cx+c)%G; gy=(cy+a)%G; px=cx+c+P[gy,gx,0]; py=cy+a+P[gy,gx,1]; r=R[gy,gx]; d=((x-px)**2+(y-py)**2)/(r*r)
                    if d<1.: h=r*math.sqrt(1.-d); s+=math.exp(9.*h)-1.
            O[i,j]=math.log(1.+s)/9.
    return O
def tile_noise(cells,seed,octv=4):
    r=np.random.default_rng(seed); f=np.fft.fftfreq(N)*N; fx,fy=np.meshgrid(f,f); k=np.hypot(fx,fy); amp=np.where((k>0),1/np.maximum(k,cells)**2.0,0)*np.exp(-(k/(cells*2**octv))**2); w=np.fft.ifft2(np.fft.fft2(r.standard_normal((N,N)))*amp).real; return w/w.std()
wx=tile_noise(2,1,1)*.010; wy=tile_noise(2,2,1)*.010
def layer(G,seed,lo,hi,w=1.):
    r=np.random.default_rng(seed); return domes(N,G,r.random((G,G,2)),lo+(hi-lo)*r.random((G,G))**1.6,wx*w,wy*w)/hi
t=time.time(); big=tile_noise(2,9,2)
a=layer(6,11,.88,1.25,1); b=layer(15,12,.82,1.22,.6); c=layer(37,13,.74,1.15,.3); d=layer(86,14,.60,1.05,.15); e=layer(200,15,.60,1.0,.08)
zz=1/(1+np.exp(-(big+.15)*2.2)); H=175*a*(.45+.75*zz)+(82*b+(35*c+16*d+6.5*e)*(.35+.65*b))*(.40+.60*a)+34*big; H-=H.min(); H=.72*gaussian_filter(H,.8,mode="wrap")+.28*gaussian_filter(H,5,mode="wrap"); print('height',H.min(),H.max(),H.std(),time.time()-t)
az,el=math.radians(125.5),math.radians(7.7); L=np.array([math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)]); q=math.hypot(L[0],L[1]); ax,ay=L[0]/q,L[1]/q
@nb.njit(parallel=True,cache=True)
def through(H,px,ax,ay,t,sig,depth):      # 表から depth だけ入った所まで、日の光が雲を何 m 通るか
    n=H.shape[0]; O=np.zeros((n,n))
    for i in nb.prange(n):
        for j in range(n):
            h0=H[i,j]-depth; s=.6; m=0.
            while s*px<2600.:
                x=(j+ax*s)%n; y=(i+ay*s)%n; u=int(x); v=int(y); fu=x-u; fv=y-v; u1=(u+1)%n; v1=(v+1)%n; h=(H[v,u]*(1-fu)+H[v,u1]*fu)*(1-fv)+(H[v1,u]*(1-fu)+H[v1,u1]*fu)*fv; ds=max(.8,s*.05); y0=h0+t*s*px
                if h>y0: m+=min(1.,(h-y0)/14.)*ds*px
                s+=ds
            O[i,j]=m
    return O
@nb.njit(parallel=True,cache=True)
def sky(H,px,dirs):
    n=H.shape[0]; O=np.zeros((n,n))
    for i in nb.prange(n):
        for j in range(n):
            tot=0.
            for k in range(dirs):
                a=6.2831853*(k+.5)/dirs; dx=math.cos(a); dy=math.sin(a); b=0.; s=1.
                while s*px<1100.:
                    g=(H[int(i+dy*s)%n,int(j+dx*s)%n]-H[i,j])/(s*px)
                    if g>b: b=g
                    s*=1.3
                tot+=1./(1.+b*b)
            O[i,j]=tot/dirs
    return O
t=time.time(); m0=through(H,PX,ax,ay,math.tan(el)/1.,1.,5.); m1=through(H,PX,ax,ay,math.tan(el),1.,26.); S=.62*np.exp(-m0/46.)+.38*np.exp(-m1/150.)
gy,gx=np.gradient(np.pad(H,1,mode='wrap'),PX); gy=gy[1:-1,1:-1]; gx=gx[1:-1,1:-1]; nn=np.sqrt(gx*gx+gy*gy+1); nl=(-gx*L[0]-gy*L[1]+L[2])/nn; wrap=np.clip((nl+.32)/1.32,0,1)**.9
sun=np.clip(S*(.30+1.05*wrap),0,1); sun=.86*sun+.14*gaussian_filter(sun,7,mode='wrap'); amb=sky(H,PX,16); amb=.8*amb+.2*gaussian_filter(amb,5,mode='wrap'); print('light',sun.min(),sun.max(),sun.mean(),amb.min(),amb.mean(),time.time()-t)
hm=float(H.max()); im=np.stack([H/hm,sun,np.clip((amb-.25)/.75,0,1)],-1); Image.fromarray((im*255+.5).astype(np.uint8)).save(OUT+'sea.webp',quality=90,method=6); print('sea.webp',os.path.getsize(OUT+'sea.webp')//1024,'KB','hmax',hm)
pv=np.stack([.30*amb+1.0*sun,.36*amb+.74*sun,.55*amb+.42*sun],-1); Image.fromarray((np.clip(pv,0,1)**.8*255).astype(np.uint8)).save('work/out/sea_view.jpg',quality=88)
# 岩の肌。1024 を 512 に縮めて、つながるように
r=np.random.default_rng(5); M=512
def tn(k0,seed,p,hi=200): 
    r=np.random.default_rng(seed); f=np.fft.fftfreq(M)*M; fx,fy=np.meshgrid(f,f); k=np.hypot(fx,fy); am=np.where(k>=k0*.7,1/np.maximum(k,1)**p,0)*np.exp(-(k/hi)**2); w=np.fft.ifft2(np.fft.fft2(r.standard_normal((M,M)))*am).real; return w/w.std()
rd=sum((1-np.abs(tn(6*2**i,40+i,1.6,8*2**i*2)))*.55**i for i in range(5)); lay=np.sin(np.arange(M)[:,None]/M*2*np.pi*9+1.6*tn(3,60,2.2,20)+.8*tn(9,61,2.,50)); h=rd+.42*lay+.16*tn(40,62,1.2); h=(h-h.min())/(h.max()-h.min()); h=np.clip((h-np.percentile(h,1))/(np.percentile(h,99)-np.percentile(h,1)),0,1)
gy,gx=np.gradient(np.pad(h,2,mode='wrap')); gy=gy[2:-2,2:-2]*26; gx=gx[2:-2,2:-2]*26; nr=np.sqrt(gx*gx+gy*gy+1); Image.fromarray((np.stack([-gx/nr*.5+.5,-gy/nr*.5+.5,h],-1)*255+.5).astype(np.uint8)).save(OUT+'rock.webp',quality=88,method=6); print('rock.webp',os.path.getsize(OUT+'rock.webp')//1024,'KB')

"""段2: 標高を 10m の格子へ移し、谷を彫り、水が流れて削れた筋を足す"""
import numpy as np, math, numba as nb, time
from scipy.ndimage import map_coordinates, gaussian_filter, distance_transform_edt
D='work/dem/'; S=.72; VZ=1.25; LA0,LO0=39.112,127.000; KX=math.cos(math.radians(LA0))*111320*S; KZ=111320*S
A=np.load(D+'mid.npy')      # 40..38N, 126..128E, 3600/deg
N=1024; CELL=10.; CX,CZ=250.,-350.; x=CX+(np.arange(N)+.5-N/2)*CELL; z=CZ+(np.arange(N)+.5-N/2)*CELL; X,Z=np.meshgrid(x,z)
def real(X,Z,sig=0):
    lo=LO0+X/KX; la=LA0-Z/KZ; r=(40-la)*3600-.5; c=(lo-126)*3600-.5; r0,r1,c0,c1=int(r.min())-8,int(r.max())+9,int(c.min())-8,int(c.max())+9; B=A[r0:r1,c0:c1]
    if sig: B=gaussian_filter(B,sig)
    return map_coordinates(B,[r-r0,c-c0],order=3,mode='nearest')*VZ
H0=real(X,Z,.8); Q=np.load('path0.npy'); s=np.arange(len(Q))*20.
@nb.njit(parallel=True,cache=True)
def near(X,Z,Q):
    n,m=X.shape; Dd=np.empty((n,m)); Ss=np.empty((n,m)); K=len(Q)
    for i in nb.prange(n):
        for j in range(m):
            b=1e18; bs=0.; sg=1.
            for k in range(K-1):
                ax,az=Q[k]; dx=Q[k+1,0]-ax; dz=Q[k+1,1]-az; L=dx*dx+dz*dz; t=((X[i,j]-ax)*dx+(Z[i,j]-az)*dz)/L; t=min(1.,max(0.,t)); px=X[i,j]-ax-dx*t; pz=Z[i,j]-az-dz*t; d=px*px+pz*pz
                if d<b: b=d; bs=(k+t)*20.; sg=1. if dx*pz-dz*px>0 else -1.
            Dd[i,j]=math.sqrt(b)*sg; Ss[i,j]=bs
    return Dd,Ss
t0=time.time(); d,sp=near(X,Z,Q); print('dist',time.time()-t0)
# 流れの高さ
riv=real(Q[:,0],Q[:,1],1.5); lo=np.array([riv[max(0,i-12):i+13].min() for i in range(len(riv))]); 
for i in range(0,len(s),20): print(int(s[i]),'river %.0f low %.0f'%(riv[i],lo[i]),end=' | ')
print()
k_=[i for i in range(len(s)) if 6800<s[i]<8200]; PASS=float(s[k_[int(np.argmax(gaussian_filter(riv,3)[k_[0]:k_[-1]+1]))]]); print('real pass at',PASS,'height',riv[int(PASS/20)]); knots=[(0,330),(1000,342),(2200,358),(3300,376),(4400,398),(5400,428),(6200,478),(6700,560),(7100,690),(PASS,800),(PASS+380,740),(PASS+900,600),(PASS+1500,520)]; F=np.interp(s,*zip(*knots)); F=gaussian_filter(F,10); np.save('floor.npy',F)
# 筋: いろいろな大きさの雑音
rng=np.random.default_rng(52)
def noise(cells,seed):
    r=np.random.default_rng(seed); k=cells; g=r.standard_normal((k+4,k+4)); u=np.linspace(1,k+1,N,endpoint=False); U,V=np.meshgrid(u,u); return map_coordinates(g,[V,U],order=3,mode='nearest')
fb=lambda c0,seed,o=5,g=.5:sum(noise(c0*2**k,seed+k)*g**k for k in range(o))
n1=fb(10,1,4); n2=fb(26,20,4); n3=fb(70,50,3)
# 谷の断面。所によって狭くも広くもなる
wid=np.interp(s,[0,700,1200,1800,2400,3000,3500,4100,4700,5300,5900,6500,7100,PASS,PASS+700,8900],[170,130,95,130,88,125,82,115,150,120,90,115,105,92,200,330]); W=np.interp(sp,s,wid)*(1+.10*np.clip(n1,-2,2)); f=np.interp(sp,s,F)
a=np.abs(d); e=np.maximum(0,a-W); dep=np.interp(sp,s,np.interp(s,[0,500,1200,6000,6800,PASS,PASS+400,PASS+900,8900],[.35,.7,1,1,.85,.55,.25,.0,.0]))
rough=1+.22*n2+.10*n3
top=f+3+np.minimum(e*1.42*rough+e**2*.0010,2000)             # これより高ければ削る
bot=f+np.minimum(np.maximum(0,e-14)*1.02*rough*dep,(430+110*n1)*dep)      # これより低ければ盛る
H=np.minimum(H0,top); lift=np.clip(1-(a-W-420)/620,0,1); lift=lift*lift*(3-2*lift); H=np.maximum(H,H*(1-lift)+np.maximum(H,bot)*lift)
# 尾根を立てる。広くならした高さより高い分を大きくする
wide=gaussian_filter(H,45); hi=np.maximum(0,H-wide); H=H+hi*.22*np.clip((a-150)/300,0,1)
# 峠から日が見えるように、東の山を下げる
px_,pz_=Q[int(PASS/20)]; az=np.degrees(np.arctan2(X-px_,-(Z-pz_))); r=np.hypot(X-px_,Z-pz_); wedge=np.clip(1-(np.abs(az-125.5)-24)/16,0,1)*np.clip((r-120)/300,0,1); lim=F[int(PASS/20)]+20+r*.048; H=np.where((wedge>0)&(H>lim),H+(lim+(H-lim)*.10-H)*wedge,H)
print('H',H.min(),H.max())
@nb.njit(cache=True)
def rain(H,n,seed,cell,steps=46,inert=.06,capk=5.,minsl=.012,ero=.32,dep=.24,evap=.018,grav=6.):
    np.random.seed(seed); N=H.shape[0]
    # 筆: 半径 2
    B=[]; 
    for i in range(-2,3):
        for j in range(-2,3):
            q=max(0.,2.4-math.sqrt(i*i+j*j))
            if q>0: B.append((i,j,q))
    tot=sum([b[2] for b in B])
    for k in range(n):
        x=np.random.random()*(N-3)+1; y=np.random.random()*(N-3)+1; dx=0.; dy=0.; v=1.; w=1.; sed=0.
        for t in range(steps):
            i=int(y); j=int(x); u=x-j; q=y-i; h00=H[i,j]; h01=H[i,j+1]; h10=H[i+1,j]; h11=H[i+1,j+1]
            gx=((h01-h00)*(1-q)+(h11-h10)*q)/cell; gy=((h10-h00)*(1-u)+(h11-h01)*u)/cell; h=h00*(1-u)*(1-q)+h01*u*(1-q)+h10*(1-u)*q+h11*u*q
            dx=dx*inert-gx*(1-inert); dy=dy*inert-gy*(1-inert); l=math.sqrt(dx*dx+dy*dy)
            if l<1e-6: break
            dx/=l; dy/=l; x2=x+dx; y2=y+dy
            if x2<1 or y2<1 or x2>N-3 or y2>N-3: break
            i2=int(y2); j2=int(x2); u2=x2-j2; q2=y2-i2; h2=H[i2,j2]*(1-u2)*(1-q2)+H[i2,j2+1]*u2*(1-q2)+H[i2+1,j2]*(1-u2)*q2+H[i2+1,j2+1]*u2*q2; dh=h2-h
            cap=max(-dh/cell,minsl)*v*w*capk
            if sed>cap or dh>0:
                am=min(dh,sed) if dh>0 else (sed-cap)*dep; sed-=am; H[i,j]+=am*(1-u)*(1-q); H[i,j+1]+=am*u*(1-q); H[i+1,j]+=am*(1-u)*q; H[i+1,j+1]+=am*u*q
            else:
                am=min((cap-sed)*ero,-dh)
                for (a,b,c) in B:
                    ii=i+a; jj=j+b
                    if ii>=0 and jj>=0 and ii<N and jj<N: H[ii,jj]-=am*c/tot
                sed+=am
            v=math.sqrt(max(0.,v*v-dh/cell*grav)); w*=1-evap; x=x2; y=y2
    return H
@nb.njit(cache=True)
def slump(H,it,cell,tmax):      # 急すぎる所は崩す
    N=H.shape[0]
    for _ in range(it):
        for i in range(1,N-1):
            for j in range(1,N-1):
                b=0.; bi=0; bj=0
                for a,c,l in ((0,1,1.),(1,0,1.),(0,-1,1.),(-1,0,1.),(1,1,1.4142),(1,-1,1.4142),(-1,1,1.4142),(-1,-1,1.4142)):
                    q=(H[i,j]-H[i+a,j+c])/(l*cell)
                    if q>b: b=q; bi=a; bj=c
                if b>tmax: m=(b-tmax)*cell*.25; H[i,j]-=m; H[i+bi,j+bj]+=m
    return H
t0=time.time(); G=H.copy(); G+=1.6*n3*np.clip((a-100)/200,0,1); G=rain(G,520000,7,CELL); G=slump(G,6,CELL,1.75); print('erode',time.time()-t0)
# 岩の尾根の細かい段
gy,gx=np.gradient(G,CELL); sl=np.hypot(gx,gy); steep=np.clip((sl-.75)/.45,0,1); rid=1-np.abs(noise(150,90)); rid2=1-np.abs(noise(300,91)); G+=steep*(5.5*(rid-.35)+2.6*(rid2-.35)); 
# 川は平らに。氷と雪
river=np.clip(1-(a-(W*.40+6*n2))/14,0,1)*np.clip((6500-sp)/300,0,1); G=G*(1-river)+(f+1.0)*river; flat=np.clip(1-(a-W*.85)/30,0,1); G=np.minimum(G,(f+2+np.maximum(0,a-W*.4)*.16+2.0*n3)*flat+G*(1-flat)+0*G)
G=gaussian_filter(G,.55); print('G',G.min(),G.max(),'slope p50 %.2f p90 %.2f p99 %.2f'%tuple(np.percentile(sl,[50,90,99])))
np.save('near.npy',G.astype(np.float32)); np.save('near_d.npy',d.astype(np.float32)); np.save('near_s.npy',sp.astype(np.float32)); np.save('river.npy',river.astype(np.float32))
# 追跡路の余裕: 機体の通る高さで、両側の壁まで
for q in range(600,8200,400):
    i=int(q/20); t=Q[i+1]-Q[i-1]; t/=np.hypot(*t); nr=np.array([-t[1],t[0]]); o=[]
    for h in (80,160):
        for sg in (-1,1):
            w=0
            while w<900:
                p=Q[i]+nr*sg*w; g=map_coordinates(G,[[(p[1]-CZ)/CELL+N/2-.5],[(p[0]-CX)/CELL+N/2-.5]],order=1)[0]
                if g>F[i]+h: break
                w+=10
            o.append(w)
    print(q,'floor %.0f'%F[i],'half width at +80: %d/%d  +160: %d/%d'%tuple(o))

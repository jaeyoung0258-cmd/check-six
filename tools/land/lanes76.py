"""2편 임무 6의 폭격기가 지나는 골짜기 길을 높이 그림에서 뽑는다. 낮은 데를 따라가되, 수호이가 돌 수 있는 만큼만 굽는다
   끝에서는 산꼭대기로 곧장 치솟아 그 위를 지난다. 꼭대기에서 얼마나 보이는지도 잰다
   쓰는 법  lanes76.py [그림]     길을 [x, z, y] 로 STEP m 마다 적는다. y 는 바다에서의 높이(길 둘레의 가장 높은 땅 + CLEAR)"""
import os, sys, json, numpy as np, cv2
from scipy.ndimage import maximum_filter, gaussian_filter, gaussian_filter1d, maximum_filter1d, map_coordinates
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..'); H0=cv2.imread(ROOT+'/war/gang_h.png',cv2.IMREAD_UNCHANGED).astype(np.float32)*.05; F0=cv2.imread(ROOT+'/war/gang_f.png',cv2.IMREAD_UNCHANGED).astype(np.float32)*.05
N=1536; C=20.; HALF=N*C/2; _q=((np.arange(N)+.5)*C-HALF)/120.+511.5; H=cv2.remap(F0,np.tile(_q.astype(np.float32),(N,1)),np.tile(_q.astype(np.float32)[:,None],(1,N)),cv2.INTER_CUBIC); H[256:1280,256:1280]=H0      # 가까운 그림 밖은 먼 그림의 높이로
STEP, CLEAR, RMIN = 200., 62., 800.
OVER, RISE = 130., .44      # 꼭대기 위로 지나는 높이, 치솟는 기울기
PEAK=(-350.,-1910.)
LANES={      # 지나갈 데. 마지막은 산으로 꺾어 오르기 시작하는 곳
 'A': [(-4300,-13400),(-3560,-10200),(-3640,-7000),(-2100,-6050),(-3330,-4900),(-3450,-3600),(-2900,-1700)],
 'B': [(300,-10200),(0,-7600),(1500,-7650),(4900,-7300),(5300,-5400),(5700,-3000),(5300,-600),(3000,1300),(2300,700)],
 'C': [(8300,7400),(9700,6000),(9800,4200),(9400,3200),(7800,3100),(6200,3700),(5300,3200),(3900,1700),(2700,1700),(1200,1900)] }
G=gaussian_filter(maximum_filter(H,7),2.2)[::2,::2]; M=N//2; D=C*2      # 좁은 골짜기는 못 들어간다
def graph():
    i=np.arange(M*M).reshape(M,M); R,K,V=[],[],[]; low=np.minimum.reduce([G])
    for dy,dx in ((0,1),(1,0),(1,1),(1,-1),(1,2),(2,1),(1,-2),(2,-1)):
        a=i[:M-dy, max(0,-dx):M-max(0,dx)]; b=i[dy:, max(0,dx):M+min(0,dx)] if dx>=0 else i[dy:, :M+dx]; ga,gb=G.ravel()[a.ravel()],G.ravel()[b.ravel()]; L=np.hypot(dx,dy)*D; h=np.maximum(ga,gb)
        w=L*(1+(np.clip(h-250,0,None)/95)**2.0+np.abs(ga-gb)/L*2); R+=[a.ravel(),b.ravel()]; K+=[b.ravel(),a.ravel()]; V+=[w,w]
    return coo_matrix((np.concatenate(V),(np.concatenate(R),np.concatenate(K))),shape=(M*M,M*M)).tocsr()
W=graph(); at=lambda p:(int(np.clip((p[1]+HALF)/D,0,M-1)),int(np.clip((p[0]+HALF)/D,0,M-1)))
def snap(p,r=12):      # 둘레에서 가장 낮은 데로
    i,j=at(p); a=G[max(0,i-r):i+r+1,max(0,j-r):j+r+1]; k=np.unravel_index(np.argmin(a),a.shape); return max(0,i-r)+k[0],max(0,j-r)+k[1]
def path(P,ends):
    out=[]
    for n,(a,b) in enumerate(zip(P,P[1:])):
        s=snap(a); t=snap(b); d,pr=dijkstra(W,indices=s[0]*M+s[1],return_predecessors=True); k=t[0]*M+t[1]; L=[]
        while k!=s[0]*M+s[1]: L.append(k); k=pr[k]
        out+=[(k%M*D-HALF+D/2,k//M*D-HALF+D/2) for k in L[::-1]]
    return np.array(out)
def even(P,st):
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; n=max(2,int(round(s[-1]/st))); q=np.linspace(0,s[-1],n+1); return np.stack([np.interp(q,s,P[:,0]),np.interp(q,s,P[:,1])],1),s[-1]
def turn(P,st): d=np.diff(P,axis=0); a=np.unwrap(np.arctan2(d[:,1],d[:,0])); return np.abs(np.diff(a))/st
hm=gaussian_filter(maximum_filter(H,5),1.6); gz,gx=np.gradient(hm,C)
samp=lambda A,P:map_coordinates(A,[(P[:,1]+HALF)/C-.5,(P[:,0]+HALF)/C-.5],order=1,mode='nearest')
def relax(P,n=1400):      # 고무줄처럼 당기면서 낮은 데로 민다. 너무 굽은 데는 더 세게 편다
    st=60.; P,_=even(P,st); P=np.stack([gaussian_filter1d(P[:,k],3,mode='nearest') for k in (0,1)],1)
    for it in range(n):
        h=samp(hm,P); g=np.stack([samp(gx,P),samp(gz,P)],1); k=np.clip((h-262)/120,0,3)[:,None]; c=np.zeros_like(P); c[2:-2]=-(P[:-4]-4*P[1:-3]+6*P[2:-2]-4*P[3:-1]+P[4:]); t=np.zeros(len(P)); t[1:-1]=turn(P,st); w=np.clip(t*RMIN*1.12-1,0,3); w=maximum_filter1d(w,7)[:,None]
        l=np.zeros_like(P); l[1:-1]=(P[:-2]+P[2:])/2-P[1:-1]; mv=-g*k*16*(1-np.clip(w*2,0,.9))+c*.045+l*(.12+.9*np.clip(w,0,1)); mv=np.stack([gaussian_filter1d(mv[:,q],2) for q in (0,1)],1); mv[0]=mv[-1]=0; P=P+np.clip(mv,-18,18)
        if it%40==39: P,_=even(P,st)
    return P
def round_off(P,st=50.,n=4000):      # RMIN 보다 좁게 굽은 데만 편다
    P,_=even(P,st)
    for it in range(n):
        t=np.zeros(len(P)); t[1:-1]=turn(P,st); w=np.clip((t*RMIN-1)*4,0,1); 
        if w.max()<=.04: break
        w=gaussian_filter1d(maximum_filter1d(w,13),3)[:,None]; l=np.zeros_like(P); l[1:-1]=(P[:-2]+P[2:])/2-P[1:-1]; P=P+l*np.clip(w*1.4,0,.95)
        if it%60==59: P,_=even(P,st)
    return even(P,st)[0]
def climb(P,st=50.):      # 길의 끝에서 꼭대기를 지나 1,400m 더
    a=P[-1]; d=np.array(PEAK)-a; L=np.hypot(*d); d/=L; return round_off(np.r_[P,np.array([a+d*q for q in np.arange(st,L+1400,st)])],st)
def height(P,st,top):      # 길 둘레의 가장 높은 땅 위로. 오르내림은 완만하게 하다가, 마지막에 꼭대기로 치솟는다
    d=np.gradient(P,axis=0); d/=np.hypot(d[:,0],d[:,1])[:,None]; r=np.stack([-d[:,1],d[:,0]],1); g=np.max([samp(H,P+r*q) for q in (-60,-30,0,30,60)],axis=0); y=maximum_filter1d(g,5)+CLEAR; n=np.arange(len(y)); y[np.abs(n-top)*st<500]=H.max()*0+PEAKY+OVER; y[n>top]=PEAKY+OVER; k=np.where(n*st>top*st-4200,RISE,.20)*st
    for i in range(1,len(y)): y[i]=max(y[i],y[i-1]-k[i])
    for i in range(len(y)-2,-1,-1): y[i]=max(y[i],y[i+1]-k[i])
    return np.maximum(gaussian_filter1d(y,5,mode='nearest'),g+CLEAR*.62),g
PEAKY=float(H[int((PEAK[1]+HALF)/C),int((PEAK[0]+HALF)/C)])
def seen(P,Y):      # 꼭대기의 안테나에서 보이는가
    a=np.array([PEAK[0],PEAK[1]]); out=[]
    for p,y in zip(P,Y): n=max(4,int(np.hypot(*(p-a))/40)); u=np.linspace(.04,.985,n); q=a+(p-a)*u[:,None]; out.append(bool((samp(H,q)<PEAKY+22+(y-PEAKY-22)*u).all()))
    return np.array(out)
def runs(v): d=np.diff(np.r_[0,v.astype(int),0]); return list(zip(np.nonzero(d==1)[0],np.nonzero(d==-1)[0]))
if __name__=='__main__':
    res={}; im=None
    if len(sys.argv)>1:
        hs=(np.clip((315-np.degrees(np.arctan2(*np.gradient(gaussian_filter(H,.7),C)))),0,720)); dz,dx=np.gradient(gaussian_filter(H,.7),C); sh=np.clip(.55-.9*dx*.7-.9*dz*.7,0,1); im=np.stack([sh*150+H/1605*60]*3,-1); im[H<247.4]=[110,70,30]; im=cv2.resize(im.astype(np.uint8),(1536,1536),interpolation=cv2.INTER_LINEAR)
    for k,P in LANES.items():
        Q=climb(round_off(relax(path(P,1)))); Q,L=even(Q,50.); top=int(np.argmin(np.hypot(*(Q-np.array(PEAK)).T))); y,g=height(Q,50.,top); t=turn(Q,50.); v=seen(Q,y); up=int(np.argmax(y>y[:max(1,top-90)].max()+40)) if top>90 else 0; q,_=even(Q,STEP); s=np.linspace(0,L,len(Q)); Y=np.interp(np.linspace(0,L,len(q)),s,y); res[k]=[[int(round(a)),int(round(b)),int(round(c))] for (a,b),c in zip(q,Y)]
        print(k,'꼭대기까지',top*50,'초(215m/s)',round(top*50/215),'치솟기 시작',up*50,'보이는 몫',round(float(v[:top].mean()),2),'보이는 데','·'.join(f'{a*50}~{b*50}' for a,b in runs(v[:top])),'가장 좁게 도는 반지름',round(1/max(t.max(),1e-6)),'땅 높이 가운데값',round(float(np.median(g[:top-80]))),'길에서 가장 높은 데',round(float(g[:top-80].max())),'물 위',round(float((g<247.5).mean()),2),file=sys.stderr)
        if im is not None:
            pts=np.round((Q+HALF)/C*1.5).astype(np.int32); cv2.polylines(im,[pts.reshape(-1,1,2)],False,{'A':(60,60,255),'B':(60,220,255),'C':(80,255,80)}[k],2,cv2.LINE_AA)
            for n in range(0,len(Q),40): cv2.putText(im,str(n//40*2),tuple(int(v) for v in pts[n]+[6,-4]),0,.45,(255,255,255),1,cv2.LINE_AA)
    if im is not None: c=(int((PEAK[0]+HALF)/C*1.5),int((PEAK[1]+HALF)/C*1.5)); cv2.circle(im,c,9,(0,0,255),2); cv2.imwrite(sys.argv[1],im)
    print(json.dumps(res,separators=(',',':')))

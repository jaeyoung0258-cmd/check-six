"""장마다 다른 화면 전환. 그 시대의 기록이 그대로 하늘이 되고, 끝에는 조종 화면만 남는다.  python trans.py <이름,이름|all> [볼 시각들]"""
import sys,os,math,random,subprocess; sys.path.insert(0,'/home/claude/reel')
import cv2,numpy as np
from old import *
from cut import words,put,hud
FPS=24; R='/home/claude/reel/'; O='/home/claude/tobe/film/'; F_='/home/claude/tobe/type/'
def s_(a,b,t): x=min(1,max(0,(t-a)/(b-a))); return x*x*(3-2*x)
def rd(d,i):
    n=len(os.listdir(d)); return cv2.imread(f'{d}/{min(max(0,int(i)),n-1):04d}.jpg')
mixc=lambda a,b,k: a if k<=0 else b if k>=1 else cv2.addWeighted(b,float(k),a,float(1-k),0)
def mask(a,b,m): m=m[...,None] if m.ndim==2 else m; return (a*(1-m)+b*m).clip(0,255).astype(np.uint8)
def gray(i): return cv2.cvtColor(i,cv2.COLOR_BGR2GRAY)
def text(im,s,x,y,size,font,col,k=1,shadow=0):
    p=Image.fromarray(cv2.cvtColor(im,cv2.COLOR_BGR2RGB)); d=ImageDraw.Draw(p,'RGBA'); f=ImageFont.truetype(F_+font,size); c=col[::-1]
    if shadow: d.text((x+1,y+1),s,font=f,fill=(0,0,0,int(shadow*255)))
    d.text((x,y),s,font=f,fill=(*c,int(255*k))); return cv2.cvtColor(np.array(p),cv2.COLOR_RGB2BGR)
GOAL={}
def goal(a,s,t,t0,font='EastSeaDokdo-Regular.ttf',size=62,y=84):
    if t<t0: return a
    if s not in GOAL: GOAL[s]=words(s,size,F_+font,shadow=.62,blur=4)
    put(a,GOAL[s],46,H-y,1,s_(t0,t0+.8,t) if t<t0+.8 else 1); return a
def winter(a):
    """여름 땅을 눈 그친 2월로"""
    a=a.astype(np.float32)/255; h=cv2.cvtColor(a,cv2.COLOR_BGR2HSV); land=((h[...,0]>18)&(h[...,0]<165)&(h[...,1]>.16)).astype(np.float32); land=cv2.GaussianBlur(land,(0,0),1.6)[...,None]
    y=(a@np.array([.114,.587,.299],np.float32))[...,None]; sea=(y*.9+a*.1)*np.array([1.04,1.,.95],np.float32)*.92; snow=(.34+.66*np.clip(y*1.2,0,1)**.75)*np.array([1.02,1.,.975],np.float32)*.93; k=sea*(1-land)+snow*land; k=k*.90+.66*.10; keep=((h[...,1]>.35)&((h[...,0]<12)|(h[...,0]>345)|((h[...,0]>212)&(h[...,0]<245)&(h[...,1]>.50)))).astype(np.float32); keep=cv2.GaussianBlur(keep,(0,0),1.)[...,None]*.85
    return (np.clip(k*(1-keep)+a*keep,0,1)*255).astype(np.uint8)
PAPER=cv2.resize(cv2.imread('/home/claude/reel/paper.png'),(W,H)) if os.path.exists('/home/claude/reel/paper.png') else np.full((H,W,3),(200,216,214),np.uint8)
rr=np.random.default_rng(11)
def strokes(ang,sx,sy,seed):
    n=np.random.default_rng(seed).normal(0,1,(H+400,W+400)).astype(np.float32); n=cv2.GaussianBlur(n,(0,0),sigmaX=sx,sigmaY=sy); M=cv2.getRotationMatrix2D(((W+400)/2,(H+400)/2),ang,1); n=cv2.warpAffine(n,M,(W+400,H+400),borderMode=cv2.BORDER_REFLECT)[200:200+H,200:200+W]; return (n-n.mean())/n.std()
HAT=[strokes(38,16,.75,1),strokes(41,16,.75,2),strokes(35,16,.75,3)]; GRA=[strokes(17,26,.9,5),strokes(17,26,.9,6)]
def pencil(img,j,c=(440,250)):
    """연필 그림. 비행기만 또렷하고 가장자리로 갈수록 종이만 남는다"""
    g=gray(img).astype(np.float32)/255; d=cv2.GaussianBlur(g,(0,0),.75)-cv2.GaussianBlur(g,(0,0),1.75); line=np.clip((-d-.005)*52,0,1); d2=cv2.GaussianBlur(g,(0,0),1.5)-cv2.GaussianBlur(g,(0,0),3.4); line=np.maximum(line,np.clip((-d2-.010)*26,0,1)*.85); line=np.maximum(line,np.roll(line,(1,1),(0,1))*.45); w=np.exp(-(((XX-c[0])/330)**2+((YY-c[1])/118)**2)**1.3); far_=np.clip(w+.20,0,1)
    grain=np.clip(.80+.24*HAT[(j+1)%3],.35,1); tn=np.clip((.66-cv2.GaussianBlur(g,(0,0),1.6))*1.9,0,1); hat=np.clip(HAT[j%3]*.62+.36,0,1); a=np.clip(line*grain*1.0*far_+tn*hat*.60*w,0,.92)[...,None]; return (PAPER.astype(np.float32)*(1-a)+np.array([50,44,42],np.float32)*a).clip(0,255).astype(np.uint8)
YY,XX=np.mgrid[0:H,0:W].astype(np.float32)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def glow(a,x,y,r,k,col=(1,1,1)): return (a.astype(np.float32)+(k*np.exp(-((xx-x)**2+(yy-y)**2)/(2*r*r)))[...,None]*np.array(col,np.float32)*255).clip(0,255).astype(np.uint8)
# ---- 장마다 -----------------------------------------------------------------------
def gun(t,i):
    img=rd(R+'gun',i); lit=.45<t<2.15
    if t>3.3: return goal(hud(img,s_(3.35,3.9,t)),'트럭을 고개 앞에서 막는다.',t,3.55)
    r=random.Random(i); amp=5.5 if lit else 1.6; M=np.float32([[1.03,0,r.uniform(-amp,amp)-14],[0,1.03,r.uniform(-amp,amp)-8]]); b=cv2.warpAffine(img,M,(W,H),borderMode=cv2.BORDER_REPLICATE); b=cv2.GaussianBlur(b,(0,0),1.1)
    f=film(b,i,soft=1.2,weave=1.6,mix=(.20,.60,.20)); f=((f/255-.5)*1.18+.47).clip(0,1)*255; f*=1+(.16*r.random() if lit else 0); a=tone(f)
    if t<.30: a=(a.astype(np.float32)*(t/.30)+np.array([225,240,250],np.float32)*(1-t/.30)*(.55+.45*r.random())).clip(0,255).astype(np.uint8)
    k=s_(2.05,2.30,t)*(1-s_(2.42,2.95,t))
    c=s_(2.28,2.95,t); a=mixc(a,img,c)
    if k>0: e=np.clip(1.25*k-np.abs(xx/W-(t-2.05)*1.15)*1.5+.18*np.sin(yy/46+i),0,1)[...,None]; a=(a.astype(np.float32)*(1-e*.9)+np.array([120,205,255],np.float32)*e*1.05).clip(0,255).astype(np.uint8)
    return gate(a,int(720+240*s_(2.35,3.05,t)))
def recon(t,i):
    k=s_(1.55,3.2,t); img=rd(R+'recon',i); live=winter(img)
    if t>=4.0: return goal(live,'다리 두 칸을 끊고 돌아온다.',t,3.7)
    g=(img[...,2].astype(np.float32)*.80+img[...,1].astype(np.float32)*.20); g=cv2.GaussianBlur(g,(0,0),.7); p=np.clip((g-104)*1.42+116,10,238); p=p+noise(3)*.10; ph=np.dstack([p*.97,p*.985,p]).clip(0,255).astype(np.uint8)
    d=s_(.35,1.0,t)*(1-s_(1.45,1.95,t))
    if d>0:                                             # 색연필로 친 동그라미와 화살표
        L=np.zeros((H,W),np.uint8); n=max(2,int(64*s_(.35,.95,t))); P=[(588+66*math.cos(-2.4+q/63*6.75)*(1+.05*math.sin(q*.21)),292+50*math.sin(-2.4+q/63*6.75)*(1+.06*math.cos(q*.17))) for q in range(n)]; cv2.polylines(L,[np.array(P,np.float32).round().astype(np.int32)],False,255,5,cv2.LINE_AA)
        if t>.95: e=s_(.95,1.2,t); cv2.line(L,(772,150),(int(772-112*e),int(150+94*e)),255,5,cv2.LINE_AA)
        if t>1.2: cv2.line(L,(660,244),(694,240),255,5,cv2.LINE_AA); cv2.line(L,(660,244),(674,213),255,5,cv2.LINE_AA)
        m=cv2.GaussianBlur(L,(0,0),.9).astype(np.float32)/255*np.clip(.86+.25*HAT[0],.35,1)*(1-s_(1.45,1.95,t)); ph=mask(ph,np.full_like(ph,(38,44,196)),m*.92)
    a=mixc(ph,live,s_(1.75,2.95,t)); b=1-s_(1.4,2.05,t)
    if b>0:                                             # 인화지의 흰 테두리와 글씨
        x,y=int(36*b),int(26*b); q=int(60*b); o=np.full((H,W,3),(222,232,236),np.uint8); o=(o.astype(np.float32)+noise(1)[...,None]*.05).clip(0,255).astype(np.uint8); o[y:H-q,x:W-x]=cv2.resize(a,(W-2*x,H-y-q),interpolation=cv2.INTER_AREA); a=o
        if b>.6: a=text(a,'1952. 2. 5.   고도 3000   다리 남쪽 두 칸',44,H-52,30,'EastSeaDokdo-Regular.ttf',(70,62,58),(b-.6)/.4)
    return goal(a,'다리 두 칸을 끊고 돌아온다.',t,3.7)
def draw(t,i):
    j=max(0,i-26); img=rd(O+'six',j)
    if t>3.35: return goal(img,'1분 50초를 버틴다.',t,3.5)
    p=pencil(img if t>1.05 else rd(O+'six',0),i//3 if t>1.05 else 0); g=1-s_(0,.9,t)
    if g>0: w=np.clip((xx/W*1.0+yy/H*.35)-(1-g)*1.55+.12+HAT[1]*.05,0,1)*8; p=mask(p,PAPER,np.clip(w,0,1))
    q=s_(1.5,3.2,t); d=np.hypot((xx-430)/1.25,yy-250); m=np.clip((q*820-d)/120+HAT[(i//3)%3]*.28*(1-q),0,1) if q>0 else None; return p if m is None else mask(p,img,m)
def fog(t,i):
    img=rd(O+'fox',max(0,i-20)); g=cv2.GaussianBlur(img,(0,0),.6).astype(np.float32); y=gray(img).astype(np.float32); w=(np.dstack([y*1.02,y,y*.97])*.55+g*.10+78)
    n=cv2.GaussianBlur(cv2.warpAffine(CLOUD,np.float32([[1,0,-t*46-60],[0,1,-30]]),(W,H),borderMode=cv2.BORDER_REFLECT),(0,0),2); base=np.array([206,212,210],np.float32)+(n*13)[...,None]
    k=s_(.9,3.3,t); d=np.hypot((xx-430)/1.5,yy-262); a=np.clip((k*430-d)/300+n*.16*k,0,1)*(.86*k); dark=np.clip((150-y)/110,0,1); o=base*(1-a[...,None])+w*a[...,None]; o=o*(1-(dark*a*.35)[...,None])
    e=1-s_(.45,1.5,t)
    if e>0:                                             # 줄이 그어진 빈 종이
        P=PAPER.astype(np.float32).copy()
        for q in range(8): yq=70+q*62; P[yq:yq+2]*=.80
        o=o*(1-e)+P*e
    a=o.clip(0,255).astype(np.uint8); return goal(a,'선생님을 앞으로 보내고 세 번 맞힌다.',t,3.4,size=56)
CLOUD=None
def _cloud():
    global CLOUD; q=np.zeros((H,W+400),np.float32); r=np.random.default_rng(4)
    for s,a in ((120,1.),(60,.6),(28,.3)): m=cv2.GaussianBlur(cv2.resize(r.normal(0,1,(H//8,(W+400)//8)).astype(np.float32),(W+400,H)),(0,0),s*.6); q+=m/m.std()*a
    CLOUD=q/q.std()
COAST=None
def scope(t,i):
    """둥근 레이더. 한 줄이 돌면서 지나간 자리가 밝았다가 식는다"""
    global COAST; cx,cy,rad=480,270,246; a=np.full((H,W,3),(12,14,12),np.uint8); d=np.hypot(xx-cx,yy-cy); th=(np.degrees(np.arctan2(yy-cy,xx-cx))+360)%360; sw=(t*150+200)%360; age=((sw-th)%360)/360; ph=np.exp(-age*3.4)
    if COAST is None:
        c=np.zeros((H,W),np.uint8); r=random.Random(2); p=[(560,30),(548,70),(572,104),(556,150),(590,176),(604,214),(588,262),(606,300),(596,352),(618,392),(600,440),(628,486),(610,520)]; q=[]
        for (u,v),(u2,v2) in zip(p,p[1:]):
            for s in range(6): q.append((int(u+(u2-u)*s/6+r.uniform(-6,6)),int(v+(v2-v)*s/6)))
        cv2.polylines(c,[np.array(q,np.int32)],False,255,3,cv2.LINE_AA)
        for u,v,z in ((520,120,9),(498,206,6),(534,330,11),(508,410,8)): cv2.ellipse(c,(u,v),(z,z//2+2),20,0,360,200,2,cv2.LINE_AA)
        COAST=cv2.GaussianBlur(c,(0,0),1.6).astype(np.float32)/255
    v=.10*ph+COAST*(.16+.75*ph)+np.where(d<rad,.022,0); 
    for q in (82,164): v+=np.exp(-((d-q)/1.1)**2)*.20
    v+=np.exp(-np.minimum((sw-th)%360,(th-sw)%360)**2/.9)*.75; bx,by=BL(t); v+=np.exp(-(((xx-bx)/8)**2+((yy-by)/3.6)**2))*(1.0+.35*math.sin(t*9)); v*=np.where(d<rad,1,0); v+=np.exp(-((d-rad)/1.6)**2)*.5
    v=v+cv2.GaussianBlur(v,(0,0),7)*.35; v=np.clip(v*(1+.03*math.sin(i*1.7)),0,1.25); o=np.dstack([v*92,v*246,v*122])+np.array([10,14,10]); o+=(noise(i)*.05)[...,None]; a=o.clip(0,255).astype(np.uint8)
    if t>.55: k=s_(.55,.8,t); cv2.ellipse(a,(int(bx),int(by)),(24,18),0,0,int(360*k),(210,236,226),2,cv2.LINE_AA)
    if t>.8: a=text(a,'한 대. 남쪽으로',int(bx)-206,int(by)-46,38,'EastSeaDokdo-Regular.ttf',(222,240,232),s_(.8,1.0,t))
    return a
def BL(t): return 418+6*t,170+15*t
def radar(t,i):
    t0=1.75; j=int((t-t0)*FPS)
    if t<t0: return scope(t,i)
    img=rd(O+'mig19b',j+2); q=s_(t0,t0+1.05,t)
    if q>=1: return goal(img,'수원까지 미그-19를 지킨다.',t,3.35,'NanumPenScript-Regular.ttf')
    bx,by=BL(t); sc=.30+.70*q; w,h=int(W*sc),int(H*sc); cx,cy=bx+(480-bx)*q,by+(270-by)*q; sm=cv2.resize(img,(w,h),interpolation=cv2.INTER_AREA); lay=np.zeros((H,W,3),np.uint8); x,y=int(cx-w*(.62-.12*q)),int(cy-h*(.56-.06*q)); X0,Y0=max(0,x),max(0,y); X1,Y1=min(W,x+w),min(H,y+h); lay[Y0:Y1,X0:X1]=sm[Y0-y:Y1-y,X0-x:X1-x]
    g=gray(lay).astype(np.float32)/255; gr=np.dstack([g*70,g*235,g*115]).clip(0,255).astype(np.uint8); lay=mixc(gr,lay,s_(.25,.95,q)); r=10+q**1.7*640; m=np.clip((r-np.hypot(xx-cx,yy-cy))/(4+26*q),0,1); box=np.zeros((H,W),np.float32); box[Y0:Y1,X0:X1]=1; o=mask(scope(t,i),lay,m*box); ring=np.exp(-((np.hypot(xx-cx,yy-cy)-r)/3.2)**2)*(1-q); return (o.astype(np.float32)+ring[...,None]*np.array([90,220,120])).clip(0,255).astype(np.uint8)
def photo(t,i):
    img=rd(R+'tu',i); k=s_(1.95,2.9,t)
    if k>=1: return goal(img,'30m까지 붙어서 사진 세 장을 찍는다.',t,3.0,'NanumPenScript-Regular.ttf',56)
    fz=1.25<=t<1.72; b=rd(R+'tu',30) if fz else img; o=6.5*(1-s_(.15,.75,t)); 
    if o>.3 and not fz: b=cv2.GaussianBlur(b,(0,0),o)
    if 1.17<=t<1.25: b=np.zeros_like(b)
    if fz: g=film(b,3,soft=.7,weave=0,dirt=False,mix=(.12,.42,.42)); b=tone((g*1.03).clip(0,255))
    elif t<1.17:                                       # 가운데 초점 맞추는 동그라미
        c=(480,270); m=np.clip((58-np.hypot(xx-c[0],yy-c[1]))/1.5,0,1); sh=int(round(18*(1-s_(.2,.8,t)))); sp=b.copy(); sp[:270]=np.roll(b[:270],sh,1); sp[270:]=np.roll(b[270:],-sh,1); b=mask(b,sp,m); cv2.circle(b,c,58,(30,30,30),1,cv2.LINE_AA); cv2.circle(b,c,84,(60,60,60),1,cv2.LINE_AA)
    x,y=int(96*(1-k)),int(60*(1-k)); M=Image.new('L',(W,H),0); ImageDraw.Draw(M).rounded_rectangle([x,y,W-1-x,H-1-y],radius=int(20*(1-k)),fill=255); m=cv2.GaussianBlur(np.array(M),(0,0),1.2+3*(1-k)).astype(np.float32)/255; a=mask(np.full_like(b,(5,6,7)),b,m)
    if t<1.17 and k<=0: a=text(a,'125',W-170,H-50,22,'IBMPlexSansKR-SemiBold.ttf',(70,190,235)); a=text(a,'5.6',W-226,H-50,22,'IBMPlexSansKR-SemiBold.ttf',(70,190,235)); cv2.circle(a,(W-128,H-35),4,(80,90,235),-1,cv2.LINE_AA)
    return a
def tape(t,i):
    img=rd(O+'pair86',i); k=s_(2.05,2.9,t)
    if k>=1: return goal(img,'2분 안에 한 대를 잡는다.',t,3.2,'NanumPenScript-Regular.ttf')
    r=random.Random(i); s=cv2.resize(cv2.resize(img,(330,H),interpolation=cv2.INTER_AREA),(W,H),interpolation=cv2.INTER_LINEAR); y=cv2.cvtColor(s,cv2.COLOR_BGR2YCrCb); y[...,1]=cv2.GaussianBlur(np.roll(y[...,1],9,1),(0,0),sigmaX=11,sigmaY=1.5); y[...,2]=cv2.GaussianBlur(np.roll(y[...,2],6,1),(0,0),sigmaX=11,sigmaY=1.5); a=cv2.cvtColor(y,cv2.COLOR_YCrCb2BGR).astype(np.float32); a=(a-128)*.90+134; a*=(.93+.07*np.cos(np.arange(H)*np.pi))[:,None,None]; a+=(noise(i)*.13)[...,None]
    jit=np.array([r.uniform(-.8,.8)]*H); tr=(1-s_(.05,.55,t))+.9*s_(1.95,2.1,t)*(1-s_(2.2,2.45,t)); band=int((i*37)%H)
    dx=(jit+tr*26*np.exp(-((np.arange(H)-band)/60.)**2)*np.sin(np.arange(H)*.5+i)+np.where(np.arange(H)>H-16,18+r.uniform(-8,8),0)).astype(np.float32); a=cv2.remap(a.clip(0,255).astype(np.uint8),xx+dx[:,None],yy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    if tr>.05:
        for _ in range(int(16*tr)): u=(band+r.randrange(-50,50))%H; x0=r.randrange(W-90); a[u:u+2,x0:x0+r.randrange(30,240)]=235
    if t<2.2: a=text(a,'재생 ▶',150,34,34,'NanumGothicCoding-Regular.ttf',(240,245,245),1,.7); a=text(a,'86. 9.12  오후 2:10',150,H-70,34,'NanumGothicCoding-Regular.ttf',(240,245,245),1,.7)
    return gate(mixc(a,img,k),int(720+240*k))
def night(t,i):
    img=rd(R+'nvg',i); k=s_(1.95,2.9,t); g0=cv2.GaussianBlur(gray(img)[:260],(0,0),4); _,mx,_,(fx,fy)=cv2.minMaxLoc(g0)
    if mx>205: m=np.zeros((H,W),np.uint8); cv2.circle(m,(fx,fy),44,255,-1); sm=cv2.inpaint(cv2.resize(img,(480,270)),cv2.resize(m,(480,270)),5,cv2.INPAINT_TELEA); img=mask(img,cv2.resize(sm,(W,H)),cv2.GaussianBlur(m,(0,0),5).astype(np.float32)/255)
    h=img; px,py=300-10*(t-1.4),150+15*(t-1.4); d=np.hypot(xx-px,yy-py); on=s_(1.40,1.50,t)*(1+.05*math.sin(i*2.1))
    lit=img.astype(np.float32); L=on*(1.25*np.exp(-d/250)+.75*np.exp(-((xx-px)/300)**2)*np.clip((yy-330)/120,0,1)); lit=lit*(1+L[...,None]*np.array([.80,1.0,1.12],np.float32))+(on*(np.exp(-(d/5.5)**2)*1.2+.55*np.exp(-d/17)+.20*np.exp(-d/70)))[...,None]*np.array([205,238,255],np.float32); lit=lit.clip(0,255).astype(np.uint8)
    if k>=1: return goal(lit,'빛을 안 끊는다.',t,3.0,'NanumPenScript-Regular.ttf')
    v=gray(h if t<1.40 else lit).astype(np.float32)/255; v=(v*2.3)/(1+v*1.35); v=cv2.GaussianBlur(v,(0,0),1.1); v+=cv2.GaussianBlur(np.clip(v-.70,0,1),(0,0),14)*1.6; v=v*.82+.07+noise(i)/127*.24; r=np.random.default_rng(i)
    for _ in range(90): u,w=int(r.integers(0,H)),int(r.integers(0,W)); v[u:u+2,w:w+2]+=.4
    if t>=1.40: e=math.exp(-(t-1.40)*3.0); v=v*(1-.35*(1-e))+e*(.30+1.6*np.exp(-d/230))
    v=np.clip(v,0,1.1); gr=np.dstack([v*92,v*250,v*118]).clip(0,255); lift=-470*k; m=np.clip((262-np.hypot(xx-480,yy-270-lift))/7,0,1); return (lit.astype(np.float32)*k*(1-m[...,None])+gr*m[...,None]).clip(0,255).astype(np.uint8)
sys.path.insert(1,'/home/claude/tobe'); import film as _f
def hudf(t,i):
    import tr
    img=rd(R+'head',i); c=tr.hd(t); q=_f.project(c,tr.T14['foe'](t)['pos']); k=s_(1.75,2.45,t); roll=c['rol']
    y=gray(img).astype(np.float32); y=cv2.GaussianBlur(cv2.resize(cv2.resize(y,(460,H)),(W,H)),(0,0),.9); y=(y-120)*1.12+122+noise(i)*.10; y*=(.95+.05*np.cos(np.arange(H)*np.pi))[:,None]; b=np.dstack([y*.93,y*1.0,y*.95]).clip(0,255).astype(np.uint8); a=mixc(b,img,k); g=(120,255,140) if k>.4 else (225,240,228); L=np.zeros((H,W),np.uint8); cx,cy=480,270; cr,sr=math.cos(roll),math.sin(roll)
    rot=lambda u,v:(int(cx+u*cr-v*sr),int(cy+u*sr+v*cr))
    for n in range(-2,3):
        o=n*96-14
        for s in (-1,1): cv2.line(L,rot(s*46,o),rot(s*120,o),255,2,cv2.LINE_AA); cv2.line(L,rot(s*120,o),rot(s*120,o+(9 if n<=0 else -9)),255,2,cv2.LINE_AA)
    cv2.circle(L,(cx,cy),9,255,2,cv2.LINE_AA); cv2.line(L,(cx-24,cy),(cx-9,cy),255,2,cv2.LINE_AA); cv2.line(L,(cx+9,cy),(cx+24,cy),255,2,cv2.LINE_AA); cv2.line(L,(cx,cy-20),(cx,cy-9),255,2,cv2.LINE_AA)
    if 0<q[0]<1 and 0<q[1]<1 and q[2]>12: u,v=int(q[0]*W),int(q[1]*H); s=int(max(17,min(120,5200/q[2]))); cv2.rectangle(L,(u-s,v-s),(u+s,v+s),255,2,cv2.LINE_AA)
    a=mask(a,np.full_like(a,g),L.astype(np.float32)/255*.9); d=max(0,q[2]); f='NanumGothicCoding-Regular.ttf'; a=text(a,'425',196,256,26,f,g); a=text(a,'13780',716,256,26,f,g); a=text(a,f'{d/1000:.1f} km' if d>40 else '',716,300,26,f,g)
    bar=1-s_(1.65,2.0,t)
    if bar>0:
        y0=int(H-96*bar*s_(0,.25,t+.12)); 
        if y0<H: x0=int((W-720)/2)+22; o=a.copy(); o[y0:min(H,y0+66),x0:W-x0]=(246,246,246); o[y0:min(H,y0+66),x0:x0+104]=(34,30,196); a=cv2.addWeighted(o,.94,a,.06,0); a=text(a,'속보',x0+22,y0+13,31,'IBMPlexSansKR-SemiBold.ttf',(255,255,255)); a=text(a,'북한 전투기와 폭격기 열두 대 비행',x0+124,y0+15,28,'IBMPlexSansKR-SemiBold.ttf',(32,28,26))
    a=gate(a,int(720+240*k)); return goal(a,'먼저 안 비킨다.',t,2.95,'IBMPlexSansKR-SemiBold.ttf',40,80)
RUBT=None
def rubf(t,i):
    global RUBT; j=max(0,i-34); live=winter(rd(O+'blank',j)); 
    if t>3.75: return goal(live,'할아버지가 다리에 닿을 때까지 막는다.',t,3.9,'GamjaFlower-Regular.ttf',46)
    if RUBT is None:
        p=Image.new('L',(W,H),0); d=ImageDraw.Draw(p); f=ImageFont.truetype(F_+'EastSeaDokdo-Regular.ttf',84)
        for n,s in enumerate(('덕수가 두 번 불렀다.','나는 다리만 봤다.','덕수가 떨어졌다.')): d.text((150,96+n*116),s,font=f,fill=255)
        RUBT=cv2.GaussianBlur(np.array(p),(0,0),.8).astype(np.float32)/255
    g=cv2.GaussianBlur(gray(live).astype(np.float32)/255,(0,0),1.2); st=GRA[(i//4)%2 if t>1.7 else 0]; e=s_(1.35,2.2,t); cov=np.clip(.70+.17*st,0,1)*(1-.97*RUBT*(1-e)); sc=np.clip(1.10-g*1.02+.16*st,0,1); c=cov*(1-e)+sc*e
    w=s_(.05,1.15,t); wip=np.clip((w*1.62-(xx/W*.62+yy/H)+.07*GRA[1])*9,0,1); c=c*wip*.80; a=(PAPER.astype(np.float32)*(1-c[...,None])+np.array([66,58,54],np.float32)*c[...,None]).clip(0,255).astype(np.uint8)
    k=s_(2.55,3.7,t); m=np.clip((k*1.7-(yy/H*.5+xx/W*.5)-.18+.14*GRA[0]*(1-k))*4,0,1); return mask(a,live,m)
def test(t,i):
    img=rd(O+'kf21',i); k=s_(1.9,3.0,t); y=cv2.cvtColor(img,cv2.COLOR_BGR2HSV).astype(np.float32); y[...,1]*=.52+.48*k; b=cv2.cvtColor(y.clip(0,255).astype(np.uint8),cv2.COLOR_HSV2BGR); b=((b.astype(np.float32)-128)*(.92+.08*k)+128+(noise(i)*.08*(1-k))[...,None]).clip(0,255).astype(np.uint8); f='NanumGothicCoding-Regular.ttf'; o=(92,196,255)
    T_=[('2026-10-14 10:42:%02d.%02d'%(7+int(t),int(t*100)%100),44,30,2.7),('ALT %5d'%(8860+int(6*math.sin(t*2))),44,H-150,1.9),('MACH %.2f'%(.86+.004*t),44,H-116,2.1),('AOA %4.1f'%(6.2+.5*math.sin(t*3)),44,H-82,2.3),('G %4.1f'%(2.4+.3*math.sin(t*2.4)),44,H-48,2.5),('CHASE 2',W-168,30,2.2),('REC',W-112,62,1.75)]
    for s,x,yq,e in T_:
        if t<e and not(e-.16<t and int(t*24)%4<2): b=text(b,s,x,yq,26,f,o,1,.6)
    if t<1.75: 
        if int(t*2)%2==0: cv2.circle(b,(W-128,76),6,(60,60,235),-1,cv2.LINE_AA)
        for u,v in ((480,270),): cv2.line(b,(u-26,v),(u-9,v),o,2,cv2.LINE_AA); cv2.line(b,(u+9,v),(u+26,v),o,2,cv2.LINE_AA); cv2.line(b,(u,v-26),(u,v-9),o,2,cv2.LINE_AA); cv2.line(b,(u,v+9),(u,v+26),o,2,cv2.LINE_AA)
    return goal(b,'세 판 중 두 판을 이긴다.',t,3.1,'IBMPlexSansKR-SemiBold.ttf',40,80)
ALL={'t_gun':(gun,4.75),'t_recon':(recon,4.55),'t_draw':(draw,4.7),'t_fog':(fog,4.7),'t_radar':(radar,4.6),'t_photo':(photo,3.55),'t_tape':(tape,4.4),'t_night':(night,3.55),'t_hud':(hudf,3.55),'t_rub':(rubf,5.4),'t_test':(test,4.5)}
if __name__=='__main__':
    _cloud(); names=list(ALL) if sys.argv[1]=='all' else sys.argv[1].split(',')
    if len(sys.argv)>2:
        rows=[]
        for n in names: f,T_=ALL[n]; rows.append(np.hstack([cv2.resize(f(min(T_-.05,float(q)*T_),int(min(T_-.05,float(q)*T_)*FPS)),(384,216),interpolation=cv2.INTER_AREA) for q in sys.argv[2].split(',')]))
        cv2.imwrite('/tmp/trans.jpg',np.vstack(rows),[1,84]); sys.exit()
    os.makedirs(R+'out',exist_ok=True)
    for n in names:
        f,T_=ALL[n]; p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','27','-preset','slow','-pix_fmt','yuv420p','-maxrate','1500k','-bufsize','3000k','-movflags','+faststart',R+f'out/{n}.mp4'],stdin=subprocess.PIPE)
        for i in range(int(T_*FPS)): p.stdin.write(cv2.cvtColor(f(i/FPS,i),cv2.COLOR_BGR2RGB).tobytes())
        p.stdin.close(); p.wait(); print(n,T_,os.path.getsize(R+f'out/{n}.mp4')//1024,'KB',flush=True)

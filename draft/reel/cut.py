"""컷을 잇는다. 제목 → 나란히 → 내려감 → 뒷모습(색이 들면서 조종이 시작된다).  python cut.py <나올 파일> [그림만 볼 시각들]"""
import sys,subprocess,math; sys.path.insert(0,'/home/claude/reel')
import cv2,numpy as np
from old import *
FPS=24; R='/home/claude/reel/'; L=[('card',None,1.7),('ra',2,3.3),('rb',4,2.6),('rc',0,6.1)]; CAP=[(2.0,6.45,'맹훈련을 마친 우리 공군 조종사들이 진해 기지에서 출격합니다.')]
MIX={'ra':(.34,.50,.10),'rb':(.36,.48,.10),'rc':(.12,.42,.42)}; s_=lambda a,b,t: (lambda x:x*x*(3-2*x))(min(1,max(0,(t-a)/(b-a))))
SEQ=[(n,o,i/FPS) for n,o,T in L for i in range(round(T*FPS))]; N=len(SEQ); START={}; 
for i,(n,o,t) in enumerate(SEQ): START.setdefault(n,i/FPS)
def words(s,size,font,fill=(255,255,255),shadow=.6,blur=3,stroke=0):
    f=ImageFont.truetype(font,size); b=f.getbbox(s,stroke_width=stroke); w,h=b[2]-b[0]+40,b[3]-b[1]+40; m=Image.new('L',(w,h),0); ImageDraw.Draw(m).text((20-b[0],20-b[1]),s,font=f,fill=255,stroke_width=stroke); m=np.array(m).astype(np.float32)/255; return m,np.clip(cv2.GaussianBlur(m,(0,0),blur)*2.2,0,1)*shadow
def put(a,W_,x,y,k=1.0,wipe=1.0,col=(255,255,255)):
    m,sh=W_; h,w=m.shape; x-=20; y-=20; x0,y0=max(0,x),max(0,y); x1,y1=min(W,x+w),min(H,y+h); m=m[y0-y:y1-y,x0-x:x1-x]*k; sh=sh[y0-y:y1-y,x0-x:x1-x]*k
    if wipe<1: e=np.clip((wipe*(w+30)-np.arange(m.shape[1])-.22*np.arange(m.shape[0])[:,None]+10)/16,0,1); m=m*e; sh=sh*e
    r=a[y0:y1,x0:x1].astype(np.float32); r=r*(1-sh[...,None]); r=r*(1-m[...,None])+np.array(col,np.float32)*m[...,None]; a[y0:y1,x0:x1]=r.clip(0,255).astype(np.uint8)
SANS='/home/claude/tobe/type/IBMPlexSansKR-SemiBold.ttf'; CW=[words(s,22,SANS,shadow=.75,blur=2.2) for *_,s in CAP]; RE=words('재현',19,T+'SongMyung-Regular.ttf',shadow=.5); GO=words('야크 네 대를 쫓아낸다.',66,T+'EastSeaDokdo-Regular.ttf',shadow=.62,blur=4)
def hud(a,k):
    """가늠자와 사격 단추"""
    if k<=0: return a
    o=a.copy(); c=(255,255,255); cv2.circle(o,(480,214),21,c,2,cv2.LINE_AA); cv2.circle(o,(480,214),2,c,-1,cv2.LINE_AA); cv2.circle(o,(866,432),46,c,2,cv2.LINE_AA)
    for d in (-13,0,13): cv2.line(o,(866+d,418),(866+d,446),c,5,cv2.LINE_AA)
    return cv2.addWeighted(o,k*.85,a,1-k*.85,0)
def frame(i):
    n,o,t=SEQ[i]; T_=i/FPS
    if n=='card': k=s_(0,.16,t); f=card([('공군 소식',92,176),('1950년 8월  진해',38,318)],i)*k; return finish(tone(f),720,T_,True)
    img=cv2.imread(f'{R}{n}/{o+int(round(t*FPS)):04d}.jpg')
    if n!='rc' or t<1.25: return finish(tone(film(img,i,mix=MIX[n])),720,T_,True)
    wide=s_(1.25,2.3,t); col=s_(1.7,3.0,t); a=tone(film(img,i,mix=MIX[n],weave=1-col,dirt=col<.35)); a=cv2.addWeighted(img,float(col),a,float(1-col),0) if col<1 else img.copy(); a=gate(a,int(720+240*wide)); a=hud(a,s_(3.1,3.7,t))
    if t>3.35: put(a,GO,46,H-84,1,s_(3.35,4.35,t)*1.0 if t<4.35 else 1)
    return a
def finish(a,w,T_,lab):
    if lab and SEQ[min(N-1,int(T_*FPS))][0]!='card': put(a,RE,770,20,.8)
    a=gate(a,w)
    for (t0,t1,_),W_ in zip(CAP,CW):
        k=s_(t0,t0+.15,T_)*(1-s_(t1-.2,t1,T_))
        if k>0: put(a,W_,int(W/2-W_[0].shape[1]/2+20),H-54,k)
    return a
if __name__=='__main__':
    if len(sys.argv)>2:
        F=[frame(min(N-1,int(float(x)*FPS))) for x in sys.argv[2].split(',')]; F=[cv2.resize(f,(640,360),interpolation=cv2.INTER_AREA) for f in F]
        while len(F)%3: F.append(np.zeros_like(F[0]))
        cv2.imwrite('/tmp/cut.jpg',np.vstack([np.hstack(F[i:i+3]) for i in range(0,len(F),3)]),[1,88]); print(N/FPS,START); sys.exit()
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','26','-preset','slow','-pix_fmt','yuv420p','-maxrate','1700k','-bufsize','3400k',sys.argv[1]],stdin=subprocess.PIPE)
    for i in range(N): p.stdin.write(cv2.cvtColor(frame(i),cv2.COLOR_BGR2RGB).tobytes())
    p.stdin.close(); p.wait(); print('초',N/FPS)

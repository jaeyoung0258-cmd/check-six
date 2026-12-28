"""옛날 필름처럼 보이게 한다. 흑백, 4:3, 떨림, 얼룩, 긁힌 자국, 밝기 흔들림. 다 쓴 뒤 색이 들면서 화면이 넓어진다"""
import cv2,numpy as np,random,math
from PIL import Image,ImageDraw,ImageFont
W,H=960,540; GRAIN=1.0; T='/home/claude/tobe/type/'
rng=np.random.default_rng(7); GR=[cv2.GaussianBlur(rng.normal(0,1,(H+80,W+80)).astype(np.float32),(0,0),.85) for _ in range(5)]; GR=[(g/g.std()*127/4).clip(-127,127) for g in GR]
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); VIG=(1-.34*(((xx-W/2)/(H*4/3/2))**2+((yy-H/2)/(H/2))**2)**1.35*.62).clip(.30,1).astype(np.float32)
def curve(v): v=min(1,max(0,(v-.07)/.86)); return .045+.90*(.5*v+.5*v*v*(3-2*v))
LUT=np.array([255*curve(i/255) for i in range(256)],np.float32)
def noise(i): g=GR[i%5]; r=random.Random(i*31+5); a,b=r.randrange(80),r.randrange(80); g=g[a:a+H,b:b+W]; return g[:,::-1] if r.random()<.5 else g
def scratches(a,i):
    """오래 가는 세로줄 둘과, 한 프레임짜리 티끌"""
    for s in range(3):
        r=random.Random(s*97+(i//(34+s*17))*13)
        if r.random()<.62: x=int(W/2+(r.random()-.5)*H*1.25+1.6*math.sin(i*.31+s)); k=r.choice([26,-30,38]); y0,y1=(0,H) if r.random()<.6 else sorted((r.randrange(H),r.randrange(H))); a[y0:y1,x:x+1]+=k*(.55+.45*random.Random(i+s).random())
    r=random.Random(i*7+3)
    for _ in range(r.choice([0,0,1,1,2,3])):
        x,y=r.randrange(130,W-130),r.randrange(H); k=r.choice([70,-80,90,-60]); m=np.zeros((H,W),np.uint8); n=r.randrange(3,7); p=[(x+r.randrange(-5,6),y+r.randrange(-5,6)) for _ in range(n)]
        (cv2.fillPoly if r.random()<.6 else lambda m,P,c: cv2.polylines(m,P,False,c,1,cv2.LINE_AA))(m,[np.array(p,np.int32)],255); m=cv2.GaussianBlur(m,(0,0),.7); a+=m.astype(np.float32)/255*k
    return a
def film(img,i,soft=.95,weave=1.0,dirt=True,mix=(.34,.50,.10)):
    """i 번째 프레임. 컬러 그림을 받아 흑백 필름 한 장을 돌려준다(가로 전체, 아직 4:3 으로 자르지 않음)"""
    g=(img[...,2].astype(np.float32)*mix[0]+img[...,1].astype(np.float32)*mix[1]+img[...,0].astype(np.float32)*mix[2]).clip(0,255).astype(np.uint8); g=cv2.GaussianBlur(g,(0,0),soft); f=LUT[g]
    hi=cv2.GaussianBlur(cv2.resize((f-176).clip(0,255),(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),4.5); f+=cv2.resize(hi,(W,H))*.55
    r=random.Random(i*17); dx=weave*(1.5*math.sin(i*.37)+.8*math.sin(i*1.13)+r.uniform(-.35,.35)); dy=weave*(1.1*math.sin(i*.29+1)+.9*math.sin(i*.91)+r.uniform(-.45,.45)); f=cv2.warpAffine(f,np.float32([[1,0,dx],[0,1,dy]]),(W,H),borderMode=cv2.BORDER_REPLICATE)
    f*=VIG*(1+.030*math.sin(i*.83)+.018*math.sin(i*2.9)+r.uniform(-.014,.014)); f+=noise(i)*GRAIN*(.13+.12*(1-abs(f/255-.45)*1.6).clip(0,1))
    if dirt: f=scratches(f,i)
    return f.clip(0,255)
def tone(f): f=f/255; return np.dstack([f*.955*255,f*.985*255,f*1.0*255]).clip(0,255).astype(np.uint8)      # 살짝 누런 흑백
def gate(rgb,w):
    """화면 폭 w 까지만 보이고 나머지는 검게. 모서리는 필름 창처럼 둥글게"""
    if w>=W-1: return rgb
    m=Image.new('L',(W,H),0); ImageDraw.Draw(m).rounded_rectangle([(W-w)/2,0,(W+w)/2-1,H-1],radius=9,fill=255); m=cv2.GaussianBlur(np.array(m),(0,0),1.0); return cv2.multiply(rgb,cv2.merge([m]*3),scale=1/255)
def card(L,i):
    """제목 글씨. L 은 (글, 크기, 높이) 목록"""
    im=Image.new('L',(W,H),0); d=ImageDraw.Draw(im)
    for s,z,y in L: f=ImageFont.truetype(T+'SongMyung-Regular.ttf',z); b=d.textbbox((0,0),s,font=f); d.text(((W-(b[2]-b[0]))/2-b[0],y),s,font=f,fill=255)
    t=np.array(im).astype(np.float32); gl=cv2.GaussianBlur(t,(0,0),9)*.42; a=(34+t*.80+gl).clip(0,236).astype(np.uint8); return film(cv2.merge([a]*3),i,soft=1.15,weave=1.25)

def faded(img,i=3):
    """1980년대 컬러 필름. 붉은 쪽으로 바래고 검은색이 떴다"""
    a=cv2.GaussianBlur(img,(0,0),.8).astype(np.float32)/255; y=(a@np.array([.114,.587,.299],np.float32))[...,None]; a=y+(a-y)*.62; a=.07+a*.83; a*=np.array([.86,.94,1.06],np.float32); a+=np.array([.015,.0,.02],np.float32); f=a*255*VIG[...,None]**.6; f+=(noise(i)*.13)[...,None]; return f.clip(0,255).astype(np.uint8)
def tube(img,i=0):
    """브라운관. 가로줄, 번진 색, 볼록한 유리"""
    b=cv2.GaussianBlur(img,(0,0),sigmaX=2.2,sigmaY=.7); y=cv2.cvtColor(b,cv2.COLOR_BGR2YCrCb); y[...,1]=cv2.GaussianBlur(np.roll(y[...,1],5,1),(0,0),sigmaX=6,sigmaY=1.2); y[...,2]=cv2.GaussianBlur(np.roll(y[...,2],3,1),(0,0),sigmaX=6,sigmaY=1.2); a=cv2.cvtColor(y,cv2.COLOR_YCrCb2BGR).astype(np.float32)
    a*=(.80+.20*np.cos(np.arange(H)*2*np.pi/3.0))[:,None,None]; a=a*.93+14; a+=(noise(i)*.10)[...,None]
    u=(xx-W/2)/(H*4/3/2); v=(yy-H/2)/(H/2); k=1+.045*(u*u+v*v); mx=(W/2+u*k*H*4/3/2).astype(np.float32); my=(H/2+v*k*H/2).astype(np.float32); a=cv2.remap(a.clip(0,255).astype(np.uint8),mx,my,cv2.INTER_LINEAR,borderValue=(6,6,6)); g=np.clip(1-.42*(u*u+v*v)*.5,.35,1)[...,None]; return (a*g).clip(0,255).astype(np.uint8)

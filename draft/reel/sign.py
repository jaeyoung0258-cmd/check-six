"""1983년 텔레비전에 나온 종이 한 장. 1953년, 1969년, 1976년, 1983년, 2024년 화면도 함께 만든다"""
import sys; sys.path.insert(0,'/home/claude/reel')
from old import *
from PIL import ImageFilter
O='/home/claude/story/site/img/'
def sign():
    r=np.random.default_rng(11); a=np.zeros((H,W,3),np.float32); a[:]=(66,78,92)
    # 뒤에 선 사람들의 옷. 초점이 나가 있다
    for x,w,c in ((60,250,(58,64,84)),(270,240,(96,104,112)),(500,230,(44,52,62)),(700,260,(78,84,120)),(-60,170,(120,122,124))): cv2.ellipse(a,(x+w//2,430),(w//2,330),0,0,360,c,-1)
    for x,y,s in ((180,60,62),(396,40,58),(610,66,64),(835,48,60)): cv2.ellipse(a,(x,y),(s,int(s*1.25)),0,0,360,(104,132,172),-1); cv2.ellipse(a,(x,y-int(s*.5)),(int(s*1.06),int(s*.92)),0,0,360,(30,32,36),-1)
    a=cv2.GaussianBlur(a,(0,0),17)
    # 종이
    P=Image.new('RGB',(620,400),(232,230,218)); d=ImageDraw.Draw(P); f=lambda z: ImageFont.truetype(T+'NanumBrushScript-Regular.ttf',z); ink=(26,26,34)
    for s,z,x,y in (('오빠 선우건',150,58,16),('평양',118,64,166),('비행사',118,278,170),('1  4 후퇴 때 헤어짐',62,66,300)): d.text((x,y),s,font=f(z),fill=ink,stroke_width=3 if z>100 else 1,stroke_fill=ink)
    d.ellipse([87,331,94,338],fill=ink)
    p=np.array(P)[...,::-1].astype(np.float32); y,x=np.mgrid[0:400,0:620]; p*=(1.02-.10*(x/620)-.06*(y/400)+.015*np.sin(x/46)+.012*np.sin(y/37+1))[...,None]; p[:, 306:309]*=.93; p[198:200]*=.95
    s=np.float32([[0,0],[620,0],[620,400],[0,400]]); t=np.float32([[133,74],[872,38],[886,498],[150,548]]); M=cv2.getPerspectiveTransform(s,t); w=cv2.warpPerspective(p,M,(W,H),flags=cv2.INTER_AREA); m=cv2.warpPerspective(np.ones((400,620),np.float32),M,(W,H)); sh=cv2.GaussianBlur(np.roll(m,(12,8),(0,1)),(0,0),12)*.5; a*=(1-sh[...,None]*(1-m[...,None])); a=a*(1-m[...,None])+w*m[...,None]
    return a.clip(0,255).astype(np.uint8)
def save(a,n,q=80): Image.fromarray(a[...,::-1]).save(O+n+'.webp',quality=q,method=6)
if __name__=='__main__':
    import os,glob
    save(gate(tube(sign()),720),'r7',82)
    R='/home/claude/reel/'; SH='/home/claude/tobe/shots/'; I='/home/claude/tobe/site/img/'
    def big(p,box=None,y=.5):
        i=Image.open(p).convert('RGB'); w,h=i.size; hh=int(w*9/16)
        if hh<=h: i=i.crop((0,int((h-hh)*y),w,int((h-hh)*y)+hh))
        else: ww=int(h*16/9); i=i.crop(((w-ww)//2,0,(w-ww)//2+ww,h))
        return np.array(i.resize((W,H),Image.LANCZOS))[...,::-1].copy()
    def tree():
        i=Image.open(R+'tree0.jpg').convert('RGB'); w,h=i.size; k=w/960; b=[int(v*k) for v in (118,96,118+712,96+400)]; a=np.array(i.crop(b).resize((W,H),Image.LANCZOS))[...,::-1].copy(); y=np.linspace(0,1,H)[:,None,None]; return (a*(1-.34*np.clip((y-.62)/.38,0,1))).astype(np.uint8)
    one=lambda d: sorted(glob.glob(R+d+'/*.jpg'))[-1]
    if os.path.isdir(R+'q2'): save(gate(tone(film(cv2.imread(one('q2')),21,mix=(.24,.36,.14))),720),'r2',78)
    if os.path.isdir(R+'q3'): save(gate(tone(film(cv2.imread(one('q3')),33)),720),'r3',78)
    save(gate(tone(film(big(SH+'tree.jpg',y=.45),12)),720),'r4',78)
    save(gate(faded(big(I+'p_mig19a.webp',y=.6)),720),'r5',80)
    if os.path.isdir(R+'q6'): save(cv2.imread(one('q6')),'r6',82)

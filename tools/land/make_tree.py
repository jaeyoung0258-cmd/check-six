"""冬の木を8種類。枝と針葉の束を1つずつ置き、前後の順に描く。もみ3、松2、から松1、葉の落ちたなら2
   出来上がりは、灰色の4枚を上から下へ並べた webp: 形、明るさ(中は暗く外は明るい)、雪、横の向き(.5 が正面)"""
import numpy as np, math, os, sys
from PIL import Image, ImageDraw
W,H,K=128,256,6; OUT=sys.argv[1] if len(sys.argv)>1 else 'war/'; TILT=math.radians(14); cT,sT=math.cos(TILT),math.sin(TILT)
class Tree:
    def __init__(s,seed): s.r=np.random.default_rng(seed); s.q=[]
    def proj(s,p): return (W*K*(.5+p[0]*1.12), H*K*(.985-(p[1]*cT*.955+p[2]*sT*.25)), p[2]*cT-p[1]*sT)
    def line(s,a,b,w,ao,snow,nx,z=0): A,B=s.proj(a),s.proj(b); s.q.append(((A[2]+B[2])/2+z,A[0],A[1],B[0],B[1],w*K,ao,snow,nx))
    def done(s):
        w,h=W*K,H*K; A=Image.new('L',(w,h),0); C=Image.new('RGB',(w,h),(90,40,128)); a=ImageDraw.Draw(A); c=ImageDraw.Draw(C); s.q.sort(key=lambda q:q[0])
        for z,x0,y0,x1,y1,wd,ao,sn,nx in s.q: t=max(1,round(wd)); a.line([(x0,y0),(x1,y1)],fill=255,width=t); c.line([(x0,y0),(x1,y1)],fill=(int(255*min(1,max(0,ao))),int(255*min(1,max(0,sn))),int(255*min(1,max(0,nx*.5+.5)))),width=t)
        a_=np.asarray(A,np.float32)/255; c_=np.asarray(C,np.float32)/255; al=a_.reshape(H,K,W,K).mean((1,3)); pm=(c_*a_[...,None]).reshape(H,K,W,K,3).mean((1,3)); col=pm/np.maximum(al,1e-3)[...,None]
        for _ in range(10):                       # 形の外へ色をにじませて、小さく縮めても縁が黒くならないように
            m=al>.02 if _==0 else m; P=np.pad(col*m[...,None],((1,1),(1,1),(0,0))); M=np.pad(m.astype(np.float32),1); S=sum(np.roll(P,(i,j),(0,1)) for i in(-1,0,1) for j in(-1,0,1))[1:-1,1:-1]; n=sum(np.roll(M,(i,j),(0,1)) for i in(-1,0,1) for j in(-1,0,1))[1:-1,1:-1]; g=(~m)&(n>0); col[g]=S[g]/n[g][:,None]; m=m|g
        return al,col
def spray(T,p,d,ln,w,dark,snow,rad,droop=.35,n=9,fluff=1):       # 枝を1本。d の向きへ伸び、両側に小枝と葉
    r=T.r; side=np.cross(d,[0,1,0]); side/=np.linalg.norm(side)+1e-6; q=np.array(p,float); v=np.array(d,float); st=ln/n; load=r.random()
    for i in range(n):
        u=(i+1)/n; v=v+np.array([0,-droop*.16*(1-u*1.25),0]); v/=np.linalg.norm(v); q1=q+v*st; T.line(q,q1,w*.35,dark*.6,0,q1[0]*rad); reach=ln*.42*(1-u*.72)*fluff
        for k in range(int(5+5*(1-u))):
            sd=r.choice([-1,1]); t=r.random(); o=q+(q1-q)*t; e=side*sd*(.5+.6*r.random())+v*(.35+.6*r.random())+np.array([0,r.normal(-.10,.16),0]); e/=np.linalg.norm(e); f=o+e*reach*(.45+.75*r.random()); rr=min(1,math.hypot(f[0],f[2])*rad); ao=dark*(.30+.70*rr**1.4)*(.75+.5*r.random()); T.line(o,f,w*(.30+.32*r.random()),ao,0,f[0]*rad*1.15,-.004)
            if snow>0 and r.random()<snow*(.55+.75*load): up=np.array([0,.0085,0]); T.line(o+up,o+(f-o)*(.55+.35*r.random())+up,w*(.26+.30*r.random()),.72+.28*rr,1,f[0]*rad*.8,.004)
        q=q1
def fir(seed,wide,snow,gap=1.0,base=.05):
    T=Tree(seed); r=T.r; T.line([0,0,0],[0,.97,0],1.7,.22,0,0); y=base; a=r.uniform(0,6.28)
    while y<.965:
        t=1-(y-base)/(1-base); R=wide*(t**.88)*(.80+.34*r.random()); m=int(5+4*t)
        for _ in range(m):
            a+=2.399+r.normal(0,.25); L=R*(.66+.42*r.random()); el=.10+.62*(1-t)-.22*t+r.normal(0,.07); d=np.array([math.sin(a)*math.cos(el),math.sin(el),math.cos(a)*math.cos(el)]); spray(T,[0,y+r.normal(0,.006),0],d,L,1.5+1.3*t,.62,snow*(.5+.9*r.random()),1/max(R,.05)*.92,.55*t+.12,max(4,int(9*t+3)))
        y+=(.030+.018*t)*gap*(.75+.5*r.random())
    return T.done()
def pine(seed,lean,snow):                       # 松。曲がった幹、段になった葉の塊
    T=Tree(seed); r=T.r; pts=[np.array([0.,0.,0.])]; dx=lean
    for i in range(14): dx+=r.normal(0,.055)-pts[-1][0]*.22; pts.append(pts[-1]+np.array([dx*.055,.064,r.normal(0,.008)]))
    for i in range(14): T.line(pts[i],pts[i+1],2.7*(1-i/17),.55,0 if i%4 else .2,pts[i][0]+.1)
    for _ in range(15):
        h=r.uniform(.42,1.0)**.8; k=min(13,int(h*14)); c=pts[k]; a=r.uniform(0,6.28); L=(.16+.40*r.random())*(1.16-h*.62); e=c+np.array([math.sin(a)*L,.035+.09*r.random(),math.cos(a)*L*.9]); T.line(c,(c+e)/2+np.array([0,.012,0]),1.2,.42,0,e[0]); T.line((c+e)/2+np.array([0,.012,0]),e,.9,.42,0,e[0]); R=.088+.075*r.random(); load=snow*r.random()*1.5
        for _ in range(300):
            v=r.normal(size=3); v/=np.linalg.norm(v); s=r.random()**.36; p=e+v*np.array([R*1.35,R*.52,R*1.25])*s; q=p+(v*np.array([1,.8,1])+np.array([0,.55,0]))*.021*(.7+.7*r.random()); up=(p[1]-e[1])/(R*.52); T.line(p,q,.62,(.26+.42*s+.20*up)*(.8+.4*r.random()),0,v[0])
            if up>.12 and r.random()<load: T.line(p+[0,.006,0],q+[0,.004,0],.85,.80+.2*up,1,v[0]*.7,.01)
    return T.done()
def bare(seed,up,spread,snow,larch=False):       # 葉の落ちた木。小枝まで分かれる
    T=Tree(seed); r=T.r
    def br(p,d,ln,w,k):
        n=3; q=np.array(p,float); d=np.array(d,float)
        for i in range(n):
            d=d+r.normal(0,.10,3)+np.array([0,.05*up,0]); d/=np.linalg.norm(d); q1=q+d*ln/n; T.line(q,q1,max(.34,w*(1-.22*i/n)),.34+.36*min(1,math.hypot(q1[0],q1[2])*2.2),0,q1[0]*2+d[0]*.3)
            if abs(d[1])<.72 and r.random()<snow and w>.42: T.line(q+[0,.004*w,0],q1+[0,.004*w,0],w*.45,.9,1,0,.006)
            q=q1
            if k>0 and (i>0 or k<4):
                for _ in range(1+(r.random()<.62)): a=r.uniform(0,6.28); s=np.array([math.sin(a),0,math.cos(a)]); e=d*(.62+.25*r.random())+s*spread*(.75+.5*r.random())+np.array([0,.12*up,0]); e/=np.linalg.norm(e); br(q,e,ln*r.uniform(.56,.80),w*.60,k-1)
    if larch:
        T.line([0,0,0],[0,.97,0],1.9,.40,0,0); y=.12; a=0
        while y<.96:
            t=1-(y-.12)/.88
            for _ in range(5): a+=2.4+r.normal(0,.3); L=.40*t**.8*(.6+.5*r.random())+.02; el=.05+.5*(1-t)+r.normal(0,.08); br([0,y,0],[math.sin(a)*math.cos(el),math.sin(el),math.cos(a)*math.cos(el)],L,.62+.30*t,2)
            y+=.034*(.8+.4*r.random())
    else:
        h=.24+.07*r.random(); T.line([0,0,0],[.01,h,0],3.0,.46,0,.1)
        for j in range(4): a=j*1.65+r.random(); br([.01,h*(.82+.06*j),0],[math.sin(a)*.62,1.0,math.cos(a)*.62],.27+.05*r.random(),2.0,5)
    return T.done()
L=[fir(1,.40,.95),fir(2,.29,.55,.95),fir(7,.45,1.25,1.12),pine(4,.10,.9),pine(9,-.16,.55),bare(5,.5,.62,.35,True),bare(11,1.0,.78,.30),bare(23,1.1,.92,.22)]; im=np.zeros((H*4,W*8),np.float32)
for i,(a,c) in enumerate(L): x=i*W; im[:H,x:x+W]=a; im[H:2*H,x:x+W]=c[...,0]; im[2*H:3*H,x:x+W]=c[...,1]; im[3*H:,x:x+W]=c[...,2]
Image.fromarray((im*255).astype(np.uint8)).save(OUT+'tree.webp',quality=84,method=6); print(os.path.getsize(OUT+'tree.webp')//1024,'KB',im.shape,[round(float(a.mean()),3) for a,_ in L])
a,ao,sn,nx=[im[i*H:(i+1)*H,:,None] for i in range(4)]; lit=np.clip((nx-.5)*2*.8+.35,0,1); al=np.array([.10,.115,.080])*(.35+1.5*ao)*(1-sn)+np.array([.82,.86,.92])*sn*ao; c=al*(np.array([1.0,.80,.52])*lit*1.5+np.array([.36,.48,.72])*.75); bg=np.array([.42,.50,.66]); pv=np.clip(bg*(1-a)+c*a,0,1)**.8
S=Image.fromarray((pv*255).astype(np.uint8)); S2=Image.new('RGB',(W*8,H+90),(170,185,210)); S2.paste(S,(0,0)); x=6
for sc in (72,44,26,16):
    for i in range(8): t=S.crop((i*W,0,(i+1)*W,H)).resize((max(1,sc//2),sc),Image.LANCZOS); S2.paste(t,(x,H+80-sc)); x+=sc//2+3
S2.save('work/out/tree_view.jpg',quality=92)

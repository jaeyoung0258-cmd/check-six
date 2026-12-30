"""양양 바닷가의 나무 여덟. 솔 다섯(굽은 줄기, 겹겹의 납작한 잎 뭉치)과 잎 진 나무 셋. 그림의 짜임은 make_tree.py 와 같다
   python3 make_pine.py [내보낼 곳]    war/yy_t.webp"""
import os, sys, math; src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'make_tree.py'),encoding='utf8').read(); exec(src[:src.index('L=[fir(')])
def coast(seed,lean,snow,crown=.46,pads=26):
    T=Tree(seed); r=T.r; pts=[np.array([0.,0.,0.])]; dx=lean; bend=r.uniform(-.25,.25)
    for i in range(14): dx+=r.normal(0,.06)-pts[-1][0]*.16+bend*math.sin(i*.55)*.10; pts.append(pts[-1]+np.array([dx*.052,.062,r.normal(0,.008)]))
    for i in range(14): T.line(pts[i],pts[i+1],3.1*(1-i/18),.50,0 if i%5 else .15,pts[i][0]+.1)
    for j in range(pads):
        u=(j+.5)/pads; h=crown+(1.02-crown)*u**.85; k=min(13,int(h*14)); c=pts[k]; a=j*2.399+r.normal(0,.5); L=(.10+.36*r.random()**.7)*(1.18-u*.86); e=c+np.array([math.sin(a)*L,.015+.07*r.random(),math.cos(a)*L*.9]); m=(c+e)/2+np.array([0,.010-.02*r.random(),0]); T.line(c,m,1.25,.36,0,e[0]); T.line(m,e,.85,.36,0,e[0]); R=.085+.080*r.random()*(1.1-u*.4); load=snow*(.35+1.1*r.random())
        for _ in range(340):
            v=r.normal(size=3); v/=np.linalg.norm(v); s=r.random()**.38; p=e+v*np.array([R*1.45,R*.36,R*1.3])*s; q=p+(v*np.array([1,.6,1])+np.array([0,.40,0]))*.017*(.7+.7*r.random()); up=(p[1]-e[1])/(R*.36); T.line(p,q,.66,(.16+.34*s+.20*up)*(.75+.45*r.random()),0,v[0])
            if up>.25 and r.random()<load: T.line(p+[0,.005,0],q+[0,.003,0],.92,.72+.24*up,1,v[0]*.7,.01)
    return T.done()
L=[coast(14,.12,.50),coast(21,-.20,.36,.52,24),coast(33,.05,.62,.40,30),coast(47,.26,.42,.50,24),coast(58,-.10,.70,.34,32),bare(5,.5,.62,.35,True),bare(12,1.0,.86,.34),bare(29,1.1,.98,.26)]; im=np.zeros((H*4,W*8),np.float32)
for i,(a,c) in enumerate(L): x=i*W; im[:H,x:x+W]=a; im[H:2*H,x:x+W]=c[...,0]; im[2*H:3*H,x:x+W]=c[...,1]; im[3*H:,x:x+W]=c[...,2]
Image.fromarray((im*255).astype(np.uint8)).save(OUT+'yy_t.webp',quality=84,method=6); print(os.path.getsize(OUT+'yy_t.webp')//1024,'KB',[round(float(a.mean()),3) for a,_ in L])

"""한 번에 읽힌 대화(b1)를 게임 소리 위에 얹어 본다"""
import sys,json,numpy as np,soundfile as sf,os; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import warmix as Z,vid,book,post,ear,film6; R=Z.R; T_='/home/claude/work/vox/voice/talk/'
def W(f,segs,lv=0,dp=1.10,**k): return Z.cabin(Z.cut(T_+f+'.flac',segs,dp),lv,seed=int(segs[0][0]*100)+1,**k)
def D(f,segs,lv=0,dp=1.10,**k): k={'under':-15,'sh':.9,'fat':.45,**k}; return Z.wire(Z.cut(T_+f+'.flac',segs,dp),lv,seed=int(segs[0][0]*100)+1,**k)
H=dict(back='fire',under=-11,pre=.34,post_=.25,sh=1.3,bad=.25)
b='b1'
L=[(2.6,'D','원호! 뒤! 빨간 코!',lambda:D(b,[(.23,1.55,0,1.0,0)])),
(3.95,'W','봤어! 떼고 있어!',lambda:W(b,[(1.93,2.86,0,1.0,0)])),
(4.95,'D','더! 더 꺾어! 안 떨어진다!',lambda:D(b,[(3.12,4.55,0,1.0,0)])),
(8.1,'W','이 새끼, 쏜다! 오늘은 쏴!',lambda:W(b,[(4.79,6.74,0,1.08,0)],1)),
(10.35,'W','덕수!',lambda:W(b,[(6.98,7.35,0,1.0,0)],1.5)),
(10.95,'D','간다! 그대로 똑바로 가!',lambda:D(b,[(7.59,8.79,0,1.0,0)],.5)),
(12.2,'W','똑바로 가면 죽어!',lambda:W(b,[(9.09,9.98,0,1.0,0)],1)),
(13.15,'D','나 믿고 가! 속도 줄이지 마!',lambda:D(b,[(10.23,11.6,0,1.0,0)],.8)),
(15.6,'W','야! 너 어디로 들어와! 비켜!',lambda:W(b,[(11.86,13.47,0,1.0,0)],1.8)),
(17.9,'D','못 비켜, 인마!',lambda:D(b,[(13.71,14.43,0,1.0,0)],1.2)),
(19.2,'W','심덕수!',lambda:W(b,[(14.7,15.36,0,.95,0)],2.5)),
(23.6,'D','맞았네.',lambda:D(b,[(15.68,16.16,0,1.0,0)],-3,**H)),
(25.6,'D','조종간이 안 먹는다.',lambda:D(b,[(17.27,18.28,0,1.0,0)],-3,**H)),
(27.4,'W','뛰어내려. 지금 뛰어.',lambda:W(b,[(18.58,19.68,0,1.0,0)],0,sh=.5)),
(29.1,'D','덮개가 안 열려.',lambda:D(b,[(19.94,20.74,0,1.0,0)],-3,**H)),
(30.4,'W','발로 차! 깨고 나와!',lambda:W(b,[(21.0,22.24,0,1.0,0)],1.8,sh=.5)),
(34.2,'D','원호야. 뒤 봐라. 그놈 아직 있다.',lambda:D(b,[(22.5,22.86,.8,1.0,0),(23.92,24.34,.35,1.0,0),(24.82,25.55,0,1.0,0)],-2.6,**{**H,'snap':.75,'post_':.1})),
(41.0,'W','덕수야.',lambda:W(b,[(25.86,26.28,0,1.0,0)],-3,sh=.4)),
(43.2,'W','대답해.',lambda:W(b,[(26.58,27.0,0,1.0,0)],-3,sh=.4)),
(45.4,'W','심덕수! 대답해!',lambda:W(b,[(27.31,27.9,.2,1.0,0),(28.13,28.6,0,1.0,0)],1.8,sh=.5)),
(51.2,'W','전원, 남쪽으로. 돌아간다.',lambda:W(b,[(29.75,30.04,.5,1.0,0),(30.97,31.44,.6,1.0,0),(32.25,32.7,0,1.0,0)],-2,sh=.4))]
def build(L,tag,title,end=None,boom=20.05,last=56.2,name=None,pads=((6.5,20.1,55.0,-34,-22),(22.6,40.5,41.2,-35,-29),(41.0,57.8,41.2,-36,-31))):
    I=[]
    for t,w,s,f in L: z=f(); p=0 if w=='W' else (.34 if t>23 else .1); I.append((t-p,z,s,w))
    T0=2.1; x=film6.bed(); y,ev,(b_,v)=Z.scene(x,I,last-T0+1.8,T0,boom=boom,hush=boom+.03,breaths=[(21.3,2.2,1.1,.014),(49.2,1.8,.85,.012)],pads=list(pads)); sf.write(f'/home/claude/work/ear/sample_{tag}.wav',y,R); K=[]
    print(tag,'차',[round(Z.db(v[int((t-T0)*R):int((t-T0)*R)+len(z)])-Z.db(b_[int((t-T0)*R):int((t-T0)*R)+len(z)]),1) for t,z,s,w in I])
    for i,(at,d,s,w) in enumerate(ev): k=f'f{i:02d}'; book.T[k]=[w,s]; K.append((at,d,k))
    for i in range(len(K)-1):
        a,d,k=K[i]; n=K[i+1][0]
        if a+d+.12>n-.05: K[i]=(a,max(.3,n-.05-a-.13),k)
    json.dump(K,open(f'/home/claude/work/ear/sample_{tag}.json','w'))
    if name: os.chdir('/home/claude/work/ear'); vid.make(name,[(tag,title,'소리만 먼저 만든 시안')])
if __name__=='__main__': build(L,'f7','승호리, 덕수',last=55.0)

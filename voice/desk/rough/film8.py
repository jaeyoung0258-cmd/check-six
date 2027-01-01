"""셋째 대본. 줄마다 고른 녹음을 박자에 맞춰 얹는다. 앞말의 끝에 다음 말이 물린다.  film8.py 이름 {줄: 녹음} [영상 이름]"""
import sys,json,os,numpy as np,soundfile as sf; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import warmix as Z,assemble as A,war3,war4,vid,book,post; R=Z.R
TXT={q[1]:q[3] for q in war4.N}; WHO={q[1]:q[0] for q in war4.N}
CALM={'c5','c6','d1','d2','d4'}
def part(k,src,dw,dd,sp=1.0,most=None):
    p,parts,_=A.one(k,src); w=WHO[k]; return Z.cut(p,[(a,b,g,sp,0) for a,b,g,_,_ in A.tight(parts,most if most is not None else (.50 if k in CALM else .16))],dw if w=='W' else dd)
VO='/home/claude/work/vox/voice/'
def puff(L,gap,g):      # [(파일, 시작, 끝)] 의 숨을 이어 붙인다
    out=[]
    for k,(f,a,b) in enumerate(L): y=Z.cut(VO+f,[(a,b,0,1.0,0)],1.0); y=y/np.sqrt((y**2).mean())*Z.lin(g[k%len(g)]); m=int(.05*24000); y[:m]*=np.linspace(0,1,m)**2; y[-m:]*=np.linspace(1,0,m)**2; out+= [y,np.zeros(int(gap*24000))]
    return np.concatenate(out)
HARD=[('talk/b14.flac',27.67,28.4),('talk/b14.flac',28.51,29.16),('talk/b14.flac',29.3,29.65)]
CALMB=[('talk/f17.flac',43.22,43.81),('talk/g16.flac',39.3,39.62),('talk/f21.flac',45.67,45.96),('talk/f17.flac',47.6,47.89)]
BR=.15+.10*3+.12+(.73+.65+.35)+.04*3      # 숨이 차지하는 길이
LV=dict(a4=1,a5=1.3,b2=1,b4=1.8,b6=2.4,c2=1.4,c4=2,d1=-2.5,d2=-2.5,d3=1.8,d4=-1.5,a3=.5,b1=.5,b3=.8,b5=1.2,c1=-.5,c3=-.5,c5=-2,c6=-2)
def voice(k,y):
    w=WHO[k]; sd=sum(map(ord,k)); lv=LV.get(k,0)
    if w=='W': return Z.seat(y,lv,sh=.15 if k[0] in 'ab' else .08,seed=sd,roar=-25 if k[0] in 'ab' else -29)
    if k[0] in 'ab': return Z.line(y,lv,sh=.08,dirt=-12,seed=sd)
    if k=='c6': return Z.line(y,lv,.15,back='fire',under=-17,dirt=-12,pre=.4,post_=.1,snap=.75,sh=.10,seed=sd)
    if k=='c5':      # 무전이 열린 채로 숨부터 들린다
        v=np.sqrt((y**2).mean()); h=puff(HARD,.10,(-9,-12,-11))*v; y=np.concatenate([h,np.zeros(int(.12*24000)),y]); return Z.line(y,lv,.10,back='fire',under=-16,dirt=-12,pre=.15,post_=.35,sh=.10,seed=sd)
    return Z.line(y,lv,.12,back='fire',under=-16,dirt=-12,pre=.30,post_=.18,sh=.12,seed=sd)
def plan(P,dw=1.06,dd=1.08,sp=None):
    """(시각, 소리, 자막, 누구) 와 맞는 때. 무전은 말보다 조금 먼저 열린다"""
    sp=sp or {}; I=[]; Y={}; pre=lambda k: 0 if WHO[k]=='W' else .4 if k=='c6' else BR if k=='c5' else .3 if k[0]=='c' else .1
    for k in TXT: Y[k]=voice(k,part(k,P[k],dw,dd,sp.get(k,1.0)))
    t=2.6
    def put(k,at): I.append((at-pre(k),Y[k],TXT[k],WHO[k],k)); return at-pre(k)+len(Y[k])/R-(0 if WHO[k]=='W' else .05 if k[0] in 'ab' else .2)
    for k in ('a1','a2','a3'): t=put(k,t)-.03
    t=put('a4',max(t+.3,8.1)); t=max(t+.05,10.3)
    for k in ('a5','b1','b2','b3','b4','b5','b6'): t=put(k,t)-(.10 if k in('b3','b4') else .05)
    hit=t-.05; t=hit+1.75
    for k in ('c1','c2','c3','c4'): t=put(k,t)-.04
    t=put('c5',t+.55+BR); t=put('c6',t+1.15); t=max(t+1.9,hit+18.0)
    for k,g in (('d1',1.25),('d2',1.25),('d3',3.6),('d4',0)): t=put(k,t)+g
    return I,hit,t
def bed(hit):      # 두 번째 사격을 늘려서, 말이 끝나는 때에 음악이 끊기게 한다
    x=Z.M.dec('/home/claude/work/snd/bed4.webm'); K=hit-15.95; b=int(15.75*R); a=b-int(K*R); f=int(.12*R); w=np.linspace(0,1,f); q=x[a:b]; return np.concatenate([x[:b-f],x[b-f:b]*(1-w)+x[a-f:a]*w,q[:-f],q[-f:]*(1-w)+x[b-f:b]*w,x[b:]])
def build(tag,P,title='승호리, 덕수',name=None,**k):
    I,hit,end=plan(P,**k); q3=[t+len(z)/R for t,z,_,_,q in I if q=='d3'][0]; I.append((q3+.45,Z.seat(puff(CALMB,.30,(-20,-23,-22,-24)),-11,sh=0,roar=-60),'','W','br')); T0=2.1; T=end-T0+1.9; x=bed(hit); c5=[t for t,*_,q in I if q=='c5'][0]; d3=[t+len(z)/R for t,z,_,_,q in I if q=='d3'][0]; c4=[t+len(z)/R for t,z,_,_,q in I if q=='c4'][0]
    y,ev,(b,v)=Z.scene(x,[i[:4] for i in I],T,T0,boom=hit,hush=hit+.03,pads=[(6.5,hit+.1,55.0,-34,-22),(hit+2.4,hit+19,41.2,-35,-29),(hit+19.5,end+1.8,41.2,-36,-31)]); sf.write(f'/home/claude/work/ear/sample_{tag}.wav',y,R); K=[]
    for i,(at,d,s,w) in enumerate([e for e in ev if e[2]]): q=f'f{i:02d}'; book.T[q]=[w,s]; K.append((at,d,q))
    for i in range(len(K)-1):
        a,d,q=K[i]; n=K[i+1][0]
        if a+d+.12>n-.05: K[i]=(a,max(.3,n-.05-a-.13),q)
    json.dump(K,open(f'/home/claude/work/ear/sample_{tag}.json','w')); print(tag,'맞는 때',round(hit,2),'끝',round(end,2),[(q,round(t,2),round(len(z)/R,2)) for t,z,_,_,q in I])
    if name: os.chdir('/home/claude/work/ear'); vid.make(name,[(tag,title,'소리만 먼저 만든 시안')])
    return I,hit,end
MX1=dict(a1='g12',a2='g12',a3='g12',a4='g13',a5='g12',b1='f11',b2='g12',b3='f11',b4='g12',b5='g12',b6='w2/1_10_W',c1='f11',c2='f11',c3='f11',c4='g12',c5='g12',c6='g12',d1='g12',d2='g12',d3='g13',d4='f11')
W2=dict(a2='f12',a4='g16',a5='f17',b2='g16',b4='f16',b6='w1/1_10_W',c2='f11',c4='f12',d1='f17',d2='g17',d3='g13',d4='f17')
MX2=dict(W2,a1='f17',a3='f17',b1='f17',b3='g17',b5='g17',c1='g17',c3='g17',c5='g17',c6='f17')
MX3=dict(W2,a1='g16',a3='f16',b1='g16',b3='f16',b5='g16',c1='f16',c3='f16',c5='f16',c6='f16')
MX4=dict(W2,a1='g16',a3='f16',b1='f16',b3='f16',b5='g16',b6='w4/1_10_W',c1='f16',c3='f16',c5='f16',c6='f16',d1='g16',d2='g16',d4='g16')
G1={**{k:'g22' for k in TXT},'b4':'g23','d3':'g13'}
if __name__=='__main__':
    for n in sys.argv[1:]: build('m_'+n,globals()[n] if n in globals() else {k:n for k in TXT},**({'dd':1.0,'dw':1.04} if n in('G1','MX3','MX4','g16','g21','g22','g23','f21','f22') else {'dd':1.04,'dw':1.04}))

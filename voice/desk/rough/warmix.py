"""전쟁영화의 한 장면처럼 섞는다. 주인공은 조종석 안에서 가깝고 굵게, 상대는 무전으로, 맞는 순간은 몸에 울리게"""
import sys,json,numpy as np,soundfile as sf,os; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import scene_mix as M,post,ear
R=post.R; lin=post.lin; db=lambda y: float(20*np.log10(np.sqrt((y**2).mean())+1e-9))
sos=lambda f,k,n=2: M.butter(n,f,k,fs=R,output='sos'); filt=lambda y,f,k,n=2: M.sosfilt(sos(f,k,n),y)
def cut(path,segs,deep,r=24000):      # segs (시작, 끝, 뒤에 둘 틈, 빠르기, 크기 dB)
    x=ear.load(path,r).astype('f8'); out=np.zeros(0); f=int(.008*r)
    for a,b,gap,sp,g in segs:
        y=x[max(0,int((a-.015)*r)):int((b+.03)*r)].copy(); m=min(f,len(y)//4); y[:m]*=np.linspace(0,1,m); y[-m:]*=np.linspace(1,0,m); y=post.quick(post.deep(y,deep),sp)*lin(g)
        if gap<0: k=min(int(-gap*r),len(out),len(y)); out=np.concatenate([out[:len(out)-k],out[len(out)-k:]+y[:k],y[k:]])
        else: out=np.concatenate([out,y])
        if gap>0: out=np.concatenate([out,np.zeros(int(gap*r))])
    return out
def shake(y,k,seed=7):      # 떨리는 조종석에 앉은 몸. 엔진과 바람에 목소리의 크기와 높이가 잘게 흔들린다
    if not k: return y
    g=np.random.default_rng(seed); n=len(y); q=lambda a,b: (lambda z: z/z.std())(M.sosfiltfilt(sos([a,b],'bandpass',1),g.normal(size=n+R))[R//2:R//2+n]); t=np.arange(n,dtype='f8'); d=q(5,13)*.00022*k*R; y=np.interp(t+d-d.min(),t,y); return y*np.clip(1+.15*k*q(7,19)+.07*k*np.sin(2*np.pi*27*t/R),.25,1.7)
def body(y,flat=.15):
    y=post.edge(post.up(y),.03,.10); y=post.hp(y,62); y=y*lin(-20-post.loud(y)); return post.even(y,-20,flat,6)
def hero(y,lv=0,flat=.15):      # 주인공. 마스크 낀 소리를 줄이고, 가슴 울림과 쇳소리를 살린다
    y=body(y,flat); z=post.bell(y,150,.8,3.5); z=post.bell(z,400,1.1,-3); z=post.bell(z,2800,.9,2.5); d=int(R*.0042); e=z.copy(); e[d:]+=.16*z[:-d]; d=int(R*.0091); e[d:]+=.10*z[:-d]; z=post.press(e,-22,3.5,.5,.10); z=post.warm(z*lin(-11-post.loud(z)),1.9); z=post.lp(z,9000,2); z=post.ess(z); return post.finish(z,-16.5,.72)*lin(lv)
import fxlib as FX
PLANE={'t6':('e_p51','lo',.90),'mig':('e_mig15','hi',1.0),'f86':('e_f86','hi',1.0)}
def pit(n,kind,seed=3):      # 상대의 조종석. 무전이 열리면 말보다 먼저 들린다. run 도는 엔진, fire 불붙고 죽어 가는 엔진과 바람. 모두 게임에 있는 진짜 녹음이다
    g=np.random.default_rng(seed)
    if kind=='run': e=post.bpz(FX.loop('e_p51','hi',n,1.0,seed),90,3000,1); return e/e.std()
    if kind in PLANE: f,k,r=PLANE[kind]; e=post.bpz(FX.loop(f,k,n,r,seed),90,3400,1); return e/e.std()
    if kind=='desk': t=np.arange(n)/R; e=.5*np.sin(2*np.pi*120*t)+.25*np.sin(2*np.pi*240*t+1)+post.bpz(g.normal(size=n),200,1400,1)*.5; return e/e.std()*.25      # 지상 관제소. 웅 하는 기계와 방
    t=np.arange(n)/R; r=np.clip(.92-.05*t,.7,1)+.02*np.sin(2*np.pi*.7*t); y,a=FX.get('e_p51','lo'); i0,l=int(a[0]*R),int(a[1]*R); z=np.tile(y[i0:i0+l],int(n/l)+3); x=np.cumsum(r)+g.integers(0,l); m=x.astype(int); w=x-m; e=z[m]*(1-w)+z[m+1]*w; e/=e.std()
    k=np.ones(n); c=0      # 불이 꺼졌다 붙었다 하는 엔진
    while c<n: d=int(R*g.uniform(.03,.11)); k[c:c+d]=g.choice([.08,.25,1.7],p=[.38,.30,.32]); c+=d+int(R*g.uniform(.02,.14))
    k=M.sosfiltfilt(M.butter(1,45,fs=R,output='sos'),k); v=FX.loop('fx','wind',n,1.15,seed); v/=v.std(); q=(g.random(n)<34/R)*g.normal(size=n)*9; q=post.bp(q,1100,6000,1); q/=q.std()+1e-9; y=e*k*1.1+v*.75+q*.35
    for _ in range(max(0,int(n/R*1.1))): h=FX.shot('fx',f'tink{g.integers(1,4)}',g.uniform(.75,1.1)); o=int(g.integers(0,max(1,n-len(h)))); h=h[:n-o]; y[o:o+len(h)]+=h*g.uniform(1.5,4)
    return y/y.std()
def wire(y,lv=0,bad=0,flat=.15,seed=1,back='run',under=-19,pre=.10,post_=.10,snap=0,sh=0,fat=.8):      # 무전. 굵은 몸통은 남기고, 좁은 띠를 찌그러뜨려 겹친다
    y=shake(body(y,flat),sh,seed+2); c=post.bell(filt(post.lp(y,5200,2),110,'hp'),170,.9,3); z=filt(y,[330,3100],'bp'); z=post.press(z,-26,6,.6,.05); z=filt(post.warm(z*lin(-6-post.loud(z)),3.0),[300,3900],'bp',1); z=z*lin(post.loud(c)-post.loud(z)-4); y=post.press(c*fat+z,-22,3.2,.5,.08); y=y*lin(-17-post.loud(y)); g=np.random.default_rng(seed)
    a,b=int(pre*R),int((post_+snap)*R); y=np.concatenate([np.zeros(a),y,np.zeros(b)]); n=len(y); q=pit(n,back,seed+5); q=filt(post.warm(filt(q,[260,3300],'bp',1),1.6),[260,3600],'bp',1); q=q/q.std()*lin(-17+under); m=int(.03*R); q[:m]*=np.linspace(0,1,m); q[-m:]*=np.linspace(1,0,m); y=y+q
    if bad:
        e=np.ones(n); t=a+int(.25*R)
        while t<n-int(snap*R): d=int(R*g.uniform(.02,.06)); e[t:t+d]=g.uniform(.05,.3); t+=int(R*g.uniform(.3,.9)/bad)
        y=y*M.sosfiltfilt(M.butter(1,160,fs=R,output='sos'),e)
    h=post.bp(g.normal(size=n),600,4600,1); k=np.ones(n)
    if snap: u=np.arange(int(snap*R))/R/snap; k[-len(u):]=1+22*u**2.2; y[-len(u):]*=1-u
    y=y+h/h.std()*lin(-45+6*bad)*k
    def click(v): m=int(R*.05); q=post.bp(g.normal(size=m),700,3600,1); return q/q.std()*np.exp(-np.arange(m)/R/.013)*lin(-22)*v
    y=np.concatenate([click(1),y,click(1.5)]); return post.finish(y,-16.8,.70)*lin(lv)
def seat(y,lv=0,flat=.15,sh=.12,seed=1,roar=-26,sat=1.3,drv=-14,ref=.5,ratio=3.0,back='run'):      # 내 조종석. 말은 또렷하게 두고, 좁은 데의 울림과 엔진만 묻힌다
    y=shake(body(y,flat),sh,seed); z=post.bell(y,150,.8,2); z=post.bell(z,420,1.1,-2); z=post.bell(z,2800,.9,2.5); e=z.copy()
    for d,k in ((.0037,.20),(.0091,.13)): d=int(R*d); e[d:]+=k*ref*z[:-d]
    z=post.press(e,-22,ratio,.5,.10); z=post.warm(z*lin(drv-post.loud(z)),sat) if sat else z; z=post.lp(z,8500,2); z=z*lin(-16.5-post.loud(z))
    if roar>-50: q=pit(len(z),back,seed+9); m=int(.03*R); w=np.ones(len(z)); w[:m]=np.linspace(0,1,m); w[-m:]=np.linspace(1,0,m); z=z+post.bpz(q,110,1500,1)*lin(-16.5+roar)*w
    return post.finish(z,-16.5,.74)*lin(lv)
def line(y,lv=0,bad=0,flat=.15,seed=1,back='run',under=-22,pre=.10,post_=.10,snap=0,sh=.12,dirt=-9,sat=2.2,lo=130,hi=5200,clk=(1,1.5)):      # 무전. 또렷한 넓은 띠에, 찌그러진 좁은 띠를 dirt dB 로 겹친다
    y=shake(body(y,flat),sh,seed+2); c=post.bell(filt(post.lp(y,hi,2),lo,'hp'),180,.9,2); c=post.bell(c,1800,.9,2); c=post.bell(c,3000,1.0,2.5); c=c*lin(-20-post.loud(c)); z=filt(post.press(filt(y,[380,3200],'bp',1),-26,5,.6,.05),[320,4000],'bp',1); z=filt(post.warm(z*lin(-8-post.loud(z)),sat),[320,4200],'bp',1); z=z*lin(-20-post.loud(z)+dirt); y=post.press(c+z,-22,3,.5,.08); y=y*lin(-17-post.loud(y)); g=np.random.default_rng(seed)
    a,b=int(pre*R),int((post_+snap)*R); y=np.concatenate([np.zeros(a),y,np.zeros(b)]); n=len(y); q=pit(n,back,seed+5); q=filt(post.warm(filt(q,[220,3000],'bp',1),1.6),[220,3200],'bp',1); q=q/q.std()*lin(-17+under); m=int(.03*R); q[:m]*=np.linspace(0,1,m); q[-m:]*=np.linspace(1,0,m)
    k=np.ones(n); k[a+int(.05*R):n-b]=.5; k=M.sosfiltfilt(M.butter(1,6,fs=R,output='sos'),k); y=y+q*k*1.6      # 말하는 동안은 뒤의 소리가 눌린다
    if bad:
        e=np.ones(n); t=a+int(.25*R)
        while t<n-int(snap*R): d=int(R*g.uniform(.02,.045)); e[t:t+d]=g.uniform(.1,.35); t+=int(R*g.uniform(.4,1.0)/bad)
        y=y*M.sosfiltfilt(M.butter(1,160,fs=R,output='sos'),e)
    h=post.bp(g.normal(size=n),600,4600,1); k=np.ones(n)
    if snap: u=np.arange(int(snap*R))/R/snap; k[-len(u):]=1+22*u**2.2; y[-len(u):]*=1-u
    y=y+h/h.std()*lin(-46+5*bad)*k
    def click(v): m=int(R*.05); q=post.bp(g.normal(size=m),700,3600,1); return q/q.std()*np.exp(-np.arange(m)/R/.013)*lin(-22)*v
    y=np.concatenate([click(clk[0]),y,click(clk[1])]); return post.finish(y,-16.8,.72)*lin(lv)
def hit(seed=4,T=3.4):      # 맞는 순간. 폭발, 쇠가 찢기는 소리, 배로 오는 낮은 울림
    n=int(T*R); t=np.arange(n)/R; y=np.zeros(n)
    def add(h,at,v): i=int(at*R); h=h[:n-i]; y[i:i+len(h)]+=h*v
    add(FX.shot('fx','hit2',.8),0,.9); add(FX.shot('fx','boom2',.92),.012,1.0); add(FX.shot('fx2','rip',.85),.05,.75); add(FX.shot('fx','crash',.8),.16,.45); add(FX.shot('fx','tink2',.7),.22,.8); add(FX.shot('fx','tink1',.8),.41,.6); f=26+48*np.exp(-t/.11); y+=np.sin(2*np.pi*np.cumsum(f)/R)*np.exp(-t/.55)*.8; y=np.tanh(y*1.2); y*=np.minimum(1,(T-t)/.8); return y/np.abs(y).max()
def ring(T=6.0,f=4700): n=int(T*R); t=np.arange(n)/R; return (np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*1.012*t))*np.minimum(1,t/.15)*np.exp(-t/1.7)
def drone(T,f=55.0,seed=2):      # 밑에서 깔리는 긴장
    n=int(T*R); t=np.arange(n)/R; y=sum(((t*f*k*(1+d)+p)%1-.5)*a for k,d,a,p in ((1,0,1,0),(1,.004,.8,.3),(1.5,-.002,.5,.6),(2,.003,.35,.1))); y=filt(y,240,'lp',2)*(1+.25*np.sin(2*np.pi*.23*t)); return y/np.abs(y).max()
def scene(bed,items,T,t0,boom=None,hush=None,bedgain=-4.5,breaths=(),pads=()):
    x=M.dec(bed) if isinstance(bed,str) else bed; x=x[int(t0*R):int((t0+T)*R)].copy(); x=np.pad(x,(0,max(0,int(T*R)-len(x)))); N=len(x); v=np.zeros(N+R*8); fx=np.zeros(N+R*8); ev=[]
    if hush:      # 맞은 다음, 바깥 소리가 물속처럼 먹먹해진다
        i0=int((hush-t0)*R); lo=filt(x,420,'lp'); w=np.zeros(N); m=int(.9*R); w[i0:i0+m]=np.linspace(0,1,m)**.6; w[i0+m:]=1; x=x*(1-w)+lo*w*.62; q=ring(); fx[i0:i0+len(q)]+=q*lin(-37)
    if boom: y=hit(); i=int((boom-t0)*R); fx[i:i+len(y)]+=y*lin(-5.5)
    for a,b,f,lv0,lv1 in pads: y=drone(b-a,f); n=len(y); e=np.minimum(1,np.minimum(np.arange(n)/R/.8,(n-np.arange(n))/R/.6)); i=int((a-t0)*R); fx[i:i+n]+=y*e*lin(np.linspace(lv0,lv1,n))
    for at,z,sub,who in items:
        i=int((at-t0)*R); q=v[i:i+len(z)]; e=np.sqrt(filt(z**2,9,'lp',1).clip(0)); q*=1-.35*np.clip(e/.06,0,1); q+=z; ev.append((at-t0,len(z)/R,sub,who))
    for at,d,rate,amp in breaths: i=int((at-t0)*R); b=M.breath(d,rate,amp); fx[i:i+len(b)]+=b
    v=v[:N]; fx=fx[:N]; e=np.sqrt(filt(v**2,9,'lp',1).clip(0)); k=np.clip(e/.05,0,1); mid=M.sosfiltfilt(sos([260,4200],'band'),x); b=((x-mid)*(1-.30*k)+mid*(1-.66*k))*lin(bedgain); y=b+v+fx*(1-.25*k); p=np.abs(y).max(); return post.limit(y/p*1.35,.92),ev,(b,v)
if __name__=='__main__': y=hit(); sf.write('/tmp/hit.wav',y*.8,R); print('ok',len(y)/R)

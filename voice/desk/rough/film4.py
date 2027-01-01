"""승호리 절정을 영화처럼. 통째로 연기한 테이크에서 낱말 덩어리를 골라, 몰아치고 겹치고 뚝 끊기게 자른다"""
import sys,json,numpy as np,soundfile as sf,os; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import scene_mix as M,post,ear,vid,book
V='/home/claude/work/vox/voice/duet/'; R=post.R; lin=post.lin
def edit(p,segs,deep,r=24000):      # segs (시작, 끝, 뒤에 둘 틈, 빠르기, 크기 dB)
    x=ear.load(V+p+'.flac',r).astype('f8'); out=np.zeros(0); f=int(.008*r)
    for a,b,gap,sp,g in segs:
        y=x[max(0,int((a-.015)*r)):int((b+.02)*r)].copy(); m=min(f,len(y)//4); y[:m]*=np.linspace(0,1,m); y[-m:]*=np.linspace(1,0,m); y=post.quick(post.deep(y,deep),sp)*lin(g)
        if gap<0: k=int(-gap*r); k=min(k,len(out),len(y)); out=np.concatenate([out[:len(out)-k],out[len(out)-k:]+y[:k],y[k:]])
        else: out=np.concatenate([out,y])
        out=np.concatenate([out,np.zeros(int(max(0,gap)*r))]) if gap>0 else out
    return out
def fade(y,t,r=24000): n=int(t*r); y=y.copy(); y[-n:]*=np.linspace(1,0,n)**1.3; return y
def say(y,who,lv,bad=0,flat=.2):
    if who=='W': z=post.mask(y,'merlin',0,flat=flat)
    else:
        z=post.radio(y,'merlin',0,far=.3+.5*bad,flat=flat)
        if bad:
            g=np.random.default_rng(len(z)); n=len(z); e=np.ones(n); t=int(.2*R)
            while t<n: d=int(R*g.uniform(.02,.06)); e[t:t+d]=g.uniform(.05,.3); t+=int(R*g.uniform(.25,.8)/bad)
            e=M.sosfiltfilt(M.butter(1,160,fs=R,output='sos'),e); h=post.bp(g.normal(size=n),900,4200,1); z=z*e+h/h.std()*lin(-31+8*bad)
    return z*lin(lv)
D_,W_=1.08,1.05
L=[ # 시각, 누가, 자막, 소리
(2.55,'D','원호야! 뒤, 뒤! 야! 뒤에 붙었어, 뒤!',lambda:say(edit('d1/3_00_D',[(.03,.55,.05,1.1,0),(1.21,1.44,.02,1.1,0),(2.03,2.27,.03,1.1,1),(2.82,3.03,.03,1.05,1),(3.55,4.52,0,1.15,1)],D_),'D',-1)),
(7.75,'W','으아! 쏘, 쏜다! 야! 날개, 날개!',lambda:say(edit('d4/0_02_W',[(.23,.69,0,1.15,-1),(1.01,1.41,0,1.2,0),(1.74,2.59,.07,1.15,1),(3.09,3.47,.02,1.1,0),(4.01,4.58,0,1.2,0),(5.13,5.88,0,1.05,1)],W_),'W',0)),
(9.35,'D','꺾어! 꺾어! 꺾어! 꺾으라고!',lambda:say(edit('d1/2_03_D',[(.03,.58,0,1.25,0),(1.01,1.52,-.02,1.35,0),(1.94,2.45,.06,1.35,0),(2.87,3.56,0,1.05,2)],D_),'D',-1)),
(11.0,'W','덕수야!',lambda:say(edit('d4/0_05_W',[(.25,1.52,0,1.05,0)],W_),'W',1.5)),
(12.15,'D','간다, 간다간다간다!',lambda:say(edit('d1/3_06_D',[(.03,.48,.05,1.1,0),(.79,1.24,-.01,1.3,0),(1.49,1.93,-.02,1.4,0),(2.16,2.61,-.02,1.4,1)],D_),'D',-1)),
(13.55,'D','그대로 가! 속도 줄이지 마!',lambda:say(edit('d2/1_07_D',[(.03,.62,.10,1.08,0),(.86,1.97,0,1.15,1)],D_),'D',0)),
(15.05,'W','어, 너, 설마. 미친!',lambda:say(edit('d4/0_08_W',[(.26,.48,.16,1.0,-5),(1.0,1.15,.05,1.0,-3),(1.44,1.97,.03,1.1,-1),(2.47,2.96,0,1.0,2)],W_),'W',-1)),
(16.1,'D','와라, 이 새끼야!',lambda:say(edit('d2/0_09_D',[(.03,1.71,0,1.15,0)],D_),'D',0)),
(16.95,'W','야! 비켜, 비켜, 비켜! 야! 저리 가! 비켜!',lambda:say(edit('d3/0_10_W',[(.22,.81,.04,1.15,0),(1.21,2.04,-.02,1.3,0),(2.29,2.96,-.02,1.3,0),(3.14,3.68,.03,1.2,1),(4.26,4.77,0,1.15,1),(5.17,5.88,.02,1.15,1),(6.27,6.88,0,1.0,2)],W_),'W',1)),
(19.35,'D','안 비켜, 이 새끼야!',lambda:say(edit('d2/2_11_D',[(.03,1.42,0,1.0,0)],D_),'D',1)),
(20.35,'W','덕수야아아!',lambda:say(fade(edit('d2/3_05_W',[(.27,3.85,0,1.0,0)],W_),.5),'W',2.5)),
(26.1,'D','허, 미친. 진짜 맞았네.',lambda:say(edit('d1/2_13_D',[(.03,.45,.45,1.0,-2),(1.06,1.73,.55,1.0,0),(2.4,3.57,0,.98,-1)],D_),'D',-4.5,.4)),
(30.0,'D','야, 이거, 안 움직이네. 친구야.',lambda:say(edit('d1/2_14_D',[(.03,1.04,.7,1.0,0),(1.59,2.56,.75,.98,-2),(3.07,3.68,0,.95,-3)],D_),'D',-5,.55)),
(33.9,'W','안 돼! 뛰어! 덕수야! 제발, 제발!',lambda:say(fade(edit('d1/1_15_W',[(.25,.8,.03,1.1,0),(1.25,1.76,.05,1.1,1),(2.11,2.73,.30,1.1,1),(3.17,3.89,.05,1.1,0),(4.21,4.98,.0,1.0,2),(5.48,6.9,0,1.0,1)],W_),.7),'W',1.5)),
(40.2,'D','씨, 안, 열려.',lambda:say(edit('d2/2_16_D',[(.03,.59,.5,1.0,-2),(1.04,1.34,.6,1.0,-1),(2.09,2.63,0,.95,-2)],D_),'D',-5,.9)),
(45.2,'W','덕수야. 덕수야. 덕수.',lambda:say(edit('d1/1_17_W',[(.24,1.15,1.5,1.0,0),(1.97,2.85,1.9,1.0,-4),(3.66,4.49,0,1.0,-9)],W_),'W',-3))]
BED=-4.5; SNR=[]
def mix2(x,items,T,t0,breaths):
    # 말이 나올 때 바탕 소리에서 말소리 높이만 깊게 비키고, 엔진의 낮은 울림은 덜 비킨다
    x=x[int(t0*R):int((t0+T)*R)].copy(); x=np.pad(x,(0,max(0,int(T*R)-len(x)))); v=np.zeros(len(x)+R*6); w=np.zeros(len(x)+R*6); ev=[]
    for at,z,sub,who in items:
        i=int((at-t0)*R); q=v[i:i+len(z)]; e=np.sqrt(M.sosfilt(M.butter(1,9,fs=R,output='sos'),z**2).clip(0)); q*=1-.35*np.clip(e/.06,0,1); q+=z; ev.append((at-t0,len(z)/R,sub,who))
    for at,d,rate,amp in breaths: i=int((at-t0)*R); b=M.breath(d,rate,amp); w[i:i+len(b)]+=b
    v=v[:len(x)]; w=w[:len(x)]; e=np.sqrt(M.sosfilt(M.butter(1,9,fs=R,output='sos'),v**2).clip(0)); k=np.clip(e/.05,0,1)
    mid=M.sosfiltfilt(M.butter(2,[260,4200],btype='band',fs=R,output='sos'),x); y=((x-mid)*(1-.34*k)+mid*(1-.66*k))*lin(BED)+v+w*(1-k); SNR.append((((x-mid)*(1-.34*k)+mid*(1-.66*k))*lin(BED),v)); p=np.abs(y).max(); return post.limit(y/p*1.35,.92),ev
if __name__=='__main__':
    bed='/home/claude/work/snd/bed4.webm'; x=M.dec(bed); I=[]
    for t,w,s,f in L: z=f(); I.append((t,z,s,w)); print(t,round(len(z)/R,2),w,s)
    # 총소리가 나는 두 번째 사격을 말의 박자에 맞추려고, 음악이 끊긴 뒤를 조금 늘인다
    a=int(17.3*R); k=int(3.2*R); q=x[a-k:a].copy()*np.linspace(.5,.9,k); x=np.concatenate([x[:a],q,x[a:]]); T=53.0
    # 이름을 부른 다음, 세상이 먹먹해진다
    i0=int(22.6*R); lo=M.sosfilt(M.butter(2,520,fs=R,output='sos'),x); w=np.zeros(len(x)); m=int(1.3*R); w[i0:i0+m]=np.linspace(0,1,m)**.7; w[i0+m:]=1; x=x*(1-w)+lo*w*.62
    y,ev=mix2(x,I,T-2.2,2.2,[(4.9,2.9,1.25,.020),(23.9,2.4,.9,.012),(27.9,2.2,.85,.012),(42.5,2.8,.75,.012),(50.2,2.6,.7,.010)]); sf.write('/home/claude/work/ear/sample_f4.wav',y,R); K=[]
    for i,(at,d,s,w) in enumerate(ev): k=f'f{i:02d}'; book.T[k]=[w,s]; K.append((at,d,k))
    for i in range(len(K)-1):      # 겹칠 때는 새 말의 자막으로 넘어간다
        a,d,k=K[i]; n=K[i+1][0]
        if a+d+.12>n-.05: K[i]=(a,max(.3,n-.05-a-.13),k)
    json.dump(K,open('/home/claude/work/ear/sample_f4.json','w')); os.chdir('/home/claude/work/ear'); vid.make('/home/claude/work/out/승호리 영화처럼.mp4',[('f4','승호리, 덕수','소리만 먼저 만든 시안')]); print('끝')

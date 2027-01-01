"""견본. 같은 장면을 세 가지 목소리로. 소리와 자막이 있는 mp4"""
import sys,json,subprocess,numpy as np,soundfile as sf
sys.path.insert(0,'/home/claude/work/ear'); from demo import load; import dress,post,book
from scipy.signal import resample_poly
R=post.R; LV='/home/claude/work/vox/voice/live/'
def game(k): return resample_poly(load(f'/home/claude/work/ear/game/{k}.wav'),4,3)
def new(pre): C=json.load(open(f'/home/claude/work/ear/choose_{pre}.json')); return lambda k: dress.dress(k,load(LV+C[k][0][1]))
def wav(p): x,r=sf.read(p); return x
SC=[('b43',.5),('b46',.45),('gap',1.0),('r415',.25),('r416',.35),('r417',.25),('r418',.2),('r419',.35),('r420',.3),('r421',1.1),('gap',.8),('n41',.9)]
def build(src):
    out=[]; t=.4; ev=[]; fight=[0,0]
    for k,g in SC:
        if k=='gap':
            if not fight[0]: fight[0]=t+.1
            else: fight[1]=t
            t+=g; continue
        y=src(k); ev.append((t,len(y)/R,k,y)); t+=len(y)/R+g
    n=int((t+.6)*R); v=np.zeros(n); 
    for a,_,k,y in ev: i=int(a*R); v[i:i+len(y)]+=y
    # 말하는 동안 바깥 소리를 낮춘다(게임과 같은 비율)
    on=np.zeros(n); 
    for a,d,_,_ in ev: on[int(a*R):int((a+d)*R)]=1
    b=np.zeros(n); e=0; h=on[::320]; q=np.empty(len(h))
    for i,x in enumerate(h): e+=(x-e)*(.18 if x>e else .035); q[i]=e
    duck=np.interp(np.arange(n),np.arange(len(q))*320,q); s=wav('/tmp/mx2_sfx.wav'); m=wav('/tmp/mx2_music.wav'); a,z=int(fight[0]*R),int(fight[1]*R); L=z-a; o=int(8*R)
    env=np.ones(L); f=int(.5*R); env[:f]*=np.linspace(0,1,f); g=int(1.6*R); env[-g:]*=np.linspace(1,0,g)**1.5; bg=np.zeros(n); bg[a:z]+=s[o:o+L]*env*.36*(1-.58*duck[a:z])+m[o:o+L]*env*.30*(1-.5*duck[a:z]); room=post.lp(np.random.default_rng(3).normal(size=n),320,1); bg+=room/room.std()*.0012
    mix=v*1.0+bg; mix=np.tanh(mix*1.15)/1.15; return post.limit(mix,.9),ev
if __name__=='__main__':
    for name,src in (('1',game),('2',new('sa')),('3',new('sb'))):
        y,ev=build(src); sf.write(f'/home/claude/work/ear/sample_{name}.wav',y,R); json.dump([(a,d,k) for a,d,k,_ in ev],open(f'/home/claude/work/ear/sample_{name}.json','w')); print(name,round(len(y)/R,1),'초',[(k,round(d,1)) for _,d,k,_ in ev])

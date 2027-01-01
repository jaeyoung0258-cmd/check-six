"""게임에 들어 있는 진짜 녹음(엔진, 바람, 총알 맞는 소리, 폭발)을 꺼내 쓴다"""
import re,subprocess,os,numpy as np
G='/home/claude/check-six/'; R=32000; S=open(G+'sndtab.js',encoding='utf8').read(); C={}
def get(f,k):
    if (f,k) in C: return C[f,k]
    m=re.search(r"\b"+f+r": \{(.*?)\}",S,re.S); q=re.search(r"\b"+k+r": \[([^\]]+)\]",m.group(1)); a=[float(x) for x in q.group(1).split(',')]; raw=open(f'{G}snd/{f}.mp3','rb').read()[int(a[0]):int(a[0]+a[1])]
    y=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','mp3','-i','pipe:0','-ac','1','-ar',str(R),'-f','f32le','-'],input=raw,capture_output=True).stdout,'f4').astype('f8'); C[f,k]=(y,a[2:]); return C[f,k]
def loop(f,k,n,rate=1.0,seed=0):
    y,a=get(f,k); i,l=int(a[0]*R),int(a[1]*R); z=y[i:i+l]; m=int(n*rate)+l; x=np.tile(z,m//len(z)+2); o=np.random.default_rng(seed).integers(0,len(z)); t=o+np.arange(n)*rate; j=t.astype(int); w=t-j; return x[j]*(1-w)+x[j+1]*w
def shot(f,k,rate=1.0): y,_=get(f,k); t=np.arange(0,len(y)-2,rate); j=t.astype(int); w=t-j; return y[j]*(1-w)+y[j+1]*w
if __name__=='__main__':
    for f,k in (('fx','boom1'),('fx','boom2'),('fx','boom3'),('fx','crash'),('fx','hit1'),('fx','tink1'),('fx','tink2'),('fx','wind'),('fx2','rip'),('fx2','roar'),('fx2','dive'),('e_p51','lo'),('e_p51','hi')):
        y,a=get(f,k); P=np.abs(np.fft.rfft(y))**2; fr=np.fft.rfftfreq(len(y),1/R); c=(P*fr).sum()/P.sum(); e=np.sqrt((y[:len(y)//1600*1600].reshape(-1,1600)**2).mean(1)); print(f,k,round(len(y)/R,2),'초 꼭대기',round(np.abs(y).max(),2),'무게중심',round(c),'Hz', [round(float(20*np.log10(v+1e-6))) for v in e[:20]],a)

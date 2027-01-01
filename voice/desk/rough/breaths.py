"""녹음들 사이에 들어 있는 진짜 숨소리를 찾는다"""
import sys,glob,json,numpy as np; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import ear,parselmouth; R=24000
from concurrent.futures import ProcessPoolExecutor
def scan(p):
    x=ear.load(p,R).astype('f8'); m=240; e=np.sqrt((x[:len(x)//m*m].reshape(-1,m)**2).mean(1)+1e-12); top=np.percentile(e,97); on=(e>top*.012); i=np.where(on)[0]; G=np.split(i,np.where(np.diff(i)>6)[0]+1); out=[]
    for g in G:
        a,b=g[0]*.01,(g[-1]+1)*.01
        if not .28<b-a<1.6: continue
        y=x[int(a*R):int(b*R)]; q=parselmouth.Sound(y,R).to_pitch_ac(time_step=.01,pitch_floor=60,pitch_ceiling=450,voicing_threshold=.55).selected_array['frequency']; v=float((q>0).mean())
        if v>.12: continue
        P=np.abs(np.fft.rfft(y))**2; f=np.fft.rfftfreq(len(y),1/R); c=float((P*f).sum()/P.sum()); l=float(20*np.log10(np.sqrt((y**2).mean())/top)); 
        if c<350 or c>4200 or l<-34: continue
        h=ear.hear(ear.load(p,16000).astype('f4')[int(max(0,a-.02)*16000):int((b+.02)*16000)])
        if len(h.replace(' ','').strip('.?!,'))>1: continue
        out.append((p.split('voice/')[-1],round(a,2),round(b,2),round(l),round(c),round(v,2),h))
    return out
if __name__=='__main__':
    L=sorted(glob.glob('/home/claude/work/vox/voice/talk/*.flac'))+sorted(glob.glob('/home/claude/work/vox/voice/duet/*/*.flac')); L=[p for p in L if 'b12' not in p]
    with ProcessPoolExecutor(2) as x: R_=[q for r in x.map(scan,L,chunksize=8) for q in r]
    json.dump(R_,open('breaths.json','w'),ensure_ascii=False); print(len(L),len(R_))
    for q in sorted(R_,key=lambda q:-q[3])[:60]: print(*q)

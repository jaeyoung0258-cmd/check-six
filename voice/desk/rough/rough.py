"""걸걸한 정도와 국어책 읽는 정도를 잰다. 잡음 섞임(hnr 낮을수록 걸걸), cpps(낮을수록 쉰 소리), jitter/shimmer, 글자 사이 간격이 고른 정도(iv 낮을수록 또박또박)"""
import sys,json,re,numpy as np,parselmouth; sys.path.insert(0,'/home/claude/work/ear'); import ear
from parselmouth.praat import call
def grit(p):
    x=ear.load(p,24000); d={'len':round(len(x)/24000,2)}
    if len(x)<6000: return d
    s=parselmouth.Sound(x.astype('f8'),24000); pt=s.to_pitch_ac(time_step=.01,pitch_floor=55,pitch_ceiling=450); f=pt.selected_array['frequency']; v=f[f>0]
    if len(v)>10:
        d['f0']=round(float(np.median(v))); h=s.to_harmonicity_cc(time_step=.01,minimum_pitch=60).values[0]; h=h[h>-100]; d['hnr']=round(float(np.median(h)),1) if len(h) else None
        try: pp=call(s,'To PointProcess (periodic, cc)',55,450); d['jit']=round(100*call(pp,'Get jitter (local)',0,0,.0001,.02,1.3),2); d['shim']=round(100*call([s,pp],'Get shimmer (local)',0,0,.0001,.02,1.3,1.6),1)
        except Exception: pass
        try: c=call(s,'To PowerCepstrogram',60,.002,5000,50); d['cpps']=round(call(c,'Get CPPS','yes',.02,.0005,60,330,.05,'parabolic',.001,.05,'Straight','Robust'),1)
        except Exception as e: d['cpps']=None
    st=ear.R.create_stream(); y=ear.load(p,16000); st.accept_waveform(16000,np.concatenate([np.zeros(4800,'f4'),y,np.zeros(8000,'f4')])); ear.R.decode_stream(st); d['heard']=st.result.text.strip(); t=np.array(st.result.timestamps)
    if len(t)>4: q=np.diff(t); q=q[(q>.02)&(q<.6)]; d['iv']=round(float(np.std(np.log(np.maximum(q,.04)))),2) if len(q)>3 else None
    n=int(240); e=np.sqrt((x[:len(x)//n*n].reshape(-1,n)**2).mean(1)+1e-12); on=e>np.percentile(e,95)*.06; d['rate']=round(float(len(re.sub('[^가-힣]','',d['heard']))/max(.1,on.sum()*.01)),1)
    P=np.abs(np.fft.rfft(x*np.hanning(len(x))))**2; fr=np.fft.rfftfreq(len(x),1/24000); g=lambda a,b: P[(fr>=a)&(fr<b)].sum()+1e-12; d['eff']=round(float(10*np.log10(g(1000,4000)/g(100,700))),1)
    return d
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    o=sys.argv[1]; F=[p for a in sys.argv[2:] for p in sorted(__import__('glob').glob(a))]
    with ProcessPoolExecutor(2) as x: R=dict(zip(['/'.join(p.split('/')[-2:]) for p in F],x.map(grit,F,chunksize=4)))
    json.dump(R,open(f'/home/claude/work/rough/{o}.json','w'),ensure_ascii=False,indent=0); print(len(R),'개')

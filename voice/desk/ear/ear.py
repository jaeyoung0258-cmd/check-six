"""녹음 하나를 재는 귀. 받아쓰기, 높낮이, 빠르기, 잡음, 대역, DNSMOS"""
import sys, re, glob, subprocess, json, numpy as np, warnings
warnings.filterwarnings('ignore')
import sherpa_onnx, parselmouth
from speechmos import dnsmos
D=glob.glob('/home/claude/work/asr/ko/*/')[0]; f=lambda k: [p for p in sorted(glob.glob(D+k+'*.onnx')) if 'int8' in p][0]
R=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f('encoder'),decoder=f('decoder'),joiner=f('joiner'),tokens=D+'tokens.txt',num_threads=2,sample_rate=16000,feature_dim=80,decoding_method='greedy_search')
N=str.maketrans('0123456789','공일이삼사오육칠팔구'); clean=lambda s: re.sub(r'[^가-힣]','',s)
NUM={'1944':'천구백사십사','1949':'천구백사십구','1948':'천구백사십팔','1951':'천구백오십일','38':'삼십팔','12':'십이','15':'십오','1':'일','3':'삼','5':'오','8':'팔','07':'칠','10':'십'}
def script(s): return clean(re.sub(r'\d+',lambda m: NUM.get(m[0],m[0].translate(N)),s))
def jamo(c): k=ord(c)-0xAC00; return (k//588,k//28%21,k%28)
def cost(a,b):
    if a==b: return 0
    p,q=jamo(a),jamo(b); return 1-sum(u==v for u,v in zip(p,q))/3*.7
def match(want,got):
    a,b=script(want),clean(got); M=np.zeros((len(a)+1,len(b)+1)); M[:,0]=np.arange(len(a)+1); M[0]=np.arange(len(b)+1)
    for i in range(1,len(a)+1):
        for j in range(1,len(b)+1): M[i,j]=min(M[i-1,j-1]+cost(a[i-1],b[j-1]),M[i-1,j]+1,M[i,j-1]+1)
    return 1-M[-1,-1]/max(1,len(a))
def load(p,sr):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,'f4').copy()
def hear(x16):
    s=R.create_stream(); s.accept_waveform(16000,np.concatenate([np.zeros(4800,'f4'),x16,np.zeros(8000,'f4')]).astype('f4')); R.decode_stream(s); return s.result.text.strip()
def measure(p,want=None):
    r=int(subprocess.run(['ffprobe','-v','error','-show_entries','stream=sample_rate','-of','csv=p=0',p],capture_output=True,text=True).stdout.strip() or 24000)
    x=load(p,r); x16=load(p,16000)
    if len(x)<r*.2: return {'len':len(x)/r}
    d={'len':round(len(x)/r,2)}; d['heard']=hear(x16); 
    if want: d['ok']=round(match(want,d['heard']),2)
    n=int(r*.01); e=np.sqrt((x[:len(x)//n*n].reshape(-1,n)**2).mean(1)+1e-12); top=np.percentile(e,95); on=e>top*.06; d['talk']=round(on.sum()*.01,2)
    if want: d['rate']=round(len(script(want))/max(.1,on.sum()*.01),1)
    db=20*np.log10(e); d['floor']=round(float(np.percentile(db,3)-20*np.log10(top)),1); d['peak']=round(float(np.abs(x).max()),2); d['lufs~']=round(float(20*np.log10(np.sqrt((x**2).mean())+1e-9)),1)
    d['dyn']=round(float(np.std(db[on])),1)
    s=parselmouth.Sound(x.astype('f8'),r); pt=s.to_pitch_ac(time_step=.01,pitch_floor=60,pitch_ceiling=500); f0=pt.selected_array['frequency']; v=f0[f0>0]
    if len(v)>10: st=12*np.log2(v/np.median(v)); d['f0']=round(float(np.median(v))); d['f0sd']=round(float(np.std(st)),1); d['f0rng']=round(float(np.percentile(st,95)-np.percentile(st,5)),1)
    P=lambda a,b: F0[(fr0>=a)&(fr0<b)].sum()+1e-12
    w=x[:len(on)*n][np.repeat(on,n)] if on.any() else x; F0=np.abs(np.fft.rfft(w*np.hanning(len(w))))**2; fr0=np.fft.rfftfreq(len(w),1/r); d['eff']=round(float(10*np.log10(P(1000,4000)/P(100,700))),1)
    h=s.to_harmonicity_cc(time_step=.01,minimum_pitch=75).values[0]; h=h[h>-100]; d['hnr']=round(float(np.median(h)),1) if len(h) else None
    F=np.abs(np.fft.rfft(x*np.hanning(len(x))))**2; c=np.cumsum(F)/F.sum(); fr=np.fft.rfftfreq(len(x),1/r); d['bw99']=int(fr[np.searchsorted(c,.99)]); d['bw999']=int(fr[np.searchsorted(c,.9995)])
    y=x16/max(1e-6,np.abs(x16).max())*.7
    if len(y)<16000*9: y=np.tile(y,int(np.ceil(16000*9/len(y))))
    try: m=dnsmos.run(y.astype('f4'),sr=16000); d['ovrl']=round(float(m['ovrl_mos']),2); d['sig']=round(float(m['sig_mos']),2); d['bak']=round(float(m['bak_mos']),2); d['p808']=round(float(m['p808_mos']),2)
    except Exception as ex: d['mos']=str(ex)[:60]
    return d
if __name__=='__main__':
    src=open('/home/claude/check-six/lines.js',encoding='utf8').read(); T={k:v.split('|',1)[1] for k,v in re.findall(r"(\w+): '((?:[^'\\]|\\.)*\|(?:[^'\\]|\\.)*)'",src)}; T.update({'c1':'5월에 어머니 편지가 왔다. 코 빨간 비행기가, 겨울부터 안 온다고 하셨다.','c2':'속도를 버리지 마라. 이것만 지켜라. 넷이 나가서, 넷이 돌아온다.','c3':'원호야, 뒤에 빨간 코다!'})
    for p in sys.argv[1:]:
        k=re.split(r'[_.]',p.split('/')[-1])[0]; print('/'.join(p.split('/')[-2:])[-60:], json.dumps(measure(p,T.get(k)),ensure_ascii=False))

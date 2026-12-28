"""마음에 든 목소리 하나를 정해서 여러 대사를 같은 사람이 말하게 한다. 기준이 되는 소리도 만든 것이다. 실제 사람 목소리는 쓰지 않는다
  python keep.py <몇 번째> <모두 몇 조각>   cast.json 을 읽어 out/cast/<이름>.opus 로"""
import json,os,subprocess,sys,time
import numpy as np, soundfile as sf, torch
PART,ALL=int(sys.argv[1]),int(sys.argv[2]); H=os.path.dirname(os.path.abspath(__file__)); P=json.load(open(H+'/cast.json',encoding='utf8')); OUT=f'{H}/out/cast'; os.makedirs(OUT,exist_ok=True); torch.set_num_threads(os.cpu_count())
J=[(f"{c['id']}_{n}_{k+1}",c,n,t,k) for c in P for n,t in c['say'].items() for k in range(c.get('times',2))]; J=[j for i,j in enumerate(J) if i%ALL==PART and not os.path.exists(f'{OUT}/{j[0]}.opus')]; J.sort(key=lambda j:(j[1]['how'],j[1]['id']))
from qwen_tts import Qwen3TTSModel
M=None; now=None; pr={}; t0=time.time()
def wav(f): subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f,'-ac','1','-ar','24000','/tmp/ref.wav'],check=True); return sf.read('/tmp/ref.wav',dtype='float32')
for name,c,n,t,k in J:
    if now!=c['how']: M=None; M=Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-'+{'clone':'Base','custom':'CustomVoice'}[c['how']],device_map='cpu',dtype=torch.float32); now=c['how']; print('읽어 들임',now,round(time.time()-t0),flush=True)
    s=time.time(); torch.manual_seed(500+k*7); np.random.seed(k); lim=int(12.5*(2.5+len(t)*.36))
    try:
        if c['how']=='clone':
            if c['id'] not in pr: pr[c['id']]=M.create_voice_clone_prompt(ref_audio=wav(f"{H}/{c['ref']}"),ref_text=c['text'])
            w,sr=M.generate_voice_clone(text=t,language='Korean',voice_clone_prompt=pr[c['id']],max_new_tokens=lim)
        else: w,sr=M.generate_custom_voice(text=t,language='Korean',speaker=c['speaker'],instruct=c['as'],max_new_tokens=lim)
        w=np.asarray(w[0],dtype=np.float32).squeeze(); sf.write('/tmp/a.wav',w,sr); subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/a.wav','-ac','1','-c:a','libopus','-b:a','112k',f'{OUT}/{name}.opus'],check=True); print(name,round(len(w)/sr,1),'초 소리',round(time.time()-s),'초 걸림',flush=True)
    except Exception as e: print(name,'ERR',repr(e)[:300],flush=True)

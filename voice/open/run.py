"""공개된 음성 모델 두 가지로 목소리를 만들어 본다. 목소리는 글로 설명해서 새로 만들고, 실제 사람 목소리를 본뜨지 않는다
  python run.py <qwen|vox> <몇 번째> <모두 몇 조각>    plan.json 을 읽어 out/<엔진>/<이름>.opus 로 남긴다"""
import json,os,subprocess,sys,time
import numpy as np, soundfile as sf, torch
E,PART,ALL=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); H=os.path.dirname(os.path.abspath(__file__)); P=json.load(open(H+'/plan.json',encoding='utf8')); OUT=f'{H}/out/{E}'; os.makedirs(OUT,exist_ok=True)
J=[]
for c in P['cast']:
    for d,desc in c['voice'].items():
        for s,t in c['say'].items():
            for k in range(c.get('times',2)): J.append((f"{c['who']}_{d}_{s}_{k+1}",desc,t,k+1))
J=[j for i,j in enumerate(J) if i%ALL==PART and not os.path.exists(f'{OUT}/{j[0]}.opus')]; print(E,len(J),'개',flush=True); t0=time.time(); torch.set_num_threads(os.cpu_count())
if E=='qwen':
    from qwen_tts import Qwen3TTSModel
    M=Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign',device_map='cpu',dtype=torch.float32)
    def say(desc,text):
        w,sr=M.generate_voice_design(text=text,instruct=desc,language='Korean',max_new_tokens=int(12.5*(3+len(text)*.33))); return w[0],sr
else:
    from voxcpm import VoxCPM
    M=VoxCPM.from_pretrained('openbmb/VoxCPM2',load_denoiser=False,optimize=False,device='cpu')
    def say(desc,text): return M.generate(text=f'({desc}){text}',cfg_value=2.0,inference_timesteps=10),M.tts_model.sample_rate
print('읽어 들임',round(time.time()-t0),'초',flush=True)
for n,desc,text,seed in J:
    t=time.time(); torch.manual_seed(1000+seed); np.random.seed(seed)
    try:
        w,sr=say(desc,text); w=np.asarray(w,dtype=np.float32).squeeze(); sf.write('/tmp/a.wav',w,sr); subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/a.wav','-ac','1','-c:a','libopus','-b:a','112k',f'{OUT}/{n}.opus'],check=True); print(n,round(len(w)/sr,1),'초 소리',round(time.time()-t),'초 걸림',flush=True)
    except Exception as e: print(n,'ERR',repr(e)[:400],flush=True)
    if time.time()-t0>60*float(os.environ.get('LIMIT','50')): print('시간이 다 됐다'); break

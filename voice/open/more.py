"""앞에서 고른 목소리로 다른 대사를 만든다. 고른 목소리도 글로 설명해서 새로 만든 것이고, 실제 사람을 본뜬 것이 아니다
  go   앞 대사에 이어서 말한다. 그때의 기세가 그대로 간다
  글   목소리만 빌리고 말투는 글로 정한다"""
import json,os,subprocess,sys,time
import numpy as np, soundfile as sf, torch
H=os.path.dirname(os.path.abspath(__file__)); P=json.load(open(H+'/more.json',encoding='utf8')); i,n=int(sys.argv[1]),P['parts']; O=H+'/out/more'; os.makedirs(O,exist_ok=True); torch.set_num_threads(os.cpu_count()); t0=time.time()
J=[(r,k,how,t,s) for s in range(1,P['times']+1) for r,k,how,t in P['lines']]; J=[j for q,j in enumerate(J) if q%n==i and not os.path.exists(f'{O}/{j[0]}_{j[1]}_{j[4]}.opus')]
R={}
for r in P['refs']: R[r]=f'/tmp/{r}.wav'; subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'{H}/ref/{r}.opus','-ar','48000','-ac','1',R[r]],check=True)
from voxcpm import VoxCPM
M=VoxCPM.from_pretrained('openbmb/VoxCPM2',load_denoiser=False,optimize=False,device='cpu'); print('읽어 들임',round(time.time()-t0),'초',flush=True)
for r,k,how,t,s in J:
    a=time.time(); torch.manual_seed(2000+s*7); np.random.seed(s)
    try:
        w=M.generate(text=t,prompt_wav_path=R[r],prompt_text=P['refs'][r],reference_wav_path=R[r],cfg_value=2.0,inference_timesteps=10) if how=='go' else M.generate(text=f'({how}){t}',reference_wav_path=R[r],cfg_value=2.0,inference_timesteps=10)
        w=np.asarray(w,dtype=np.float32).squeeze(); sr=M.tts_model.sample_rate; sf.write('/tmp/a.wav',w,sr); subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/a.wav','-ac','1','-c:a','libopus','-b:a','112k',f'{O}/{r}_{k}_{s}.opus'],check=True); print(r,k,s,round(len(w)/sr,1),'초 소리',round(time.time()-a),'초 걸림',flush=True)
    except Exception as e: print(r,k,s,'ERR',repr(e)[:400],flush=True)

"""내가 짠 아리랑 악보 소리를 밑그림으로 주고, 진짜 연주처럼 다시 그리게 한다. ACE-Step 1.5(MIT)를 쓴다
  python run.py <몇 번째>   plan.json 에서 하나를 골라 out/<이름>.opus"""
import json,os,sys,glob,shutil,subprocess,time
H=os.path.dirname(os.path.abspath(__file__)); P=json.load(open(H+'/plan.json',encoding='utf8')); i=int(sys.argv[1]); J=[j for k,j in enumerate(P['jobs']) if k%P['parts']==i]
sys.path.insert(0,'/tmp/ace'); os.environ.setdefault('ACESTEP_CHECKPOINTS_DIR','/tmp/ck'); os.makedirs('/tmp/ck',exist_ok=True); os.makedirs(H+'/out',exist_ok=True)
import torch; torch.set_num_threads(os.cpu_count())
from acestep.handler import AceStepHandler
from acestep.inference import GenerationParams,GenerationConfig,generate_music
t=time.time(); h=AceStepHandler(); print(h.initialize_service(project_root='/tmp/ace',config_path=P.get('model','acestep-v15-turbo'),device='cpu'),round(time.time()-t),'초',flush=True)
for j in J:
    t=time.time(); src='/tmp/src.wav'; subprocess.run(['ffmpeg','-y','-loglevel','error',*(['-ss',str(j['a'])] if 'a' in j else []),*(['-t',str(j['b']-j.get('a',0))] if 'b' in j else []),'-i',H+'/src/'+j['src'],'-ar','48000','-ac','2',src],check=True)
    d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',src],capture_output=True,text=True).stdout)
    p=GenerationParams(task_type=j.get('task','cover'),src_audio=src,caption=j['caption'],lyrics='[Instrumental]',instrumental=True,duration=d,bpm=j.get('bpm'),keyscale=j.get('key',''),timesignature='3',audio_cover_strength=j['hold'],inference_steps=j.get('steps',8),shift=j.get('shift',3.0),thinking=False,use_cot_metas=False,use_cot_caption=False,use_cot_language=False,seed=j['seed'])
    c=GenerationConfig(batch_size=1,use_random_seed=False,seeds=[j['seed']],audio_format='wav')
    try:
        r=generate_music(h,None,p,c,save_dir='/tmp/o'); f=r.audios[0]['path'] if r.success else None; print(j['name'],r.success,r.error if not r.success else f,round(time.time()-t),'초',flush=True)
        if f: subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f,'-c:a','libopus','-b:a','160k',f"{H}/out/{j['name']}.opus"],check=True)
    except Exception as e: import traceback; traceback.print_exc(); print(j['name'],'ERR',repr(e)[:400],flush=True)

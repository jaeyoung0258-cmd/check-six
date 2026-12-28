"""한 사람씩 연주하게 한다. MIDI-DDSP(구글, Apache 2.0)가 활과 숨, 비브라토를 만든다.  python dd.py <몇 번째> <모두>"""
import json,os,sys,subprocess,time,numpy as np
H=os.path.dirname(os.path.abspath(__file__)); i,n=int(sys.argv[1]),int(sys.argv[2]); O=H+'/out/men'; os.makedirs(O,exist_ok=True); P=json.load(open(H+'/parts.json')); J=[(p,m) for p in P['parts'] for m in range(p['men'])][i::n]
import pretty_midi,midi_ddsp.midi_ddsp_synthesize as S, midi_ddsp.utils.inference_utils as U
from scipy.io import wavfile
t0=time.time(); sg,eg=S.load_pretrained_model(); print('읽어 들임',round(time.time()-t0),'초',flush=True)
K=[(0,-23),(9.5,-22),(18,-20),(27,-18),(36,-15),(45,-12),(66,-11.3),(67,-16.5),(75,-14),(77,-10.6),(90,-10.4)]   # 자리마다 세기
base=U.expression_generator_output_to_conditioning_df; NOW=[None]
def df_(o,c,*a,**k):
    d=base(o,c,*a,**k); r=NOW[0]; on=d['onset'].values*.004; f=np.interp(on,[q[0] for q in K],[q[1] for q in K]); f=np.interp(f,[-23,-10.4],[0,1]); m=len(d)
    if 'volume' in d: d['volume']=np.clip(d['volume']*(.80+.30*f)*r.normal(1,.04,m),0,1)
    if 'brightness' in d: d['brightness']=np.clip(d['brightness']*(.80+.34*f)*r.uniform(.92,1.08),0,1)
    if 'vibrato' in d: d['vibrato']=np.clip(d['vibrato']*r.uniform(.85,1.35)*(.95+.25*f)*r.normal(1,.08,m),0,1)
    if 'attack' in d: d['attack']=np.clip(d['attack']*r.uniform(.8,1.1),0,1)
    if NOW[1:]==[]: print(list(d.columns),flush=True); NOW.append(1)
    return d
S.expression_generator_output_to_conditioning_df=df_
for p,m in J:
    f=f"{O}/{p['name']}_{m+1}.opus"
    if os.path.exists(f): continue
    t=time.time(); r=np.random.default_rng(100*m+sum(map(ord,p['name']))); NOW[0]=r; late=r.normal(0,.010) if m else 0; N=[]; q=None
    M=pretty_midi.PrettyMIDI(resolution=960,initial_tempo=120); I=pretty_midi.Instrument(program=p['gm'])
    for a,b,k in p['notes']:
        a2=max(.02,a+late+(r.normal(0,.011) if m else r.normal(0,.004))); 
        if N and abs(N[-1][3]-a)<.03: N[-1][1]=a2                       # 이어지는 음은 틈 없이 잇는다
        N.append([a2,b+late,k,b])
    for a,b,k,_ in N: I.notes.append(pretty_midi.Note(velocity=90,pitch=int(k),start=a,end=max(a+.06,b)))
    M.instruments.append(I); g=f"/tmp/{p['name']}_{m}.mid"; M.write(g)
    try:
        o=S.synthesize_midi(sg,eg,g,output_dir=None,display_progressbar=False); x=np.asarray(list(o['stem_audio'].values())[0],np.float32).squeeze(); w='/tmp/a.wav'; pk=float(np.abs(x).max()); wavfile.write(w,16000,(x/max(pk,1e-6)*.95*32767).astype(np.int16)); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-c:a','libopus','-b:a','96k',f],check=True); print(p['name'],m+1,round(len(x)/16000,1),'초',round(time.time()-t),'초 걸림','꼭대기',round(pk,3),flush=True)
    except Exception as e: import traceback; traceback.print_exc(); print(p['name'],m+1,'ERR',repr(e)[:300],flush=True)

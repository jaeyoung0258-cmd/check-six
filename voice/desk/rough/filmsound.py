"""그린 영상에 게임에서 실제 시간으로 녹음한 소리를 얹는다. 말이 나온 때를 맞추어, 조용한 틈에서만 조금씩 당기거나 민다.  filmsound.py 녹음 영상폴더 낼이름 [끝초]"""
import sys,json,subprocess,numpy as np,soundfile as sf
cap,film,out=sys.argv[1:4]; R=48000; D=f'/home/claude/work/film/{film}/'
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'/home/claude/work/snd/{cap}.webm','-f','f32le','-ac','2','-ar',str(R),'-'],capture_output=True).stdout,'f4').reshape(-1,2).astype('f8')
C=json.load(open(f'/home/claude/work/snd/{cap}.json')); F=[e for e in json.load(open(D+'ev.json')) if len(e)==3]; dur=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',D+'all.mp4'],capture_output=True,text=True).stdout); end=float(sys.argv[4]) if len(sys.argv)>4 else dur
P=[(f[0],c['at'],f[2],f[1]) for f,c in zip(F,C) if f[1]==c['id']]; assert len(P)==len(F),(len(P),len(F))
off=[c-f for f,c,_,_ in P]; print('어긋남',[round(o,2) for o in off])
# 같은 만큼 어긋난 데끼리 묶는다
G=[[0]]
for i in range(1,len(P)):
    if abs(off[i]-np.mean([off[j] for j in G[-1]]))<.07: G[-1].append(i)
    else: G.append([i])
S=[]
for a,g in enumerate(G):
    o=float(np.median([off[j] for j in g])); t0=0 if a==0 else None; S.append([t0,None,o,g])
for a in range(1,len(S)):
    i=S[a][3][0]; e=max(P[j][0]+P[j][2] for j in range(i)); b=P[i][0]; m=(min(e,b)+b)/2 if e<b else b-.02; S[a-1][1]=S[a][0]=m
S[-1][1]=end; n=int(end*R); y=np.zeros((n,2)); w=np.zeros(n); h=int(.05*R)
for t0,t1,o,g in S:
    a=max(0,int(t0*R)-h); b=min(n,int(t1*R)+h); k=np.ones(b-a); 
    if t0>0: k[:2*h]=np.sin(np.linspace(0,np.pi/2,2*h))
    if t1<end: k[-2*h:]=np.cos(np.linspace(0,np.pi/2,2*h))
    s=x[int(round(a+o*R)):int(round(a+o*R))+b-a]; s=np.pad(s,((0,b-a-len(s)),(0,0))); y[a:b]+=s*k[:,None]; print('토막',round(t0,2),round(t1,2),'어긋남',round(o,3),[P[j][3] for j in g])
i=int(.35*R); y[:i]*=np.linspace(0,1,i)[:,None]; o=int(1.6*R); y[-o:]*=(np.linspace(1,0,o)**1.5)[:,None]; sf.write(D+'sound.wav',y,R)
m=subprocess.run(['ffmpeg','-v','info','-i',D+'sound.wav','-af','loudnorm=print_format=json','-f','null','-'],capture_output=True,text=True).stderr; I=float(json.loads(m[m.rindex('{'):])['input_i']); tp=float(json.loads(m[m.rindex('{'):])['input_tp']); g=min(-15.5-I,6); print('크기',I,'최고',tp,'더함',round(g,1))
subprocess.run(['ffmpeg','-v','error','-y','-i',D+'all.mp4','-i',D+'sound.wav','-t',str(end),'-filter_complex',f'[0:v]fade=t=in:st=0:d=0.35,fade=t=out:st={end-1.3}:d=1.3[v];[1:a]volume={g:.2f}dB,alimiter=limit=0.89:level=0[a]','-map','[v]','-map','[a]','-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',out],check=True); print(out,round(__import__('os').path.getsize(out)/1e6,1),'MB')

"""견본 4. 게임에서 실제로 나는 소리 그대로(엔진, 총, 음악까지). 브리핑과 이야기는 묶은 목소리만"""
import sys,json,subprocess,numpy as np,soundfile as sf; sys.path.insert(0,'/home/claude/work/ear'); sys.path.insert(0,'/home/claude/work/oldvoice')
import book,post,vid; R=32000; G='/home/claude/check-six/'; s=open(G+'voxtab.js',encoding='utf8').read(); T=json.loads(s[s.index('= ')+2:s.rindex(';')].replace("'",'"'))
def dec(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,'f4').astype('f8')
def line(k): q=T[k]; return dec(f'{G}war/vox/{q[0]}.mp3')[int(q[1]*R):int((q[1]+q[2])*R)]
def calm(tag,L):
    out=np.zeros(int(.3*R)); ev=[]
    for k,g in L: y=line(k)*.85; ev.append((len(out)/R,len(y)/R,k)); out=np.concatenate([out,y,np.zeros(int(g*R))])
    sf.write(f'sample_{tag}.wav',out,R); json.dump(ev,open(f'sample_{tag}.json','w')); return len(out)/R
def cut(tag,src,a,b):
    x=dec(f'/home/claude/work/snd/{src}.webm')[int(a*R):int(b*R)].copy(); f=int(.4*R); x[:f]*=np.linspace(0,1,f); g=int(1.2*R); x[-g:]*=np.linspace(1,0,g)**1.5; x=x/np.abs(x).max()*.86
    ev=[(e['at']-a,e['T'],e['id']) for e in json.load(open(f'/home/claude/work/snd/{src}.json')) if a<=e['at'] and e['at']+e['T']<b+.3]; sf.write(f'sample_{tag}.wav',x,R); json.dump(ev,open(f'sample_{tag}.json','w')); return len(x)/R,[e[2] for e in ev]
print(calm('s1',[('b42',.35),('b43',.4),('b46',.6)]),cut('s2','d4',2.3,22.9),calm('s3',[('n11',.45),('n12',.9)]),calm('s4',[('n41',.6),('n42',.5),('n43',.8)]))
vid.make('/home/claude/work/out/걸걸한 목소리 견본.mp4',[('s1','브리핑','네 번째 임무'),('s2','승호리, 덕수','게임에서 나는 소리 그대로'),('s3','이야기 첫머리','첫 번째 임무 전'),('s4','승호리 다음 이야기','네 번째 임무 뒤')])

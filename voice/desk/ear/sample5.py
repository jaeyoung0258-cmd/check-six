"""견본 5. 게임에서 실제로 나는 소리 그대로(엔진, 총, 음악까지). 브리핑과 이야기는 묶은 목소리만"""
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
print(cut('t1','d5',2.2,23.2),calm('t2',[('n41',.9),('n43',1.4),('n77',1.0)]))
vid.make('/home/claude/work/out/승호리 감정 견본.mp4',[('t1','승호리, 덕수','게임에서 나는 소리 그대로'),('t2','이야기','승호리 다음, 그리고 한참 뒤')])

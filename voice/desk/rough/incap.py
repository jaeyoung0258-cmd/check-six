"""게임에서 실제로 녹음한 소리에서 줄마다 말이 들리는지, 바탕보다 얼마나 큰지 잰다.  incap.py 이름 [바탕 녹음]"""
import sys,json,subprocess,numpy as np; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import ear; from scipy.signal import resample_poly
def dec(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True).stdout,'f4').astype(float)
n=sys.argv[1]; x=dec(f'/home/claude/work/snd/{n}.webm'); E=json.load(open(f'/home/claude/work/snd/{n}.json')); s=open('/home/claude/check-six/lines.js',encoding='utf8').read(); import re; T=dict(re.findall(r"(\w+): '((?:[^'\\]|\\.)*\|(?:[^'\\]|\\.)*)'",s)); r=[]
db=lambda v: 20*np.log10(np.sqrt((v**2).mean())+1e-9)
for e in E:
    a=int((e['at'])*16000); b=int((e['at']+e['T']+.15)*16000); y=x[a:b]; h=ear.hear(y.astype('f4')); t=T[e['id']].split('|')[1]; m=ear.match(t,h); r.append(m); g=x[max(0,a-int(.5*16000)):a]; print(e['id'],round(e['at'],1),t,'|',round(m,2),h,'| 말',round(db(y),1),'앞 0.5초',round(db(g),1))
print('평균',round(float(np.mean(r)),3),'전체 세기',round(db(x),1),'최고',round(float(np.abs(x).max()),2))

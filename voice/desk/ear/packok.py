"""묶은 소리(war/vox)를 다시 받아 적어서, 처리한 뒤에도 말이 들리는지 본다"""
import sys,json,re,subprocess,numpy as np; sys.path.insert(0,'/home/claude/work/ear'); sys.path.insert(0,'/home/claude/work/oldvoice')
import ear,book
from scipy.signal import resample_poly
G='/home/claude/check-six/'; s=open(G+'voxtab.js',encoding='utf8').read(); T=json.loads(s[s.index('= ')+2:s.rindex(';')].replace("'",'"')); P={}
def pcm(p):
    if p not in P: P[p]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{G}war/vox/{p}.mp3','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,'f4')
    return P[p]
out={}
for k,q in T.items():
    for n,(a,d) in enumerate([[q[1],q[2]]]+(q[3] if len(q)>3 and q[3] else [])):
        x=pcm(q[0])[int(a*16000):int((a+d)*16000)]; h=ear.hear(x); e=np.sqrt((x[:len(x)//320*320].reshape(-1,320)**2).mean(1)); on=e>e.max()*.12; out[k+['','_b','_c'][n]]=(round(ear.match(book.say(k),h),2),h,round(float(20*np.log10(np.sqrt((e[on]**2).mean()))),1),round(float(np.abs(x).max()),2),d)
json.dump(out,open('/home/claude/work/ear/packok.json','w'),ensure_ascii=False,indent=0); v=np.array([r[0] for r in out.values()]); H=np.array([book.LINES[k.split('_')[0]][0]['loud'] for k in out])
print('전체',round(v.mean(),3),'고함',round(v[H].mean(),3),'조용',round(v[~H].mean(),3),'.75 아래',int((v<.75).sum()),'크기',round(np.median([r[2] for r in out.values()]),1))
for k,r in out.items():
    if r[0]<.75: print(k,r[0],r[1],'|',book.say(k.split('_')[0]))

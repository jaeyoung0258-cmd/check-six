import sys,json,subprocess,numpy as np,soundfile as sf; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import said,ear,re
from scipy.signal import resample_poly
V=said.V; M=said.table(['u'])
def tempo(x,k,r=24000): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(r),'-ac','1','-i','-','-af',f'atempo={k}','-f','f32le','-'],input=x.astype('f4').tobytes(),capture_output=True,check=True).stdout,'f4').copy()
def vary(x,k): n=int(round(100*k)); return resample_poly(x,100,n)
def heard(x,r=24000): return ear.hear(resample_poly(x,2,3).astype('f4'))
def words(s): return re.sub(r'\([^)]*\)','',s)
if __name__=='__main__':
    P=[p for p in M if re.match(r'u[12]_',p)][::4]; T={}
    for p in P:
        x,_=sf.read(V+p); w=words(M[p])
        for n,f in (('그대로',lambda x:x),('a1.12',lambda x:tempo(x,1.12)),('a1.25',lambda x:tempo(x,1.25)),('a1.4',lambda x:tempo(x,1.4)),('v1.06',lambda x:vary(x,1.06)),('v1.12',lambda x:vary(x,1.12)),('v1.08a1.15',lambda x:tempo(vary(x,1.08),1.15))): T.setdefault(n,[]).append(ear.match(w,heard(f(x))))
    for n,q in T.items(): print(n,len(q),round(float(np.mean(q)),3),round(float(np.median(q)),3))

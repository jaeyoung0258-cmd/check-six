"""조각 여러 개를 이어 하나로: join.py 나올이름 조각…   (voice/clip/<이름>.flac, 24k)"""
import sys,subprocess,numpy as np,soundfile as sf
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar','24000','-f','f32le','-'],capture_output=True).stdout,'f4').copy()
def trim(x,r=24000):
    n=240; e=np.sqrt((x[:len(x)//n*n].reshape(-1,n)**2).mean(1)); on=np.where(e>e.max()*.03)[0]
    return x[max(0,on[0]-8)*n:(on[-1]+14)*n] if len(on) else x
def level(x):
    n=240; e=np.sqrt((x[:len(x)//n*n].reshape(-1,n)**2).mean(1)); t=np.sqrt((e[e>e.max()*.1]**2).mean()); return x*min(.12/t,.95/np.abs(x).max())
def join(name,ps,gap=.45):
    o=[]
    for p in ps: o+=[level(trim(load(p))),np.zeros(int(24000*gap),'f4')]
    sf.write(f'/home/claude/work/vox/voice/clip/{name}.flac',np.concatenate(o[:-1]),24000)
if __name__=='__main__': join(sys.argv[1],sys.argv[2:])

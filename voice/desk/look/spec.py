import numpy as np, matplotlib, subprocess; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from scipy.signal import spectrogram
rd=lambda p: np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar','22050','-'],capture_output=True).stdout,np.float32)
fig,ax=plt.subplots(5,1,figsize=(15,20)); D='/home/claude/work/out/dusk_wav/'
b=open('/home/claude/check-six/snd/e_p51.mp3','rb').read()[:23328]; open('/tmp/y.mp3','wb').write(b)
for a,(n,p) in zip(ax,(('land',D+'land.wav'),('idle',D+'idle.wav'),('shut',D+'shut.wav'),('amb',D+'amb.wav'),('recorded',"/tmp/y.mp3"))):
    x=rd(p); f,t,S=spectrogram(x,22050,nperseg=1024 if n in('land','amb') else 512,noverlap=768 if n in('land','amb') else 448); a.pcolormesh(t,f,10*np.log10(S+1e-12),vmin=-95,vmax=-35,cmap='magma'); a.set_ylim(0,6000); a.set_title(n)
plt.tight_layout(); plt.savefig('/home/claude/work/out/dusk_spec.png',dpi=70)

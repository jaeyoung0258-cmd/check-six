import sys,glob,re,json,numpy as np
sys.path.insert(0,'/home/claude/work/ear'); from demo import *; import ear
from scipy.signal import resample_poly
T={k:re.findall('“(.*?)”',s)[-1] for r in json.load(open('/home/claude/work/ear/cb.json')).values() for k,s in r}
F=[f for f in sorted(glob.glob('/home/claude/work/vox/voice/live/cb_*/r*_0.flac'))][::7]
h=lambda y,r: ear.hear(resample_poly(y,16000//np.gcd(16000,r),r//np.gcd(16000,r)).astype('f4'))
base=[ear.match(T[f.split('/')[-1][:-7]],h(load(f),24000)) for f in F]; print(len(F),'원래',round(np.mean(base),3))
for q in (dict(),dict(eng=-60,hiss=-80),dict(eng=-60,hiss=-80,drive=1.0),dict(drive=1.0),dict(clear=-60,eng=-60,hiss=-80,drive=1.0),dict(eng=-30,hiss=-40,drive=1.2,hi=4600,lo=220)):
    m=[ear.match(T[f.split('/')[-1][:-7]],h(post.radio(load(f),**q),post.R)) for f in F]; print(q,round(np.mean(m),3),'낮은 줄',[(f.split('/')[-1][:-7],round(float(a),2),round(float(b),2)) for f,a,b in zip(F,base,m) if b<a-.15])
m=[ear.match(T[f.split('/')[-1][:-7]],h(post.mask(load(f)),post.R)) for f in F]; print('mask',round(np.mean(m),3))

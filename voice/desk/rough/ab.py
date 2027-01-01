import sys,numpy as np; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import film8 as F,warmix as Z,post,ear; from scipy.signal import resample_poly; R=Z.R; lin=Z.lin
W=[k for k in F.TXT if F.WHO[k]=='W']; D=[k for k in F.TXT if F.WHO[k]=='D']; Y={k:F.part(k,F.MX1[k],1.06,1.08) for k in F.TXT}
def sc(f,K): return round(float(np.mean([ear.match(F.TXT[k],ear.hear(resample_poly(f(Y[k]),1,2).astype('f4'))) for k in K])),3)
up=lambda y: (lambda z: z*lin(-20-post.loud(z)))(post.up(y))
print('그대로',sc(up,W),sc(up,D)); print('몸통',sc(lambda y:Z.body(y),W),sc(lambda y:Z.body(y),D)); print('몸통 even 0',sc(lambda y:Z.body(y,0),W),sc(lambda y:Z.body(y,0),D))
print('edge 만',sc(lambda y:post.edge(up(y),.03,.10),W),sc(lambda y:post.edge(up(y),.03,.10),D))
print('hero',sc(lambda y:Z.hero(y),W)); print('cabin 흔들림 0',sc(lambda y:Z.cabin(y,sh=0),W)); print('cabin 흔들림0 엔진0',sc(lambda y:Z.cabin(y,sh=0,roar=-60),W)); print('공개판 mask',sc(lambda y:post.mask(y,'merlin',0),W))
print('wire 깨끗',sc(lambda y:Z.wire(y,sh=0,under=-60,fat=1.2),D)); print('wire fat 2',sc(lambda y:Z.wire(y,sh=0,under=-60,fat=2),D)); print('공개판 radio',sc(lambda y:post.radio(y,'merlin',0),D))

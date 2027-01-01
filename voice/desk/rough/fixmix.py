"""고친 줄을 넣은 장면의 한 토막을 만든다. 견본 카드용.  F.build 와 같은 바탕에서 [t0, t1] 만 잘라 낸다"""
import sys,json,numpy as np,soundfile as sf; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import film8 as F,film9 as N,warmix as Z,book,ear,low; R=Z.R; V='/home/claude/work/vox/voice/live/'
def piece(name,a=None,b=None,deep=1.0,sp=1.0):      # 녹음 한 조각(24k)
    import cutlines as K
    x=ear.load(V+name+'.flac',24000).astype('f8'); B=K.blocks(x); a=B[0][0] if a is None else a; b=B[-1][1] if b is None else b; return Z.cut(V+name+'.flac',[(max(0,a-.03),b+.12,0,sp,0)],deep)
def clip(tag,I,hit,end,t0,t1,fade=(.25,.9)):
    x=F.bed(hit); y,ev,_=Z.scene(x,[i[:4] for i in I],end-2.1+1.9,2.1,boom=hit,hush=hit+.03,pads=[(6.5,hit+.1,55.0,-34,-22),(hit+2.4,hit+19,41.2,-35,-29),(hit+19.5,end+1.8,41.2,-36,-31)])
    a,b=int((t0-2.1)*R),int((t1-2.1)*R); z=y[a:b].copy(); m=int(fade[0]*R); z[:m]*=np.linspace(0,1,m); m=int(fade[1]*R); z[-m:]*=np.linspace(1,0,m); sf.write(f'/home/claude/work/ear/sample_{tag}.wav',z,R); K=[]
    for i,(at,d,s,w) in enumerate(ev):
        if not s or at+2.1<t0-.1 or at+2.1>t1: continue
        q=f'{tag}{i:02d}'; book.T[q]=[w,s]; K.append((round(at+2.1-t0,3),d,q))
    for i in range(len(K)-1):
        a,d,q=K[i]; n=K[i+1][0]
        if a+d+.12>n-.05: K[i]=(a,max(.3,n-.05-a-.13),q)
    json.dump(K,open(f'/home/claude/work/ear/sample_{tag}.json','w')); return z

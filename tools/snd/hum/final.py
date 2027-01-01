import sys, json, numpy as np, soundfile as sf, warnings; warnings.filterwarnings('ignore'); sys.path.insert(0,'/tmp/w'); sys.dont_write_bytecode=True
import hum4 as Q, hear as Y, hum as H, hum2 as C2, post as P
R=32000; slow0=Q.slow
def voice(who,song,key,tilt,vib,hm,var,air,bpm,seeds,off=None,stiff=0,swing=.56):
    Q.slow=lambda a,b,c,r: slow0(a,b,c*var,r); B=Q.bank(who,85,240,20,tilt=tilt); best=None; I=Y.NM.index('Humming')
    for s in seeds:
        y,ev=Q.sing(song,B,bpm=bpm,key=key,vib=vib,hm=hm,air=air,seed=s,off=off,stiff=stiff,swing=swing); p=Y.hear(y,R); v=float(p[:,I].mean())
        if best is None or v>best[0]: best=(v,s,y,ev,float(p[:,I].max()))
    Q.slow=slow0; return best
if __name__=='__main__':
    a=voice('s',H.SONG,-6,-12.8,.6,.9,3.3,.7,88,range(20,30)); print('허락',a[0],a[1],a[4]); sf.write('/tmp/w/f_heorak.wav',a[2],R); json.dump(a[3],open('/tmp/w/f_ev.json','w'))
    o=[0,-35,-120,-60,90,-150,0,40,-70,110,-90,-160,-60,70,120,-80,-130,0]; g=voice('C',H.SONG[:18],-8,-3,.25,1.1,3.0,.6,84,range(40,48),off=o,stiff=1,swing=.5); print('규정',g[0],g[1],g[4]); sf.write('/tmp/w/f_gyu.wav',g[2],R); json.dump(g[3],open('/tmp/w/f_ev2.json','w'))

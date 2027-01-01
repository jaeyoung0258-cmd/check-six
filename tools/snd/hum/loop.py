# 콧노래 한 바퀴를 게임용 파일로. 조종석 소리는 게임이 내니 깔지 않는다
import sys, json, numpy as np, soundfile as sf, warnings; warnings.filterwarnings('ignore'); sys.path.insert(0,'/tmp/w'); sys.dont_write_bytecode=True
import hum2 as C2, post as P
R=32000; ev=json.load(open('/tmp/w/f_ev.json')); y=sf.read('/tmp/w/f_heorak.wav')[0]
def phone(z):
    m=P.bpz(z,430,1350,1); h=P.warm(P.bpz(z,110,420,1)*P.lin(4),3.2); h=P.bpz(h,430,1400,1); q=z+m*P.lin(5)+h*P.lin(3); return q*P.lin(-18-P.loud(q))
z=phone(C2.cockpit(y)); t0=ev[0][1]-.05; t1=ev[-1][1]+ev[-1][2]; z=z[int(t0*R):int(t1*R)]; n=int(.03*R); z[:n]*=np.linspace(0,1,n); z[-n:]*=np.linspace(1,0,n); z=P.limit(z*P.lin(-16-P.loud(z)),.8); sf.write('hum.wav',z,R); print(len(z)/R, P.loud(z), abs(z).max())
T=len(z)/R; L=[[round(a[1]-t0,2),round(a[2],2),{'D':62 if a[0]=='D4' else 50,'E':64 if a[0]=='E4' else 52,'G':55,'A':57,'B':59}[a[0][0]]] for a in ev if a[0]!='-']; print(json.dumps(L,separators=(',',':'))); print('T',round(T,3))

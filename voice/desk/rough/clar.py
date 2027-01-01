import sys; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import film8 as F,ear; from scipy.signal import resample_poly
P=getattr(F,sys.argv[1]) if hasattr(F,sys.argv[1]) else {k:sys.argv[1] for k in F.TXT}; r=[]
for k in F.TXT:
    y=F.part(k,P[k],1.04,1.0 if sys.argv[1] in('G1','MX3','MX4','g16','g21','g22','g23','f21','f22') else 1.04); z=F.voice(k,y); h0=ear.hear(resample_poly(y,2,3).astype('f4')); h=ear.hear(resample_poly(z,1,2).astype('f4')); a,b=ear.match(F.TXT[k],h0),ear.match(F.TXT[k],h); r.append((a,b)); print(k,P[k],F.TXT[k],'|',round(a,2),h0,'|',round(b,2),h)
print('평균',[round(float(sum(q[i] for q in r)/len(r)),3) for i in (0,1)])

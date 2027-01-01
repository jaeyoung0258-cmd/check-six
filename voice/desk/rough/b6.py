import sys,json; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import film8 as F,ear; from scipy.signal import resample_poly
for n in ('f11','f12','f13','f14','f15','f16','f17','g12','g13','g14','g15','g16','g17','b13','b11','w1/1_10_W','w2/1_10_W','w1/2_10_W','w5/0_10_W','x1/2_10_W','x3/1_10_W','w4/1_10_W'):
    try: z=F.voice('b6',F.part('b6',n,1.04,1.04))
    except Exception as e: print(n,repr(e)[:60]); continue
    h=ear.hear(resample_poly(z,1,2).astype('f4')); h1=ear.hear(resample_poly(F.part('b6',n,1.04,1.04),2,3).astype('f4')); print(n,round(len(z)/F.R,2),round(ear.match('심덕수',h),2),h,'|',round(ear.match('심덕수',h1),2),h1)

import sys,numpy as np,soundfile as sf; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import runpy,film4 as F,ear,os; from scipy.signal import resample_poly
db=lambda y: round(float(20*np.log10(np.sqrt((y**2).mean())+1e-9)),1)
g=runpy.run_path('/home/claude/work/rough/film4.py',run_name='__main__'); b,v=g['SNR'][0]; r=F.R
x,_=sf.read('/home/claude/work/ear/sample_f4.wav')
for t,w,s,f in F.L:
    n=len(f()); a=int((t-2.2)*r); print(t,w,s,'| 말',db(v[a:a+n]),'바탕',db(b[a:a+n]),'차',round(db(v[a:a+n])-db(b[a:a+n]),1),'|',ear.hear(resample_poly(x[a:a+n],1,2).astype('f4')))

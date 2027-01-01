"""고른 장면을 게임에 넣을 소리로 내보내고 묶는다. 박자도 tour.js 에 써넣는다.  togame.py G2"""
import sys,glob,os,json,subprocess,soundfile as sf; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import film8 as F,film9 as N,ear; from scipy.signal import resample_poly
P=getattr(N,sys.argv[1]); D='/home/claude/work/final3'; [os.remove(f) for f in glob.glob(D+'/*.done.wav')]; lead={}; I,hit,_=N.plan(P); ok=[]
for i,(k,(at,z,*_)) in enumerate(zip(F.TXT,sorted(I,key=lambda q:list(F.TXT).index(q[4])))):
    n=f'r{431+i}'; sf.write(f'{D}/{n}.done.wav',z,F.R); pre=N.PRE(k)
    if pre: lead[n]=round(pre,2)
    h=ear.hear(resample_poly(z,1,2).astype('f4')); m=ear.match(F.TXT[k],h); ok.append(m); print(n,k,P[k],round(len(z)/F.R,2),F.TXT[k],'|',round(m,2),h)
print('또렷함',round(sum(ok)/len(ok),3)); json.dump(lead,open(D+'/lead.json','w')); r=subprocess.run([sys.executable,'pack.py',D],cwd='/home/claude/work/oldvoice',capture_output=True,text=True); print(r.stdout.splitlines()[-1] if r.stdout else r.stderr[-800:])
p='/home/claude/check-six/tour.js'; s=open(p,encoding='utf8').read(); i=s.index('const TALK4 = {'); j=s.index('};',i)+2; s=s[:i]+N.talk4(I,hit)+s[j:]; open(p,'w',encoding='utf8').write(s); print(N.talk4(I,hit))

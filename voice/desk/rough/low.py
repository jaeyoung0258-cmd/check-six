"""낮고 굵은 정도를 잰다. 높이(f0), 목통 길이(포먼트), 걸걸함, 가슴 울림(80~250Hz 비중), 빠르기"""
import sys,json,glob,re,numpy as np,parselmouth,warnings; warnings.filterwarnings('ignore'); sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice','/home/claude/work/script']
import ear,gm
from parselmouth.praat import call
def one(x,w=None,r=24000):
    d={}; s=parselmouth.Sound(x.astype('f8'),r); q=s.to_pitch_ac(time_step=.01,pitch_floor=50,pitch_ceiling=450).selected_array; f=q['frequency']; v=f>0; 
    if v.sum()<10: return d
    d['f0']=round(float(np.median(f[v]))); d['top']=round(float(np.percentile(f[v],90))); t=q['strength'][v].clip(.01,.999); d['hnr']=round(float(np.median(10*np.log10(t/(1-t)))),1)
    F=s.to_formant_burg(time_step=.01,max_number_of_formants=5,maximum_formant=5000,window_length=.025); T=[i*.01+.02 for i in range(len(f)) if v[i]]; A=np.array([[F.get_value_at_time(k,t) for k in (1,2,3,4)] for t in T]); m=np.nanmedian(A,0); d['F3']=round(float(m[2])); d['F4']=round(float(m[3])); d['vtl']=round(float(np.mean([35300/4*(2*i-1)/m[i-1] for i in (3,4)])),1)
    P=np.abs(np.fft.rfft(x*np.hanning(len(x))))**2; fr=np.fft.rfftfreq(len(x),1/r); g=lambda a,b: P[(fr>=a)&(fr<b)].sum()+1e-12; d['chest']=round(float(10*np.log10(g(70,260)/g(260,6000))),1); d['eff']=round(float(10*np.log10(g(1000,4000)/g(100,700))),1)
    if w: d['heard']=ear.hear(__import__('scipy.signal',fromlist=['x']).resample_poly(x,2,3).astype('f4')); d['ok']=round(max(ear.match(w,d['heard']),ear.match(gm.fix(w),gm.fix(d['heard']))),2); n=240; e=np.sqrt((x[:len(x)//n*n].reshape(-1,n)**2).mean(1)+1e-12); on=e>np.percentile(e,95)*.05; d['rate']=round(len(gm.syl(w))/max(.2,on.sum()*.01),1)
    return d
if __name__=='__main__':
    import said; M=said.table(['s']); G={}
    for p,w in M.items(): d=one(ear.load(said.V+p,24000),w); G.setdefault(p.split('/')[0][3:],{})[p.split('/')[1][:-5]]={**d,'said':w}
    json.dump(G,open('low.json','w'),ensure_ascii=False)
    rows=[]
    for v,q in G.items():
        a=lambda ks,f: round(float(np.mean([q[k][f] for k in q if k[0] in ks and q[k].get(f) is not None])),1)
        rows.append((a('bn','f0'),v.replace('ko-kr-',''),'말 높이',a('bn','f0'),'고함',a('f','f0'),a('f','top'),'쉼',a('bn','hnr'),a('f','hnr'),'목통',a('bnf','vtl'),'가슴',a('bn','chest'),'빠',a('bn','rate'),a('f','rate'),'맞음',a('bnf','ok'),'힘',a('f','eff')))
    for r in sorted(rows): print(*r[1:])

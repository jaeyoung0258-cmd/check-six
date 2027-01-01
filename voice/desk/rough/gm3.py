"""군인 녹음 재기. gm3.py <이름> <기록,…> <폴더 앞이름,…> → g3_<이름>.json"""
import sys,json,re,os,numpy as np,warnings; warnings.filterwarnings('ignore'); sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice','/home/claude/work/script']
import ear,who,said,parselmouth,gm,sol
from scipy.signal import resample_poly
V=said.V; BAD=re.compile(r'씨발|시팔|씨팔|시발|씹|좆|지랄|병신|쪽발|쪽바|빨갱|\[|\*|개새|[A-Za-z]{3,}')
def tidy(w):      # 괄호 지문과 앞줄의 설명은 소리로 내지 않은 경우가 많다. 글에서 빼고, 소리 냈는지는 받아쓰기로 가린다
    w=re.sub(r'\([^)]*\)?','',w or '').strip(); q=[x for x in w.split('\n') if x.strip()]; w=q[-1].strip() if len(q)>1 and re.search(r'(다|으로|로|며)\.?$',q[0].strip()) and len(q)==2 and len(q[0])>12 and not re.search('[!?]',q[0]) else ' '.join(q); return re.sub(r'^[.·…\s]+','',w)
def one(a):
    p,w=a; w=tidy(w); d={'said':w}; x=ear.load(V+p,24000); d['len']=round(len(x)/24000,2)
    if len(x)<7000: return p,d
    y=resample_poly(x,2,3).astype('f4'); d['heard']=ear.hear(y); d['ok']=round(float(max(ear.match(w,d['heard']),ear.match(gm.fix(w),gm.fix(d['heard'])))),2)
    n=240; e=np.sqrt((x[:len(x)//n*n].reshape(-1,n)**2).mean(1)+1e-12); top=np.percentile(e,95); on=e>top*.05; i=np.where(on)[0]
    if len(i)<8: return p,d
    g=np.diff(i); g=g[g>12]*.01; d['gap']=round(float(g.sum()),2); d['span']=round(float((i[-1]-i[0])*.01),2); d['real']=round(len(gm.syl(w))/max(.2,d['span']-d['gap']),1)
    q=parselmouth.Sound(x.astype('f8'),24000).to_pitch_ac(time_step=.01,pitch_floor=50,pitch_ceiling=500).selected_array; f=q['frequency']; r=q['strength'][f>0].clip(.01,.999); v=f[f>0]
    if len(v)>10: st=12*np.log2(v/np.median(v)); d['f0']=round(float(np.median(v))); d['top']=round(float(np.percentile(v,90))); d['f0sd']=round(float(np.std(st)),1); d['hnr']=round(float(np.median(10*np.log10(r/(1-r)))),1)
    P=np.abs(np.fft.rfft(x*np.hanning(len(x))))**2; fr=np.fft.rfftfreq(len(x),1/24000); b=lambda a,c: P[(fr>=a)&(fr<c)].sum()+1e-12; d['eff']=round(float(10*np.log10(b(1000,4000)/b(100,700))),1)
    z=y[max(0,i[0]*160-800):][:16000*3]
    try: d['emb']=[round(float(c),3) for c in who.emb(z.copy())]
    except Exception: pass
    d['peak']=round(float(np.abs(x).max()),2); return p,d
def fine(p,w):
    k=re.split(r'[_.]',p.split('/')[1])[0]
    w=tidy(w)
    if k not in sol.N or not w or BAD.search(w): return False
    n0=len(gm.syl(sol.bone(k))); n=len(gm.syl(w)); return .6*n0<=n<=max(n0*1.5,n0+4)
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    o,logs,pre=sys.argv[1],sys.argv[2].split(','),tuple(sys.argv[3].split(',')); M={p:w for p,w in said.table(logs).items() if p.startswith(pre)}; G={p:w for p,w in M.items() if fine(p,w)}; print('모두',len(M),'글이 맞는 것',len(G),flush=True)
    f=f'/home/claude/work/rough/g3_{o}.json'; R=json.load(open(f)) if os.path.exists(f) else {}; T=[(p,w) for p,w in G.items() if p not in R]
    with ProcessPoolExecutor(2) as x:
        for i,(p,d) in enumerate(x.map(one,T,chunksize=8)):
            R[p]=d
            if i%200==199: json.dump(R,open(f,'w'),ensure_ascii=False); print(i+1,flush=True)
    json.dump(R,open(f,'w'),ensure_ascii=False); print(len(R),'개, 맞음',round(np.mean([d.get('ok',0) for d in R.values()]),3))

"""걸걸한 녹음 재기. gm.py <이름> <기록 이름,…> <폴더 앞이름,…>  → gm_<이름>.json  {파일: {said, heard, ok, 빠르기, 쉬는 틈, 높이, 걸걸함, 목소리 지문}}"""
import sys,json,re,glob,os,numpy as np,warnings; warnings.filterwarnings('ignore'); sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice','/home/claude/work/script']
import ear,who,rough,said,parselmouth
V=said.V; syl=lambda s: re.sub(r'[^가-힣]','',ear.script(re.sub(r'\([^)]*\)','',s)))
from choose import sino
def fix(h): return re.sub(r'[\d,]*\d',lambda m:sino(m[0].replace(',','')),h)
def one(a):
    p,w=a; d=rough.grit(V+p); d['said']=w
    if 'heard' not in d: return p,d
    d['ok']=round(max(ear.match(w,d['heard']),ear.match(fix(w),fix(d['heard']))),2); x=ear.load(V+p,24000); n=240; e=np.sqrt((x[:len(x)//n*n].reshape(-1,n)**2).mean(1)+1e-12); top=np.percentile(e,95); on=e>top*.05; i=np.where(on)[0]
    if len(i)>5:
        g=np.diff(i); g=g[g>12]*.01; d['gap']=round(float(g.sum()),2); d['gaps']=len(g); d['span']=round(float((i[-1]-i[0])*.01),2); d['lead']=round(float(i[0]*.01),2); d['real']=round(len(syl(w))/max(.2,d['span']-d['gap']),1); d['dyn']=round(float(np.std(20*np.log10(e[on]))),1)
    s=parselmouth.Sound(x.astype('f8'),24000); f=s.to_pitch_ac(time_step=.01,pitch_floor=55,pitch_ceiling=500).selected_array['frequency']; v=f[f>0]
    if len(v)>10: st=12*np.log2(v/np.median(v)); d['f0sd']=round(float(np.std(st)),1); d['top']=round(float(np.percentile(v,90)))
    try: q=who.emb(V+p); d['emb']=[round(float(z),4) for z in q/np.linalg.norm(q)]
    except Exception: pass
    d['peak']=round(float(np.abs(x).max()),2); return p,d
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    o,logs,pre=sys.argv[1],sys.argv[2].split(','),tuple(sys.argv[3].split(',')); M={p:w for p,w in said.table(logs).items() if p.startswith(pre)}; f=f'/home/claude/work/rough/gm_{o}.json'; R=json.load(open(f)) if os.path.exists(f) else {}; T=[(p,w) for p,w in M.items() if p not in R]
    with ProcessPoolExecutor(2) as x:
        for i,(p,d) in enumerate(x.map(one,T,chunksize=6)):
            R[p]=d
            if i%200==199: json.dump(R,open(f,'w'),ensure_ascii=False)
    json.dump(R,open(f,'w'),ensure_ascii=False); print(len(R),'개, 맞음',round(np.mean([d.get('ok',0) for d in R.values()]),3))

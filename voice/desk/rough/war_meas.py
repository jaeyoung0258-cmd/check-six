import sys,json,numpy as np; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import ear,low
from concurrent.futures import ProcessPoolExecutor
V='/home/claude/work/vox/voice/duet/'; L=[l for l in json.load(open(sys.argv[1] if len(sys.argv)>1 else V+'log.json')) if l.get('sec',0)>.5]
def one(l):
    p=f"{l['scene']}/{l['take']}_{l['i']:02d}_{l['who']}"; x=ear.load(V+p+'.flac',24000).astype('f8')
    try: d=low.one(x)
    except Exception as e: d={'err':str(e)[:60]}
    f,_=None,None
    n=480; e=np.sqrt((x[:len(x)//n*n].reshape(-1,n)**2).mean(1)+1e-12); on=np.where(e>e.max()*.06)[0]; d['len']=round((on[-1]-on[0]+1)*.02,2); d['pk']=round(float(20*np.log10(np.sqrt(np.sort(x**2)[-int(.15*len(x)):].mean())+1e-9)),1)
    return p,l['id'],l['said'],d
if __name__=='__main__':
    with ProcessPoolExecutor(4) as x: R=list(x.map(one,L))
    json.dump(R,open('war_meas.json','w'),ensure_ascii=False)
    last=''
    for p,i,s,d in sorted(R,key=lambda r:(r[1],r[0])):
        if i!=last: print('==',i); last=i
        print('  ',p,d.get('len'),'f0',d.get('f0'),d.get('top'),'hnr',d.get('hnr'),'chest',d.get('chest'),'eff',d.get('eff'),'pk',d.get('pk'),'|',s[:40])

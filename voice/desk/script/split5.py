"""편 전체 대본을 통째로 읽은 녹음에서 줄마다의 자리를 찾고, 빠진 말과 또렷함을 적는다.  split5.py 이름:장면 …"""
import sys,json,os,numpy as np; sys.path[:0]=['/home/claude/check-six/tools/voice','/home/claude/work/script','/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import scenes as C,cutlines as K,ear,low
T='/home/claude/work/vox/voice/talk/'; O='/home/claude/work/script/cut/'; os.makedirs(O,exist_ok=True)
def run(name,k,show=True):
    N=C.rows(k); L,D=K.find(T+name+'.flac',[q[2] for q in N]); x=ear.load(T+name+'.flac',24000).astype('f8'); ok=[]
    for q,l in zip(N,L):
        if l: l['id']=q[1]; l['who']=q[0]; d=low.one(x[int(l['a']*24000):int(l['b']*24000)]); l.update({g:d.get(g) for g in ('f0','top','hnr','eff','F4')}); ok.append(l['ok'])
        if show: print(f'  {q[0]} {q[1]:6s}',*( [l['a'],round(l['b']-l['a'],2),'초 높이',l['f0'],'맞음',l['ok'],q[2],'|',l['heard']] if l else ['빠짐',q[2]]))
    json.dump([l for l in L if l],open(O+name+'.json','w'),ensure_ascii=False); by={}
    for l in L:
        if l and l['f0']: by.setdefault(l['who'],[]).append(l['f0'])
    print('##',name,k,round(D,1),'초 줄',len(N),'빠짐',[q[1] for q,l in zip(N,L) if not l],'또렷함',round(float(np.mean(ok or [0])),2),'높이',{w:round(float(np.median(v))) for w,v in by.items()}); return L
if __name__=='__main__':
    for a in sys.argv[1:]: run(*a.split(':'),show='-q' not in sys.argv) if ':' in a else 0

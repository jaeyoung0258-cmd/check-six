"""감정 녹음을 한눈에. 높이, 꼭대기, 걸걸함, 힘, 빠르기, 떨림(높이가 잘게 흔들리는 정도), 크기 변화"""
import sys,json,re,numpy as np,parselmouth; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/script','/home/claude/work/oldvoice']
import said,gm3,ear
M=said.table(sys.argv[1].split(',')); pre=tuple(sys.argv[2].split(',')); K=sys.argv[3].split(',') if len(sys.argv)>3 else None; R={}
for p,w in M.items():
    k=p.split('/')[1].split('_')[0]
    if p.startswith(pre) and (not K or k in K): R[p]=gm3.one((p,w))[1]
json.dump(R,open(f'eml_{sys.argv[2].split(",")[0]}.json','w'),ensure_ascii=False)
for k in sorted({p.split('/')[1].split('_')[0] for p in R}):
    print(k)
    for p in sorted(R):
        d=R[p]
        if p.split('/')[1].startswith(k+'_') and d.get('f0'): print('  ',p.split('_')[0],p.split('_')[-1][:-5],d['said'][:70],f"·맞{d.get('ok')} 빠{d.get('real')} {d.get('span')}초 틈{d.get('gap')} 높{d['f0']}/{d['top']} 쉼{d['hnr']} 움{d['f0sd']} 힘{d['eff']}")

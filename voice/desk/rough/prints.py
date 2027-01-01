import sys,json,glob,re,numpy as np; sys.path.insert(0,'/home/claude/work/ear'); import who,ear
V='/home/claude/work/vox/voice/live/'; C='Schedar storyteller-5 Umbriel Sadachbia Algieba Puck Algenib Fenrir Enceladus Rasalgethi Orus Iapetus csagent-2 Sadaltager Achird commercial-4 podcaster-10 storyteller-10 Charon commercial-8'.split(); E={}
for n in C:
    d=V+('ra_'+n if glob.glob(V+'ra_'+n) else 'ra_ko-kr-'+n); L=[who.emb(p) if hasattr(who,'emb') else None for p in sorted(glob.glob(d+'/*.flac'))]; E[n]=np.mean([l/np.linalg.norm(l) for l in L if l is not None],0); E[n]/=np.linalg.norm(E[n])
print('            '+' '.join(f'{n[:5]:>5}' for n in C))
for a in C: print(f'{a:>12}'+' '.join(f'{float(E[a]@E[b]):5.2f}' for b in C))

import json,glob,sys
Q={f.split('/')[-1]:json.load(open(f)) for f in sorted(glob.glob(sys.argv[1]),key=lambda f:int(f.split('_')[-1][:-5]))}; k=list(Q); T={a:Q[a][2] for a in k}; bad=0
for a,b in zip(k,k[1:]):
    p,q=Q[a][1],Q[b][0]; same=p['me']==q['me'] and p['cam']==q['cam']; bad+=not same; print(a,b,'이음매',same, '' if same else (p['me'],q['me']))
big=max(T.values(),key=len); print('걸음 수',{a:len(t) for a,t in T.items()})
for a in k:
    i=next((i for i,(p,q) in enumerate(zip(big,T[a])) if p!=q),None)
    if i is not None: print(a,'처음 다른 곳',big[max(0,i-1):i+2],T[a][max(0,i-1):i+2])
print('어긋난 이음매',bad)

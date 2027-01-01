"""줄마다 순위 앞쪽을 짧게. 같은 말이면 하나만.  list.py gm이름,… 줄앞머리,… [몇 개]"""
import sys,json,re; sys.path[:0]=['/home/claude/work/rough']; import pick2
R=pick2.load(sys.argv[1].split(',')); O=pick2.rank(R); pre=sys.argv[2].split(','); n=int(sys.argv[3]) if len(sys.argv)>3 else 4
json.dump(O,open('/home/claude/work/rough/rank.json','w'),ensure_ascii=False)
for k in pick2.L:
    if not any(re.fullmatch(a.replace('*','.*'),k) for a in pre): continue
    if k not in O: print(k,'없음'); continue
    print(f'{k} {pick2.N[k][0]}| {pick2.N[k][1]}'); seen=set(); m=0
    for r in O[k]:
        t=re.sub(r'[^가-힣0-9]','',r[2]); v=r[1].split('/')[0].split('_')[0]
        if (t,v) in seen: continue
        seen.add((t,v)); m+=1; print(f"  {r[0]:5.2f} {v[1]}{r[1].split('_')[-1][:-5]} {r[2]} ·맞{r[3]} 빠{r[4]} 길{r[5]} 높{r[7]}/{r[8]} 쉼{r[9]}{' ·'+r[11] if r[11] else ''}")
        if m>=n: break

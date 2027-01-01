"""여러 번 섞어 들려주고 평균을 낸다"""
import sys,json,re,os,random
sys.path.insert(0,'/home/claude/work/ear'); sys.path.insert(0,'/home/claude/work/oldvoice')
import ask,book; from join import join
def make(name,role,ids,C,times=5,strong=1,size=7,seed=1):
    """C: {이름: [파일…]}  → asks"""
    rnd=random.Random(seed); names=list(C); A=[]
    for n,ps in C.items(): join(f'{name}_{n}',ps)
    base=[n for n in names if n!='now']; lines=[book.say(i) for i in ids]
    for t in range(times+strong):
        rnd.shuffle(base); k=max(1,round(len(base)/size)); B=[base[i::k] for i in range(k)]
        for b,g in enumerate(B):
            g=g+(['now'] if 'now' in C else []); rnd.shuffle(g); q=ask.ask(f'{name}_{t}_{b}',book.WHO[role],lines,{'ABCDEFGHIJ'[i]:{'src':f'{name}_{n}'} for i,n in enumerate(g)}); q['models']=['gemini-3.1-flash-lite'] if t<times else ['gemini-4-hydrogen','gemini-3-flash-preview','gemini-3.1-flash-lite']; A.append(q)
    return A

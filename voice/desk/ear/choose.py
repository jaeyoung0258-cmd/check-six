"""줄마다 여러 번 녹음한 것 가운데 하나를 고른다. choose.py 앞이름 [장면…] → choose_<앞이름>.json {줄: [파일, 점수, …]}"""
import sys,json,os,glob,re,numpy as np
sys.path.insert(0,'/home/claude/work/ear'); from spec import tone; import book
import ear
def sino(n):
    n=int(n); D='영일이삼사오육칠팔구'; o=''
    if n==0: return '영'
    for u,w in ((10000,'만'),(1000,'천'),(100,'백'),(10,'십'),(1,'')):
        q=n//u; n%=u
        if q: o+=('' if q==1 and u>1 else sino(q) if q>9 else D[q])+w
    return o
def fixok(k,d):      # 받아쓰기의 숫자를 한글로 바꿔서 다시 견준다
    h=re.sub(r'[\d,]*\d',lambda m:sino(m[0].replace(',','')),d.get('heard',''))
    return round(max(d['ok'],ear.match(book.say(k),h)),2)
def pick(pre,most=3):
    R=json.load(open(f'/home/claude/work/ear/{pre}.json')); G={}; ROLE={}
    for p,d in R.items():
        if 'ok' not in d or 'emb' not in d: continue
        k=re.split(r'[_.]',p.split('/')[1])[0]; d['ok']=fixok(k,d); G.setdefault(k,[]).append((p,d)); ROLE[k]=book.LINES[k][0]['role']
    # 배역의 목소리 중심: 받아쓰기가 맞은 조용한 줄들로
    C={}; base={}
    for r in set(ROLE.values()):
        E=[d['emb'] for k,L in G.items() if ROLE[k]==r for p,d in L if d['ok']>.85]; F=[d['f0'] for k,L in G.items() if ROLE[k]==r and tone(k)!='shout' for p,d in L if d['ok']>.85 and d.get('f0')]
        if not E: continue
        m=np.mean(E,0); m/=np.linalg.norm(m); w=np.array(E)@m; m=np.mean([e for e,q in zip(E,w) if q>np.median(w)-.1],0); C[r]=m/np.linalg.norm(m); base[r]=np.median(F) if F else 120
    out={}
    for k,L in G.items():
        r=ROLE[k]; t=tone(k); rows=[]; best=max(d['ok'] for _,d in L); n=len(ear_script(book.say(k)))
        for p,d in L:
            sim=float(np.dot(d['emb'],C[r])); st=12*np.log2((d.get('f0') or 100)/base[r]); rate=d.get('rate') or 9; why=[]
            s=0; s-=4*max(0,.97-d['ok'])
            if d['ok']<max(.72,best-.16): s-=3; why.append('말이 틀림')
            lo=.42 if t=='shout' else .62
            if sim<lo: s-=6*(lo-sim)+.5; why.append('딴 사람')
            s+=(.6 if t=='shout' else 1.2)*min(sim,.9)
            a,b={'shout':(5.0,9.0),'quiet':(4.4,6.7),'plain':(4.8,7.4)}[t]; s-=.55*max(0,rate-b)+.45*max(0,a-rate)
            extra=d['len']-d['talk']; s-=.5*max(0,extra-1.6)      # 쓸데없이 긴 빈틈
            e=d.get('eff',-10); sd=d.get('f0sd') or 3
            if t=='shout': s+=.13*(np.clip(e,-14,0)+8)+.15*np.clip(st,0,14)-.16*max(0,st-18)+.18*np.clip(rate-5.6,-1.2,1.8)      # 비명에 가까우면 만화가 된다. 빠를수록 급하다
            elif t=='quiet': s-=.05*max(0,e+7)+.06*max(0,st-3)
            s+=.10*np.clip(sd-3,-2,4); s+=(.15 if t=='shout' else .35)*((d.get('p808') or 3)-3.6)+(.10 if t=='shout' else .25)*((d.get('ovrl') or 3)-3.1)
            if d.get('peak',0)>=.995: s-=.3
            rows.append((round(float(s),2),p,round(sim,2),rate,d['ok'],d.get('f0'),e,d['len'],' '.join(why)))
        rows.sort(reverse=True); out[k]=rows[:most]
    return out
def ear_script(s): return re.sub(r'[^가-힣]','',s)
if __name__=='__main__':
    o=pick(sys.argv[1]); json.dump(o,open(f'/home/claude/work/ear/choose_{sys.argv[1]}.json','w'),ensure_ascii=False,indent=0)
    for k,r in o.items(): print(k,tone(k),r[0][1].split('/')[1],'점수',r[0][0],'사람',r[0][2],'빠르기',r[0][3],'맞음',r[0][4],'f0',r[0][5],'세기',r[0][6],'길이',r[0][7],r[0][8])

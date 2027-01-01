"""줄마다 내뱉은 말 가운데 좋은 것을 앞으로 세운다.  국어책 티(고른 박자, 긴 쉼, 느린 말)는 빼고, 걸걸함과 움직임과 급함은 더한다"""
import sys,json,re,os,glob,numpy as np; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/script','/home/claude/work/oldvoice']
import imp,gm
N=imp.N; L=imp.book.LINES
BAD=re.compile(r'씨발|시팔|씨팔|시발|씹|좆|지랄|병신|쪽발|쪽바|(?<![가-힣])쪽 |빨갱|미친년|\(|\[|\*|쌍놈|니미|존나|졸라|쩔|개새|대박|헐')
MUST=['원호','덕수','기택','재근','문식','병길','대위','중대장','일류신','야크','미그','무스탕','세이버','승호리','평양','강릉','속초','38','낙동강','청천강','금강산','동해','대구','만주','흥남','일본','소련','어머니','형','필름','칠판','이름','감','날개','다리','나루','오백','사천','천오백','남쪽','북쪽','왼쪽','오른쪽','구름','골짜기','속도','하나','둘','셋','넷','일곱','여덟','열 ','서른','빨간','총알','합격','편지','지붕','조종간','대공포','폭탄','폭격조']
ALT={'어머니':['어머니','엄니','어무이'],'빨간':['빨간','빨갱'],'둘':['둘','두 '],'셋':['셋','세 '],'넷':['넷','네 '],'하나':['하나','한 '],'38':['38','삼팔'],'여덟':['여덟','여덜','8'],'일곱':['일곱','7'],'열 ':['열 ','열'],'다리':['다리'],'날개':['날개'],'이름':['이름'],'감':['감'],'형':['형'],'오백':['오백','500'],'사천':['사천','4천','4000','4,000'],'천오백':['천오백','1500','1,500'],'서른':['서른','30','삼십'],'대위':['대위'],'미그':['미그'],'기택':['기택']}
def role(k): s=L[k][0]; return 'tell' if imp.who(s) is imp.WHO['tell'] else s['role']
def miss(k,w):
    t=N[k][1]; return [m.strip() for m in MUST if m in t and not any(a in w for a in ALT.get(m,[m.strip()]))]
def load(names):
    R={}
    for n in names:
        for p,d in json.load(open(f'/home/claude/work/rough/gm_{n}.json')).items(): R[p]=d
    return R
def rank(R,ok=lambda p,k: True,extra={}):
    G={}
    for p,d in R.items():
        k=re.split(r'[_.]',p.split('/')[1])[0]
        if k in L and 'emb' in d and d.get('real') and ok(p,k): G.setdefault(k,[]).append((p,d))
    C={}; B={}
    for r in {role(k) for k in G}:
        q=[d for k,v in G.items() if role(k)==r for p,d in v if d['ok']>.85]; 
        if not q: q=[d for k,v in G.items() if role(k)==r for p,d in v]
        E=np.array([d['emb'] for d in q]); m=E.mean(0); m/=np.linalg.norm(m); w=E@m; m=E[w>np.median(w)-.12].mean(0); C[r]=m/np.linalg.norm(m); f=[d['f0'] for k,v in G.items() if role(k)==r and not L[k][0]['loud'] for p,d in v if d.get('f0')]; B[r]=np.median(f) if f else np.median([d['f0'] for d in q if d.get('f0')])*.72
    O={}
    for k,v in G.items():
        r=role(k); loud=bool(L[k][0]['loud']); n0=len(gm.syl(imp.bone(k))); best=max(d['ok'] for _,d in v); rows=[]
        for p,d in v:
            w=d['said']; n=len(gm.syl(w)); why=[]; s=0
            if BAD.search(w): s-=5; why.append('못 쓰는 말')
            m=miss(k,w)
            if m: s-=1.2*len(m); why.append('빠진 말 '+','.join(m))
            over=n/max(4,n0)
            if over>1.45 and n-n0>4: s-=1.6*(over-1.45)+.4; why.append('김')
            if over<.6: s-=1.2; why.append('짧음')
            s-=3.2*max(0,.93-d['ok'])
            if d['ok']<max(.66,best-.25): s-=1.2; why.append('안 들림')
            sim=float(np.dot(d['emb'],C[r])); lo=.40 if loud else .58
            if sim<lo: s-=5*(lo-sim)+.3; why.append('딴 사람')
            s+=.5*min(sim,.85); rate=d['real']; s+=.22*float(np.clip(rate-5.8,-2.5,2.2)); s-=(.55 if loud else .4)*max(0,d['gap']-(.5 if loud else .9)); s-=.25*max(0,d['span']-(3.2 if loud else 99))
            h=d.get('hnr') or 9; s+=.07*(9-float(np.clip(h,3.5,14))); mv=d.get('f0sd') or 3; s+=.09*float(np.clip(mv,1.5,7.5)-4); s+=.5*float(np.clip((d.get('iv') or .5)-.5,-.3,.3)); st=12*np.log2((d.get('top') or 120)/B[r]); e=d.get('eff') or -8
            if loud: s+=.075*float(np.clip(st,0,18))+.05*(float(np.clip(e,-14,0))+7)
            else: s-=.05*max(0,mv-9)+.05*max(0,st-16)
            if 'emb' in d and d.get('peak',0)>=.995: s-=.15
            s+=extra.get(p,0); rows.append([round(float(s),2),p,w,d['ok'],rate,d['span'],d['gap'],d.get('f0'),d.get('top'),d.get('hnr'),round(sim,2),' '.join(why)])
        rows.sort(key=lambda q:-q[0]); O[k]=rows
    return O
def show(O,K,n=3):
    for k in K:
        if k not in O: print(k,'없음'); continue
        print(f'{k} {N[k][0]}| {N[k][1]}')
        for r in O[k][:n]: print('   ',r[0],r[1],'|',r[2],'|','맞',r[3],'빠',r[4],'길',r[5],'틈',r[6],'높',r[7],r[8],'쉼',r[9],'닮',r[10],r[11])
if __name__=='__main__':
    O=rank(load(sys.argv[1].split(','))); json.dump(O,open('/home/claude/work/rough/rank.json','w'),ensure_ascii=False); show(O,sys.argv[2].split(',') if len(sys.argv)>2 else list(O))

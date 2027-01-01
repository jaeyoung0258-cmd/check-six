"""싸우는 줄을 한 자리에서 세 번씩, 점점 급하게 시킨다. 약했던 조용한 줄도 다시 녹음한다"""
import sys,json,os,numpy as np,soundfile as sf; sys.path.insert(0,'/home/claude/work/ear'); sys.path.insert(0,'/home/claude/work/oldvoice')
import book,book_en,cast,takes
C=cast.A
KEY=set('r216 r217 r218 r219 r311 r312 r313 r314 r415 r416 r417 r418 r419 r420 r421 r422 r505 r507 r510 p1 p3 g03 g31 g32 g08'.split())
def climb(pre,C,plan,roles=None,only=None,first=0):
    J=[]
    for s in book.S:
        if not s['loud'] or roles and s['role'] not in roles: continue
        L=[k for k,_ in s['lines'] if not only or k in only]
        for i in range(0,len(L),3):
            ks=L[i:i+3]
            for n,m in enumerate(plan):
                t0=first+n*3; J.append({'name':f'{pre}_{s["name"]}','models':['gemini-4-live'],'voice':C[s['role']],'system':(book_en if m=='en' else book).system(s),'take':t0,'turns':[{'id':k,'take':t0+j,'say':x} for k in ks for j,x in enumerate(book.turns(k))]})
    return J
if __name__=='__main__':
    J=climb('nd',C,['en','ko','en'])+climb('nd',C,['ko','en'],only=KEY,first=9)+climb('ne',cast.A,['en','ko'],roles=['seop'])
    CALM=set('b29 b33 b55 p2 r615 r701 r722 r723 r512 b85 r111 n33 r105 r124 r514 n64 r726 r725 r614'.split())
    J+=takes.jobs('nf',C,only=CALM,fight=(0,0),calm=(2,4)); takes.write(J); print('기다릴 시간',round(sum(len(j['turns']) for j in J)/58,1),'분')
    A=json.load(open('choose_na.json')); B=json.load(open('choose_nb.json')); V='/home/claude/work/vox/voice/'; asks=[]
    sys.path.insert(0,'/home/claude/work/ear'); from ask import ask,M
    for role,desc,K in (('seop','함원섭. 서른세 살. 비행학교 조교였다가 북쪽 미그 중대장이 된 형. 엄하지만 속정이 깊다. 낮고 짧게, 상대를 보면서 말한다. 마지막 둘은 공중전 중의 고함이다','n61 n63 n64 b62 b65 r125 r604 r610'),('kang','강문식. 스물한 살 신참 조종사. 단단하고 곧은 목소리. 공중전 중에 무전으로 고함친다','r725 r703 r705 r709 r711 r715'),('yun','윤재근. 열아홉 살 막내 조종사. 앳되고 가벼운 목소리. 앞의 둘은 차분한 말, 나머지는 공중전 중의 고함이다','r701 r724 r706 r708 r717 r719')):
        K=K.split()
        for nm,D in (('A',A),('B',B)):
            y=[]
            for k in K: x,r=sf.read(V+'live/'+D[k][0][1]); y+=[x/np.abs(x).max()*.7,np.zeros(int(r*.45))]
            sf.write(f'{V}clip/nw_{role}_{nm}.flac',np.concatenate(y),24000)
        for n in range(3): c={'A':{'src':f'nw_{role}_A'},'B':{'src':f'nw_{role}_B'}} if n%2==0 else {'A':{'src':f'nw_{role}_B'},'B':{'src':f'nw_{role}_A'}}; asks.append(ask(f'nw_{role}_{n}',desc,[book.say(k) for k in K],c))
    json.dump({'models':['gemini-4-hydrogen']+[m for m in M if m!='gemini-4-hydrogen'],'together':1,'asks':asks},open(V+'listen.json','w'),ensure_ascii=False,indent=1); print(len(asks),'번 묻기')

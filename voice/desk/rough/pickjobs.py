"""마디마다 후보를 듣는 모델들에게 들려주고 줄을 세운다.  pickjobs.py make 머리 | read 머리"""
import sys,json,os,subprocess,numpy as np,soundfile as sf,glob,collections; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import ear,post,war2
V='/home/claude/work/vox/voice/'; pre=sys.argv[2]
NOW={i:(w,n,t[0],h) for w,i,n,t,h in war2.N}
OK={'a1':('원호',),'a2':('봤어','알아'),'a3':('더','꺾어'),'a4':('쏜다',),'a5':('덕수',),'b1':('가',),'b2':('똑바로',),'b3':('밟아','줄이지'),'b4':('들어와','비켜'),'b5':('비켜','싫다'),'b6':('심덕수',),'c1':('맞았네',),'c2':('조종간',),'c3':('뛰어',),'c4':('열',),'c5':('발로',),'c6':('원호야',),'d1':('덕수야',),'d2':('대답',),'d3':('대답',),'d4':('돌아간다',)}
def cands():
    C=collections.defaultdict(list)
    for f in ('war_meas_1.json','war_meas_2.json'):
        for p,i,s,d in json.load(open('/home/claude/work/rough/'+f)):
            if '(' in s or 'with' in s or not any(k in s for k in OK[i]) or d.get('f0') is None or p.split('/')[0] in ('w4','w5','w6','x3') and p.endswith('D'): continue
            C[i].append((p,s,d))
    return C
M=['gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-flash-lite-latest','gemini-4-helium','gemini-3-flash-preview']
if __name__=='__main__' and sys.argv[1]=='make':
    C=cands(); Q=[]; MAP={}; os.makedirs(V+'clip',exist_ok=True); [os.remove(f) for f in glob.glob(V+'clip/pk_*')]
    for i,(w,n,t,h) in NOW.items():
        L=sorted(C[i],key=lambda q:q[2]['f0']+(0 if q[2]['hnr']<9 else 25)+max(0,q[2]['len']-2.5)*30)[:9]; rng=np.random.default_rng(sum(map(ord,i))); rng.shuffle(L); clips={}
        for j,(p,s,d) in enumerate(L):
            y=ear.load(V+'duet/'+p+'.flac',24000).astype('f8'); y=post.deep(y,1.05 if w=='W' else 1.09); y=y/np.abs(y).max()*.8; k=f'pk_{i}_{j}'; sf.write('/tmp/p.wav',y,24000); subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/p.wav','-ar','16000','-sample_fmt','s16',V+f'clip/{k}.flac']); clips['ABCDEFGHI'[j]]={'src':k}; MAP[k]=(p,s)
        who='편대장 원호 대위' if w=='W' else '원호의 전우 덕수 대위'; ask=f'''너는 한국 전쟁영화의 음향감독이다. 1952년 공중전 장면에서 {who}가 무전에 대고 하는 한마디를 고른다.
상황: {n}. 대사: “{t}”. 감독의 주문: {h}.
같은 배우가 여러 번 연기한 것이다. 극장에서 관객이 멋있다고 느낄, 단단하고 군인다운 테이크를 찾는다. 울먹이거나 애원하는 소리, 새된 소리, 책 읽는 소리, 만화 더빙 같은 소리, 억지로 낮게 깐 소리는 뒤로 보낸다.
best 에 좋은 것부터 셋을 글자로 적고, drop 에 쓰면 안 되는 것을 모두 적는다. why 에 첫째를 고른 까닭을 한 문장으로 적는다.'''
        sh={'type':'text','mime_type':'application/json','schema':{'type':'object','properties':{'best':{'type':'array','items':{'type':'string'}},'drop':{'type':'array','items':{'type':'string'}},'why':{'type':'string'}},'required':['best','drop','why']}}
        for m in M: Q.append({'name':f'{pre}_{i}_{m}','models':[m],'ask':ask,'clips':clips,'shape':sh})
    json.dump(MAP,open(f'/home/claude/work/rough/{pre}_map.json','w'),ensure_ascii=False); json.dump({'together':5,'models':M,'asks':Q},open(V+'listen.json','w'),ensure_ascii=False,indent=1); print(len(Q),'번',len(MAP),'조각')
if __name__=='__main__' and sys.argv[1]=='read':
    MAP=json.load(open(f'/home/claude/work/rough/{pre}_map.json')); B=json.load(open('/home/claude/work/rough/war_meas_1.json'))+json.load(open('/home/claude/work/rough/war_meas_2.json')); D={p:d for p,_,_,d in B}
    for i in NOW:
        S=collections.Counter(); why=[]; n=0
        for f in glob.glob(V+f'heard/{pre}_{i}_*.json'):
            d=json.load(open(f)); 
            try: s=json.loads(d['said'].strip().removeprefix('```json').removesuffix('```'))
            except Exception: continue
            n+=1; g=lambda k: d['clips'].get(k.strip()[:1],{}).get('src')
            for r,k in enumerate(s['best'][:3]): S[g(k)]+=(3,2,1)[r]
            for k in s['drop']: S[g(k)]-=1.5
            why.append((d['model'].replace('gemini-',''),s['best'][:3],s['why'][:70]))
        print('==',i,NOW[i][0],NOW[i][2],'답',n)
        for k,v in S.most_common(4):
            if k: p,t=MAP[k]; d=D[p]; print('   ',v,p,d.get('len'),'f0',d['f0'],d['top'],'쉼',d['hnr'],'힘',d['eff'],'|',t)

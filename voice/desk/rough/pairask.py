"""같은 장면을 통째로 읽은 벌끼리 견준다.  pairask.py make 머리 이름:시작:끝,이름:시작:끝:설명 … | read 머리"""
import sys,json,subprocess,glob,collections,random
V='/home/claude/work/vox/voice/'; M=['gemini-3-flash-preview','gemini-3.6-flash','gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-flash-lite-latest']; pre=sys.argv[2]
WHAT={'C':'1952년 겨울 새벽, 천막 안. 마흔 넘은 비행대장이 지도 앞에서 조종사들에게 다음 임무를 설명한다.','NN':'전쟁이 끝나고 몇 해 뒤의 밤. 늙어 가는 조종사가 마주 앉은 한 사람에게 지난 일을 이야기한다. 중간부터는 형이 동생에게 말한다.','HD':'1944년 대구 하늘. 비행을 가르치는 형이 학생들과 모의 공중전을 하며 무전으로 말한다. 뒤에는 덕수라는 학생이 형을 이긴다.','DW2':'1951년과 1952년. 친한 전투기 조종사 둘이 무전으로 이야기하며 날아가다가 적기와 싸운다.'}
if sys.argv[1]=='make':
    Q=[]
    for a in sys.argv[3:]:
        k,l=a.split('='); L=[x.split(':') for x in l.split(',')]
        for n,s,e in L: subprocess.run(['ffmpeg','-v','error','-y','-ss',s,'-to',e,'-i',V+f'talk/{n}.flac','-ac','1','-ar','16000','-sample_fmt','s16',V+f'clip/pr_{n}.flac'],check=True)
        for i,m in enumerate(M):
            o=[x[0] for x in L]; random.Random(i*13+len(k)).shuffle(o); K='ABCD'[:len(o)]; T={'type':'object','properties':{x:{'type':'string'} for x in K},'required':list(K)}
            ask=f'''너는 한국 전쟁영화의 감독이다. 같은 대본을 두 배우 조가 통째로 연기한 녹음을 듣고 한쪽을 고른다.
장면: {WHAT[k]}
감독이 바라는 것: 낮고 거친 진짜 군인의 말. 사람이 사람에게 하는 말처럼 들려야 한다. 책 읽는 소리, 아나운서, 내레이션, 만화 더빙, 가벼운 목소리는 안 된다.
칭찬하지 말고 들리는 대로만 판단해라. rank 에 좋은 것부터 글자를 늘어놓는다. notes 에는 글자마다 어떻게 들리는지와 제일 어색한 말을 두 문장으로 적는다.'''
            Q.append({'name':f'{pre}_{k}_{m}','models':[m],'ask':ask,'clips':{x:{'src':'pr_'+n} for x,n in zip(K,o)},'shape':{'type':'text','mime_type':'application/json','schema':{'type':'object','properties':{'rank':{'type':'array','items':{'type':'string'}},'notes':T},'required':['rank','notes']}}})
    json.dump({'together':3,'models':[],'asks':Q},open(V+'listen.json','w'),ensure_ascii=False,indent=1); print(len(Q),'번')
else:
    for p in sorted(glob.glob(V+f'heard/{pre}_*.json')):
        d=json.load(open(p)); s=json.loads(d['said'].strip().removeprefix('```json').removesuffix('```')); g=lambda k:d['clips'].get(k.strip()[:1],{}).get('src','?')[3:]; print('##',p.split('/')[-1][:-5],' > '.join(g(k) for k in s['rank']))
        for k in s['notes']: print('     ',g(k),s['notes'][k][:200])
    for p in glob.glob(V+f'heard/err_{pre}_*.txt'): print(p.split('/')[-1],open(p).read()[:100])

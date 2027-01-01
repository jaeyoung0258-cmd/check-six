"""여러 벌을 한꺼번에 들려주고 줄 세우게 한다.  rankjobs.py make 머리 이름 … | read 머리"""
import sys,json,subprocess,glob,collections
V='/home/claude/work/vox/voice/'; pre=sys.argv[2]
M=['gemini-4-helium','gemini-helium','gemini-3.8-flash','gemini-3.6-flash','gemini-3-flash-preview','gemini-3.5-flash-lite','gemini-3.1-flash-lite']
if sys.argv[1]=='make':
    N=sys.argv[3:]; import random
    for t in N: subprocess.run(['ffmpeg','-v','error','-y','-i',f'/home/claude/work/ear/sample_{t}.wav','-ac','1','-ar','16000','-sample_fmt','s16',V+f'clip/rk_{t}.flac'],check=True)
    ASK=f'''너는 한국 전쟁영화의 음향감독이다. 같은 대본을 {len(N)}가지로 연기한 무전 녹음을 듣고, 극장에 걸 하나를 고른다.
장면: 1952년 평양 하늘. 빨간 코 미그가 편대장 원호의 뒤에 붙고, 전우 덕수가 총알 앞으로 끼어들어 대신 맞는다. 덕수는 못 나오고, 원호는 남은 편대를 데리고 돌아간다.
감독이 바라는 것: 낮고 굵은 군인의 목소리. 이를 악물고 짧게 받아치는 실전 무전. 멋있고 숨 막혀야 한다. 흐느끼거나 애원하는 소리, 새된 소리, 만화 더빙 소리, 책 읽는 소리, 예고편 내레이션 소리는 안 된다.
칭찬하지 말고 들리는 대로만 판단해라. rank 에 좋은 것부터 글자를 모두 늘어놓는다. notes 에는 글자마다 가장 큰 흠 하나를 몇 초의 누구 말인지와 함께 적는다. why 에는 첫째를 고른 까닭을 한 문장으로 적는다.'''
    Q=[]
    for i,m in enumerate(M):
        o=N[:]; random.Random(i*7+3).shuffle(o); K='ABCDEFGHIJ'[:len(o)]
        sh={'type':'text','mime_type':'application/json','schema':{'type':'object','properties':{'rank':{'type':'array','items':{'type':'string'}},'notes':{'type':'object','properties':{k:{'type':'string'} for k in K},'required':list(K)},'why':{'type':'string'}},'required':['rank','notes','why']}}
        Q.append({'name':f'{pre}_{m}','models':[m],'ask':ASK,'clips':{k:{'src':'rk_'+t} for k,t in zip(K,o)},'shape':sh})
    json.dump({'together':4,'models':[],'asks':Q},open(V+'listen.json','w'),ensure_ascii=False,indent=1); print(len(Q),'번')
else:
    S=collections.Counter(); n=0
    for p in sorted(glob.glob(V+f'heard/{pre}_*.json')):
        d=json.load(open(p))
        try: s=json.loads(d['said'].strip().removeprefix('```json').removesuffix('```'))
        except Exception as e: print(p,repr(e)); continue
        g=lambda k: d['clips'].get(k.strip()[:1],{}).get('src','?').replace('rk_','').replace('dry_',''); R=[g(k) for k in s['rank']]; n+=1; print('##',d['model'],' > '.join(R),'|',s['why'][:160])
        for k,v in s['notes'].items(): print('     ',g(k),v[:150])
        for i,k in enumerate(R): S[k]+=len(R)-i
    print('합계',n,S.most_common())
    for p in glob.glob(V+f'heard/err_{pre}_*.txt'): print(p.split('/')[-1],open(p).read()[:120])

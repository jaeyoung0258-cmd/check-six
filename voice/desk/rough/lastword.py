"""덕수의 마지막 두 마디를 녹음마다 견준다.  lastword.py make | read"""
import sys,json,subprocess,glob,collections,random,numpy as np,soundfile as sf; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
V='/home/claude/work/vox/voice/'; N=['g21','g22','g23','f21','f22']; M=['gemini-4-helium','gemini-helium','gemini-3.6-flash','gemini-3-flash-preview','gemini-3.5-flash-lite','gemini-3.1-flash-lite']
if sys.argv[1]=='make':
    import film8 as F; import warmix as Z
    for s in N:
        y5=F.part('c5',s,1.04,1.0); y6=F.part('c6',s,1.04,1.0); a=Z.line(y5,-2,.10,back='fire',under=-20,dirt=-14,pre=.3,post_=.2,sh=.08,seed=5); b=Z.line(y6,-1,.13,back='fire',under=-21,dirt=-14,pre=.3,post_=.2,snap=.5,sh=.08,seed=6)
        z=np.concatenate([a,np.zeros(int(.7*F.R)),b,np.zeros(int(.3*F.R))]); z=z/np.abs(z).max()*.8; sf.write(f'/home/claude/work/ear/sample_lw_{s}.wav',z,F.R); subprocess.run(['ffmpeg','-v','error','-y','-i',f'/home/claude/work/ear/sample_lw_{s}.wav','-ac','1','-ar','16000','-sample_fmt','s16',V+f'clip/lw_{s}.flac'],check=True)
    ASK='''너는 한국 전쟁영화의 음향감독이다. 같은 대사를 다섯 가지로 연기한 무전 녹음을 듣고 하나를 고른다.
1952년 평양 하늘. 전투기 조종사 덕수가 친구 원호를 대신해 총알을 맞았다. 덮개가 안 열려서 빠져나올 수 없다. 덕수가 담담하게 말한다. "안 되겠다." 잠시 뒤 마지막으로 말한다. "원호야. 뒤 조심해. 그놈 아직 있다."
감독이 바라는 것: 낮은 군인의 목소리. 겁내지 않고, 울먹이지 않고, 친구 걱정만 한다. 짧고 담담한데 듣는 사람 가슴이 철렁해야 한다. 책 읽는 소리, 만화 더빙 소리, 웅얼거려서 못 알아듣는 소리는 안 된다.
칭찬하지 말고 들리는 대로만 판단해라. rank 에 좋은 것부터 글자를 모두 늘어놓는다. notes 에는 글자마다 어떻게 들리는지 한 문장으로 적는다. heard 에는 글자마다 들리는 그대로 받아 적는다.'''
    Q=[]
    for i,m in enumerate(M):
        o=N[:]; random.Random(i*5+1).shuffle(o); K='ABCDE'; T={'type':'object','properties':{k:{'type':'string'} for k in K},'required':list(K)}
        Q.append({'name':f'lw_{m}','models':[m],'ask':ASK,'clips':{k:{'src':'lw_'+t} for k,t in zip(K,o)},'shape':{'type':'text','mime_type':'application/json','schema':{'type':'object','properties':{'rank':{'type':'array','items':{'type':'string'}},'notes':T,'heard':T},'required':['rank','notes','heard']}}})
    json.dump({'together':3,'models':[],'asks':Q},open(V+'listen.json','w'),ensure_ascii=False,indent=1); print(len(Q),'번')
else:
    S=collections.Counter()
    for p in sorted(glob.glob(V+'heard/lw_*.json')):
        d=json.load(open(p)); s=json.loads(d['said'].strip().removeprefix('```json').removesuffix('```')); g=lambda k:d['clips'][k.strip()[:1]]['src'][3:]; R=[g(k) for k in s['rank']]; print('##',d['model'],' > '.join(R))
        for k in s['notes']: print('    ',g(k),s['notes'][k][:150],'|',s['heard'].get(k,'')[:80])
        for i,k in enumerate(R): S[k]+=len(R)-i
    print(S.most_common()); [print(p.split('/')[-1],open(p).read()[:110]) for p in glob.glob(V+'heard/err_lw_*.txt')]

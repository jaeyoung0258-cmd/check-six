"""두 줄의 후보를 들려주고 줄 세우게 한다.  fix1ask.py make | read"""
import sys,json,subprocess,glob,collections,random,numpy as np,soundfile as sf; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
V='/home/claude/work/vox/voice/'; M=['gemini-3-flash-preview','gemini-3.6-flash','gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-4-helium','gemini-flash-lite-latest']
W=['a10/r451a_0','a10/r451a_1','a01/r451a_3','b10/r451b_1','b01/r451b_3','c10/r451c_1','c01/r451c_3','d01/r451d_1','d10/r451d_0','e10/r451e_0','e10/r451e_3','e01/r451e_2','e00/r451e_2']
D=['a01/r433a_1','a01/r433a_2','a01/r433a_0','a10/r433a_1','b10/r433b_0','b10/r433b_2','b01/r433b_3','c10/r433c_0','c01/r433c_0','a00/r433a_3']
R=json.load(open('fix1.json')); BY={r['n']:r for r in R}
def shape(n,kind):
    import warmix as Z; r=BY[f'x1{kind}_'+n]; f=V+'live/'+r['n']+'.flac'; B=r['B']
    if kind=='w':
        a,b=B[0][0],B[-1][1]; y=Z.cut(f,[(max(0,a-.03),b+.12,0,1.0,0)],1.04); return Z.seat(y,-1,sh=.07,seed=3,roar=-29)
    Q=[list(B[0])]      # 짧은 틈은 붙이고, 긴 틈은 줄여서 쏟아 내게
    for p in B[1:]:
        if p[0]-Q[-1][1]<.10: Q[-1][1]=p[1]
        else: Q.append(list(p))
    y=Z.cut(f,[(max(0,a-.02),b+(.03 if i+1<len(Q) else .14),.035 if i+1<len(Q) else 0,1.12,0) for i,(a,b) in enumerate(Q)],1.0); return Z.line(y,.5,sh=.10,dirt=-12,seed=5)
if sys.argv[1]=='make':
    Q=[]
    for kind,L in (('w',W),('d',D)):
        for n in L:
            z=shape(n,kind); z=z/np.abs(z).max()*.8; t=f"fx_{kind}_{n.replace('/','_')}"; sf.write(f'/tmp/{t}.wav',z,32000); subprocess.run(['ffmpeg','-v','error','-y','-i',f'/tmp/{t}.wav','-ac','1','-ar','16000','-sample_fmt','s16',V+f'clip/{t}.flac'],check=True); print(kind,n,round(len(z)/32000,2),'초')
        for i,m in enumerate(M):
            o=L[:]; random.Random(i*11+len(L)).shuffle(o); K='ABCDEFGHIJKLMNOP'[:len(o)]; T={'type':'object','properties':{k:{'type':'string'} for k in K},'required':list(K)}
            ask=('''너는 한국 전쟁영화의 감독이다. 같은 대사를 여러 번 연기한 무전 녹음을 듣고 하나를 고른다.
1952년 평양 하늘. 전투기 편대장 원호를 살리려고 제일 친한 친구가 대신 총을 맞고 떨어졌다. 세 번 불렀는데 대답이 없다. 원호는 남은 부하 둘을 데리고 돌아가야 한다. 그가 명령한다. "전원, 남쪽으로. 돌아간다."
감독이 바라는 것: 명령인데 명령으로만 들리면 안 된다. 떠나기 싫은 마음, 자기가 못 지켰다는 죄책감, 부하들 앞에서 무너지지 않으려는 안간힘이 한꺼번에 들려야 한다. 그렇다고 울거나 흐느끼거나 목소리를 일부러 떨면 안 된다. 낮은 군인의 목소리여야 한다.''' if kind=='w' else '''너는 한국 전쟁영화의 감독이다. 같은 대사를 여러 번 연기한 무전 녹음을 듣고 하나를 고른다.
1952년 평양 하늘의 공중전. 친구 원호의 뒤에 적기가 바짝 붙었고 1초 뒤면 쏜다. 덕수가 무전에 대고 외친다. "더! 더 꺾어! 안 떨어져!" (순서가 조금 다른 것도 있다)
감독이 바라는 것: 진짜로 급한 사람의 소리. 숨 쉴 틈 없이 쏟아 내고, 말이 생각보다 먼저 튀어나온다. 거친 군인의 고함이다. 또박또박 읽는 소리, 새된 비명, 만화 더빙 소리는 안 된다.''')+'''
칭찬하지 말고 들리는 대로만 판단해라. rank 에 좋은 것부터 글자를 모두 늘어놓는다. notes 에는 글자마다 어떻게 들리는지 한 문장으로 적는다.'''
            Q.append({'name':f'fx_{kind}_{m}','models':[m],'ask':ask,'clips':{k:{'src':f"fx_{kind}_{n.replace('/','_')}"} for k,n in zip(K,o)},'shape':{'type':'text','mime_type':'application/json','schema':{'type':'object','properties':{'rank':{'type':'array','items':{'type':'string'}},'notes':T},'required':['rank','notes']}}})
    json.dump({'together':4,'models':[],'asks':Q},open(V+'listen.json','w'),ensure_ascii=False,indent=1); print(len(Q),'번')
else:
    for kind in 'wd':
        S=collections.Counter(); N=collections.defaultdict(list); n=0
        for p in sorted(glob.glob(V+f'heard/fx_{kind}_*.json')):
            d=json.load(open(p)); s=json.loads(d['said'].strip().removeprefix('```json').removesuffix('```')); g=lambda k:d['clips'].get(k.strip()[:1],{}).get('src','?')[5:]; R_=[g(k) for k in s['rank']]; n+=1; print('##',kind,d['model'],' > '.join(R_[:6]))
            for k in s['notes']: N[g(k)].append(s['notes'][k][:120])
            for i,k in enumerate(R_): S[k]+=len(R_)-i
        print('합계',n,S.most_common())
        for k,_ in S.most_common(6): print('  ',k); [print('      ',t) for t in N[k]]
    for p in glob.glob(V+'heard/err_fx_*.txt'): print(p.split('/')[-1],open(p).read()[:100])

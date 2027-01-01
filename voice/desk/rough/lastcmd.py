"""원호의 마지막 명령을 같은 목소리(3.8 음성 모델)의 녹음들에서 고른다.  lastcmd.py make | read"""
import sys,json,subprocess,glob,collections,random,numpy as np,soundfile as sf; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
V='/home/claude/work/vox/voice/'; M=['gemini-flash-lite-latest','gemini-3.1-flash-lite','gemini-3.5-flash-lite','gemini-3-flash-preview','gemini-3.1-flash-lite-preview','gemini-4-helium']; C=['g21','g23','g17','g12','g22','g16','g13','f22','f17','f12','f11','g15']
def make(n,hold=2.3,slow=.92,soft=-2.5,mid=1.0):
    import warmix as Z,assemble as A
    p,parts,_=A.one('d4',n); a,b,c=parts[0],parts[1],parts[-1]; r=24000
    x=Z.cut(p,[(max(0,a[0]-.04),a[1]+.10,min(mid,max(.25,b[0]-a[1]-.14)),1.0,0),(b[0]-.04,b[1]+.12,0,1.0,0)],1.04); y=Z.cut(p,[(c[0]-.05,c[1]+.18,0,slow,soft)],1.04); return x,y
if __name__=='__main__' and sys.argv[1]=='make':
    import warmix as Z; L=[]
    for n in C:
        x,y=make(n); s=np.concatenate([x,np.zeros(int(1.2*24000)),y]); z=Z.seat(s,-1,sh=.06,seed=3,roar=-30); z=z/np.abs(z).max()*.8; sf.write(f'/tmp/lc_{n}.wav',z,Z.R); subprocess.run(['ffmpeg','-v','error','-y','-i',f'/tmp/lc_{n}.wav','-ac','1','-ar','16000','-sample_fmt','s16',V+f'clip/lc_{n}.flac'],check=True); L.append((n,round(len(z)/Z.R,2)))
    print(L); Q=[]
    for i,m in enumerate(M):
        o=C[:]; random.Random(i*17+5).shuffle(o); K='ABCDEFGHIJKL'[:len(o)]; T={'type':'object','properties':{k:{'type':'string'} for k in K},'required':list(K)}
        ask='''너는 한국 전쟁영화의 감독이다. 같은 대사를 여러 번 연기한 무전 녹음을 듣고 하나를 고른다.
1952년 평양 하늘. 전투기 편대장 원호를 살리려고 제일 친한 친구가 대신 총을 맞고 떨어졌다. 세 번 불렀는데 대답이 없다. 원호는 남은 부하 둘을 데리고 돌아가야 한다. 그가 명령한다. "전원, 남쪽으로." 그리고 한참 말을 못 하다가 "돌아간다."
감독이 바라는 것: 명령인데 명령으로만 들리면 안 된다. 떠나기 싫은 마음, 자기가 못 지켰다는 죄책감, 부하들 앞에서 무너지지 않으려는 안간힘이 한꺼번에 들려야 한다. 그렇다고 울거나 흐느끼거나 일부러 떨면 안 된다.
칭찬하지 말고 들리는 대로만 판단해라. rank 에 좋은 것부터 글자를 모두 늘어놓는다. notes 에는 글자마다 어떻게 들리는지 한 문장으로 적는다.'''
        Q.append({'name':f'lc_{m}','models':[m],'ask':ask,'clips':{k:{'src':'lc_'+n} for k,n in zip(K,o)},'shape':{'type':'text','mime_type':'application/json','schema':{'type':'object','properties':{'rank':{'type':'array','items':{'type':'string'}},'notes':T},'required':['rank','notes']}}})
    json.dump({'together':6,'models':[],'asks':Q},open(V+'listen.json','w'),ensure_ascii=False,indent=1); print(len(Q),'번')
elif __name__=='__main__':
    S=collections.Counter(); N=collections.defaultdict(list)
    for p in sorted(glob.glob(V+'heard/lc_*.json')):
        d=json.load(open(p)); s=json.loads(d['said'].strip().removeprefix('```json').removesuffix('```')); g=lambda k:d['clips'].get(k.strip()[:1],{}).get('src','?')[3:]; R=[g(k) for k in s['rank']]; print('##',d['model'],' > '.join(R))
        for k in s['notes']: N[g(k)].append(s['notes'][k][:130])
        for i,k in enumerate(R): S[k]+=len(R)-i
    print(S.most_common())
    for k,_ in S.most_common(7): print('  ',k); [print('      ',t) for t in N[k]]
    for p in glob.glob(V+'heard/err_lc_*.txt'): print(p.split('/')[-1],open(p).read()[:100])

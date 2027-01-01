"""부르는 말 뒤에 붙여서, 마지막 명령을 앞뒤 흐름 속에서 고른다.  lastcmd2.py make | read"""
import sys,json,subprocess,glob,collections,random,os,numpy as np,soundfile as sf; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
V='/home/claude/work/vox/voice/'; M=['gemini-flash-lite-latest','gemini-3.1-flash-lite','gemini-3.5-flash-lite','gemini-3-flash-preview','gemini-3.1-flash-lite-preview','gemini-3-flash-preview','gemini-3.5-flash-lite']
C={'f17':('f17','f17'),'f11':('f11','f11'),'g12':('g12','g12'),'f22':('f22','f22'),'g13':('g13','g13'),'f17_f11':('f17','f11'),'f17_g13':('f17','g13'),'g13_f17':('g13','f17'),'g12_f11':('g12','f11'),'f11_f17':('f11','f17')}
def part(n,which,slow=.92,mid=1.0):
    import warmix as Z,assemble as A
    p,parts,_=A.one('d4',n); a,b,c=parts[0],parts[1],parts[-1]
    if which=='head': return Z.cut(p,[(max(0,a[0]-.04),a[1]+.10,min(mid,max(.25,b[0]-a[1]-.14)),1.0,0),(b[0]-.04,b[1]+.12,0,1.0,0)],1.04)
    return Z.cut(p,[(c[0]-.05,c[1]+.18,0,slow,-1.5)],1.04)
if __name__=='__main__' and sys.argv[1]=='make':
    import warmix as Z,ear; from scipy.signal import resample_poly; R=Z.R; O='/home/claude/work/takes/out/'
    lib={k:sf.read(O+k+'.wav')[0] for k in ('r449','r450','r456')}; lib={k:(v.mean(1) if v.ndim>1 else v) for k,v in lib.items()}
    for n,(h,t) in C.items():
        x,y=part(h,'head'),part(t,'tail'); hx=Z.seat(x,-1,sh=.06,seed=3,roar=-29); ty=Z.seat(y,-2,sh=.06,seed=4,roar=-29); s=[lib['r449'],np.zeros(int(.5*R)),lib['r450'],np.zeros(int(1.1*R)),lib['r456'],np.zeros(int(1.0*R)),hx,np.zeros(int(1.5*R)),ty,np.zeros(int(.3*R))]; z=np.concatenate(s); z=z/np.abs(z).max()*.85
        sf.write(f'/tmp/lk_{n}.wav',z,R); subprocess.run(['ffmpeg','-v','error','-y','-i',f'/tmp/lk_{n}.wav','-ac','1','-ar','16000','-sample_fmt','s16',V+f'clip/lk_{n}.flac'],check=True); print(n,'머리',round(len(hx)/R,2),'꼬리',round(len(ty)/R,2),'모두',round(len(z)/R,1))
    Q=[]
    for i,m in enumerate(M):
        o=list(C); random.Random(i*31+9).shuffle(o); K='ABCDEFGHIJKL'[:len(o)]; T={'type':'object','properties':{k:{'type':'string'} for k in K},'required':list(K)}
        ask='''너는 한국 전쟁영화의 감독이다. 같은 장면의 끝을 여러 번 녹음한 것을 듣고 하나를 고른다. 앞부분(친구를 두 번 부르고, 부하가 "대위님." 하고 부르는 데까지)은 모두 같고, 그 뒤에 원호가 하는 마지막 명령 "전원, 남쪽으로." "돌아간다."만 다르다.
1952년 평양 하늘. 전투기 편대장 원호를 살리려고 제일 친한 친구가 대신 총을 맞고 떨어졌다. 불러도 대답이 없다. 부하가 조심스럽게 부른다. 원호는 남은 부하들을 데리고 돌아가야 한다.
감독이 바라는 것 둘. 하나, 앞에서 친구를 부르던 사람과 똑같은 사람이 이어서 말하는 것으로 들려야 한다. 둘, 떠나기 싫은 마음과 못 지켰다는 죄책감과 부하들 앞에서 무너지지 않으려는 안간힘이 명령 한마디에 한꺼번에 들려야 한다. 울거나 흐느끼거나 일부러 떨면 안 되고, 밋밋하게 읽어도 안 된다.
칭찬하지 말고 들리는 대로만 판단해라. rank 에 좋은 것부터 글자를 모두 늘어놓는다. notes 에는 글자마다 마지막 명령이 어떻게 들리는지 한 문장으로 적는다.'''
        Q.append({'name':f'lk{i}_{m}','models':[m],'ask':ask,'clips':{k:{'src':'lk_'+n} for k,n in zip(K,o)},'shape':{'type':'text','mime_type':'application/json','schema':{'type':'object','properties':{'rank':{'type':'array','items':{'type':'string'}},'notes':T},'required':['rank','notes']}}})
    json.dump({'together':7,'models':[],'asks':Q},open(V+'listen.json','w'),ensure_ascii=False,indent=1); print(len(Q),'번')
elif __name__=='__main__':
    S=collections.Counter(); N=collections.defaultdict(list)
    for p in sorted(glob.glob(V+'heard/lk[0-9]_*.json')):
        d=json.load(open(p)); s=json.loads(d['said'].strip().removeprefix('```json').removesuffix('```')); g=lambda k:d['clips'].get(k.strip()[:1],{}).get('src','?')[3:]; R=[g(k) for k in s['rank']]; print('##',d['model'],' > '.join(R))
        for k in s['notes']: N[g(k)].append(s['notes'][k][:120])
        for i,k in enumerate(R): S[k]+=len(R)-i
    print(S.most_common())
    for k,_ in S.most_common(5): print('  ',k); [print('      ',t) for t in N[k]]
    for p in glob.glob(V+'heard/err_lk*.txt'): print(p.split('/')[-1],open(p).read()[:100])

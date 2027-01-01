"""장면 통째로 견주게 한다.  judge.py 머리 가 나 [모델 …]   (가, 나는 ear/sample_<이름>.wav)"""
import sys,json,subprocess
pre,a,b=sys.argv[1:4]; M=sys.argv[4:] or ['gemini-4-helium','gemini-3.8-flash','gemini-3.6-flash','gemini-helium','gemini-3-flash-preview']
V='/home/claude/work/vox/voice/'
for t in (a,b): subprocess.run(['ffmpeg','-v','error','-y','-i',f'/home/claude/work/ear/sample_{t}.wav','-ac','1','-ar','16000','-sample_fmt','s16',V+f'clip/sc_{t}.flac'],check=True)
ASK='''너는 한국 전쟁영화의 음향감독이다. 아래 소리들은 같은 장면의 녹음이다. 1952년 평양 하늘, 전투기 조종사 원호와 덕수의 무전이다. 빨간 코 미그가 원호 뒤에 붙고, 덕수가 대신 총알을 맞고 떨어진다.
칭찬하지 말고 들리는 대로만 판단해라. 각 녹음마다 0에서 10까지 점수를 준다.
cry 흐느끼거나 애원하거나 울먹이는 정도, soldier 단단하고 군인다운 정도, cool 멋있는 정도, tense 숨 막히는 정도, read 책 읽는 것처럼 들리는 정도, human 진짜 배우 같은 정도, clear 말을 알아듣는 정도.
bad 에는 제일 어색하게 들리는 순간을 넷, 몇 초인지와 누구의 어떤 말인지, 왜 그런지 적는다. fix 에는 극장에서 통하려면 무엇을 바꿔야 하는지 두 문장으로 적는다. better 에는 극장에 걸 쪽을 글자로 적는다.'''
one={'type':'object','properties':{**{k:{'type':'integer'} for k in ('cry','soldier','cool','tense','read','human','clear')},'bad':{'type':'array','items':{'type':'object','properties':{'sec':{'type':'number'},'why':{'type':'string'}},'required':['sec','why']}},'fix':{'type':'string'}},'required':['cry','soldier','cool','tense','read','human','clear','bad','fix']}
sh={'type':'text','mime_type':'application/json','schema':{'type':'object','properties':{'A':one,'B':one,'better':{'type':'string'}},'required':['A','B','better']}}
Q=[]
for i,m in enumerate(M): o=(a,b) if i%2 else (b,a); Q.append({'name':f'{pre}_{m}','models':[m],'ask':ASK,'clips':{'A':{'src':'sc_'+o[0]},'B':{'src':'sc_'+o[1]}},'shape':sh})
json.dump({'together':4,'models':[],'asks':Q},open(V+'listen.json','w'),ensure_ascii=False,indent=1); print(len(Q),'번')

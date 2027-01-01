"""군인 목소리로 녹음하는 작업표를 만든다. 낮고 굵게, 껄렁대지 않게. 상황과 할 말을 주고 입에 붙는 말로 한 번"""
import sys,json,re; sys.path[:0]=['/home/claude/work/script','/home/claude/work/oldvoice','/home/claude/work/rough']; import soldier,book
N={k:v.split('|',1) for k,v in soldier.N.items()}
BASE='''너는 영화배우다. 한국전쟁을 그린 전쟁영화에서 군인 역을 맡았다. 지금 그 목소리를 녹음한다.
[배역] {who}
[목소리] 아주 낮고 굵다. 가슴 밑바닥에서 울리는 저음이다. 몇 해를 전쟁터에서 명령하고 소리치느라 목이 쉬어서, 낮은 소리 밑에 거친 쇳소리가 깔린다. 가볍거나 높게 뜨거나 곱거나 코에 걸린 소리는 절대 내지 않는다.
[태도] 직업 군인이다. 허리가 꼿꼿하고 눈빛이 흔들리지 않는다. 말이 짧고 단단하다. 건들거리지 않고 껄렁대지 않는다. 동네 양아치나 깡패처럼 들리면 실패다. 감정은 안으로 누른다.
[말투] 글을 읽는 게 아니라 입에서 나오는 말이다. 한 덩어리로 붙일 데는 붙이고, 힘줄 낱말 하나만 누른다. 말끝을 끌지 않는다. 글자를 고르게 읽으면 실패다. 아나운서, 성우, 내레이터, 책 읽는 소리가 나도 실패다.
[장면] {where}
[하는 법] 내가 상황과 할 말을 준다. 뜻, 이름, 숫자는 그대로 두고, 그 군인의 입에 붙는 말로 딱 한 번 말한다. {how} 준 말보다 길어지면 안 된다. 욕은 준 말에 있는 것만 한다. 괄호 지문, 소리 설명, 대답, 해설은 절대 입 밖에 내지 않는다.'''
HOT='지금은 공중전 한가운데다. 엔진과 총소리를 뚫고 무전에 대고 소리친다. 새된 비명이 아니라 배에서 터지는 굵은 고함이다. 급해서 말이 짧게 끊기고 앞말과 뒷말이 붙는다. 한 줄을 2초 안팎에 끝낸다.'
COOL='서두르지도 늘어지지도 않는다.'
WHO={'won':'함원호 대위. 전투기 조종사. 말수가 적고 속을 드러내지 않는다. 낮게, 할 말만 한다. 급하면 배 밑에서 굵은 고함이 터진다.','tell':'함원호. 전쟁이 끝나고 몇 해 뒤다. 그때의 전우 앞에 앉아서 지난 일을 이야기한다. 낮게 누르는데 감정이 새어 나온다.','deok':'심덕수 대위. 원호의 제일 친한 전우다. 배짱 좋고 농담도 하지만 어디까지나 군인이다. 굵고 힘찬 목소리다. 웃음기가 있어도 가볍게 뜨지 않는다.','seop':'함원섭. 원호의 형이다. 비행학교 조교였고 나중에 미그 중대장이 된다. 엄격하고 말이 짧다. 낮고 굵은 목소리로 명령한다. 속정은 깊지만 드러내지 않는다.','choi':'최 소령. 마흔이 넘은 전투기 대장이다. 산전수전 다 겪었다. 동굴처럼 낮고 쉰 목소리로 무겁게 말한다. 그래도 늘어지지 않는다.','tower':'강릉 기지의 관제 상사. 굵은 목소리로 짧고 또렷하게 알린다. 급해지면 목에 힘이 들어간다. 조종사들에게는 존댓말을 쓴다.','oh':'오기택 중위. 원호를 따르는 젊은 장교다. 씩씩하고 굵은 목소리다. 급하면 목이 터져라 외친다. 원호를 대위님이라고 부른다.','bomb':'폭격조 조장. 노련한 대위다. 거칠고 굵은 목소리다.','yun':'윤재근 소위. 막내지만 씩씩한 군인이다. 젊고 굵은 목소리다. 원호를 대위님이라고 부른다.','kang':'강문식 소위. 단단하고 곧은 군인이다. 굵고 짧게 말한다. 원호를 대위님이라고 부른다.','cho':'조병길 소위. 순하고 말수가 적다. 낮은 목소리다. 겁이 나면 숨이 찬다. 원호를 대위님이라고 부른다.','n1':'리길남. 북쪽 미그 중대의 신참 조종사. 젊고 굵은 목소리다. 겁이 나도 군인답게 외친다. 중대장을 중대장 동지라고 부른다.','n2':'박춘일. 북쪽 미그 중대의 신참 조종사. 씩씩하고 굵은 목소리로 보고한다. 중대장을 중대장 동지라고 부른다.','n3':'최만복. 북쪽 미그 중대의 막내. 낮은 목소리인데 겁에 질려 숨이 차다. 중대장을 중대장 동지라고 부른다.'}
K=list(book.T); NAME={'W':'원호','D':'덕수','C':'최 소령','T':'관제','O':'오기택','B':'폭격조','S':'중대장','H':'형','R':'리길남','P':'박춘일','M':'최만복','Y':'윤재근','K':'강문식','J':'조병길'}
NUM=lambda t:t.replace('1944년','천구백사십사 년').replace('1월 12일','일월 십이일').replace('1월 15일','일월 십오일').replace('38도선','삼팔도선').replace('38선','삼팔선').replace('49년','사십구 년').replace('48년','사십팔 년').replace('51년','오십일 년').replace('3킬로','삼 킬로').replace('3초','삼 초').replace('3월','삼월').replace('8월','팔월').replace('5월','오월')
def cue(k):
    i=K.index(k)
    for j in (i-1,i-2):
        if j>=0 and k[0]=='r' and K[j][:2]==k[:2] and N[K[j]][0]!=N[k][0] and N[K[j]][0] in NAME: w,t=N[K[j]]; return f'[방금 들은 말] {NAME[w]}: “{t}”\n'
    return ''
def role(s): return 'tell' if s['role']=='won' and N[s['lines'][0][0]][0]=='w' else s['role']
def system(s): return BASE.format(who=WHO[role(s)],where=s['scene'].replace(' 서두르지 않는다.','').replace('술자리에서 옛날이야기를 꺼내듯 ',''),how=HOT if s['loud'] else COOL)
def bone(k): return NUM(N[k][1]).replace('네가','니가').replace('네 뒤','니 뒤').replace('네 거','니 거').replace('네 눈','니 눈').replace(',','').rstrip('.')
A=['','한 번 더. 더 낮게, 배에 힘을 더 주고.\n','한 번 더. 이번엔 준 말을 그대로 따라 하지 마라. 뜻만 살려서, 지금 막 떠오른 네 말로 짧게 던져라. 껄렁대지는 마라.\n','한 번 더. 이번에도 네 말로. 조금 더 빠르게, 더 거칠게.\n']
def turn(k,n=0): return f'{A[n%4]}[상황] {book.LINES[k][1].rstrip(".")}\n{cue(k)}[할 말] “{bone(k)}”'
def jobs(pre,cast,only=None,sess=1,reps=3,most=4,first=0):
    J=[]
    for s in book.S:
        L=[k for k,_ in s['lines'] if only is None or k in only]; r=role(s)
        if not L or r not in cast: continue
        for i in range(0,len(L),most):
            for n in range(sess): J.append({'name':f'{pre}_{s["name"]}','models':['gemini-4-live'],'voice':cast[r],'system':system(s),'take':first+n*reps,'turns':[{'id':k,'take':first+n*reps+j,'say':turn(k,j)} for k in L[i:i+most] for j in range(reps)]})
    return J
def write(J,together=5): json.dump({'api':'v1beta','together':together,'jobs':J},open('/home/claude/work/vox/voice/live.json','w'),ensure_ascii=False,indent=1); print(len(J),'세션',sum(len(j['turns']) for j in J),'줄, 약',round(sum(len(j['turns']) for j in J)/56,1),'분')
if __name__=='__main__':
    q=sys.argv[1]; X='ko-kr-'
    if q=='won': write([j for n,v in (('1','Algieba'),('2','Charon'),('3',X+'csagent-8'),('4',X+'podcaster-10'),('5','Algenib')) for j in jobs('z'+n,{'won':v,'tell':v})])
    if q=='rest':
        C={'choi':'Algieba','seop':X+'csagent-8','deok':X+'podcaster-10','tower':X+'csagent-2','oh':'Alnilam','bomb':'Enceladus','yun':'Orus','kang':'Sadaltager','cho':'Iapetus','n1':'Umbriel','n2':X+'training-2','n3':X+'techagent-9'}; write(jobs('yA',C,reps=4)+jobs('yB',{'seop':'Charon','deok':X+'csagent-2'},reps=4))
    if q=='show': s=book.LINES['r421'][0]; print(system(s)); print(turn('r421',1)); print(turn('n41'))

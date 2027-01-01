"""대본을 읽히지 않는 녹음. 상황, 방금 들은 말, 할 말의 뼈대를 주고 그 자리에서 내뱉게 한다"""
import sys,json,re; sys.path.insert(0,'/home/claude/work/script'); sys.path.insert(0,'/home/claude/work/oldvoice'); import slang,book
N={k:v.split('|',1) for k,v in slang.N.items()}
BASE='''너는 영화배우다. 1950년대 한국 공군 조종사 영화를 찍고 있고, 지금 네 배역의 목소리를 녹음한다.
[배역] {who}
[목소리] 걸걸하다. 담배하고 막걸리에 목이 다 상해서 쉬고 갈라진다. 목을 긁는 쇳소리가 섞인다. 곱고 맑은 소리는 절대 내지 않는다.
[말투] 동네 형들이 떠드는 말 그대로다. 발음을 또박또박 하지 않는다. 받침을 흘리고, 말을 붙여서 굴리고, 툭툭 던진다. 빠른 데는 확 빠르고 힘주는 데만 세다. 글자 하나하나를 고르게 읽으면 실패다. 아나운서, 성우, 내레이터, 상담원처럼 들리면 실패다. 국어책 읽는 소리가 나면 실패다.
[장면] {where}
[하는 법] 내가 상황과 할 말의 뼈대를 준다. 뜻, 사람 이름, 숫자는 그대로 두고, 네 입에 붙는 말로 딱 한 번 내뱉는다. 아, 야, 에이, 임마 같은 군말이나 되풀이, 더듬기, 숨소리, 헛웃음이 섞여도 된다. {long}
욕은 새끼, 자식, 임마, 젠장, 제기랄, 빌어먹을, 에이 씨까지만 한다.
괄호 지문, 소리 설명, 효과음 이름, 대답, 해설은 절대 입 밖에 내지 않는다. 그 사람이 하는 말만 낸다.'''
FAST='지금 공중전 한가운데다. 엔진하고 총소리가 귀를 찢는다. 그걸 뚫고 무전에 대고 목이 찢어져라 고함을 지른다. 낮게 말하거나 중얼거리면 실패다. 높고 크고 거칠게, 첫 마디부터 터진다. 숨이 차서 말이 끊기고 급하게 쏟아진다. 한 숨에 2초, 길어도 3초 안에 끝낸다. 뼈대보다 길어지면 안 된다.'
SLOW='뼈대보다 길어지면 안 된다. 말과 말 사이를 질질 끌지 않는다.'
RUSH='[빠르기] 성질이 급해서 말이 무지하게 빠르다. 보통 사람보다 한 배 반은 빠르게 후루룩 쏟아낸다. 한 문장은 한 숨에 붙여서 굴리고, 중간에 쉬지 않는다. 끝 글자를 끌지 않고 툭 잘라 버린다.'
BAN='비명이나 으악 소리로 말을 시작하거나 끝내지 않는다. 쪽발이, 쪽바리, 빨갱이라는 말은 쓰지 않는다.'
EN='''You are a Korean film actor recording one character in a 1950s Korean Air Force picture. Speak Korean only.
CHARACTER: {who}
VOICE: wrecked by cigarettes and cheap rice wine. Gravelly, raspy, cracked, throat-scraping. Never clean, never pretty.
DELIVERY: real street Korean, the way a rough older guy talks to his buddies. Slurred, run together, swallowed endings, thrown away. FAST: about one and a half times normal speed, no gaps between words, no careful articulation. Uneven rhythm: rush through the filler and hit one word hard. If it sounds like reading aloud, a narrator, an announcer or a voice actor, the take is ruined.
SCENE: {where}
HOW: I give you the situation and a rough skeleton of the line. Keep the meaning, names and numbers, and say it once in your own mouth. {long}
Swearing stops at 새끼, 자식, 임마, 젠장, 제기랄, 빌어먹을, 에이 씨. Never say 쪽발이 or 빨갱이. Never speak stage directions, sound descriptions, replies or comments. No screams tacked on before or after the words.'''
EFAST='You are in the middle of a dogfight. Engine and guns are deafening. SCREAM it into the radio at the top of your lungs, high and raw, voice breaking, out of breath, words tumbling over each other. Two seconds, three at most. Muttering or speaking low is a failure.'
ESLOW='Do not run longer than the skeleton. Do not drag.'
WHO={'won':'함원호. 스물세 살 조종사. 무뚝뚝하고 말이 짧다. 속으로 삼키다가 급하면 욕부터 튀어나온다.','tell':'함원호. 전쟁이 끝나고 몇 해 뒤다. 술자리에서 불알친구 같은 사람한테 옛날 얘기를 한다. 낮게, 툭툭, 남 얘기하듯이. 감정을 잡거나 슬픈 척하지 않는다.','deok':'심덕수. 스물세 살 조종사. 원호 불알친구다. 까불고 겁 없고 입이 걸다.','seop':'함원섭. 서른셋. 원호 형이다. 비행학교 조교를 했다. 말이 짧고 퉁명스럽고 무섭게 구는데, 속정은 있다.','choi':'최 소령. 마흔 가까운 전투기 대장. 늘 담배를 물고 있다. 성질 급하고 욕을 달고 사는데 부하는 끔찍이 챙긴다.','tower':'강릉 비행장 관제. 마흔 넘은 상사. 시장통 아저씨 말투다. 조종사들은 다 장교라서, 아무리 급해도 말끝에 꼬박꼬박 요를 붙인다. 조종사들한테 반말이나 욕은 안 한다.','oh':'오기택 중위. 스물두 살. 원호를 따르는 후배 조종사. 다혈질이고 목이 쉬어라 소리친다. 원호를 대위님이라고 부르고 말끝에 요를 붙인다.','bomb':'폭격조 조종사. 서른 살. 굵고 거칠다. 원호랑 말 트고 지낸다.','yun':'윤재근. 열아홉 살 막내 조종사. 넉살 좋은 촌놈이다. 목소리가 갈라진다. 원호를 대위님이라고 부르고 말끝에 요를 붙인다.','kang':'강문식. 스물한 살 신참 조종사. 골목대장 출신이라 거칠고 급하다. 그래도 원호는 대위님이라고 부르고 말끝에 요를 붙인다.','cho':'조병길. 스무 살 신참 조종사. 순하고 겁이 많다. 쉰 목소리로 더듬는다. 원호를 대위님이라고 부르고 말끝에 요를 붙인다.','n1':'리길남. 스무 살. 북쪽 미그 중대의 신참. 겁에 질려 있다. 중대장을 중대장 동지라고 부른다.','n2':'박춘일. 스물한 살. 북쪽 미그 중대의 신참. 씩씩한 척하는데 떤다. 중대장을 중대장 동지라고 부른다.','n3':'최만복. 열아홉 살. 북쪽 미그 중대의 막내. 울기 직전이다. 중대장을 중대장 동지라고 부른다.'}
K=list(book.T); NAME={'W':'원호','D':'덕수','C':'최 소령','T':'관제','O':'오기택','B':'폭격조','S':'중대장','H':'형','R':'리길남','P':'박춘일','M':'최만복','Y':'윤재근','K':'강문식','J':'조병길'}
def cue(k):      # 바로 앞에서 다른 사람이 한 말
    i=K.index(k)
    for j in (i-1,i-2):
        if j>=0 and k[0]=='r' and K[j][:2]==k[:2] and N[K[j]][0]!=N[k][0] and N[K[j]][0] in NAME: w,t=N[K[j]]; return f'[방금 들은 말] {NAME[w]}: “{t}”\n'
    return ''
def who(s): return WHO['tell' if s['role']=='won' and N[s['lines'][0][0]][0]=='w' else s['role']]
STYLE='a'
TIDY=0      # 1 이면 욕을 뼈대에 있는 만큼만
def tidy(t):
    t=t.replace('욕은 새끼, 자식, 임마, 젠장, 제기랄, 빌어먹을, 에이 씨까지만 한다.','욕은 뼈대에 있는 것만 한다. 뼈대에 없는 욕은 붙이지 않는다.').replace('Swearing stops at 새끼, 자식, 임마, 젠장, 제기랄, 빌어먹을, 에이 씨.','Swear only where the skeleton swears. Never tack 젠장, 빌어먹을, 제기랄, 이 새끼야 onto a line that has none.'); return t
def system(s):
    t=system_(s); return tidy(t) if TIDY else t
def system_(s):
    if STYLE=='c': return EN.format(who=who(s),where=s['scene'].replace(' 서두르지 않는다.',''),long=EFAST if s['loud'] else ESLOW)
    t=BASE.format(who=who(s),where=s['scene'].replace(' 서두르지 않는다.',''),long=FAST if s['loud'] else SLOW).replace('괄호 지문',BAN+'\n괄호 지문'); return t.replace('[장면]',RUSH+'\n[장면]') if STYLE=='b' else t
NUM=lambda t:t.replace('1944년','천구백사십사 년').replace('1월 12일','일월 십이일').replace('1월 15일','일월 십오일').replace('38도선','삼팔도선').replace('38선','삼팔선').replace('49년','사십구 년').replace('48년','사십팔 년').replace('51년','오십일 년').replace('3킬로','삼 킬로').replace('3초','삼 초').replace('3월','삼월').replace('8월','팔월').replace('5월','오월')
def bone(k): return NUM(N[k][1]).replace(',','').replace('…','').rstrip('.')
def turn(k,n=0):
    h=book.LINES[k][1].rstrip('.'); a='' if n==0 else (('한 번 더. 아직 점잖다. 더 크게, 더 급하게. 말만 외쳐라. 비명은 지르지 마라.\n' if TIDY else '한 번 더. 아직 점잖다. 더 크게, 더 높게, 목이 쉬도록 악을 써라.\n') if book.LINES[k][0]['loud'] else '한 번 더. 이번엔 말도 말투도 조금 다르게, 더 막 내뱉어라.\n') if n==1 else (('마지막. 지금 안 들리면 다 죽는다. 말이 엉키도록 급하게, 있는 힘껏. 말만 외쳐라.\n' if TIDY else '마지막. 지금 안 들리면 친구가 죽는다. 미친 듯이 소리 질러라.\n') if book.LINES[k][0]['loud'] else '한 번 더. 연기하지 말고 진짜 그 사람처럼 툭 던져라.\n')
    return f'{a}[상황] {h}\n{cue(k)}[뼈대] “{bone(k)}”'
def jobs(pre,cast,only=None,sess=2,reps=3,most=4,first=0,scenes=None):
    J=[]
    for s in book.S:
        L=[k for k,_ in s['lines'] if only is None or k in only]
        if not L or scenes and s['name'] not in scenes: continue
        r='tell' if who(s) is WHO['tell'] else s['role']
        for i in range(0,len(L),most):
            for n in range(sess): J.append({'name':f'{pre}_{s["name"]}','models':['gemini-4-live'],'voice':cast[r],'system':system(s),'take':first+n*reps,'turns':[{'id':k,'take':first+n*reps+j,'say':turn(k,j)} for k in L[i:i+most] for j in range(reps)]})
    return J
def write(J,together=7): json.dump({'api':'v1beta','together':together,'jobs':J},open('/home/claude/work/vox/voice/live.json','w'),ensure_ascii=False,indent=1); print(len(J),'세션',sum(len(j['turns']) for j in J),'줄, 약',round(sum(len(j['turns']) for j in J)/58,1),'분')
if __name__=='__main__':
    k='r418'; s=book.LINES[k][0]; print(system(s)); print(turn(k,1)); print(system(book.LINES['n11'][0])[:400]); print(turn('n11'))

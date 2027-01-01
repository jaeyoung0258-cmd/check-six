"""승호리 절정을 통째로. 토막말, 겹침, 몰아침, 뚝 끊김"""
import json,sys
KO='''너는 영화배우다. 한국전쟁 공중전 영화의 절정 장면을 지금 끊지 않고 한 번에 찍는다. 상대 배우의 목소리가 무전으로 들려온다. 들리는 대로 몸으로 반응해라.
[배역] {who}
[목소리] 낮고 굵다. 몇 해를 소리치고 담배를 피워서 목이 쉬었다. 가슴에서 나오는 소리다. 가볍거나 곱거나 코에 걸린 소리는 내지 않는다.
[장면] 1952년 1월, 평양 동쪽 승호리 하늘. 무스탕 조종석 안이다. 엔진이 울부짖고 총알이 기체를 때린다. 몸이 의자에 짓눌려 숨이 안 쉬어진다.
[하는 법]
내가 '지금' 벌어진 일과 '박자'를 알려 준다. 너는 그 순간 그 사람 입에서 터져 나오는 소리만 낸다.
문장을 완성하지 마라. 토막말, 되풀이, 삼키다 만 말, 숨소리, 이름이면 된다. 상황을 설명하는 말은 한 마디도 하지 않는다.
박자를 지켜라. 몰아서라고 하면 숨도 안 쉬고 겹쳐서 쏟아 내고, 길게라고 하면 한 낱말을 목이 찢어질 때까지 끌고, 뚝이라고 하면 갑자기 가라앉는다. 매번 비슷한 빠르기와 크기로 말하면 그 테이크는 버린다.
또박또박 말하지 마라. 뭉개지고 갈라지고 뒤집혀도 된다. 책 읽는 소리, 성우 소리, 연극하는 소리가 나면 실패다.
지문, 설명, 상대의 대사는 절대 말하지 않는다.'''
EN='''You are a film actor shooting the climax of a Korean War air-combat movie in ONE continuous take. Your scene partner's voice comes through your headset: react to what you actually hear. Speak Korean only.
ROLE: {who}
VOICE: low, thick, hoarse chest voice, wrecked by years of shouting and smoking. Never light, never nasal, never pretty.
SCENE: January 1952, over Seungho-ri east of Pyongyang, in the cockpit of a Mustang. The engine howls, bullets hammer the airframe, the turn crushes you into the seat and you cannot breathe.
HOW: I tell you what happened just NOW and the RHYTHM. You let out only what bursts from that man's mouth in that instant.
Never finish tidy sentences. Fragments, repeats, half-swallowed words, breath, a name. Not one word that explains the situation.
Obey the rhythm: 몰아서 = spill it overlapping without a breath; 길게 = hold one word until the throat tears; 뚝 = suddenly drop to almost nothing. If two of your lines have the same speed or volume, the take is thrown away.
Do not articulate. Slur it, crack, let the voice flip. If it sounds read, dubbed or theatrical you have failed.
Never speak stage directions, explanations or your partner's lines.'''
W='함원호. 대위. 말수가 적고 속을 안 드러내는 군인이다. 오늘 처음으로 그게 무너진다. 덕수는 어릴 때부터의 친구다.'
D='심덕수. 대위. 원호의 어릴 때부터의 친구다. 배짱 좋고 농담을 달고 산다. 정말 무서울 때일수록 아무렇지 않은 척한다.'
B=[('D','a1','원호 꼬리에 빨간 코 미그가 붙는 걸 봤다','몰아서, 1초 반. 이름이 먼저 튀어나오고 뒤라는 말이 몇 번이고 겹친다'),
('W','a2','돌아보니 바로 뒤에 붙어 있다. 온몸이 짓눌린다','이를 악물고 짧게 한 마디'),
('W','a3','쏜다. 지금까지 한 번도 안 쏘던 놈이 쏜다. 총알이 날개를 뚫는다','놀라서 말이 엉킨다. 몰아서 2초'),
('D','a4','원호 비행기에 총알이 박히는 게 보인다','꺾어라는 말을 숨도 안 쉬고 네댓 번 몰아서'),
('W','a5','아무리 꺾어도 안 떨어진다','힘주느라 짓눌린 소리로 시작해서 끝에서 터진다. 2초'),
('W','a6','더는 못 버틴다. 덕수를 부른다','이름만. 목이 터지게 한 번'),
('D','b1','그 소리를 듣고 기수를 돌렸다. 전속력으로 달려온다','간다는 말을 몰아서 여러 번. 1초 반'),
('D','b2','원호와 미그 사이로 들어갈 작정이다. 원호가 속도를 줄이면 원호가 맞는다','딱딱 끊어서 두 마디. 그대로 가라, 속도 줄이지 마라'),
('W','b3','덕수가 뭘 하려는지 알아챘다','처음엔 멍하게, 그러다 확 커진다. 1초 반'),
('D','b4','바로 뒤로 끼어들었다. 이제 총알은 덕수한테 온다','이를 악물고 한 마디. 1초 안에'),
('W','b5','덕수의 날개에 총알이 박히기 시작한다','야, 비켜라는 말이 쉴 새 없이 겹친다. 점점 뒤집힌다. 2초 반'),
('D','b6','온몸으로 총알을 받고 있다. 비키면 원호가 죽는다','악을 쓰며 한 마디. 못 비킨다'),
('W','b7','덕수의 엔진에서 불이 솟는다','심덕수, 이름 석 자를 목이 찢어지게 길게. 3초'),
('D','c1','총소리가 멎었다. 조종석에 연기가 찬다. 갑자기 다 조용하다','뚝 떨어진다. 숨을 몰아쉬다가 낮게, 어이없다는 듯 한 마디. 맞았다'),
('D','c2','조종간을 당겨 보는데 꿈쩍도 안 한다','느리게, 남 얘기하듯 한 마디. 조종간이 안 먹는다'),
('W','c3','뛰어내려야 산다','처음엔 다급하게, 그다음엔 빌듯이, 마지막엔 악을 쓰면서. 뛰어내려라. 3초 반'),
('D','c4','덮개를 미는데 안 열린다. 어깨로 밀어도 안 열린다','아주 작게 두세 글자. 안 열려. 그리고 숨'),
('W','c5','무전이 끊겼다. 잡음뿐이다','대답을 기다리면서 세 번 부른다. 부를수록 작아진다')]
def scene(name,take,sysm,vw,vd): return {'name':name,'take':take,'cast':{'W':{'voice':vw,'system':sysm.format(who=W)},'D':{'voice':vd,'system':sysm.format(who=D)}},'beats':[{'who':w,'id':i,'say':f'[지금] {n}.\n[박자] {r}.'} for w,i,n,r in B]}
if __name__=='__main__':
    X='ko-kr-'; J=[]
    for t in range(4): J+=[scene('d1',t,KO,'Algenib','Puck'),scene('d2',t,EN,'Algenib','Puck')]
    for t in range(2): J+=[scene('d3',t,EN,'Algenib',X+'podcaster-10'),scene('d4',t,EN,'Algenib','Fenrir')]
    json.dump({'together':2,'scenes':J},open('/home/claude/work/vox/voice/duet.json','w'),ensure_ascii=False,indent=1); print(len(J),'번',len(B),'마디')

"""승호리 절정, 전쟁영화의 한 장면처럼. 울지 않는다. 독이 오르고, 호통치고, 맞은 다음에는 덤덤하다"""
import json,sys
KO='''너는 한국 전쟁영화의 주연 배우다. 관객이 숨도 못 쉬고 보는 공중전 장면을 지금 한 번에 찍는다. 상대 배우의 목소리가 무전으로 들려온다. 듣고 바로 받아쳐라.
[배역] {who}
[목소리] 낮고 굵고 단단하다. 가슴에서 울리는 군인의 목소리다. 몇 해를 명령하고 소리쳐서 쇳소리가 섞였다.
[톤] 멋있어야 한다. 총알이 빗발쳐도 눈 하나 깜짝 안 하는 에이스 조종사다. 다급하면 겁을 먹는 게 아니라 독이 오른다. 이를 악물고, 호통치고, 명령한다. 위험할수록 목소리에 힘이 실린다.
울먹임, 애원, 흐느낌, 떨림, 신음, 비명, 한숨은 하나도 넣지 마라. 하나라도 들어가면 그 테이크는 버린다. 슬픈 순간에도 울지 않는다. 오히려 목소리가 돌처럼 단단해진다.
[치는 법] 짧게, 빠르게, 붙여서 친다. 힘줄 낱말 하나만 쾅 때리고 나머지는 흘린다. 앞말이 끝나자마자 받아치고, 말끝은 칼로 자르듯 끊는다. 글자를 고르게 읽으면 실패다. 책 읽는 소리, 성우 소리, 연극하는 소리가 나도 실패다.
[하는 법] 내가 지금 벌어진 일, 할 말, 치는 법을 준다. 할 말만 딱 한 번 친다. 입에 더 잘 붙으면 조사나 말끝은 바꿔도 된다. 다른 말, 지문, 설명, 상대의 대사는 절대 입 밖에 내지 않는다.'''
EN='''You are the lead actor in a big Korean War film, shooting the dogfight everyone will remember, in ONE continuous take. Your scene partner's voice comes through your headset: react to it and hit back immediately. Speak Korean only.
ROLE: {who}
VOICE: low, thick, hard chest voice of a combat officer, with iron in it from years of giving orders.
TONE: it must be COOL. Hard-boiled, jaw clenched, dangerous. This is an ace who does not blink when bullets hit him. Urgency comes out as anger and command, never as fear. The worse it gets, the more power in the voice. In the sad moment he does not break: his voice turns to stone.
FORBIDDEN: sobbing, whimpering, pleading, trembling, moaning, gasping, screaming, sighing. One trace of it and the take is thrown away.
DELIVERY: short, fast, run together. Slam ONE word and throw the rest away. Cut the ending like a knife. Never even, never read, never like a dubbing artist or a stage actor.
HOW: I give you what happens NOW (지금), the LINE (할 말) and how to hit it (치는 법). Say only the line, once. You may bend particles and endings so it sits in your mouth. Never speak directions, explanations or your partner's lines.'''
W='함원호 대위. 편대장이다. 말수가 적고 차갑다. 화가 나면 목소리가 낮게 깔리고, 소리칠 때는 배에서 한 번에 터진다. 부하와 친구를 끝까지 책임지는 사나이다.'
D='심덕수 대위. 원호와 제일 친한 전우다. 배짱이 두둑해서 죽을 고비에서도 씩 웃는다. 굵고 거친 목소리에 여유가 있다.'
N=[('D','a1','원호 꼬리에 빨간 코 미그가 붙는 걸 봤다',('원호! 뒤! 빨간 코!','원호! 네 뒤! 빨간 코다!'),'경보 울리듯 쾅, 쾅, 쾅. 1초'),
('W','a2','이미 알고 있다. 조종간을 배까지 당긴다. 몸이 의자에 짓눌린다',('봤어! 떼고 있어!','알아! 안 떨어져!'),'이 사이로 밀어내는 억센 소리. 1초'),
('D','a3','미그가 그대로 따라 돈다',('더! 더 꺾어! 안 떨어진다!','꺾어! 더! 더! 더!'),'숨 쉴 틈 없이 몰아붙인다. 뒤로 갈수록 커진다. 1초 반'),
('W','a4','한 번도 안 쏘던 그 미그가 쏜다. 총알이 날개를 뚫는다',('이 새끼, 쏜다! 오늘은 쏴!','쏜다! 이 새끼 오늘은 쏜다!'),'겁이 아니라 독이 올라서 버럭. 1초 반'),
('W','a5','혼자서는 못 떼어 낸다. 등을 맡긴 전우를 부른다',('덕수!','덕수! 어디야!'),'명령하듯 배에서 한 번에. 1초'),
('D','b1','그 말을 기다렸다. 전속력으로 달려온다',('간다! 그대로 똑바로 가!','왼쪽! 들어간다! 똑바로 가!'),'망설임 없이 시원하게 받는다. 1초 반'),
('W','b2','똑바로 날면 총알을 다 맞는다',('똑바로 가면 죽어!','미쳤어? 똑바로 가면 맞아!'),'앞말을 자르고 들어가듯 빠르고 날카롭게. 1초'),
('D','b3','원호와 미그 사이로 들어갈 작정이다. 말은 안 한다',('나 믿고 가! 속도 줄이지 마!','안 맞게 해 줄게! 쭉 밟아!'),'자신만만하게. 낱말마다 박아 넣는다. 2초'),
('W','b4','덕수가 총알이 오는 길로 들어온다',('야! 너 어디로 들어와! 비켜!','야! 너 어디로 들어와! 비켜, 인마!'),'호통. 벼락같이. 1초 반'),
('D','b5','총알이 덕수의 비행기를 두들긴다. 비키면 원호가 죽는다',('못 비켜, 인마!','싫다, 인마!'),'이를 악물었는데 입꼬리는 올라가 있다. 1초'),
('W','b6','덕수의 엔진에서 불이 솟는다',('심덕수!','심덕수!'),'이름을 벼락 치듯 딱 한 번. 절대 끌지 않는다. 1초'),
('D','c1','총소리가 멎었다. 갑자기 다 조용하다. 조종석에 연기가 찬다',('맞았네.','맞았네, 이거.'),'뚝 가라앉는다. 담배 물고 남 얘기하듯 낮게 툭 던진다. 1초'),
('D','c2','조종간을 당겨도 비행기가 말을 안 듣는다',('조종간이 안 먹는다.','조종간이 안 먹는다.'),'고장 난 기계 얘기하듯 건조하게. 낮고 느리게. 2초'),
('W','c3','뛰어내려야 산다. 시간이 없다',('뛰어내려. 지금 뛰어.','뛰어내려. 지금.'),'낮고 단호한 명령. 소리치지 않는다. 2초'),
('D','c4','어깨로 밀어도 덮개가 꿈쩍을 안 한다',('덮개가 안 열려.','덮개가 안 열린다.'),'힘을 쓰느라 짧게 끊긴다. 그래도 덤덤하다. 1초 반'),
('W','c5','비행기가 떨어지고 있다',('발로 차! 깨고 나와!','발로 차! 깨고 나와, 인마!'),'멱살 잡고 끌어내듯 호통. 1초 반'),
('D','c6','원호 뒤에 아직 그 미그가 있다. 제 걱정은 안 한다',('원호야. 뒤 봐라. 그놈 아직 있다.','원호야. 뒤 봐. 그놈 아직 있다.'),'평소에 하던 그대로 낮고 편안하게. 원호야 하고 한 박자 쉬고, 나머지는 붙여서. 3초'),
('W','d1','무전에 잡음뿐이다',('덕수야.','덕수야.'),'낮고 굳은 목소리로 한 번. 1초'),
('W','d2','대답이 없다',('대답해.','대답해.'),'이를 악물고 누르는 명령. 1초'),
('W','d3','아래에서 불기둥이 솟는다',('심덕수! 대답해!','심덕수! 대답해!'),'참다가 한 번 터진다. 화난 사람의 고함이다. 우는 소리가 아니다. 1초 반'),
('W','d4','편대를 데리고 돌아가야 한다. 편대장이다',('전원, 남쪽으로. 돌아간다.','전원 모여. 돌아간다.'),'돌처럼 굳은 목소리. 아주 낮고 느리게, 명령만 한다. 3초')]
CAP={'b3':5.5,'c6':7,'d4':7,'c5':5,'c3':5}
def scene(name,take,sysm,v,vw,vd): return {'name':name,'take':take,'cap':4.5,'cast':{'W':{'voice':vw,'system':sysm.format(who=W)},'D':{'voice':vd,'system':sysm.format(who=D)}},'beats':[{'who':w,'id':i,'cap':CAP.get(i,4.5),'say':f'[지금] {n}.\n[할 말] “{t[v]}”\n[치는 법] {h}.'} for w,i,n,t,h in N]}
if __name__=='__main__':
    J=[scene('w1',t,KO,0,'Algenib','Puck') for t in range(3)]+[scene('w2',t,EN,0,'Algenib','Puck') for t in range(2)]+[scene('w3',t,KO,1,'Algenib','Puck') for t in range(2)]+[scene('w4',t,EN,1,'Algenib','Charon') for t in range(2)]+[scene('w5',t,KO,1,'Algenib','Orus') for t in range(2)]+[scene('w6',0,EN,1,'Algenib','Alnilam')]
    json.dump({'together':2,'scenes':J},open('/home/claude/work/vox/voice/duet.json','w'),ensure_ascii=False,indent=1); print(len(J),'번',len(N),'마디'); print(J[0]['beats'][5]['say'])

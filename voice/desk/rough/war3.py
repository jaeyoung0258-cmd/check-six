"""승호리 절정 셋째 대본. 맞은 다음에도 한 번 더 몰아치고, 안 되겠다에서 뚝 가라앉는다. 실시간 모델의 주고받기와, 한 번에 읽히는 음성 모델 둘 다 쓴다"""
import json,sys; sys.path.insert(0,'/home/claude/work/rough'); import war1
KO=war1.KO.replace("[하는 법]","[몸] 진짜 조종석에 앉아 있다. 엔진이 온몸을 떨게 하고, 몸은 짓눌려 숨이 가쁘다. 마이크 앞의 깨끗한 목소리가 나오면 실패다. 숨이 섞이고 목에 힘이 들어가고 목소리가 기체와 같이 흔들린다.\n[하는 법]")
EN=war1.EN.replace("HOW: I give","BODY: you are really in the cockpit. The engine shakes your whole body, the g-force crushes your chest, you are short of breath and talking over a roar. A clean studio voice is a failure: breath, strain and vibration are in every word.\nHOW: I give")
N=[('D','a1','원호 꼬리에 빨간 코 미그가 붙는 걸 봤다','원호! 뒤! 빨간 코!','경보 울리듯 쾅, 쾅, 쾅. 1초','shouted warning, frantic speed, hard'),
('W','a2','이미 알고 있다. 조종간을 배까지 당긴다. 몸이 의자에 짓눌린다','봤어! 떼고 있어!','짓눌린 가슴에서 억지로 밀어내는 소리. 1초','crushed by g-force, forced out through clenched teeth, fast'),
('D','a3','미그가 그대로 따라 돈다','더! 더 꺾어! 안 떨어진다!','숨 쉴 틈 없이 몰아붙인다. 1초 반','rapid-fire, louder and louder'),
('W','a4','한 번도 안 쏘던 그 미그가 쏜다. 총알이 날개를 뚫는다','쏜다! 이 새끼 진짜 쏴!','독이 올라서 버럭. 말이 엉키듯 붙는다. 1초','furious bark, words tumbling together'),
('W','a5','혼자서는 못 떼어 낸다. 등을 맡긴 전우를 부른다','덕수! 내 뒤로 붙어!','명령. 배에서 한 번에. 1초','hard commanding shout'),
('D','b1','그 말을 기다렸다. 전속력으로 달려온다','간다! 그대로 쭉 가!','망설임 없이 시원하게. 1초','instant answer, loud, reckless, sure of himself'),
('W','b2','똑바로 날면 총알을 다 맞는다','미쳤냐! 쭉 가면 죽어!','앞말을 자르고 들어간다. 빠르고 날카롭게. 1초','cutting him off, angry, very fast'),
('D','b3','원호와 미그 사이로 들어갈 작정이다. 말은 안 한다','나 믿고 밟아! 속도 줄이지 마!','자신만만하게 박아 넣는다. 1초 반','loud, rock-solid'),
('W','b4','덕수가 총알이 오는 길로 들어온다','야! 너 어디로 들어와! 비켜!','벼락같은 호통. 1초 반','roaring in fury, very fast'),
('D','b5','총알이 덕수의 비행기를 두들긴다. 비키면 원호가 죽는다','못 비켜, 인마!','온몸으로 버티면서 이를 악물고. 입꼬리는 올라가 있다. 1초','straining, gritted teeth, cocky'),
('W','b6','덕수의 엔진에서 불이 솟는다','심덕수!','이름을 벼락 치듯 딱 한 번. 1초','one explosive roar, cut short'),
('D','c1','조종석에 연기가 차고 비행기가 말을 안 듣는다','엔진 나갔다! 조종간도 안 먹어!','연기를 마시면서, 두 손으로 조종간을 당기느라 온 힘을 쓰면서 거칠고 빠르게. 1초 반','choking on smoke, straining with both hands on the stick, rough and fast'),
('W','c2','뛰어내려야 산다. 시간이 없다','뛰어! 지금 뛰어!','벼락같은 명령. 1초','shouted order, hard'),
('D','c3','어깨로 덮개를 들이받는다. 꿈쩍을 안 한다','덮개가 안 열려!','어깨로 들이받으면서, 힘쓰는 숨에 말이 끊긴다. 1초','slamming his shoulder into the canopy, words broken by effort'),
('W','c4','비행기가 떨어지고 있다','발로 차! 깨고 나와, 인마!','앞 명령보다 더 크게. 멱살 잡고 끌어내듯. 1초 반','roaring, louder than before, dragging him out by the collar'),
('D','c5','발로 차도 안 열린다. 다 해 봤다. 몸에서 힘이 빠진다','안 되겠다.','거친 숨을 두 번 몰아쉬고, 뚝 가라앉아서 낮게 한마디. 피식 웃는 것 같기도 하다. 겁은 없다. 2초','two rough breaths, then suddenly low and calm, almost a dry chuckle, no fear'),
('D','c6','원호 뒤에 아직 그 미그가 있다. 제 걱정은 안 한다','원호야. 뒤 봐라. 그놈 아직 있다.','숨이 모자라서 토막토막. 낮고 굳은 목소리로 끝까지 친구 뒤를 봐준다. 3초','short of breath, low and steady, still covering his friend'),
('W','d1','무전에 잡음뿐이다','덕수야.','낮고 굳은 목소리로 한 번. 1초','low, hard, one call'),
('W','d2','대답이 없다','대답해.','이를 악물고 누르는 명령. 1초','clenched jaw, quiet order'),
('W','d3','산 너머에서 불기둥이 솟는다','심덕수! 대답해!','참다가 한 번 터진다. 화난 사람의 고함이다. 1초 반','one furious roar'),
('W','d4','편대를 데리고 돌아가야 한다. 편대장이다','전원, 남쪽으로. 돌아간다.','목이 꽉 잠겼는데 평소처럼 명령한다. 짧고 단단하게. 2초 반','throat locked, short flat order')]
CAP={'c1':5,'c5':5.5,'c6':7,'d4':7}
def scene(name,take,sysm,vw,vd): return {'name':name,'take':take,'cap':4.5,'cast':{'W':{'voice':vw,'system':sysm.format(who=war1.W)},'D':{'voice':vd,'system':sysm.format(who=war1.D)}},'beats':[{'who':w,'id':i,'cap':CAP.get(i,4.5),'say':f'[지금] {n}.\n[할 말] “{t}”\n[치는 법] {h}.'} for w,i,n,t,h,_ in N]}
OLD='''# AUDIO PROFILE
Two Korean Air Force captains in 1952, hard-boiled Mustang pilots in their thirties. 원호 is the flight leader: very low, thick, iron voice, a man of few words. 덕수 is his best friend: rough, low, fearless.
## THE SCENE
The climax of a big-budget war film, heard over the radio from two vibrating cockpits. A red-nosed MiG is on 원호's tail and 덕수 flies into its line of fire. Both men are crushed by g-force and short of breath, shouting over engines and guns.
### DIRECTOR'S NOTES
Real combat radio, not acting in a booth. Lines slam into each other with no gap at all. Hoarse, strained, breathless, furious. Urgency comes out as anger and command, never as fear. No crying, no pleading, no announcer, no reading, no cartoon dubbing. After 깨고 나와, 인마! there is a long silence, and 덕수 suddenly speaks low and calm. The last line is a flat, hard order.
#### TRANSCRIPT
'''
def old():
    t=''
    for w,i,n,s,_,st in N: t+=f"{'원호' if w=='W' else '덕수'}: [{st}] {'[long pause] ' if i in ('c5','d1','d4') else ''}{s}\n"
    return OLD+t
def oldj(name,model,vw,vd): return {'name':name,'model':model,'old':1,'text':old(),'speakers':[{'speaker':'원호','voice':vw},{'speaker':'덕수','voice':vd}]}
def new(name,model,vw,vd,form): return {'name':name,'model':model,'form':form,'speakers':[{'speaker':'원호','voice':vw},{'speaker':'덕수','voice':vd}],'turns':[{'speaker':'원호' if w=='W' else '덕수','text':('<long pause> ' if i in ('c5','d1','d4') else '')+s,'style':st} for w,i,n,s,_,st in N]}
if __name__=='__main__':
    V='/home/claude/work/vox/voice/'; F,G='gemini-3.8-flash-tts','gemini-3.8-flash-lite-tts'; A,B='gemini-3.1-flash-tts-preview','gemini-2.5-flash-preview-tts'
    J=[oldj('b11',B,'Algenib','Puck'),oldj('a11',A,'Algenib','Puck'),new('f11',F,'Algenib','Puck',1),new('f12',F,'Algenib','Puck',2),new('f13',F,'Algenib','Puck',3),new('g11',G,'Algenib','Puck',1),new('g12',G,'Algenib','Puck',2),new('g13',G,'Algenib','Puck',3),oldj('b12',B,'Algenib','Charon'),oldj('b13',B,'Algenib','Puck'),oldj('b14',B,'Algenib','Orus'),oldj('a12',A,'Algenib','Orus')]
    json.dump({'gap':3,'jobs':J},open(V+'talk.json','w'),ensure_ascii=False,indent=1)
    S=[]
    for t in range(4): S+=[scene('y1',t,KO,'Algenib','Puck'),scene('y2',t,EN,'Algenib','Puck')]
    json.dump({'together':2,'scenes':S},open(V+'duet.json','w'),ensure_ascii=False,indent=1); print(len(J),len(S),len(N)); print(old()[-700:])

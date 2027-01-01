"""승호리 절정을 두 사람의 대화로 한 번에 읽히는 작업표. 차례마다 말투를 따로 준다"""
import json,sys
L=[('D','원호! 뒤! 빨간 코!','shouted radio warning, very fast, hard, low chest voice'),
('W','봤어! 떼고 있어!','through clenched teeth, straining against the turn, gruff and fast'),
('D','더! 더 꺾어! 안 떨어진다!','rapid-fire, driving him on, louder and louder'),
('W','이 새끼, 쏜다! 오늘은 쏴!','furious bark, deep, fast'),
('W','덕수!','one hard commanding shout from the belly'),
('D','간다! 그대로 똑바로 가!','instant answer, loud, sure of himself, a grin in the voice'),
('W','똑바로 가면 죽어!','cutting him off, sharp and angry, very fast'),
('D','나 믿고 가! 속도 줄이지 마!','loud, rock-solid, hammering every word'),
('W','야! 너 어디로 들어와! 비켜!','officer roaring in fury, very fast'),
('D','못 비켜, 인마!','gritted teeth, cocky, loud'),
('W','심덕수!','one explosive roar, cut off short'),
('D','<long pause> 맞았네.','suddenly quiet, dry, low, as if talking about someone else'),
('D','조종간이 안 먹는다.','dry and slow, low, like reporting a broken machine'),
('W','뛰어내려. 지금 뛰어.','low iron-hard order, not loud'),
('D','덮개가 안 열려.','short of breath from pushing, still dry and calm'),
('W','발로 차! 깨고 나와!','roaring an order, furious'),
('D','원호야. <short pause> 뒤 봐라. 그놈 아직 있다.','low, easy, warm, exactly as on any ordinary day'),
('W','<long pause> 덕수야.','low and hard, one call, waiting'),
('W','<short pause> 대답해.','clenched jaw, a quiet order'),
('W','심덕수! 대답해!','one furious roar'),
('W','<long pause> 전원, 남쪽으로. 돌아간다.','stone cold, very low, slow, final')]
OLD='''# AUDIO PROFILE
Two Korean Air Force captains in 1952, hard-boiled Mustang pilots in their early thirties. 원호 is the flight leader: very low, thick, iron voice, a man of few words. 덕수 is his best friend: rough, low, fearless, always half grinning.
## THE SCENE
The climax of a big-budget war film. A dogfight over Pyongyang, heard over the radio. A red-nosed MiG is on 원호's tail and 덕수 flies into its line of fire.
### DIRECTOR'S NOTES
It must sound COOL. Jaw clenched, shouted over engines and guns, lines slammed back and forth without a gap. Urgency comes out as anger and command, never as fear. No crying, no pleading, no trembling, no announcer, no reading. After 심덕수! everything drops to a dead hush and both men talk low and dry. The last line is stone cold.
#### TRANSCRIPT
'''
TAG={'shout':'[shouting]','low':'[low voice]','roar':'[roaring]'}
def old():
    t=''
    for w,s,st in L:
        s=s.replace('<long pause>','[long pause]').replace('<short pause>','[short pause]'); k='[low, dry]' if any(q in st for q in ('dry','stone','easy','quiet order','not loud','low and hard')) else '[roaring]' if 'roar' in st else '[shouting fast]'
        t+=f"{'원호' if w=='W' else '덕수'}: {k} {s}\n"
    return OLD+t
def new(name,model,vw,vd,pick=None): return {'name':name,'model':model,'speakers':[{'speaker':'원호','voice':vw},{'speaker':'덕수','voice':vd}],'turns':[{'speaker':'원호' if w=='W' else '덕수','text':s,'style':st} for w,s,st in (L if pick is None else L[pick[0]:pick[1]])]}
def oldj(name,model,vw,vd): return {'name':name,'model':model,'old':1,'text':old(),'speakers':[{'speaker':'원호','voice':vw},{'speaker':'덕수','voice':vd}]}
if __name__=='__main__':
    F,G='gemini-3.8-flash-tts','gemini-3.8-flash-lite-tts'; A,B='gemini-3.1-flash-tts-preview','gemini-2.5-flash-preview-tts'
    J=[new('f1',F,'Algenib','Puck'),new('g1',G,'Algenib','Puck'),oldj('a1',A,'Algenib','Puck'),oldj('b1',B,'Algenib','Puck'),new('f2',F,'Algenib','Charon'),new('g2',G,'Algenib','Charon'),oldj('a2',A,'Algenib','Charon'),new('f3',F,'Algenib','Orus')]
    json.dump({'gap':4,'jobs':J},open('/home/claude/work/vox/voice/talk.json','w'),ensure_ascii=False,indent=1); print(len(J)); print(old()[-900:])

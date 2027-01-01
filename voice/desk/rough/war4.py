"""승호리 절정 넷째 대본. 이긴 방법(3.8 음성 모델, 두 사람의 대화를 한 번에)으로 여러 벌"""
import json,sys
N=[('D','a1','','원호! 뒤에 빨간 코!','','shouted radio warning, low and rough, very fast'),
('W','a2','','봤어! 떼고 있어!','','low hoarse chest voice, straining, fast'),
('D','a3','','더! 더 꺾어! 안 떨어진다!','','rapid shouted commands, rough, louder and louder'),
('W','a4','','쏜다! 이 새끼 진짜 쏴!','','low furious bark, fast'),
('W','a5','','덕수! 내 뒤로 붙어!','','low hard shouted order'),
('D','b1','','간다! 그대로 쭉 가!','','rough confident shout, instant answer, fast'),
('W','b2','','미쳤냐! 쭉 가면 죽어!','','low, angry, cutting him off, very fast'),
('D','b3','','나 믿고 밟아! 속도 줄이지 마!','','rough confident shout, hammering every word'),
('W','b4','','야! 너 어디로 들어와! 비켜!','','low furious roar, fast'),
('D','b5','','못 비켜, 인마!','','through gritted teeth, rough, loud'),
('W','b6','','심덕수!','','one huge hoarse roar, pitch falling'),
('D','c1','','엔진 나갔다! 조종간도 안 먹어!','','choking on smoke, rough, fast, straining'),
('W','c2','','뛰어내려! 당장!','','hard shouted order, low and hoarse'),
('D','c3','','덮개가 안 열려!','','straining hard, rough, short of breath'),
('W','c4','','발로 차! 깨고 나와, 인마!','','hoarse furious order, louder than before'),
('D','c5','','안 되겠다.','','out of breath, low, suddenly calm'),
('D','c6','','원호야. 뒤 조심해. 그놈 아직 있다.','','out of breath, low, calm, steady'),
('W','d1','','덕수야.','','low, flat, hard'),
('W','d2','','대답해.','','low, flat, through clenched teeth'),
('W','d3','','심덕수! 대답해!','','one hoarse furious roar'),
('W','d4','','전원, 남쪽으로. 돌아간다.','','low, flat, hard order')]
def new(name,model,vw,vd,form=1,a=0,b=None): return {'name':name,'model':model,'form':form,'speakers':[{'speaker':'원호','voice':vw},{'speaker':'덕수','voice':vd}],'turns':[{'speaker':'원호' if w=='W' else '덕수','text':('<long pause> ' if i in ('c5','d1','d4') else '')+s,'style':st} for w,i,_,s,_,st in N[a:b]]}
if __name__=='__main__':
    V='/home/claude/work/vox/voice/'; F,G='gemini-3.8-flash-tts','gemini-3.8-flash-lite-tts'; J=[]
    for k in range(4): J+=[new(f'f{21+k}',F,'Algenib','Charon'),new(f'g{21+k}',G,'Algenib','Charon',2)]
    for k in range(2): J+=[new(f'f{25+k}',F,'Algenib','Alnilam'),new(f'g{25+k}',G,'Algenib','Alnilam',2)]
    for k,v in (('h1','Charon'),('h2','Algenib')): J.append({'name':k,'model':F,'form':1,'speakers':[{'speaker':'x','voice':v}],'turns':[{'speaker':'x','text':'<breath> <breath> <breath> <gasp> <breath> <breath> <breath>','style':'heavy strained breathing inside an oxygen mask, exhausted, no words'}]})
    json.dump({'gap':1,'jobs':J},open(V+'talk.json','w'),ensure_ascii=False,indent=1); print(len(J))

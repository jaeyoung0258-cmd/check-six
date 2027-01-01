"""감정과 급박함을 세게. 낮은 군인 목소리는 그대로 두고, 그 순간에 밀어 넣는다"""
import sys,json,re; sys.path.insert(0,'/home/claude/work/rough'); import sol
book=sol.book; N=sol.N
HEAD='''You are a Korean film actor in a Korean War air force movie, recording one role. Speak Korean only.
ROLE: {who}
VOICE: very low, thick chest voice, ruined by years of shouting orders and smoking. Gravel under every word. Never light, never nasal, never pretty.
MAN: a career officer, not a street thug. No swagger, no drawl, no slouch. Blunt and dead serious.
SCENE: {where}
'''
TAIL='''HOW: I give you the situation, what was just said to you, and the line. Say it once. Keep the names, numbers and meaning, but it must come out as your own words in that moment, never as text on a page. {len} Swear only if the line swears. Never speak stage directions, sound descriptions or comments.'''
NOW={'hot':'RIGHT NOW: you are inside it. The engine and the guns are deafening, the turn is crushing you, you cannot get your breath. A man you love dies in the next two seconds unless he hears you. ROAR it into the radio from the gut, throat tearing, voice cracking at the top, words slamming into each other with no gap. The fear and the rage must be audible. If it sounds calm, tidy, controlled or read aloud, the take is thrown away.\n',
'self':'RIGHT NOW: you are inside it. The engine and the guns are deafening, the turn is crushing you, you cannot get your breath. An enemy is right there and you are seconds from dying, or you have just lived through it. It bursts out of you into the radio, throat tearing, voice cracking, words slamming into each other with no gap. Terror, relief or fury must be audible. If it sounds calm, tidy or read aloud, the take is thrown away.\n',
'scope':'RIGHT NOW: you are on the ground with a headset, watching the dots on the scope, and you cannot do anything but shout. Men are about to die and only your voice can reach them. Fast, hard, hoarse, half out of your chair. If it sounds like an announcement or read aloud, the take is thrown away.\n',
'air':'RIGHT NOW: you are in the cockpit over enemy country, nerves stretched tight, eyes sweeping the sky. You speak because you must: short, low, pressed out between breaths. Something is wrong and you can feel it. Not calm, held down by force.\n',
'tell':'RIGHT NOW: you are telling it, years later at night, to the one man who was also there. You have never said this aloud. You keep the voice low and it almost holds: the breath shakes, a word catches in the throat, you swallow and push on. Guilt and longing sit under every word. No crying, no performing sadness, no storyteller or narrator voice.\n',
'brief':'RIGHT NOW: you are sending these boys out and some of them will not come back. You have not slept. You are angry at the target and at yourself, and you bite it off in short hard pieces. Urgent, heavy, looking each man in the eye. Not a lecture, not an announcement.\n',
'teach':'RIGHT NOW: you are in the air with students, shouting over an old engine. Hard, impatient, alive, proud of them and hiding it.\n'}
LEN={'hot':'You may repeat a word, break off or gasp the way a man in panic does. Two or three seconds.','self':'You may repeat a word, break off or gasp the way a man in panic does. Two or three seconds.','scope':'Two or three seconds.','air':'One breath.','tell':'Do not rush and do not drag.','brief':'No pauses for effect.','teach':'Quick.'}
def mood(s):
    n=s['name']
    if s['loud']: return 'scope' if s['role']=='tower' else 'self' if s['role'] in ('yun','kang','cho','n1','n2','n3','bomb') and s['name'][:2]!='g' else 'hot'
    if n[0] in 'ws': return 'tell'
    if n[0]=='b': return 'brief'
    if n in ('r1','r1d'): return 'teach'
    return 'air'
def system(s,m=None): m=m or mood(s); return HEAD.format(who=sol.WHO[sol.role(s)],where=s['scene'].replace(' 서두르지 않는다.','').replace('술자리에서 옛날이야기를 꺼내듯 ',''))+NOW[m]+TAIL.format(len=LEN[m])
MORE={'self':['','한 번 더. 더 급하게. 목이 찢어져도 좋다.\n','한 번 더. 소리가 갈라지고 뒤집혀도 좋다. 말이 앞질러 터져 나온다.\n'],'scope':['','한 번 더. 더 급하게. 저 사람들이 죽는다.\n','한 번 더. 자리에서 벌떡 일어나서 마이크를 붙잡고.\n'],'hot':['','한 번 더. 아직 살아 있다. 아직 늦지 않았다. 목이 찢어져도 좋으니 그가 듣게 만들어라.\n','한 번 더. 이제 마지막이다. 소리가 갈라지고 뒤집혀도 좋다. 말이 앞질러 터져 나온다.\n'],'tell':['','한 번 더. 이번엔 숨이 떨리는 걸 숨기지 못한다.\n','한 번 더. 목이 메어서 말이 한 번 걸린다. 그래도 끝까지 말한다.\n'],'brief':['','한 번 더. 시간이 없다. 이를 악물고 더 빠르게.\n','한 번 더. 이 친구들을 오늘 마지막으로 본다고 생각하고.\n'],'air':['','한 번 더. 더 급하게, 숨이 차서.\n','한 번 더. 지금 막 눈앞에서 본 것처럼.\n'],'teach':['','한 번 더. 더 호되게, 더 빠르게.\n','한 번 더. 웃음이 나오는 걸 참으면서.\n']}
def turn(k,n,m): return f'{MORE[m][n%3]}[상황] {book.LINES[k][1].rstrip(".")}\n{sol.cue(k)}[할 말] “{sol.bone(k)}”'
def jobs(pre,cast,only=None,sess=1,reps=3,most=3,first=0,hear=None):
    J=[]
    for s in book.S:
        L=[k for k,_ in s['lines'] if only is None or k in only]; r=sol.role(s); m=mood(s)
        if not L or r not in cast: continue
        for i in range(0,len(L),most):
            for n in range(sess): J.append({'name':f'{pre}_{s["name"]}','models':['gemini-4-live'],'voice':cast[r],'system':system(s),'take':first+n*reps,**({'mic':1} if hear else {}),'turns':[{'id':k,'take':first+n*reps+j,'say':turn(k,j,m),**({'hear':hear[k]} if hear and k in hear else {})} for k in L[i:i+most] for j in range(reps)]})
    return J

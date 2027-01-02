"""서고의 목소리에게 같은 대사를 읽힌다(고르는 자리에서만 쓴다).  audition.py rak=목소리번호 gyu=목소리번호 …  만든 것은 eleven/talk/aud_배역_번호앞네글자_0.mp3"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); FILE = os.path.join(HERE, 'eleven.json')
SAY = {
  'rak': ['[alert, quick] 앞에 넷이요. 이번엔 안 돌아가요. 섬으로 와요.', '[innocent] 잡담 안 했는데요.', '[light] 노래는 규정에 없던데요.', '[sudden shout] 뒤에 미그요! 꺾어요!', '[out of breath, honest] 놀라면 노래부터 끊겨요.', '[delighted] 예순다섯!', '[light] 아무도 안 셀 거잖아요.', '[curious] 저기 바다에 떠 있는 건요?'],
  'gyu': ['[flat] 허 중위, 잡담 금지다. 노래.', '[puzzled, flat] 왜 그치나?', '[straining, still flat] 그럴 땐 말을 해라.', '[flat] 그걸 왜 세나?', '[calm, curt] 안 쫓아간다. 내려올 때 친다.', '[flat] 관제가 왜 조용하지? 하나도 안 보인다.', '[startled, still a report] 뭐가 이렇게 커!', '[deadpan] 단추부터 고쳐. 2절은 금지다.', '[puzzled] 이 별은 뭔가?'] }
T = []
for q in sys.argv[1:]: k, v = q.split('='); T.append({'do': 'talk', 'id': f'aud_{k}_{v[:4]}', 'lines': [[i, k, s] for i, s in enumerate(SAY[k])], 'cast': {k: v}, 'takes': 1})
J = json.load(open(FILE)); json.dump({'n': J['n'] + 1, 'cap': sum(len(x[2]) for t in T for x in t['lines']) + 50, 'tasks': T + [{'do': 'usage'}]}, open(FILE, 'w', encoding='utf8'), ensure_ascii=False, indent=1); print(len(T))

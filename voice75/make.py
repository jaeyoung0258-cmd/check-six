"""녹음할 일감을 차례대로 voice75/eleven.json 에 쓴다. 올리면 깃허브 작업이 돈다
  make.py first              남은 글자 보기, 서고에서 한국어 목소리 찾기, 허락과 서규정의 후보 셋씩
  make.py design 배역 …       그 배역의 후보 셋(rak gyu mec ctl)
  make.py keep 배역=번째 …     고른 후보를 내 목소리로 남긴다(0, 1, 2)
  make.py talk 묶음 … [takes=2] [cap=글자]    tools/voice/two.py 의 묶음을 녹음한다
  make.py plan               순서와 글자 수
 남긴 목소리의 번호는 eleven_cast.json 에 배역마다 적는다. 2편의 몫은 한 달 16,000자(한도 40,000자를 1편과 나눈 수)"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(HERE, '..', 'tools', 'voice')); import two
FILE = os.path.join(HERE, 'eleven.json'); MINE = 16000; CLOSE = ' Recorded dry and close to the microphone, natural film acting in standard Seoul Korean, no announcer or narrator tone.'
# 새로 만들 목소리 넷. 설명은 영어로, 읽을 말은 그 배역의 대사에서(100자 넘게). 차분한 말과 외치는 말을 섞는다
NEW = {
  'rak': ('허락', 'A Korean man in his mid twenties with a bright, slightly high, light voice. He sits in the back seat of a fighter and counts, chatters and hums. Quick and playful, he never sounds frightened: when things get urgent he only speaks faster and clearer.',
    '앞에 넷이요. 이번엔 안 돌아가요. 섬으로 와요. 잡담 안 했는데요. 노래는 규정에 없던데요. 뒤에 미그요! 꺾어요! 놀라면 노래부터 끊겨요. 예순다섯! 아무도 안 셀 거잖아요. 저기 바다에 떠 있는 건요?'),
  'gyu': ('서규정', 'A Korean man around thirty with a low, even, upright voice. An air force captain who says everything as if giving a short report, even when he is hit, even when it is funny. Dry, restrained, deadpan, clear diction, never harsh.',
    '허 중위, 잡담 금지다. 노래. 왜 그치나? 그럴 땐 말을 해라. 그걸 왜 세나? 안 쫓아간다. 내려올 때 친다. 관제가 왜 조용하지? 하나도 안 보인다. 뭐가 이렇게 커! 단추부터 고쳐. 2절은 금지다. 이 별은 뭔가?'),
  'mec': ('정비사', 'A Korean man in his mid forties with a slow, blunt, slightly rough chest voice. A master sergeant mechanic who tells an obvious lie with a perfectly straight face. Unhurried, flat, deadpan.',
    '페인트가 튀었습니다. 잘 튑니다. 자꾸 튑니다. 붓은 멀쩡합니다. 라디오에서 오징어라고 했습니다. 이 노래, 금지곡 아닙니까? 다들 2절을 기다렸습니다. 1절도 금지곡입니다. 페인트가 튀었습니다. 잘 튑니다.'),
  'ctl': ('대구 관제', 'A Korean man in his late twenties with a crisp, level, businesslike voice. A radar controller who reports absurd things as plain facts. Quick, clear, medium pitch, no emotion added.',
    '끄지 마. 노래하는 놈은 쏘지 말라고 해 놨다. 이제 들립니까? 그쪽 송신 단추가 눌려 있었습니다. 4분 반이요. 1절만 여덟 번이요. 비상, 비상. 훈련이 아니다. 노래하는 놈은 쏘지 말라고 해 놨다.') }
# 서고에서 고를 배역. 찾은 목록(voices_*.json)에서 나이와 결로 추린다
FIND = { 'yun': '1편에서 정한 번호를 그대로', 'tra': '사십 대 남자, 느리고 점잖음', 'bos': '오십 대 남자, 걸걸하고 큼', 'ann': '남자 아나운서, 또박또박', 'dj': '여자, 밤 라디오 진행자, 나긋함', 'cap': '오십 대 남자, 낮고 짧음', 'sea': '스무 살 안팎 남자, 얇고 앳됨', 'spk': '대구 관제와 같은 번호', 'hil': '삼십 대 남자, 굵고 빠름, 산 위에서 무전으로 소리치는 레이더병',
  'mol': '삼십 대 중반 남자, 마르고 낮음, 가르치듯 짧게. 임무 7에서 내가 모는 사람', 'jun': '스물몇 남자, 얇고 또렷하고 곧이곧대로. 열심히 세고 받아 적는 후배', 'fld': '사십 대 남자, 비행장 무전, 급함' }
def design(k): n, d, t = NEW[k]; assert 100 <= len(t) <= 1000 and len(d + CLOSE) <= 1000, (k, len(t)); return {'do': 'design', 'id': k, 'desc': d + CLOSE, 'text': t}
def write(tasks, cap): J = json.load(open(FILE)) if os.path.exists(FILE) else {'n': 0}; json.dump({'n': J['n'] + 1, 'cap': cap, 'tasks': tasks}, open(FILE, 'w', encoding='utf8'), ensure_ascii=False, indent=1); print(len(tasks), '가지 일감. 이번 한도', cap, '자')
size = lambda L: sum(len(q[2]) for q in L)
if __name__ == '__main__':
    a = sys.argv[1:] or ['plan']; o = dict(q.split('=') for q in a[1:] if '=' in q); N = [q for q in a[1:] if '=' not in q]
    if a[0] == 'first': T = [{'do': 'usage'}] + [{'do': 'voices', 'tag': f'ko_{g}', 'q': {'language': 'ko', 'gender': g}} for g in ('male', 'female')] + [design('rak'), design('gyu')]; write(T, sum(len(t.get('text', '')) for t in T))
    elif a[0] == 'design': T = [design(k) for k in N]; write(T, sum(len(t['text']) for t in T))
    elif a[0] == 'keep':
        T = []
        for k, i in o.items(): G = json.load(open(os.path.join(HERE, 'eleven', 'design', k + '.json'), encoding='utf8'))['made']; T.append({'do': 'keep', 'id': k, 'gid': G[int(i)]['gid'], 'name': 'two ' + k, 'desc': (NEW[k][1] + CLOSE)[:1000]})
        write(T, 0)
    elif a[0] == 'talk': T = [two.task(n, takes=int(o.get('takes', 1))) for n in N]; write(T, int(o.get('cap', sum(size(t['lines']) * t['takes'] for t in T))))
    else:
        L = {n: size(two.task(n)['lines']) for n in two.S}; big = [n for n in L if L[n] > 2000]; say = lambda p: sum(v for n, v in L.items() if p(n)); m1 = lambda n: n[:3] == 'm1_' or n in ('cut', 'sent', 'msl', 'tail', 'hurt', 'mig', 'news', 'door') or n.startswith('clock'); d = sum(len(NEW[k][2]) for k in NEW)
        print('후보 듣기', d, '자. 임무 1에 드는 것', say(m1), '자. 나머지', say(lambda n: not m1(n)), '자. 모두', d + sum(L.values()), '자, 몫', MINE, '에서 다시 뽑을 것', MINE - d - sum(L.values()), '자. 한 번에 2,000자를 넘는 묶음', big)

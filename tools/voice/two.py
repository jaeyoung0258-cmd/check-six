"""2편(1970년대)의 녹음 대본.  two.py [check | count | show 묶음 | task 묶음 …]
  말은 게임 파일에 있는 그대로 적고, 여기서는 누가 어떻게 말하는지를 정한다. check 는 게임에서 하는 말이 여기 다 있는지 견준다(acorn 이 있는 곳을 CS_LIB 로)
  게임은 말을 '말하는 이|말' 로 찾는다(vox75.js). 그래서 말을 한 글자라도 고치면 그 줄만 목소리 없이 자막으로 나가고, check 에 걸린다
  말투는 영어로 짧게. 웃긴 말일수록 웃기려 하지 않는다. 허락은 급해도 겁먹지 않고 말만 빨라진다. 규정은 끝까지 보고하듯 말한다
  시각(세 시 위! 같은 것)은 CLOCK 에서 서른여섯 가지를 통문장으로 읽히고, 쉼표와 느낌표에서 잘라 다른 말과 이어 쓴다"""
import hashlib, json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.dirname(os.path.dirname(HERE))
# 목소리. 게임의 말하는 이(글자)와 목소리는 거의 하나씩이지만, 단역 몇은 한 사람이 둘을 맡는다
CAST = {
  'rak': '허락', 'gyu': '서규정', 'yun': '윤재근', 'mec': '정비사', 'tra': '수송기 기장', 'bos': '갑판장', 'ctl': '대구 관제', 'ann': '라디오 뉴스', 'dj': '음악 방송', 'cap': '북쪽 선장, 구조함 함장', 'sea': '북쪽 선원, 구조함 수병', 'spk': '기지 스피커', 'hil': '산꼭대기 레이더',
  'mol': '두더지(1973년)', 'jun': '두더지의 후배', 'fld': '사막 비행장', 'lil': '폭격기 라일락', 'fac': '정유공장 지붕' }
OF = dict(L='rak', G='gyu', Y='yun', M='mec', T='tra', N='bos', C='ctl', R='ann', K='cap', Q='cap', J='sea', S='sea', B='spk', P='hil', D='mol', H='jun', Z='fld', V='lil', W='fac')
S = {}
def scene(name, text):
    L = []
    for q in text.strip().split('\n'):
        q = q.strip()
        if not q: continue
        who, s, how = [x.strip(' /') for x in (q + ' / ').split(' / ')[:3]]; L.append((who[0], who[2:] or OF[who[0]], s, how))
    S[name] = [(w, c, s, '' if i and L[i - 1][1] == c and L[i - 1][3] == h else h) for i, (w, c, s, h) in enumerate(L)]      # 같은 사람이 같은 말투로 이어 말하면, 말투는 첫 줄에만
# ---------- 임무 1 ----------
scene('m1_call', '''
L / 예순둘, 예순셋, 예순넷. / counting under his breath
G / 뭘 세나? / flat
L / 밤새 섬 앞까지 왔다 간 미그요. / matter-of-fact
B / 비상! 미그 네 대, 백령도로 온다! / shouting into a loudspeaker
''')
scene('m1_in', '''
L / 앞에 넷이요. 이번엔 안 돌아가요. 섬으로 와요. / alert, quick
G / 허 중위, 잡담 금지다. / flat
L / 잡담 안 했는데요. / innocent
G / 노래. / flat
L / 노래는 규정에 없던데요. / light
Y / 선 넘었다. 쏴. / cutting in, curt
''')
scene('cut', '''
G / 왜 그치나? / puzzled, flat
L / 뒤에 미그요! 꺾어요! / sudden shout
G / 그럴 땐 말을 해라. / straining, still flat
L / 놀라면 노래부터 끊겨요. / out of breath, honest
''')
scene('m1_end', '''
G / 그걸 왜 세나? / flat
L / 아무도 안 셀 거잖아요. / light, looking out
Y / 오늘 여기서 아무도 안 쐈다. 알았으면 두 번 눌러. / low, final
Y / 대답해. 두 번. / low, waiting
L / 저기 바다에 떠 있는 건요? / curious
Y / 쇳덩이다. / dry
''')
scene('sent', '''
L / 예순다섯! / delighted
L / 예순여섯! / delighted
L / 예순일곱! / delighted
L / 예순여덟! / triumphant
L / 예순다섯이요. / quick
L / 예순여섯이요. / quick
L / 예순일곱이요. / quick
L / 예순여덟이요. / quick
L / 예순다섯. 넘어갔어요. / casual
L / 예순여섯. 넘어갔어요. / casual
L / 예순일곱. 넘어갔어요. / casual
L / 예순여덟. 넘어갔어요. / relieved
L / 하나! / delighted
L / 둘! / delighted
L / 셋! / delighted
L / 넷! / delighted
''')
# ---------- 어느 임무에서나 ----------
scene('msl', '''
L / 소리 바뀌었죠? 지금이요! / excited
L / 나갔어요! / excited
L / 빗나갔어요. / disappointed
L / 이것도 빗나갔어요. / disappointed
L / 바다가 맞았어요. / deadpan
L / 미사일 다 썼어요. / quick
G / 기관포로 한다. / flat
L / 미사일이요! 계속 꺾어요! / shouting
L / 또 쐈어요! 꺾어요! / shouting
L / 지나갔어요. 바다로 가네요. / breathing out
L / 빗나갔어요. 쟤 것도 빗나가네요. / breathing out, amused
''')
scene('tail', '''
L / 아직 말도 안 했는데요. / surprised
L / 어, 또 먼저 꺾으셨네. / impressed
L / 이제 저 없어도 되겠는데요. / teasing
L / 아직 붙어 있어요! / shouting
L / 더 꺾어요! / shouting
L / 더요, 더! / shouting, straining
L / 떨어졌어요. / breathing out
L / 안 따라와요. / breathing out
Y / 떼어 냈다. 하던 거 해. / curt
Y / 그건 내가 데려간다. / curt
L / 뒤에 붙어 있어요. 떼고 가요. / low, quick
''')
scene('hurt', '''
L / 맞았어요! 날개 붙어 있죠? / startled
G / 붙어 있다. / flat
L / 또 맞았어요! / shouting
L / 기름 새요! 바늘이 막 내려가요. / alarmed, quick
L / 빙고요. 딱 집에 갈 만큼 남았어요. / steady
L / 진짜 가야 돼요. 바늘이 누웠어요. / insisting
''')
scene('mig', '''
L / 위로 솟아요! / quick, loud
L / 쟤 또 위로 가요. / knowing
L / 밑으로 빠져요! / quick, loud
L / 쟤 또 아래로 가요. / knowing
L / 속도 확 줄여요! 앞질러요! / quick, loud
L / 쟤 또 멈춰요. 위로 빼요. / knowing
L / 꺾었어요! 따라 돌지 마요! / quick, loud
L / 쟤는 맨날 오른쪽이네요. / amused
L / 쟤는 맨날 왼쪽이네요. / amused
L / 연기 나요! 바다로 내려가요! / excited
L / 저것도 연기 나요. / pleased
L / 하나 넘어갔어요. / casual
Y / 하나는 내가 잡았다. / curt
Y / 여기도 하나. / curt
L / 쟤들도 집에 가요. / relaxed
G / 안 쫓는다. / flat
G / 선 넘어가면 안 쫓는다. / flat
''')
# ---------- 임무 2 ----------
scene('m2_haul', '''
N / 천천히 감아! 올라온다! / yelling over the wind
S / 라디오에선 천둥이라던데요. / young, puzzled
N / 꼬리 달린 천둥이다. 덮어. / gruff
''')
scene('m2_in', '''
T / 수송기, 사곶에서 뜬다. 다친 사람 둘하고 쇳덩이 하나 실었다. / slow, steady
L / 쇳덩이요? / curious
Y / 너희가 떨어뜨린 거다. / dry
Y / 지난번에 내가 떨어뜨린 거다. / dry
Y / 북쪽은 내가 막는다. 수송기는 네가 데려가. / order
Y / 이쪽에도 둘 왔다. 안 넘긴다. 거긴 너희뿐이다. / busy, clipped
''')
scene('m2_stoop', '''
L / 위로 갔어요. 쟤가 더 빨라요. / looking up
G / 안 쫓아간다. 내려올 때 친다. / flat, sure
L / 너무 멀리 왔어요. 수송기 혼자 있어요! / alarmed
G / 돌아간다. / flat
G / 빈손으로 쫓는다. 저쪽은 모른다. / flat, sure
L / 셋 다 갔어요. / relaxed
L / 대청도 보여요. / relaxed
''')
scene('ward', '''
T / 맞았다. 아직 난다. / steady, as if reporting weather
T / 왼쪽 엔진 하나 껐다. 셋으로 간다. / steady
T / 또 맞았다. 기체가 떨린다. / tighter
T / 하나 더 꺼졌다. 오래 못 간다. / tight, low
L / 수송기 맞았어요! / alarmed
L / 머리 위요! 수송기로 가요! / shouting
L / 쟤 총알 떨어졌나 봐요. 집에 가요. / amused
L / 뒤에 붙으니까 그냥 가네요. / pleased
L / 저놈도 못 쏘고 가요. / pleased
L / 겁먹었어요. / grinning
''')
scene('m2_belly', '''
T / 밑에서 쏜다! / shouting, startled
G / 어디야? / sharp
L / 안 보여요! 의자 밑은 의자만 보여요! / frantic
G / 내려간다. / flat
L / 저기요! 물 위에! / shouting
L / 더 내려가야 보여요. 위에선 바다만 보여요. / urgent
L / 또 수송기 밑으로 가요! / shouting
''')
scene('m2_end', '''
T / 대청도 넘었다. 고맙다. / warm, plain
G / 밑에서 오면 노래가 안 그치는군. / thinking aloud
L / 밑은 안 보이니까요. / plain
Y / 한 대가 얕은 데 빠졌다. 저쪽이 찾으러 올 거다. / low
Y / 내가 잡은 한 대가 얕은 데 빠졌다. 저쪽이 찾으러 올 거다. / low
''')
# ---------- 임무 3 ----------
scene('m3_raise', '''
J / 여섯 달 걸렸습니다. / young, tired
K / 불 꺼. / low
J / 아직 안 묶었습니다. / whispering
K / 꺼. 섬에서 본다. / low, hard
''')
scene('m3_in', '''
Y / 레이더에 배 셋. 불을 껐다. / low
G / 고깃배 아닙니까? / flat
Y / 고깃배는 불을 켠다. / dry
Y / 봄에 빠진 미그를 건져 간다. / low
Y / 선 넘기 전에 셋 다 가라앉혀. / order
Y / 하나만 돌아가도 또 온다. / low
''')
scene('m3_song', '''
G / 그 노래, 제목이 뭔가? / idle, flat
L / ‘불을 켜 두세요’요. / proud
G / 뭘 켜? / flat
L / 제목이요. 등화관제에 방해된다고 금지곡 됐어요. / explaining
G / 조명탄. / flat order
L / 네, 불 켭니다. / cheerful
L / 불 켤게요! / cheerful
K / 누가 불 켰나! / roaring
J / 하늘입니다! / panicked
''')
scene('m3_see', '''
L / 셋이요! 가운데 배에 날개 있어요! / excited
G / 저거군. / flat
L / 올라와요! 꺾으면서 가요! / shouting
L / 한 통 나갔어요. 세 통 남았어요. / quick
L / 두 통 남았어요. / quick
L / 마지막 한 통이요. / serious
L / 로켓 끝이요. 기관포만 남았어요. / quick
L / 바다만 팼어요. / deadpan
L / 스쳤어요. / let down
L / 명중이요! / excited
L / 거의 다 들어갔어요! / thrilled
L / 불붙었어요. 저건 놔둬도 가라앉아요. / calm
L / 미그 실은 배요! 기울어요! / thrilled
L / 배가 꺾어요! / quick
''')
scene('m3_talk', '''
L / 불 켜니까 진짜 잘 보이네요. / amused
G / 금지할 만하군. / deadpan
G / 그 노래, 2절도 있나? / idle
L / 있죠. / hopeful
G / 부르지 마라. / flat
''')
scene('m3_run', '''
L / 다음 배요! / quick
L / 다음, 미그 실은 배요! / quick
L / 선까지 반 왔어요. / worried
L / 선 넘어가요! 500미터요! / shouting
L / 조명탄 꺼져 가요. / worried
L / 꺼졌어요. 아무것도 안 보여요. / low
G / 쏘는 데를 쏜다. / flat, sure
L / 저기요! 저기서 쏴요! / shouting
L / 바다요! 당겨요! / screaming
''')
scene('m3_end', '''
L / 다 가라앉았어요. 미그도요. / breathing out
Y / 거기 깊나? / low
L / 얕아요. 날개 끝이 보여요. / looking down
Y / 그럼 이번엔 우리가 건진다. / low, decided
''')
# ---------- 임무 4 ----------
scene('m4_grope', '''
N / 꼬리 찾았습니다. / hushed
Q / 불 꺼. 저쪽에서 본다. / low
N / 손이 안 보입니다. / hushed, annoyed
Q / 기다려. 불은 위에서 켠다. / low, sure
''')
scene('m4_radio', '''
R.dj / 대구에서 또 엽서가 왔네요. 이번 주도 못 틀어 드립니다. / soft late-night radio host, apologetic
G / 그 라디오는 뭔가? / flat
L / 비상 장비요. / straight-faced
''')
scene('m4_in', '''
T / 봄에는 고마웠다. 오늘은 조명탄을 싣고 왔다. / slow, warm
Y / 다섯 번 치다. 켜면 저쪽에서도 보인다. / low
N / 줄 잡고 있다. 불 켜 줘. / calling over the wind
G / 불 켜. / flat order
T / 켠다. / steady
N / 보인다! 줄 건다! / yelling
L / 북쪽에 셋이요. 벌써 와요! / alert
G / 수송기부터 막는다. / flat
''')
scene('m4_dark', '''
N / 안 보인다! 멈춘다! / yelling
L / 쟤들도 놓쳤어요. 그냥 돌아가네요. / surprised
L / 빨간 점 보여요? 미그 배기구요. / low, pointing
L / 노래는 켜 두라는데요. / light
G / 켜 두면 수송기가 맞는다. / flat
L / 불 꺼지니까 우리도 놓쳤어요. / relieved
L / 저놈, 우리 온 줄 몰라요. / whispering
N / 아직 멀었나? 물이 차다. / shivering, gruff
T / 더는 못 기다린다. 하나 떨어뜨린다. / steady
T / 하나 더 켠다. / steady
T / 이게 마지막이다. / grave
''')
scene('m4_lift', '''
N / 줄 걸었다. 감는다! / yelling
N / 날개 나왔다! / yelling, excited
N / 바퀴까지 나왔다! 조금만 더! / yelling, straining
N / 보인다. 다시 감는다. / calling
L / 다 갔어요. 이제 없어요. / breathing out
N / 그럼 우리 불도 켠다! 빨리 감아! / yelling
''')
scene('m4_end', '''
N / 다 올렸다. 불 꺼도 된다. / tired, satisfied
G / 끄라잖나. / flat
L / 근데 저거 어디다 둬요? / curious
Y / 너희 격납고. / dry
L / 그럼 우리는요? / taken aback
Y / 밖에 세워. / dry
''')
scene('m4_door', '''
G / 옆 칸에 덮개 씌운 건 뭔가? / flat
M / 보름달입니다. / deadpan
G / 꼬리가 나왔군. / flat
M / 더 큰 덮개가 없습니다. / deadpan
''')
# ---------- 임무 5 ----------
scene('m5_call', '''
M / 오늘 15일이죠? / sleepy
L / 민방위 훈련. / sleepy
M / 이 새벽에요? / doubtful
B / 비상, 비상. 훈련이 아니다. / loudspeaker, hard
G / 허 중위, 타. / short order
C / 폭격기 셋, 기지로 온다. 3분이면 닿는다. / crisp, fast
G / 격납고의 그놈 때문이군. / flat
L / 보름달이요. / dry
''')
scene('m5_in', '''
G / 이륙했다. 구름 속이다. / reporting
G / 관제가 왜 조용하지? / puzzled
L / 바쁜가 보죠. 레이더에 셋, 바로 앞이요. / easy, then alert
G / 하나도 안 보인다. / flat
L / 맞게 가면 부르고, 틀리면 그만 부를게요. / bright idea
G / 뭘? / flat
L / 우리 고사포요! 번쩍할 때 보여요! / shouting
G / 고사포가 우리는 안 쏘는군. / puzzled
L / 그러게요. / puzzled too
''')
scene('m5_guide', '''
L / 왼쪽이요. / calm guiding
L / 더 왼쪽이요. / calm guiding
L / 오른쪽이요. / calm guiding
L / 더 오른쪽이요. / calm guiding
L / 위로요. / calm guiding
L / 아래로요. / calm guiding
L / 더, 더요. / coaxing
L / 반대요, 반대! / quick
L / 뒤쪽이요! 왼쪽으로 크게요! / quick, loud
L / 뒤쪽이요! 오른쪽으로 크게요! / quick, loud
L / 네, 거기요. / pleased
L / 지나쳤어요! 늦춰요! / quick, loud
L / 그대로요. 곧 앞으로 나와요. / calm
L / 4킬로요. / calm
L / 3킬로요. / calm
L / 2킬로요. / tense
L / 1킬로요. / tense, low
L / 곧 보여요. / tense, low
''')
scene('m5_bomber', '''
L / 앞에 불 두 개, 저거요! / shouting
L / 저거요! / shouting
G / 뭐가 이렇게 커! / startled, for once
L / 꼬리에서 쏴요! 밑으로요! / shouting
L / 멀어요. 더 붙어요! / urgent
L / 밑에선 못 쏘네요. / pleased
L / 꺾어요! 놓치지 마요! / shouting
L / 안 보여요? 저만 믿어요. / reassuring
L / 연기 나요! / excited
L / 엔진 하나 꺼졌어요! 아직 날아요! / excited
L / 하나! 다음 놈, 더 앞이요. / excited, then quick
L / 둘! 하나 남았어요. / excited, then quick
L / 셋! 다 떨어졌어요! / thrilled
L / 내려가요! 구름 밑으로요! / shouting
G / 보인다. / low
G / 저기 기지다. / low
L / 이제 미사일 잡혀요! / excited
L / 너무 내려왔어요. 다시 위로요. / quick
L / 기지까지 5킬로요! / alarmed
L / 2킬로! 폭탄문 열었어요! / shouting
''')
scene('m5_ground', '''
M / 이 노래, 금지곡 아닙니까? / flat, looking up
C / 끄지 마. 노래하는 놈은 쏘지 말라고 해 놨다. / businesslike
''')
scene('m5_end', '''
L / 대위님, 송신에 불 들어와 있는데요. / uneasy
G / 언제부터? / flat
C / 이제 들립니까? / businesslike
G / 들린다. 왜 조용했나? / flat
C / 그쪽 송신 단추가 눌려 있었습니다. 4분 반이요. / businesslike
L / 그럼 노래도요? / small voice
C / 1절만 여덟 번이요. / deadpan
G / 단추부터 고쳐. / flat
''')
half = lambda q: f'{q // 2}분' + (' 반' if q % 2 else ''); n_ = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두', '열세', '열네', '열다섯']
scene('m5_count', 'C / 그쪽 송신 단추가 눌려 있었습니다. / businesslike\n' + '\n'.join(f'C / {half(q)}이요. / businesslike' for q in range(3, 21) if q != 9) + '\n' + '\n'.join(f'C / 1절만 {t} 번이요. / deadpan' for t in n_[2:13] if t != '여덟'))
scene('m5_door', '''
M / 다들 2절을 기다렸습니다. / deadpan
G / 2절은 금지다. / flat
M / 1절도 금지곡입니다. / deadpan
''')
# ---------- 임무 6. 허락은 불려 갔다 온 뒤라 노래도 농담도 안 하고, 규정집을 읽듯이 보고한다 ----------
scene('m6_call', '''
M / 노래 금지는 몇 조예요? / teasing, deadpan
L / 없어서 새로 만든답니다. / flat, not looking up from a book
G / 다 외웠나? / flat
L / 비상활주로가 있습니다. 기지 옆 고속도로입니다. / reciting a rulebook
G / 차가 다닌다. / flat
L / 규정집에는 안 다닙니다. / reciting, straight-faced
''')
scene('m6_hill', '''
P / 북쪽에서 하나 들어왔다. 강을 타고 온다. / radar man, brisk radio report
P / 골짜기로 들면 여기서는 안 보인다. / brisk
P / 보였다. / quick
P / 또 가렸다. / quick, annoyed
P / 산 밑까지 왔다! / urgent
P / 올라온다! 여기로 온다! / shouting
P / 떨어뜨렸다! / shouting, bombs away
P / 빗나갔다! / relieved shout
P / 맞았다. 아직 돈다. / coughing, steady
P / 북쪽으로 넘어갔다. / relieved
P / 하나 더 온다. 동쪽 골짜기로 돈다. / brisk
P / 남쪽에도 하나. 호수를 타고 온다. / brisk
P / 작은 놈이 하나 더 보였다. 금방 숨었다. / puzzled
P / 그 작은 놈, 또 숨었다. / wary
P / 아직 다 보인다. / relieved, plain
P / 오늘은 노래 안 하나? / dry, friendly
''')
scene('m6_book', '''
G / 눈으로 찾는다. / flat
G / 오늘은 조용하군. / flat, a little curious
L / 규정대로 하겠습니다. / stiff, by the book
G / 여기만 노리는군. / flat
L / 1월에 폭격기를 먼저 찾아낸 레이더입니다. / stiff, by the book
G / 자나? / flat
L / 깨어 있습니다. / stiff
L / 규정집 12조. 볕 드는 산 앞에서는 미사일을 쏘지 않는다. / reciting a rulebook
L / 규정집 3조. 아래를 보려면 기체를 눕힌다. / reciting a rulebook
L / 12조 둘째 줄. 하늘 앞에서는 쏜다. / reciting a rulebook, quicker
L / 빗나갔습니다. / stiff
L / 빗나갔습니다. 꺾는 적은 못 따라갑니다. / stiff
L / 미사일, 산에 맞았습니다. / stiff
L / 미사일 없습니다. 기관포 남았습니다. / stiff
L / 연료 보고드립니다. 돌아갈 만큼 남았습니다. / stiff
L / 보고드립니다. 격추 하나입니다. / stiff, formal
G / 짧게 해. / flat
L / 노래는 규정에 없습니다. / stiff, deadpan
''')
scene('m6_mole', '''
L / 밑에서 나왔습니다. 두더지처럼. / formal, shaken
L / 보고드립니다. 아래에 있습니다. / formal but faster
L / 오른쪽 엔진 멈췄습니다. 연료도 샙니다. / formal, tight
G / 하나로 간다. / flat, calm
L / 보고드립니다. 연료가 샙니다. / formal, tight
L / 두더지 격추입니다. 낙하산 하나 폈습니다. / formal, pleased underneath
''')
scene('m6_door', '''
L / 규정집에 별은 없습니다. / deadpan
M / 그래서 안쪽에 그립니다. / deadpan
''')
# ---------- 임무 7. 1973년, 모래벌판. 두더지는 낮고 짧게, 서두르지 않는다. 후배는 젊고 급하다. 둘 다 군대 말투 ----------
scene('m7_note', '''
Y / 두더지라고 불렀다며. / curt, sliding a notebook across a table
L / 밑에서 나왔으니까요. / plain, honest
Y / 건진 미그 안에 있었다. 말리는 데 반년 걸렸다. / matter-of-fact
L / 1973년 10월, 사막. / reading aloud from a notebook, slow
L / 하나. 팬텀은 둘이 탄다. 밑은 못 본다. / reading aloud from a notebook, slow
L / 이걸 누가 가르쳤대요? / wry
Y / 그놈이다. / curt
L / 셋째는 찢어졌는데요. / puzzled
Y / 두 개면 됐지. / curt
''')
scene('m7_up', '''
H / 활주로 끝이 날아갔습니다! / young pilot shouting over jet engines
D / 반이면 뜬다. / low, calm, unhurried
Z / 한 놈 맞혔다! / airfield radio, excited
H / 미사일이 두 발뿐입니다. / young, tense
D / 하나는 빗나간다. 나머지로 맞혀라. / low, dry
D / 연기부터 찾아. 팬텀은 연기가 난다. / low, calm, teaching
H / 위에 둘 더 있습니다! / alarmed
H / 뒤에 둘! 꺾으십시오! / shouting
H / 지나갔습니다! / breathless, relieved
D / 다친 놈을 데리고 가는군. / low, observing
''')
scene('m7_hide', '''
D / 다친 놈은 놔둬라. 저놈이 살아 있으면 둘이 못 떠난다. / low, cold, calm
D / 지키는 놈부터, 밑에서 붙는다. / low, calm
H / 왜 밑입니까? / young, curious
D / 팬텀은 둘이 탄다. 뒤에 앉은 놈이 늘 돌아봐. / low, teaching
D / 밑은 못 본다. / low, teaching
H / 돌아봅니다! 더 밑으로! / urgent whisper-shout
H / 들켰습니다! / alarmed
H / 또 들켰습니다! / alarmed
D / 모른다. 그대로. / low, very calm
H / 뒤집습니다! / urgent
D / 밑을 보려는 거다. 땅에 붙어. / low, calm
D / 됐다. 올라가서 쏴. / low, curt
''')
scene('m7_shoot', '''
D / 모래가 뒤에 있으면 안 잡힌다. 밑에서 쏴. / low, calm, teaching
D / 하나는 빗나간다고 했다. / low, dry
H / 두 발 다 나갔습니다! / alarmed
D / 이제 기관포다. / low, calm
H / 하나! 적겠습니다! / excited
D / 내려가서 적어라. / low, dry
H / 둘! / excited
D / 둘. / low, flat
D / 셋. 다 잡았다. / low, flat, quietly satisfied
''')
scene('m7_tail', '''
H / 중대장 동지, 뒤에! / shouting
H / 아직 뒤입니다! / shouting
H / 떨어졌습니다! / relieved
Z / 뒤에 하나 붙었다! / airfield radio, shouting
Z / 아직 뒤에 있다! / airfield radio, shouting
D / 맞았다. 아직 난다. / low, steady
H / 뒤에 붙었습니다! / panicking, being chased
D / 크게 돌아라. 내가 간다. / low, firm
H / 아직 뒤에 있습니다! / panicking
H / 떨어졌습니다. 살았습니다. / out of breath, relieved
H / 맞았습니다! 먼저 갑니다! / strained
D / 가라. 혼자 한다. / low, calm
''')
scene('m7_land', '''
H / 돌아갈 기름만 남았습니다. / tense
D / 너는 돌아가라. / low, calm
D / 저놈은 내려야 한다. / low, thinking
D / 내릴 때는 못 도망간다. / low, teaching
H / 한 놈이 내리려고 합니다! / urgent
Z / 한 놈이 내리려고 한다! / airfield radio, urgent
D / 기름을 버린다. 곧 내린다. / low, calm
D / 바퀴 내렸다. / low, quiet
D / 지금이다. / low, curt
D / 높으면 대공포가 쏜다. 물에 붙어. / low, calm
D / 돌아갈 기름이다. 빨리 끝낸다. / low, calm
D / 기름이 없다. / low, grim
D / 도망간다. 집으로 간다. / low, observing
''')
scene('m7_home', '''
Z / 우리는 여기 온 적이 없다. 알았으면 두 번 눌러. / airfield radio, flat, official
Z / 두 번 눌러. / airfield radio, flat, a little impatient
H / 그럼 수첩에는 뭐라고 적습니까? / young, earnest
D / 배운 것만 적어라. / low, dry
''')
scene('m7_clock', '\n'.join(f'H / {a}! / {"young pilot, shouting" if i % 9 == 0 else ""}' for i, a in enumerate([f'{h} 시{u}' for h in ['열두', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한'] for u in ['', ' 위', ' 아래']])))
# ---------- 임무 6과 8 ----------
scene('book', '''
L / 후방석에서 보고드립니다. / formal, unhurried
L / 여섯 시 방향 아래쪽에서 접근하는 물체는, / formal, unhurried, cut off mid-sentence
L / 적기였습니다. / formal, shaken
L / 후방석에서 보고드립니다. / formal, unhurried
L / 뒤쪽 위에서 접근하는 물체는, / formal, unhurried, cut off mid-sentence
L / 적기였습니다. / formal, shaken
L / 하나. / clipped
L / 둘. / clipped
L / 셋. / clipped
L / 넷. / clipped
''')
# ---------- 임무 8 ----------
scene('m8_yard', '''
R / 사흘 전 판문점에서 나뭇가지를 치던 유엔군 장교 두 명이, 북한군의 도끼에 목숨을 잃었습니다. / formal newsreader, grave
M / 이건 진짜죠? / quiet
G / 진짜다. / low, flat
Y / 나무 한 그루 베는 동안 저 위에 떠 있겠단다. 선까지 데려다주고 와. / curt, walking past
''')
scene('m8_lil', '''
V / 여기는 라일락. 뒤는 우리 연기밖에 안 보인다. / bomber captain on the radio, tired, matter-of-fact
V / 라일락, 맞았다. 엔진 하나 껐다. / steady
V / 라일락, 또 맞았다. 불이 안 꺼진다. / tense
V / 라일락, 세 번째다. 한 발만 더 맞으면 못 뜬다. / strained
V / 라일락, 떨어진다. 떨어진다. / shouting over alarms
V / 라일락. 공기가 말랐다. 이제 줄이 안 생긴다. / matter-of-fact
V / 여기는 라일락. 한 발도 안 맞았다. 돌아간다. / relieved, warm
V / 여기는 라일락. 돌아간다. 셋 다 날고 있다. / tired, relieved
''')
scene('m8_yun', '''
Y / 위는 내가 본다. 너희는 뒤를 봐라. / curt
Y / 여기서는 다 하얀 줄을 끈다. 몰래는 못 와. / curt, dry
Y / 그놈은 내가 쫓는다. / curt
Y / 폭격기에서 떨어졌다. 돌아와. / sharp
''')
scene('m8_book', '''
L / 보고드립니다. 하나 왔습니다. / stiff, by the book
G / 어디? / flat
L / 가운데 줄 속입니다. / stiff, by the book
L / 왼쪽 줄 속입니다. / stiff
L / 오른쪽 줄 속입니다. / stiff
G / 앞이 안 보인다. / flat
L / 저쪽도 우리를 못 봅니다. / stiff, by the book
L / 밑으로 지나갑니다. 뒤로 붙으십시오. / stiff
L / 앞에 있습니다. / stiff
L / 옆줄로 건너갑니다. / stiff
L / 줄 밖으로 나갔습니다. / stiff
L / 연기가 납니다. / stiff
L / 폭격기를 겨누고 있습니다. / stiff, tight
L / 못 보고 지나갔습니다. / stiff
L / 12조 셋째 줄. 우리 편 앞에서는 안 쏩니다. / reciting a rulebook
''')
scene('m8_rule', '''
G / 보고가 길다. / flat
G / 늦다. / flat
L / 규정대로 했습니다. / stiff, a little hurt
G / 규정 7조가 뭐지? / flat
L / 후방석은 위험을 즉시 알린다. / reciting a rulebook
G / 어떻게 알리라고 돼 있나? / flat
L / 안 적혀 있습니다. / stiff, puzzled
L / 그럼 불러도 됩니까? / hopeful, hardly daring
G / 작게. / curt, a hint of warmth
''')
scene('m8_song', '''
L / 가운데 줄 속이요! / excited shout
L / 왼쪽 줄 속이요! / excited shout
L / 오른쪽 줄 속이요! / excited shout
L / 밑으로 지나가요! 뒤로 붙어요! / excited, quick
L / 바로 앞이요! / excited shout
L / 옆줄로 건너가요! / excited shout
L / 또 건너가요! / excited shout
L / 연기 나요! / excited
L / 폭격기를 겨눠요! / urgent shout
L / 앞에 폭격기예요! 미사일은 안 돼요! / urgent
L / 줄 속으로요! / urgent shout
L / 못 보고 지나갔어요! / thrilled
L / 이제 우리가 뒤예요! / thrilled
L / 또 못 봤어요! / gleeful
L / 두리번거려요. 미사일이요! / excited, quick
L / 줄 속에 둘이요! / excited, quick
L / 줄이 끊겼어요! / excited
G / 보인다. / low, flat
''')
scene('m8_end', '''
L / 괌까지 네 시간이래요. 화장실은 어쩌죠? / sincerely curious
G / 규정집에 있겠지. / dry
L / 나무는 베었대요? / casual
Y / 42분 걸렸단다. / dry
''')
scene('m8_door', '''
M / 다시 부릅니까? / deadpan
L / 규정집 7조예요. / proud
M / 7조에 노래가 있습니까? / deadpan
L / 하지 말라는 말은 없어요. / light
''')
scene('m8_news', '\n'.join(['R / 오늘 아침 서해 하늘에 생긴 하얀 줄은 새털구름으로 밝혀졌습니다. / formal newsreader'] + [f'R / 모두 {n} 줄입니다. / formal newsreader' for n in '한 두 세 네 다섯 여섯 일곱 여덟 아홉 열'.split()] + ['L / 새가 컸나 보네요. / innocent']))
# ---------- 임무 9 ----------
scene('m9_top', '''
P / 산꼭대기다. 아직 떠 있나? / radar operator on the radio, low, night-shift voice
G / 기름 반 남았다. / flat
P / 폭격기 하나가 처졌다. 엔진 둘이 꺼져서 낮게 온다. / matter-of-fact
P / 그런데 점이 두껍다. 둘이 겹친 것 같다. / slower, suspicious
G / 가 본다. / curt
P / 북쪽으로 넘어갔다. / matter-of-fact
''')
scene('m9_lil', '''
V / 라일락 넷. 밑에 뭐가 있나? 여기서는 안 보인다. / bomber captain on the radio, tired, uneasy
V / 라일락 넷, 이제 혼자 간다. 덕분에 살았다. / tired, relieved
V / 라일락 넷, 맞았다! 밑에서 쏜다! / alarmed shout
V / 또 맞았다. 불이 안 꺼진다. / tense
V / 한 발만 더 맞으면 못 뜬다. / strained
V / 라일락 넷, 떨어진다! / shouting over alarms
''')
scene('m9_find', '''
L / 엔진 둘이 꺼져도 여섯 개가 남는대요. / conversational, impressed
G / 우리는 처음부터 두 개다. / dry
L / 두더지요! 폭격기 밑에! / urgent shout
G / 왜 안 쏘지? / low, puzzled
L / 우리 기다리나 봐요. / quiet, uneasy
G / 바다에 붙는다. 우리가 더 밑으로 간다. / decided
L / 쏘면 폭격기도 맞아요! / urgent
L / 위에서는 폭격기에 가려요! 더 밑으로요! / urgent
L / 떨어져 나왔어요! / excited shout
L / 또 나왔어요! / excited shout
''')
scene('m9_hunt', '''
L / 없어졌어요. / uneasy
G / 물에 붙는다. / flat, decided
L / 밑이요! 밑에서 쏴요! / panicked shout
L / 또 밑이요! / panicked shout
L / 위로 솟았어요! 미사일이요! / excited, quick
L / 또 위예요! / excited shout
L / 밑에 있어요! 따라와요! / alarmed
L / 밑으로는 못 오네요. / relieved
G / 밑이 없으니까. / dry
L / 도로 폭격기 밑으로 가요! / urgent
L / 꼬리에 맞았어요! 그래도 날아요! / disbelieving
L / 연기 나요! 이제 못 숨어요! / excited
L / 해 쪽으로 가요! / quick
L / 소리는 좋은데 저거 해예요. / apologetic
G / 기관포로 한다. / flat, decided
L / 바다가 번쩍여서 안 잡혀요! / frustrated
L / 저 사람, 잘하네요. / admiring, half to himself
G / 칭찬은 잡고 해라. / dry
L / 수첩 쓴 사람이죠? / curious
G / 물어볼 새가 없다. / dry, busy
L / 돌아가요. 집에 가나 봐요. / breathing out
L / 잡았어요! / thrilled shout
''')
scene('m9_end', '''
L / 낙하산이요. 바다로 내려가요. / watching, quiet
G / 헤엄은 잘 치겠지. / dry
L / 쟤 또 오겠죠? / quiet
G / 기름 넣고 온다. / dry
L / 수첩에 찢어진 줄, 이건가 봐요. / thoughtful
G / 뭐라고 적혔는데? / low
L / 다친 놈은 놔둬라. 지키러 온다. / reading it out slowly
''')
scene('m9_door', '''
M / 두더지가 이렇게 생겼습니까? / deadpan, still painting
L / 수염이 없어요. / serious
M / 됐습니까? / deadpan
G / 수영은 못 하게 생겼군. / dry
''')
scene('m9_news', '''
R / 오늘 저녁 서해에 떠 있던 낙하산은 해파리로 밝혀졌습니다. / formal newsreader
R / 모두 한 마리입니다. / formal newsreader
L / 헤엄은 잘 치던데요. / innocent
R / 오늘 저녁 서해에서 보인 불빛은 저녁놀로 밝혀졌습니다. / formal newsreader
L / 노을이 총을 쏘던데요. / innocent
''')
# ---------- 임무 10 ----------
scene('m10_dark', '''
R / 지금부터 등화관제입니다. 집집마다 불을 꺼 주십시오. / calm official radio announcement, 1970s
B / 끝집! 불 꺼요! / shouting through a handheld loudspeaker in a dark alley
L / 저 집은요? / innocent, curious
''')
scene('m10_join', '''
G / 정유공장이다. 남는 가스를 태우는 불이라 못 끈다. / flat, explaining
L / 끄면요? / curious
G / 터진다. / flat
L / 그럼 쟤들도 저것만 보고 오겠네요. / realizing, low
C / 셋 내려온다. 불은 안 켰다. / controller on the radio, low, quick
L / 저기요! 불 앞에 까만 거! / urgent, pointing it out
G / 봤다. / curt
G / 애프터버너는 안 켠다. 켜면 우리도 보인다. / low, decided
L / 노래는요? / whispering
G / 작게. / low, dry
''')
scene('m10_fight', '''
L / 미사일이 굴뚝만 봐요! / frustrated
G / 그럼 기관포다. / flat, decided
L / 굴뚝을 맞혔어요. / small, guilty
G / 안 본 걸로 한다. / deadpan
L / 꺾었어요! 안 보여요! / urgent
L / 또 놓쳤어요. / breathing out, annoyed
L / 남은 둘이 안 보여요. / low, uneasy
G / 우리가 먼저 켜기를 기다린다. / low, sure
L / 물에 붙었나 봐요. 레이더에 물만 나와요. / low, uneasy
C / 공장 지붕에 사람들을 올렸다. 소리가 나면 부른다. / controller on the radio, low, quick
G / 저 불만 보고 있으면 된다. 저놈들도 저리로 간다. / calm, sure
L / 솟았어요! 탱크로 가요! / urgent shout
L / 탱크요! 또 가요! / urgent shout
G / 우리가 켠다. 우리부터 보라고. / flat, decided
L / 쟤도 켰어요! 이리 와요! / excited shout
L / 또 물었어요! 이리 와요! / excited shout
L / 우리를 놓쳤어요. 도로 껐어요. / relieved, quick
''')
scene('m10_tank', '''
L / 탱크 하나 붙었어요! / alarmed
G / 덕분에 잘 보이는군. / dry, bitter
L / 두 개째요! / alarmed
L / 세 개째요! / alarmed, strained
L / 두 개밖에 안 남았어요! / strained
L / 탱크 하나 남았어요! / strained shout
L / 하나 남았는데 어디 있는지 모르겠어요. / low, uneasy
G / 노래나 해라. 뒤는 그걸로 본다. / dry
L / 빨간 점 둘이요. 배기구예요. / hushed, spotting something
L / 몸에 불 붙었어요! 이제 못 숨어요! / excited
L / 북쪽으로 달아나요. / breathing out
''')
scene('m10_roof', '''
W / 북쪽에서 소리 난다! / shouting into a radio handset from a windy rooftop
W / 북동쪽에서 소리 난다! / shouting into a radio handset from a windy rooftop
W / 동쪽에서 소리 난다! / shouting into a radio handset from a windy rooftop
W / 남동쪽에서 소리 난다! / shouting into a radio handset from a windy rooftop
W / 남쪽에서 소리 난다! / shouting into a radio handset from a windy rooftop
W / 남서쪽에서 소리 난다! / shouting into a radio handset from a windy rooftop
W / 서쪽에서 소리 난다! / shouting into a radio handset from a windy rooftop
W / 북서쪽에서 소리 난다! / shouting into a radio handset from a windy rooftop
''')
scene('m10_end', '''
L / 밑에서 모자 흔들어요. / pleased, looking down
G / 안전모다. / deadpan
C / 잘했다. 다들 돌아와서 / relieved, cut off in the middle of the sentence
L / 지직거려요. 아무것도 안 들려요. / puzzled
G / 저쪽에서 막는 거다. / low
L / 다 끝났는데 왜 막아요? / quiet, puzzled
G / 안 끝난 거다. / low, flat
''')
scene('m10_door', '''
M / 손전등 켜고 그리니까 삐뚤어집니다. / deadpan, painting
G / 낮에 그린 것도 삐뚤다. / dry
''')
scene('m10_news', '''
R / 조금 전 동해안에서 들린 소리는 정유공장 굴뚝을 턴 소리로 밝혀졌습니다. / formal newsreader
R / 모두 한 번 털었습니다. / formal newsreader
R / 모두 두 번 털었습니다. / formal newsreader
R / 모두 세 번 털었습니다. / formal newsreader
L / 먼지에 날개가 있던데요. / innocent
L / 한 번은 진짜 굴뚝이었어요. / small, guilty
R / 조금 전 동해안에서 보인 불빛은 오징어잡이 배로 밝혀졌습니다. / formal newsreader
L / 배가 아주 빠르던데요. / innocent
''')
# ---------- 바퀴 덮개의 별 ----------
scene('door', '''
G / 이 별은 뭔가? / flat
M / 페인트가 튀었습니다. / deadpan
G / 두 번이나? / flat
G / 세 번이나? / flat
G / 네 번이나? / flat
M / 잘 튑니다. / deadpan
G / 모양 좋게도 튀었군. / dry
G / 또 튀었나? / flat
M / 자꾸 튑니다. / deadpan
G / 붓을 바꿔야겠군. / dry
M / 붓은 멀쩡합니다. / deadpan
G / 이번엔 별이 아니군. / flat
M / 라디오에서 오징어라고 했습니다. / deadpan
G / 크게 잡았군. / dry
''')
# ---------- 라디오 ----------
scene('news', '\n'.join(f'{q} / {"formal newsreader" if "밝혀" in q else ""}' for q in ['R / 오늘 아침 백령도에서 들린 소리는 천둥으로 밝혀졌습니다.'] + [f'R / 모두 {n} 번 쳤습니다.' for n in ['한', '두', '세', '네']] + ['L / 2월인데요.',
  'R / 오늘 낮 사곶 해변에 떨어진 것은 기상 관측 풍선으로 밝혀졌습니다.'] + [f'R / 모두 {n} 개입니다.' for n in ['한', '두', '세', '네']] + ['L / 풍선에 바퀴가 달렸네요.', 'R / 오늘 낮 사곶 해변에서 들린 소리는 기상 관측 풍선이 터진 소리로 밝혀졌습니다.', 'L / 풍선이 기관포도 쏘네요.',
  'R / 어젯밤 서해의 불빛은 오징어잡이 배로 밝혀졌습니다.'] + [f'R / 모두 {n} 척입니다.' for n in ['한', '두', '세']] + ['L / 오징어는 동해인데요.',
  'R / 어젯밤 백령도 하늘이 밝았던 것은 보름달로 밝혀졌습니다.'] + [f'R / 모두 {n} 번 떴습니다.' for n in ['한', '두', '세']] + ['L / 달은 초저녁에 졌는데요.',
  'R / 오늘 새벽 대구에 울린 사이렌은 민방위 훈련으로 밝혀졌습니다.'] + [f'R / 모두 {n} 번 울렸습니다.' for n in ['한', '두', '세']] + ['L / 훈련을 새벽에 해요?',
  'R / 강원도 산불은 등산객의 담뱃불로 밝혀졌습니다.'] + [f'R / 모두 {n} 군데입니다.' for n in ['한', '두', '세', '네']] + ['L / 네, 그렇게 알겠습니다.']))
# ---------- 시각. 통문장으로 읽히고, 쉼표와 느낌표에서 잘라 머리와 꼬리로도 쓴다 ----------
HOUR = ['열두', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한']; AT = [f'{h} 시{u}' for h in HOUR for u in ['', ' 위', ' 아래']]
TAILS = ['우리 뒤로 돌아요.', '올라가요.', '이쪽으로 와요.', '내려가요.', '달아나요.', '다 돌아왔어요.', '물에 붙어서 가요.', '둘이요.', '셋이요.', '넷이요.'] + [f'{k}킬로요.' for k in range(5, 20)]; HEADS = ['아직', '이제', '지나왔어요. 배는', '배,', '미그 실은 배,']; SHOUT = ['꺾어요!', '내려와요!', '또 내려와요!', '또 와요!']
scene('clock_say', '\n'.join(f'L / {a}, {TAILS[i % len(TAILS)]} / {"calm, quick" if i % 9 == 0 else ""}' for i, a in enumerate(AT)))
lead = lambda i: HEADS[2 + i // 3 % 3] + ' ' if i % 3 == 0 and i // 3 % 4 else HEADS[i % 2] + ' ' if i % 3 else ''      # 배가 어디 있는지 말할 때는 위, 아래가 안 붙는다
scene('clock_end', '\n'.join(f'L / {lead(i)}{a}요. / {"calm, quick" if i % 9 == 0 else ""}' for i, a in enumerate(AT)))
scene('clock_cry', '\n'.join(f'L / {a}! {SHOUT[i % 4]} / {"shouting" if i % 9 == 0 else ""}' for i, a in enumerate(AT)))
PARTS = {'L|' + x for a in AT for x in (a + ',', a + '요.', a + '!')} | {'L|' + x for x in TAILS + HEADS + SHOUT}      # 잘라서 생기는 토막
ALL = {f'{w}|{s}': (w, c, s, h) for L in S.values() for w, c, s, h in L}
key = lambda k: 'x' + hashlib.md5(k.encode()).hexdigest()[:7]      # 일감과 음성 파일에서 쓰는 번호. 말이 바뀌면 번호도 바뀐다
def cover(w, s):      # 게임이 이 말을 어떻게 낼 수 있나. 통째로 있거나, 토막을 이어서
    k = f'{w}|{s}'
    if k in ALL or k in PARTS: return [k]
    for m in reversed([m.start() for m in re.finditer(' ', s)]):
        if f'{w}|{s[:m]}' in ALL or f'{w}|{s[:m]}' in PARTS:
            r = cover(w, s[m + 1:])
            if r: return [f'{w}|{s[:m]}'] + r
    return None
# 게임이 그 자리에서 만들어 내는 말. 틀(소스 그대로) → 나올 수 있는 말 모두
def spread(rx, f):
    src = re.search(rx, open(os.path.join(GAME, f), encoding='utf8').read(), re.S)[0]; out = []
    for t in re.findall(r'`([^`]*)`', src) + [q for q in re.findall(r"'([^']*)'", src) if re.search('[가-힣].*[.!]', q)]:
        for a in AT if re.search(r'\$\{[hH]\}', t) else ['']:
            q = re.sub(r'\$\{[hH]\}', a, t)
            out += [q.replace('${MANY[Math.min(n, 8)]}', n) for n in ['둘', '셋', '넷']] if 'MANY' in q else [re.sub(r'\$\{Math\.round[^}]*\}', str(k), q) for k in range(5, 20)] if 'Math.round' in q else [q]
    return out
DYN = {
  'L|x.s': spread(r'function tell\(.*?\n}', 'lookout.js'), 'L|${x.s}! 꺾어요!': [f'{a}! 꺾어요!' for a in AT],
  "L|s + '!'": [f'예순{x}!' for x in ['다섯', '여섯', '일곱', '여덟']], "L|s + '이요.'": [f'예순{x}이요.' for x in ['다섯', '여섯', '일곱', '여덟']], 'L|${s}. 넘어갔어요.': [f'예순{x}. 넘어갔어요.' for x in ['다섯', '여섯', '일곱', '여덟']],
  'L|${TEXT.b5[1]} ${x.s}': [f'저기요! 물 위에! {a}, 물에 붙어서 가요.' for a in AT], 'L|STOOP': spread(r'STOOP_ = \[.*?\]', 'tour2.js'),
  "L|지나왔어요. 배는": [f'지나왔어요. 배는 {h} 시요.' for h in HOUR], "L|'미그 실은 배' : '배'": [f'{b}, {h} 시요.' for h in HOUR for b in ['배', '미그 실은 배']],
  'C|그쪽 송신': [f'그쪽 송신 단추가 눌려 있었습니다. {half(q)}이요.' for q in range(3, 21)], 'C|1절만': [f'1절만 {x} 번이요.' for x in n_[2:13]], 'B|CALL': ['비상! 미그 네 대, 백령도로 온다!'], 'G|COUNT': [f'{x} 번이나?' for x in n_[2:5]], 'L|forEach': ['하나!', '둘!', '셋!', '넷!'],
  'W|에서 소리 난다': [f'{d}쪽에서 소리 난다!' for d in ['북', '북동', '동', '남동', '남', '남서', '서', '북서']],
  'H|`${h}!': [f'{a}!' for a in AT], 'R|F.num(mine)': [f'모두 {x} 번 쳤습니다.' for x in n_[1:5]] + [f'모두 {x} 개입니다.' for x in n_[1:5]] + [f'모두 {x} 척입니다.' for x in n_[1:4]] + [f'모두 {x} 번 떴습니다.' for x in n_[1:4]] + [f'모두 {x} 번 울렸습니다.' for x in n_[1:4]] + [f'모두 {x} 군데입니다.' for x in n_[1:5]] + [f'모두 {x} 줄입니다.' for x in n_[1:11]] + ['모두 한 마리입니다.'] + [f'모두 {x} 번 털었습니다.' for x in n_[1:4]] }
def check():
    L = json.loads(subprocess.run(['node', os.path.join(HERE, 'two_lines.js'), GAME], capture_output=True, text=True, check=True).stdout); bad = []; used = set(); dyn = set()
    def put(w, s, at):
        r = cover(w, s)
        if r: used.update(r)
        else: bad.append(f'{at}  {w}|{s}')
    for f, n, w, s in L:
        if s[0] != '`': put(w, s, f'{f}:{n}'); continue
        k = [q for q in DYN if q[0] == w and q[2:] in s]
        if k: dyn.add(max(k, key=len))
        elif not re.match(r'`(TEXT|SAY|own|who|LOOKOUT\.say)\b', s) and s != '`s': bad.append(f'{f}:{n}  {w}|{s}  처음 보는 틀')
    for k, v in DYN.items():
        for s in v: put(k[0], s, '틀 ' + k)
    idle = [k for k in ALL if k not in used and not any(k in (f'L|{a}, {TAILS[i % len(TAILS)]}' for i, a in enumerate(AT)) for _ in [0])]
    print('게임에서 하는 말', len(L), '곳. 대본', len(ALL), '줄'); print('\n'.join('없음 ' + b for b in bad) or '모두 있음'); idle and print('대본에만 있는 말', idle); print('안 나온 틀', [k for k in DYN if k not in dyn and k != 'L|forEach'])
    return not bad
def count():
    R = {}; total = [0, 0, 0]
    for name, L in S.items():
        for w, c, s, h in L: q = R.setdefault(c, [0, 0, 0]); n = len(s), len(s) + (len(h) + 3 if h else 0); q[0] += 1; q[1] += n[0]; q[2] += n[1]; total = [total[0] + 1, total[1] + n[0], total[2] + n[1]]
    for c, q in R.items(): print(f'{CAST[c]:14} {q[0]:4}줄  말 {q[1]:5}자  말투까지 {q[2]:5}자')
    print('모두', total); clock = sum(len(S[k]) for k in S if k.startswith('clock')); print('그 가운데 시각', clock, '줄')
def task(name, **o): return {'do': 'talk', 'id': name, 'lines': [[key(f'{w}|{s}'), c, (f'[{h}] ' if h else '') + s] for w, c, s, h in S[name]], **o}
if __name__ == '__main__':
    a = sys.argv[1:] or ['count']
    if a[0] == 'check': sys.exit(0 if check() else 1)
    elif a[0] == 'count': count()
    elif a[0] == 'show': [print(name, *[f'  {w} {c} {s}   [{h}]' for w, c, s, h in S[name]], sep='\n') for name in a[1:] or S]
    elif a[0] == 'task': json.dump([task(n) for n in a[1:] or S], sys.stdout, ensure_ascii=False, indent=1)

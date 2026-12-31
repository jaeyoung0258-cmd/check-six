# 시험 도구

공개 사이트에는 쓰이지 않습니다. 고친 뒤 화면과 균형을 확인할 때만 씁니다.

준비: `pip install playwright opencv-python numpy`, `npm i three@0.159.0 peer acorn eslint-scope wanted-sans @fontsource/b612 @fontsource/saira-condensed`. node_modules 위치는 `CS_LIB`, 그림을 둘 곳은 `CS_OUT`으로 알려 줍니다.

- `python3 serve.py 8130 <사이트 폴더>`: 로컬 서버. 아래 도구는 모두 이 서버를 봅니다.
- `lab.py`: 화면을 열고 찍는 도구. 다른 스크립트에서 불러 씁니다.
- `python3 bot.py hold 10 30 600 8130 out.jsonl`: 따라가기와 사격만 누르고 강화는 늘 첫 번째를 고르는 초보 자동 조종으로 연속 출격 10판. `aim`은 조준이 맞을 때만 쏩니다. 결과는 `botsum.py`로 모읍니다.
- `python3 duty.py aim 4 8130 out.jsonl`: 임무 15개를 자동 조종으로. 결과는 `dutysum.py`로 비교합니다.
- `python3 duel.py 3 8130 out.jsonl`: 맞대결을 연습 상대와. 시계를 빨리 돌려서 잽니다.
- `node even.js 0 1 n=30`: 맞대결의 기종 균형을 화면 없이 봅니다. 숫자는 시대(0~4), `n`은 짝마다 붙이는 판 수. `versus.js`의 시작 방식이나 `EVEN`을 바꾸면 돌립니다.
- `node names.js`: 스크립트끼리 이름이 겹치거나 없는 이름을 쓰지 않는지 봅니다.
- `python3 walk1.py en phone 11`: 메뉴 화면을 모두 열어 다른 말이 섞였는지, 글이 칸을 넘치는지, 11px보다 작은 글씨가 있는지 봅니다. 크기는 phone(800×450), tab, pc, small, mid.
- `python3 walk2.py en phone duty,free,meet`: 임무, 자유 대전과 리뷰, 멀티플레이, 훈련(`drill`, `try`), 지상 공격(`ground`), 임무 실전(`dutyrun`)을 같은 눈으로 봅니다.
- `python3 crawl.py en phone aim 120 0 8130 11`: 자동 조종으로 놀면서 화면에 뜨는 글을 모두 살핍니다. `look.py`는 셋이 함께 쓰는 도구입니다.
- `python3 stick.py 700 .25`: 조이스틱과 누르고 있는 버튼이 굳지 않는지 봅니다. 손가락 셋으로 아무 데나 누르고, 떼거나 닿는 신호를 넷에 하나꼴로 버립니다. 아이폰은 손가락 하나를 떼는 순간 다른 손가락이 닿으면 신호 하나를 빠뜨립니다.
- `python3 tall.py`: 홈 화면에서 연 아이폰이 화면 길이를 시계 띠만큼 길게 알려 줘도 화면이 잘리지 않는지 봅니다. 아이폰은 세웠다 눕혔다 한 뒤에 가끔 이렇게 알려 줍니다.
- `node votes.js`: 멀티플레이에서 시대와 맵을 고르고 제비를 뽑고 되돌아가는 순서를 화면 없이 봅니다.
- `python3 two_win.py duo 0 5`: 창 두 개로 함께 출격을 실제로 돌립니다. `versus`는 맞대결. 교전마다 겉모습과 속의 기종이 같은지, 다시 출격하면 첫 기체로 시작하는지 봅니다. 끝에 `p51=2`를 붙이면 그 기체의 파일을 두 번 끊어 봅니다.
- `python3 portal_run.py poki phone ko-KR`: `tools/portal.py`로 묶은 판을 실제로 열어 하늘이 보일 때까지와 날기 시작할 때까지 받는 크기, 포털에 보내는 신호, 바깥으로 나가는 요청, 오류를 봅니다. `plain`, `crazygames`, `offline`(file://로 열고 통신은 모두 막음)도 있습니다.
- `python3 count.py`: 방문 세기가 언제 무엇을 보내는지 봅니다. 실제로 보내지는 않습니다.
- `fifty/`: 1950년대 편(`?1950`)을 보는 도구. 저장소 맨 위에서 돌리고, 그림은 `work/out/`에 쌓입니다(`CS_OUT`으로 바꿉니다). 앞에 `GFX=2`를 붙이면 요즘 아이폰과 같은 화질입니다.
  - `run.py 112 1.8 이름 - 1`: 자동 조종으로 처음부터 끝까지 날면서 1.8초마다 찍습니다. 넷째 칸에 `gorge`나 `joust`를 쓰면 거기서 시작합니다.
  - `kill.py 이름 3 16 18 1 1`: 마지막 폭발을 한 장면씩. `HP=42`를 앞에 붙이면 다친 기체로 봅니다. `dead.py 이름 one 4 hit`과 `dead.py 이름 gorge 9 crash`는 격추와 추락.
  - `many.py poor,mid,good,stick,hold 4 420`: 사람 흉내 자동 조종 여러 판을 나란히 돌려 난이도를 잽니다. 따라가기, 기동, 추력, 사격을 버튼처럼 쓰고, 고리를 보고 늦게, 가끔 틀리게 피합니다. `hold`는 따라가기와 사격만, `stick`은 손으로만. 한 판을 잘게 적으려면 `trace.py mid 60`, 그려서 보려면 `seq.py 이름 mid 12 .5 one`.
  - `odd.py`는 엉뚱하게 날 때 갇히지 않는지, `moves.py`는 기동마다 한 번씩 걸어 이상한 튐이 없는지 봅니다.
  - `buttons.py 874 402`: 따라가기와 기동 버튼을 실제 터치로 누르고, 밀어서 고르고, 스틱을 쥔 채 써 봅니다.
  - `ui.py 이름 874 402`, `touch.py 402 740`: 실제 터치로 켜고 멈추고 다시 하기, 두 손가락으로 조종하기. 세워 든 화면도 봅니다.
  - `wk.py`, `wkplay.py`, `wkclick.py`: 사파리와 같은 엔진(WebKit)으로 봅니다. `apt install webkit2gtk-driver xvfb gstreamer1.0-plugins-good gstreamer1.0-libav`가 있어야 합니다.
  - `cap.py`: 페이지가 부르는 파일을 모두 적습니다. 바뀌었으면 `tools/preview_1950.txt`를 고치고 `python3 tools/preview.py`로 확인판을 다시 묶습니다.

## 멀티플레이를 컴퓨터 두 대로

`net/two.py`가 한 사람 몫을 맡아 표지에서 방을 만들거나 링크로 들어가, 자동 조종으로 한 판을 끝까지 합니다. 깃허브 액션(`.github/workflows/net.yml`)이 컴퓨터 두 대에서 하나씩 돌립니다. 결과는 기록의 `RESULT` 줄에 나옵니다.

1. 시험할 판을 올립니다(`python3 tools/try.py`).
2. `net/job.json`의 `no`를 하나 올리고, 커밋 메시지에 `[two]`를 넣어 cover 가지에 올립니다. `cases`마다 두 대가 짝이 됩니다. `ice=relay`를 붙이면 TURN으로만 잇게 해서, 두 기기를 바로 이을 수 없는 때를 흉내 냅니다.

- `[turn]` 중계 서버(TURN)가 살아 있는지 봅니다(`net/turn.py`).
- `[mqtt]` 공개 중계(MQTT)로 얼마나 빨리 오가는지 잽니다(`net/mqtt.py`).

# 시험 도구

공개 사이트에는 쓰이지 않습니다. 고친 뒤 화면과 균형을 확인할 때만 씁니다.

## 준비

```
pip install playwright opencv-python numpy pillow
npm i three@0.159.0 peer ws aedes acorn eslint-scope wanted-sans @fontsource/b612 @fontsource/saira-condensed
```

| 환경 변수 | 뜻 |
| --- | --- |
| `CS_LIB` | node_modules 위치 |
| `CS_OUT` | 그림과 기록을 둘 곳. 정하지 않으면 `work/out`(git에 올라가지 않습니다) |
| `CS_CHROME` | 크롬 위치. 정하지 않으면 `/usr/bin/google-chrome`, 그다음 playwright의 크롬을 찾습니다 |

아래 명령은 모두 저장소 맨 위에서 돌립니다. 끝에 `문제 0`이 나오면 통과이고, 문제가 있으면 끝나는 번호가 1입니다.

## 언제 무엇을 돌리나

| 고친 곳 | 돌릴 것 |
| --- | --- |
| 공개하기 전에 항상 | `tools/check.py`, `tools/words.py`, `names.js`, `all.py`, 마지막에 `tools/stamp.py` |
| 글, 번역, 글꼴, 칸의 크기 | `all.py fit`, `walk1.py`, `walk2.py` |
| 표지의 기둥, 버튼, 글자 | `cover.py`. 들어가는 곳이 바뀌면 `early.py`, `skies.py` |
| 표지의 제목과 비행 | `film_cover.py cover`, `steady.py`. `tools/pics.py cover`로 그림을 다시 찍은 뒤 `poster.py` |
| 기종 고르는 화면 | `film_cover.py ride`, `taps.py`, `mash.py`, `keys.py` |
| 기체 등장 장면(`arrive.js`) | `arrive.js`, `entrance.py` |
| 맵과 날씨 | `maps.py`, `skies.py` |
| 맞대결 | `pair.py`, `rooms.py`, `lobby.py`, `teamroom.py`, `spar.py`, `votes.js`, `teams.js`, 컴퓨터 여러 대(맨 아래). 동반 출격은 `wing.js`, `wing.py`도 |
| 조이스틱과 버튼 | `stick.py`, `halt.py` |
| 2편(`?1975`)의 임무 | `part2_ticks.py`, `part2_halt.py`, `part2_walk.py`, `part2_stat.py`, `part2_scene.py`, `part2_sea.py`, 목소리는 `part2_voice.py` |
| 공개한 뒤 | `live_files.py pub`, `live_play.py` |
| 조작, 기동, 카메라, 미사일, 플레어 | 아래 "조작, 기동, 미사일"의 표 |
| 공개 전에 휴대폰으로 해 볼 판 | `trial.py` |

## 한 번에 돌리기

- `python3 tools/test/all.py`: 아래 열여섯 가지를 차례로 돌리고 하나에 한 줄씩 적습니다. 그래픽 카드가 없는 컴퓨터에서 45분쯤 걸립니다.
- `python3 tools/test/all.py halt endflow`: 고른 것만 돌립니다. `fit`이라고 쓰면 글 넘침 여섯 가지를 돌립니다(35분쯤).
- 자세한 기록은 `work/out/all_이름.txt`에 있습니다.
- 느린 컴퓨터에서 여럿을 나란히 돌리면 기다리는 시간을 넘겨 실패하기도 합니다. 실패한 것은 혼자 다시 돌려 봅니다.

하나만 돌릴 때는 `python3 tools/test/taps.py`처럼 부릅니다. 서버는 시험이 스스로 켜고 끕니다. 공개된 주소로 돌리려면 앞에 `BASE=https://jaeyoung0258-cmd.github.io/check-six/`를 붙입니다.

| `all.py`에서 쓰는 이름 | 파일 | 보는 것 |
| --- | --- | --- |
| `cover` | `cover.py` | 표지의 두 기둥과 버튼. 28가지 크기와 세 언어에서 글자가 기둥의 선을 넘는지, 겹치는지, 눌리는지. 임무의 진행 표시도. 그리지 않고 재서 2분쯤 걸립니다. `cover.py ko en 844x390 820x1180 shot`이면 고른 것만 찍어서 모읍니다 |
| `versus`, `duo` | `pair.py versus`, `pair.py duo` | 창 두 개로 방 만들기, 링크로 들어가기, 시대와 맵, 기종, 싸움, 한 판 더, 나가기 |
| `rooms` | `rooms.py` | 방에 아무도 없음, 방이 참, 상대와 못 이음, 서버가 안 됨, 판이 다름, 새로 고침. 이유가 나오고 다시 해 보기가 되는지 |
| `teamroom` | `teamroom.py` | 편대전. 넷이 2대2를 끝까지 하면서 하나가 나가고 하나가 뒤늦게 들어옴(`four`), 링크로 온 친구와 한편(`friends`), 여섯 사람의 4대4(`eight`), 혼자 하다가 떨어져 컴퓨터만 남았을 때의 20초(`idle`), 여러 명이 있는 대기실(`look`, `look_en`, `look_ja`). `wing`은 동반 출격: 셋이 시작하고, 넷째가 도중에 합류하고, 하나가 나가고, 끝난 뒤 다시 출격 |
| `lobby` | `lobby.py` | 첫 화면과 도전. 목록(`look`, `look_en`, `look_ja`), 만들고 들어가고 나오기(`join`), 연습하다가 사람이 들어옴(`spar`), 방장이 나감(`heir`), 둘이 함께 누름(`race`), 탭을 가림(`away`), 새로 고침(`again`), 한 판 끝나고 다음 사람이 들어옴(`next_`), 목록 서버가 안 됨(`down`) |
| `endflow` | `endflow.py` | 결과 화면에서 리뷰, 영상, 한 판 더, 기체 바꾸기, 표지로 갔다 오기 |
| `halt` | `halt.py` | 여러 때에 멈추고 잇기. 손가락과 키보드 둘 다 |
| `parade` | `parade.py` | 연속 출격에서 마지막 시대를 넘긴 뒤의 편대 장면. 건너뛰기, Esc, 창 떠나기, 오늘의 출격 |
| `mash` | `mash.py 1 12` | 모의전의 버튼을 마구 누른 뒤 화면과 설정이 맞는지. 숫자는 씨앗과 횟수 |
| `taps` | `taps.py` | 기종을 빠르게 넘기기, 나와 상대 바꾸기, 도색 갔다 오기, 들어오는 중에 출격 |
| `keys` | `keys.py` | 모의전과 연속 출격을 키보드만으로. 움직임을 줄인 설정도 |
| `early` | `early.py` | 표지가 열리자마자 눌러도 모든 곳에 들어가지는지 |
| `skies` | `skies.py` | 표지에서 어디로 갔다 와도 하늘과 표지 기체가 그대로인지 |
| `chapter` | `chapter.py` | 표지의 임무에서 1950년대 편으로 갔다 오기. `?1950`, `?log`로 바로 열기 |
| `diary` | `diary.py` | 비행 일지(`?log`)가 오류 없이 도는지 |
| `maps` | `maps.py fight leave` | 맵마다 고르고 싸우고 돌아오기. 폭풍이 다른 화면까지 따라오지 않는지. `maps.py start`는 산이나 구름 속에서 시작하지 않는지 숫자로 봅니다 |

`fit/`은 글이 칸을 넘치거나 겹치는지 세 언어와 여러 크기로 봅니다. 잘못된 곳은 그림으로 남깁니다.

| 이름 | 파일 | 화면 |
| --- | --- | --- |
| `fit_free` | `fit/free.py ko-KR` | 모의전과 연속 출격의 기종 화면. 모든 기체를 다 봐서 세 언어에 17분쯤 걸립니다. `ONLY=844x390,667x375`를 앞에 붙이면 그 크기만 봅니다 |
| `fit_end` | `fit/end.py ko-KR 844x390n,667x375 win,run` | 결과. 크기 뒤의 `n`은 아이폰의 둥근 모서리 |
| `fit_medal` | `fit/medal.py` | 훈장 |
| `fit_drill` | `fit/drill.py` | 훈련 목록 |
| `fit_paint` | `fit/paint.py` | 도색 |
| `fit_lang` | `fit/lang.py 844x390 ko` | 표지의 언어 줄. 불러오는 동안에도 보이는지, 눌러서 바뀌는지 |

## 움직임 찍기

`film_cover.py`는 게임 시계를 손으로 돌려서 찍습니다. 느린 컴퓨터에서도 실제 빠르기 그대로 한 장씩 남습니다.

```
python3 tools/test/film_cover.py ride 이름 f5e f16c,f15k,p51 sec=2.1 fps=30 dpr=1.5 mp4
python3 tools/test/film_cover.py ride 이름 f5e how=flip
python3 tools/test/film_cover.py cover 이름 fps=30 dpr=1.5 mp4
python3 tools/test/film_cover.py cover 이름 at=1,2.4,3.2,99 gfx=0
```

- `ride`는 첫 기체가 서 있는 데서 시작해 다음 기체를 차례로 고릅니다. `how=flip`은 나와 상대 바꾸기, `how=coat`는 도색 화면, `how=enter`는 표지에서 들어갈 때입니다.
- `cover`는 표지의 비행입니다. `at=`으로 그때만 찍고, `99`는 멈춘 뒤입니다.
- `size=1180x820`, `pc`, `lang=ja-JP`, `hour=night`, `map=3`, `foe=mig29`, `calm`(움직임 줄이기), `gfx=0`(화질 낮음)을 더할 수 있습니다.
- `work/out/film_이름.jpg`에 한 장으로 모은 그림이, `mp4`를 붙이면 `film_이름.mp4`가 생깁니다. 그래픽 카드가 없으면 화질 높음(`gfx=2`, 정하지 않았을 때)은 한 장에 3, 4초 걸립니다.

`entrance.py`는 기체 등장 장면을 시각마다 멈춰서 한 장에 모읍니다. `python3 tools/test/entrance.py f15k,kf21`처럼 쓰고, `all`이면 23대를 모두 찍습니다. 빨리 볼 때는 `gfx=0 dpr=.5`, 글자와 버튼을 빼려면 `bare`를 붙입니다. `sound`를 붙이면 소리만 녹음해, 기체가 스쳐 가는 순간에 소리가 커지는지 잽니다. `mp4`를 붙이면 소리 든 영상을 뽑고, `join`으로 여러 대를 이어 붙입니다.

`steady.py`는 표지 비행이 멈추기 전에 흔들리는지를 숫자로 봅니다. 되돌아간 양이 1px보다 작으면 눈에 띄지 않습니다.

`poster.py`는 불러오는 동안의 그림과 진짜 표지가 겹치는지 열네 가지 크기로 잽니다. 1px 넘게 어긋나면 문제로 적습니다.

## 공개한 뒤

`git fetch`를 한 다음 `python3 tools/test/live_play.py`를 돌립니다. 공개된 파일이 모두 main과 같은지, 표지와 결과와 도색과 훈장이 열리는지, 홈 화면에서 연 아이폰에서 잘리지 않는지 봅니다. GitHub Pages에 퍼지는 데 1, 2분이 걸려서, 올리자마자 돌리면 다르다고 나올 수 있습니다. `live_play.py files`처럼 하나만 고를 수도 있습니다(`files`, `cover`, `play`, `tall`).

## 휴대폰으로 먼저 해 볼 판

`python3 tools/test/trial.py`는 claude.ai의 비공개 아티팩트에 올릴 수 있는 모양으로 `work/trial`에 묶고, 그대로 열어서 빠진 파일이 없는지 봅니다. 스크립트는 `code.json`에, 기체와 소리와 훈장과 글꼴은 `.bin`에 들어갑니다. 1950년대 편은 담지 않고, 임무를 누르면 공개판의 그 편이 새 창으로 열립니다. `work/trial.sha`에 파일마다 sha256이 있으니, 아티팩트에 있는 것과 견주어 바뀐 파일만 올리면 됩니다. gh-pages의 `try/가지이름/` 폴더에 올리는 방법은 `tools/try.py`입니다. `tools/try.py`를 고치면 `try_apart.py`로 시험판끼리 지우지 않는지 봅니다(진짜 gh-pages는 건드리지 않습니다).

## 시험을 새로 쓸 때

`hands.py`에 서버(`here`), 휴대폰 흉내(`Phone`), 둘이 하는 시험의 중계 서버(`relay`, 나란히 도는 시험이 하나를 같이 쓰고 다 끝나면 저절로 꺼짐), 시계 돌리기(`CLOCK`), 이기고 지게 만들기(`WIN`, `LOSE`)가 있습니다. 그래픽 카드가 없으면 한 장 그리는 데 1초가 걸리므로, 평소에는 그리지 않고 찍을 때만 그립니다(`DARK`).

```
from hands import *
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS); A = Phone(b)
    A.tap('#cvFree'); A.until("page === 'free' && !$('hgGo').disabled"); A.shot('free')
    b.close()
done(A.errs + A.bad)
```

## 그 밖의 도구

`node`로 돌리는 것과 `portal_run.py`, `fifty/`를 뺀 나머지는 서버를 먼저 켜고(`python3 tools/test/serve.py 8130 .`), `CS_LIB`와 `CS_OUT`을 정한 뒤 `tools/test` 안에서 돌립니다.

- `python3 serve.py 8130 <사이트 폴더>`: 로컬 서버.
- `lab.py`: 화면을 열고 찍는 도구. 다른 스크립트에서 불러 씁니다.
- `python3 bot.py hold 10 30 600 8130 out.jsonl`: 따라가기와 사격만 누르고 강화는 늘 첫 번째를 고르는 초보 자동 조종으로 연속 출격 10판. `aim`은 조준이 맞을 때만 쏩니다. 결과는 `botsum.py`로 모읍니다.
- `python3 duty.py aim 4 8130 out.jsonl`: 임무 15개를 자동 조종으로. 결과는 `dutysum.py`로 비교합니다.
- `python3 duel.py 3 8130 out.jsonl`: 맞대결을 가상 적기와. 시계를 빨리 돌려서 잽니다.
- `node even.js 0 1 n=30`: 맞대결의 기종 균형을 화면 없이 봅니다. 숫자는 `halls.js`의 시대(0 1950년대 프로펠러, 1 1950년대 제트, 2 1970년대, 3 2010~20년대), `n`은 짝마다 붙이는 판 수. `versus.js`의 시작 방식이나 `EVEN`, `radar.js`의 `SETS`를 바꾸면 돌립니다. `node even.js f5e:mig23 n=100`처럼 한 짝만 볼 수도 있습니다.
- `node flow.js f16c:mig29 seed=3`: 맞대결 한 판을 사건 순서대로 적습니다. 언제 몇 km에서 쏘고, 언제 경보가 울리고, 무엇에 속고 무엇으로 떨어졌는지 나옵니다. `n=40`을 붙이면 여러 판을 모아 쏜 수, 맞은 수, 피한 까닭, 떨어진 까닭을 셉니다. `msl=r3s_.g:20`이나 `rule=pure:700`처럼 값을 바꿔서 시험할 수 있습니다.
- `node names.js`: 스크립트끼리 이름이 겹치거나 없는 이름을 쓰지 않는지 봅니다.
- `python3 walk1.py en phone 11`: 메뉴 화면을 모두 열어 다른 말이 섞였는지, 글이 칸을 넘치는지, 11px보다 작은 글씨가 있는지 봅니다. 크기는 phone(800×450), tab, pc, small, mid.
- `python3 walk2.py en phone duty,free,meet`: 임무, 모의전과 리뷰, 멀티플레이, 훈련(`drill`, `try`), 지상 공격(`ground`), 임무 실전(`dutyrun`)을 같은 눈으로 봅니다. 숨겨 둔 예전 임무는 일본어로 옮긴 적이 없어서, 일본어는 `duty`와 `dutyrun`을 빼고 돌립니다.
- `python3 crawl.py en phone aim 120 0 8130 11`: 자동 조종으로 놀면서 화면에 뜨는 글을 모두 살핍니다. `look.py`는 셋이 함께 쓰는 도구입니다.
- `python3 stick.py 700 .25`: 조이스틱과 누르고 있는 버튼이 굳지 않는지 봅니다. 손가락 셋으로 아무 데나 누르고, 떼거나 닿는 신호를 넷에 하나꼴로 버립니다. 아이폰은 손가락 하나를 떼는 순간 다른 손가락이 닿으면 신호 하나를 빠뜨립니다.
- `python3 tall.py`: 홈 화면에서 연 아이폰이 화면 길이를 시계 띠만큼 길게 알려 줘도 화면이 잘리지 않는지 봅니다. 아이폰은 세웠다 눕혔다 한 뒤에 가끔 이렇게 알려 줍니다.
- `node arrive.js`: 기체 등장 장면 23개를 화면 없이 돌려, 기체나 카메라가 튀는 곳, 끝 자세와 어긋나는 곳, 기체가 화면에 오래 없는 곳을 찾습니다.
- `node votes.js`: 맞대결에서 시대와 맵을 고르고 제비를 뽑고 되돌아가는 순서를 화면 없이 봅니다.
- `node teams.js`: 편대전의 진행을 화면 없이 여덟 명까지 봅니다. 편 나누기, 컴퓨터 채우기, 나간 자리, 뒤늦게 온 사람, 이어받기가 모두의 화면에서 같은지 맞춰 봅니다. 떨어진 기체가 다른 화면에 남아 있지 않은지도 내내 봅니다. `node teams.js time 4 1`은 한 사람과 컴퓨터로 진짜 길이의 4대4를 해서 한 판이 몇 초에 어떻게 끝나는지 잽니다. 화면이 빠를수록 한 장에 나아가는 걸음이 줄어 드러나는 잘못이 있으니, `fps=120`을 붙여서도 돌립니다.
- `node evens.js 1 4 f86:mig15 n=24`: 편대전에서 기체끼리 한쪽으로 기울지 않는지 봅니다. 시대(0에서 3), 편당 인원, 맞붙일 기체를 줍니다. 16판으로는 승률이 ±13%씩 흔들리니, 이긴 수보다 `잃은 기체`의 비를 보고 여러 번 잰 것을 합쳐 `versus.js`의 `PACK`을 고칩니다. 1대1은 `even.js`로 봅니다.
- `node wing.js`: 동반 출격을 화면 없이 둘에서 넷까지. 적을 나누어 맡는 것, 나간 사람, 끊긴 사람, 자리를 비운 사람, 도중에 온 사람, 모두 떨어진 뒤를 봅니다. 이름을 붙이면 그것만 합니다(`node wing.js join`). 빠른 화면은 `fps=120`으로 봅니다. `node wing.js time 4 0`은 네 사람이 첫 시대를 날 때 한 편대에 몇 초가 걸리는지 잽니다.
- `python3 wing.py pics after`: 동반 출격의 대기실부터 결과까지를 창 하나로 찍습니다. 동료는 같은 창에 앉힌 컴퓨터입니다. `_en`, `_ja`를 붙이면 다른 언어, `tall`은 세로로 든 때와 PC, `team`은 편대전에서 구경하는 화면과 결과.
- `python3 spar.py 0 60`: 대기실에서 가상 적기와 시작해, 시대마다 한 판씩 시계를 빨리 돌려 60초까지 날려 봅니다. 숫자는 종류(0 기본, 1 수동 조종, 2 동반 출격)이고, 안 쓰면 셋 다 합니다. 한 종류에 1분쯤 걸립니다.
- `python3 two_win.py duo 0 5`: 창 두 개로 동반 출격을 실제로 돌립니다. `versus`는 맞대결. 교전마다 겉모습과 속의 기종이 같은지, 다시 출격하면 첫 기체로 시작하는지 봅니다. 끝에 `p51=2`를 붙이면 그 기체의 파일을 두 번 끊어 봅니다.
- `python3 portal_run.py poki phone ko-KR`: `tools/portal.py`로 묶은 판을 실제로 열어 하늘이 보일 때까지와 날기 시작할 때까지 받는 크기, 포털에 보내는 신호, 바깥으로 나가는 요청, 오류를 봅니다. `plain`, `crazygames`, `offline`(file://로 열고 통신은 모두 막음)도 있습니다.
- `python3 count.py`: 방문 세기가 언제 무엇을 보내는지 봅니다. 실제로 보내지는 않습니다.
- `fifty/`: 1950년대 편(`?1950`)을 보는 도구. 저장소 맨 위에서 돌리고, 그림은 `work/out/`에 쌓입니다(`CS_OUT`으로 바꿉니다). 앞에 `GFX=2`를 붙이면 요즘 아이폰과 같은 화질입니다.
  - `run.py 112 1.8 이름 - 1`: 자동 조종으로 처음부터 끝까지 날면서 1.8초마다 찍습니다. 넷째 칸에 `gorge`나 `joust`를 쓰면 거기서 시작합니다.
  - `kill.py 이름 3 16 18 1 1`: 마지막 폭발을 한 장면씩. `HP=42`를 앞에 붙이면 다친 기체로 봅니다. `dead.py 이름 one 4 hit`과 `dead.py 이름 gorge 9 crash`는 격추와 추락.
  - `many.py poor,mid,good,stick,hold 4 420`: 사람 흉내 자동 조종 여러 판을 나란히 돌려 난이도를 잽니다. 따라가기, 기동, 추력, 사격을 버튼처럼 쓰고, 고리를 보고 늦게, 가끔 틀리게 피합니다. `hold`는 따라가기와 사격만, `stick`은 손으로만. 한 판을 잘게 적으려면 `trace.py mid 60`, 그려서 보려면 `seq.py 이름 mid 12 .5 one`.
  - `odd.py`는 엉뚱하게 날 때 갇히지 않는지, `moves.py`는 기동마다 한 번씩 걸어 이상한 튐이 없는지 봅니다.
  - `buttons.py 874 402`: 따라가기와 기동 버튼을 5번 임무의 맞대결에서 실제 터치로 누르고 튕겨 봅니다. 다른 임무에서 여덟 방향을 다 보려면 `hold.py 8 1 0 이름`.
  - `ui.py 이름 874 402`, `touch.py 402 740`: 실제 터치로 켜고 멈추고 다시 하기, 두 손가락으로 조종하기. 세워 든 화면도 봅니다.
  - `wk.py`, `wkplay.py`, `wkclick.py`: 사파리와 같은 엔진(WebKit)으로 봅니다. `apt install webkit2gtk-driver xvfb gstreamer1.0-plugins-good gstreamer1.0-libav`가 있어야 합니다.
  - `walk.py '{"at": [1, 0, 0], "to": [2, 1], "kind": "mid", "name": "w1"}'`: 처음 하는 사람처럼 이야기, 브리핑, 출격, 결과, 다음 임무의 첫 화면까지 이어서 해 봅니다. 무엇이 언제 나왔는지 `이름.log`에 적고, 한 장에 스무 칸씩 찍습니다.
  - `tries.py '{"at": [3, 1, 1], "times": 6, "kind": "mid"}'`: 한 구간을 여러 번 해 보고 몇 번 넘어가는지와 걸린 시간을 셉니다. 난이도를 고치기 전과 뒤에 돌립니다.
  - `clash.js`: 화면의 글자끼리 겹치는 때를 `walk.py`의 기록에 '겹침'으로 적습니다. `walk.py`의 `js`에 이 파일의 내용을 넘깁니다(파일 머리에 적어 둔 한 줄). 이름표나 알림의 자리를 고치면 돌립니다.
  - `leak.py 8160 2`: 임무를 차례로 오가며 기하, 그림, 소리, 배열의 크기를 적습니다. 두 번째 바퀴가 첫 바퀴보다 계속 늘면 새는 것입니다. 한 자리에 40초쯤 걸리니 들를 곳을 줄여서 돌립니다.
  - `halt.py 8160 '[[4, 2, 0, 8]]'`: 나는 동안 멈춤 단추를 손가락으로 눌러, 시간이 서는지, 계속하기와 다시 하기와 표지로가 되는지 봅니다. 2편은 끝에 `'?1975&test'`를 붙입니다.
  - `seg.py '{"at": [2, 5, 0], "from": 8, "until": 16, "every": 0.6}'`: 한 토막을 촘촘히 찍습니다. 카메라나 장면을 고치고 눈으로 볼 때 씁니다.
  - `mash.py '{"at": [[4, 2, 1], [5, 1, 0]], "times": 2}'`: 아무렇게나 누르는 사람으로 대목마다 돌려, 오류가 나거나 표지로 튕기거나 시작하지 않는 곳을 찾습니다. 장면으로 넘어가는 순간에 기동이나 버튼이 겹치는 경우가 여기서 나옵니다.
  - `dark.py '{"at": [6, 0, 0], "to": [7, 0], "net": 1}'`: 아무것도 안 보이는 까만 화면이 얼마나 이어지는지 잽니다. `net`을 켜면, 미리 받아 두는 목록에 없어서 그 자리에서 받는 파일도 적습니다. 장면을 새로 넣었으면 돌립니다.
  - `hear.py '{"at": [3, 0, 0], "to": [4, 0]}'`: 실제 빠르기로 돌리며 말소리와 그 뒤의 소리(엔진, 음악)의 크기를 재어, 묻히는 줄과 소리가 끊기는 곳을 적습니다. 임무 하나에 5분쯤 걸립니다.
  - `packs.py`: 대목마다 하는 말의 음성 꾸러미를 그 대목이 미리 받는지 봅니다. 안 받으면 자막만 나오고 소리가 없습니다. 대사를 다른 임무로 옮겼거나 음성을 다시 묶었으면 돌립니다. 20초쯤 걸립니다.
  - `bomb.py 8170 mid .3`: 5번의 폭탄이 어디에 떨어지는지, 그림과 말이 언제 나오는지 적습니다.
  - `cap.py`: 페이지가 부르는 파일을 모두 적습니다. 바뀌었으면 `tools/preview_1950.txt`를 고치고 `python3 tools/preview.py`로 확인판을 다시 묶습니다.
- `part2_ticks.py 105 mid 3`: 2편의 임무를 그림만 빼고 모두 움직이며 끝까지 여러 번 돌려 오류를 찾습니다. 임무 한 판에 15초쯤입니다. 2편 파일을 고쳤으면 먼저 이것을 돌립니다. `fast_()`로 돌리는 시험은 카메라가 멈춰 있어서, 적을 보고 있을 때만 나는 오류를 못 잡습니다. 난이도를 고쳤으면 `idle`(가만히 있는 사람)은 못 깨고 `poor`(서툰 사람)는 거의 깨는지 봅니다. `AGAIN=2`를 붙이면 두 번 지고 다시 하는 판부터 돌립니다.
- `part2_halt.py 103 6 40`: 2편에서 6초와 40초 날고 나서 멈춤 단추를 눌러, 시간과 소리가 서는지, 계속하기와 다시 하기와 표지로가 되는지, 표지에 대사가 남지 않는지 봅니다. 장면을 더하거나 치우는 일을 고쳤으면 돌립니다.
- `part2.py 0 mid 330 7`: 2편(`?1975`)의 임무 1을 자동 조종으로 날면서 7초마다 찍습니다. 저장소 맨 위에서 돌립니다. 솜씨는 `good`, `mid`, `poor`, `idle`, `early` 가운데 고릅니다.
  - 앞에 `TAP=1 SKIP=60 KILL=1 LOOP=1`을 붙이면 표지의 단추를 눌러 시작하고, 60초를 건너뛰고, 남은 적을 떨어뜨리고, 보고서를 넘겨 표지로 돌아오는 데까지 봅니다. 40초쯤 걸립니다.
  - `part2_stat.py 0 mid 300 4`: 같은 임무를 그리지 않고 네 판 돌려 한 대 떨어뜨리는 데 걸린 시간, 남은 체력, 뒤를 잡힌 횟수를 잽니다. 그리는 데서 나는 오류는 여기서 안 보이니 `part2.py`도 같이 돌립니다.
  - `part2_walk.py 101 102 이름 mid 3`: 표지에서 임무를 눌러, 이야기와 싸움과 보고서를 지나 다음 임무가 시작할 때까지 이어서 해 봅니다. 무엇이 언제 나왔는지 `이름.log`에 적고, 화면이 바뀔 때마다 찍습니다. 1분 반쯤 걸립니다. 끝임무를 0으로 두면 표지로 돌아올 때까지 합니다. `MASH=1 GOD=1`을 앞에 붙이면 기동과 스틱과 단추를 아무렇게나 누르면서 지나가, 장면이 바뀌는 순간에 튕기거나 멈추는 곳을 찾습니다. `WIN=8`은 싸움을 8초 만에 끝내 장면만 이어서 봅니다.
  - `part2_scene.py 102 1 이름 '1,3,5'`: 한 장면을 정한 초에 찍습니다. `DO='{"12": "JS"}'`로 그 초에 무엇을 일으킬 수 있습니다(적을 모두 떨어뜨리고 끝 장면 보기 따위).
  - `part2_sea.py mid 260 3`: 임무 3에서 로켓 한 통마다 몇 발이 맞고 배가 몇 초에 가라앉는지, 선까지 얼마나 남는지 그리지 않고 잽니다. `FULL=1`이면 조명탄을 켜기 전 어두운 데부터 돌립니다.
- `part2_voice.py make` 다음에 `part2_voice.py lines`: 2편의 목소리를 녹음 없이 시험합니다. 글자 수만큼 웅얼거리는 가짜 녹음을 만들어 진짜와 같은 길(`tools/voice/two_pack.py`)로 묶고, 그 음성이 든 게임 사본을 `/tmp/part2/voice/site`에 둡니다. `serve.py 8130 /tmp/part2/voice/site`를 켜고 `lines`를 돌리면 모든 말에 음성이 붙는지, 이어 붙인 말이 비지 않았는지 봅니다. 그대로 `EAR=1 part2_ticks.py 104 mid 1`을 돌리면 한 판에서 나온 말마다 음성이 있었는지 셉니다. `cold`에 나온 말은 여러 임무에서 쓰는 말이니 `two.py`에서 임무 묶음 밖으로 옮깁니다. numpy, scipy, soundfile, pyroomacoustics가 있어야 합니다.

## 조작, 기동, 미사일

서버와 크롬을 스스로 띄우는 도구들입니다. `tools/test` 안에서 돌립니다. `serve.py`를 따로 켜지 않아도 되고, 몇 개를 나란히 돌려도 됩니다. 기체는 `내 기체:상대`로 적습니다(`f5e:mig21`). 브라우저를 쓰는 도구는 끝에 `RESULT OK`나 `RESULT FAIL`을 내고, 그림은 저장소의 `work/out/`에 둡니다(`CS_OUT`으로 바꿉니다). 자세한 인수는 파일 맨 위에 적혀 있습니다.

| 고친 것 | 돌릴 것 |
| --- | --- |
| 버튼, 레버, 스틱, 키보드 | `ctl.py`, `fuzz.py`, `stick.py` |
| 기동이 나는 모양, 기동을 권하는 때 | `movepay.js`, `film_move.py`, `even.js` |
| 기동 카메라, 싸움 뒤의 '내 기동' | `cam.py`, `film_move.py`, `reel.py` |
| 미사일이나 플레어의 규칙 | `flare.py`, `mslask.js`, `even.js`, 그다음 `mslrow.py` |
| 미사일과 플레어의 표시, 버튼 글자 | `armsee.py`, `ctl.py msl` |
| 맞대결에서 주고받는 미사일 | `two_msl.py` |
| 맞대결의 시대, 레이더 미사일(`halls.js`, `radar.js`, `scope.js`) | `flow.js`, `even.js`, `spar.py`, `pair.py versus` |
| 여러 판이 함께 쓰는 파일 | `slim.py` |
| 시험판이나 공개판을 올린 뒤 | `live_files.py`, `URL=… python3 ctl.py msl` |

앞에 붙이는 설정이 두 가지 있습니다.

- `URL=https://jaeyoung0258-cmd.github.io/check-six/try/가지이름/ python3 ctl.py msl`: 저장소의 파일 대신 인터넷에 올라간 판을 시험합니다. 브라우저를 쓰는 도구면 다 되고, 창 두 개를 여는 `two_msl.py`만 안 됩니다.
- `SITE=/tmp/old python3 cam.py`: 다른 폴더의 판으로 돌립니다. `git worktree add /tmp/old <커밋>`으로 예전 판을 꺼내 두면, 같은 씨앗으로 고치기 전과 뒤를 견줄 수 있습니다. `node`로 돌리는 도구에도 됩니다.

조작

- `python3 ctl.py`: 조작이 정해 둔 대로 되는지 진짜 터치와 키로 하나씩 눌러 봅니다. `phone`(레버, 따라가기, 튕기기, 방향판, 버튼 둘레), `msl`(미사일 버튼을 톡, 두 번, 길게, 아직 못 쏠 때), `size`(작은 폰부터 태블릿, 회전 잠금까지), `pc`(키보드, 마우스)를 하나만 골라 돌릴 수 있습니다. `safari`는 사파리와 같은 엔진으로 보는 것이라 따로 부르고, `playwright install webkit`이 있어야 합니다.
- `python3 fuzz.py vs 60`: 손가락 셋으로 아무렇게나 60초를 놀고, 손을 다 뗐을 때 눌린 채 남은 것이 없는지 봅니다. `free`, `team`, `run`, `vs`. 신호가 빠질 때를 보는 `stick.py`와 함께 돌립니다.

기동

- `node movepay.js n=12`: 화면이 기동을 권한 장면을 떠 와서, 누른 쪽과 누르지 않고 계속 돈 쪽을 30초씩 날려 견줍니다. `차`가 0보다 크면 누른 쪽이 이득입니다. 기본값 `n=2`는 1분이면 끝나지만 오차가 커서, 값을 정할 때는 12 이상으로 합니다.
- `python3 cam.py 12 40 1`: 기동을 쉬지 않고 이어 쓰면서 내 기체가 화면 밖으로 나가거나 땅에 가린 장면을 셉니다(판 수, 한 판의 초, 씨앗). 2027년 1월 1일에는 둘 다 0이었습니다. 산과 골짜기 가까이는 `alt=200-900`, 스틱과 시점까지 건드리려면 `input=1 view=1`.
- `python3 film_move.py boom f16c:mig29 sec=8 gap=.5`: 기동 하나를 조금씩 진행시키며 찍어 한 장에 늘어놓습니다. 기동이 시작되지 않으면 `sit=high`처럼 훈련의 상황에서 시작하게 합니다.
- `python3 reel.py f86:mig15 pick=0,1`: 싸움 뒤의 '내 기동'을 컷마다 찍습니다.

미사일과 플레어

- `python3 flare.py when f5e:mig21,f16c:mig29 n=30`: 맞기 몇 초 전에 뿌리면 얼마나 피하는지. `habit`은 안 쓰는 사람, 날아오자마자 쓰는 사람, '지금'에 쓰는 사람을 견주고, `lead`는 락온부터 발사까지, 발사부터 맞기까지의 초를 잽니다.
- `node mslask.js mig23:f5e n=20 flare=1`: 맞대결에서 미사일 버튼을 눌렀을 때 정말 나가는 비율. 2027년 1월 1일에는 톡 누르면 84%, 누르고 있으면 95%였습니다.
- `python3 armsee.py alert f16c:mig29 size=640x360 lang=ja-JP`: 락온, 준비, 지금이 화면에 나오는 모습을 찍습니다. `msl`은 미사일 버튼의 상태 아홉 가지, `quiet`는 맞대결 초반에 아직 못 쏠 때의 초읽기입니다.
- `python3 two_msl.py press mig23:f5e sec=150`: 창 두 개로 진짜 맞대결을 하면서 미사일 버튼을 손가락으로 누릅니다. `flare`는 락온, 발사, 플레어를 차례로 시켜 두 창의 결과가 같은지 봅니다. `CS_LIB`에 `peer`가 있어야 합니다.
- `python3 mslrow.py rate all > rate.txt`, `python3 mslrow.py demo all > demo.txt`, `python3 mslrow.py put rate.txt demo.txt`: 훈련 화면에 나오는 '미사일'의 성공률과 시범을 다시 재서 `drilltab.js`, `newtab.js`, `demotab.js`에 넣습니다. 규칙을 바꾸고 이것을 빼먹으면 화면의 숫자가 틀린 채 남습니다. 미사일 말고 다른 상황의 표를 만든 도구는 저장소에 없습니다.

올리기 전과 뒤

- `python3 slim.py`: `?log`, `?portal`, `?1950`이 오류 없이 뜨는지 봅니다. 이 판들은 일부 파일을 읽지 않아서, 보통 판에서는 멀쩡한데 여기서만 멈추는 일이 생깁니다.
- `python3 live_files.py try 가지이름`, `python3 live_files.py pub`: 인터넷에 올라간 파일을 하나씩 받아 gh-pages와 한 글자까지 같은지 봅니다. 읽기만 합니다.

알아 둘 것

- 숫자는 모두 자동 조종이나 사람 흉내로 잰 것이라 실제 사람과 다릅니다. 값 하나보다 고치기 전과 뒤의 차이를 봅니다.
- 소리, 진짜 휴대폰의 손맛, 멀리 떨어진 두 기기의 지연은 이 도구로 알 수 없습니다.
- 공용 부품은 `pad.py`(브라우저, 손가락, 싸움 시작)와 `headless.js`(화면 없이 계산만)입니다. 계산 파일이 늘어서 `even.js`, `mslask.js`, `movepay.js`가 안 돌면 `headless.js` 한 곳만 고칩니다.

## 맞대결을 컴퓨터 여러 대로

`net/two.py`가 한 사람 몫을 맡아 표지에서 방을 만들거나 링크 또는 목록으로 들어가, 자동 조종으로 한 판을 끝까지 합니다. 깃허브 액션(`.github/workflows/net.yml`)이 컴퓨터 두 대에서 하나씩 돌립니다. 결과는 기록의 `RESULT` 줄에 나옵니다.

1. 시험할 판의 주소를 `net/job.json`의 `url`에 적습니다. `local`이라고 쓰면 올리지 않고도, 그 커밋의 파일을 두 컴퓨터가 각자 열어서 시험합니다.
2. `net/job.json`의 `no`를 하나 올리고, 커밋 메시지에 `[two]`를 넣어 net 가지(또는 cover 가지)에 올립니다. `cases`마다 두 대가 짝이 됩니다. `more`에 `via=rooms`를 적으면 링크 대신 목록에서 만나고, `mode=1`이면 수동 조종입니다. 시험하는 방은 진짜 목록에 나오지 않습니다. `ice=relay`를 붙이면 TURN으로만 잇게 해서, 두 기기를 바로 이을 수 없는 때를 흉내 냅니다.

편대전은 `net/crew.py`가 한 사람 몫을 맡습니다. `cases`에 `"crew": 4`를 적으면 `host`, `g1`, `g2`, `g3` 네 대가 같은 편대전에 모여 저절로 끝날 때까지 싸웁니다. `more`의 `leave=g3:2`는 두 번째 판에서 나가는 사람, `late=g4`는 뒤늦게 들어오는 사람입니다. `duo=1`을 붙이면 동반 출격입니다. 교전마다 `fall`초가 지나면 저마다 맡은 적을 떨어뜨려 넘어가고, `waves`번째 교전에서 모두 떨어져 끝냅니다. `RESULT`의 `waves`(교전마다의 얼굴과 적)와 `verdict`(점수)가 모든 컴퓨터에서 같아야 합니다.

결과는 `python3 tools/test/net/result.py wait`로 기다렸다가 `log`로 읽습니다. 지금 커밋으로 돌린 것만 보고, `--any`를 붙이면 가장 최근 것을 봅니다.

- `[turn]` 중계 서버(TURN)가 살아 있는지 봅니다(`net/turn.py`).
- `[mqtt]` 공개 중계(MQTT)로 얼마나 빨리 오가는지 잽니다(`net/mqtt.py`).
- `[mqtt team]` 여럿이 한 방에 있을 때 공개 중계가 버티는지 잽니다(`net/mqtt.py team`).

`net/many.py`는 게임을 열지 않고 연결 코드(`p2p.js`, `relay.js`)만 읽은 가벼운 창을 여러 개 띄워, 둘에서 여덟까지 서로 다 이어지는지 봅니다. 전부 2분쯤 걸리고, `N=2,4`로 사람 수를 줄일 수 있습니다.

| 이름 | 보는 것 |
| --- | --- |
| `meet` | 모두 만나기까지, 모두 바로 이어지기까지 걸리는 시간 |
| `rate` | 싸우는 중에 한 사람에게서 1초에 몇 번 오는지, 보내는 양 |
| `mixed` | 한 사람만 바로 이어지지 않을 때, 그 사람 몫만 중계로 가는지 |
| `heir`, `crash` | 방을 지키던 사람이 나가거나 갑자기 꺼진 뒤에 새 사람이 들어오는지 |
| `full` | 자리가 다 찬 방, 자리가 난 다음 |
| `norelay`, `nopeer` | 중계 서버나 연결 서버 한쪽이 안 될 때 |

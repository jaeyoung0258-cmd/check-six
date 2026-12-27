# 시험 도구

공개 사이트에는 쓰이지 않습니다. 고친 뒤 화면과 균형을 확인할 때만 씁니다.

준비: `pip install playwright opencv-python numpy`, `npm i three@0.159.0 peer acorn eslint-scope wanted-sans @fontsource/b612 @fontsource/saira-condensed`. node_modules 위치는 `CS_LIB`, 그림을 둘 곳은 `CS_OUT`으로 알려 줍니다.

- `python3 serve.py 8130 <사이트 폴더>`: 로컬 서버. 아래 도구는 모두 이 서버를 봅니다.
- `lab.py`: 화면을 열고 찍는 도구. 다른 스크립트에서 불러 씁니다.
- `python3 bot.py hold 10 30 600 8130 out.jsonl`: 따라가기와 사격만 누르고 강화는 늘 첫 번째를 고르는 초보 자동 조종으로 연속 출격 10판. `aim`은 조준이 맞을 때만 쏩니다. 결과는 `botsum.py`로 모읍니다.
- `python3 duty.py aim 4 8130 out.jsonl`: 임무 15개를 자동 조종으로. 결과는 `dutysum.py`로 비교합니다.
- `python3 duel.py 3 8130 out.jsonl`: 맞대결을 연습 상대와. 시계를 빨리 돌려서 잽니다.
- `node names.js`: 스크립트끼리 이름이 겹치거나 없는 이름을 쓰지 않는지 봅니다.
- `python3 walk1.py en phone 11`: 메뉴 화면을 모두 열어 다른 말이 섞였는지, 글이 칸을 넘치는지, 11px보다 작은 글씨가 있는지 봅니다. 크기는 phone(800×450), tab, pc, small, mid.
- `python3 walk2.py en phone duty,free,meet`: 임무, 자유 대전과 리뷰, 둘이서, 훈련(`drill`, `try`), 지상 공격(`ground`), 임무 실전(`dutyrun`)을 같은 눈으로 봅니다.
- `python3 crawl.py en phone aim 120 0 8130 11`: 자동 조종으로 놀면서 화면에 뜨는 글을 모두 살핍니다. `look.py`는 셋이 함께 쓰는 도구입니다.
- `python3 two_win.py duo 0 5`: 창 두 개로 함께 출격을 실제로 돌립니다. `versus`는 맞대결. 교전마다 겉모습과 속의 기종이 같은지, 다시 출격하면 첫 기체로 시작하는지 봅니다. 끝에 `p51=2`를 붙이면 그 기체의 파일을 두 번 끊어 봅니다.
- 환경 변수 `Q='?portal'`을 주면 위의 도구가 모두 포털판을 엽니다.
- `python3 portal_names.py en`: 포털판의 모든 화면을 열어 실제 기체명이나 나라 이름이 남았는지 봅니다.
- `python3 portal_run.py poki phone 20`: `tools/portal.py`로 묶은 판을 실제로 열어 오류, 바깥으로 나가는 요청, 첫 화면까지 받는 크기를 봅니다. `plain`, `crazygames`, `offline`(file://로 열고 통신은 모두 막음)도 있습니다.
- `PEEK=1 python3 ../portal.py plain` 다음에 `python3 portal_same.py`: 묶은 판이 원래 코드와 한 프레임도 다르지 않게 움직이는지 봅니다.
- `python3 count.py`: 방문 세기가 언제 무엇을 보내는지 봅니다. 실제로 보내지는 않습니다.
- `python3 dare.py`: 도전 링크. 링크 읽기, 같은 날과 다른 날의 출격, 넘었을 때와 끝났을 때의 글.
- `python3 soak.py 30 out.jsonl`: 30분 동안 자동으로 돌리며 1분마다 메모리, 형상, 그림, 화면 요소 수를 적습니다. 늘기만 하는 것이 있으면 새는 곳입니다.

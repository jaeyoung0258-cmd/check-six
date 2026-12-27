# 시험 도구

공개 사이트에는 쓰이지 않습니다. 고친 뒤 화면과 균형을 확인할 때만 씁니다.

준비: `pip install playwright opencv-python numpy`, `npm i three@0.159.0 peer acorn eslint-scope wanted-sans @fontsource/b612 @fontsource/saira-condensed`. node_modules 위치는 `CS_LIB`, 그림을 둘 곳은 `CS_OUT`으로 알려 줍니다.

- `python3 serve.py 8130 <사이트 폴더>`: 로컬 서버. 아래 도구는 모두 이 서버를 봅니다.
- `lab.py`: 화면을 열고 찍는 도구. 다른 스크립트에서 불러 씁니다.
- `python3 bot.py hold 10 30 600 8130 out.jsonl`: 따라가기와 사격만 누르고 강화는 늘 첫 번째를 고르는 초보 자동 조종으로 연속 출격 10판. `aim`은 조준이 맞을 때만 쏩니다. 결과는 `botsum.py`로 모읍니다.
- `python3 duty.py aim 4 8130 out.jsonl`: 임무 15개를 자동 조종으로. 결과는 `dutysum.py`로 비교합니다.
- `python3 duel.py 3 8130 out.jsonl`: 맞대결을 연습 상대와. 시계를 빨리 돌려서 잽니다.
- `node names.js`: 스크립트끼리 이름이 겹치거나 없는 이름을 쓰지 않는지 봅니다.

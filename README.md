# voice-lab

CHECK SIX의 목소리와 음악을 만들고 시험하는 가지입니다. 게임 코드는 없습니다. 게임이 있는 가지에 합치지 않습니다.

- `voice/plan.json`을 고쳐 올리면 깃허브 액션이 제미나이로 목소리를 만들어 `voice/out/`에 넣습니다
- `voice/open/` 글로 설명해서 새 목소리를 만드는 도구(VoxCPM2, Qwen3-TTS). `plan.json`은 새 목소리 만들기, `cast.json`은 정한 목소리로 여러 대사 만들기, `more.json`은 고른 목소리에 이어서 만들기입니다. 고쳐 올리면 돕니다
- `voice/listen.json`을 고쳐 올리면 제미나이가 소리를 듣고 답을 `voice/heard/`에 적습니다. 발음과 잡음을 볼 때만 믿을 만합니다. 연기를 고르는 데는 쓰지 않습니다
- `music/` 악기마다 한 명씩 연주를 만드는 도구(MIDI-DDSP). `parts.json`을 고쳐 올리면 돕니다
- `film/blender_time.py` 블렌더를 그래픽카드 없이 돌릴 때 한 장에 얼마나 걸리는지 재는 스크립트
- `draft/` 접은 안입니다. 이대로 만들지 않습니다

# 2편 목소리 녹음

이 폴더와 `.github/workflows/eleven-1975.yml`은 이 가지에만 둡니다. main과 story에는 합치지 않습니다.

1. `make.py first`로 일감을 쓰고 올리면, 남은 글자 수와 서고의 한국어 목소리 목록, 허락과 서규정의 후보 셋씩이 `eleven/` 아래에 옵니다.
2. 고른 후보를 `make.py keep rak=0 gyu=2`처럼 남기고, 나온 번호를 `eleven_cast.json`에 배역마다 적습니다. 윤재근(`yun`)은 1편에서 고른 번호를 그대로 씁니다.
3. `make.py talk 묶음 …`으로 녹음합니다. 묶음 이름은 `tools/voice/two.py show`로 봅니다.
4. 받은 것은 `tools/voice/two_pack.py voice75/eleven/talk 고르기.json`으로 잘라 묶습니다.

2편의 몫은 한 달 16,000자입니다(한도 40,000자를 1편 24,000자와 나눈 수). `make.py plan`이 순서와 글자 수를 보여 줍니다.

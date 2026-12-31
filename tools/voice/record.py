"""book.py 의 대본을 Gemini Live 로 녹음한다.  GEMINI_API_KEY=… python3 record.py 나올폴더 [장면 이름 …]      (pip install google-genai, flac)
  한 배역, 한 장면을 한 세션에서 이어서 연기시킨다. 줄마다 감독의 지시를 먼저 주고 큰따옴표 안만 소리 내게 한다. 여러 번 받아서 <장면>/<번호>_<몇 번째>.flac 로 둔다
  싸우는 장면은 영어 연출 노트(book_en.py)가 더 세게 나와서 영어로 5번, 한국어로 2번. 나머지는 영어로 1번, 한국어로 3번
  받은 것 가운데 고른 것을 <번호>.flac 로 한 폴더에 모아서 pack.py 로 묶는다. 열쇠는 환경 변수로만 받고 어디에도 찍지 않는다"""
import asyncio, os, subprocess, sys, wave
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import book, book_en
MODEL, TOGETHER, MOST = 'gemini-4-live', 5, 7      # 한 세션에 일곱 줄까지
FIGHT, CALM = (5, 2), (1, 3)      # (영어 지시 횟수, 한국어 지시 횟수)
def parts(L):
    P = [L[i:i + MOST] for i in range(0, len(L), MOST)]
    if len(P) > 1 and len(P[-1]) < 3: last = P.pop(); P[-1] = P[-1] + last
    return P
def flac(path, pcm):
    os.makedirs(os.path.dirname(path), exist_ok=True); w = path[:-5] + '.wav'
    with wave.open(w, 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(24000); f.writeframes(pcm)
    subprocess.run(['flac', '-s', '-f', '--best', '--delete-input-file', '-o', path, w], check=True)
async def session(client, sem, out, s, ks, m, take):
    async with sem:
        cfg = {'response_modalities': ['AUDIO'], 'system_instruction': m.system(s), 'speech_config': {'voice_config': {'prebuilt_voice_config': {'voice_name': book.CAST[s['role']]}}}}
        try:
            async with client.aio.live.connect(model=MODEL, config=cfg) as live:
                for k in ks:
                    f = os.path.join(out, s['name'], f'{k}_{take}.flac')
                    if os.path.exists(f): continue
                    await live.send_realtime_input(text=book.turn(k)); pcm = b''
                    async def hear():
                        nonlocal pcm
                        async for r in live.receive():
                            c = r.server_content
                            for p in (c.model_turn.parts or [] if c and c.model_turn else []):
                                if p.inline_data and p.inline_data.data: pcm += p.inline_data.data
                            if c and c.turn_complete: return
                    await asyncio.wait_for(hear(), 60)
                    if pcm: flac(f, pcm); print(s['name'], k, take, round(len(pcm) / 48000, 2), '초', flush=True)
                    await asyncio.sleep(.4)
        except Exception as e: print(s['name'], take, '멈춤', type(e).__name__, str(e)[:200], flush=True)
async def main():
    from google import genai
    out, only = sys.argv[1], sys.argv[2:]; client = genai.Client(api_key=os.environ['GEMINI_API_KEY']); sem = asyncio.Semaphore(TOGETHER); J = []
    for s in book.S:
        if only and s['name'] not in only: continue
        t = 0
        for m, n in zip((book_en, book), FIGHT if s['loud'] else CALM):
            for _ in range(n): J += [session(client, sem, out, s, ks, m, t) for ks in parts([k for k, _ in s['lines']])]; t += 1
    await asyncio.gather(*J)
if __name__ == '__main__': asyncio.run(main())

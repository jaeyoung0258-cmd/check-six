"""두 배역이 서로의 목소리를 들으면서 한 장면을 통째로 주고받는다. voice/duet.json → voice/duet/<장면>/<몇 번째>_<차례>_<배역>.flac
  배역마다 세션을 하나씩 열어 둔다. 차례가 오면, 그동안 상대가 낸 소리(무전 잡음과 엔진을 깔아서)를 들려주고, 방금 벌어진 일을 한 줄로 알려 준다. 앞에서 한 말이 세션에 남아 있어서 감정이 이어진다
  열쇠는 환경 변수로만 받고 어디에도 찍지 않는다"""
import asyncio, json, os, subprocess, sys, time, wave
from contextlib import AsyncExitStack
import numpy as np
from scipy.signal import resample_poly, butter, sosfilt
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'duet'); os.makedirs(OUT, exist_ok=True); KEY = os.environ.get('GEMINI_API_KEY', '').strip(); LOG = []
def note(**k): LOG.append(k); print(json.dumps(k, ensure_ascii=False)[:400], flush=True)
def flac(path, pcm):
    os.makedirs(os.path.dirname(path), exist_ok=True); w = path[:-5] + '.wav'
    with wave.open(w, 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(24000); f.writeframes(pcm)
    subprocess.run(['flac', '-s', '-f', '--best', '--delete-input-file', '-o', path, w], check=True)
rng = np.random.default_rng(5)
def air(pcm, loud):      # 상대의 목소리를 무전처럼. 엔진 소리를 크게 깔면 듣는 쪽도 목소리를 높인다
    x = np.frombuffer(pcm, '<i2').astype('f4') / 32768; y = resample_poly(x, 2, 3); n = len(y) + 4000; y = np.concatenate([np.zeros(1600, 'f4'), y, np.zeros(2400, 'f4')]); t = np.arange(n) / 16000
    e = sum(np.sin(2 * np.pi * 86 * k * t + k) * a for k, a in ((1, .7), (2, 1), (3, .8), (4, .6), (6, .4))) + 1.4 * sosfilt(butter(2, [150, 2600], 'band', fs=16000, output='sos'), rng.normal(size=n)); e = e / e.std() * loud; y = y / max(1e-4, np.abs(y).max()) * .75 + e
    return (np.clip(y, -.99, .99) * 32767).astype('<i2').tobytes()
async def listen(s, wait=45):
    pcm, said = b'', ''
    async def hear():
        nonlocal pcm, said
        async for r in s.receive():
            c = r.server_content
            if not c: continue
            if c.model_turn:
                for p in c.model_turn.parts or []:
                    if p.inline_data and p.inline_data.data: pcm += p.inline_data.data
            if c.output_transcription and c.output_transcription.text: said += c.output_transcription.text
            if c.turn_complete: return
    await asyncio.wait_for(hear(), wait); return pcm, said.strip()
async def play(client, types, q, sem, model):
    async with sem:
        t0 = time.time()
        try:
            async with AsyncExitStack() as st:
                S, heard = {}, {}
                for w, c in q['cast'].items():
                    cfg = {'response_modalities': ['AUDIO'], 'system_instruction': c['system'], 'output_audio_transcription': {}, 'realtime_input_config': {'automatic_activity_detection': {'disabled': True}}, 'speech_config': {'voice_config': {'prebuilt_voice_config': {'voice_name': c['voice']}}}, **q.get('config', {})}
                    S[w] = await st.enter_async_context(client.aio.live.connect(model=model, config=cfg)); heard[w] = []
                for i, b in enumerate(q['beats']):
                    w = b['who']; s = S[w]; await s.send_realtime_input(activity_start=types.ActivityStart())
                    if heard[w]:
                        a = air(b''.join(heard[w]), q.get('noise', .10)); heard[w] = []
                        for j in range(0, len(a), 32000): await s.send_realtime_input(audio=types.Blob(data=a[j:j + 32000], mime_type='audio/pcm;rate=16000'))
                    await s.send_realtime_input(text=b['say']); await s.send_realtime_input(activity_end=types.ActivityEnd()); pcm, said = await listen(s)
                    if pcm: flac(os.path.join(OUT, q['name'], f"{q['take']}_{i:02d}_{w}.flac"), pcm)
                    for o in S:
                        if o != w and pcm: heard[o].append(pcm)
                    note(scene=q['name'], take=q['take'], i=i, who=w, id=b.get('id'), sec=round(len(pcm) / 48000, 2), said=said)
            note(scene=q['name'], take=q['take'], took=round(time.time() - t0, 1)); return True
        except Exception as e: note(scene=q['name'], take=q['take'], error=(type(e).__name__ + ' ' + str(e))[:300]); return False
async def main():
    if not KEY: sys.exit('열쇠가 없다')
    J = json.load(open(os.path.join(HERE, 'duet.json'), encoding='utf8')); from google import genai; from google.genai import types
    client = genai.Client(api_key=KEY, http_options={'api_version': 'v1beta'}); sem = asyncio.Semaphore(J.get('together', 2))
    async def one(q):
        for i in range(3):
            if await play(client, types, q, sem, J.get('model', 'gemini-4-live')): return
            await asyncio.sleep(8 * (i + 1))
    await asyncio.gather(*[one(q) for q in J['scenes']])
try: asyncio.run(main())
finally: json.dump(LOG, open(os.path.join(OUT, 'log.json'), 'w'), ensure_ascii=False, indent=1)

"""실시간 대화 모델(native audio)에게 대사를 연기시킨다. voice/live.json 에 적힌 대로 하고, 소리는 voice/live/<이름>/<번호>_<몇 번째>.flac
  한 배역, 한 장면을 한 세션에서 이어서 말하게 한다. 열쇠는 환경 변수로만 받고 어디에도 찍지 않는다"""
import asyncio, io, json, os, subprocess, sys, time, urllib.request, wave
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'live'); os.makedirs(OUT, exist_ok=True)
KEY = os.environ.get('GEMINI_API_KEY', '').strip(); LOG = []
def note(**k): LOG.append(k); print(json.dumps(k, ensure_ascii=False)[:700], flush=True)
def get(path):
    r = urllib.request.Request('https://generativelanguage.googleapis.com/v1beta' + path, headers={'x-goog-api-key': KEY})
    with urllib.request.urlopen(r, timeout=120) as f: return json.load(f)
def flac(path, pcm, rate=24000):
    os.makedirs(os.path.dirname(path), exist_ok=True); w = path[:-5] + '.wav'
    with wave.open(w, 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(rate); f.writeframes(pcm)
    subprocess.run(['flac', '-s', '-f', '--best', '--delete-input-file', '-o', path, w], check=True)
async def session(client, types, job, model, sem):
    async with sem:
        d = os.path.join(OUT, job['name']); t0 = time.time(); done = 0
        cfg = {'response_modalities': ['AUDIO'], 'system_instruction': job['system'], 'output_audio_transcription': {}, **job.get('config', {})}
        if job.get('mic'): cfg['realtime_input_config'] = {'automatic_activity_detection': {'disabled': True}}      # 상대의 목소리를 먼저 들려주고 말하게 한다
        v = job['voice']; cfg['speech_config'] = {'voice_config': {'voice': v} if v.startswith('voice') else {'prebuilt_voice_config': {'voice_name': v}}}
        try:
            async with client.aio.live.connect(model=model, config=cfg) as s:
                for n, t in enumerate(job['turns']):
                    f = os.path.join(d, f"{t['id']}_{t.get('take', job.get('take', 0))}.flac")
                    if os.path.exists(f): done += 1; continue
                    if job.get('send') == 'content': await s.send_client_content(turns={'role': 'user', 'parts': [{'text': t['say']}]}, turn_complete=True)
                    elif job.get('mic'):
                        await s.send_realtime_input(activity_start=types.ActivityStart())
                        if t.get('hear'):
                            q = subprocess.run(['flac', '-d', '-s', '-c', '--force-raw-format', '--endian=little', '--sign=signed', os.path.join(HERE, t['hear'])], capture_output=True, check=True).stdout
                            for i in range(0, len(q), 32000): await s.send_realtime_input(audio=types.Blob(data=q[i:i + 32000], mime_type='audio/pcm;rate=16000'))
                        await s.send_realtime_input(text=t['say']); await s.send_realtime_input(activity_end=types.ActivityEnd())
                    else: await s.send_realtime_input(text=t['say'])
                    pcm = b''; said = ''; use = None
                    async def hear():
                        nonlocal pcm, said, use
                        async for r in s.receive():
                            c = r.server_content
                            if r.usage_metadata: use = r.usage_metadata.total_token_count
                            if not c: continue
                            if c.model_turn:
                                for p in c.model_turn.parts or []:
                                    if p.inline_data and p.inline_data.data: pcm += p.inline_data.data
                            if c.output_transcription and c.output_transcription.text: said += c.output_transcription.text
                            if c.turn_complete: return
                    await asyncio.wait_for(hear(), job.get('wait', 60))
                    if pcm: flac(f, pcm); done += 1
                    note(job=job['name'], model=model, id=t['id'], take=t.get('take', job.get('take', 0)), sec=round(len(pcm) / 48000, 2), said=said, tokens=use)
                    await asyncio.sleep(job.get('rest', .4))
        except Exception as e: note(job=job['name'], model=model, done=done, error=(type(e).__name__ + ' ' + str(e))[:500]); return False
        note(job=job['name'], model=model, done=done, took=round(time.time() - t0, 1)); return True
async def main():
    if not KEY: sys.exit('열쇠가 없다')
    J = json.load(open(os.path.join(HERE, 'live.json'), encoding='utf8'))
    for q in J.get('lists', []):
        try:
            all_ = []; tok = ''
            for _ in range(20):
                d = get(q['path'] + ('&page_token=' + tok if tok else '')); all_ += d.get('voices', d.get('models', [])); tok = d.get('nextPageToken') or d.get('next_page_token') or ''
                if not tok: break
            json.dump(all_, open(os.path.join(OUT, q['name'] + '.json'), 'w'), ensure_ascii=False, indent=0); note(list=q['name'], n=len(all_), first=all_[:1])
        except Exception as e: note(list=q['name'], error=(str(e) + ' ' + (e.read().decode('utf8', 'replace')[:300] if hasattr(e, 'read') else ''))[:500])
    from google import genai; from google.genai import types
    client = genai.Client(api_key=KEY, http_options={'api_version': J.get('api', 'v1beta')}); sem = asyncio.Semaphore(J.get('together', 3))
    async def one(job):
        for i in range(J.get('tries', 4)):      # 끊기면 쉬었다가, 받지 못한 줄부터 다시
            for m in job.get('models', J.get('models')):
                if await session(client, types, job, m, sem): return
            await asyncio.sleep(6 * (i + 1))
    await asyncio.gather(*[one(j) for j in J.get('jobs', [])])
try: asyncio.run(main())
finally: json.dump(LOG, open(os.path.join(OUT, 'log.json'), 'w'), ensure_ascii=False, indent=1)

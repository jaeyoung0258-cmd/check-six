"""실시간 모델에게 녹음을 들려주고 고르게 한다. voice/pick.json → voice/heard/pick_<이름>.json  (받아 적은 대답)"""
import asyncio, json, os, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'heard'); KEY = os.environ.get('GEMINI_API_KEY', '').strip()
def pcm(p): return subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(HERE, p), '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
async def one(client, types, q, J, sem):
    f = os.path.join(OUT, 'pick_' + q['name'] + '.json')
    if os.path.exists(f): return
    async with sem:
        for m in q.get('models', J['models']):
            t0 = time.time()
            try:
                cfg = {'response_modalities': ['AUDIO'], 'system_instruction': q.get('system', J.get('system', '')), 'output_audio_transcription': {}, 'speech_config': {'voice_config': {'prebuilt_voice_config': {'voice_name': 'Kore'}}}}
                if q.get('how', J.get('how')) == 'mic': cfg['realtime_input_config'] = {'automatic_activity_detection': {'disabled': True}}
                async with client.aio.live.connect(model=m, config=cfg) as s:
                    if q.get('how', J.get('how')) == 'mic':
                        await s.send_realtime_input(activity_start=types.ActivityStart())
                        for k, c in q['clips'].items():
                            d = pcm(c)
                            for i in range(0, len(d), 32000): await s.send_realtime_input(audio=types.Blob(data=d[i:i + 32000], mime_type='audio/pcm;rate=16000'))
                            await s.send_realtime_input(audio=types.Blob(data=b'\0' * 48000, mime_type='audio/pcm;rate=16000'))
                        await s.send_realtime_input(activity_end=types.ActivityEnd())
                    else:
                        P = [{'text': q['ask']}]
                        for k, c in q['clips'].items(): P += [{'text': f'녹음 {k}'}, {'inline_data': {'mime_type': 'audio/pcm;rate=16000', 'data': pcm(c)}}]
                        await s.send_client_content(turns={'role': 'user', 'parts': P + [{'text': q.get('end', '지금 답하라.')}]}, turn_complete=True)
                    said = ''; use = None
                    async def hear():
                        nonlocal said, use
                        async for r in s.receive():
                            if r.usage_metadata: use = r.usage_metadata.total_token_count
                            c = r.server_content
                            if c and c.output_transcription and c.output_transcription.text: said += c.output_transcription.text
                            if c and c.turn_complete: return
                    await asyncio.wait_for(hear(), 90)
                json.dump({'model': m, 'clips': q['clips'], 'said': said, 'tokens': use, 'took': round(time.time() - t0, 1)}, open(f, 'w'), ensure_ascii=False, indent=1); print(q['name'], m, use, said[:200].replace('\n', ' '), flush=True); return
            except Exception as e: print(q['name'], m, 'ERR', type(e).__name__, str(e)[:300], flush=True)
async def main():
    J = json.load(open(os.path.join(HERE, 'pick.json'), encoding='utf8'))
    from google import genai; from google.genai import types
    client = genai.Client(api_key=KEY, http_options={'api_version': 'v1beta'}); sem = asyncio.Semaphore(J.get('together', 4)); await asyncio.gather(*[one(client, types, q, J, sem) for q in J['asks']])
asyncio.run(main())

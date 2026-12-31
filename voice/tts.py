"""generateContent 로 읽히는 다른 음성 모델들. voice/tts.json → voice/tts/<이름>.flac  지시는 글 앞에 붙인다"""
import base64, json, os, subprocess, sys, time, urllib.error, urllib.request, re
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'tts'); os.makedirs(OUT, exist_ok=True); KEY = os.environ.get('GEMINI_API_KEY', '').strip(); LOG = []
J = json.load(open(os.path.join(HERE, 'tts.json'), encoding='utf8')); full = set()
for q in J['jobs']:
    f = os.path.join(OUT, q['name'] + '.flac')
    if os.path.exists(f) or q['model'] in full: continue
    P = {'text': q['text']}
    if q.get('style'): P['speechMetadata'] = {'style': q['style']}
    b = {'contents': [{'role': 'user', 'parts': [P]}], 'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {'voiceConfig': {'voice': q['voice']} if q.get('new') else {'prebuiltVoiceConfig': {'voiceName': q['voice']}}}, **({'temperature': q['temp']} if 'temp' in q else {})}}
    r = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{q['model']}:generateContent", data=json.dumps(b).encode(), headers={'x-goog-api-key': KEY, 'Content-Type': 'application/json'}, method='POST'); t = time.time()
    try:
        with urllib.request.urlopen(r, timeout=300) as h: d = json.load(h)
        c = d['candidates'][0]; p = [x for x in c['content']['parts'] if 'inlineData' in x][0]['inlineData']; raw = base64.b64decode(p['data']); w = f[:-5] + '.wav'
        if raw[:4] == b'RIFF': open(w, 'wb').write(raw)
        else:
            import wave
            rate = int((re.search(r'rate=(\d+)', p['mimeType']) or [0, 24000])[1])
            with wave.open(w, 'wb') as o: o.setnchannels(1); o.setsampwidth(2); o.setframerate(rate); o.writeframes(raw)
        subprocess.run(['flac', '-s', '-f', '--best', '--delete-input-file', '-o', f, w], check=True); LOG.append({'job': q['name'], 'ok': True, 'mime': p['mimeType'], 'took': round(time.time() - t, 1), 'use': d.get('usageMetadata', {}).get('candidatesTokenCount')})
    except urllib.error.HTTPError as e:
        why = e.read().decode('utf8', 'replace'); LOG.append({'job': q['name'], 'model': q['model'], 'error': f'{e.code} ' + why[:700]})
        if e.code == 429 and ('PerDay' in why or 'per day' in why or 'limit: 0' in why): full.add(q['model'])
    except Exception as e: LOG.append({'job': q['name'], 'model': q['model'], 'error': type(e).__name__ + ' ' + str(e)[:300]})
    print(json.dumps(LOG[-1], ensure_ascii=False)[:600], flush=True); time.sleep(J.get('gap', 8))
json.dump(LOG, open(os.path.join(OUT, 'log.json'), 'w'), ensure_ascii=False, indent=1)

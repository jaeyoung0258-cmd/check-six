"""두 사람의 대화를 한 번에 읽히는 음성 모델. voice/talk.json → voice/talk/<이름>.flac  차례마다 말투(style)를 따로 준다
  열쇠는 환경 변수로만 받고 어디에도 찍지 않는다"""
import base64, json, os, subprocess, sys, time, urllib.error, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'talk'); os.makedirs(OUT, exist_ok=True); KEY = os.environ.get('GEMINI_API_KEY', '').strip(); LOG = []; full = set()
if not KEY: sys.exit('열쇠가 없다')
J = json.load(open(os.path.join(HERE, 'talk.json'), encoding='utf8'))
def body(q):
    if q.get('old'):      # 옛 모델은 generateContent 로, 글 하나에 말하는 사람을 적어서
        sp = [{'speaker': s['speaker'], 'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': s['voice']}}} for s in q['speakers']]
        return f"models/{q['model']}:generateContent", {'contents': [{'role': 'user', 'parts': [{'text': q['text']}]}], 'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {'multiSpeakerVoiceConfig': {'speakerVoiceConfigs': sp}} if len(sp) > 1 else {'voiceConfig': sp[0]['voiceConfig']}, **({'temperature': q['temp']} if 'temp' in q else {})}}
    sp, f = q['speakers'], q.get('form', 1); note = lambda t: {'type': 'speech_metadata', **({'speaker': t['speaker']} if len(sp) > 1 else {}), **({'style': t['style']} if t.get('style') else {})}
    if f == 3:      # generateContent 에 사람마다의 목소리를, 글 조각마다 말투를
        return f"models/{q['model']}:generateContent", {'contents': [{'role': 'user', 'parts': [{'text': t['text'], 'speechMetadata': {k: v for k, v in note(t).items() if k != 'type'}} for t in q['turns']]}], 'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {'multiSpeakerVoiceConfig': {'speakerVoiceConfigs': [{'speaker': s['speaker'], 'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': s['voice']}}} for s in sp]}}}}
    c = [{'type': 'text', 'text': t['text'], 'annotations': [note(t)]} for t in q['turns']]
    return 'interactions', {'model': q['model'], 'input': [{'type': 'user_input', 'content': c}], 'response_format': {'type': 'audio'}, 'generation_config': {'speech_config': [{'voice': sp[0]['voice']}] if len(sp) == 1 else {'speakers': sp} if f == 1 else sp}}
def sound(d):
    if 'candidates' in d: p = [x for x in d['candidates'][0]['content']['parts'] if 'inlineData' in x][0]['inlineData']; return base64.b64decode(p['data'])
    return base64.b64decode([c for s in d['steps'] if s.get('type') == 'model_output' for c in s['content'] if c.get('type') == 'audio'][-1]['data'])
for q in J['jobs']:
    f = os.path.join(OUT, q['name'] + '.flac')
    if os.path.exists(f) or q['model'] in full: continue
    path, b = body(q); t = time.time()
    try:
        r = urllib.request.Request('https://generativelanguage.googleapis.com/v1beta/' + path, data=json.dumps(b).encode(), headers={'x-goog-api-key': KEY, 'Content-Type': 'application/json'}, method='POST')
        with urllib.request.urlopen(r, timeout=300) as h: d = json.load(h)
        raw = sound(d); w = f[:-5] + '.wav'
        if raw[:4] == b'RIFF': open(w, 'wb').write(raw)
        else:
            import wave
            with wave.open(w, 'wb') as o: o.setnchannels(1); o.setsampwidth(2); o.setframerate(24000); o.writeframes(raw)
        subprocess.run(['flac', '-s', '-f', '--best', '--delete-input-file', '-o', f, w], check=True); LOG.append({'job': q['name'], 'ok': True, 'bytes': len(raw), 'took': round(time.time() - t, 1)})
    except urllib.error.HTTPError as e:
        why = e.read().decode('utf8', 'replace'); LOG.append({'job': q['name'], 'model': q['model'], 'error': f'{e.code} ' + why[:900]})
        if e.code == 429 and ('PerDay' in why or 'per day' in why or 'limit: 0' in why): full.add(q['model'])
    except Exception as e: LOG.append({'job': q['name'], 'model': q['model'], 'error': type(e).__name__ + ' ' + str(e)[:300]})
    print(json.dumps(LOG[-1], ensure_ascii=False)[:700], flush=True); time.sleep(J.get('gap', 6))
json.dump(LOG, open(os.path.join(OUT, 'log.json'), 'w'), ensure_ascii=False, indent=1)

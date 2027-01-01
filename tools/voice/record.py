"""scenes.py 의 장면을 통째로 읽혀서 받는다.  GEMINI_API_KEY=… python3 record.py 나올폴더 장면[:벌수] …      → <장면>_<모델>_<몇 번째>.flac (24kHz)
  두 사람의 말과 줄마다의 말투를 한 번에 보낸다. 두 모델(3.8 flash, flash-lite)에 번갈아 시킨다. 무료 열쇠는 모델마다 하루 열 번까지다
  통째로 받은 벌끼리 견주어서 토막마다 나은 벌을 고른다. 열쇠는 환경 변수로만 받고 어디에도 찍지 않는다"""
import base64, json, os, subprocess, sys, urllib.error, urllib.request, wave
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scenes
MODEL = {'f': 'gemini-3.8-flash-tts', 'g': 'gemini-3.8-flash-lite-tts'}; URL = 'https://generativelanguage.googleapis.com/v1beta/interactions'
def body(q):
    sp = q['speakers']; note = lambda t: {'type': 'speech_metadata', 'style': t['style'], **({'speaker': t['speaker']} if len(sp) > 1 else {})}
    return {'model': q['model'], 'input': [{'type': 'user_input', 'content': [{'type': 'text', 'text': t['text'], 'annotations': [note(t)]} for t in q['turns']]}], 'response_format': {'type': 'audio'}, 'generation_config': {'speech_config': {'speakers': sp} if len(sp) > 1 else [{'voice': sp[0]['voice']}]}}
def ask(q, key):
    r = urllib.request.Request(URL, data=json.dumps(body(q)).encode(), headers={'x-goog-api-key': key, 'Content-Type': 'application/json'}, method='POST')
    with urllib.request.urlopen(r, timeout=300) as h: d = json.load(h)
    return base64.b64decode([c for s in d['steps'] if s.get('type') == 'model_output' for c in s['content'] if c.get('type') == 'audio'][-1]['data'])
def main():
    key = os.environ.get('GEMINI_API_KEY', '').strip() or sys.exit('GEMINI_API_KEY 가 없다'); out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for a in sys.argv[2:] or list(scenes.S):
        k, _, n = a.partition(':')
        for i in range(int(n or 1)):
            for m, model in MODEL.items():
                f = os.path.join(out, f'{k}_{m}_{i}')
                if os.path.exists(f + '.flac'): continue
                try: raw = ask(scenes.job(k, model), key)
                except urllib.error.HTTPError as e: print(k, m, e.code, e.read().decode('utf8', 'replace')[:200]); continue
                if raw[:4] == b'RIFF': open(f + '.wav', 'wb').write(raw)
                else:
                    with wave.open(f + '.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(raw)
                subprocess.run(['flac', '-s', '-f', '--best', '--delete-input-file', '-o', f + '.flac', f + '.wav'], check=True); print(k, m, i, '받음', flush=True)
if __name__ == '__main__': main()

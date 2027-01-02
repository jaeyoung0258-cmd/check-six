"""일레븐랩스로 목소리를 만든다. 깃허브 작업(eleven-1950)에서만 돈다. 열쇠는 저장소 비밀 ELEVENLABS_API_KEY 로만 받고, 어디에도 적지 않는다
  voice/eleven.json {"cap": 이번에 써도 되는 글자 수, "tasks": [...]}   배역의 목소리는 voice/eleven_cast.json {"W": "목소리 번호", ...}
  {"do": "voices", "tag": 이름, "q": {...}}                         목소리 서고에서 찾는다
  {"do": "usage"}                                                 요금제, 쓴 글자, 남은 글자
  {"do": "design", "id": 이름, "desc": 설명, "text": 읽을 말}         설명으로 새 목소리를 만든다. 세 가지가 나온다
  {"do": "remix", "id": 이름, "of": "@이름" 이나 목소리 번호, "desc": 바꿀 것, "text": 읽을 말}   있는 목소리를 나이 든 목소리 따위로 바꾼다. 세 가지가 나온다
  {"do": "keep", "id": 이름, "gid": 번호, "name": 부를 이름, "desc": 설명}   마음에 든 것을 내 목소리로 남긴다
  {"do": "talk", "id": 이름, "lines": [[줄 번호, 배역, 말], ...], "takes": 몇 번, "set": {"stability": .4}}   주고받는 말을 한 번에 연기한다. 줄마다 시작과 끝이 같이 온다
  {"do": "drop", "id": 이름}                                      남긴 목소리를 지워 자리를 비운다(열 자리뿐)
  cast 에 "@이름" 이라고 적으면 keep 으로 남긴 목소리를 쓴다
  결과는 voice/eleven/ 아래. 쓴 글자는 voice/eleven/ledger.json 에 쌓인다. 이미 만든 것은 다시 만들지 않는다"""
import base64, json, os, sys, threading, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
LOCK = threading.Lock()
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'eleven'); os.makedirs(OUT, exist_ok=True)
KEY = os.environ.get('ELEVENLABS_API_KEY', '').strip(); API = 'https://api.elevenlabs.io/v1/'; J = json.load(open(os.path.join(HERE, 'eleven.json'), encoding='utf8'))
CAST = json.load(open(os.path.join(HERE, 'eleven_cast.json'), encoding='utf8')) if os.path.exists(os.path.join(HERE, 'eleven_cast.json')) else {}
LED = os.path.join(OUT, 'ledger.json'); led = json.load(open(LED)) if os.path.exists(LED) else []; spent = 0; cap = J.get('cap', 2000); bad = []
def put(name, d): p = os.path.join(OUT, name); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(d) if isinstance(d, bytes) else json.dump(d, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
def call(path, body=None, q=None, need=True):
    if need and not KEY: raise SystemExit('열쇠가 없다. 저장소 비밀에 ELEVENLABS_API_KEY 를 넣을 것')
    u = API + path + ('?' + urllib.parse.urlencode(q, doseq=True) if q else ''); h = {'Content-Type': 'application/json', 'User-Agent': 'game-voice/1'}
    if KEY: h['xi-api-key'] = KEY
    for k in range(5):
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, data=json.dumps(body).encode() if body is not None else None, headers=h), timeout=300); return json.loads(r.read()), {a.lower(): b for a, b in r.headers.items()}
        except urllib.error.HTTPError as e:
            m = e.read().decode('utf8', 'replace')[:600]
            if e.code in (429, 500, 502, 503, 504) and k < 4: print('  다시', e.code, m[:160], flush=True); time.sleep(4 * 2 ** k); continue
            raise RuntimeError(f'{e.code} {m}')
        except (urllib.error.URLError, TimeoutError) as e:
            if k == 4: raise
            print('  다시', e, flush=True); time.sleep(4 * 2 ** k)
def note(what, n, h):
    c = h.get('character-cost') or h.get('x-character-count'); led.append({'t': int(time.time()), 'what': what, 'chars': n, 'cost': int(float(c)) if c else None})
    with LOCK: json.dump(led, open(LED, 'w'), ensure_ascii=False, indent=0)
def room(n, what):      # 보내기 전에 먼저 자리를 잡아 둔다. 여럿이 나란히 보내도 한도를 넘지 않게
    global spent
    with LOCK:
        if spent + n > cap: bad.append(f'{what}: 이번 한도 {cap}자를 넘어서 멈춤'); return False
        spent += n; return True
def voices(t):
    L = []; p = 0
    while True:
        r, _ = call('shared-voices', q={'page_size': 100, 'page': p, **t['q']}, need=False); L += r.get('voices', []); p += 1
        if not r.get('has_more') or p > 12: break
    K = ['voice_id', 'public_owner_id', 'name', 'gender', 'age', 'accent', 'descriptive', 'use_case', 'category', 'language', 'locale', 'description', 'preview_url', 'usage_character_count_1y', 'cloned_by_count', 'rate', 'free_users_allowed', 'notice_period', 'verified_languages']
    put(f"voices_{t['tag']}.json", [{k: v.get(k) for k in K} for v in L]); print(t['tag'], len(L), '개')
def usage(t):
    r, _ = call('user/subscription'); q = {k: r.get(k) for k in ['tier', 'character_count', 'character_limit', 'next_character_count_reset_unix', 'voice_slots_used', 'voice_limit', 'voice_add_edit_counter', 'max_voice_add_edits', 'status']}; put('usage.json', q); print(q)
    M, _ = call('models'); put('models.json', [{k: m.get(k) for k in ['model_id', 'name', 'token_cost_factor', 'model_rates', 'maximum_text_length_per_request', 'max_characters_request_subscribed_user', 'can_do_text_to_speech', 'serves_pro_voices']} for m in M])
def design(t):
    if os.path.exists(os.path.join(OUT, 'design', f"{t['id']}.json")) or not room(len(t['text']), t['id']): return
    r, h = call('text-to-voice/design', {'voice_description': t['desc'], 'model_id': t.get('model', 'eleven_ttv_v4'), 'text': t['text'], **t.get('more', {})}, {'output_format': 'mp3_44100_128'}); note('design ' + t['id'], len(t['text']), h); G = []
    for i, p in enumerate(r['previews']): put(f"design/{t['id']}_{i}.mp3", base64.b64decode(p['audio_base_64'])); G.append({'gid': p['generated_voice_id'], 'sec': p.get('duration_secs')})
    put(f"design/{t['id']}.json", {'desc': t['desc'], 'text': t['text'], 'made': G}); print(t['id'], len(G), '가지')
def remix(t):
    if os.path.exists(os.path.join(OUT, 'design', f"{t['id']}.json")) or not room(len(t['text']), t['id']): return
    r, h = call(f"text-to-voice/{kept(t['of'])}/remix", {'voice_description': t['desc'], 'model_id': t.get('model', 'eleven_ttv_v4'), 'text': t['text'], **t.get('more', {})}, {'output_format': 'mp3_44100_128'}); note('remix ' + t['id'], len(t['text']), h); G = []
    for i, p in enumerate(r['previews']): put(f"design/{t['id']}_{i}.mp3", base64.b64decode(p['audio_base_64'])); G.append({'gid': p['generated_voice_id'], 'sec': p.get('duration_secs')})
    put(f"design/{t['id']}.json", {'of': t['of'], 'desc': t['desc'], 'text': t['text'], 'made': G}); print(t['id'], len(G), '가지')
def keep(t):
    f = f"design/keep_{t['id']}.json"
    if os.path.exists(os.path.join(OUT, f)): return
    r, _ = call('text-to-voice', {'voice_name': t['name'], 'voice_description': t['desc'], 'generated_voice_id': t['gid']}); put(f, {'voice_id': r['voice_id'], 'name': t['name'], 'gid': t['gid']}); print(t['id'], r['voice_id'])
def kept(v): return json.load(open(os.path.join(OUT, 'design', f'keep_{v[1:]}.json')))['voice_id'] if v.startswith('@') else v
def drop(t):
    f = os.path.join(OUT, 'design', f"keep_{t['id']}.json"); v = json.load(open(f))['voice_id']; r = urllib.request.Request(API + 'voices/' + v, method='DELETE', headers={'xi-api-key': KEY, 'User-Agent': 'game-voice/1'}); print('지움', t['id'], urllib.request.urlopen(r, timeout=60).read()[:80]); os.remove(f)
def talk(t):
    L = t['lines']; V = {k: kept(v) for k, v in {**CAST, **t.get('cast', {})}.items()}; n = sum(len(x[2]) for x in L)
    for k in range(t.get('from', 0), t.get('from', 0) + t.get('takes', 1)):
        f = f"talk/{t['id']}_{k}"
        if os.path.exists(os.path.join(OUT, f + '.json')) or not room(n, f): continue
        r, h = call('text-to-dialogue/with-timestamps', {'inputs': [{'text': x[2], 'voice_id': V[x[1]]} for x in L], 'model_id': t.get('model', 'eleven_v4'), 'language_code': 'ko', 'settings': t.get('set', {}), 'seed': t.get('seed', 1950) + k * 7919, **t.get('more', {})}, {'output_format': 'mp3_44100_128'}); note(f, n, h)
        put(f + '.mp3', base64.b64decode(r['audio_base64'])); put(f + '.json', {'lines': L, 'cast': {x[1]: V[x[1]] for x in L}, 'set': t.get('set', {}), 'cost': h.get('character-cost'), 'seg': [[s['dialogue_input_index'], round(s['start_time_seconds'], 3), round(s['end_time_seconds'], 3)] for s in r.get('voice_segments', [])]}); print(f, n, '자', flush=True)
DO = {'voices': voices, 'usage': usage, 'design': design, 'remix': remix, 'keep': keep, 'drop': drop, 'talk': talk}
def run(t):
    try: DO[t['do']](t)
    except Exception as e: bad.append(f"{t.get('do')} {t.get('id') or t.get('tag') or ''}: {e}"); print('안 됨', bad[-1][:400], flush=True)
Q = J['tasks']; k = 0      # 이어진 talk 는 셋씩 나란히, 나머지는 적힌 차례대로
while k < len(Q):
    m = k
    while m < len(Q) and Q[m]['do'] == 'talk': m += 1
    if m > k:
        with ThreadPoolExecutor(J.get('together', 3)) as x: list(x.map(run, Q[k:m]))
        k = m
    else: run(Q[k]); k += 1
put('last.json', {'n': J.get('n'), 'spent': spent, 'bad': bad}); print('이번에 쓴 글자', spent, '안 된 것', len(bad))

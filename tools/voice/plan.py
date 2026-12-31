"""lines.js 의 대사를 목소리 작업(가지 voice-1950 의 voice/plan.json)으로 옮긴다
  python3 plan.py 출력폴더 [번호 …]     번호를 적으면 그 대사만 다시 만든다
한 사람의 대사를 몇 줄씩 묶어서 시키고, 받은 소리는 cut.py 가 말 사이의 빈틈에서 나눈다"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
src = open(os.path.join(ROOT, 'lines.js'), encoding='utf8').read(); T = {k: v.split('|', 1) for k, v in re.findall(r"(\w+): '((?:[^'\\]|\\.)*\|(?:[^'\\]|\\.)*)'", src)}
V = {
 'won2': 'A Korean man in his early thirties, an older brother who teaches people to fly. Low, warm, steady chest voice with a natural rhythm, standard Korean. He sounds like a real person talking to people he looks after: strict, sure of himself, small natural pauses and changes of pitch, never like someone reading aloud.',
 'ho': 'A Korean fighter pilot of about twenty eight. Clear medium low voice, plain and restrained, a little tired, standard Korean. Speaks simply, without performing.',
 'deok': 'A Korean fighter pilot of about twenty seven. Lively, quick, slightly husky medium voice with a smile in it, standard Korean, sounds like a close friend.',
 'choi': 'A Korean air force major in his early forties who briefs pilots. Deep, slightly gravelly, measured voice, plain standard Korean, calm authority, no drama.',
 'tower2': 'A Korean air force ground controller in his mid thirties on the radio. Bright, crisp medium voice, every syllable clearly articulated, standard Korean, quick and professional, sounds alive and alert.',
 'oh': 'A Korean fighter pilot of about twenty four. Earnest, clear, slightly high male voice, standard Korean, disciplined, a little tense.',
 'bomb': 'A Korean fighter bomber pilot of about thirty three. Rough, thick low voice, standard Korean, short of breath from effort.',
 'new1': 'A Korean pilot of nineteen on his first missions. Young, light, slightly thin male voice, standard Korean, nervous but trying to hide it.',
 'new2': 'A Korean pilot of twenty one. Young, sturdy, plain male voice with a dry throat, standard Korean, direct.',
 'new3': 'A Korean pilot of twenty, soft spoken. Young, slightly low and mumbling male voice, standard Korean, slow to panic.' }
WHO = {'H': 'won2', 'S': 'won2', 's': 'won2', 'W': 'ho', 'w': 'ho', 'D': 'deok', 'C': 'choi', 'T': 'tower2', 'O': 'oh', 'B': 'bomb', 'R': 'new1', 'P': 'new2', 'M': 'new3', 'Y': 'new1', 'K': 'new2', 'J': 'new3'}
AIR = 'talking on the radio from a noisy cockpit in flight, voice a little raised, short, '
BASE = {'H': 'an older brother and instructor telling two students how the test works, strict, alive, natural speech, some emphasis', 'S': 'a flight leader telling three young pilots what to do, steady, sure, caring under it, natural speech', 'C': 'briefing pilots around a map table, low and steady, plain, serious', 'W': 'to three young pilots around a map table, quiet and steady, serious', 'D': 'half joking, low, to a friend beside him', 'Y': 'a small dry joke, low', 'w': 'a man telling one person what happened years ago, low, even, plain, unhurried, no sentiment', 's': 'a man telling one person what happened, low, even, plain, unhurried, no sentiment'}
HOW = {
 'p1': AIR + 'urgent warning', 'p2': AIR + 'flat, controlled', 'p3': AIR + 'urgent', 'b16': 'a young student answering his brother, a small dry joke, quiet', 'b15': 'lower, to his younger brother, firm', 'b56': 'quiet, already decided', 'b84': 'lighter, almost smiling', 'b65': 'slow and plain, means every word', 'b75': 'slow and plain, means every word', 'b71': 'plain statement, then a breath',
 'r103': 'calm approval, low', 'r105': 'dry, admitting he lost', 'r110': 'dry', 'r111': 'low, quiet approval', 'r115': 'plain, holding back a smile', 'r116': 'flat', 'r122': 'plain, then stern', 'r124': 'stern, slow, explaining something that matters', 'r125': 'stern, each word clear', 'r117': 'cheerful', 'r119': AIR + 'strained, turning hard', 'r120': 'quick, mischievous', 'r121': 'excited, triumphant', 'r123': 'puzzled, cheerful',
 'r203': AIR + 'low, uneasy', 'r205': AIR + 'quiet', 'r213': AIR + 'excited', 'r216': AIR + 'sharp warning', 'r217': AIR + 'strained, turning hard', 'r218': AIR + 'fast and sure', 'r219': AIR + 'fast, then a shout on the last word', 'r220': AIR + 'relieved, scolding a friend', 'r221': AIR + 'light, laughing under his breath',
 'r303': AIR + 'soft, pleased', 'r311': AIR + 'sharp warning', 'r314': AIR + 'sharp', 'r315': AIR + 'puzzled, low', 'r313': AIR + 'strained',
 'r401': AIR + 'warm, quiet, before dawn', 'r402': AIR + 'warm, quiet', 'r403': AIR + 'warm, quiet', 'r408': AIR + 'desperate', 'r409': AIR + 'relieved', 'r412': AIR + 'defeated', 'r414': AIR + 'shouting', 'r415': AIR + 'shouting a warning', 'r416': AIR + 'shouting, shocked', 'r417': AIR + 'calm, decided', 'r418': AIR + 'calm, sure', 'r419': AIR + 'shouting', 'r420': AIR + 'strained, quiet, matter of fact', 'r421': AIR + 'shouting, then pleading', 'r422': AIR + 'quiet, choked',
 'r502': AIR + 'quiet, final', 'r505': AIR + 'through clenched teeth, steady', 'r506': AIR + 'shouting with joy', 'r510': AIR + 'shouting a warning', 'r511': AIR + 'flat', 'r514': AIR + 'low, to himself',
 'r603': AIR + 'frightened, quick, words clear, no heavy breathing', 'r606': AIR + 'frightened, quick, words clear, no heavy breathing', 'r609': AIR + 'frightened, words still clear', 'r605': AIR + 'relieved, one breath', 'r611': AIR + 'relieved, one breath', 'r608': AIR + 'relieved', 'r613': AIR + 'plain, tired', 'r615': AIR + 'quiet', 'r621': AIR + 'low, flat',
 'r706': AIR + 'frightened, quick, words clear, no heavy breathing', 'r709': AIR + 'frightened, quick, words clear, no heavy breathing', 'r712': AIR + 'frightened, words still clear', 'r708': AIR + 'relieved', 'r719': AIR + 'shouting', 'r720': AIR + 'shouting', 'r722': AIR + 'quiet, tired', 'r724': AIR + 'steady, proud', 'r725': AIR + 'steady', 'r726': AIR + 'steady, soft', 'r723': AIR + 'plain, relieved' }
def how(k):
    if k in HOW: return HOW[k]
    w = T[k][0]
    if k[0] in 'nb': return BASE[w]
    if k[0] == 'p': return BASE['w']
    if w == 'H': return 'talking on the radio while flying, an instructor challenging his younger brother, alive, a little playful, strict'
    return AIR + {'T': 'calm and exact', 'S': 'calm, steady, low', 'W': 'controlled', 'D': 'quick', 'O': 'tense but disciplined'}.get(w, 'tense')
def kind(k): return 'n' if k[0] == 'n' or k in ('p4', 'p5', 'p6') else 'b' if k[0] == 'b' else 'r'
only = set(sys.argv[2:]); G = {}
for k in T:
    if only and k not in only: continue
    G.setdefault((WHO[T[k][0]], kind(k)), []).append(k)
jobs = []; tag = ('_' + str(abs(hash(tuple(sorted(only)))) % 9999)) if only else ''
for (v, d), L in G.items():
    n = 7 if d == 'r' else 5
    for i in range(0, len(L), n): jobs.append({'name': f'{v}_{d}{i // n}{tag}', 'voice': v, 'ids': L[i:i + n], 'lines': [{'text': T[k][1], 'how': how(k)} for k in L[i:i + n]]})
out = sys.argv[1]; os.makedirs(out, exist_ok=True); json.dump({'model': 'gemini-3.8-flash-tts', 'voices': {k: {'lang': 'ko-KR', 'gender': 'male', 'is': s} for k, s in V.items()}, 'jobs': jobs}, open(os.path.join(out, 'plan.json'), 'w'), ensure_ascii=False, indent=1); print(len(T), '줄', len(jobs), '묶음')

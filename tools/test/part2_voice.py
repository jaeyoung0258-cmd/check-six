"""2편의 목소리를 녹음 없이 시험한다. 글자 수만큼 웅얼거리는 가짜 녹음을 일레븐랩스가 주는 모양으로 만들고, 진짜와 같은 길(tools/voice/two_pack.py)로 묶어서 게임에 물린다
  part2_voice.py make [폴더]     가짜 녹음을 만들어 묶고, 그 음성이 든 게임 사본(링크)을 폴더/site 에 둔다. numpy scipy soundfile pyroomacoustics 와 ffmpeg 가 있는 파이썬으로
  part2_voice.py lines          2편의 말을 하나씩 다 내 보고, 음성이 붙는지, 길이가 맞는지, 이어 붙인 것이 비지 않았는지 본다
 그 사이에 serve.py 8130 폴더/site 를 켜 둘 것. 켜 둔 채로 part2_ticks.py 나 part2_walk.py 를 돌리면 목소리가 있는 판을 시험하게 된다"""
import json, os, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.dirname(os.path.dirname(HERE)); sys.path[:0] = [os.path.join(GAME, 'tools', 'voice'), os.path.join(HERE, 'fifty'), HERE]; os.environ.setdefault('CS_OUT', '/tmp/part2/')
import two
R = 24000; PITCH = dict(rak=128, gyu=104, yun=112, mec=118, tra=108, bos=132, ctl=116, ann=122, dj=205, cap=98, sea=136, spk=124)
def speech(L, seed=1):      # [[번호, 배역, 말투까지 붙은 말] …] → 소리, 줄마다의 때, 글자마다의 때
    import re, numpy as np
    g = np.random.default_rng(seed); t = .30; out = []; seg = []; ch, t0, t1 = [], [], []
    for i, (_, c, s) in enumerate(L):
        m = re.match(r'\[[^\]]*\] ', s); k = m.end() if m else 0; loud = bool(re.search('shout|yell|alarm|excit|urgent', s[:k])); a = t; ch += s[:k]; t0 += [t] * k; t1 += [t] * k; f0 = PITCH[c] * (1.35 if loud else 1)
        for j, q in enumerate(s[k:]):
            d = (.112 if loud else .128) * g.uniform(.85, 1.2) if re.match('[가-힣0-9]', q) else {' ': .03, ',': .20}.get(q, .26)
            if re.match('[가-힣0-9]', q):
                n = int(d * R); u = np.arange(n) / R; v = (ord(q) - 0xAC00) // 28 % 21 if q >= '가' else 4; F = (300 + 38 * (v % 11), 850 + 95 * (v * 7 % 17), 2500); f = f0 * (1.08 - .16 * (j + 1) / max(1, len(s) - k)) * (1 + .02 * np.sin(6.283 * 5 * u)); ph = np.cumsum(f) / R; y = np.zeros(n)
                for h in range(1, int(4200 / f0)): y += np.sin(6.2832 * h * ph) * sum(np.exp(-((h * f0 - z) / w) ** 2) for z, w in zip(F, (110, 170, 300))) / h ** .3
                y *= np.sin(np.pi * np.linspace(.06, .97, n)) ** .5; m_ = int(.018 * R); y[:m_] = y[:m_] * .3 + g.normal(size=m_) * .25; out.append((t, y * (.20 if loud else .13)))
            ch.append(q); t0.append(round(t, 3)); t += d; t1.append(round(t, 3))
        seg.append([i, round(a, 3), round(t, 3)]); t += g.uniform(.12, .5)
    x = g.normal(size=int((t + .4) * R)) * .0012
    for a, y in out: p = int(a * R); x[p:p + len(y)] += y
    return x, seg, {'characters': ch, 'character_start_times_seconds': t0, 'character_end_times_seconds': t1}
def one(q):
    import numpy as np, soundfile as sf
    raw, name, n, k = q; L = two.task(name)['lines']; x, seg, al = speech(L, n * 10 + k); f = f'{raw}/{name}_{k}'; sf.write(f + '.wav', np.clip(x, -1, 1), R); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f + '.wav', '-ar', '44100', '-b:a', '128k', f + '.mp3'], check=True); os.remove(f + '.wav'); json.dump({'lines': L, 'seg': seg, 'al': al}, open(f + '.json', 'w', encoding='utf8'), ensure_ascii=False)
def make(d):
    import multiprocessing
    raw = os.path.join(d, 'raw'); site = os.path.join(d, 'site'); os.makedirs(raw, exist_ok=True); pick = {name: [0, 1] if name in ('mig', 'clock_cry') else [0] for name in two.S}      # 두 번 뽑은 것도 하나 섞는다
    with multiprocessing.Pool() as pool: pool.map(one, [(raw, name, n, k) for n, (name, K) in enumerate(pick.items()) for k in K], 1)
    json.dump(pick, open(f'{d}/pick.json', 'w', encoding='utf8'), ensure_ascii=False); subprocess.run([sys.executable, os.path.join(GAME, 'tools', 'voice', 'two_pack.py'), raw, f'{d}/pick.json', f'{d}/out'], check=True)
    subprocess.run(['rm', '-rf', site], check=True); os.makedirs(site + '/war')      # 사본은 링크로만. 음성 꾸러미와 그 표만 가짜로 갈아 끼운다
    for f in os.listdir(GAME):
        if f not in ('.git', 'war', 'voxtwo.js'): os.symlink(os.path.join(GAME, f), os.path.join(site, f))
    for f in os.listdir(GAME + '/war'):
        if f != 'vox': os.symlink(os.path.join(GAME, 'war', f), os.path.join(site, 'war', f))
    os.symlink(f'{d}/out/war/vox', site + '/war/vox'); os.symlink(f'{d}/out/voxtwo.js', site + '/voxtwo.js'); print('사본', site)
SAY = """async L => { const P = ['two', 'clk', 'm101', 'm102', 'm103', 'm104', 'm105', 'm106']; await Promise.all(P.map(k => COMM.load(k))); const lost = P.filter(k => !COMM.S.buf[k]), bad = [], T = [0, 0], far = []; let glued = 0;
  const rms = (b, a, n) => { const X = b.getChannelData(0), k = b.sampleRate, i = a * k | 0, m = Math.min(X.length, i + (n * k | 0)); let s = 0; for (let j = i; j < m; j++) s += X[j] * X[j]; return Math.sqrt(s / Math.max(1, m - i)); };
  for (const [who, s] of L) { COMM.clear(); COMM.say({ who, s }, { keep: 9 }); const q = COMM.S.q.at(-1); if (!q.id) { bad.push(`${who}|${s} 음성이 안 붙음`); continue; } const e = VOXTAB[q.id], b = COMM.S.buf[e[0]], A = [[e[1], e[2]], ...(e[3] || [])]; if (q.id[0] === '~') glued++;
    for (const [a, n] of A) { const v = b ? rms(b, a, n) : 0; if (!(v > .03 && v < .4)) bad.push(`${who}|${s} 크기 ${v.toFixed(3)}`); if (b && a + n > b.duration + .05) bad.push(`${who}|${s} 꾸러미 밖 ${a + n} ${b.duration}`); } const want = COMM.guess(s); T[0] += q.T; T[1] += want; if (q.T > want * 1.45 + .5 || q.T < want * .35) far.push([s, +q.T.toFixed(2), +want.toFixed(2)]); } COMM.clear();
  return { n: L.length, glued, lost, bad, far, T, mem: Object.entries(COMM.S.buf).filter(q => q[0][0] !== '~').map(([k, b]) => [k, +b.duration.toFixed(1), b.sampleRate, +(b.length * 4 / 1e6).toFixed(1)]) }; }"""
def lines():
    from part2 import lab
    L = lab(); L.g.set_default_timeout(400000); L.ready(t=300000); L.ev("() => { wake(); return new Promise(r => { const t = setInterval(() => { if (ac) { clearInterval(t); r(); } }, 50); setTimeout(r, 4000); }); }"); K = [[w, s] for w, c, s, h in two.ALL.values()] + [[k[0], s] for k, v in two.DYN.items() for s in v]; r = L.ev(SAY, K); L.close()
    print('낸 말', r['n'], '이어 붙인 말', r['glued'], '길이 합(음성, 자막 어림)', [round(x) for x in r['T']]); print('꾸러미 [이름, 초, 표본, MB]', *r['mem']); print('못 연 꾸러미', r['lost'], '오류', L.errs[:3]); print('어림과 많이 다른 길이', r['far'][:12], len(r['far'])); print('잘못된 말', r['bad'][:20], len(r['bad'])); return bool(r['bad'] or r['lost'] or L.errs)
if __name__ == '__main__':
    a = sys.argv[1:] or ['lines']
    sys.exit(make(os.path.abspath(a[1] if len(a) > 1 else '/tmp/part2/voice')) if a[0] == 'make' else lines())

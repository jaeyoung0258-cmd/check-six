#!/usr/bin/env python3
"""브라우저에서 바로 닿는 공개 중계(MQTT over WebSocket)를 재 본다. 한 화면에서 두 연결을 열고, 700바이트를 1초에 15번씩 보낸다
  python3 mqtt.py team    여럿이 한 방에 있을 때. 모두가 방 전체에 보내고 모두가 받는다(relay.js와 같은 빠르기). 사람 수를 2, 4, 8로 늘려 가며 빠진 양, 늦는 정도, 끊긴 시간을 본다"""
import json, os, sys
from playwright.sync_api import sync_playwright
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
LIST = [['wss://broker.emqx.io:8084/mqtt'], ['wss://broker.hivemq.com:8884/mqtt'], ['wss://test.mosquitto.org:8081/mqtt'], ['wss://mqtt.eclipseprojects.io:443/mqtt'], ['wss://public.cloud.shiftr.io:443/mqtt', 'public', 'public'], ['wss://broker-cn.emqx.io:8084/mqtt']]
JS = r'''async ([[url, user, pass], N, hz, size]) => {
  const E = new TextEncoder(), str = s => { const b = typeof s === 'string' ? E.encode(s) : s; return [b.length >> 8, b.length & 255, ...b]; }, pack = (h, body) => { const L = []; let n = body.length; do { let d = n % 128; n = n / 128 | 0; if (n) d |= 128; L.push(d); } while (n); return new Uint8Array([h, ...L, ...body]); };
  const open = (id, topic, got) => new Promise((ok, no) => { const w = new WebSocket(url, 'mqtt'); w.binaryType = 'arraybuffer'; let buf = new Uint8Array(0); const t = setTimeout(() => no('늦음'), 9000); w.onerror = () => no('오류'); w.onclose = e => no('닫힘 ' + e.code);
    w.onopen = () => w.send(pack(0x10, [...str('MQTT'), 4, 2 | (user ? 0xc0 : 0), 0, 30, ...str(id), ...(user ? [...str(user), ...str(pass)] : [])]));
    w.onmessage = e => { const q = new Uint8Array(e.data), b = new Uint8Array(buf.length + q.length); b.set(buf); b.set(q, buf.length); buf = b; for (;;) { if (buf.length < 2) return; let i = 1, n = 0, k = 1, d; do { d = buf[i++]; n += (d & 127) * k; k *= 128; } while (d & 128 && i < buf.length); if (buf.length < i + n) return; const h = buf[0] >> 4, m = buf.slice(i, i + n); buf = buf.slice(i + n);
      if (h === 2) { if (m[1]) return no('거절 ' + m[1]); w.send(pack(0x82, [0, 1, ...str(topic), 0])); } else if (h === 9) { clearTimeout(t); ok({ w, put: (to, d) => w.send(pack(0x30, [...str(to), ...E.encode(d)])) }); } else if (h === 3) { const L = m[0] << 8 | m[1]; got(new TextDecoder().decode(m.slice(2 + L))); } } }; });
  const T = 'check-six/t/' + Math.random().toString(36).slice(2), at = {}, R = [], t0 = performance.now(); let A, B; try { [A, B] = await Promise.all([open('cs' + Math.random().toString(36).slice(2, 12), T + '/a', () => {}), open('cs' + Math.random().toString(36).slice(2, 12), T + '/b', d => { const n = d.split('|')[0]; R.push(performance.now() - at[n]); })]); } catch (e) { return { no: String(e) }; }
  const took = Math.round(performance.now() - t0), pad = 'x'.repeat(size); let shut = ''; B.w.onclose = A.w.onclose = e => { shut = 'closed ' + e.code; }; for (let i = 0; i < N; i++) { at[i] = performance.now(); A.put(T + '/b', i + '|' + pad); await new Promise(r => setTimeout(r, 1000 / hz)); } await new Promise(r => setTimeout(r, 2500)); A.w.close(); B.w.close(); R.sort((x, y) => x - y); const q = p => Math.round(R[Math.min(R.length - 1, Math.floor(R.length * p))] ?? -1); return { took, sent: N, got: R.length, min: q(0), mid: q(.5), p95: q(.95), max: q(1), shut };
}'''
# 여럿이 한 방에. 게임과 같이, 보낸 지 gap 이 지난 뒤에만 가장 새 것을 보낸다
TEAM = r'''async ([url, N, gap, size, sec]) => {
  const E = new TextEncoder(), D = new TextDecoder(), now = () => performance.now(), str = s => { const b = E.encode(s); return [b.length >> 8, b.length & 255, ...b]; }, pack = (h, body) => { const L = []; let n = body.length; do { let d = n % 128; n = n / 128 | 0; if (n) d |= 128; L.push(d); } while (n); return new Uint8Array([h, ...L, ...body]); };
  const T = 'check-six/t/' + Math.random().toString(36).slice(2) + '/all', rows = [], shut = [], W = [], sent = [];
  const open = i => new Promise((ok, no) => { const w = new WebSocket(url, 'mqtt'); w.binaryType = 'arraybuffer'; let buf = new Uint8Array(0); const t = setTimeout(() => no('늦음'), 9000); w.onerror = () => no('오류'); w.onclose = e => { shut.push([i, e.code]); no('닫힘 ' + e.code); };
    w.onopen = () => w.send(pack(0x10, [...str('MQTT'), 4, 2, 0, 30, ...str('cs' + Math.random().toString(36).slice(2, 12))]));
    w.onmessage = e => { const q = new Uint8Array(e.data), b = new Uint8Array(buf.length + q.length); b.set(buf); b.set(q, buf.length); buf = b; for (;;) { if (buf.length < 2) return; let j = 1, n = 0, k = 1, d; do { d = buf[j++]; n += (d & 127) * k; k *= 128; } while (d & 128 && j < buf.length); if (buf.length < j + n) return; const h = buf[0] >> 4, m = buf.slice(j, j + n); buf = buf.slice(j + n);
      if (h === 2) { if (m[1]) return no('거절 ' + m[1]); w.send(pack(0x82, [0, 1, ...str(T), 0])); } else if (h === 9) { clearTimeout(t); ok(w); } else if (h === 3) { const [from, no_, at] = D.decode(m.slice(2 + (m[0] << 8 | m[1]))).split('|'); if (+from !== i) rows.push([i, +from, +no_, now() - at, now()]); } } }; });
  const t0 = now(); try { for (let i = 0; i < N; i++) W.push(await open(i)); } catch (e) { return { no: String(e), at: W.length }; } const took = Math.round(now() - t0), pad = 'x'.repeat(size), t1 = now();
  await Promise.all(W.map(async (w, i) => { let n = 0; await new Promise(r => setTimeout(r, gap * i / N)); while (now() - t1 < sec * 1000) { if (w.readyState === 1) w.send(pack(0x30, [...str(T), ...E.encode(`${i}|${n++}|${now()}|${pad}`)])); await new Promise(r => setTimeout(r, gap)); } sent[i] = n; })); await new Promise(r => setTimeout(r, 2500)); W.forEach(w => { w.onclose = null; w.close(); });
  const want = sent.reduce((a, n) => a + n * (N - 1), 0), late = rows.map(q => q[3]).sort((a, b) => a - b), gaps = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (i !== j) { const L = rows.filter(q => q[0] === i && q[1] === j).map(q => q[4]); let p = t1; for (const t of [...L, t1 + sec * 1000]) { if (t > p) gaps.push(t - p); p = Math.max(p, t); } } gaps.sort((a, b) => a - b); const at = (L, p) => Math.round(L[Math.min(L.length - 1, L.length * p | 0)] ?? -1);
  return { took, sent: sent.reduce((a, b) => a + b, 0), got: +(rows.length / want).toFixed(3), late: [at(late, .5), at(late, .95), at(late, 1)], gap: [at(gaps, .5), at(gaps, .95), at(gaps, .99), at(gaps, 1)], over1s: gaps.filter(g => g > 1000).length, streams: N * (N - 1), shut };
}'''
if __name__ == '__main__' and sys.argv[1:] == ['team']:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, headless=True); g = b.new_page(); g.goto('https://jaeyoung0258-cmd.github.io/check-six/icon/32.png')
        for url, gap in (('wss://broker.emqx.io:8084/mqtt', 125), ('wss://broker.hivemq.com:8884/mqtt', 70)):
            for n in (2, 4, 8):
                try: r = g.evaluate(TEAM, [url, n, gap, 600, 20])
                except Exception as e: r = {'error': str(e)[:160]}
                print('TEAM', url, f'{n}명 {gap}ms마다', json.dumps(r, ensure_ascii=False), flush=True)
        b.close()
elif __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, headless=True); g = b.new_page(); g.goto('https://jaeyoung0258-cmd.github.io/check-six/icon/32.png')
        for L in LIST:
            for hz, n in ((15, 150), (30, 600)):
                try: r = g.evaluate(JS, [L, n, hz, 700])
                except Exception as e: r = {'error': str(e)[:160]}
                print('MQTT', L[0], hz, json.dumps(r, ensure_ascii=False), flush=True)
        b.close()

#!/usr/bin/env python3
"""브라우저에서 바로 닿는 공개 중계(MQTT over WebSocket)를 재 본다. 한 화면에서 두 연결을 열고, 700바이트를 1초에 15번씩 보낸다"""
import json, os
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
if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, headless=True); g = b.new_page(); g.goto('https://jaeyoung0258-cmd.github.io/check-six/icon/32.png')
        for L in LIST:
            for hz, n in ((15, 150), (30, 600)):
                try: r = g.evaluate(JS, [L, n, hz, 700])
                except Exception as e: r = {'error': str(e)[:160]}
                print('MQTT', L[0], hz, json.dumps(r, ensure_ascii=False), flush=True)
        b.close()

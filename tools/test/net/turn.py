#!/usr/bin/env python3
"""중계 서버(TURN)가 살아 있는지 본다. 한 컴퓨터 안에서 두 연결을 중계 서버로만 잇고, 0.03초마다 100번 주고받는다
  python3 tools/test/net/turn.py
"""
import json, os
from playwright.sync_api import sync_playwright
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
S = lambda secret: secret      # 시간제 비밀번호를 만드는 서버는 HMAC 으로 따로 계산한다
LIST = {
    'peerjs eu udp': [{'urls': 'turn:eu-0.turn.peerjs.com:3478', 'username': 'peerjs', 'credential': 'peerjsp'}],
    'peerjs us udp': [{'urls': 'turn:us-0.turn.peerjs.com:3478', 'username': 'peerjs', 'credential': 'peerjsp'}],
    'peerjs eu tcp': [{'urls': 'turn:eu-0.turn.peerjs.com:3478?transport=tcp', 'username': 'peerjs', 'credential': 'peerjsp'}],
    'peerjs us tcp': [{'urls': 'turn:us-0.turn.peerjs.com:3478?transport=tcp', 'username': 'peerjs', 'credential': 'peerjsp'}],
    'openrelay 80': [{'urls': 'turn:openrelay.metered.ca:80', 'username': 'openrelayproject', 'credential': 'openrelayproject'}],
    'openrelay 443': [{'urls': 'turn:openrelay.metered.ca:443', 'username': 'openrelayproject', 'credential': 'openrelayproject'}],
    'openrelay 443 tcp': [{'urls': 'turn:openrelay.metered.ca:443?transport=tcp', 'username': 'openrelayproject', 'credential': 'openrelayproject'}],
    'openrelay turns': [{'urls': 'turns:openrelay.metered.ca:443?transport=tcp', 'username': 'openrelayproject', 'credential': 'openrelayproject'}],
    'openrelay static 80': 'turn:staticauth.openrelay.metered.ca:80',
    'openrelay static 443': 'turn:staticauth.openrelay.metered.ca:443',
    'openrelay static 443 tcp': 'turn:staticauth.openrelay.metered.ca:443?transport=tcp',
    'openrelay static turns': 'turns:staticauth.openrelay.metered.ca:443?transport=tcp',
    'freestun udp': [{'urls': 'turn:freestun.net:3478', 'username': 'free', 'credential': 'free'}],
    'freestun tls': [{'urls': 'turns:freestun.net:5350', 'username': 'free', 'credential': 'free'}],
}
JS = r'''async ([ice, ms]) => {
  if (typeof ice === 'string') { const u = String(Math.floor(Date.now() / 1000) + 86400), k = await crypto.subtle.importKey('raw', new TextEncoder().encode('openrelayprojectsecret'), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']), s = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(u)); ice = [{ urls: ice, username: u, credential: btoa(String.fromCharCode(...new Uint8Array(s))) }]; }
  const cfg = { iceServers: ice, iceTransportPolicy: 'relay' }, a = new RTCPeerConnection(cfg), b = new RTCPeerConnection(cfg), t0 = performance.now(), C = [], E = [];
  a.onicecandidate = e => { if (e.candidate && e.candidate.candidate) { C.push(e.candidate.candidate.split(' ').slice(2, 8).join(' ')); b.addIceCandidate(e.candidate).catch(() => {}); } }; b.onicecandidate = e => { if (e.candidate && e.candidate.candidate) a.addIceCandidate(e.candidate).catch(() => {}); };
  a.onicecandidateerror = e => E.push(`${e.errorCode} ${e.errorText}`.slice(0, 60));
  const ch = a.createDataChannel('x', { ordered: false, maxRetransmits: 0 }); b.ondatachannel = e => { const c = e.channel; c.onmessage = m => c.send(m.data); };
  await a.setLocalDescription(await a.createOffer()); await b.setRemoteDescription(a.localDescription); await b.setLocalDescription(await b.createAnswer()); await a.setRemoteDescription(b.localDescription);
  const open = await Promise.race([new Promise(r => { ch.onopen = () => r(true); }), new Promise(r => setTimeout(() => r(false), ms))]), took = Math.round(performance.now() - t0), R = [];
  if (open) { const pad = 'x'.repeat(420), at = {}; ch.onmessage = m => { const n = m.data.split('|')[0]; R.push(performance.now() - at[n]); }; for (let i = 0; i < 100; i++) { at[i] = performance.now(); ch.send(i + '|' + pad); await new Promise(r => setTimeout(r, 33)); } await new Promise(r => setTimeout(r, 1500)); }
  a.close(); b.close(); R.sort((x, y) => x - y); return { open, took, cand: [...new Set(C)].slice(0, 3), err: [...new Set(E)].slice(0, 3), back: R.length, mid: Math.round(R[R.length >> 1] || 0), p95: Math.round(R[Math.floor(R.length * .95)] || 0) };
}'''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, headless=True); g = b.new_page(); g.goto('https://jaeyoung0258-cmd.github.io/check-six/icon/32.png')
    print('IP', g.evaluate("fetch('https://api.ipify.org').then(r => r.text()).catch(e => String(e))"))
    for name, ice in LIST.items():
        try: r = g.evaluate(JS, [ice, 12000])
        except Exception as e: r = {'error': str(e)[:160]}
        print(f'{name:<26}', 'OK ' if r.get('open') else 'NO ', json.dumps(r, ensure_ascii=False), flush=True)
    b.close()

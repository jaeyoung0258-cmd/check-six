'use strict';
/* ==================================================================
   中継。端末どうしを直接つなげない時(ふたりとも携帯の回線など)に、だれでも使える公開の伝言板(MQTT、ふつうの https と同じ道)を通して届ける
   部屋の番号から鍵を作り、中身は閉じて送る(AES-GCM)。番号を知らない人には、読むことも紛れ込むこともできない
   伝言板は2つ。両方につないでおき、両方へ送る。先に届いた方を使うので、片方がつかえても途切れない。1秒に送ってよい数が決まっているので、伝言板ごとに間(gap)を空ける
   RELAY.enter(番号, 自分の呼び名, 届いた時) → { up() 使えるか, all(物) 部屋の全員へ, to(相手, 物), feed(宛先, 番号, 版, 作る(全部か)) 続けて送る様子。間が空いた伝言板にだけ、いちばん新しい物を。版が変わった時と0.6秒ごとは全部、ほかは動く所だけ, poke() 線が生きているか確かめる, kick() 切れた線をつなぎ直す, leave() }
   window.__p2p.relay = false で使わない。.lines で伝言板を替えられる(tools/test/net)
   ================================================================== */
const RELAY = (() => {
const O = typeof window === 'undefined' ? {} : window.__p2p || {}, on = typeof window !== 'undefined' && 'WebSocket' in window && !!window.crypto?.subtle && O.relay !== false, LINES = O.lines || [['wss://broker.emqx.io:8084/mqtt', 125], ['wss://broker.hivemq.com:8884/mqtt', 70]];
const E = new TextEncoder(), D = new TextDecoder(), now = () => performance.now(), str = s => { const b = E.encode(s); return [b.length >> 8, b.length & 255, ...b]; }, hash = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', E.encode(s)));
/* 1つの包み。h 種類、body 中身(バイト) */
const pack = (h, ...body) => { let n = body.reduce((s, b) => s + b.length, 0); const L = []; do { L.push(n % 128 | (n > 127 ? 128 : 0)); n = n / 128 | 0; } while (n); const u = new Uint8Array(1 + L.length + body.reduce((s, b) => s + b.length, 0)); u[0] = h; u.set(L, 1); let at = 1 + L.length; for (const b of body) { u.set(b, at); at += b.length; } return u; };
function enter(code, uid, heard) {
  const S = LINES.map(([url, gap]) => ({ url, gap, w: null, up: false, tries: 0, timer: 0, rtt: 0, said: -1e9, last: 0, ver: -1, whole: -1e9, heard: 0, asked: 0, wait: 0 })); let dead = false, key = null, room = '', beat = 0;
  const kick = q => { clearTimeout(q.timer); try { q.w?.close(); } catch {} q.w = null; q.up = false; dial(q); };
  function dial(q) {
    if (dead || !key || q.w) return; let w, buf = new Uint8Array(0); try { w = q.w = new WebSocket(q.url, 'mqtt'); } catch { return again(q); } w.binaryType = 'arraybuffer'; q.heard = q.asked = now(); const slow = setTimeout(() => { if (q.w === w && !q.up) w.close(); }, 9000);
    w.onopen = () => w.send(pack(0x10, str('MQTT'), [4, 2, 0, 40], str(`cs${uid}${Math.random().toString(36).slice(2, 8)}`)));
    w.onclose = w.onerror = () => { clearTimeout(slow); if (q.w !== w) return; q.w = null; q.up = false; again(q); };
    w.onmessage = e => { q.heard = now(); const m = new Uint8Array(e.data), b = new Uint8Array(buf.length + m.length); b.set(buf); b.set(m, buf.length); buf = b; for (;;) {
      let i = 1, n = 0, k = 1, d = 128; while (d & 128) { if (i >= buf.length) return; d = buf[i++]; n += (d & 127) * k; k *= 128; } if (buf.length < i + n) return; const h = buf[0] >> 4, B = buf.slice(i, i + n); buf = buf.slice(i + n);
      if (h === 2) { if (B[1]) return w.close(); w.send(pack(0x82, [0, 1], str(`${room}/all`), [0], str(`${room}/${uid}`), [0])); } else if (h === 9) { q.up = true; q.tries = 0; } else if (h === 3) read(q, B.slice(2 + (B[0] << 8 | B[1]))); } };
  }
  const again = q => { clearTimeout(q.timer); if (!dead) q.timer = setTimeout(() => dial(q), Math.min(15000, 900 * 2 ** q.tries++)); };
  /* 閉じて送り、開けて読む。開かない物は、よその人の物なので捨てる */
  async function put(L, to, d) { if (!key || !L.length) return; const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, E.encode(JSON.stringify(d)))); for (const q of L) if (q.up && q.w?.readyState === 1 && q.w.bufferedAmount < 40000) try { q.w.send(pack(0x30, str(`${room}/${to}`), iv, c)); } catch {} }
  async function read(q, b) { let d; try { d = JSON.parse(D.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12)))); } catch { return; } if (dead || !d || typeof d !== 'object' || typeof d.u !== 'string' || !/^\w{1,24}$/.test(d.u)) return;      // u は、返事の宛先(topic)にもなる。だれでも入れる部屋では知らない人も送って来るので、字と数字だけを通す
    if (d.u === uid) { if (d.t) q.rtt = now() - d.t; return; } heard(d); }
  const live = () => S.filter(q => q.up);
  /* つながって見えるのに何も届かない線を見つける。9秒ごとに呼びかけ(PING)、7秒返事が無ければつなぎ直す。相手の声が途切れた時(poke)は、すぐ呼びかけて2.5秒だけ待つ */
  const ping = (q, wait) => { q.asked = now(); q.wait = wait; try { q.w.send(new Uint8Array([0xc0, 0])); } catch {} };
  const alive = () => { const t = now(); for (const q of live()) if (q.heard < q.asked) { if (t - q.asked > q.wait) { q.tries = 0; kick(q); } } else if (t - q.asked > 9000) ping(q, 7000); };
  (async () => { const h = await hash(`check-six ${code}`), k = await hash(`check-six key ${code}`); room = 'check-six/' + Array.from(h.slice(0, 9), v => v.toString(16).padStart(2, '0')).join(''); key = await crypto.subtle.importKey('raw', k.slice(0, 16), 'AES-GCM', false, ['encrypt', 'decrypt']); S.forEach(dial); beat = setInterval(alive, 500); })().catch(e => console.warn('relay', e));
  return { up: () => S.some(q => q.up), all: d => put(live(), 'all', { ...d, u: uid, t: now() }), to: (u, d) => put(live(), u, d),
    feed(u, n, v, f) { const t = now(); for (const q of live()) if (q.last !== n && t - q.said > q.gap) { const big = q.ver !== v || t - q.whole > 600; q.last = n; q.said = t; if (big) { q.ver = v; q.whole = t; } put([q], u, f(big)); } },
    poke() { for (const q of live()) if (q.heard < q.asked) q.wait = Math.min(q.wait, 2500); else ping(q, 2500); },
    kick: () => { for (const q of S) if (!q.up || q.w?.readyState !== 1) { q.tries = 0; kick(q); } }, info: () => S.map(q => ({ url: q.url, up: q.up, rtt: Math.round(q.rtt) })), leave() { dead = true; clearInterval(beat); for (const q of S) { clearTimeout(q.timer); const w = q.w; q.w = null; q.up = false; setTimeout(() => { try { w?.close(); } catch {} }, 300); } } };
}
return { on, enter };
})();

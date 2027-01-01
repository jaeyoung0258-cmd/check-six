/* 소리의 크기를 재는 마이크(hear.py). 들어온 것마다 50ms 씩의 크기(RMS)와 꼭대기를, 그때의 시각과 함께 보낸다. 기계가 바쁘면 시각이 건너뛰니, 몇 번째인지로 때를 세지 말 것 */
registerProcessor('tap', class extends AudioWorkletProcessor {
  constructor() { super(); this.n = 0; this.N = Math.round(sampleRate / 20); this.a = []; this.q = []; }
  process(I) {
    const m = I[0][0]?.length || 128; I.forEach((c, k) => { const x = c[0], q = this.a[k] ??= [0, 0]; if (x) for (const v of x) { q[0] += v * v; const w = Math.abs(v); if (w > q[1]) q[1] = w; } });
    if ((this.n += m) >= this.N) { this.q.push([+currentTime.toFixed(3), ...this.a.map(q => [+Math.sqrt(q[0] / this.n).toFixed(6), +q[1].toFixed(4)])]); this.a = []; this.n = 0; if (this.q.length >= 20) { this.port.postMessage(this.q); this.q = []; } } return true;
  }
});

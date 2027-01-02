'use strict';
/* ==================================================================
   2편(1970年代)の任務8。1976年 8月 19日の昼、서해의 높은 하늘。B-52 세 대를 선 끝까지 데려다준다
   ================================================================== */
const RULE7 = (() => {
const { wait, till, put, from, far, dirOf, form, head } = WAR, { hush, film, show, ease, live, lull, SAFE, TOUGH } = TOUR2, D2 = PI / 180, ss = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1));
const ID = 'aug76', AZ = 2, F0 = dirOf(AZ), R0 = cross(F0, UP), ALT = 5200, VB = 211;
REALM.WHERE[ID] = { land: 'bng', sea: 'bng_apr', lit: 'spr75', sun: [204, 58], snow: 0, exp: .92, veil: .6, wx: 'clear', cloud: { base: 1500, amp: 760, deep: -400, thick: .045, gap: [14000, -30000, 14000, 30000, 9000] }, unit: .05 };
/* 조종하지 않는 기체라서、값의 표에 없는 추력과 양력을 더한다(siren.js 와 같다) */
Object.assign(AIRCRAFT.b52, { T: 220, lapse: .8, fM: [[0, 1], [.6, .9], [.9, .95]], CL: [[0, 1.3], [.8, .8]], CD0: .018, K: .05, wave: [.84, .95, .05], buf: [.8, .6], nMax: 2.5 });
/* 길 위의 자리。s 백령도까지 남은 거리(m) */
const END = [-4200, 0, 1500], lane = (s, d = 0, y = 0) => [END[0] - F0[0] * s + R0[0] * d, ALT + y, END[2] - F0[2] * s + R0[2] * d];
const SAY = {};
const X = {}, V3 = WAR.S, say = (id, o) => TOUR2.say(SAY[id] || id, o);
const SPOT = [[0, 0, 0], [-360, -260, 30], [-360, 260, 30]];      // 셋의 자리(앞, 오른쪽, 위)
const N8 = {
  me: 'f4d', foe: 'mig19s', types: ['mig21'], realm: ID, vox: INTERCOM.packs, reins: 6.5, free: false, nodive: true,
  cast(w) { kitNow.b52 ||= heavyKit('b52'); kits.b52 = Promise.resolve(kitNow.b52); w.lead = WAR.join(w, 'f4d', 0, { guard: SAFE }); w.b = SPOT.map(() => WAR.join(w, 'b52', 0, { guard: SAFE })); w.a = [w.foe, WAR.join(w, 'mig19s', 1)]; },
  parts: [function* (w, P) {
    const me = w.me; w.free_ = tidy; P.cruise = 240;
    w.b.forEach((o, i) => { const [x, z, y] = SPOT[i]; put(o, lane(50000 - x, z, y), F0, VB); o.rail = head(F0, VB, { g: 2, p: .5 }); VAPOR.on(o, 'b52'); VAPOR.lay(o, 9500); showPlane(o.slot, o, 0, true); });
    put(me, lane(51500, 40, 150), F0, VB + 10); put(w.lead, lane(51300, 130, 170), F0, VB + 10); w.lead.rail = head(F0, VB + 8); VAPOR.on(w.lead, 'f4'); VAPOR.lay(w.lead, 2500); VAPOR.on(me, 'f4'); VAPOR.lay(me, 2500);
    w.a.forEach((o, i) => { put(o, lane(51150, i ? 262 : 0, i ? 20 : -5), F0, VB + 12); o.rail = head(F0, VB + 10); });
    setFoe(w, w.a[0], 1); show(w); moveCamera(0, true); post.cut(); V3.black = 0; P.paint = () => { VAPOR.step(); VAPOR.draw(); };
    while (true) yield;
  }]
};
function tidy() { VAPOR.off(); }
/* 다 만들 때까지는 공개판의 목록에 안 나온다(주소에 test 를 붙이면 나온다) */
if (!window.SITE || /[?&]test(?=[=&#]|$)/.test(location.search)) TOUR2.add(108, { at: ['임무 8', '1976년 8월, 서해', '규정집 7조'], text: {}, line: [{ fly: N8 }] });
return { N8, X, SAY };
})();

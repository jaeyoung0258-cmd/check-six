'use strict';
const SCENE = (() => {
const S = { on: false };
function first() { Object.assign(prefs, { me: 'p51', foe: 'mig15', hour: 'morn52', view: 'out' }); return ['p51', 'mig15']; }
function open() {
  const w = newFight({ me: 'p51', foe: 'mig15', us: 1, them: 1, skill: 'vet', start: 'front', alt: 2000, arms: false, seed: 52, at: [-6000, -2000] });
  w.play = { view: {}, off: () => false, step() {}, mind: (w, o) => ({ L: UP, fire: false, thr: .7 }), ride() {}, count() {} }; w.limit = 9e9; begin(w); S.on = true;
}
return { S, first, open, hud() {}, cam: () => false, keys: () => keys(), pace: () => 1, event: () => false, after() {}, pause(on) { paused = on; }, mood: () => 'off', mayChase: () => true };
})();

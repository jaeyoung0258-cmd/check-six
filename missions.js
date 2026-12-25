'use strict';
/* ==================================================================
   任務の数値。文章は画面の側にある。決まりごとの意味は team.js の終わりの説明にある
   at: 場所の番号(game.js の PLACES)。0 から 2 は海の上、3 は陸に近い
   us / them: 機数  skill: 相手と僚機の腕  start: 始まりの形  alt: 高度 m  hour: 時間帯  arms: ミサイルの有無
   ward の位置は自分から見た m、head は自分の針路からの角度、V は m/s。foes は相手の番号ごとのずれ
   soft: [味方, 相手] が弾を受けた時の傷の大きさ(1 が元のまま)。tough: 大きな機体の傷の小ささ
   釣り合いは tools/duty.js の模擬飛行で合わせてある
   ================================================================== */
const DUTIES = {
  suwon: { me: 'p51', foe: 'yak9p', us: 4, them: 4, skill: 'rookie', start: 'front', alt: 900, hour: 'noon', arms: false, at: 3,
    duty: { kind: 'guard', T: 110, hunters: 3, nerve: 6, ward: { type: 'c54', n: 1, ahead: -700, up: -150, right: 250, head: 100, V: 78, climb: 3, top: 700, tough: 2.4 } } },
  yalu: { me: 'p51', foe: 'mig15', us: 2, them: 2, skill: 'vet', start: 'front', alt: 2000, hour: 'late', arms: false, at: 3,
    duty: { kind: 'hold', T: 110, slash: 1300, soft: [1.4, .7], foes: { 1: { V: 275, far: 1200 }, 2: { V: 275, far: 2200, right: 400 } } } },
  namsi: { me: 'f86', foe: 'mig15', us: 4, them: 4, skill: 'vet', start: 'front', alt: 6700, hour: 'noon', arms: false, at: 3,
    duty: { kind: 'guard', T: 150, hunters: 4, nerve: 3, ward: { type: 'b29', n: 3, ahead: -1300, up: -250, right: 200, head: 0, V: 103, tough: .55 }, foes: { 3: { far: 8000, up: 700, right: 1500, late: 1 }, 4: { far: 8000, up: 700, right: 1500, late: 1 } } } },
  taehwa: { me: 'f86', foe: 'mig15', us: 2, them: 2, skill: 'vet', start: 'front', alt: 2900, hour: 'late', arms: false, at: 1,
    duty: { kind: 'stop', T: 140, soft: [.7, 1.2], ward: { type: 'tu2', n: 3, ahead: 3400, up: -450, right: -300, head: 35, V: 108, tough: .7 }, foes: { 1: { far: 9500, up: 900, late: 1, skill: 'rookie' }, 2: { far: 9500, up: 900, late: 1, skill: 'rookie' } } } },
  alley: { me: 'f86', foe: 'mig15', us: 2, them: 4, skill: 'vet', start: 'front', alt: 9000, hour: 'noon', arms: false, at: 3,
    duty: { kind: 'clear', T: 280, deck: 5500, soft: [.5, 3.6] } },
  rb47: { me: 'f86', foe: 'mig17', us: 2, them: 2, skill: 'vet', start: 'front', alt: 6200, hour: 'noon', arms: false, at: 1,
    duty: { kind: 'guard', T: 110, hunters: 2, nerve: 3.5, soft: [1, 1.2], ward: { type: 'rb47', n: 1, ahead: 700, up: -250, right: -300, head: 100, V: 185, tough: 1.8 } } },
  panmunjom: { me: 'f5e', foe: 'mig21', us: 4, them: 4, skill: 'vet', start: 'front', alt: 7200, hour: 'noon', arms: true, at: 3,
    duty: { kind: 'guard', T: 130, hunters: 4, nerve: 2.5, deck: 4500, mates: 'rookie', soft: [1, 1.8], ward: { type: 'b52', n: 1, ahead: 500, up: -300, right: -300, head: 105, V: 180, tough: 3.7 } } },
  westsea: { me: 'f4e', foe: 'mig21', us: 2, them: 2, skill: 'vet', start: 'front', alt: 1100, hour: 'late', arms: true, at: 1,
    duty: { kind: 'guard', T: 110, hunters: 2, nerve: 1.5, soft: [1, 1.2], ward: { type: 'mig19', n: 1, ahead: 2200, up: -350, right: -200, head: 180, V: 175, tough: 1.9 } } },
  tu16: { me: 'f4e', foe: 'mig21', us: 2, them: 1, skill: 'vet', start: 'front', alt: 6400, hour: 'late', arms: true, at: 1,
    duty: { kind: 'shadow', T: 160, need: 12, ward: { type: 'tu16', n: 1, ahead: 3300, up: 160, right: 700, head: 14, V: 188 } } },
  eastsea: { me: 'f16c', foe: 'mig29', us: 2, them: 4, skill: 'vet', start: 'front', alt: 8200, hour: 'dusk', arms: true, at: 1,
    duty: { kind: 'guard', T: 140, hunters: 4, nerve: 2, deck: 5500, mates: 'rookie', soft: [.55, 2.6], ward: { type: 'rc135', n: 1, ahead: 500, up: -250, right: -300, head: 105, V: 185, tough: 4.6 }, foes: { 3: { type: 'mig23', far: 14000, up: 600, right: -1500, late: 1 }, 4: { type: 'mig23', far: 14000, up: 600, right: -1500, late: 1 } } } },
  goksan: { me: 'f15k', foe: 'mig29', us: 2, them: 4, skill: 'vet', start: 'front', alt: 5200, hour: 'late', arms: true, at: 3,
    duty: { kind: 'stop', T: 170, msl: 1, soft: [.35, 2.6], ward: { type: 'il28', n: 3, ahead: 5200, up: -600, right: -500, head: 50, V: 165, tough: 1.05 }, foes: { 1: { far: 9000, up: 600, late: 1, skill: 'rookie' }, 2: { far: 9000, up: 600, late: 1, skill: 'rookie' }, 3: { type: 'mig23', far: 13000, up: 300, late: 1, skill: 'rookie' }, 4: { type: 'mig23', far: 13000, up: 300, late: 1, skill: 'rookie' } } } }
};
for (const [id, D] of Object.entries(DUTIES)) D.duty.id = id;
/* 任務 id の試合の条件。newFight にそのまま渡せる形にする */
const dutyFight = (id, more) => { const D = DUTIES[id]; return { me: D.me, foe: D.foe, us: D.us, them: D.them, skill: D.skill, start: D.start, alt: D.alt, arms: D.arms, duty: D.duty, ...more }; };

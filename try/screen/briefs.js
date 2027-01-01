'use strict';
/* ==================================================================
   任務の文章。数字の設定は missions.js、ここは読む物だけ
   real: 記録に残っていること(出典は src)、task: 今回の任務、game: 記録と違う所、tip: 助言
   extra: 余分の目標。[文, 果たしたかを見る関数]
   ================================================================== */
const noneLost = w => w.us.every(o => o.alive), wardHurt = w => w.wards.reduce((m, o) => Math.max(m, o.alive ? 100 - o.hp : 100), 0), mineDown = w => w.kills.filter(k => k.of.team && k.tag === 'me' && k.how !== 'crash').length;
const BRIEF = {
  suwon: {
    date: $t('briefs_1'), place: $t('briefs_2'), name: $t('briefs_3'), short: $t('briefs_4'),
    real: $t('briefs_5'),
    task: $t('briefs_6'),
    game: $t('briefs_7'),
    tip: $t('briefs_8'), src: $t('briefs_9'),
    extra: [[$t('briefs_10'), noneLost], [$t('briefs_11'), w => wardHurt(w) <= 40]]
  },
  tongyeong: {
    date: $t('briefs_12'), place: $t('briefs_13'), name: $t('briefs_14'), short: $t('briefs_15'),
    real: $t('briefs_16'),
    task: $t('briefs_17'),
    game: $t('briefs_18'),
    tip: $t('briefs_19'), src: $t('briefs_20'),
    extra: [[$t('briefs_10'), noneLost], [$t('briefs_21'), w => w.wards.every(o => !o.alive)]]
  },
  yalu: {
    date: $t('briefs_22'), place: $t('briefs_23'), name: $t('briefs_24'), short: $t('briefs_25'),
    real: $t('briefs_26'),
    task: $t('briefs_27'),
    game: $t('briefs_28'),
    tip: $t('briefs_29'), src: $t('briefs_30'),
    extra: [[$t('briefs_10'), noneLost], [$t('briefs_31'), w => w.kills.some(k => k.of.team && k.how !== 'crash')]]
  },
  namsi: {
    date: $t('briefs_32'), place: $t('briefs_33'), name: $t('briefs_34'), short: $t('briefs_35'),
    real: $t('briefs_36'),
    task: $t('briefs_37'),
    game: $t('briefs_38'),
    tip: $t('briefs_39'), src: 'HistoryNet, The Korean War Educator',
    extra: [[$t('briefs_10'), noneLost], [$t('briefs_40'), w => w.wards.filter(o => o.alive).length >= 2]]
  },
  taehwa: {
    date: $t('briefs_41'), place: $t('briefs_42'), name: $t('briefs_43'), short: $t('briefs_44'),
    real: $t('briefs_45'),
    task: $t('briefs_46'),
    game: $t('briefs_47'),
    tip: $t('briefs_48'), src: $t('briefs_49'),
    extra: [[$t('briefs_10'), noneLost], [$t('briefs_50'), w => w.kills.some(k => k.of.team && !k.of.ward && k.how !== 'crash')]]
  },
  sungho: {
    date: $t('briefs_51'), place: $t('briefs_52'), name: $t('briefs_53'), short: $t('briefs_54'),
    real: $t('briefs_55'),
    task: $t('briefs_56'),
    game: $t('briefs_57'),
    tip: $t('briefs_58'), src: $t('briefs_59'),
    extra: [[$t('briefs_10'), noneLost], [$t('briefs_60'), w => struck(w) >= 3]]
  },
  alley: {
    date: $t('briefs_61'), place: $t('briefs_62'), name: $t('briefs_62'), short: $t('briefs_63'),
    real: $t('briefs_64'),
    task: $t('briefs_65'),
    game: $t('briefs_66'),
    tip: $t('briefs_67'), src: $t('briefs_68'),
    extra: [[$t('briefs_10'), noneLost], [$t('briefs_69'), w => mineDown(w) >= 2]]
  },
  rb47: {
    date: $t('briefs_70'), place: $t('briefs_71'), name: $t('briefs_72'), short: $t('briefs_73'),
    real: $t('briefs_74'),
    task: $t('briefs_75'),
    game: $t('briefs_76'),
    tip: $t('briefs_77'), src: $t('briefs_78'),
    extra: [[$t('briefs_10'), noneLost], [$t('briefs_79'), w => wardHurt(w) <= 50]]
  },
  panmunjom: {
    date: $t('briefs_80'), place: $t('briefs_81'), name: $t('briefs_82'), short: $t('briefs_35'),
    real: $t('briefs_83'),
    task: $t('briefs_84'),
    game: $t('briefs_85'),
    tip: $t('briefs_86'), src: $t('briefs_87'),
    extra: [[$t('briefs_10'), noneLost], [$t('briefs_88'), w => wardHurt(w) <= 60]]
  },
  westsea: {
    date: $t('briefs_89'), place: $t('briefs_90'), name: $t('briefs_91'), short: $t('briefs_92'),
    real: $t('briefs_93'),
    task: $t('briefs_94'),
    game: $t('briefs_95'),
    tip: $t('briefs_96'), src: $t('briefs_97'),
    extra: [[$t('briefs_10'), noneLost], [$t('briefs_98'), w => wardHurt(w) <= 40]]
  },
  tu16: {
    date: $t('briefs_99'), place: $t('briefs_100'), name: $t('briefs_101'), short: $t('briefs_102'),
    real: $t('briefs_103'),
    task: $t('briefs_104'),
    game: $t('briefs_105'),
    tip: $t('briefs_106'), src: $t('briefs_107'),
    extra: [[$t('briefs_108'), w => w.t <= 90], [$t('briefs_109'), w => w.duty.near <= 15]]
  },
  banjam: {
    date: $t('briefs_110'), place: $t('briefs_111'), name: $t('briefs_112'), short: $t('briefs_113'),
    real: $t('briefs_114'),
    task: $t('briefs_115'),
    game: $t('briefs_116'),
    tip: $t('briefs_117'), src: $t('briefs_118'),
    extra: [[$t('briefs_10'), noneLost], [$t('briefs_119'), w => w.t <= 100]]
  },
  eastsea: {
    date: $t('briefs_120'), place: $t('briefs_71'), name: $t('briefs_121'), short: $t('briefs_73'),
    real: $t('briefs_122'),
    task: $t('briefs_123'),
    game: $t('briefs_124'),
    tip: $t('briefs_125'), src: $t('briefs_126'),
    extra: [[$t('briefs_10'), noneLost], [$t('briefs_127'), w => wardHurt(w) <= 60]]
  },
  goksan: {
    date: $t('briefs_128'), place: $t('briefs_129'), name: $t('briefs_130'), short: $t('briefs_44'),
    real: $t('briefs_131'),
    task: $t('briefs_132'),
    game: $t('briefs_133'),
    tip: $t('briefs_134'), src: $t('briefs_135'),
    extra: [[$t('briefs_10'), noneLost], [$t('briefs_108'), w => w.t <= 90]]
  },
  kongbang: {
    date: $t('briefs_136'), place: $t('briefs_90'), name: $t('briefs_137'), short: $t('briefs_138'),
    real: $t('briefs_139'),
    task: $t('briefs_140'),
    game: $t('briefs_141'),
    tip: $t('briefs_142'), src: $t('briefs_143'),
    extra: [[$t('briefs_10'), noneLost], [$t('briefs_144'), w => w.wards.every(o => !o.alive)]]
  }
};
const dutyYear = id => +/\d{4}/.exec(BRIEF[id].date)[0];      // 日付の書き方は言語で変わるので、年だけを取り出す

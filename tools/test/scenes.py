"""試験で使う、場面へ飛ぶための小道具"""
SETUP = r'''window.FF = s => { const n = Math.round(s * 60); for (let i = 0; i < n; i++) advance(1 / 60); };
window.GO = async (q = {}) => { Object.assign(prefs, { hour: 'late', ...q.prefs }); goPage('free'); for (const k of ['me', 'foe', 'size', 'skill', 'start', 'alt', 'arms']) if (q[k] !== undefined) prefs[k] = q[k]; await Promise.all([board('me', prefs.me), board('foe', prefs.foe)]); start(); view.open = 0; };
window.RUN = async (era = 0, more) => { RUNLOG.runs = Math.max(RUNLOG.runs, more?.runs ?? 9); goPage('cover'); await startRun(era); };
0'''
STORE = {'dogfight-run': {'best': 18430, 'no': 11, 'era': 2, 'kills': 47, 'runs': 9, 'juke': 1, 'dive': 1, 'learn': {k: 1 for k in ['aim', 'fire', 'chase', 'thr', 'climb', 'boom', 'look', 'shake', 'swap', 'order', 'msl', 'turn', 'burst', 'dry']}, 'moves': 9}}

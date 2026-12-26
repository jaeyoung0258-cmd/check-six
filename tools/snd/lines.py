"""無線の台詞。韓国空軍も戦闘中の交信は英語の略語(brevity code)なので、味方の声はすべて英語にしてある。画面の字は韓国語のまま。
言葉の意味は、米軍の共通略語集(ATP 1-02.1 / AFTTP 3-2.5)に合わせた: splash 撃墜、fox two 赤外線誘導弾、in 降下攻撃に入る、cleared hot 投下と発射を許可、shack 直撃
敵のエース(v_ace)は、北の操縦士なので韓国語、혼초はロシア語のまま。ここには無く、前の録音をそのまま使う
(鍵, 言葉, 速さ, 高さ)。速さと高さは 1 が元のまま"""
NUM = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
TYPES = {'yak9p': 'Yak', 'il10': 'Ilyushin', 'mig15': 'Mig fifteen', 'mig17': 'Mig seventeen', 'mig19s': 'Mig nineteen', 'su7': 'Sukhoi seven', 'a5': 'Fantan', 'mig21': 'Mig twenty-one', 'mig23': 'Mig twenty-three', 'mig29': 'Mig twenty-nine', 'su25': 'Frogfoot'}
CTL = [
    ('n1', 'Single bandit,', 1.12, 1), ('n2', 'Two bandits,', 1.12, 1), ('n3', 'Three bandits,', 1.12, 1), ('n4', 'Four bandits,', 1.12, 1),
    *[(f'c{i + 1}', f'{w} o\'clock.', 1.12, 1) for i, w in enumerate(NUM)],
    ('d1', 'Single', 1.05, 1), ('d2', 'Two', 1.0, 1), ('d3', 'Three', 1.0, 1), ('d4', 'Four', 1.0, 1),
    *[(f's_{k}', f'{w},', 1.12, 1) for k, w in TYPES.items()], *[(f't_{k}', f'{w}s,' if w != 'Frogfoot' else 'Frogfoots,', 1.12, 1) for k, w in TYPES.items()],
    ('front', 'on the nose.', 1.12, 1), ('high', 'high, diving in.', 1.12, 1), ('low', 'low, on the deck.', 1.12, 1), ('up', 'high.', 1.05, 1), ('under', 'low.', 1.05, 1),
    ('behind', 'Break! Break! Behind you!', 1.28, 1.05), ('six', 'Check six!', 1.12, 1.05), ('more', 'New bandits inbound,', 1.15, 1), ('last', 'One left.', 1.08, 1), ('clear', 'Picture clean.', 1.05, 1),
    ('next', 'Next group inbound. Stand by.', 1.15, 1), ('ace', 'Heads up. Enemy ace inbound.', 1.15, 1.01), ('acedown', 'Ace down! Ace down!', 1.15, 1.04), ('change', 'Your new bird is ready.', 1.1, 1), ('ride', 'Pick your aircraft.', 1.1, 1), ('join', 'Your wingman is joining up.', 1.12, 1),
    ('hurt', "You're hit! You're trailing smoke!", 1.24, 1.04), ('record', "That's a new record. Outstanding.", 1.12, 1), ('down', 'Lead is down. I say again, lead is down.', 1.2, 1.01), ('home', 'R T B. Good work up there.', 1.12, 1),
    ('go', 'Cleared to engage.', 1.1, 1), ('hot', "You're cleared hot.", 1.08, 1), ('ok', 'Mission complete.', 1.05, 1), ('fail', 'Abort! Abort! Come on home.', 1.15, 1), ('msl', 'Missile! Missile! Break!', 1.26, 1.06),
    ('kill', 'Splash one.', 1.08, 1), ('killb', 'Good kill. Good kill.', 1.12, 1), ('killc', "Bandit's down.", 1.08, 1), ('kill2', 'Splash two!', 1.08, 1.02), ('kill3', 'Splash three!', 1.08, 1.03), ('kill4', 'Splash four!', 1.08, 1.04), ('kill5', "Splash five! You're an ace!", 1.14, 1.05), ('kill9', 'Another one down! Keep going!', 1.18, 1.05),
    ('good', 'Good hit. Target destroyed.', 1.14, 1), ('good2', 'Good effect on target.', 1.12, 1), ('shack', 'Shack! Direct hit!', 1.12, 1.03), ('light', 'Flares are out. Target in sight.', 1.14, 1)]
def wing(n): return [
    ('engage', f'{n} is engaged.', 1.14, 1), ('help', f'{n} is defensive! Need help!', 1.26, 1.05), ('help2', "He's on my six! Get him off me!", 1.30, 1.06), ('safe', f"{n} is clear. Thanks, lead.", 1.16, 1), ('sixL', 'Lead, break left! Break left!', 1.28, 1.05), ('sixR', 'Lead, break right! Break right!', 1.28, 1.05),
    ('nice', 'Good kill, lead!', 1.14, 1.02), ('nice2', 'Nice shooting, lead!', 1.16, 1.02), ('got', f'{n}, splash one!', 1.14, 1.03), ('got2', 'Got him! Got him!', 1.18, 1.05), ('hit', f"{n} is hit!", 1.18, 1.05), ('fire', "I'm on fire! Punching out!", 1.28, 1.07), ('lost', "We lost one! He's going down!", 1.24, 1.04),
    ('cover', f'{n} has you covered.', 1.14, 1), ('same', f'{n}, same target. Tally.', 1.16, 1), ('free', f'{n}, weapons free.', 1.12, 1), ('in', f'{n} is breaking in.', 1.16, 1.01), ('side', f'{n} is extending.', 1.14, 1), ('behind', "He's on you. I'm going for his six.", 1.24, 1.02), ('drag', "I'll drag him wide.", 1.16, 1.01),
    ('round', 'Coming around on his six.', 1.18, 1.01), ('wide', f'{n} is going wide.', 1.14, 1), ('run', "He's chasing me. Extending.", 1.22, 1.03), ('cut', 'Cutting across.', 1.10, 1.01), ('enter', 'Sliding in behind him.', 1.16, 1), ('fox', f'{n}, fox two!', 1.14, 1.03), ('join', f"{n} is on your wing.", 1.12, 1), ('face', "He's on my nose.", 1.14, 1.01),
    ('bait', "He's on me. I'll drag him.", 1.20, 1.02), ('hold', 'Still dragging him.', 1.14, 1.01), ('turned', "He's switched to me!", 1.20, 1.04), ('back', f'{n} is turning back in.', 1.16, 1), ('flak', 'Triple A! Triple A! Keep moving!', 1.28, 1.05), ('hotin', f"{n} is in hot.", 1.14, 1.01), ('boom', "Good hits! It's burning!", 1.20, 1.03), ('bomb', 'Bombs away.', 1.10, 1.01)]
ME = [('me_cover', 'Cover me.', 1.10, 1), ('me_mine', 'Hit my target.', 1.10, 1), ('me_free', 'Weapons free.', 1.10, 1), ('me_cross', 'Cross turn! Now!', 1.20, 1.03), ('me_split', 'Split! Split!', 1.16, 1.04), ('me_sand', 'Sandwich him!', 1.14, 1.03), ('me_brack', 'Bracket him!', 1.14, 1.02), ('me_drag', 'Drag him!', 1.14, 1.03),
      ('me_fox', 'Fox two!', 1.10, 1.03), ('me_coming', "Hang on, I'm coming!", 1.24, 1.04), ('me_eject', 'Eject! Eject! Eject!', 1.26, 1.07), ('me_guns', 'Guns, guns, guns!', 1.22, 1.03), ('me_in', "Lead is in hot.", 1.14, 1.01), ('me_rkt', 'Rockets away.', 1.12, 1.01), ('me_bomb', 'Bombs away.', 1.10, 1.01)]
WARD = [('ward_help', "We're under attack! We need help, now!", 1.28, 1.05), ('ward_thanks', 'Thanks, fighters. We owe you one.', 1.16, 1), ('ward_down', "We're going down! We're going down!", 1.28, 1.07)]
# 新しい機体の操縦席の声。無線ではないので、雑音も送信の音も付けない
JET = [('jet_pull', 'Pull up! Pull up!', 1.18, 1.02), ('jet_warn', 'Warning. Warning.', 1.16, 1.02), ('jet_cf', 'Chaff, flare.', 1.14, 1.02), ('jet_out', 'Out.', 1.0, 1.02), ('jet_overg', 'Over G. Over G.', 1.18, 1.02)]
# 声。いくつかの声を混ぜて、似た声が並ばないようにする
VOICES = {'v_ctl': ({'am_onyx': .45, 'am_michael': .55}, .99, 1), 'v_w2': ({'am_michael': 1}, 1.02, .97), 'v_w3': ({'am_fenrir': 1}, 1.0, .88), 'v_w4': ({'am_puck': 1}, 1.0, .86), 'me': ({'am_eric': .5, 'am_fenrir': .5}, 1.0, .94), 'ward': ({'bm_george': .4, 'am_onyx': .6}, .97, 1), 'jet': ({'af_sarah': .6, 'af_kore': .4}, 1.0, .95)}      # 混ぜ方、声の高さ、話す速さ
FILES = {'v_ctl': [('v_ctl', CTL)], 'v_w2': [('v_w2', wing('Two'))], 'v_w3': [('v_w3', wing('Three'))], 'v_w4': [('v_w4', wing('Four'))], 'v_me': [('me', ME), ('ward', WARD), ('jet', JET)]}

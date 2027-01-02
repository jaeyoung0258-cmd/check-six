'use strict';
/* ==================================================================
   1950年代の編の英語。声は韓国語のままで、字幕と画面の文だけを替える。LANG が ko でない時だけ読む(index.html)
     who    話す人の名前(lines.js の WHO)
     say    字幕。番号は lines.js と同じ
     text   画面の文。鍵は元の韓国語で、画面に出す所の $k(words.js)が引く。数は # と書く(順を替えるなら #1 #2)
            同じ韓国語でも出る所で訳が違う物は、'row:신참' のように所の名を頭に付けた鍵を足す
     gloss  絵に描いてある韓国語(칠판、편지)の読み。画の名 → [[出る秒, 消える秒, 文, 絵の中の横, 縦] …]
   字幕は声の長さの間しか出ない。1秒に20字、1行に62字までに収める。足りない鍵と長すぎる行は tools/test/fifty/tongue.js が見つける
   人の名には、つなぎ(-)を入れない。その時代の地名は、英語の戦史で通る名で書く(안둥 Antung、청천강 Chongchon、흥남 Hungnam、금강산 Mount Kumgang)
   ================================================================== */
window.FIFTY_WORDS = {
who: { H: 'Brother', W: 'Wonho', D: 'Deoksu', C: 'Maj. Choi', T: 'Control', O: 'Oh Gitaek', B: 'Strike', S: 'Wonseop', R: 'Ri Gilnam', P: 'Pak Chunil', M: 'Choe Manbok', Y: 'Yoon Jaegeun', K: 'Kang Munsik', J: 'Cho Byeonggil' },

say: {
/* ---------- 여는 장면 ---------- */
p1: 'Captain! Behind you! The red nose!', p2: 'I see him.', p3: 'Right! Break right!',
p4: 'I’d break right, and he’d already be there.', p5: 'Left, same thing.', p6: 'He knew every move I was going to make.',

/* ---------- 1번. 1944년 4월, 대구 ---------- */
n11: 'Daegu, 1944. The Japanese Army had a flying school there. I was a student.', n12: 'The instructor was my brother.',
b11: 'Last exam. Fail it, and you’ll be washing rags for the mechanics.', b12: 'You’re up against me. Three rounds. Take two and you pass.', b13: 'No live rounds. There’s a camera where the guns were. Hold me in the circle for three seconds and the round is yours.', b14: 'The loser rocks his wings twice. That’s how you say you’re beaten.', b15: 'Ham Wonho. No favors because you’re my brother.', b16: 'I never asked for any, sir.',
r101: 'Round one. Get on my tail.', r102: 'Don’t rush it. Get behind me first. Behind me.', r103: 'That’s it. Stay with me. Hold it.', r104: 'You lost me. Come around again.', r105: 'You got me. This round’s yours.', r106: 'Too slow. This one’s mine.',
r107: 'Round two. My turn behind you.', r108: 'Break early and I’ll just follow. Wait till I’m about to shoot.', r109: 'There! That’s it!', r110: 'Too early! I’m still on you!', r111: 'Not bad.', r112: 'I overshot! Shoot me now!', r113: 'Got you. This round’s mine.', r114: 'Round three. Let’s finish this.', r115: 'That’s two. You pass.', r116: 'That’s two for me. You failed.',
r117: 'He passed! Hey, move over! My turn!', r118: 'Shim Deoksu, you’re up.', r119: 'Damn it, why can’t I shake you!', r120: 'Then how about this!', r121: 'Ha! I’m on your tail! Shooting!', r122: 'All right, you beat me. But that thing you just did? Don’t ever do it again.', r123: 'Why not? I won, didn’t I?', r124: 'Kill your speed and you fool one man. But if there’s a second one behind him, you’re dead.', r125: 'Never give up your speed. Both of you, learn it.',
n13: 'He wrote it on the blackboard, in big letters.', n14: 'Next March, he was sent to Manchuria.', n15: 'The war ended in August. He didn’t come home.', n16: 'The Americans and the Soviets drew a line at the 38th parallel. Our house was three kilometers north of it.',

/* ---------- 2번. 1950년 6월, 7월 ---------- */
n21: 'In the fall of ’49, Deoksu and I joined the Air Force.', n22: 'The form had a space for my brother. I wrote, no word from him.', n23: 'In the spring Mother wrote. A welcome visitor had come at New Year’s.', n24: 'Who it was, she couldn’t put in a letter.',
b21: 'Word is, the North is massing troops right up against the 38th.', b22: 'Follow the coast up from Gangneung. See for yourself if it’s true.', b23: 'Our planes have no guns. Whatever happens, do not cross the 38th.',
r201: 'On your left.', r202: 'Hey, look at that dust. It’s all over the road.', r203: 'Tanks. And trucks, all the way back.', r204: 'Where the hell are they all going?', r205: 'See that roof? That’s my house.', r206: 'That’s the 38th! Turn! Turn!', r207: 'Don’t cross it! I said don’t cross! Follow me!', r208: 'Let’s go back. We report what we saw.',
n25: 'We reported all of it. The very next day, at dawn, the war started.',
b24: 'Ten of our pilots went to Japan and came back with ten Mustangs. The first fighters we’ve ever had.', b25: 'No time to practice. We fly today.', b26: 'A ferry landing on the Nakdong. Refugees are waiting for the boats.', b27: 'Three Ilyushins are coming to hit it. Two Yaks up top for cover.', b28: 'Ilyushins first. If they reach the ferry, everyone there dies.', b29: 'Hey, I’ve got your back. Don’t worry.',
r211: 'Down there! Three, along the river! Ilyushins!', r212: 'They’re almost at the ferry! Hurry!', r213: 'One down!', r214: 'Two! One left!', r215: 'That’s all of them! The ferry’s safe!', r216: 'Yaks! Wonho, behind you!', r217: 'Damn it, I can’t shake him!', r218: 'Don’t break! Go straight! I’m killing my speed!', r219: 'He shot past! Fire! Fire!', r220: 'My brother told you never to do that.', r221: 'We’re alive, aren’t we?', r222: 'They’re pulling back. Come on home.', r223: 'Hey, your first kill! Hang on to that film!', r224: 'The ferry’s been hit. You’re too late.', r225: 'I see them! Going for the leader!', r226: 'What? Hey, Deoksu!',

/* ---------- 3번. 1951년 12월 20일, 동해안 ---------- */
n31: 'In the winter of ’51 we were at Gangneung. My home was on our side of the line now.',
b31: 'Thirty fishing boats are out off Sokcho.', b32: 'Three Ilyushins are coming down to hit them, with four Yaks.', b33: 'Stop them short of the boats.', b34: 'One more thing. That red-nosed MiG. Since last month he’s been coming down alone.', b35: 'A Mustang can’t take a MiG. If you meet him, don’t fight. Run south.',
r301: 'Hey, there’s your house. Smoke from the chimney.', r302: 'Let’s say hello. Rock your wings.', r303: 'Ah. She came out.', r304: 'Seven ahead! The low ones are Ilyushins!', r305: 'They’re almost at the boats! Hurry!', r306: 'I got one!', r307: 'That’s all the Ilyushins! The boats are safe!', r308: 'Yaks are still here! Watch your tail!', r309: 'They’re all leaving. Well done.', r310: 'Wait, one more from the north! He’s fast! Really fast!', r311: 'Red nose! Wonho, behind you! Behind you!', r312: 'Don’t fight him! Run south! Quick!', r313: 'Damn, he’s already there!', r314: 'He’s back on you! Break!', r315: 'Why isn’t he shooting? Is he out of ammo?', r316: 'He’s pulling past. Look beside you.', r317: 'What’s he doing? Rocking his wings over the village?', r318: 'Red nose is heading back north. Everyone, come home.', r319: 'They’re hitting the boats! You’re too late!', r320: 'I see them! Ilyushins first!', r321: 'I don’t know. Keep your eyes on him.', r322: 'That’s my house down there.',
n32: 'We flew over the house, and Mother was already out in the yard.', n33: 'But she wasn’t looking at me. She was watching the sky to the north.', n34: 'Deoksu drew that MiG on the blackboard.',

/* ---------- 4번. 1952년 1월 12일, 승호리 ---------- */
b41: 'Seunghori, east of Pyongyang. There’s a railway bridge on the river.', b42: 'Every shell for the front goes over it. The Americans hit it five hundred times, and the damn thing is still standing.', b43: 'So now it’s our turn.', b44: 'Four go in with bombs. You four stay up top and cover them.', b45: 'Lose them and we lose the bridge. Get the enemy off their tails.', b46: 'And that red nose. He’s been seen around there.', b47: 'Hope he just flies off again today.',
r401: 'There’s a light in the window. Your mother must be up already.', r402: 'She’s always up before dawn.', r403: 'In fall you can see the persimmons from here.', r404: 'Past the mountains. It’s their side from here.', r405: 'There’s the bridge! Watch the flak!', r406: 'Strike flight going in! Cover us up there!', r407: 'Four Yaks! Going for the strike flight!', r408: 'He’s on my tail! Get him off me! Quick!', r409: 'He’s gone! Thanks!', r410: 'Damn it, missed!', r411: 'Missed again!', r412: 'That’s all our bombs. The damn bridge didn’t even shake.', r413: 'Enough! Everyone out! We’re going home!', r414: 'MiGs! MiGs, coming down from above!',
r431: 'Wonho! Red nose behind you!', r432: 'I see him! Trying to shake him!', r433: 'Break harder! He’s still on you!', r458: 'Harder! Harder!', r434: 'He’s firing! The bastard’s really firing!', r435: 'Deoksu! Get behind me!', r436: 'I’m coming! Keep going straight!', r437: 'Are you crazy? That’ll get me killed!', r438: 'Trust me, floor it! Don’t slow down!', r439: 'Where are you going? Get out of the way!', r440: 'Like hell I will!', r441: 'Deoksu!',
r442: 'Engine’s gone! Stick’s dead too!', r443: 'Bail out! Now!', r444: 'The canopy won’t open!', r445: 'Kick it! Break it and get out!', r446: 'It’s no good.', r447: 'Wonho. Watch your tail. He’s still out there.', r448: 'Deoksu.', r449: 'Answer me.', r450: 'Shim Deoksu! Answer me!', r456: 'Captain.', r451: 'Everyone. Turn south.', r457: 'We’re going home.',
r423: 'We’ve lost too many of the strike flight! We can’t do this!', r452: 'Got it! We’ll cover you!', r453: 'Get them off! Don’t let one through!', r454: 'Coming! Hang on!', r455: 'Stay together! Close up!',
n41: 'Eight went out. All but Deoksu came back.', n42: 'In the film log, only Deoksu’s line was blank.', n43: 'I wiped his name off the board. The persimmon he drew, I left alone.',

/* ---------- 5번. 1952년 1월 15일, 승호리 ---------- */
b51: 'Three days ago we dropped from too high. No wonder they all missed.', b52: 'Today we dive from four thousand feet and drop at fifteen hundred.', b53: 'That’s right where the flak wants you. But stay any higher and you won’t cut that bridge.', b54: 'We get one shot at this. Captain Ham, you lead.', b55: 'Red nose will be there too.', b56: 'The bridge first, sir. Then he’s mine.',
r501: 'Your left side’s open. Want me to fill it?', r502: 'Leave it.', r503: 'Diving. Stay right behind me.', r504: 'Flak! Flak!', r505: 'A little more. Just a little more!', r506: 'A hit! The bridge is going down!', r507: 'We cut it! Everyone into the clouds! Go!', r508: 'Missed! I’m going in!', r509: 'It’s down! I got it!', r510: 'Captain, behind you! It’s him! Red nose!', r511: 'I see him. You go on ahead.', r512: 'All right, follow me. Into the gorge.', r513: 'Every turn I make, he’s already there.', r514: 'Deoksu, let me borrow your trick.', r515: 'Alone, sir?', r516: 'I said go!',
n51: 'Before I hit him, that MiG rocked its wings. Twice.', n52: 'In Daegu, that meant you’d lost.', n53: 'On the board I wrote: one MiG. Nothing else.',

/* ---------- 6번. 1951년 12월 20일, 안둥 ---------- */
n61: 'Wonho. It’s me, your brother.', n62: 'The Soviets took me prisoner in Manchuria. It was winter of ’48 before I got to Hungnam.', n63: 'By then our house was in the North. Flying was all I knew how to do. So I flew again, on this side.', n64: 'I had no idea what had become of you.',
b61: 'Eight Sabres are headed for the Chongchon. There’s four of us.', b62: 'You’ve had two months in the MiG. Don’t try to win.', b63: 'If one gets behind you, call me. I’ll come.', b64: 'Never give up your speed. Just remember that.', b65: 'Four go out, four come back.',
r601: 'High right! Eight! Eight of them!', r602: 'I see them. Stay close to me.', r603: 'He’s behind me! Comrade Commander!', r604: 'Get out now, Gilnam! Keep your speed up!', r605: 'He’s off me! I’m alive!', r606: 'Comrade Commander! One on me too!', r607: 'Chunil, left! Break left! I’m coming!', r608: 'He’s gone! Thank you!', r609: 'I can’t shake him! Comrade Commander!', r610: 'Almost there, Manbok! Hang on!', r611: 'I made it. Thought I was dead.', r612: 'Now it’s my turn.', r613: 'I’m out of ammo. You go on back.', r614: 'Aren’t you coming, Comrade Commander?', r615: 'I’ve got a stop to make.', r616: 'Too late. Damn it.', r621: 'Four Mustangs. And me without a single round.',
n65: 'Home was one mountain away. I went by every time I flew.', n66: 'But the one in front, I knew that turn. I’m the one who taught it, in Daegu.', n67: 'Mother was out in the yard.', n68: 'Then on January 12, at Seunghori, I met those Mustangs again. This time I had ammo.', n69: 'One of them cut right in. He took it instead.', n70: 'Three days later I was chasing that Mustang again.', n71: 'He killed his speed, just like that. Deoksu’s old trick, from Daegu.', n72: 'If it wasn’t Deoksu, it was you.',

/* ---------- 7번. 1953년 7월 27일, 강릉 ---------- */
n73: 'In May Mother wrote. The plane with the red nose hadn’t come since winter.', n74: 'Every time, she said, it rocked its wings over our roof.', n75: 'I ran the film from January 15 again.', n76: 'Just what my brother did when he lost.', n77: 'My brother was in that MiG.',
b71: 'Ten o’clock tonight, the war’s over.', b72: 'Till then, we fight. Four Yaks and four MiGs are coming down by Mount Kumgang.', b73: 'Don’t try to win. If one gets behind you, call me. I’ll come.', b74: 'Never give up your speed. If you have to, check behind you first.', b75: 'Four go out, four come back.',
r701: 'Is that your house, Captain?', r702: 'It is. Let’s rock our wings.', r703: 'Four Yaks! Dead ahead!', r704: 'Stay close! Nobody chases alone!', r705: 'MiGs up high! Four of them!', r706: 'He’s on my tail! Captain!', r707: 'I’m coming, Jaegeun! Hold on!', r708: 'He’s gone! Thank you, sir!', r709: 'Captain! One on me too!', r710: 'Munsik, keep your speed up! I’m coming!', r711: 'I made it. Thank you, sir!', r712: 'I can’t shake him! I can’t!', r713: 'Almost there, Byeonggil! Hang on!', r714: 'Hey, he’s gone! He’s gone!', r715: 'Behind you, Captain! There’s one left!', r716: 'All three behind me?', r717: 'Yes, sir! All here!', r718: 'I’ll kill my speed. When he shoots past, all three fire!', r719: 'There he is! Firing!', r720: 'Hit! He’s smoking!', r721: 'Do we go after him?', r722: 'Let him be. Let him go home.', r723: 'Us too. Sound off, one by one.', r724: 'Yoon Jaegeun, here!', r725: 'Kang Munsik, here!', r726: 'Cho Byeonggil, right here, sir.', r727: 'Too late. Damn it.',
n78: 'Four went out. All four came back.',

/* ---------- 8번. 1955년 10월, 동해 ---------- */
b81: 'Four MiGs are coming down the East Sea. We told them to turn back. No answer.', b82: 'Four Sabres, we go stop them. Don’t fire first. If they shoot, then shoot.', b83: 'We fly jets now too. High or fast, we can match them.', b84: 'We’ll come back over my house. The persimmons must be ripe.', b85: 'Your house again, sir?',
r801: 'Contrails to the north! Four of them!', r802: 'Hold your fire. Let’s look them over.', r803: 'Firing! They’re firing!', r804: 'Stay close! Keep your height!', r805: 'One down!', r806: 'Two left!', r807: 'Last one’s diving away!', r808: 'I’ll get him.', r809: 'He’s down. Form up.', r810: 'Let’s go home.',

/* ---------- 어느 싸움에서나 ---------- */
g01: 'Yes! That’s one!', g01_b: 'There you go! Got one!', g01_c: 'One down!', g02: 'He’s hit! Going down!', g02_b: 'He’s smoking! He’s done!', g03: 'He’s on you! Break!', g03_b: 'Wonho! One behind you!', g03_c: 'He’s behind you! Break!', g04: 'Still on you! Break harder!', g04_b: 'He’s still there! Harder!', g05: 'That did it! He overshot!', g05_b: 'He’s past! Right in front of you!', g06: 'I got one!', g06_b: 'Got one here too!', g07: 'Now! Fire! Fire!', g07_b: 'He’s in front! Fire!', g08: 'Hey, you hit? You all right?', g08_b: 'Wonho! Can you fly?',
g11: 'He’s going down!', g11_b: 'He’s hit! He’s falling!', g12: 'Kill! That’s a kill!', g12_b: 'I got one too!', g13: 'Captain, behind you! Break!', g13_b: 'One behind you, Captain!', g14: 'He’s past you! In front!', g14_b: 'He overshot!', g15: 'Right in front! Fire!', g15_b: 'Now, sir! Fire!', g16: 'You’re hit, Captain! Are you all right?', g16_b: 'Captain! Are you hit?',
g21: 'Hit! He’s going down!', g21_b: 'One’s down!', g22: 'Got him! I got him!', g22_b: 'Yes! I got one!', g23: 'Captain! Behind you!', g23_b: 'He’s on your tail! Hurry!', g24: 'He overshot!', g24_b: 'He’s past! Right in front!', g24_c: 'There! In front of you!', g25: 'One behind you, sir! Break!', g25_b: 'Captain, your tail! Break, quick!', g26: 'He’s still on you! Captain!', g26_b: 'Not yet! Harder, harder!', g27: 'He went past! He’s in front!', g27_b: 'He shot right past you!', g28: 'Now! Fire, sir!', g28_b: 'In front of you! Fire!', g29: 'You’re hit, Captain! You okay?', g29_b: 'Captain! Can you still fly?',
g35: 'I’m out! You take him!', g35_b: 'I’m out of ammo! Get him for me!', g31: 'I’m hit! Still flying!', g31_b: 'I’m hit! I can manage!', g32: 'Hit again! I’m fine, keep going!', g33: 'I’m hit! Forget me, you get out first!', g34: 'Hit again! Never mind me, go!'
},

text: {
/* ---------- 첫 화면과 멈춤 ---------- */
'1950년대 편': 'The 1950s', '이어하기': 'Continue', '처음부터': 'Start over', '시작': 'Start', '임무 #개': '# missions', '깬 임무 다시 하기': 'Replay a mission', '깬 임무': 'Missions flown', '돌아가기': 'Back', '표지': 'Title',
'화면을 눌러 시작': 'Tap to start', '계속하기': 'Resume', '다시 하기': 'Restart', '표지로': 'Title', '마지막 장면부터': 'From the last scene', '골짜기부터': 'From the gorge', '음악': 'Music', '효과음': 'Effects', '목소리': 'Voices', '작게': 'down', '크게': 'up', '불러오는 중': 'Loading', '넘기기': 'Skip', '건너뛰기': 'Skip',
'실제 사건에서 때와 곳을 가져온 픽션입니다.': 'A work of fiction, set in real places during real events.', '8년 전': 'Eight years earlier',

/* ---------- 임무의 이름, 때와 곳 ---------- */
'임무 #': 'Mission #', '졸업 시험': 'Final Exam', '38선 정찰': 'Up to the 38th', '낙동강 나루': 'The Nakdong Ferry', '속초 앞바다': 'Off Sokcho', '승호리 철교': 'The Bridge at Seunghori', '다시 승호리': 'Back to Seunghori', '청천강': 'The Chongchon River', '마지막 날': 'The Last Day', '동해': 'The East Sea',
'1944년 4월, 대구': 'Daegu, April 1944', '1950년 6월 24일, 강릉': 'Gangneung, June 24, 1950', '1950년 7월, 대구': 'Daegu, July 1950', '1950년 여름': 'Summer 1950', '1951년 12월 20일, 강릉': 'Gangneung, December 20, 1951', '1951년 12월, 강릉': 'Gangneung, December 1951', '1952년 1월 12일 새벽, 강릉': 'Gangneung, January 12, 1952, before dawn', '1952년 1월 12일, 강릉': 'Gangneung, January 12, 1952', '1952년 1월 12일': 'January 12, 1952', '1952년 1월 15일 아침': 'Morning, January 15, 1952', '1952년 1월 15일, 강릉': 'Gangneung, January 15, 1952', '1952년 1월 15일': 'January 15, 1952', '1951년 12월 20일, 안둥': 'Antung, December 20, 1951', '1951년 12월, 안둥': 'Antung, December 1951', '1953년 7월 27일, 강릉': 'Gangneung, July 27, 1953', '1953년 7월 27일': 'July 27, 1953', '1955년 10월, 강릉': 'Gangneung, October 1955', '1955년 10월': 'October 1955',
'1944년, 대구': 'Daegu, 1944', '1945년 3월': 'March 1945', '1945년 8월, 워싱턴': 'Washington, August 1945', '1949년 10월, 여의도': 'Yeouido, October 1949', '1950년 봄': 'Spring 1950', '1950년 6월 25일, 여의도': 'Yeouido, June 25, 1950', '1952년 1월 15일, 양양': 'Yangyang, January 15, 1952', '1952년 5월, 강릉': 'Gangneung, May 1952', '1952년 5월': 'May 1952', '1955년 10월, 양양': 'Yangyang, October 1955', '양양': 'Yangyang', '강릉': 'Gangneung', '안둥': 'Antung', '만주': '', '속도를 버리지 마라': 'Never give up your speed', '07:40, 승호리': '07:40, Seunghori',

/* ---------- 이름표 ---------- */
'집': 'Home', '형': 'Brother', '원호': 'Wonho', '덕수': 'Deoksu', '빨간 코': 'Red nose', '고깃배': 'Fishing boats', '나루': 'Ferry', '다리': 'Bridge', '38선': '38th parallel', '폭격조': 'Strike flight', 'tag:폭격조': 'Strike', '전차': 'Tanks', '트럭': 'Trucks', '줄 끝': 'Tail end', '우리': 'Us', '신참': 'Rookie', '일류신': 'Ilyushins', '야크': 'Yaks', '미그': 'MiGs', '세이버': 'Sabres', '대공포': 'Flak', '전선': 'Front line', '휴전선': 'Armistice line', '금강산': 'Mount Kumgang', '대구 비행장': 'Daegu airfield', 'pin:승호리 철교': 'Seunghori bridge', 'pin:청천강': 'Chongchon River', '8천 피트': '8,000 ft', '4천 피트': '4,000 ft', '3천 피트': '3,000 ft', '1천5백 피트': '1,500 ft',
'함원호': 'Ham Wonho', '함원섭': 'Ham Wonseop', '심덕수': 'Shim Deoksu', '윤재근': 'Yoon Jaegeun', '강문식': 'Kang Munsik', '조병길': 'Cho Byeonggil', '리길남': 'Ri Gilnam', '박춘일': 'Pak Chunil', '최만복': 'Choe Manbok',

/* ---------- 임무 쪽지 ---------- */
'출격': 'Take off', '한 판': 'Round won', '목표': 'Objective', '적': 'Enemy', '실패': 'Fail if', '주의': 'Careful', '상대': 'Opponent', '기회': 'Chances', '복귀': 'Return',
'형을 두 번 먼저 찍는다': 'Film your brother twice before he films you twice', '함원섭 조교, 95식 연습기': 'Instructor Ham Wonseop, Ki-9 trainer', '형에게 두 번 찍힌다': 'He films you twice',
'38선 앞까지 가서 북쪽을 사진으로 찍어 온다': 'Fly up to the 38th parallel and photograph the North', '38선을 넘지 않는다': 'Do not cross the 38th parallel',
'일류신 3대를 나루에 닿기 전에 떨어뜨린다': 'Shoot down 3 Ilyushins before they reach the ferry', 'Il-10 3대, Yak-9 2대': '3 Il-10s, 2 Yak-9s', '일류신이 나루에 닿는다': 'An Ilyushin reaches the ferry',
'고깃배를 지킨다': 'Protect the fishing boats', 'Il-10 3대, Yak-9 4대': '3 Il-10s, 4 Yak-9s', '빨간 코를 만나면 남쪽으로 빠진다': 'If you meet the red nose, run south',
'폭격조 4대를 지킨다': 'Protect the 4 planes of the strike flight', '대공포, Yak-9 4대, MiG-15': 'Flak, 4 Yak-9s, MiG-15s', '폭격조를 3대 잃는다': '3 of the strike flight are lost',
'승호리 철교를 끊는다': 'Cut the Seunghori bridge', '대공포, MiG-15': 'Flak, MiG-15', '한 번': 'One',
'신참 셋을 모두 살려서 돌려보낸다': 'Send all three rookies home alive', 'F-86 8대': '8 F-86s', '신참을 한 명이라도 잃는다': 'Any rookie is lost',
'신참 셋을 모두 데리고 돌아온다': 'Bring all three rookies back', 'Yak-9 4대, MiG-15 4대': '4 Yak-9s, 4 MiG-15s', '한 명이라도 잃는다': 'Any of them is lost',
'미그 4대를 막는다': 'Stop 4 MiGs', 'MiG-15 4대': '4 MiG-15s', '집 위로 지나간다': 'Pass over the house',

/* ---------- 지금 할 일 ---------- */
'임무 변경': 'New objective', '임무 완료': 'Mission complete', '임무 실패': 'Mission failed', '이번 판': 'This round', '합격': 'Passed',
'형을 원 안에 넣고 촬영 버튼을 누른다': 'Get him in the circle and press Film', '형을 원 안에 넣고 스페이스를 누른다': 'Get him in the circle and press Space', '형이 찍기 직전에 꺾는다': 'Break just before he films you', '지금 찍는다': 'Film him now', '형이 앞으로 나왔다': 'He’s in front of you',
'38선 앞까지 올라간다': 'Fly up to the 38th parallel', '38선 앞': 'At the 38th parallel', '길 위의 차량을 원 안에 넣고 찍는다': 'Photograph the vehicles on the road', '38선을 넘지 않고 남쪽으로 돌아간다': 'Head back south. Don’t cross the 38th',
'일류신을 나루에 닿기 전에 막는다': 'Stop the Ilyushins before they reach the ferry', '야크를 떨어뜨린다': 'Shoot down the Yaks',
'해안을 따라 속초로 올라간다': 'Follow the coast north to Sokcho', '일류신을 고깃배에 닿기 전에 막는다': 'Stop the Ilyushins before they reach the boats', '빨간 코에게서 벗어난다': 'Get away from the red nose',
'폭격조를 지킨다': 'Protect the strike flight', '남쪽으로 빠진다': 'Get out to the south', '철교에 폭탄을 떨어뜨린다': 'Bomb the railway bridge', '빨간 코를 상대한다': 'Take on the red nose',
'청천강 위로 나간다': 'Head out over the Chongchon', '신참 셋을 지킨다': 'Protect the three rookies', '탄이 떨어졌다': 'Out of ammo', '뒤에 바짝 붙어 쫓아낸다': 'Stay on their tails and chase them off', '신참 셋은 무사하다': 'All three rookies are safe', '남은 세이버 두 대를 떼어 낸다': 'Drive off the last two Sabres', '집 위로 간다': 'Fly over the house', '쏘지 못한다. 피하기만 한다': 'You can’t shoot. Just dodge',
'금강산 쪽으로 올라간다': 'Head up toward Mount Kumgang', '신참을 지킨다': 'Protect the rookies', '마지막 한 대': 'The last one', '속도를 버려서 앞으로 보낸다': 'Kill your speed and make him overshoot',
'북쪽에서 내려오는 네 대를 막는다': 'Stop the four coming from the north', '미그를 떨어뜨린다': 'Shoot down the MiGs', '마지막 한 대를 따라 내려간다': 'Follow the last one down',

/* ---------- 조작의 한마디 ---------- */
'고리가 닫힐 때 꺾기': 'Break as the ring closes', '기동 버튼을 튕겨서 피하기': 'Flick Moves to dodge', '숫자 키로 기동해서 피하기': 'Dodge with a number key', '다른 기동으로 피하기': 'Dodge with a different move', '급제동! 추력 내리기': 'Brake! Throttle down', '앞에 나왔을 때 쏘기': 'Fire when he slides in front', '먼저 맞히기': 'Hit him first', '오른쪽으로': 'Right', '왼쪽으로': 'Left', '골짜기가 좁아서 못 씁니다': 'No room for that in the gorge', '추력을 끝까지 내리기': 'Throttle all the way down', '추력을 끝까지 내리기 ( - 키 )': 'Throttle all the way down ( - key )', '기동 버튼을 옆으로 튕기기': 'Flick Moves sideways', '방향키로 꺾기': 'Break with the arrow keys', '원 안에 넣고 찍기 버튼 누르고 있기': 'Keep them in the circle and hold Photo', '원 안에 넣고 스페이스를 누르고 있기': 'Keep them in the circle and hold Space', '아직 멀다': 'Too far', '원이 노래지면 투하': 'Drop when the circle turns yellow',
'탄 #발 남음': n => n === '1' ? '1 round left' : `${n} rounds left`, '원이 금색일 때 쏜다': 'Fire when the circle is gold', '뒤에 바짝 붙어 요기에게 넘긴다': 'Stay on his tail and leave him to your wingman',
'날개 흔들기': 'Rock wings', '요기 부르기': 'Call wingman', '답하기': 'Answer', '뒤 보기': 'Look back', '시동 걸기': 'Start engine', '시동 끄기': 'Cut engine', '바퀴 내리기': 'Gear down', '다시 돌리기': 'Run it again', '촬영': 'Film', '찍기': 'Photo', '투하': 'Drop', '고도': 'Altitude', '마하': 'Mach', '피트': 'feet',
'방향키': 'Arrows', '조종': 'Steer', '사격': 'Fire', '따라가기': 'Chase', '상대 보기': 'Watch him', '추력': 'Throttle', '기동': 'Moves',

/* ---------- 실패한 까닭과 다음에 할 것 ---------- */
'격추당했다': 'You were shot down', '고리가 닫히는 순간에 기동으로 피한다': 'Use a move the moment the ring closes', '땅에 부딪혔다': 'You hit the ground', '땅이 가까우면 기수부터 든다': 'Low to the ground, get your nose up first', '산비탈에 부딪혔다': 'You hit the mountainside', '골짜기 가운데로 난다': 'Stay in the middle of the gorge', '눈사태에 휩쓸렸다': 'The avalanche caught you', '눈이 쏟아지면 오른쪽으로 비킨다': 'When the snow comes down, move right', '탄을 다 썼다': 'You ran out of ammo', '추력을 끝까지 내려서 앞으로 보낸다': 'Throttle all the way down and let him shoot past',
'형에게 두 번 찍혔다': 'He filmed you twice', '미리 꺾지 말고, 고리가 닫힐 때 꺾는다': 'Don’t break early. Wait until the ring closes', '38선을 넘었다': 'You crossed the 38th parallel', '38선 글자가 가까워지면 남쪽으로 돌린다': 'Turn south when the 38th marker gets close', '나루가 맞았다': 'The ferry was hit', '맨 앞에 가는 놈부터 친다': 'Go for the leader first', '고깃배가 맞았다': 'The boats were hit', '배에 가장 가까운 놈부터 친다': 'Go for the one closest to the boats', '폭격조를 세 대 잃었다': 'Three of the strike flight were lost', '폭격조 뒤에 붙은 놈부터 친다': 'Hit the ones on their tails first', '이름이 뜬 신참, 그 뒤에 붙은 놈을 친다': 'Hit the one behind the rookie whose name shows',
'윤재근 기를 잃었다': 'You lost Yoon Jaegeun', '강문식 기를 잃었다': 'You lost Kang Munsik', '조병길 기를 잃었다': 'You lost Cho Byeonggil', '리길남 기를 잃었다': 'You lost Ri Gilnam', '박춘일 기를 잃었다': 'You lost Pak Chunil', '최만복 기를 잃었다': 'You lost Choe Manbok',

/* ---------- 결과 ---------- */
'#판': n => n === '1' ? '1 round' : `${n} rounds`, '한 판도 안 내줌': 'No rounds lost', '사진': 'Photos', '38선 #장': '#2 at the 38th', '무사하다': 'Safe', '쏘지 않고 돌아갔다': 'Left without firing', '다리는 남았다': 'The bridge still stands', '#대 중 #대 귀환': '#2 of #1 came back', '돌아오지 않았다': 'Did not come back', '철교': 'Bridge', '오기택이 끊음': 'Cut by Oh Gitaek', '내 폭탄으로 끊음': 'Cut by your bomb', '격추': 'Shot down', 'row:신참': 'Rookies', '셋 모두 귀환': 'All three came back', 'row:우리': 'Our flight', '넷 모두 귀환': 'All four came back', '#대를 막았다': 'All # stopped',
'기록': 'Record', '#분 #초': '#:#', '격추 #대': n => n === '1' ? '1 kill' : `${n} kills`, '명중 #%': '#% hits', '다시': 'Retries', '#번': '#', 'S 조건': 'For an S', '손상 #% 아래': 'Damage under #%', '한 번에': 'First try', '#분 #초 안에': 'Under #:#', '#분 안에': 'Under #:00', '#초 안에': 'Under # s', '새 기록': 'new best', '최고 기록': 'best', '다음': 'Next',

/* ---------- 있었던 일 ---------- */
'있었던 일': 'What really happened',
'1944년 대구에는 일본 다치아라이 육군비행학교의 분교가 있었다.': 'In 1944 the Japanese Army’s Tachiarai flying school had a branch in Daegu.',
'남과 북은 1950년 6월 22일까지 편지를 주고받았다. 7월 2일, 한국 공군 조종사 열 명이 F-51 열 대를 몰고 대구에 왔다.': 'South and North exchanged mail until June 22, 1950. On July 2, ten Korean Air Force pilots flew ten F-51s into Daegu.',
'1951년 10월 11일, 한국 공군이 강릉에서 첫 단독 출격을 했다.': 'On October 11, 1951, the Korean Air Force flew its first sorties on its own, from Gangneung.',
'1952년 1월 12일, 승호리 철교 공격은 아침과 오후 모두 실패했다.': 'On January 12, 1952, the attacks on the Seunghori railway bridge failed, morning and afternoon.',
'1952년 1월 15일, 승호리 철교가 끊겼다. 그해 9월 10일에는 미 해병대의 콜세어가 미그-15를 격추했다.': 'On January 15, 1952, the Seunghori bridge was cut. That September 10, a US Marine Corsair shot down a MiG-15.',
'1948년 12월 말, 소련에 포로로 있던 조선 청년 2,200여 명이 흥남항에 내렸다.': 'In late December 1948, some 2,200 young Koreans held prisoner in the Soviet Union landed at Hungnam.',
'1953년 7월 27일 밤 10시, 휴전협정이 효력을 냈다.': 'The armistice took effect at 10 p.m. on July 27, 1953.',
'1955년 6월 20일, 한국 공군이 F-86F를 처음 받았다.': 'On June 20, 1955, the Korean Air Force received its first F-86Fs.',

/* ---------- 마지막의 이름 ---------- */
'만든 사람': 'Made by', '나온 사람': 'Cast', '양양의 어머니': 'Mother in Yangyang', '땅과 하늘': 'Land and sky', '악기': 'Instruments', '엔진과 기총 소리': 'Engines and guns', '글씨': 'Lettering'
},

/* ---------- 絵に書いてある韓国語の読み ----------
   絵の名: [[出る秒, 消える秒, 字, 横, 縦, 濃い字か]]。99 は終わりまで。横と縦は絵の中の場所(左上から 0〜1)で、なければ画面の下の中央。coda.js が絵に足す */
gloss: {
d45: [[7.4, 10.8, 'Manchuria', .655, .325]],
j25: [[.3, 2.7, 'Weekend passes', .595, .195], [12.0, 99, 'ALERT', .53, .80]],
g12: [[.3, 2.4, 'Shim Deoksu', .368, .515]],
led: [[5.4, 99, 'No film', .775, .52, 1]],
board_b: [[4.4, 99, 'MiG got away', .805, .47]],
g27: [[.8, 5.2, 'Armistice at 22:00', .765, .30], [.8, 99, 'Never give up your speed.', .63, .575], [10.6, 99, 'If you have to, check behind you first.', .705, .76]],
g27b: [[5.4, 99, 'Never give up your speed.', .63, .565], [5.4, 99, 'If you have to, check behind you first.', .705, .755]],
let50: [[11.5, 15.6, 'I tried to send dried persimmons. They only take letters.']],
let52: [[12.5, 15.6, 'I keep the small room empty.']],
let52b: [[1.2, 5.4, 'Wonho. The rice is all planted. The persimmon tree is in leaf.'], [5.8, 9.4, 'On planting day too, the red-nosed plane came by.'], [9.8, 12.9, 'I keep the small room empty.']]
}
};

/* ═══════════════════════════════════════════════════════════════════
 * Every Studytime · 🚀 English Plus 데이터
 *  - ① 기초 문법 & 문장 만들기 (7개 트랙 × 8문항 = 56문항)
 *  - ② 영어책 읽기 (A1~A2 짧은 이야기 8권)
 *  - ③ 영어 동영상 (실제 유튜브 영상 19개 · oEmbed로 제목·채널 확인)
 *  스파르타 영단어 '영어로 단어 쓰기 집중 모드'는 sparta-vocab.js 에서 처리.
 * ═══════════════════════════════════════════════════════════════════ */
window.ENGLISH_PLUS_DATA = {
  version: 1,

  /* ───────────── ① 기초 문법 & 단어 순서 문장 만들기 ───────────── */
  grammar: [
    {
      id: 'g1', n: 1, emoji: '⭐', title: 'be동사 (am / are / is)',
      point: 'I am · You are · He/She/It is — 주어에 따라 be동사가 바뀌어요.',
      tips: ['I → am', 'He · She · It → is', 'You · We · They → are'],
      questions: [
        { type: 'order', ko: '나는 열 살이에요.', tokens: ['I', 'am', 'ten', 'years', 'old', '.'], answer: 'I am ten years old.' },
        { type: 'order', ko: '그녀는 내 여동생이에요.', tokens: ['She', 'is', 'my', 'sister', '.'], answer: 'She is my sister.' },
        { type: 'order', ko: '그들은 내 친구들이에요.', tokens: ['They', 'are', 'my', 'friends', '.'], answer: 'They are my friends.' },
        { type: 'order', ko: '우리는 교실에 있어요.', tokens: ['We', 'are', 'in', 'the', 'classroom', '.'], answer: 'We are in the classroom.' },
        { type: 'blank', ko: '그는 선생님이에요.', text: 'He ___ a teacher.', choices: ['am', 'is', 'are'], ans: 'is', why: 'He 뒤에는 is! (He is a teacher.)' },
        { type: 'blank', ko: '너는 정말 친절해.', text: 'You ___ very kind.', choices: ['am', 'is', 'are'], ans: 'are', why: 'You 뒤에는 언제나 are!' },
        { type: 'order', ko: '그것은 큰 개예요.', tokens: ['It', 'is', 'a', 'big', 'dog', '.'], answer: 'It is a big dog.' },
        { type: 'order', ko: '우리 엄마는 의사예요.', tokens: ['My', 'mother', 'is', 'a', 'doctor', '.'], answer: 'My mother is a doctor.' }
      ]
    },
    {
      id: 'g2', n: 2, emoji: '🙋', title: '인칭대명사와 단수·복수',
      point: 'he·she·it은 한 사람·한 가지, they는 여러 사람·여러 가지예요.',
      tips: ['boy → he · girl → she · thing → it', 'book → books (복수)', 'this → these · that → those'],
      questions: [
        { type: 'order', ko: '그는 내 남동생이에요.', tokens: ['He', 'is', 'my', 'brother', '.'], answer: 'He is my brother.' },
        { type: 'order', ko: '그녀는 노래를 잘해요.', tokens: ['She', 'is', 'a', 'good', 'singer', '.'], answer: 'She is a good singer.' },
        { type: 'order', ko: '그 고양이들은 귀여워요.', tokens: ['The', 'cats', 'are', 'cute', '.'], answer: 'The cats are cute.' },
        { type: 'order', ko: '이것들은 내 연필이에요.', tokens: ['These', 'are', 'my', 'pencils', '.'], answer: 'These are my pencils.' },
        { type: 'blank', ko: '톰은 소년이에요. 그는 열 살이에요.', text: 'Tom is a boy. ___ is ten.', choices: ['He', 'She', 'It', 'They'], ans: 'He', why: '남자아이 Tom은 he로 받아요.' },
        { type: 'blank', ko: '사과 두 개가 탁자 위에 있어요.', text: 'Two apples ___ on the table.', choices: ['is', 'am', 'are'], ans: 'are', why: 'apples는 복수라서 are!' },
        { type: 'order', ko: '저것들은 큰 나무들이에요.', tokens: ['Those', 'are', 'big', 'trees', '.'], answer: 'Those are big trees.' },
        { type: 'blank', ko: '엄마와 아빠는 부모님이에요. 그분들은 집에 계세요.', text: 'Mom and Dad are parents. ___ are at home.', choices: ['He', 'She', 'It', 'They'], ans: 'They', why: '두 사람 이상은 they로 받아요.' }
      ]
    },
    {
      id: 'g3', n: 3, emoji: '🏃', title: 'be동사 vs 일반동사 (do / does)',
      point: "be동사는 '~이다' 상태, 일반동사는 '~하다' 동작. 의문문은 Do/Does + 주어 + 동사원형!",
      tips: ['I am a student. / I like soccer.', 'He is happy. / He plays soccer.', 'Do you like...? / Does he like...?'],
      questions: [
        { type: 'order', ko: '나는 사과를 좋아해요.', tokens: ['I', 'like', 'apples', '.'], answer: 'I like apples.' },
        { type: 'order', ko: '그녀는 피아노를 쳐요.', tokens: ['She', 'plays', 'the', 'piano', '.'], answer: 'She plays the piano.' },
        { type: 'order', ko: '피자 좋아해?', tokens: ['Do', 'you', 'like', 'pizza', '?'], answer: 'Do you like pizza?' },
        { type: 'order', ko: '그는 축구를 해?', tokens: ['Does', 'he', 'play', 'soccer', '?'], answer: 'Does he play soccer?' },
        { type: 'blank', ko: '그는 재미있는 소년이에요.', text: 'He ___ a funny boy.', choices: ['is', 'does', 'do'], ans: 'is', why: "'재미있는 소년이다'는 상태라서 be동사 is!" },
        { type: 'blank', ko: '그녀는 음악을 좋아해?', text: '___ she like music?', choices: ['Do', 'Does', 'Is'], ans: 'Does', why: 'she(3인칭 단수)와 일반동사 like의 의문문은 Does!' },
        { type: 'order', ko: '내 남동생은 농구를 해요.', tokens: ['My', 'brother', 'plays', 'basketball', '.'], answer: 'My brother plays basketball.' },
        { type: 'blank', ko: '나는 오늘 행복해요.', text: 'I ___ happy today.', choices: ['am', 'do', 'does'], ans: 'am', why: "happy는 상태라서 I am happy!" }
      ]
    },
    {
      id: 'g4', n: 4, emoji: '🚫', title: '부정문 & 의문문 만들기',
      point: "부정문은 be동사 뒤에 not, 일반동사 앞에 don't/doesn't. 의문문은 be동사·Do/Does를 맨 앞으로!",
      tips: ['I am not tired.', "He doesn't like milk.", 'Is she your teacher?'],
      questions: [
        { type: 'order', ko: '나는 피곤하지 않아요.', tokens: ['I', 'am', 'not', 'tired', '.'], answer: 'I am not tired.' },
        { type: 'order', ko: '그녀는 내 선생님이 아니에요.', tokens: ['She', 'is', 'not', 'my', 'teacher', '.'], answer: 'She is not my teacher.' },
        { type: 'order', ko: '나는 우유를 좋아하지 않아요.', tokens: ['I', "don't", 'like', 'milk', '.'], answer: "I don't like milk." },
        { type: 'order', ko: '그는 아침을 먹지 않아요.', tokens: ['He', "doesn't", 'eat', 'breakfast', '.'], answer: "He doesn't eat breakfast." },
        { type: 'order', ko: '배고파?', tokens: ['Are', 'you', 'hungry', '?'], answer: 'Are you hungry?' },
        { type: 'order', ko: '그녀는 네 여동생이야?', tokens: ['Is', 'she', 'your', 'sister', '?'], answer: 'Is she your sister?' },
        { type: 'blank', ko: '생선 좋아해? — 아니, 안 좋아해.', text: "Do you like fish? — No, I ___.", choices: ["don't", "doesn't", 'am not'], ans: "don't", why: "Do로 물었으니 대답도 don't!" },
        { type: 'blank', ko: '그들은 학생이니?', text: '___ they students?', choices: ['Is', 'Are', 'Do'], ans: 'Are', why: 'they + be동사 의문문은 Are they...?' }
      ]
    },
    {
      id: 'g5', n: 5, emoji: '🎨', title: '현재진행형 (-ing)',
      point: '지금 하고 있는 일은 be동사 + 동사-ing! (am / is / are + -ing)',
      tips: ['I am reading.', 'He is playing.', 'play → playing · run → running · make → making'],
      questions: [
        { type: 'order', ko: '나는 책을 읽고 있어요.', tokens: ['I', 'am', 'reading', 'a', 'book', '.'], answer: 'I am reading a book.' },
        { type: 'order', ko: '그녀는 피아노를 치고 있어요.', tokens: ['She', 'is', 'playing', 'the', 'piano', '.'], answer: 'She is playing the piano.' },
        { type: 'order', ko: '그들은 공원에서 뛰고 있어요.', tokens: ['They', 'are', 'running', 'in', 'the', 'park', '.'], answer: 'They are running in the park.' },
        { type: 'order', ko: '개가 자고 있어요.', tokens: ['The', 'dog', 'is', 'sleeping', '.'], answer: 'The dog is sleeping.' },
        { type: 'blank', ko: '그는 점심을 먹고 있어요.', text: 'He ___ eating lunch.', choices: ['am', 'is', 'are'], ans: 'is', why: 'He 뒤에는 is + -ing!' },
        { type: 'blank', ko: '우리는 영화를 보고 있어요.', text: 'We are ___ a movie.', choices: ['watch', 'watching', 'watches'], ans: 'watching', why: 'are 뒤에는 동사-ing 모양!' },
        { type: 'order', ko: '그녀는 춤추고 있니?', tokens: ['Is', 'she', 'dancing', '?'], answer: 'Is she dancing?' },
        { type: 'order', ko: '우리 엄마는 저녁을 만들고 있어요.', tokens: ['My', 'mom', 'is', 'cooking', 'dinner', '.'], answer: 'My mom is cooking dinner.' }
      ]
    },
    {
      id: 'g6', n: 6, emoji: '⏳', title: '과거형 & 미래형 (will / be going to)',
      point: '지난 일은 동사에 -ed(또는 불규칙 변화), 앞으로의 일은 will + 동사원형!',
      tips: ['play → played · go → went · eat → ate', 'I will visit Busan.', 'I am going to study.'],
      questions: [
        { type: 'order', ko: '나는 어제 축구를 했어요.', tokens: ['I', 'played', 'soccer', 'yesterday', '.'], answer: 'I played soccer yesterday.' },
        { type: 'order', ko: '그녀는 학교에 갔어요.', tokens: ['She', 'went', 'to', 'school', '.'], answer: 'She went to school.' },
        { type: 'order', ko: '우리는 부산에 갈 거예요.', tokens: ['We', 'will', 'visit', 'Busan', '.'], answer: 'We will visit Busan.' },
        { type: 'order', ko: '나는 책을 읽을 거예요.', tokens: ['I', 'am', 'going', 'to', 'read', 'a', 'book', '.'], answer: 'I am going to read a book.' },
        { type: 'blank', ko: '그는 어제 케이크를 구웠어요.', text: 'He ___ a cake yesterday.', choices: ['bake', 'baked', 'bakes'], ans: 'baked', why: 'yesterday(어제)가 있으니 과거형 baked!' },
        { type: 'blank', ko: '내일 비가 올 거예요.', text: 'It ___ rain tomorrow.', choices: ['will', 'was', 'did'], ans: 'will', why: 'tomorrow(내일)의 일은 will + 동사원형!' },
        { type: 'blank', ko: '그녀는 수영하러 갈 거예요.', text: 'She is going ___ swim.', choices: ['to', 'for', 'at'], ans: 'to', why: 'be going to + 동사원형!' },
        { type: 'order', ko: '우리는 야구를 할 거예요.', tokens: ['We', 'are', 'going', 'to', 'play', 'baseball', '.'], answer: 'We are going to play baseball.' }
      ]
    },
    {
      id: 'g7', n: 7, emoji: '🔑', title: '조동사(can) & 기초 전치사 (in / on / at)',
      point: 'can + 동사원형(~할 수 있어), 장소·시간에는 in · on · at!',
      tips: ['I can swim.', 'Can you help me?', 'in the box · on the desk · at school'],
      questions: [
        { type: 'order', ko: '나는 수영을 아주 잘할 수 있어요.', tokens: ['I', 'can', 'swim', 'very', 'well', '.'], answer: 'I can swim very well.' },
        { type: 'order', ko: '나 좀 도와줄 수 있어?', tokens: ['Can', 'you', 'help', 'me', '?'], answer: 'Can you help me?' },
        { type: 'order', ko: '그녀는 바이올린을 켤 수 있어요.', tokens: ['She', 'can', 'play', 'the', 'violin', '.'], answer: 'She can play the violin.' },
        { type: 'order', ko: '책은 책상 위에 있어요.', tokens: ['The', 'book', 'is', 'on', 'the', 'desk', '.'], answer: 'The book is on the desk.' },
        { type: 'order', ko: '고양이는 상자 안에 있어요.', tokens: ['The', 'cat', 'is', 'in', 'the', 'box', '.'], answer: 'The cat is in the box.' },
        { type: 'blank', ko: '우리는 학교에서 수업이 있어요.', text: 'We have class ___ school.', choices: ['in', 'on', 'at'], ans: 'at', why: '학교·장소에는 at school!' },
        { type: 'blank', ko: '나는 기타를 칠 수 있어요.', text: 'I can ___ the guitar.', choices: ['play', 'plays', 'playing'], ans: 'play', why: 'can 뒤에는 언제나 동사원형 play!' },
        { type: 'blank', ko: '연필은 가방 안에 있어요.', text: 'The pencil is ___ the bag.', choices: ['in', 'at', 'can'], ans: 'in', why: '가방 안은 in the bag!' }
      ]
    }
  ],

  /* ───────────── ② 영어책 읽기 (A1~A2) ───────────── */
  reading: [
    {
      id: 'r1', emoji: '☀️', cat: '일상', level: 'A1', mins: 2,
      title: 'My Busy Morning', titleKo: '바쁜 아침',
      sentences: [
        { en: "I wake up at seven o'clock.", ko: '나는 7시에 일어나요.' },
        { en: 'I wash my face and brush my teeth.', ko: '세수하고 이를 닦아요.' },
        { en: 'My mom makes toast and eggs for breakfast.', ko: '엄마는 아침으로 토스트와 달걀을 만들어 주세요.' },
        { en: 'I eat breakfast with my family.', ko: '나는 가족과 함께 아침을 먹어요.' },
        { en: 'Then I put on my shoes and run to the bus stop.', ko: '그다음 신발을 신고 버스 정류장으로 달려가요.' },
        { en: 'I am never late for school!', ko: '나는 학교에 절대 늦지 않아요!' }
      ],
      words: [
        { w: 'wake up', m: '일어나다' },
        { w: 'brush my teeth', m: '이를 닦다' },
        { w: 'breakfast', m: '아침 식사' },
        { w: 'bus stop', m: '버스 정류장' },
        { w: 'late', m: '늦은' }
      ],
      phrases: [
        { en: "I wake up at seven o'clock.", ko: '나는 7시에 일어나요.' },
        { en: 'I eat breakfast with my family.', ko: '가족과 함께 아침을 먹어요.' }
      ],
      quiz: [
        { q: 'What does Mom make for breakfast?', choices: ['toast and eggs', 'pizza and milk', 'rice and soup'], ans: 0, ex: '엄마는 토스트와 달걀을 만들어 주세요.' },
        { q: 'When does the writer wake up?', choices: ["at six o'clock", "at seven o'clock", "at eight o'clock"], ans: 1, ex: "I wake up at seven o'clock." },
        { q: 'How does the writer go to school?', choices: ['walks to school', 'runs to the bus stop', 'rides a bike'], ans: 1, ex: '버스 정류장으로 달려가요.' }
      ]
    },
    {
      id: 'r2', emoji: '🐶', cat: '동물', level: 'A1', mins: 2,
      title: 'Max the Puppy', titleKo: '강아지 맥스',
      sentences: [
        { en: 'I have a little puppy. His name is Max.', ko: '나는 작은 강아지가 있어요. 이름은 맥스예요.' },
        { en: 'Max is white and brown. He has big black eyes.', ko: '맥스는 흰색과 갈색이에요. 크고 검은 눈을 가졌어요.' },
        { en: 'Every morning, Max runs to the door and waits for me.', ko: '매일 아침 맥스는 문으로 달려와 나를 기다려요.' },
        { en: 'We play ball in the yard after school.', ko: '방과 후에 우리는 마당에서 공놀이를 해요.' },
        { en: 'Max loves to catch the ball with his mouth.', ko: '맥스는 입으로 공을 잡는 것을 좋아해요.' },
        { en: 'At night, he sleeps next to my bed. Max is my best friend.', ko: '밤에는 내 침대 옆에서 자요. 맥스는 내 가장 친한 친구예요.' }
      ],
      words: [
        { w: 'puppy', m: '강아지' },
        { w: 'yard', m: '마당' },
        { w: 'catch', m: '잡다' },
        { w: 'mouth', m: '입' },
        { w: 'best friend', m: '가장 친한 친구' }
      ],
      phrases: [
        { en: 'His name is Max.', ko: '이름은 맥스예요.' },
        { en: 'We play ball in the yard.', ko: '마당에서 공놀이를 해요.' }
      ],
      quiz: [
        { q: 'What color is Max?', choices: ['black and white', 'white and brown', 'gray and white'], ans: 1, ex: 'Max is white and brown.' },
        { q: 'Where do they play ball?', choices: ['in the yard', 'in the house', 'at school'], ans: 0, ex: 'We play ball in the yard.' },
        { q: 'Where does Max sleep at night?', choices: ['on the sofa', 'next to the bed', 'in the kitchen'], ans: 1, ex: 'he sleeps next to my bed.' }
      ]
    },
    {
      id: 'r3', emoji: '🏫', cat: '학교', level: 'A1', mins: 2,
      title: 'A Fun Day at School', titleKo: '학교에서 신나는 하루',
      sentences: [
        { en: 'Today is Monday. I go to school with my friend Minho.', ko: '오늘은 월요일이에요. 나는 친구 민호와 학교에 가요.' },
        { en: 'Our first class is science. We learn about plants.', ko: '첫 수업은 과학이에요. 우리는 식물에 대해 배워요.' },
        { en: 'At lunch, we eat rice and kimchi. It is delicious.', ko: '점심에는 밥과 김치를 먹어요. 정말 맛있어요.' },
        { en: 'In art class, I draw a big blue whale.', ko: '미술 시간에는 커다란 파란 고래를 그려요.' },
        { en: 'Minho draws a funny cat with five legs.', ko: '민호는 다리가 다섯 개인 웃긴 고양이를 그려요.' },
        { en: 'We laugh a lot. Monday is my favorite day!', ko: '우리는 많이 웃어요. 월요일은 내가 가장 좋아하는 요일이에요!' }
      ],
      words: [
        { w: 'science', m: '과학' },
        { w: 'learn', m: '배우다' },
        { w: 'delicious', m: '맛있는' },
        { w: 'draw', m: '그리다' },
        { w: 'laugh', m: '웃다' }
      ],
      phrases: [
        { en: 'We learn about plants.', ko: '우리는 식물에 대해 배워요.' },
        { en: 'Monday is my favorite day!', ko: '월요일은 내가 가장 좋아하는 요일이에요!' }
      ],
      quiz: [
        { q: 'What do they learn in science class?', choices: ['about planets', 'about plants', 'about animals'], ans: 1, ex: 'We learn about plants.' },
        { q: 'What does the writer draw in art class?', choices: ['a blue whale', 'a funny cat', 'a red bus'], ans: 0, ex: 'I draw a big blue whale.' },
        { q: "What is the writer's favorite day?", choices: ['Friday', 'Monday', 'Sunday'], ans: 1, ex: 'Monday is my favorite day!' }
      ]
    },
    {
      id: 'r4', emoji: '🏖️', cat: '여행', level: 'A2', mins: 3,
      title: 'A Trip to the Beach', titleKo: '바다 여행',
      sentences: [
        { en: 'Last summer, my family went to the beach in Gangneung.', ko: '지난여름, 우리 가족은 강릉의 바다에 갔어요.' },
        { en: 'The sky was blue and the water was cool.', ko: '하늘은 파랗고 물은 시원했어요.' },
        { en: 'I built a big sandcastle with my dad.', ko: '나는 아빠와 큰 모래성을 쌓았어요.' },
        { en: 'My sister collected ten small shells.', ko: '내 여동생은 작은 조개껍데기 열 개를 모았어요.' },
        { en: 'In the evening, we ate fish and watched the sunset.', ko: '저녁에는 생선을 먹고 노을을 바라봤어요.' },
        { en: 'The sun looked like a big orange ball. It was a perfect day!', ko: '해는 커다란 주황색 공처럼 보였어요. 완벽한 하루였어요!' }
      ],
      words: [
        { w: 'beach', m: '바다·해변' },
        { w: 'sandcastle', m: '모래성' },
        { w: 'collect', m: '모으다' },
        { w: 'shell', m: '조개껍데기' },
        { w: 'sunset', m: '노을·일몰' }
      ],
      phrases: [
        { en: 'Last summer, my family went to the beach.', ko: '지난여름, 우리 가족은 바다에 갔어요.' },
        { en: 'It was a perfect day!', ko: '완벽한 하루였어요!' }
      ],
      quiz: [
        { q: 'Where did the family go last summer?', choices: ['Busan', 'Gangneung', 'Jeju'], ans: 1, ex: 'my family went to the beach in Gangneung.' },
        { q: 'What did the sister collect?', choices: ['small shells', 'pretty stones', 'green leaves'], ans: 0, ex: 'My sister collected ten small shells.' },
        { q: 'What did they watch in the evening?', choices: ['a movie', 'the sunset', 'the stars'], ans: 1, ex: 'we ate fish and watched the sunset.' }
      ]
    },
    {
      id: 'r5', emoji: '🚀', cat: '우주', level: 'A2', mins: 3,
      title: 'Tom Goes to Space', titleKo: '톰, 우주에 가다',
      sentences: [
        { en: 'Tom is a young astronaut. One day, he flies to space in a small rocket.', ko: '톰은 어린 우주비행사예요. 어느 날 그는 작은 로켓을 타고 우주로 날아가요.' },
        { en: 'He sees the Earth from the window. It looks like a blue marble.', ko: '그는 창문 밖으로 지구를 봐요. 파란 구슬처럼 보여요.' },
        { en: 'Tom lands on the Moon. There is no air and no sound.', ko: '톰은 달에 착륙해요. 공기도 소리도 없어요.' },
        { en: 'He jumps high in the sky. Every jump is slow and fun.', ko: '그는 하늘 높이 뛰어올라요. 모든 점프가 느리고 재미있어요.' },
        { en: 'He finds a gray rock and puts it in his pocket.', ko: '그는 회색 돌을 하나 찾아 주머니에 넣어요.' },
        { en: 'Then he flies home and shows the rock to his friends. "Space is amazing!" he says.', ko: '그리고 집으로 날아와 친구들에게 그 돌을 보여 줘요. "우주는 정말 놀라워!"라고 말해요.' }
      ],
      words: [
        { w: 'astronaut', m: '우주비행사' },
        { w: 'rocket', m: '로켓' },
        { w: 'Earth', m: '지구' },
        { w: 'land', m: '착륙하다' },
        { w: 'amazing', m: '놀라운' }
      ],
      phrases: [
        { en: 'He flies to space in a small rocket.', ko: '그는 작은 로켓을 타고 우주로 날아가요.' },
        { en: 'It looks like a blue marble.', ko: '파란 구슬처럼 보여요.' },
        { en: 'Space is amazing!', ko: '우주는 정말 놀라워!' }
      ],
      quiz: [
        { q: 'How does Tom go to space?', choices: ['in a big plane', 'in a small rocket', 'by a magic bus'], ans: 1, ex: 'he flies to space in a small rocket.' },
        { q: 'What does the Earth look like from space?', choices: ['a blue marble', 'a red apple', 'a yellow star'], ans: 0, ex: 'It looks like a blue marble.' },
        { q: 'What does Tom bring home?', choices: ['a moon flower', 'a gray rock', 'a small star'], ans: 1, ex: 'He finds a gray rock and puts it in his pocket.' }
      ]
    },
    {
      id: 'r6', emoji: '⚽', cat: '스포츠', level: 'A2', mins: 3,
      title: 'The Big Soccer Game', titleKo: '커다란 축구 경기',
      sentences: [
        { en: 'On Saturday, our team plays in the final soccer game.', ko: '토요일, 우리 팀은 축구 결승전을 해요.' },
        { en: 'The score is 1 to 1, and only one minute is left.', ko: '점수는 1 대 1이고, 남은 시간은 딱 1분이에요.' },
        { en: 'Jinho runs fast and kicks the ball to me.', ko: '진호가 빠르게 달려와 나에게 공을 차 줘요.' },
        { en: 'I close my eyes and kick the ball with all my power.', ko: '나는 눈을 감고 온 힘을 다해 공을 차요.' },
        { en: 'Goal! The ball goes into the net!', ko: '골! 공이 골대 그물 안으로 들어가요!' },
        { en: 'Our team wins the game. We jump and cheer together.', ko: '우리 팀이 경기에서 이겨요. 우리는 함께 뛰며 환호해요.' }
      ],
      words: [
        { w: 'final', m: '결승전' },
        { w: 'score', m: '점수' },
        { w: 'kick', m: '차다' },
        { w: 'net', m: '그물·골대' },
        { w: 'cheer', m: '환호하다' }
      ],
      phrases: [
        { en: 'Only one minute is left.', ko: '남은 시간은 딱 1분이에요.' },
        { en: 'The ball goes into the net!', ko: '공이 골대 안으로 들어가요!' },
        { en: 'Our team wins the game.', ko: '우리 팀이 경기에서 이겨요.' }
      ],
      quiz: [
        { q: 'What is the score before the last minute?', choices: ['1 to 1', '2 to 1', '0 to 1'], ans: 0, ex: 'The score is 1 to 1.' },
        { q: 'Who kicks the ball to the writer?', choices: ['Dad', 'Jinho', 'the coach'], ans: 1, ex: 'Jinho runs fast and kicks the ball to me.' },
        { q: 'What happens at the end?', choices: ['They lose the game.', 'Their team wins the game.', 'The game is a draw.'], ans: 1, ex: 'Our team wins the game.' }
      ]
    },
    {
      id: 'r7', emoji: '🍕', cat: '음식', level: 'A1', mins: 2,
      title: 'The Pizza Party', titleKo: '피자 파티',
      sentences: [
        { en: 'Friday is pizza night at my home.', ko: '금요일은 우리 집 피자 먹는 날이에요.' },
        { en: 'My mom makes a big pizza with cheese and tomatoes.', ko: '엄마는 치즈와 토마토로 커다란 피자를 만들어요.' },
        { en: 'I put mushrooms and bell peppers on my half.', ko: '나는 내 반쪽에 버섯과 파프리카를 올려요.' },
        { en: 'My little brother puts lots of corn on his pizza.', ko: '내 남동생은 자기 피자에 옥수수를 잔뜩 올려요.' },
        { en: 'We bake the pizza for fifteen minutes.', ko: '우리는 피자를 15분 동안 구워요.' },
        { en: 'It smells so good! We eat it while we watch a cartoon.', ko: '냄새가 정말 좋아요! 우리는 만화를 보면서 피자를 먹어요.' }
      ],
      words: [
        { w: 'bake', m: '굽다' },
        { w: 'mushroom', m: '버섯' },
        { w: 'bell pepper', m: '파프리카' },
        { w: 'corn', m: '옥수수' },
        { w: 'smell', m: '냄새가 나다' }
      ],
      phrases: [
        { en: 'Friday is pizza night.', ko: '금요일은 피자 먹는 날이에요.' },
        { en: 'We bake the pizza for fifteen minutes.', ko: '우리는 피자를 15분 동안 구워요.' },
        { en: 'It smells so good!', ko: '냄새가 정말 좋아요!' }
      ],
      quiz: [
        { q: 'What does the writer put on the pizza?', choices: ['mushrooms and bell peppers', 'apples and honey', 'eggs and fish'], ans: 0, ex: 'I put mushrooms and bell peppers on my half.' },
        { q: 'What does the little brother put on his pizza?', choices: ['lots of cheese', 'lots of corn', 'lots of chicken'], ans: 1, ex: 'My little brother puts lots of corn on his pizza.' },
        { q: 'How long do they bake the pizza?', choices: ['ten minutes', 'fifteen minutes', 'fifty minutes'], ans: 1, ex: 'We bake the pizza for fifteen minutes.' }
      ]
    },
    {
      id: 'r8', emoji: '🐱', cat: '우정', level: 'A2', mins: 3,
      title: 'The Lost Kitten', titleKo: '길 잃은 아기 고양이',
      sentences: [
        { en: 'On a rainy afternoon, Mina finds a small kitten under the bench.', ko: '비 오는 오후, 미나는 벤치 아래에서 작은 아기 고양이를 발견해요.' },
        { en: 'The kitten is wet and cold. It says, "Meow, meow."', ko: '아기 고양이는 젖고 추워 보여요. "야옹, 야옹." 하고 울어요.' },
        { en: 'Mina takes it home and gives it warm milk.', ko: '미나는 고양이를 집에 데려가 따뜻한 우유를 줘요.' },
        { en: 'She makes a small bed with a soft towel.', ko: '그녀는 부드러운 수건으로 작은 침대를 만들어 줘요.' },
        { en: 'The next day, Mina puts up a sign: "Lost Kitten?"', ko: '다음 날, 미나는 "아기 고양이를 찾아요?"라는 안내문을 붙여요.' },
        { en: 'Soon, a boy named Jun comes to her door. "That\'s my cat, Bomi!" he says. Mina is a little sad, but Jun smiles. "Come and play with her every day!"', ko: '곧 준이라는 남자아이가 문 앞에 와요. "그건 내 고양이 보미예요!"라고 말해요. 미나는 조금 슬프지만 준은 웃으며 말해요. "매일 놀러 와서 같이 놀아!"' }
      ],
      words: [
        { w: 'kitten', m: '아기 고양이' },
        { w: 'bench', m: '벤치' },
        { w: 'wet', m: '젖은' },
        { w: 'towel', m: '수건' },
        { w: 'sign', m: '안내문·표지' }
      ],
      phrases: [
        { en: 'She gives it warm milk.', ko: '따뜻한 우유를 줘요.' },
        { en: 'Mina is a little sad.', ko: '미나는 조금 슬퍼요.' },
        { en: 'Come and play with her every day!', ko: '매일 놀러 와서 같이 놀아!' }
      ],
      quiz: [
        { q: 'Where does Mina find the kitten?', choices: ['under a tree', 'under the bench', 'in a box'], ans: 1, ex: 'Mina finds a small kitten under the bench.' },
        { q: 'What does Mina give the kitten?', choices: ['warm milk', 'a ball', 'an apple'], ans: 0, ex: 'gives it warm milk.' },
        { q: "Who is the kitten's owner?", choices: ['Jinho', 'Jun', 'Minho'], ans: 1, ex: 'a boy named Jun comes to her door.' }
      ]
    }
  ],

  /* ───────────── ③ 영어 동영상 (실제 유튜브 · oEmbed 확인 완료) ───────────── */
  videoCats: [
    { id: 'all', name: '전체', emoji: '✨' },
    { id: 'talk', name: '기초 회화', emoji: '💬' },
    { id: 'story', name: '영어 동화·스토리', emoji: '📖' },
    { id: 'grammar', name: '기초 문법', emoji: '🧩' },
    { id: 'phonics', name: '파닉스', emoji: '🔤' }
  ],
  videos: [
    /* ── 기초 회화 ── */
    {
      id: 'tVlcKp3bWH8', cat: 'talk', emoji: '👋', level: 'A1 · 왕초보', dur: '1:18',
      title: 'Hello! | Kids Greeting Song and Feelings Song', channel: 'Super Simple Songs - Kids Songs',
      why: '인사와 기분 말하기(Hello, how are you?)를 1분 남짓 노래로 익혀요.',
      keys: ['Hello, how are you?', "I'm good!", "I'm tired."]
    },
    {
      id: 'Kci9QYQAbWA', cat: 'talk', emoji: '😊', level: 'A1 · 왕초보', dur: '1:40',
      title: 'Hello Song | Hello, How Are You?', channel: 'Fun Kids English',
      why: "Hello와 I'm great / fine / okay / tired를 반복해서 배워요.",
      keys: ['Hello. How are you?', "I'm great today.", "I'm fine."]
    },
    {
      id: 'ubLRp0p8K1s', cat: 'talk', emoji: '🙂', level: 'A1 · 왕초보', dur: '2:37',
      title: 'How Are You? Lesson for Kids', channel: 'Dream English Kids',
      why: 'happy · sad · hungry · thirsty를 표정과 함께 배우고 끝에 퀴즈가 있어요.',
      keys: ['How are you?', "I'm happy.", "I'm hungry."]
    },
    {
      id: 'fN1Cyr0ZK9M', cat: 'talk', emoji: '👏', level: 'A1 · 왕초보', dur: '1:32',
      title: 'Hello Hello! Can You Clap Your Hands?', channel: 'Super Simple Songs - Kids Songs',
      why: "Can you...? 표현과 동작 말하기(손뼉 치기, 발 구르기)를 함께 배워요.",
      keys: ['Can you clap your hands?', 'Can you touch your toes?', 'Say "Hello"!']
    },
    {
      id: '8irSFvoyLHQ', cat: 'talk', emoji: '💬', level: 'A1~A2', dur: '37:43',
      title: 'Good morning+More Kids Dialogues | Collection of Easy Dialogue', channel: 'English Singsing',
      why: 'Good morning, Nice to meet you 등 쉬운 대화 38개를 모아 둔 긴 영상이에요. 하루에 하나씩 골라 봐요.',
      keys: ['Good morning.', 'Nice to meet you.', "What's this?"]
    },

    /* ── 영어 동화·스토리 ── */
    {
      id: 'p_LeUSA-qIg', cat: 'story', emoji: '🐰', level: 'A2 · 초급', dur: '7:41',
      title: "The Tale of Peter Rabbit (read by Rose Byrne)", channel: 'StorylineOnline',
      why: '유명 배우가 직접 읽어 주는 피터 래빗 이야기. 그림이 커서 따라 읽기 좋아요.',
      keys: ['Once upon a time', "Don't go into the garden.", 'What a naughty rabbit!']
    },
    {
      id: 'TPdr2F2-dic', cat: 'story', emoji: '🦁', level: 'A1~A2', dur: '',
      title: "Aesop's Fables — The Grasshopper and the Ants, The Tortoise and the Hare, The Fox and the Crow", channel: 'Little Fox - Kids Stories and Songs',
      why: '짧은 이솝 우화 3편을 쉬운 영어와 예쁜 애니메이션으로 볼 수 있어요.',
      keys: ['Slow and steady wins the race.', 'Can you help me?', 'Thank you for your help.']
    },
    {
      id: 'HwJDpL70c7M', cat: 'story', emoji: '🦊', level: 'A2 · 초급', dur: '5:16',
      title: 'The Fox and the Crow', channel: 'Fairy Tales and Stories for Kids',
      why: '교활한 여우와 까마귀 이야기로 “칭찬에 속지 말자”는 교훈을 배워요.',
      keys: ['Can you sing for me?', 'What a beautiful voice!', "Don't believe flattery."]
    },
    {
      id: '-gdcgnSrUvU', cat: 'story', emoji: '🐷', level: 'A1~A2', dur: '7:01',
      title: 'Three Little Pigs (Bedtime Stories for Kids)', channel: 'Fairy Tales and Stories for Kids',
      why: '아기돼지 삼형제 이야기로 straw · sticks · bricks와 don\'t worry를 익혀요.',
      keys: ['Let me in!', "I'll huff and I'll puff!", "Don't worry."]
    },

    /* ── 기초 문법 ── */
    {
      id: '0Wrv_ZviMEc', cat: 'grammar', emoji: '✏️', level: 'A1 · 왕초보', dur: '1:53',
      title: 'The Sentence Song', channel: 'Scratch Garden',
      why: '영어 문장은 대문자로 시작하고 . ? !로 끝난다는 가장 기본을 노래로 배워요.',
      keys: ['A sentence begins with a capital letter.', 'It ends with a period.', 'Do you like bugs?']
    },
    {
      id: 'xyMrLQ4ZI-4', cat: 'grammar', emoji: '📦', level: 'A1~A2', dur: '2:20',
      title: 'The Prepositions Song', channel: 'Scratch Garden',
      why: 'above · below · in front of · behind · inside · between 위치 전치사를 신나게 익혀요.',
      keys: ['The bat is above the cat.', 'The rocks are inside the box.', 'The fox is between the blocks.']
    },
    {
      id: 'gubPH3WEurg', cat: 'grammar', emoji: '🔗', level: 'A1~A2', dur: '2:52',
      title: 'Contractions! | English Grammar Practice', channel: 'Scratch Garden',
      why: "I'm · don't · can't 처럼 두 단어를 줄여 쓰는 축약형을 쉽게 알려 줘요.",
      keys: ["I am → I'm", "do not → don't", "Let's watch this video."]
    },
    {
      id: 'PZCcRzgrr8Y', cat: 'grammar', emoji: '⭐', level: 'A1 · 왕초보', dur: '1:17',
      title: '"I Am, You Are, He/She Is" Song - Present Simple "To Be"', channel: "Rockin' English Lessons",
      why: 'I am, you are, he is, she is, they are — be동사를 1분 노래로 외워요.',
      keys: ['I am here.', 'He is happy.', 'They are plants.']
    },
    {
      id: 'w9KsTbTdLAE', cat: 'grammar', emoji: '🎵', level: 'A1 · 왕초보', dur: '4:36',
      title: 'Learn the Verb TO BE Song', channel: 'autoenglish',
      why: 'be동사 긍정문 · 의문문 · 부정문(am I? / isn\'t)을 한 곡으로 정리해요.',
      keys: ['I am, you are, she is, he is.', 'Am I? Are you? Is she?', "I'm not, you aren't."]
    },

    /* ── 파닉스 ── */
    {
      id: 'ffeZXPtTGC4', cat: 'phonics', emoji: '🔤', level: 'A1 · 왕초보', dur: '2:53',
      title: 'Phonics Song 2 (new version)', channel: 'KidsTV123',
      why: 'A는 apple, B는 ball… 알파벳 26개의 글자 소리를 그림과 노래로 배워요.',
      keys: ['A is for apple.', 'C is for cat.', 'D is for dog.']
    },
    {
      id: 'wSSlwtED2Yg', cat: 'phonics', emoji: '🍎', level: 'A1 · 왕초보', dur: '3:58',
      title: 'ABC Phonics Song', channel: 'Cocomelon - Nursery Rhymes',
      why: 'A is for Apple처럼 알파벳과 단어를 리듬에 맞춰 따라 부르기 좋아요.',
      keys: ['A is for Apple.', 'B is for Banana.', 'C is for Cake.']
    },
    {
      id: 'VFa0b_IIRac', cat: 'phonics', emoji: '💪', level: 'A1 · 왕초보', dur: '4:50',
      title: 'Workout to the Letter Sounds | Version 2', channel: 'Jack Hartmann Kids Music Channel',
      why: '몸을 움직이며 각 알파벳 소리와 대표 단어를 함께 익혀요.',
      keys: ['Aa /a/ alligator', 'Bb /b/ baby', 'Cc /c/ caterpillar']
    },
    {
      id: 'NK8_Tvu6bJk', cat: 'phonics', emoji: '🔊', level: 'A1~A2', dur: '3:58',
      title: 'Digraphs | Phonics Song for Children', channel: 'Jack Hartmann Kids Music Channel',
      why: 'sh · th · ch · ph · wh처럼 두 글자가 한 소리를 내는 digraph를 배워요.',
      keys: ['sh — shake, shine, shark', 'ch — chair, cheese', 'th — thunder, thumb']
    },
    {
      id: '4TjcT7Gto3U', cat: 'phonics', emoji: '🅰️', level: 'A1~A2', dur: '1:56',
      title: 'The Vowel Song: Long and Short Vowel Sounds', channel: 'Scratch Garden',
      why: 'a · e · i · o · u 모음의 짧은 소리와 긴 소리를 노래로 비교해요.',
      keys: ['short a — apple', 'long a — acorn', 'short e — elephant']
    }
  ]
};

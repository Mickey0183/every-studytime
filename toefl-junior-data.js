/* ═══════════════════════════════════════════════════════════════
   Every Studytime · 🎓 TOEFL Junior 기초 입문 — 문항 데이터
   초4~5 지용이가 TOEFL Junior(토플 주니어) 유형에 처음 익숙해지는 기본 세트.

   · Part 1 Listening Comprehension (듣기)  — 12문항
       교실 안내문 4 · 친구 대화 4 · 짧은 미니 강의 4 (l1~l12)
   · Part 2 Language Form & Meaning (어법·어휘) — 24문항
       이메일 · 안내문 · 짧은 이야기 6편, 글마다 빈칸 (1)~(4) (g1~g6)
   · Part 3 Reading Comprehension (독해) — 12문항
       공지문 · 전단지 · 기사 · 초등 과학 지문 6편, 지문마다 2문항 (r1~r6)
   · 기초 미니 테스트 — Set 1: 듣기 3 + 어법 4 + 독해 3 = 10문항 (mini)
                        Set 2: 새 문제 중심 10문항 (mini2)
                        랜덤: 48문항 중 듣기 3 + 어법 4 + 독해 3을 새로 뽑기 (toefl-junior.js)
   · 총 48문항 (24문항 × 2배 확장, 2026-12-20)

   문항 형식
   - listening group: { id, kind, icon, badge, audio, items:[{ id, q, qKo, choices, ans, ex }] }
   - language  group: { id, kind, icon, title, instruction, passage("{{1}}"~"{{4}}" 빈칸), blanks:[{ no, choices, ans, ex }] }
   - reading   group: { id, kind, icon, title, text, glossary:[{w,m}], items:[{ id, q, qKo, choices, ans, ex }] }
   - ans 은 choices 배열의 0부터 시작하는 위치(정답 번호)
   ═══════════════════════════════════════════════════════════════ */
window.TJ_DATA = {
  version: 1,
  title: 'TOEFL Junior 기초 입문',

  /* 기초 미니 테스트 Set 1(기존): 듣기 3(안내문·대화·강의) + 어법 4(이메일 빈칸) + 독해 3(지문마다 1문항) */
  mini: ['l1-1', 'l3-1', 'l5-1', 'g1-1', 'g1-2', 'g1-3', 'g1-4', 'r1-2', 'r2-2', 'r3-2'],
  /* 기초 미니 테스트 Set 2(새 문제 중심): 듣기 3 + 어법 4 + 독해 3 = 10문항 */
  mini2: ['l7-1', 'l9-1', 'l11-1', 'g4-1', 'g4-3', 'g5-2', 'g6-1', 'r4-2', 'r5-1', 'r6-2'],

  /* 🎬 토플 주니어 추천 영상 — 듣기 · 어법 · 독해 기초 (YouTube oEmbed 로 제목·채널 확인) */
  videoCats: [{"id": "all", "name": "전체", "emoji": "✨"}, {"id": "listening", "name": "듣기", "emoji": "🎧"}, {"id": "language", "name": "어법·어휘", "emoji": "✏️"}, {"id": "reading", "name": "독해", "emoji": "📖"}],
  videos: [
    {
      "id": "0KpnxjgNkmM",
      "cat": "listening",
      "emoji": "🎧",
      "level": "Basic A2",
      "title": "TOEFL LISTENING | Master Toefl Junior | Basic - Level A2 | Unit 1 Main Idea Questions (chapter 1)",
      "channel": "TOEFL JUNIOR",
      "why": "토플 주니어 Basic 듣기 Unit 1 — 중심 내용(Main Idea) 문제를 푸는 방법을 알려 줘요.",
      "keys": [
        "Main Idea 문제",
        "Basic A2",
        "실전 연습"
      ]
    },
    {
      "id": "gDQLsz7EoTo",
      "cat": "listening",
      "emoji": "🎧",
      "level": "Basic A2",
      "title": "TOEFL LISTENING | Master Toefl Junior | Basic - Level A2 | Unit 2 Detail Questions (chapter 1)",
      "channel": "TOEFL JUNIOR",
      "why": "Unit 2 세부 내용(Detail) 문제 — 들은 내용에서 디테일을 찾아내는 연습이에요.",
      "keys": [
        "Detail 문제",
        "세부 내용 찾기",
        "기출 유형 연습"
      ]
    },
    {
      "id": "EvXBO5zUVqI",
      "cat": "listening",
      "emoji": "📝",
      "level": "Basic A2",
      "title": "TOEFL LISTENING | Master Toefl Junior | Basic - Level A2 | Diagnostic Test (13 questions)",
      "channel": "TOEFL JUNIOR",
      "why": "13문항 진단 테스트로 지금 내 듣기 실력을 가볍게 확인해 봐요.",
      "keys": [
        "진단 테스트 13문항",
        "듣기 실력 점검"
      ]
    },
    {
      "id": "7JKA42vMvqA",
      "cat": "listening",
      "emoji": "🎧",
      "level": "실전 풀세트",
      "title": "TOEFL JUNIOR - FULL LISTENING - PRACTICE TEST 1 - QUESTIONS AND ANSWERS",
      "channel": "Mai Online Academy",
      "why": "TOEFL Junior 전체 듣기 Practice Test 1 — 문제와 답·스크립트가 함께 있어요.",
      "keys": [
        "실전 Listening 풀세트",
        "Questions + Answers"
      ]
    },
    {
      "id": "TwuHMeXWJQI",
      "cat": "listening",
      "emoji": "👂",
      "level": "초등 회화 듣기",
      "title": "초등 영어 필수 회화 표현 252개 듣기 [바빠 초등 영어 교과서 필수 표현]",
      "channel": "바빠TV: 이지스에듀",
      "why": "초등 영어 교과서 필수 회화 표현 252개를 귀에 익혀요. 듣기 기본기를 쌓기 좋아요.",
      "keys": [
        "교과서 필수 표현 252개",
        "듣고 따라 말하기"
      ],
      "dur": "1:32:18"
    },
    {
      "id": "0IZLJ8CnS4w",
      "cat": "language",
      "emoji": "✏️",
      "level": "Language A2",
      "title": "Hướng dẫn học TOEFL Junior Basic - Language Form & Meaning_no 01:  Intro & Chapter 1 - Unit 1_part 1",
      "channel": "Passion for English",
      "why": "TOEFL Junior Basic Language Form & Meaning 1강 — 토플 주니어 어법 파트의 기본 구성부터 시작해요.",
      "keys": [
        "Language Form & Meaning",
        "Chapter 1 · Unit 1"
      ]
    },
    {
      "id": "EuzSgbzUF9M",
      "cat": "language",
      "emoji": "🤝",
      "level": "Language A2",
      "title": "TOEFL Junior Basic (A2) - Language _ no 04: Chapter 1 - Unit 2: Agreement",
      "channel": "Passion for English",
      "why": "Chapter 1 Unit 2 Agreement — 주어와 동사의 수 일치를 연습해요.",
      "keys": [
        "주어-동사 수 일치 (Agreement)"
      ]
    },
    {
      "id": "8VP7czL5wpQ",
      "cat": "language",
      "emoji": "⏰",
      "level": "Language A2",
      "title": "TOEFL Junior Basic (A2) - Language _ no 05: Chapter 2 - Unit 1: Tenses",
      "channel": "Passion for English",
      "why": "Chapter 2 Unit 1 Tenses — 영어 시제의 기본을 정리해요.",
      "keys": [
        "Tenses 시제",
        "현재 · 과거 · 미래"
      ]
    },
    {
      "id": "0Wrv_ZviMEc",
      "cat": "language",
      "emoji": "🔤",
      "level": "문장 기초 워밍업",
      "title": "The Sentence Song | English Songs | Scratch Garden",
      "channel": "Scratch Garden",
      "why": "영어 문장은 대문자로 시작하고 문장 부호로 끝난다는 어법의 출발점을 노래로 익혀요.",
      "keys": [
        "A sentence begins with a capital letter.",
        "It ends with a period."
      ],
      "dur": "1:53"
    },
    {
      "id": "gubPH3WEurg",
      "cat": "language",
      "emoji": "🔗",
      "level": "어법 워밍업",
      "title": "Contractions! | English Grammar Practice | Scratch Garden",
      "channel": "Scratch Garden",
      "why": "축약형(I am → I'm, do not → don't)은 토플 주니어 어법 빈칸에 자주 나와요.",
      "keys": [
        "I am → I'm",
        "do not → don't"
      ],
      "dur": "2:52"
    },
    {
      "id": "GctzP7Im5gA",
      "cat": "reading",
      "emoji": "📖",
      "level": "Reading A2",
      "title": "TOEFL Junior Basic (A2) - Reading _ no 01: Intro & Unit 1: Main ideas questions",
      "channel": "Passion for English",
      "why": "TOEFL Junior Basic Reading 1강 — Unit 1 Main ideas 문제로 독해를 시작해요.",
      "keys": [
        "Main ideas 문제",
        "Reading A2"
      ]
    },
    {
      "id": "Cuf3dN1Fnvs",
      "cat": "reading",
      "emoji": "🔍",
      "level": "Reading A2",
      "title": "TOEFL Junior Basic (A2) - Reading _ no 02: Unit 2: Detail questions",
      "channel": "Passion for English",
      "why": "Unit 2 Detail questions — 지문의 세부 정보를 찾는 독해 연습이에요.",
      "keys": [
        "Detail questions",
        "세부 정보 찾기"
      ]
    },
    {
      "id": "lJtLzyfrrts",
      "cat": "reading",
      "emoji": "🔤",
      "level": "Reading A2",
      "title": "TOEFL Junior Basic (A2) - Reading _ no 03: Unit 3: Vocabulary questions",
      "channel": "Passion for English",
      "why": "Unit 3 Vocabulary questions — 문맥 속에서 낱말 뜻을 짐작하는 문제를 풀어요.",
      "keys": [
        "Vocabulary questions",
        "문맥으로 뜻 짐작하기"
      ]
    }
  ],

  parts: [
    /* ───────────────────────── PART 1 · Listening ───────────────────────── */
    {
      id: 'listening', no: 1, emoji: '🎧',
      en: 'Listening Comprehension', ko: '듣기',
      desc: '교실 안내문 · 친구 대화 · 짧은 미니 강의를 듣고 4지선다로 답해요.',
      how: '🔊 재생으로 최대 2번 듣고 답해요. 🐢 천천히로 더 느리게 들을 수도 있어요.',
      groups: [
        {
          id: 'l1', kind: '교실 안내문', icon: '🏫', badge: '안내문 ①',
          audio: "Good morning, class. Tomorrow we will visit the city science museum. Please come to school by 8:30. Don't forget to bring your lunch and a pencil. We will come back to school at 3 o'clock.",
          items: [
            {
              id: 'l1-1',
              q: 'What will the students do tomorrow?',
              qKo: '학생들은 내일 무엇을 할까요?',
              choices: ['Take a math test', 'Visit a science museum', 'Have a picnic in the park', 'Meet a new teacher'],
              ans: 1,
              ex: '선생님이 내일 시티 과학 박물관에 간다고 했어요. visit the city science museum = 시티 과학 박물관을 방문하다. 8시 30분까지 등교하고, 도시락과 연필을 가져오라고 했어요.'
            }
          ]
        },
        {
          id: 'l2', kind: '교실 안내문', icon: '📚', badge: '안내문 ②',
          audio: "Attention, please. The school library will close early today at 2:30. If you want to borrow books, please come before 2 o'clock. The library will open again at 9 tomorrow morning.",
          items: [
            {
              id: 'l2-1',
              q: 'When will the school library close today?',
              qKo: '학교 도서관은 오늘 몇 시에 닫을까요?',
              choices: ['At 9:00 in the morning', 'At 2:00 in the afternoon', 'At 2:30 in the afternoon', 'At 3:00 in the afternoon'],
              ans: 2,
              ex: '오늘 도서관은 2시 30분에 일찍 닫아요(close early today at 2:30). 책을 빌리려면 2시 전에 가야 하고, 내일 아침 9시에 다시 열어요.'
            }
          ]
        },
        {
          id: 'l3', kind: '친구 대화', icon: '⚽', badge: '대화 ①',
          audio: "Boy: Hi, Mina. Do you want to play soccer after school?\nGirl: I'd love to, but I have piano lessons today. How about tomorrow?\nBoy: Tomorrow is okay. Let's meet at the park at four.\nGirl: Great! I'll bring the ball.",
          items: [
            {
              id: 'l3-1',
              q: 'What will the girl do after school today?',
              qKo: '여자아이는 오늘 방과 후에 무엇을 할까요?',
              choices: ['Play soccer with the boy', 'Go to piano lessons', 'Go to the park by herself', 'Buy a new ball'],
              ans: 1,
              ex: 'Mina는 오늘 피아노 교습이 있어요(I have piano lessons today). 그래서 내일 4시에 공원에서 축구를 하기로 하고, 자기가 공을 가져오겠다고 했어요.'
            }
          ]
        },
        {
          id: 'l4', kind: '친구 대화', icon: '🦋', badge: '대화 ②',
          audio: "Girl: Kevin, did you finish your science homework?\nBoy: Not yet. I need to find a picture of a butterfly. Where can I find one?\nGirl: You can use the computer in the school library. There are lots of books about insects, too.\nBoy: Good idea. I'll go there during lunch.",
          items: [
            {
              id: 'l4-1',
              q: 'Where will Kevin go during lunch?',
              qKo: 'Kevin은 점심시간에 어디에 갈까요?',
              choices: ['The art room', 'The school library', 'The science lab', 'The gym'],
              ans: 1,
              ex: 'Kevin은 나비 사진을 찾아야 해요. 친구가 학교 도서관 컴퓨터와 곤충 책을 알려 주었고, Kevin은 점심시간에 도서관에 가기로 했어요(I\'ll go there during lunch).'
            }
          ]
        },
        {
          id: 'l5', kind: '짧은 미니 강의', icon: '🐝', badge: '강의 ①',
          audio: "Today we are going to talk about honeybees. Bees live together in a home called a hive. They are very busy! Some bees collect nectar from flowers. Nectar is a sweet liquid. The bees use it to make honey. Bees also help flowers and fruit trees grow by carrying pollen from one flower to another.",
          items: [
            {
              id: 'l5-1',
              q: 'What is this talk mainly about?',
              qKo: '이 강의는 주로 무엇에 관한 것일까요?',
              choices: ['How honey is made in factories', 'How honeybees live and help plants', 'Why flowers need a lot of water', 'How to build a house for bees'],
              ans: 1,
              ex: '강의는 꿀벌이 벌집(hive)에서 함께 사는 모습, 꽃에서 꿀(nectar)을 모아 꿀을 만드는 일, 꽃가루(pollen)를 옮겨 식물을 돕는 일을 설명해요. 그래서 중심 내용은 「꿀벌이 사는 모습과 식물을 돕는 일」이에요.'
            }
          ]
        },
        {
          id: 'l6', kind: '짧은 미니 강의', icon: '📜', badge: '강의 ②',
          audio: "Long ago, people did not have paper. In ancient Egypt, they wrote on a plant called papyrus. They cut the stems of the plant into thin strips, pressed them together, and dried them in the sun. Papyrus was light and easy to carry, so people used it to write letters, stories, and important records.",
          items: [
            {
              id: 'l6-1',
              q: 'What did ancient Egyptians use to make paper?',
              qKo: '고대 이집트 사람들은 종이를 만들 때 무엇을 사용했을까요?',
              choices: ['Wood from tall trees', 'A plant called papyrus', 'Animal skin', 'Soft gray stone'],
              ans: 1,
              ex: '고대 이집트 사람들은 papyrus(파피루스)라는 식물의 줄기를 얇게 잘라 눌러 햇볕에 말려 종이처럼 썼어요. 가볍고 옮기기 쉬워서 편지·이야기·중요한 기록을 적었답니다.'
            }
          ]
        },
        {
          id: 'l7', kind: '교실 안내문', icon: '🏃', badge: '안내문 ③',
          audio: "Good morning, everyone. This Friday is our school Sports Day. It will start at 9 o'clock on the school playground. Please wear your blue class T-shirt and running shoes. The games will finish at 12 o'clock, and we will eat lunch in our classrooms.",
          items: [
            {
              id: 'l7-1',
              q: 'What should students wear on Sports Day?',
              qKo: '운동회 날 학생들은 무엇을 입어야 할까요?',
              choices: ['Blue class T-shirts and running shoes', 'White school uniforms and boots', 'Warm coats and hats', 'Costumes for a school play'],
              ans: 0,
              ex: '금요일 운동회(Sports Day)는 오전 9시에 학교 운동장에서 시작해서 12시에 끝나요. 파란색 반 티셔츠와 운동화를 신으라고 했어요(wear your blue class T-shirt and running shoes).'
            }
          ]
        },
        {
          id: 'l8', kind: '교실 안내문', icon: '🦕', badge: '안내문 ④',
          audio: "Good afternoon, class. Our bus will leave for the dinosaur museum at 9:00 tomorrow morning. Please arrive at school by 8:40. Inside the museum, you can take pictures, but please do not touch the dinosaur bones. Don't forget to bring a small notebook to write about your favorite dinosaur.",
          items: [
            {
              id: 'l8-1',
              q: 'What must students NOT do inside the museum?',
              qKo: '학생들이 박물관 안에서 하면 안 되는 일은 무엇일까요?',
              choices: ['Take pictures of the dinosaurs', 'Touch the dinosaur bones', 'Write about their favorite dinosaur', 'Bring a small notebook'],
              ans: 1,
              ex: '박물관 안에서 사진을 찍는 건 괜찮지만, 공룡 뼈는 만지면 안 돼요(please do not touch the dinosaur bones). 버스는 내일 아침 9시에 출발하고, 8시 40분까지 학교에 와야 해요.'
            }
          ]
        },
        {
          id: 'l9', kind: '친구 대화', icon: '☔', badge: '대화 ③',
          audio: "Boy: Hi, Jina. Are you ready for the picnic tomorrow?\nGirl: I was, but the weather report says it will rain tomorrow afternoon.\nBoy: Oh no. Then let's have the picnic on Sunday instead. It will be sunny and warm.\nGirl: Sounds good. I'll call the others and tell them.",
          items: [
            {
              id: 'l9-1',
              q: 'Why will the friends change the day of the picnic?',
              qKo: '친구들은 왜 피크닉 날짜를 바꿀까요?',
              choices: ['The boy has a piano lesson tomorrow', 'It will rain tomorrow afternoon', 'The park is closed on Sunday', 'Jina cannot find the picnic basket'],
              ans: 1,
              ex: '일기 예보에서 내일 오후에 비가 온다고 해서(rain tomorrow afternoon) 피크닉을 일요일로 옮겨요. 일요일은 맑고 따뜻할 거라고 했어요.'
            }
          ]
        },
        {
          id: 'l10', kind: '친구 대화', icon: '🪐', badge: '대화 ④',
          audio: "Girl: Mark, did you finish your science project on the solar system?\nBoy: Almost. I made a model of the planets, but I still need to paint Saturn.\nGirl: Saturn is my favorite planet. It has beautiful rings, right?\nBoy: Yes! I'll paint it yellow and brown after dinner.",
          items: [
            {
              id: 'l10-1',
              q: 'What does Mark still need to do for his science project?',
              qKo: 'Mark는 과학 숙제로 아직 무엇을 해야 할까요?',
              choices: ['Buy a book about the solar system', 'Paint the model of Saturn', 'Make a model of the sun', 'Bring his project to school tomorrow'],
              ans: 1,
              ex: 'Mark는 행성 모형을 거의 다 만들었지만 아직 토성(Saturn)에 색을 칠해야 해요(I still need to paint Saturn). 저녁 식사 뒤에 노란색과 갈색으로 칠할 거예요.'
            }
          ]
        },
        {
          id: 'l11', kind: '짧은 미니 강의', icon: '⭐', badge: '강의 ③',
          audio: "Today let's talk about stars. Stars look small because they are very far away from Earth. In fact, most stars are much bigger than our sun. Why do stars seem to twinkle at night? It is because the light from a star passes through the moving air around Earth. So the light bends a little, and we see the star shining again and again.",
          items: [
            {
              id: 'l11-1',
              q: 'Why do stars seem to twinkle at night?',
              qKo: '밤에 별이 반짝여 보이는 까닭은 무엇일까요?',
              choices: ['They move around Earth every night', 'Their light passes through moving air', 'They become bigger on cold nights', 'They are turned on and off in the sky'],
              ans: 1,
              ex: '별이 반짝이는(seem to twinkle) 까닭은 별빛이 지구 주변의 움직이는 공기(moving air)를 지나가면서 조금씩 꺾이기 때문이에요. 별은 아주 멀리 있어서 작아 보일 뿐, 실제로는 태양보다 큰 별이 많아요.'
            }
          ]
        },
        {
          id: 'l12', kind: '짧은 미니 강의', icon: '🐬', badge: '강의 ④',
          audio: "Let's talk about dolphins. Dolphins are mammals, not fish. They swim in the ocean, but they come to the top of the water to breathe air. Dolphins are very smart. They live in groups and help each other when they are in danger. They also talk to each other with clicks and whistles. A baby dolphin stays close to its mother and drinks her milk.",
          items: [
            {
              id: 'l12-1',
              q: 'What is this talk mainly about?',
              qKo: '이 강의는 주로 무엇에 관한 것일까요?',
              choices: ['Why dolphins are fish that live under water', 'How dolphins live and help each other', 'Why the ocean water is salty', 'How to teach a dolphin to jump high'],
              ans: 1,
              ex: '강의는 돌고래가 물고기가 아니라 포유동물(mammals)이라 숨을 쉬러 수면 위로 올라온다는 것, 무리 지어 살며 위험할 때 서로 돕는다는 것, 소리(clicks and whistles)로 이야기한다는 것을 설명해요. 그래서 중심 내용은 「돌고래가 사는 모습과 서로 돕는 일」이에요.'
            }
          ]
        }
      ]
    },

    /* ───────────────────────── PART 2 · Language Form & Meaning ───────────────────────── */
    {
      id: 'language', no: 2, emoji: '✏️',
      en: 'Language Form & Meaning', ko: '어법·어휘',
      desc: '짧은 이메일·안내문·이야기 속 빈칸 (1)~(4)에 들어갈 알맞은 말을 골라요.',
      how: '글 전체를 먼저 읽고, 빈칸마다 알맞은 어법·어휘를 골라요.',
      groups: [
        {
          id: 'g1', kind: '이메일', icon: '✉️',
          title: 'Daniel의 생일 파티 초대',
          instruction: '이메일의 빈칸 (1)~(4)에 들어갈 알맞은 말을 고르세요.',
          passage: "Hi Kevin,\n\nHow are you? I am {{1}} a birthday party on Saturday. I will be ten years old! My family and I will have a small party at the city park {{2}} 2 o'clock. There will be games, pizza, and a big chocolate cake. {{3}} you come to my party? Please tell me by Thursday. I hope we can {{4}} a good time together!\n\nYour friend,\nDaniel",
          blanks: [
            {
              no: 1,
              choices: ['have', 'having', 'has', 'had'],
              ans: 1,
              ex: 'I am 뒤에는 동사를 -ing 모양으로 쓰는 현재진행형이 와요. am having = 「(미리 정한 일을) ~할 거예요」. am have / am has / am had 는 문장이 되지 않아요.'
            },
            {
              no: 2,
              choices: ['in', 'on', 'at', 'for'],
              ans: 2,
              ex: '시각(2 o\'clock) 앞에는 전치사 at을 써요. in은 달·계절, on은 날짜·요일 앞에 씁니다.'
            },
            {
              no: 3,
              choices: ['Are', 'Do', 'Will', 'Did'],
              ans: 2,
              ex: '뒤에 동사원형 come이 오고 「파티에 올래?」라고 미래를 묻고 있으니 Will you ~? 가 알맞아요. Do you come? 은 습관을 묻는 말이 돼요.'
            },
            {
              no: 4,
              choices: ['take', 'make', 'do', 'have'],
              ans: 3,
              ex: 'have a good time = 「좋은 시간을 보내다」라는 굳어진 표현이에요. take / make / do 는 이 표현에 쓰지 않아요.'
            }
          ]
        },
        {
          id: 'g2', kind: '안내문', icon: '📋',
          title: '도서관 이용 시간 안내',
          instruction: '안내문의 빈칸 (1)~(4)에 들어갈 알맞은 말을 고르세요.',
          passage: "Library Notice\n\nDear students,\n\nStarting this Monday, our school library will have new opening hours. The library {{1}} at 8:30 in the morning and closes at 5:00 in the afternoon. On Fridays, it will close one hour {{2}}.\n\nIn the library, please be quiet and do not eat or {{3}} drinks. If you need help, you can ask the librarian. She is very kind and always {{4}} to answer your questions.\n\nThank you!\nSunny Hill Elementary Library",
          blanks: [
            {
              no: 1,
              choices: ['open', 'opens', 'opening', 'to open'],
              ans: 1,
              ex: '주어 The library 가 3인칭 단수이고 뒤의 closes 와 같은 현재 시제예요. 그래서 동사에 -s 를 붙인 opens 가 알맞아요. 「도서관은 아침 8시 30분에 열어요.」'
            },
            {
              no: 2,
              choices: ['early', 'earlier', 'earliest', 'more early'],
              ans: 1,
              ex: '보통보다 「한 시간 더 일찍」 닫는다는 뜻이므로 비교급 earlier 를 써요. one hour earlier = 한 시간 더 일찍.'
            },
            {
              no: 3,
              choices: ['drinking', 'drinks', 'drink', 'drank'],
              ans: 2,
              ex: 'do not 뒤에는 동사원형이 와요. eat 과 drink 를 나란히 써야 하니 do not eat or drink 가 알맞아요.'
            },
            {
              no: 4,
              choices: ['happily', 'happy', 'happiness', 'happier'],
              ans: 1,
              ex: 'be동사 is 뒤에는 형용사가 필요해요. be happy to ~ = 「기꺼이 ~하다」. always happy to answer = 언제나 기꺼이 대답해 줘요. (happily는 부사, happiness는 명사예요.)'
            }
          ]
        },
        {
          id: 'g3', kind: '짧은 이야기', icon: '📖',
          title: 'Tom의 과학 숙제',
          instruction: '이야기의 빈칸 (1)~(4)에 들어갈 알맞은 말을 고르세요.',
          passage: "Tom's Science Project\n\nTom loves insects. Last week, his science teacher asked the class to {{1}} a report about an insect. Tom chose ants. He watched them for three days and wrote down what they did. He learned that ants work together {{2}} carry food to their nest.\n\nOn Friday, Tom showed his report to the class. Everyone listened {{3}} and asked many questions. His teacher said, \"Great work, Tom! Your report is the {{4}} one in the class.\" Tom was very happy.",
          blanks: [
            {
              no: 1,
              choices: ['writing', 'wrote', 'write', 'writes'],
              ans: 2,
              ex: 'ask + 목적어 + to + 동사원형 = 「~에게 …하라고 요청하다」. to 뒤에는 동사원형 write 가 와요.'
            },
            {
              no: 2,
              choices: ['or', 'but', 'and', 'so'],
              ans: 2,
              ex: '「함께 일하고, 먹이를 옮긴다」처럼 두 가지 동작을 나란히 이어 주니 and 가 알맞아요. but(그러나) · or(또는) · so(그래서)는 뜻이 맞지 않아요.'
            },
            {
              no: 3,
              choices: ['careful', 'carefully', 'care', 'caring'],
              ans: 1,
              ex: '동사 listened(들었다)를 어떻게 했는지 꾸며 주려면 부사 carefully 가 필요해요. listened carefully = 주의 깊게 들었다.'
            },
            {
              no: 4,
              choices: ['good', 'better', 'best', 'well'],
              ans: 2,
              ex: '「반에서 가장 좋은 보고서」처럼 여럿을 비교할 때는 the + 최상급 best 를 써요. good(원급) – better(비교급) – best(최상급).'
            }
          ]
        },
        {
          id: 'g4', kind: '안내문', icon: '🎨',
          title: '방과후 동아리 안내',
          instruction: '안내문의 빈칸 (1)~(4)에 들어갈 알맞은 말을 고르세요.',
          passage: "After-School Club Notice\n\nDear students,\n\nOur school will start new after-school clubs {{1}} Monday. You can choose one club from art, robot, and cooking. The robot club will meet {{2}} the science room every Tuesday. If you want to join the cooking club, please bring your own apron. All clubs finish at 5 o'clock, {{3}} please go home right away after your club. We hope you will {{4}} new friends and have a great time!\n\nSunny Hill Elementary School",
          blanks: [
            {
              no: 1,
              choices: ['in', 'on', 'at', 'to'],
              ans: 1,
              ex: '요일(Monday) 앞에는 전치사 on을 써요. 「월요일에 시작해요」 = will start … on Monday. in은 달·계절, at은 시각 앞에 씁니다.'
            },
            {
              no: 2,
              choices: ['in', 'on', 'of', 'to'],
              ans: 0,
              ex: '「과학실 안에서」처럼 공간 안을 뜻할 때는 in을 써요. meet in the science room = 과학실에서 모여요. on은 표면 위, of는 「~의」, to는 「~로」예요.'
            },
            {
              no: 3,
              choices: ['but', 'so', 'or', 'because'],
              ans: 1,
              ex: '「모든 동아리가 5시에 끝난다」는 이유 때문에 「바로 집에 가세요」라는 결과가 이어져요. 그래서 so(그래서)가 알맞아요. but(그러나) · or(또는) · because(왜냐하면)는 순서가 맞지 않아요.'
            },
            {
              no: 4,
              choices: ['make', 'do', 'get', 'take'],
              ans: 0,
              ex: 'make friends = 「친구를 사귀다」라는 굳어진 표현이에요. do · get · take는 friends와 함께 쓰지 않아요.'
            }
          ]
        },
        {
          id: 'g5', kind: '이메일', icon: '⛺',
          title: '사촌 Minho의 주말 캠핑 초대',
          instruction: '이메일의 빈칸 (1)~(4)에 들어갈 알맞은 말을 고르세요.',
          passage: "Hi Jiyong,\n\nHow are you? My family is going camping this weekend. We will sleep in a tent {{1}} the river. My dad bought a new tent, and it is much {{2}} than our old one. On Saturday night, we will make a campfire and roast marshmallows. I hope you can come with us! Please text me {{3}} Friday. Don't forget to bring a warm jacket, {{4}} it will be cold at night.\n\nSee you soon,\nMinho",
          blanks: [
            {
              no: 1,
              choices: ['by', 'on', 'with', 'of'],
              ans: 0,
              ex: 'by the river = 「강가에, 강 옆에」. 장소 가까이에 있다는 뜻으로 by를 써요. on은 표면 위, with는 「~와 함께」, of는 「~의」예요.'
            },
            {
              no: 2,
              choices: ['big', 'bigger', 'biggest', 'more big'],
              ans: 1,
              ex: 'than과 함께 새 텐트와 옛날 텐트를 비교하니 비교급 bigger가 필요해요. much bigger = 훨씬 더 큰. big – bigger – biggest.'
            },
            {
              no: 3,
              choices: ['after', 'before', 'from', 'since'],
              ans: 1,
              ex: '「금요일 전에」는 before Friday예요. after는 ~후, from은 ~부터, since는 ~이래로라서 뜻이 맞지 않아요.'
            },
            {
              no: 4,
              choices: ['so', 'but', 'because', 'or'],
              ans: 2,
              ex: '「밤에 추울 거예요」는 따뜻한 재킷을 가져와야 하는 이유예요. 그래서 because(왜냐하면)가 알맞아요. so를 쓰면 이유와 결과가 거꾸로 되어 뜻이 어색해요.'
            }
          ]
        },
        {
          id: 'g6', kind: '짧은 이야기', icon: '🐙',
          title: '신기한 바다 동물, 문어',
          instruction: '이야기의 빈칸 (1)~(4)에 들어갈 알맞은 말을 고르세요.',
          passage: "Amazing Animals: The Octopus\n\nThe octopus is a very special sea animal. It has eight arms, and each arm has many small suckers. The octopus can change its color to {{1}} from bigger animals. When it is afraid, it also shoots black ink into the water. The ink makes it {{2}} for the enemy to see the octopus. Octopuses are {{3}} at hiding in rocks and coral. They can even open a jar to get food inside! The next time you see an octopus, look {{4}} at its amazing arms.",
          blanks: [
            {
              no: 1,
              choices: ['hide', 'hides', 'hidden', 'hiding'],
              ans: 0,
              ex: '「~하기 위해」라는 목적을 나타내는 to 뒤에는 동사원형이 와요. to hide from = ~로부터 숨기 위해.'
            },
            {
              no: 2,
              choices: ['hard', 'easy', 'fun', 'weak'],
              ans: 0,
              ex: '검은 먹물이 적이 문어를 보기 어렵게 만들어요. make it hard for A to see = A가 보기 어렵게 만들다. easy를 넣으면 「보기 쉽게 만든다」가 되어 먹물을 쏘는 이유와 반대가 돼요.'
            },
            {
              no: 3,
              choices: ['good', 'well', 'carefully', 'quickly'],
              ans: 0,
              ex: 'be good at + 동사-ing = 「~을 잘하다」. good은 be동사 뒤에 오는 형용사예요. well · carefully · quickly는 동사를 꾸미는 부사라 이 자리에 오지 않아요.'
            },
            {
              no: 4,
              choices: ['careful', 'carefully', 'care', 'caring'],
              ans: 1,
              ex: '동사 look(보다)을 어떻게 보는지 꾸며 주려면 부사 carefully가 필요해요. look carefully at = ~을 자세히 보다.'
            }
          ]
        }
      ]
    },

    /* ───────────────────────── PART 3 · Reading ───────────────────────── */
    {
      id: 'reading', no: 3, emoji: '📖',
      en: 'Reading Comprehension', ko: '독해',
      desc: '학교 공지문 · 안내 전단지 · 짧은 과학 지문을 읽고 주제·세부사항·어휘를 찾아요.',
      how: '지문을 천천히 읽고, 질문으로 돌아가 답을 찾아요.',
      groups: [
        {
          id: 'r1', kind: '학교 공지문', icon: '🏫',
          title: 'School Garden Day',
          text: "Dear Parents and Students,\n\nOur school will have Garden Day on Friday, May 15. All students will work in the school garden from 9:00 a.m. to 12:00 p.m. We need your help! Please bring a hat and a bottle of water. Students in grade 4 will plant flowers. Students in grade 5 will water the plants.\n\nWe will have lunch together in the garden at 12:30. If it rains, Garden Day will be on Monday, May 18.\n\nThank you,\nMs. Han (Science Teacher)",
          glossary: [
            { w: 'garden', m: '정원, 텃밭' },
            { w: 'plant', m: '심다' },
            { w: 'water', m: '물을 주다' }
          ],
          items: [
            {
              id: 'r1-1',
              q: 'What is this notice mainly about?',
              qKo: '이 공지문은 주로 무엇에 관한 것일까요?',
              choices: ['A school trip to a flower farm', 'A plan for Garden Day at school', 'How to grow flowers at home', 'A new lunch menu for students'],
              ans: 1,
              ex: '5월 15일 금요일에 열리는 School Garden Day(정원의 날) 안내예요. 언제·어디서·무엇을 하는지, 준비물과 비 오는 날 일정까지 알려 주고 있어요.'
            },
            {
              id: 'r1-2',
              q: 'What will students in grade 4 do?',
              qKo: '4학년 학생들은 무엇을 할까요?',
              choices: ['Water the plants', 'Plant flowers', 'Make lunch for the class', 'Bring hats for everyone'],
              ans: 1,
              ex: 'Students in grade 4 will plant flowers.(4학년은 꽃을 심어요) 5학년은 식물에 물을 줘요(water the plants).'
            }
          ]
        },
        {
          id: 'r2', kind: '안내 전단지', icon: '🧑‍🍳',
          title: 'Weekend Cooking Class for Kids',
          text: "Do you like to cook? Come to our Weekend Cooking Class for Kids!\n\nWhen: Every Saturday, 10:00 – 11:30 a.m.\nWhere: Sunflower Community Center (2nd floor)\nWhat: Learn to make sandwiches, fruit salad, and cookies\nCost: Free! All food and tools are provided.\nAge: 9 to 12 years old\n\nPlease call 555-0142 or visit the front desk to sign up. There are only 12 seats, so sign up early!\n\nYou don't need to bring anything. Just come in comfortable clothes — you may get a little flour on them!",
          glossary: [
            { w: 'free', m: '무료의' },
            { w: 'sign up', m: '신청하다' },
            { w: 'seat', m: '자리' },
            { w: 'flour', m: '밀가루' }
          ],
          items: [
            {
              id: 'r2-1',
              q: 'What is the purpose of this flyer?',
              qKo: '이 전단지는 무엇을 알리기 위한 것일까요?',
              choices: ['To sell cooking tools for kids', 'To invite kids to a weekend cooking class', 'To find a new cooking teacher', 'To tell parents about school lunch'],
              ans: 1,
              ex: '「Do you like to cook? Come to our Weekend Cooking Class for Kids!」처럼 아이들을 주말 요리 교실에 초대하는 전단지예요.'
            },
            {
              id: 'r2-2',
              q: 'Which is true about the cooking class?',
              qKo: '요리 교실에 대한 설명으로 맞는 것은?',
              choices: ['It is on Sunday mornings.', 'It costs 12 dollars to join.', 'It is free and has only 12 seats.', 'Students must bring their own food.'],
              ans: 2,
              ex: 'Cost: Free! All food and tools are provided.(무료, 음식과 도구는 준비돼 있어요) 그리고 only 12 seats(자리가 12개뿐)라고 했어요. 토요일 오전 10시~11시 30분, 9~12세 대상이에요.'
            }
          ]
        },
        {
          id: 'r3', kind: '과학 지문', icon: '🍂',
          title: 'Why Do Leaves Change Color in Fall?',
          text: "In fall, the leaves of many trees change from green to yellow, orange, and red. Why does this happen?\n\nIn spring and summer, leaves are green because they have a green substance called chlorophyll. Chlorophyll helps plants make food from sunlight. When fall comes, there is less sunlight and the days get cooler. Trees stop making food, so the chlorophyll slowly goes away. Then the yellow and orange colors that were hidden inside the leaves begin to show. Some trees, like maples, also make red colors in fall.\n\nSoon the leaves fall to the ground. In spring, new green leaves will grow again.",
          glossary: [
            { w: 'chlorophyll', m: '엽록소 (잎을 초록색으로 만드는 물질)' },
            { w: 'sunlight', m: '햇빛' },
            { w: 'hidden', m: '숨겨진, 보이지 않던' }
          ],
          items: [
            {
              id: 'r3-1',
              q: 'Why do leaves stop being green in fall?',
              qKo: '가을에 나뭇잎은 왜 초록색이 아니게 될까요?',
              choices: ['Trees make more chlorophyll in fall.', 'There is less sunlight and trees stop making food.', 'Leaves get too much water from the rain.', 'New green leaves start to grow in fall.'],
              ans: 1,
              ex: '가을이 되면 햇빛이 줄고 날이 서늘해져서 나무가 양분 만들기를 멈춰요. 그러면 엽록소(chlorophyll)가 서서히 사라지고, 잎 속에 숨어 있던 노랑·주황색이 드러난답니다.'
            },
            {
              id: 'r3-2',
              q: 'In the passage, the word "hidden" is closest in meaning to —',
              qKo: '지문에서 hidden과 뜻이 가장 가까운 것은?',
              choices: ['not seen', 'very bright', 'completely new', 'cold and wet'],
              ans: 0,
              ex: 'hidden 은 hide(숨기다)의 과거분사로 「숨겨진, 보이지 않는」이라는 뜻이에요. 그래서 not seen(보이지 않는)과 뜻이 가장 가까워요.'
            }
          ]
        },
        {
          id: 'r4', kind: '체험 안내문', icon: '🐠',
          title: 'School Trip to the Blue Ocean Aquarium',
          text: "Dear Grade 4 Families,\n\nOn Thursday, June 11, Grade 4 students will visit the Blue Ocean Aquarium. The school bus will leave at 8:30 a.m. and come back to school by 3:00 p.m.\n\nStudents will see penguins, sea turtles, and a giant octopus. They will also watch a dolphin show at 11:00 a.m. and eat lunch near the shark tunnel. Each student should bring a lunch box and a water bottle. Please wear comfortable shoes because we will walk a lot.\n\nIf you have questions, please call Ms. Park at 555-0193.\n\nMs. Park (Grade 4 Teacher)",
          glossary: [
            { w: 'aquarium', m: '수족관' },
            { w: 'penguin', m: '펭귄' },
            { w: 'tunnel', m: '터널, 지하 통로' },
            { w: 'comfortable', m: '편안한' }
          ],
          items: [
            {
              id: 'r4-1',
              q: 'What will students watch at 11:00 a.m.?',
              qKo: '학생들은 오전 11시에 무엇을 볼까요?',
              choices: ['A dolphin show', 'A penguin show', 'A shark feeding', 'A sea turtle race'],
              ans: 0,
              ex: '지문에 They will also watch a dolphin show at 11:00 a.m.라고 했어요. 펭귄·바다거북·문어도 보지만, 11시에 하는 건 돌고래 쇼예요.'
            },
            {
              id: 'r4-2',
              q: 'Why should students wear comfortable shoes?',
              qKo: '학생들은 왜 편안한 신발을 신어야 할까요?',
              choices: ['Because the bus will leave very early', 'Because they will walk a lot', 'Because it will rain all day', 'Because they will swim in the water'],
              ans: 1,
              ex: '지문에 Please wear comfortable shoes because we will walk a lot(많이 걸을 거라서 편안한 신발을 신으세요)이라고 했어요.'
            }
          ]
        },
        {
          id: 'r5', kind: '학교 신문 기사', icon: '📰',
          title: 'Students Plant 100 Trees at Sunny Hill Park',
          text: "Sunny Hill News — April 22\n\nLast Saturday, more than 50 students and their families came to Sunny Hill Park to plant trees. The group planted 100 young trees along the walking path. Mr. Kim, the science teacher, showed students how to put a tree in the ground and water it.\n\nMany students said they were tired but happy. \"One day these trees will be taller than our school building,\" said Jina, a fourth-grade student. The school plans to plant more trees at the park every spring.\n\nThe school newspaper is looking for new writers! Come to the library on Tuesday at lunchtime if you want to join.",
          glossary: [
            { w: 'plant', m: '심다' },
            { w: 'path', m: '길, 산책로' },
            { w: 'ground', m: '땅' },
            { w: 'writer', m: '기자, 글쓴이' }
          ],
          items: [
            {
              id: 'r5-1',
              q: 'How many trees did the group plant?',
              qKo: '사람들은 나무를 모두 몇 그루 심었을까요?',
              choices: ['50', '100', '150', '22'],
              ans: 1,
              ex: '지문에 The group planted 100 young trees(100그루의 어린 나무를 심었어요)라고 했어요. 50은 나무 수가 아니라 함께 온 학생과 가족의 수(50명 이상)예요.'
            },
            {
              id: 'r5-2',
              q: 'What is the last paragraph mainly about?',
              qKo: '마지막 문단은 주로 무엇에 관한 것일까요?',
              choices: ['How to water young trees', 'Inviting students to join the school newspaper', 'Where to buy new trees for the park', 'A new science teacher at Sunny Hill'],
              ans: 1,
              ex: '마지막 문단은 The school newspaper is looking for new writers!라고 하며 학교 신문 기자를 뽑는다고 알리고, 화요일 점심때 도서관으로 오라고 권해요.'
            }
          ]
        },
        {
          id: 'r6', kind: '과학 지문', icon: '🐪',
          title: 'Why Do Camels Have Humps?',
          text: "Camels are famous for their humps, but a hump is not full of water. It is full of fat. The fat gives the camel energy when there is little food in the desert.\n\nCamels can survive for many days without drinking water. They save water in their bodies. When a camel breathes out, a special nose keeps much of the water from leaving its body. A camel can also drink about 100 liters of water in just ten minutes!\n\nMost people think a camel's hump holds water, but scientists say this is not true. The fat in the hump helps the camel live in a hot, dry place.",
          glossary: [
            { w: 'hump', m: '혹' },
            { w: 'fat', m: '지방' },
            { w: 'desert', m: '사막' },
            { w: 'survive', m: '살아남다' },
            { w: 'breathe', m: '숨을 쉬다' },
            { w: 'liter', m: '리터' }
          ],
          items: [
            {
              id: 'r6-1',
              q: 'What is inside a camel\'s hump?',
              qKo: '낙타의 혹 안에 들어 있는 것은 무엇일까요?',
              choices: ['Water', 'Fat', 'Sand', 'Air'],
              ans: 1,
              ex: '지문에 a hump is not full of water. It is full of fat.(혹은 물이 가득한 게 아니라 지방이 가득해요)라고 했어요. 혹 속의 지방은 먹이가 적을 때 낙타에게 힘(energy)을 줘요.'
            },
            {
              id: 'r6-2',
              q: 'In the passage, the word "survive" is closest in meaning to —',
              qKo: '지문에서 survive와 뜻이 가장 가까운 것은?',
              choices: ['stay alive', 'run fast', 'find water', 'sleep all day'],
              ans: 0,
              ex: 'survive는 「살아남다, 계속 살아 있다(stay alive)」라는 뜻이에요. 낙타가 물을 마시지 않고 여러 날을 살아남을 수 있다고 했어요.'
            }
          ]
        }
      ]
    }
  ]
};

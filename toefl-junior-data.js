/* ═══════════════════════════════════════════════════════════════
   Every Studytime · 🎓 TOEFL Junior 기초 입문 — 문항 데이터
   초4~5 지용이가 TOEFL Junior(토플 주니어) 유형에 처음 익숙해지는 기본 세트.

   · Part 1 Listening Comprehension (듣기)  — 6문항
       교실 안내문 2 · 친구 대화 2 · 짧은 미니 강의 2
   · Part 2 Language Form & Meaning (어법·어휘) — 12문항
       이메일 · 안내문 · 짧은 이야기, 글마다 빈칸 (1)~(4)
   · Part 3 Reading Comprehension (독해) — 6문항
       학교 공지문 · 안내 전단지 · 초등 과학 지문, 지문마다 2문항
   · 기초 미니 테스트 — 듣기 3 + 어법 4 + 독해 3 = 10문항 (mini 배열의 문제 id 순서)

   문항 형식
   - listening group: { id, kind, icon, badge, audio, items:[{ id, q, qKo, choices, ans, ex }] }
   - language  group: { id, kind, icon, title, instruction, passage("{{1}}"~"{{4}}" 빈칸), blanks:[{ no, choices, ans, ex }] }
   - reading   group: { id, kind, icon, title, text, glossary:[{w,m}], items:[{ id, q, qKo, choices, ans, ex }] }
   - ans 은 choices 배열의 0부터 시작하는 위치(정답 번호)
   ═══════════════════════════════════════════════════════════════ */
window.TJ_DATA = {
  version: 1,
  title: 'TOEFL Junior 기초 입문',

  /* 기초 미니 테스트: 듣기 3(안내문·대화·강의) + 어법 4(이메일 빈칸) + 독해 3(지문마다 1문항) */
  mini: ['l1-1', 'l3-1', 'l5-1', 'g1-1', 'g1-2', 'g1-3', 'g1-4', 'r1-2', 'r2-2', 'r3-2'],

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
        }
      ]
    }
  ]
};

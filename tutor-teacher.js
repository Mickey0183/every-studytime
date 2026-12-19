/* ═══════════════════════════════════════════════════════════════
   Every Studytime · 👩‍🏫 AI 외국인 영어 선생님 (tutor-teacher.js)
   ───────────────────────────────────────────────────────────────
   10살 Kevin(지용이, 초4)을 위한 원어민 영어 선생님 1:1 스피킹 수업.
   · 선생님 2명: Ms. Emma(미국 · 여성) / Mr. Alex(영국 · 남성)
   · 10개 주제 + 자유 주제(직접 입력)
   · 4단계 수업: Warm-up → Key Expressions → Topic Talk → Wrap-up
   · 화상 수업 스테이지: Speaking / Listening to Kevin... / Thinking... / Great Job!
   · Web Speech API 마이크 + 키보드 입력, 원어민 TTS(성별 매칭 · 속도 0.8/0.95/1.1x)
   · Apps Script `english_tutor`(Gemini)가 배포되면 자동으로 AI 라이브,
     아니면 내장 스마트 튜터 엔진으로 끊김 없이 수업이 이어집니다.
   · Wrap-up 완료 시 기존 addTickets() · scheduleAutoSync() 로 🎟️ 버스 티켓 +1장.
   index.html 의 renderAll()/renderTutor() 훅(tutorViewHtml·tutorSubHtml)에 연결됩니다.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var KEY = 'jiyong.tutor.v1';
  var MAXH = 20;

  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function toast(m) { if (typeof window.toast === 'function') window.toast(m); }
  function nowIso() { return new Date().toISOString(); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function fmtWhen(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function countWords(s) { var t = String(s || '').trim(); return t ? t.split(/\s+/).length : 0; }
  function normWords(s) {
    return String(s || '').toLowerCase()
      .replace(/\bi['’]m\b/g, 'i am').replace(/\b(it|that|what|there)['’]s\b/g, '$1 is')
      .replace(/\blet['’]s\b/g, 'let us').replace(/n['’]t\b/g, ' not')
      .replace(/\bcan['’]t\b/g, 'can not').replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/).filter(Boolean);
  }
  function matchRatio(target, said) {
    var t = normWords(target), s = normWords(said);
    if (!t.length || !s.length) return 0;
    var pool = s.slice(), hit = 0;
    for (var i = 0; i < t.length; i++) {
      var idx = pool.indexOf(t[i]);
      if (idx >= 0) { hit++; pool.splice(idx, 1); }
    }
    return hit / t.length;
  }
  function ticketsNow() { try { return (typeof TR !== 'undefined' && TR && Number(TR.tickets)) || 0; } catch (e) { return 0; } }

  /* ═══════════════ 선생님 · 속도 ═══════════════ */
  var TEACHERS = {
    emma: {
      id: 'emma', name: 'Ms. Emma', flag: '🇺🇸', country: '미국', from: 'California, USA',
      img: 'assets/tutor-emma.png', tagline: '밝고 다정한 선생님', lang: 'en-US', pitch: 1.05,
      voice: /Samantha|Google US English|Aria|Jenny|Zira|Michelle|Karen|Moira|Tessa|Victoria|Female|Susan|Allison|Ava|Serena|Kate|Stephanie|Ivy|Joanna|Kendra|Salli|Nicole|Amy/i
    },
    alex: {
      id: 'alex', name: 'Mr. Alex', flag: '🇬🇧', country: '영국', from: 'London, UK',
      img: 'assets/tutor-alex.png', tagline: '재미있고 힘을 북돋아 주는 선생님', lang: 'en-GB', pitch: 0.88,
      voice: /Male|Daniel|Alex|David|Matthew|Mark|Guy|Ryan|Andrew|Brian|Arthur|Tom|Oliver|George|James|Graham|Fred|Aaron|Gordon|Rishi|Rocko/i
    }
  };
  /* 여성 영어 음성 이름 (explicit) — Mr. Alex 선택 시 제외, Ms. Emma 선택 시 우선 */
  var FEMALE_VOICE = /Female|Samantha|Zira|Aria|Jenny|Michelle|Karen|Moira|Tessa|Victoria|Susan|Allison|Ava|Serena|Kate|Stephanie|Google US English|Ivy|Joanna|Kendra|Kimberly|Salli|Nicole|Emma|Amy|Libby|Sonia|Natasha|Clara|Catherine|Martha|Marnie|Fiona|Veena|Tiffany/i;
  /* 남성 영어 음성 이름 — 기기(getVoices)마다 이름이 달라서 넉넉하게 잡아요 */
  var MALE_VOICE = /Male|Daniel|Alex|David|Matthew|Mark|Guy|Ryan|Andrew|Brian|Arthur|Tom|Oliver|George|James|Graham|Fred|Aaron|Gordon|Rishi|Rocko|Microsoft (David|Mark|Guy|Ryan|Andrew|Brian)/i;
  /* Mr. Alex 남성 음성을 못 찾았을 때(기본 여성 음성만 있는 기기) 낮춰 쓰는 중저음 pitch */
  var ALEX_FALLBACK_PITCH = 0.82, ALEX_MALE_PITCH = 0.88, EMMA_PITCH = 1.05;
  var RATES = [0.8, 0.95, 1.1];
  var STEPNAMES = ['Warm-up', 'Key Expressions', 'Topic Talk', 'Wrap-up'];
  var STEPICONS = ['👋', '📖', '💬', '🎉'];

  /* ═══════════════ 주제 10개 ═══════════════ */
  var TOPICS = [
    {
      id: 'buses', emoji: '🚌', en: 'Buses & Transport', ko: '버스와 교통', tag: 'Kevin 추천 ⭐',
      blurb: '버스·지하철·타는 방법을 영어로 말해요',
      keywords: ['bus', 'buses', 'subway', 'train', 'ride', 'station', 'driver', 'route', 'ticket', 'stop', 'seat', 'walk', 'car', 'school', 'window'],
      warm: {
        say: "Hi Kevin! I'm {name}, your English teacher. I know you love buses! Today let's talk about buses and transport.",
        sayKo: "안녕 Kevin! 나는 {name} 영어 선생님이야. 버스를 정말 좋아한다고 들었어! 오늘은 버스와 교통에 대해 이야기해 보자.",
        q: 'How do you usually go to school?', qKo: '학교에 보통 어떻게 가요?',
        hints: ['I go to school by bus.', 'My dad drives me to school.', 'I walk to school with my family.']
      },
      key: [
        { en: 'I go to school by bus.', ko: '나는 버스를 타고 학교에 가요.', ex: 'I go to school by bus every morning.' },
        { en: 'The bus stops in front of my school.', ko: '버스는 우리 학교 앞에 정차해요.', ex: 'The bus stops in front of my school.' },
        { en: 'It takes about fifteen minutes.', ko: '약 15분 걸려요.', ex: 'How long does it take? — It takes about fifteen minutes.' }
      ],
      talk: [
        { q: 'What is your favorite way to travel?', qKo: '가장 좋아하는 이동 방법은 뭐예요?', hints: ['I like to ride the bus.', 'I like to take the subway.', 'I like to go by car with my family.'] },
        { q: 'Why do you like buses?', qKo: '버스가 왜 좋아요?', hints: ['I like buses because they are big and fun.', 'I can see many places from the window.', 'The bus driver is very kind.'] },
        { q: 'What can you see from the bus window?', qKo: '버스 창밖으로 무엇이 보여요?', hints: ['I can see shops and trees.', 'I can see many cars and people.', 'I can see my school from the bus.'] },
        { q: 'Tell me about the last time you rode a bus.', qKo: '마지막으로 버스를 탔던 일을 말해 주세요.', hints: ['Last Sunday, I rode a bus with my mom.', 'I rode the bus to my friend\'s house.', 'Yesterday, I took the bus to school.'] },
        { q: 'Where do you want to go by bus next?', qKo: '다음에 버스를 타고 어디에 가고 싶어요?', hints: ['I want to go to the big park by bus.', 'I want to ride a bus to the beach.', 'I want to go to Seoul with my family.'] }
      ]
    },
    {
      id: 'school', emoji: '🏫', en: 'School & Friends', ko: '학교와 친구',
      blurb: '좋아하는 과목과 친구 이야기',
      keywords: ['school', 'class', 'teacher', 'friend', 'friends', 'subject', 'math', 'english', 'science', 'lunch', 'playground', 'homework', 'study', 'read', 'book'],
      warm: {
        say: "Hello Kevin! I'm {name}. I'm so happy to see you today! Let's talk about school and friends.",
        sayKo: "안녕 Kevin! 나는 {name} 선생님이야. 오늘 만나서 정말 반가워! 학교와 친구에 대해 이야기해 보자.",
        q: 'How was your day at school today?', qKo: '오늘 학교는 어땠어요?',
        hints: ['My day at school was fun.', 'It was good. I played with my friends.', 'I learned math and English today.']
      },
      key: [
        { en: 'My favorite subject is science.', ko: '내가 가장 좋아하는 과목은 과학이에요.', ex: 'My favorite subject is science because it is fun.' },
        { en: 'I play with my friends at recess.', ko: '쉬는 시간에 친구들과 놀아요.', ex: 'I play with my friends at recess.' },
        { en: 'My teacher is very kind.', ko: '우리 선생님은 아주 친절해요.', ex: 'My teacher is very kind and funny.' }
      ],
      talk: [
        { q: 'What is your favorite subject at school?', qKo: '학교에서 가장 좋아하는 과목은 뭐예요?', hints: ['My favorite subject is math.', 'I like English because we play games.', 'I like science class the best.'] },
        { q: 'Who is your best friend, and what do you do together?', qKo: '가장 친한 친구는 누구이고, 같이 뭐 해요?', hints: ['My best friend is Minjun. We play soccer together.', 'I play games with my friend after school.', 'We read books and talk together.'] },
        { q: 'What do you do at lunch time?', qKo: '점심시간에는 무엇을 해요?', hints: ['I eat lunch with my friends.', 'I talk and play with my friends at lunch.', 'I eat rice and kimchi for lunch.'] },
        { q: 'Tell me about your favorite teacher.', qKo: '좋아하는 선생님에 대해 말해 주세요.', hints: ['My favorite teacher is kind and funny.', 'My English teacher helps me a lot.', 'My teacher tells fun stories.'] },
        { q: 'What do you want to learn at school this year?', qKo: '올해 학교에서 무엇을 배우고 싶어요?', hints: ['I want to learn more English.', 'I want to learn about space.', 'I want to do more science experiments.'] }
      ]
    },
    {
      id: 'games', emoji: '🎮', en: 'Games & Hobbies', ko: '게임과 취미',
      blurb: '좋아하는 게임과 취미 이야기',
      keywords: ['game', 'games', 'play', 'computer', 'phone', 'lego', 'block', 'blocks', 'puzzle', 'read', 'draw', 'hobby', 'weekend', 'fun', 'win', 'minecraft'],
      warm: {
        say: "Hi Kevin! I'm {name}. I love hearing about games and hobbies! Let's talk about what you like to do for fun.",
        sayKo: "안녕 Kevin! 나는 {name} 선생님이야. 게임과 취미 이야기를 듣는 걸 정말 좋아해! 재미있게 하는 일에 대해 이야기해 보자.",
        q: 'What do you like to do after school?', qKo: '방과 후에 무엇을 하는 것을 좋아해요?',
        hints: ['I like to play games after school.', 'I play with Lego.', 'I read books and draw pictures.']
      },
      key: [
        { en: 'I like playing computer games.', ko: '나는 컴퓨터 게임을 하는 것을 좋아해요.', ex: 'I like playing computer games on weekends.' },
        { en: 'My hobby is building with Lego.', ko: '내 취미는 레고로 만드는 거예요.', ex: 'My hobby is building with Lego.' },
        { en: 'It is really fun and exciting.', ko: '아주 재미있고 신나요.', ex: 'It is really fun and exciting.' }
      ],
      talk: [
        { q: 'What is your favorite game right now?', qKo: '요즘 가장 좋아하는 게임은 뭐예요?', hints: ['My favorite game is Minecraft.', 'I like games about buses and driving.', 'My favorite game is a soccer game.'] },
        { q: 'Why do you like that game?', qKo: '왜 그 게임을 좋아해요?', hints: ['I like it because I can build things.', 'It is fun and exciting.', 'I can play with my friends.'] },
        { q: 'What is your other hobby?', qKo: '또 다른 취미는 뭐예요?', hints: ['I like drawing buses.', 'I like reading books.', 'I like playing soccer.'] },
        { q: 'Do you play games alone or with friends?', qKo: '게임을 혼자 해요, 친구와 함께 해요?', hints: ['I play games with my friends.', 'Sometimes I play alone and sometimes with my brother.', 'I play with my dad on weekends.'] },
        { q: 'What new hobby do you want to try?', qKo: '새로 해 보고 싶은 취미는 뭐예요?', hints: ['I want to try making a robot.', 'I want to learn guitar.', 'I want to try drawing comics.'] }
      ]
    },
    {
      id: 'food', emoji: '🍔', en: 'Food & Ordering', ko: '음식과 주문하기',
      blurb: '좋아하는 음식과 식당에서 주문하기',
      keywords: ['food', 'eat', 'ate', 'hamburger', 'pizza', 'chicken', 'rice', 'noodles', 'drink', 'juice', 'water', 'milk', 'order', 'menu', 'restaurant', 'hungry', 'delicious', 'cook', 'sandwich', 'egg'],
      warm: {
        say: "Hi Kevin! I'm {name}. I'm a little hungry today! Let's talk about food and ordering.",
        sayKo: "안녕 Kevin! 나는 {name} 선생님이야. 오늘은 나도 조금 배가 고프네! 음식과 주문하기에 대해 이야기해 보자.",
        q: 'What did you eat for breakfast today?', qKo: '오늘 아침으로 뭐 먹었어요?',
        hints: ['I ate cereal and milk for breakfast.', 'I ate an egg and bread.', 'I ate rice and soup today.']
      },
      key: [
        { en: 'Can I have a hamburger, please?', ko: '햄버거 하나 주세요.', ex: 'Can I have a hamburger, please?' },
        { en: 'I would like some water.', ko: '물 좀 주세요.', ex: 'I would like some water, please.' },
        { en: 'It is delicious!', ko: '정말 맛있어요!', ex: 'This pizza is delicious!' }
      ],
      talk: [
        { q: 'What is your favorite food?', qKo: '가장 좋아하는 음식은 뭐예요?', hints: ['My favorite food is pizza.', 'I love fried chicken.', 'My favorite food is my mom\'s kimchi rice.'] },
        { q: 'Why do you like it?', qKo: '왜 좋아해요?', hints: ['I like it because it is delicious.', 'It is crispy and hot.', 'It tastes sweet and good.'] },
        { q: 'What do you like to drink with your meal?', qKo: '밥이랑 무엇을 마시고 싶어요?', hints: ['I like to drink water.', 'I like orange juice.', 'I drink milk with breakfast.'] },
        { q: 'What food do you want to order at a restaurant?', qKo: '식당에서 어떤 음식을 주문하고 싶어요?', hints: ['I want to order a hamburger and fries.', 'Can I have one pizza, please?', 'I want to order noodles and water.'] },
        { q: 'Can you cook something? What is it?', qKo: '요리할 수 있는 게 있어요? 뭐예요?', hints: ['I can make a sandwich.', 'I can cook instant noodles with my dad.', 'I can make a fried egg.'] }
      ]
    },
    {
      id: 'travel', emoji: '✈️', en: 'Travel & Airport', ko: '여행과 공항',
      blurb: '여행 가방, 비행기, 공항에서 쓰는 말',
      keywords: ['travel', 'trip', 'airport', 'plane', 'airplane', 'fly', 'hotel', 'passport', 'suitcase', 'ticket', 'vacation', 'beach', 'jeju', 'sea', 'family', 'japan', 'gate'],
      warm: {
        say: "Hi Kevin! I'm {name}. I love traveling to new places! Let's talk about travel and airports.",
        sayKo: "안녕 Kevin! 나는 {name} 선생님이야. 새로운 곳으로 여행 가는 걸 정말 좋아해! 여행과 공항에 대해 이야기해 보자.",
        q: 'Where do you want to travel next?', qKo: '다음에 어디로 여행 가고 싶어요?',
        hints: ['I want to go to Jeju Island.', 'I want to travel to Japan.', 'I want to go to the beach with my family.']
      },
      key: [
        { en: 'I am going to fly to Jeju Island.', ko: '제주도로 비행기를 타러 가요.', ex: 'I am going to fly to Jeju Island next summer.' },
        { en: 'Where is the boarding gate?', ko: '탑승구가 어디예요?', ex: 'Excuse me, where is the boarding gate?' },
        { en: "Let's take a picture here.", ko: '여기서 사진 찍자.', ex: "Let's take a picture here!" }
      ],
      talk: [
        { q: 'What do you pack in your suitcase for a trip?', qKo: '여행 가면 가방에 뭘 챙겨요?', hints: ['I pack my clothes and toothbrush.', 'I pack my book and my hat.', 'I always take my favorite toy.'] },
        { q: 'What do you like to do on a plane?', qKo: '비행기 안에서 무엇을 하는 것을 좋아해요?', hints: ['I like to watch a movie on the plane.', 'I like to look out of the window.', 'I sleep on the plane.'] },
        { q: 'Tell me about your best trip.', qKo: '가장 좋았던 여행에 대해 말해 주세요.', hints: ['My best trip was to Hiroshima with my family.', 'I went to the beach last summer.', 'I liked the trip to the hotel pool.'] },
        { q: 'What can you see at the airport?', qKo: '공항에서 무엇을 볼 수 있어요?', hints: ['I can see big planes.', 'I can see many people with suitcases.', 'I can see shops and airplanes.'] },
        { q: 'Where do you want to go with your family next time?', qKo: '다음에는 가족과 어디에 가고 싶어요?', hints: ['I want to go to Disneyland.', 'I want to visit the sea with my family.', 'I want to go camping in the mountains.'] }
      ]
    },
    {
      id: 'animals', emoji: '🦖', en: 'Dinosaurs & Animals', ko: '공룡과 동물',
      blurb: '공룡, 동물, 동물원 이야기',
      keywords: ['dinosaur', 'dinosaurs', 'trex', 't-rex', 'animal', 'animals', 'dog', 'cat', 'lion', 'elephant', 'shark', 'bird', 'zoo', 'panda', 'giraffe', 'monkey', 'penguin', 'cute', 'big', 'scary'],
      warm: {
        say: "Hi Kevin! I'm {name}. Dinosaurs and animals are so cool! Let's talk about them today.",
        sayKo: "안녕 Kevin! 나는 {name} 선생님이야. 공룡과 동물은 정말 멋지지! 오늘은 그 이야기를 해 보자.",
        q: 'Do you have a pet? Tell me about it.', qKo: '키우는 동물이 있어요? 이야기해 주세요.',
        hints: ['I don\'t have a pet, but I like dogs.', 'I have a dog.', 'I like cats and dogs.']
      },
      key: [
        { en: 'Tyrannosaurus rex is my favorite dinosaur.', ko: '티라노사우루스가 가장 좋아하는 공룡이에요.', ex: 'Tyrannosaurus rex was very big and strong.' },
        { en: 'Elephants are big and smart.', ko: '코끼리는 크고 똑똑해요.', ex: 'Elephants are big and smart.' },
        { en: 'It looks cute and funny.', ko: '귀엽고 웃겨 보여요.', ex: 'The baby panda looks cute and funny.' }
      ],
      talk: [
        { q: 'What is your favorite dinosaur?', qKo: '가장 좋아하는 공룡은 뭐예요?', hints: ['My favorite dinosaur is Tyrannosaurus rex.', 'I like Triceratops because it has three horns.', 'I like the long-necked dinosaur.'] },
        { q: 'What is your favorite animal?', qKo: '가장 좋아하는 동물은 뭐예요?', hints: ['My favorite animal is a dog.', 'I love sharks because they are fast.', 'I like cats and pandas.'] },
        { q: 'Why do you like that animal?', qKo: '왜 그 동물을 좋아해요?', hints: ['It is cute and smart.', 'It is very fast and strong.', 'It has beautiful colors.'] },
        { q: 'If you were an animal, what would you be?', qKo: '동물이 된다면 어떤 동물이 되고 싶어요?', hints: ['If I were an animal, I would be a lion.', 'I would be a fast eagle.', 'I would be a big dinosaur.'] },
        { q: 'Have you ever been to a zoo? What did you see?', qKo: '동물원에 가 본 적 있어요? 무엇을 봤어요?', hints: ['Yes, I saw lions and giraffes.', 'I saw a baby elephant at the zoo.', 'I saw monkeys and penguins.'] }
      ]
    },
    {
      id: 'space', emoji: '🚀', en: 'Space & Science', ko: '우주와 과학',
      blurb: '별, 행성, 우주비행사, 과학 실험',
      keywords: ['space', 'star', 'stars', 'moon', 'sun', 'earth', 'mars', 'planet', 'rocket', 'astronaut', 'science', 'experiment', 'robot', 'alien', 'sky', 'saturn', 'invent'],
      warm: {
        say: "Hi Kevin! I'm {name}. I wonder about space and science! Let's talk about the stars and planets today.",
        sayKo: "안녕 Kevin! 나는 {name} 선생님이야. 우주와 과학은 정말 궁금한 것이 많지! 오늘은 별과 행성에 대해 이야기해 보자.",
        q: 'Do you like science? What do you like about it?', qKo: '과학을 좋아해요? 어떤 점이 좋아요?',
        hints: ['Yes, I like science because we do fun experiments.', 'I like science because it is interesting.', 'I like learning about space.']
      },
      key: [
        { en: 'I want to be an astronaut.', ko: '나는 우주비행사가 되고 싶어요.', ex: 'I want to be an astronaut when I grow up.' },
        { en: 'The Earth goes around the Sun.', ko: '지구는 태양 주위를 돌아요.', ex: 'The Earth goes around the Sun.' },
        { en: "Let's do a science experiment!", ko: '과학 실험을 해 보자!', ex: "Let's do a science experiment!" }
      ],
      talk: [
        { q: 'What do you know about space?', qKo: '우주에 대해 무엇을 알고 있어요?', hints: ['Space is very big and dark.', 'There are many stars and planets.', 'The Moon goes around the Earth.'] },
        { q: 'Which planet do you like best?', qKo: '어떤 행성을 가장 좋아해요?', hints: ['I like Mars because it is red.', 'I like Earth because we live here.', 'I like Saturn because it has rings.'] },
        { q: 'Would you like to travel to space? Why?', qKo: '우주여행을 가고 싶어요? 왜요?', hints: ['Yes, I want to see the Earth from space.', 'Yes, I want to walk on the Moon.', 'No, space is a little scary.'] },
        { q: 'What is your favorite science topic?', qKo: '가장 좋아하는 과학 주제는 뭐예요?', hints: ['I like robots.', 'I like learning about the weather.', 'I like space and stars.'] },
        { q: 'What do you want to invent one day?', qKo: '언젠가 무엇을 발명하고 싶어요?', hints: ['I want to invent a flying bus.', 'I want to make a smart robot.', 'I want to make a new game.'] }
      ]
    },
    {
      id: 'sports', emoji: '⚽', en: 'Sports & Weekend', ko: '운동과 주말',
      blurb: '좋아하는 운동과 주말 이야기',
      keywords: ['sport', 'sports', 'soccer', 'basketball', 'baseball', 'run', 'running', 'swim', 'swimming', 'bike', 'bicycle', 'jump', 'weekend', 'play', 'game', 'team', 'exercise', 'park', 'rainy'],
      warm: {
        say: "Hi Kevin! I'm {name}. I love to move and play outside! Let's talk about sports and weekends.",
        sayKo: "안녕 Kevin! 나는 {name} 선생님이야. 밖에서 뛰어노는 걸 정말 좋아해! 운동과 주말에 대해 이야기해 보자.",
        q: 'What do you usually do on weekends?', qKo: '주말에 보통 무엇을 해요?',
        hints: ['I play with my family on weekends.', 'I go to the park with my parents.', 'I watch TV and play games.']
      },
      key: [
        { en: 'I play soccer with my friends.', ko: '친구들과 축구를 해요.', ex: 'I play soccer with my friends on Saturdays.' },
        { en: "Let's ride bikes in the park.", ko: '공원에서 자전거를 타자.', ex: "Let's ride bikes in the park!" },
        { en: 'I am good at running.', ko: '나는 달리기를 잘해요.', ex: 'I am good at running and jumping.' }
      ],
      talk: [
        { q: 'What is your favorite sport?', qKo: '가장 좋아하는 운동은 뭐예요?', hints: ['My favorite sport is soccer.', 'I like basketball.', 'I like riding my bike and running.'] },
        { q: 'Do you like to play alone or with a team?', qKo: '혼자 하는 것과 팀으로 하는 것 중 어느 쪽을 좋아해요?', hints: ['I like to play with my friends.', 'I like team sports because we help each other.', 'I like to play alone sometimes.'] },
        { q: 'What do you do on a rainy weekend?', qKo: '비 오는 주말에는 무엇을 해요?', hints: ['I read books at home.', 'I play games with my family.', 'I watch movies on rainy days.'] },
        { q: 'Tell me about your best weekend.', qKo: '가장 좋았던 주말 이야기를 해 주세요.', hints: ['I went to the park and rode my bike.', 'I played soccer with my dad.', 'I went to the swimming pool with my family.'] },
        { q: 'What sport do you want to try next?', qKo: '다음에 해 보고 싶은 운동은 뭐예요?', hints: ['I want to try swimming.', 'I want to learn baseball.', 'I want to try skateboarding.'] }
      ]
    },
    {
      id: 'shopping', emoji: '🛍️', en: 'Shopping', ko: '쇼핑하기',
      blurb: '가게에서 물건 사고 가격 묻기',
      keywords: ['shopping', 'shop', 'store', 'buy', 'bought', 'price', 'money', 'cheap', 'expensive', 'toy', 'shoes', 'clothes', 'size', 'bag', 'market', 'pay', 'present', 'gift'],
      warm: {
        say: "Hi Kevin! I'm {name}. Let's go shopping with our words today! What do you like to buy?",
        sayKo: "안녕 Kevin! 나는 {name} 선생님이야. 오늘은 영어로 쇼핑을 해 보자! 무엇을 사는 걸 좋아해?",
        q: 'What do you like to buy at a store?', qKo: '가게에서 무엇을 사는 것을 좋아해요?',
        hints: ['I like to buy toys.', 'I like to buy snacks.', 'I like to buy books and pencils.']
      },
      key: [
        { en: 'How much is this?', ko: '이거 얼마예요?', ex: 'Excuse me, how much is this?' },
        { en: 'I want to buy this toy.', ko: '이 장난감을 사고 싶어요.', ex: 'I want to buy this toy.' },
        { en: 'It is a little expensive.', ko: '조금 비싸요.', ex: 'It is a little expensive.' }
      ],
      talk: [
        { q: 'What do you want to buy with your own money?', qKo: '용돈으로 무엇을 사고 싶어요?', hints: ['I want to buy a new toy.', 'I want to buy a book.', 'I want to buy a bus model.'] },
        { q: 'Do you like big shopping malls or small shops?', qKo: '큰 쇼핑몰과 작은 가게 중 어느 쪽을 좋아해요?', hints: ['I like big shopping malls because there are many things.', 'I like small shops because they are quiet.', 'I like the toy shop near my house.'] },
        { q: 'What do you do when something is too expensive?', qKo: '물건이 너무 비쌀 때 어떻게 해요?', hints: ['I don\'t buy it.', 'I save money for later.', 'I ask my mom for a cheaper one.'] },
        { q: 'Tell me about a shopping trip with your family.', qKo: '가족과 쇼핑했던 이야기를 해 주세요.', hints: ['We went to the market and bought fruit.', 'I bought a toy with my dad.', 'We went shopping for new shoes.'] },
        { q: 'What is a good present for your friend?', qKo: '친구에게 좋은 선물은 뭐예요?', hints: ['A sticker book is a good present.', 'I think a toy car is nice.', 'A book about buses is a great present.'] }
      ]
    },
    {
      id: 'movies', emoji: '🎬', en: 'Movies & Books', ko: '영화와 책',
      blurb: '좋아하는 영화, 책, 주인공 이야기',
      keywords: ['movie', 'movies', 'book', 'books', 'story', 'watch', 'read', 'funny', 'scary', 'hero', 'cartoon', 'comic', 'comics', 'theater', 'cinema', 'character', 'robot'],
      warm: {
        say: "Hi Kevin! I'm {name}. I love stories, movies, and books! What do you like to watch or read?",
        sayKo: "안녕 Kevin! 나는 {name} 선생님이야. 이야기와 영화, 책을 정말 좋아해! 무엇을 보거나 읽는 걸 좋아하니?",
        q: 'What is your favorite movie or book?', qKo: '가장 좋아하는 영화나 책은 뭐예요?',
        hints: ['My favorite movie is about cars.', 'My favorite book is a funny story.', 'I like cartoon movies.']
      },
      key: [
        { en: 'My favorite movie is really funny.', ko: '내가 가장 좋아하는 영화는 정말 재미있어요.', ex: 'My favorite movie is really funny.' },
        { en: 'I like books about space.', ko: '우주에 관한 책을 좋아해요.', ex: 'I like books about space and dinosaurs.' },
        { en: 'What happens next in the story?', ko: '이야기에서 다음에 무슨 일이 일어나요?', ex: 'What happens next in the story?' }
      ],
      talk: [
        { q: 'What kind of movies do you like?', qKo: '어떤 영화를 좋아해요?', hints: ['I like funny movies.', 'I like action movies.', 'I like movies about heroes.'] },
        { q: 'Who is your favorite movie character?', qKo: '가장 좋아하는 영화 캐릭터는 누구예요?', hints: ['My favorite character is a brave hero.', 'I like the funny robot character.', 'I like the driver in the cartoon.'] },
        { q: 'Do you like to read books? What kind?', qKo: '책 읽는 것을 좋아해요? 어떤 책을 좋아해요?', hints: ['I like comics.', 'I like books about dinosaurs.', 'I like funny storybooks.'] },
        { q: 'Do you prefer the book or the movie? Why?', qKo: '책과 영화 중 어느 쪽을 더 좋아해요? 왜요?', hints: ['I like the movie because it is exciting.', 'I like the book because it has more details.', 'I like both! The movie is fun and the book is good.'] },
        { q: 'If you make a movie, what is it about?', qKo: '영화를 만든다면 어떤 내용이에요?', hints: ['I want to make a movie about buses.', 'It is about a boy and a robot.', 'It is a funny movie about my family.'] }
      ]
    }
  ];

  function buildFreeTopic(raw) {
    var t = String(raw || '').trim().slice(0, 40) || 'Free Topic';
    function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    var stop = { the: 1, a: 1, an: 1, about: 1, and: 1, of: 1, to: 1, in: 1, on: 1, is: 1, are: 1, my: 1, i: 1, like: 1, want: 1, me: 1, tell: 1, please: 1 };
    var kws = t.toLowerCase().replace(/[^a-z0-9가-힣\s]/g, ' ').split(/\s+/).filter(function (w) { return w && w.length > 1 && !stop[w]; }).slice(0, 8);
    return {
      id: 'free', emoji: '✨', en: t, ko: '자유 주제', custom: true, keywords: kws,
      warm: {
        say: "Hi Kevin! I'm {name}, your English teacher. Today's topic is " + t + "! That sounds interesting.",
        sayKo: "안녕 Kevin! 나는 {name} 영어 선생님이야. 오늘 주제는 '" + t + "'이구나! 재미있겠다.",
        q: 'Why did you choose ' + t + '?', qKo: "'" + t + "' 주제를 왜 골랐어요?",
        hints: ['I chose it because I like ' + t + '.', t + ' is very interesting to me.', 'I want to learn more about ' + t + '.']
      },
      key: [
        { en: 'I like ' + t + ' because it is interesting.', ko: '나는 ' + t + '이 재미있어서 좋아해요.', ex: 'I like ' + t + ' because it is interesting.' },
        { en: 'My favorite thing is ' + t + '.', ko: '내가 가장 좋아하는 것은 ' + t + '이에요.', ex: 'My favorite thing is ' + t + '.' },
        { en: 'I want to learn more about ' + t + '.', ko: t + '에 대해 더 배우고 싶어요.', ex: 'I want to learn more about ' + t + '.' }
      ],
      talk: [
        { q: 'What do you know about ' + t + '?', qKo: "'" + t + "'에 대해 무엇을 알고 있어요?", hints: ['I know a lot about ' + t + '.', t + ' is really interesting.', 'I learned about ' + t + ' before.'] },
        { q: 'Why do you like ' + t + '?', qKo: '왜 ' + t + '을 좋아해요?', hints: ['I like ' + t + ' because it is fun.', 'It makes me happy.', 'I like ' + t + ' because it is cool.'] },
        { q: 'Tell me more about ' + t + '.', qKo: t + '에 대해 더 말해 주세요.', hints: ['One thing about ' + t + ' is very special.', 'I think ' + t + ' is great.', 'My friends also like ' + t + '.'] },
        { q: 'What is your favorite example of ' + t + '?', qKo: "'" + t + "'와 관련해 가장 좋아하는 것은 뭐예요?", hints: ['My favorite is the first one I saw.', 'I like the most famous one.', 'I have a favorite one at home.'] },
        { q: 'What do you want to try next about ' + t + '?', qKo: "'" + t + "'와 관련해 다음에 해 보고 싶은 것은 뭐예요?", hints: ['I want to try it with my friends.', 'I want to learn more about ' + t + '.', 'I want to see it again with my family.'] }
      ]
    };
  }
  function topicById(id, custom) {
    if (id === 'free') return buildFreeTopic(custom || 'Free Topic');
    for (var i = 0; i < TOPICS.length; i++) if (TOPICS[i].id === id) return TOPICS[i];
    return null;
  }

  /* ═══════════════ 저장 상태 ═══════════════ */
  function loadDB() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
    if (!d || typeof d !== 'object') d = {};
    var s = (d.settings && typeof d.settings === 'object') ? d.settings : {};
    d.settings = {
      teacher: (s.teacher === 'alex') ? 'alex' : 'emma',
      rate: (RATES.indexOf(+s.rate) >= 0) ? +s.rate : 0.95,
      tts: (s.tts === false) ? false : true,
      showKo: !!s.showKo
    };
    d.history = Array.isArray(d.history) ? d.history.slice(-MAXH) : [];
    d.session = (d.session && typeof d.session === 'object' && d.session.topicId) ? d.session : null;
    return d;
  }
  var DB = loadDB();
  function saveDB() {
    DB.session = RT.session || RT.pending || null;
    try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { }
  }

  /* ═══════════════ 실행 중 상태 ═══════════════ */
  var RT = {
    session: null, pending: DB.session || null,
    status: 'idle', busy: false,
    listening: false, sttWanted: false, stt: null, sttText: '', interim: '',
    silenceT: null, sayTimer: null, greatTimer: null, thinkTimer: null, sayTok: 0,
    draft: '', showHints: false, freeInput: '', lastSay: { en: '', ko: '' },
    ai: null, aiChecked: false, aiProbing: null, aiFail: 0, reportAiBusy: false
  };
  if (RT.pending && RT.pending.lastSay) RT.lastSay = RT.pending.lastSay;

  function curTeacher(sess) {
    var id = (sess && sess.teacher) || DB.settings.teacher || 'emma';
    return TEACHERS[id] || TEACHERS.emma;
  }
  function curTopic(sess) {
    if (!sess) return TOPICS[0];
    return topicById(sess.topicId, sess.custom) || TOPICS[0];
  }
  function sessQs(sess) {
    if (!sess.qs || !sess.qs.length) {
      var tp = curTopic(sess);
      sess.qs = (tp.talk || []).map(function (q) { return { q: q.q, qKo: q.qKo, hints: (q.hints || []).slice() }; });
    }
    return sess.qs;
  }

  /* ═══════════════ AI 백엔드 (Apps Script english_tutor) ═══════════════ */
  function endpoint() {
    try { return (typeof SYNC_URL === 'string') ? SYNC_URL : ''; } catch (e) { return ''; }
  }
  function postAI(payload, timeoutMs) {
    var url = endpoint(); if (!url || typeof fetch !== 'function') return Promise.resolve(null);
    var body = JSON.stringify(payload);
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var tm = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) { } }, timeoutMs || 16000) : null;
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctl ? ctl.signal : undefined, body: body })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (tm) clearTimeout(tm); return (j && j.ok) ? j : null; },
        function () { if (tm) clearTimeout(tm); return null; });
  }
  function probeAI() {
    if (/[?&]notutorai=1/.test(location.search)) { RT.ai = false; RT.aiChecked = true; paintAiBadge(); return Promise.resolve(false); }
    if (RT.ai === true && RT.aiChecked) return Promise.resolve(true);
    if (RT.aiProbing) return RT.aiProbing;
    if (typeof fetch !== 'function') { RT.ai = false; RT.aiChecked = true; return Promise.resolve(false); }
    var url = endpoint(); if (!url) { RT.ai = false; RT.aiChecked = true; return Promise.resolve(false); }
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var tm = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) { } }, 8000) : null;
    RT.aiProbing = fetch(url + '?action=english_tutor_status&t=' + Date.now(), { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (tm) clearTimeout(tm); RT.aiProbing = null;
        RT.ai = !!(j && j.tutor === true && j.aiReady === true);
        RT.aiChecked = true; paintAiBadge();
        return RT.ai;
      }, function () {
        if (tm) clearTimeout(tm); RT.aiProbing = null;
        RT.ai = false; RT.aiChecked = true; paintAiBadge();
        return false;
      });
    return RT.aiProbing;
  }
  function aiFailed() {
    RT.aiFail = (RT.aiFail || 0) + 1;
    if (RT.aiFail >= 2) {
      RT.ai = false; RT.aiChecked = true;
      paintAiBadge();
      toast('AI 선생님이 잠시 응답하지 않아 기본 튜터로 이어갈게요');
    }
  }
  function normTip(x) {
    if (!x || typeof x !== 'object' || !x.from || !x.to) return null;
    return { from: String(x.from).slice(0, 160), to: String(x.to).slice(0, 160), why: String(x.why || '').slice(0, 200) };
  }
  function aiTurnPayload(sess, text, stepName, question, questionKo, isLast) {
    var topic = curTopic(sess), teacher = curTeacher(sess), qs = sessQs(sess);
    return {
      action: 'english_tutor', app: 'every-studytime', task: 'reply', step: stepName,
      teacherId: teacher.id, teacherName: teacher.name, student: 'Kevin',
      studentProfile: '10-year-old Korean boy, grade 4, English level A1-A2',
      topicId: topic.id, topicTitle: topic.en, topicKo: topic.ko, keywords: topic.keywords || [],
      question: question || '', questionKo: questionKo || '', answer: text,
      turn: (sess.turn || 0) + 1, turnTotal: qs.length,
      isLastTurn: !!isLast,
      nextQuestion: (!isLast && qs[(sess.turn || 0) + 1]) ? qs[(sess.turn || 0) + 1].q : '',
      nextQuestionKo: (!isLast && qs[(sess.turn || 0) + 1]) ? qs[(sess.turn || 0) + 1].qKo : '',
      history: (sess.log || []).slice(-8).map(function (m) {
        return { role: (m.who === 'kevin' ? 'student' : 'teacher'), text: String(m.en || '').slice(0, 300) };
      })
    };
  }
  function aiReportPayload(sess) {
    var topic = curTopic(sess), teacher = curTeacher(sess);
    return {
      action: 'english_tutor', app: 'every-studytime', task: 'report',
      teacherId: teacher.id, teacherName: teacher.name, student: 'Kevin',
      topicId: topic.id, topicTitle: topic.en, topicKo: topic.ko,
      expressions: topic.key.map(function (e) { return e.en; }),
      questions: (sess.answers || []).map(function (a) { return a.q; }),
      answers: (sess.answers || []).map(function (a) { return String(a.a || '').slice(0, 500); }),
      tips: (sess.tips || []).map(function (t) { return { from: t.from, to: t.to, why: t.why }; }),
      totalWords: sess.words || 0, turns: (sess.answers || []).length
    };
  }
  function shapeAiWarm(j, sess) {
    var pr = String(j.praise || 'Great job, Kevin!'), prKo = String(j.praiseKo || '잘했어요, Kevin!');
    var re = String(j.reaction || ''), reKo = String(j.reactionKo || '');
    var tip = normTip(j.tip);
    var parts = [pr]; if (re) parts.push(re); if (tip) parts.push('We can also say: ' + tip.to);
    parts.push("Now let's learn some key expressions for today.");
    var partsKo = [prKo]; if (reKo) partsKo.push(reKo); if (tip) partsKo.push('이렇게도 말해요: ' + tip.to);
    partsKo.push('이제 오늘의 핵심 표현을 배워 보자.');
    return { ai: true, praise: pr, praiseKo: prKo, reaction: re, reactionKo: reKo, tip: tip, say: parts.join(' '), sayKo: partsKo.join(' ') };
  }
  function shapeAiTalk(j, sess, topic, isLast) {
    var pr = String(j.praise || 'Great job, Kevin!'), prKo = String(j.praiseKo || '잘했어요, Kevin!');
    var re = String(j.reaction || ''), reKo = String(j.reactionKo || '');
    var tip = normTip(j.tip);
    var closing = String(j.closing || ''), closingKo = String(j.closingKo || '');
    var nextQ = String(j.nextQ || ''), nextQKo = String(j.nextQKo || '');
    if (isLast) {
      if (!closing) { closing = "You did a fantastic job today, Kevin! Let's look at what you learned."; closingKo = '오늘 정말 잘했어, Kevin! 오늘 배운 것을 함께 정리해 보자.'; }
      nextQ = ''; nextQKo = '';
    } else {
      var qs = sessQs(sess);
      var preset = qs[(sess.turn || 0) + 1];
      if (!nextQ) { nextQ = preset.q; nextQKo = preset.qKo; }
      if (!nextQKo) nextQKo = preset.qKo;
      if (nextQ !== preset.q) {
        /* AI가 만든 꼬리질문을 다음 질문으로 삼는다 — 화면 질문과 실제로 묻는 말이 같도록 */
        preset.q = nextQ; preset.qKo = nextQKo; preset.hints = [];
      }
    }
    var parts = [pr]; if (re) parts.push(re); if (tip) parts.push('We can also say: ' + tip.to);
    if (isLast) parts.push(closing); else parts.push(nextQ);
    var partsKo = [prKo]; if (reKo) partsKo.push(reKo); if (tip) partsKo.push('이렇게도 말해요: ' + tip.to);
    if (isLast) partsKo.push(closingKo); else partsKo.push(nextQKo);
    return {
      ai: true, praise: pr, praiseKo: prKo, reaction: re, reactionKo: reKo, tip: tip,
      nextQ: nextQ, nextQKo: nextQKo, closing: closing, closingKo: closingKo,
      say: parts.join(' '), sayKo: partsKo.join(' ')
    };
  }
  function mergeAiReport(sess, j) {
    var r = sess.report || {};
    if (j.summary) r.summary = String(j.summary).slice(0, 700);
    if (Array.isArray(j.good) && j.good.length) r.good = j.good.slice(0, 5).map(function (x) { return String(x).slice(0, 160); });
    if (Array.isArray(j.tips) && j.tips.length) r.tips = j.tips.slice(0, 4).map(function (x) { return String(x).slice(0, 200); });
    r.engine = 'ai'; r.model = j.model || '';
    sess.report = r;
  }

  /* ═══════════════ 원어민 TTS ═══════════════ */
  function voices() {
    try { return (window.speechSynthesis && window.speechSynthesis.getVoices()) || []; } catch (e) { return []; }
  }
  /* 반환: { voice, pitch, kind }
     - Mr. Alex: 남성 영어 음성 우선. 못 찾으면 어떤 기본 음성이든 pitch 0.82로 낮춰 중저음으로 재생.
     - Ms. Emma: 여성 영어 음성 우선. pitch 1.05의 밝은 여성 톤. */
  function pickVoice(t) {
    var vs = voices(); if (!vs.length) return null;
    var en = vs.filter(function (v) { return /^en([-_]|$)/i.test(v.lang || ''); });
    if (!en.length) return null;
    var want = (t.lang || 'en').toLowerCase().replace('_', '-'); /* 예: en-gb / en-us */
    function langOf(v) { return (v.lang || '').toLowerCase().replace('_', '-'); }
    function same(v) { return langOf(v) === want; }             /* 정확히 같은 언어권 먼저 */
    function english(v) { return langOf(v).indexOf('en') === 0; }
    function isFemale(v) { return FEMALE_VOICE.test(v.name || ''); }
    function isMale(v) { return MALE_VOICE.test(v.name || '') && !isFemale(v); }
    function prefer(list) { return list.filter(same)[0] || list.filter(english)[0] || list[0]; }
    if (t.id === 'alex') {
      var male = en.filter(isMale);
      if (male.length) return { voice: prefer(male), pitch: ALEX_MALE_PITCH, kind: 'male' };
      /* 남성 음성이 없으면 여성으로 표시되지 않은 영어 음성(예: English (United Kingdom))을 먼저 */
      var neutral = en.filter(function (v) { return !isFemale(v); });
      if (neutral.length) return { voice: prefer(neutral), pitch: ALEX_FALLBACK_PITCH, kind: 'fallback' };
      /* 기본 여성 음성만 있는 기기: 그 음성이라도 pitch를 0.82로 낮춰 남성 톤에 가깝게 */
      return { voice: prefer(en), pitch: ALEX_FALLBACK_PITCH, kind: 'fallback-female' };
    }
    /* Ms. Emma */
    var pref = en.filter(function (v) { return (t.voice && t.voice.test(v.name || '')) && !/\bmale\b/i.test(v.name || ''); });
    if (pref.length) return { voice: prefer(pref), pitch: EMMA_PITCH, kind: 'female' };
    var notMale = en.filter(function (v) { return !/\bmale\b/i.test(v.name || '') && !isMale(v); });
    if (notMale.length) return { voice: prefer(notMale), pitch: EMMA_PITCH, kind: 'fallback' };
    return { voice: prefer(en), pitch: EMMA_PITCH, kind: 'fallback-male' };
  }
  /* 테스트·검증용: 현재 기기 음성 목록에서 두 선생님의 선택 결과(이름·pitch·kind)를 돌려줘요 */
  function voicePlan(t) {
    var p = pickVoice(t);
    if (!p) return { voice: null, pitch: (t.id === 'alex' ? ALEX_FALLBACK_PITCH : EMMA_PITCH), kind: 'none' };
    return { voice: p.voice ? (p.voice.name || '') : null, lang: p.voice ? (p.voice.lang || '') : '', pitch: p.pitch, kind: p.kind };
  }
  function effectiveRate() { return (+DB.settings.rate) || 0.95; }
  function sayDuration(text, rate) {
    return Math.max(900, Math.min(13000, Math.round((String(text || '').length * 55) / (rate || 0.95))));
  }
  function stopSay() {
    RT.sayTok++;
    if (RT.sayTimer) { clearTimeout(RT.sayTimer); RT.sayTimer = null; }
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { }
  }
  function speakLine(text, opt) {
    opt = opt || {};
    text = String(text || '').trim(); if (!text) { if (typeof opt.onDone === 'function') opt.onDone(); return; }
    var teacher = curTeacher(RT.session);
    var rate = opt.rate || effectiveRate();
    stopSay();
    var tok = RT.sayTok;
    RT.lastSay = { en: text, ko: (opt.ko != null ? String(opt.ko) : (RT.lastSay.ko || '')) };
    if (RT.session) RT.session.lastSay = RT.lastSay;
    paintSubtitle();
    if (opt.noState !== true) setStatus('speaking');
    var dur = sayDuration(text, rate);
    var started = Date.now();
    var finished = false;
    function finish() {
      if (finished) return; finished = true;
      if (RT.sayTok !== tok) return;
      RT.sayTimer = null;
      if (opt.noState !== true && RT.status === 'speaking') setStatus('idle');
      if (typeof opt.onDone === 'function') opt.onDone();
    }
    if (DB.settings.tts && window.speechSynthesis && typeof SpeechSynthesisUtterance !== 'undefined') {
      try {
        var u = new SpeechSynthesisUtterance(text.replace(/\s+/g, ' '));
        var plan = pickVoice(teacher);
        u.lang = teacher.lang || 'en-US'; u.rate = rate; u.pitch = plan ? plan.pitch : (teacher.id === 'alex' ? ALEX_FALLBACK_PITCH : EMMA_PITCH);
        if (plan && plan.voice) { u.voice = plan.voice; if (plan.voice.lang) u.lang = plan.voice.lang; }
        try { window.__ttLastSpeak = { teacher: teacher.id, voice: plan && plan.voice ? plan.voice.name : null, lang: u.lang, pitch: u.pitch, rate: u.rate, kind: plan ? plan.kind : 'none' }; } catch (e) { }
        u.onend = function () {
          if (RT.sayTok !== tok) return;
          if (RT.sayTimer) { clearTimeout(RT.sayTimer); RT.sayTimer = null; }
          var elapsed = Date.now() - started;
          var wait = Math.max(Math.max(0, Math.min(900, dur - elapsed)), Math.max(0, 650 - elapsed));
          RT.sayTimer = setTimeout(finish, wait);
        };
        u.onerror = function () { };
        window.speechSynthesis.speak(u);
      } catch (e) { }
    }
    RT.sayTimer = setTimeout(finish, dur);
  }
  function speakReportSummary() {
    var sess = RT.session; if (!sess || !sess.report) return;
    var r = sess.report;
    var line = 'Great job today, Kevin! Today we talked about ' + curTopic(sess).en + '. ' + (sess.report.engine === 'ai' ? '' : 'You answered ' + ((sess.answers || []).length) + ' questions in English. Keep it up!');
    var ko = '오늘 정말 잘했어, Kevin! 오늘은 ' + curTopic(sess).ko + ' 주제로 이야기했어. ' + (sess.answers || []).length + '개의 질문에 영어로 대답했어. 멋져!';
    speakLine(line, { ko: ko, onDone: function () { if (RT.session === sess) { setStatus('idle'); paintControls(); } } });
  }

  /* ═══════════════ 상태 배지 · 화면 조각 ═══════════════ */
  function statusChipHtml(st) {
    if (st === 'speaking') return '<span class="tt-eq"><i></i><i></i><i></i><i></i></span><span>Speaking</span>';
    if (st === 'listening') return '<span class="tt-eq listen"><i></i><i></i><i></i><i></i></span><span>Listening to Kevin...</span>';
    if (st === 'thinking') return '<span class="tt-dots"><i></i><i></i><i></i></span><span>Thinking...</span>';
    if (st === 'great') return '<span>🌟 Great Job!</span>';
    return '<span>💬 Your turn, Kevin!</span>';
  }
  function aiBadgeHtml() {
    if (RT.ai === true) return '<span class="tt-aibadge live">🤖 AI 라이브</span>';
    return '<span class="tt-aibadge local" title="Apps Script english_tutor가 배포되면 자동으로 AI가 켜져요">📱 기본 튜터</span>';
  }
  function paintAiBadge() {
    $$('.tt-aibadge-wrap').forEach(function (el) { el.innerHTML = aiBadgeHtml(); });
  }
  function paintSubtitle() {
    var en = $('#ttSayEn'), ko = $('#ttSayKo');
    if (en) en.textContent = RT.lastSay.en || '';
    if (ko) { ko.textContent = RT.lastSay.ko || ''; ko.hidden = !DB.settings.showKo; }
    var kb = $('[data-tt="ko"]');
    if (kb) { kb.classList.toggle('on', !!DB.settings.showKo); kb.setAttribute('aria-pressed', DB.settings.showKo ? 'true' : 'false'); }
  }
  function canAnswer() {
    return !RT.busy && (RT.status === 'idle' || RT.status === 'listening');
  }
  function paintControls() {
    var ok = canAnswer();
    $$('[data-tt="send"]').forEach(function (b) { b.disabled = !ok; });
    $$('#ttMic').forEach(function (b) { b.classList.toggle('on', RT.listening); b.textContent = RT.listening ? '⏹ 듣기 끝내기' : '🎤 말하기'; });
  }
  function paintStatus() {
    var stage = $('#ttStage');
    if (stage) stage.dataset.state = RT.status;
    var chip = $('#ttStatus');
    if (chip) chip.innerHTML = statusChipHtml(RT.status);
    var lb = $('#ttLivebar');
    if (lb) lb.classList.toggle('on', RT.listening || RT.status === 'thinking');
    var lt = $('#ttLiveText');
    if (lt) {
      var t = curTeacher(RT.session);
      lt.textContent = RT.status === 'listening' ? 'Listening to Kevin...'
        : RT.status === 'thinking' ? '선생님이 Kevin의 대답을 듣고 있어요…'
        : RT.status === 'speaking' ? (t.name + ' is speaking…')
        : RT.status === 'great' ? 'Great Job!'
        : 'Your turn, Kevin!';
    }
    paintControls();
  }
  function setStatus(st) { RT.status = st; paintStatus(); }

  function syncHud() {
    var n = $('#tutorTkN'); if (n) n.textContent = ticketsNow();
    var b = $('#tutorSoundBtn'); if (b) { b.textContent = DB.settings.tts ? '🔊' : '🔇'; b.title = DB.settings.tts ? '선생님 목소리 끄기' : '선생님 목소리 켜기'; }
  }

  /* ═══════════════ 내장 스마트 튜터 엔진 (로컬 폴백) ═══════════════ */
  function ingForm(w) {
    w = String(w || '').toLowerCase();
    var irr = { run: 'running', swim: 'swimming', sit: 'sitting', shop: 'shopping', stop: 'stopping', get: 'getting', put: 'putting' };
    if (irr[w]) return irr[w];
    if (w === 'dance') return 'dancing'; if (w === 'ride') return 'riding'; if (w === 'make') return 'making';
    if (w === 'write') return 'writing'; if (w === 'take') return 'taking'; if (w === 'have') return 'having';
    if (/e$/.test(w)) return w.slice(0, -1) + 'ing';
    return w + 'ing';
  }
  var PAST = { go: 'went', eat: 'ate', see: 'saw', play: 'played', watch: 'watched', do: 'did', have: 'had', ride: 'rode', meet: 'met', take: 'took', read: 'read', drink: 'drank', buy: 'bought', swim: 'swam', run: 'ran', make: 'made', get: 'got', come: 'came', study: 'studied' };
  var BASE = { went: 'go', ate: 'eat', saw: 'see', took: 'take', made: 'make', had: 'have', rode: 'ride', met: 'meet', drank: 'drink', bought: 'buy', swam: 'swim', ran: 'run', got: 'get', came: 'come', did: 'do' };
  var THIRD = { go: 'goes', do: 'does', have: 'has', watch: 'watches', wash: 'washes', study: 'studies', play: 'plays', like: 'likes', want: 'wants', eat: 'eats', ride: 'rides', read: 'reads', live: 'lives', make: 'makes', take: 'takes', see: 'sees', get: 'gets' };
  var RULES = [
    { re: /\bi\s+like\s+(play|go|eat|watch|read|draw|sing|dance|swim|run|ride|make|cook|take|write)\b/i, fix: function (m, p1) { return 'I like ' + ingForm(p1); }, why: 'like 뒤에는 동사-ing를 써요. (like playing)' },
    { re: /\bi\s+(go|eat|see|play|watch|do|have|ride|meet|take|read|drink|buy|swim|run|make|get|come|study)\b/i, when: /\b(yesterday|last\s+(night|week|weekend|month|year|sunday|saturday|sunday))\b/i, fix: function (m, p1) { return 'I ' + (PAST[p1.toLowerCase()] || p1); }, why: 'yesterday / last ~ 는 과거라서 동사를 과거형으로 써요.' },
    { re: /\b(i|we|they|you)\s+was\b/i, fix: function (m, p1) { var s = p1.toLowerCase(); return (s === 'i' ? 'I' : s.charAt(0).toUpperCase() + s.slice(1)) + ' were'; }, why: 'I / you / we / they 뒤에는 were를 써요.' },
    { re: /\b(he|she|it)\s+were\b/i, fix: function (m, p1) { return p1.charAt(0).toUpperCase() + p1.slice(1).toLowerCase() + ' was'; }, why: 'he / she / it 뒤에는 was를 써요.' },
    { re: /\b(he|she|it)\s+(go|do|have|like|want|play|eat|watch|ride|read|study|live|make|take|see|get)\b/i, fix: function (m, p1, p2) { var subj = p1.charAt(0).toUpperCase() + p1.slice(1).toLowerCase(); var b = p2.toLowerCase(); return subj + ' ' + (THIRD[b] || b + 's'); }, why: 'he / she / it 뒤 동사에는 -s / -es를 붙여요.' },
    { re: /\bi\s+very\s+(like|love|enjoy|want)\b/i, fix: function (m, p1) { return 'I really ' + p1.toLowerCase(); }, why: 'very는 동사를 꾸밀 수 없어요. really를 써요.' },
    { re: /\bvery\s+(like|love|enjoy)\b/i, fix: function (m, p1) { return 'really ' + p1.toLowerCase(); }, why: 'very는 동사를 꾸밀 수 없어요. really를 써요.' },
    { re: /\ba\s+(apple|orange|egg|elephant|umbrella|hour|animal|ice cream|idea|octopus|airport|english|old|eagle|alien)\b/i, fix: function (m, p1) { return 'an ' + p1; }, why: '모음 소리로 시작하는 단어 앞에는 an을 써요.' },
    { re: /\ban\s+(bus|book|dog|cat|car|boy|girl|school|game|movie|friend|ticket|toy|pizza|hamburger|robot|planet|dinosaur|sport|story|bike|train)\b/i, fix: function (m, p1) { return 'a ' + p1; }, why: '자음 소리로 시작하는 단어 앞에는 a를 써요.' },
    { re: /\b(want|wants)\s+(go|eat|see|buy|do|play|watch|ride|visit|make|read|have|be)\b/i, fix: function (m, p1, p2) { return p1.toLowerCase() + ' to ' + p2.toLowerCase(); }, why: 'want 뒤에는 to + 동사원형을 써요.' },
    { re: /\bcan\s+to\s+(go|eat|see|play|ride|buy|do|make|watch|swim|run|read|come)\b/i, fix: function (m, p1) { return 'can ' + p1.toLowerCase(); }, why: 'can 뒤에는 to 없이 동사원형을 써요.' },
    { re: /\b(didn't|did not)\s+(went|ate|saw|took|made|had|rode|met|drank|bought|swam|ran|got|came|did)\b/i, fix: function (m, p1, p2) { return p1 + ' ' + (BASE[p2.toLowerCase()] || p2); }, why: "didn't 뒤에는 동사원형을 써요." },
    { re: /\bmore\s+(better|bigger|easier|faster|smaller|higher)\b/i, fix: function (m, p1) { return p1; }, why: 'better / bigger처럼 이미 비교급인 말에는 more를 붙이지 않아요.' },
    { re: /\bby\s+foot\b/i, fix: function () { return 'on foot'; }, why: '걸어서 가는 것은 by foot이 아니라 on foot이에요.' },
    { re: /\b(go|goes|went|going)\s+to\s+home\b/i, fix: function (m, p1) { return p1 + ' home'; }, why: 'home 앞에는 to를 쓰지 않아요. (go home)' },
    { re: /\bi\s+have\s+(\d+)\s+years?\b/i, fix: function (m, p1) { return 'I am ' + p1 + ' years old'; }, why: '나이는 I am ~ years old로 말해요.' },
    { re: /\bi\s+am\s+(\d+)\s+years(?!\s+old)\b/i, fix: function (m, p1) { return 'I am ' + p1 + ' years old'; }, why: '나이는 years old까지 말해요.' },
    { re: /\bthere\s+is\s+(many|a lot of|some|two|three|four|five)\b/i, fix: function (m, p1) { return 'there are ' + p1.toLowerCase(); }, why: '여러 개는 there are를 써요.' },
    { re: /\bpeople\s+is\b/i, fix: function () { return 'people are'; }, why: 'people은 복수라서 are를 써요.' },
    { re: /\b(the|a|to|of|is|was|and)\s+\1\b/i, fix: function (m, p1) { return p1; }, why: '같은 단어가 두 번 나왔어요.' },
    { re: /\bi\b/, fix: function () { return 'I'; }, why: '영어에서 나는 항상 대문자 I로 써요.' }
  ];
  function correctAnswer(text) {
    var out = String(text || '').trim(), tip = null;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i];
      if (r.when && !r.when.test(out)) continue;
      var m = out.match(r.re); if (!m) continue;
      var rep = r.fix.apply(null, m);
      if (!rep || rep === m[0]) continue;
      // 대소문자만 바뀐 경우는 교정 팁으로 세지 않음
      if (rep.toLowerCase() === m[0].toLowerCase()) { out = out.replace(m[0], rep); continue; }
      out = out.replace(m[0], rep);
      tip = { from: m[0].trim(), to: rep.trim(), why: r.why };
      break;
    }
    return { tip: tip, corrected: out };
  }
  var PRAISE_BANK = [
    { en: 'Great job, Kevin!', ko: '잘했어요, Kevin!' },
    { en: 'Nice answer!', ko: '좋은 대답이에요!' },
    { en: "Wow, that's a wonderful answer, Kevin!", ko: '와, 정말 멋진 대답이야, Kevin!' },
    { en: 'Amazing! You spoke a long sentence!', ko: '대단해! 긴 문장으로 말했어!' },
    { en: 'Super job, Kevin! I love that detail!', ko: '정말 잘했어, Kevin! 그 디테일이 좋아!' },
    { en: "That's very good!", ko: '아주 좋아요!' },
    { en: 'Well done, Kevin!', ko: '잘했어요, Kevin!' }
  ];
  function pickPraise(words) {
    var pool = (words >= 8) ? [2, 3, 4] : (words >= 4 ? [0, 1, 5, 6] : [0, 1, 5]);
    var pick = pool[Math.floor(Math.random() * pool.length)];
    for (var tries = 0; tries < 3 && RT.lastPraise === pick; tries++) pick = pool[Math.floor(Math.random() * pool.length)];
    RT.lastPraise = pick;
    return PRAISE_BANK[pick];
  }
  function newKeyword(sess, topic, text) {
    var low = ' ' + String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ') + ' ';
    var kws = topic.keywords || [];
    sess.kwUsed = sess.kwUsed || {};
    for (var i = 0; i < kws.length; i++) {
      var k = String(kws[i]).toLowerCase();
      if (k.length < 3) continue;
      if (low.indexOf(' ' + k + ' ') >= 0 && !sess.kwUsed[k]) { sess.kwUsed[k] = true; return kws[i]; }
    }
    return '';
  }
  function localWarmReply(sess, text, topic) {
    var pr = pickPraise(countWords(text));
    var corr = correctAnswer(text);
    var tip = corr.tip;
    var parts = [pr.en];
    if (tip) parts.push('We can also say: ' + tip.to);
    parts.push("Now let's learn some key expressions for today.");
    var partsKo = [pr.ko];
    if (tip) partsKo.push('이렇게도 말해요: ' + tip.to);
    partsKo.push('이제 오늘의 핵심 표현을 배워 보자.');
    return { ai: false, praise: pr.en, praiseKo: pr.ko, tip: tip, say: parts.join(' '), sayKo: partsKo.join(' ') };
  }
  function localTalkReply(sess, text, topic) {
    var words = countWords(text);
    var qs = sessQs(sess);
    var isLast = (sess.turn >= qs.length - 1);
    var pr = pickPraise(words);
    var corr = correctAnswer(text);
    var tip = corr.tip;
    var kw = newKeyword(sess, topic, text);
    var parts = [pr.en], partsKo = [pr.ko];
    var reaction = '', reactionKo = '';
    if (words < 3) {
      var hint = (qs[sess.turn].hints || [])[0] || '';
      if (hint) parts.push("Try a full sentence next time, like: '" + hint + "'");
      if (hint) partsKo.push("다음에는 '" + hint + "'처럼 문장으로 말해 보자.");
    } else if (kw) {
      reaction = "I like that you said '" + kw + "'!";
      reactionKo = "'" + kw + "'라는 단어를 잘 썼어!";
      parts.push(reaction); partsKo.push(reactionKo);
    }
    if (tip) { parts.push('We can also say: ' + tip.to); partsKo.push('이렇게도 말해요: ' + tip.to); }
    var nextQ = '', nextQKo = '', closing = '', closingKo = '';
    if (isLast) {
      closing = "You did a fantastic job today, Kevin! Let's look at what you learned.";
      closingKo = '오늘 정말 잘했어, Kevin! 오늘 배운 것을 함께 정리해 보자.';
      parts.push(closing); partsKo.push(closingKo);
    } else {
      var nq = qs[sess.turn + 1];
      nextQ = nq.q; nextQKo = nq.qKo;
      parts.push(nextQ); partsKo.push(nextQKo);
    }
    return {
      ai: false, praise: pr.en, praiseKo: pr.ko, reaction: reaction, reactionKo: reactionKo,
      tip: tip, nextQ: nextQ, nextQKo: nextQKo, closing: closing, closingKo: closingKo,
      say: parts.join(' '), sayKo: partsKo.join(' '), words: words
    };
  }

  /* ═══════════════ 세션 (수업 진행) ═══════════════ */
  function newSession(topic, custom) {
    return {
      id: 't' + Date.now(), topicId: topic.id, custom: custom || '',
      teacher: DB.settings.teacher, step: 0, exprIdx: 0, turn: 0,
      qs: (topic.talk || []).map(function (q) { return { q: q.q, qKo: q.qKo, hints: (q.hints || []).slice() }; }),
      log: [], answers: [], tips: [], exprDone: [], kwUsed: {},
      warmDone: false, warmAnswer: '', warmFeedback: null, lastFeedback: null,
      talkDone: false, report: null, awarded: false, words: 0,
      startedAt: nowIso(), lastSay: { en: '', ko: '' }
    };
  }
  function startLesson(topicId, custom) {
    var topic = topicById(topicId, custom);
    if (!topic) { toast('주제를 찾지 못했어요'); return; }
    if (topicId === 'free' && !String(custom || '').trim()) { toast('원하는 주제를 먼저 적어 주세요'); return; }
    stopAll();
    RT.pending = null;
    RT.session = newSession(topic, custom);
    RT.draft = ''; RT.showHints = false; RT.freeInput = ''; RT.reportAiBusy = false;
    RT.status = 'idle'; RT.busy = false; RT.lastPraise = -1;
    beginWarmup();
  }
  function beginWarmup() {
    var sess = RT.session; if (!sess) return;
    var topic = curTopic(sess), teacher = curTeacher(sess);
    var say = topic.warm.say.replace('{name}', teacher.name) + ' ' + topic.warm.q;
    var ko = topic.warm.sayKo.replace('{name}', teacher.name) + ' ' + topic.warm.qKo;
    sess.lastSay = { en: say, ko: ko };
    sess.log.push({ who: 'teacher', en: say, ko: ko, tag: 'warm' });
    saveDB();
    setStatus('idle'); RT.status = 'speaking';
    render(); window.scrollTo({ top: 0 });
    speakLine(say, { ko: ko, onDone: function () { if (RT.session === sess) { setStatus('idle'); paintControls(); } } });
  }
  function respeakCurrent(sess) {
    var topic = curTopic(sess);
    if (sess.step === 0) {
      if (sess.warmDone) { setStatus('idle'); paintControls(); return; }
      var ls = sess.lastSay || { en: '', ko: '' };
      speakLine(ls.en, { ko: ls.ko, onDone: function () { if (RT.session === sess) { setStatus('idle'); paintControls(); } } });
    } else if (sess.step === 1) {
      speakCurrentExpr();
    } else if (sess.step === 2) {
      if (sess.talkDone) { setStatus('idle'); paintControls(); return; }
      var q = sessQs(sess)[sess.turn];
      speakLine(q.q, { ko: q.qKo, onDone: function () { if (RT.session === sess) { setStatus('idle'); paintControls(); } } });
    } else if (sess.step === 3) {
      if (sess.report) speakLine(sess.report.closing, { ko: sess.report.closingKo, onDone: function () { if (RT.session === sess) { setStatus('idle'); paintControls(); } } });
    }
  }
  function resumeLesson() {
    var s = RT.pending || DB.session;
    if (!s) return;
    RT.session = s; RT.pending = null;
    RT.status = 'idle'; RT.busy = false; RT.draft = ''; RT.showHints = false;
    if (RT.session.lastSay) RT.lastSay = RT.session.lastSay;
    render(); window.scrollTo({ top: 0 });
    respeakCurrent(RT.session);
  }
  function restartLesson() {
    var sess = RT.session; if (!sess) return;
    var id = sess.topicId, custom = sess.custom;
    startLesson(id, custom);
  }
  function goHome() {
    stopAll();
    RT.pending = null; RT.session = null; RT.status = 'idle'; RT.busy = false; RT.draft = ''; RT.showHints = false; RT.lastSay = { en: '', ko: '' };
    saveDB();
    render(); window.scrollTo({ top: 0 });
  }

  /* ── Step 1. Warm-up 답변 ── */
  function submitWarm(text) {
    var sess = RT.session; if (!sess) return;
    var topic = curTopic(sess);
    sess.log.push({ who: 'kevin', en: text, tag: 'answer' });
    sess.warmAnswer = text; sess.words += countWords(text);
    RT.busy = true; setStatus('thinking'); render();
    var finish = function (resp) {
      if (RT.session !== sess) return;
      RT.busy = false;
      if (resp.tip) sess.tips.push(resp.tip);
      sess.warmDone = true;
      sess.warmFeedback = { praise: resp.praise, praiseKo: resp.praiseKo, tip: resp.tip || null };
      sess.lastSay = { en: resp.say, ko: resp.sayKo };
      sess.log.push({ who: 'teacher', en: resp.say, ko: resp.sayKo, tag: 'feedback', tip: resp.tip || null });
      saveDB();
      setStatus('great'); render();
      RT.greatTimer = setTimeout(function () {
        if (RT.session !== sess) return;
        speakLine(resp.say, { ko: resp.sayKo, onDone: function () { if (RT.session === sess) { setStatus('idle'); paintControls(); } } });
      }, 850);
    };
    if (RT.ai === true) {
      var payload = aiTurnPayload(sess, text, 'warmup', topic.warm.q, topic.warm.qKo, false);
      payload.nextQuestion = ''; payload.nextQuestionKo = ''; payload.turn = 0;
      postAI(payload, 15000).then(function (j) {
        if (RT.session !== sess) return;
        if (j && j.ok) { finish(shapeAiWarm(j, sess)); }
        else { aiFailed(); finish(localWarmReply(sess, text, topic)); }
      });
    } else {
      RT.thinkTimer = setTimeout(function () { finish(localWarmReply(sess, text, topic)); }, 650);
    }
  }

  /* ── Step 2. Key Expressions ── */
  function enterExpressions() {
    var sess = RT.session; if (!sess) return;
    stopSay(); stopListen(false);
    sess.step = 1; sess.exprIdx = 0; sess.repeatMsg = null; sess.lastFeedback = null; sess.warmFeedback = sess.warmFeedback || null;
    RT.draft = ''; RT.showHints = false; RT.busy = false;
    var topic = curTopic(sess); var ex = topic.key[0];
    sess.lastSay = { en: ex.en, ko: ex.ko };
    sess.log.push({ who: 'teacher', en: ex.en, ko: ex.ko, tag: 'expr' });
    saveDB(); setStatus('idle'); render(); window.scrollTo({ top: 0 });
    speakLine(ex.en, { ko: ex.ko, onDone: function () { if (RT.session === sess) { setStatus('idle'); paintControls(); } } });
  }
  function speakCurrentExpr(rate) {
    var sess = RT.session; if (!sess) return;
    var ex = curTopic(sess).key[sess.exprIdx]; if (!ex) return;
    speakLine(ex.en, { ko: ex.ko, rate: rate, onDone: function () { if (RT.session === sess) { setStatus('idle'); paintControls(); } } });
  }
  function submitRepeat(text) {
    var sess = RT.session; if (!sess) return;
    var topic = curTopic(sess), ex = topic.key[sess.exprIdx];
    stopSay();
    var ratio = matchRatio(ex.en, text);
    sess.log.push({ who: 'kevin', en: text, tag: 'answer' });
    RT.draft = '';
    if (ratio >= 0.6) {
      sess.exprDone[sess.exprIdx] = true;
      sess.repeatMsg = { idx: sess.exprIdx, ok: true, text: '🌟 Perfect! "' + ex.en + '" — great pronunciation, Kevin!' };
      sess.lastFeedback = { praise: 'Perfect pronunciation, Kevin!', tip: null, repeat: true };
      var line = 'Perfect! Great pronunciation, Kevin!';
      var ko = '완벽해! 발음이 아주 좋아, Kevin!';
      sess.lastSay = { en: line, ko: ko };
      saveDB(); setStatus('great'); render();
      RT.greatTimer = setTimeout(function () {
        if (RT.session !== sess) return;
        speakLine(line, { ko: ko, onDone: function () { if (RT.session === sess) { setStatus('idle'); paintControls(); } } });
      }, 800);
    } else {
      sess.repeatMsg = { idx: sess.exprIdx, ok: false, text: 'Almost there! 다시 한 번 듣고 따라 말해 보세요. → ' + ex.en };
      sess.lastFeedback = { praise: 'Almost there, Kevin!', tip: null, repeat: true };
      var line2 = 'Almost there, Kevin! Listen and try one more time.';
      var ko2 = '거의 다 됐어, Kevin! 다시 듣고 한 번 더 따라 해 보자.';
      sess.lastSay = { en: line2, ko: ko2 };
      saveDB(); setStatus('idle'); render();
      speakLine(line2, { ko: ko2, onDone: function () { if (RT.session === sess) { setStatus('idle'); paintControls(); } } });
    }
  }
  function nextExpression() {
    var sess = RT.session; if (!sess) return;
    stopSay(); stopListen(false);
    var topic = curTopic(sess);
    RT.draft = ''; RT.showHints = false; RT.busy = false;
    if (sess.exprIdx < topic.key.length - 1) {
      sess.exprIdx++;
      sess.repeatMsg = null;
      var ex = topic.key[sess.exprIdx];
      sess.lastSay = { en: ex.en, ko: ex.ko };
      sess.log.push({ who: 'teacher', en: ex.en, ko: ex.ko, tag: 'expr' });
      saveDB(); setStatus('idle'); render(); window.scrollTo({ top: 0 });
      speakLine(ex.en, { ko: ex.ko, onDone: function () { if (RT.session === sess) { setStatus('idle'); paintControls(); } } });
    } else {
      enterTalk();
    }
  }

  /* ── Step 3. Topic Talk ── */
  function enterTalk() {
    var sess = RT.session; if (!sess) return;
    stopSay(); stopListen(false);
    sess.step = 2; sess.turn = 0; sess.talkDone = false; sess.lastFeedback = null; sess.repeatMsg = null;
    RT.draft = ''; RT.showHints = false; RT.busy = false;
    saveDB(); setStatus('idle'); render(); window.scrollTo({ top: 0 });
    askCurrentQuestion();
  }
  function askCurrentQuestion() {
    var sess = RT.session; if (!sess) return;
    var topic = curTopic(sess), q = sessQs(sess)[sess.turn]; if (!q) return;
    sess.lastSay = { en: q.q, ko: q.qKo };
    sess.log.push({ who: 'teacher', en: q.q, ko: q.qKo, tag: 'question' });
    saveDB(); render();
    speakLine(q.q, { ko: q.qKo, onDone: function () { if (RT.session === sess) { setStatus('idle'); paintControls(); } } });
  }
  function submitTalk(text) {
    var sess = RT.session; if (!sess) return;
    var topic = curTopic(sess), qs = sessQs(sess), q = qs[sess.turn];
    var isLast = (sess.turn >= qs.length - 1);
    sess.log.push({ who: 'kevin', en: text, tag: 'answer' });
    sess.answers.push({ q: q.q, a: text, words: countWords(text), turn: sess.turn });
    sess.words += countWords(text);
    RT.busy = true; RT.draft = ''; RT.showHints = false; setStatus('thinking'); render();
    var finish = function (resp) {
      if (RT.session !== sess) return;
      RT.busy = false;
      if (resp.tip) sess.tips.push(resp.tip);
      sess.lastFeedback = { praise: resp.praise, praiseKo: resp.praiseKo, reaction: resp.reaction || '', tip: resp.tip || null };
      sess.lastSay = { en: resp.say, ko: resp.sayKo };
      sess.log.push({ who: 'teacher', en: resp.say, ko: resp.sayKo, tag: isLast ? 'closing' : 'feedback', tip: resp.tip || null });
      if (isLast) sess.talkDone = true; else sess.turn++;
      saveDB();
      setStatus('great'); render();
      RT.greatTimer = setTimeout(function () {
        if (RT.session !== sess) return;
        speakLine(resp.say, { ko: resp.sayKo, onDone: function () { if (RT.session === sess) { setStatus('idle'); paintControls(); } } });
      }, 900);
    };
    if (RT.ai === true) {
      var payload = aiTurnPayload(sess, text, 'talk', q.q, q.qKo, isLast);
      postAI(payload, 16000).then(function (j) {
        if (RT.session !== sess) return;
        if (j && j.ok) { finish(shapeAiTalk(j, sess, topic, isLast)); }
        else { aiFailed(); finish(localTalkReply(sess, text, topic)); }
      });
    } else {
      RT.thinkTimer = setTimeout(function () { finish(localTalkReply(sess, text, topic)); }, 700);
    }
  }

  /* ── Step 4. Wrap-up ── */
  function buildLocalReport(sess) {
    var topic = curTopic(sess), t = curTeacher(sess);
    var answers = sess.answers || [];
    var totalWords = sess.words || 0;
    var qs = sessQs(sess);
    var good = [];
    if (answers.length >= qs.length) good.push('질문 ' + qs.length + '개에 모두 영어로 대답했어요!');
    else if (answers.length) good.push('질문 ' + answers.length + '개에 영어로 대답했어요!');
    if (totalWords) good.push('영어로 모두 ' + totalWords + '단어를 말했어요.');
    var kws = Object.keys(sess.kwUsed || {});
    if (kws.length) good.push("'" + kws.slice(0, 3).join("', '") + "' 같은 주제 단어를 잘 썼어요.");
    if (!(sess.tips || []).length) good.push('문법 실수 없이 자연스럽게 문장을 말했어요.');
    if (answers.some(function (a) { return a.words >= 6; })) good.push('긴 문장으로 자신 있게 말했어요!');
    if ((sess.exprDone || []).filter(Boolean).length >= 2) good.push('핵심 표현 ' + (sess.exprDone || []).filter(Boolean).length + '개를 정확하게 따라 말했어요.');
    if (good.length < 3) good.push('끝까지 집중해서 ' + t.name + ' 선생님과 수업을 마쳤어요.');
    good = good.slice(0, 4);
    var seen = {}, tips = [];
    (sess.tips || []).forEach(function (x) {
      var key = x.from + '>' + x.to;
      if (seen[key]) return; seen[key] = 1;
      tips.push(x.from + ' → ' + x.to + (x.why ? ' (' + x.why + ')' : ''));
    });
    if (!tips.length) tips.push('오늘은 큰 실수가 없었어요. 다음엔 대답을 2문장으로 조금 더 길게 말해 볼까요?');
    tips = tips.slice(0, 3);
    var stars = (answers.length >= qs.length && (sess.tips || []).length <= 1) ? 3 : 2;
    var summary = '오늘 ' + t.name + ' 선생님과 \'' + topic.en + ' (' + topic.ko + ')\' 주제로 영어 스피킹 수업을 마쳤어요. 핵심 표현 ' + topic.key.length + '개를 따라 말하고, ' + answers.length + '개의 질문에 영어로 대답했어요.';
    return {
      engine: 'local', model: '', summary: summary, good: good, tips: tips,
      expressions: topic.key.map(function (e) { return { en: e.en, ko: e.ko }; }),
      stars: stars, totalWords: totalWords, turns: answers.length,
      closing: "You did an amazing job today, Kevin! I'm so proud of you. See you next time!",
      closingKo: '오늘 정말 멋졌어, Kevin! 선생님이 아주 자랑스러워. 다음에 또 만나자!'
    };
  }
  function historyEntry(sess) {
    var topic = curTopic(sess), t = curTeacher(sess), r = sess.report || {};
    return {
      at: nowIso(), topicId: sess.topicId, topicTitle: topic.en, topicKo: topic.ko, emoji: topic.emoji,
      teacher: t.id, teacherName: t.name, turns: (sess.answers || []).length, totalWords: sess.words || 0,
      stars: r.stars || 2, expressions: r.expressions || [], good: r.good || [], tips: r.tips || [],
      summary: r.summary || '', engine: r.engine || 'local', sid: sess.id
    };
  }
  function pushHistory(sess) {
    DB.history.push(historyEntry(sess));
    if (DB.history.length > MAXH) DB.history = DB.history.slice(-MAXH);
  }
  function updateLastHistory(sess) {
    for (var i = DB.history.length - 1; i >= 0; i--) {
      if (DB.history[i].sid === sess.id) {
        var e = historyEntry(sess);
        DB.history[i] = Object.assign({}, DB.history[i], e);
        break;
      }
    }
  }
  function enterWrapup() {
    var sess = RT.session; if (!sess) return;
    stopListen(false); stopSay();
    sess.step = 3; sess.talkDone = true; RT.busy = false; RT.draft = ''; RT.showHints = false;
    if (!sess.awarded) {
      sess.awarded = true;
      try { if (typeof window.addTickets === 'function') window.addTickets(1, '영어 선생님 수업 완료'); } catch (e) { }
      try { if (typeof window.scheduleAutoSync === 'function') window.scheduleAutoSync(); } catch (e) { }
    }
    sess.report = buildLocalReport(sess);
    sess.lastSay = { en: sess.report.closing, ko: sess.report.closingKo };
    sess.log.push({ who: 'teacher', en: sess.report.closing, ko: sess.report.closingKo, tag: 'closing' });
    pushHistory(sess);
    saveDB();
    setStatus('great'); render(); window.scrollTo({ top: 0 });
    RT.greatTimer = setTimeout(function () {
      if (RT.session !== sess) return;
      speakLine(sess.report.closing, { ko: sess.report.closingKo, onDone: function () { if (RT.session === sess) { setStatus('idle'); paintControls(); } } });
    }, 900);
    if (RT.ai === true) {
      RT.reportAiBusy = true;
      postAI(aiReportPayload(sess), 18000).then(function (j) {
        RT.reportAiBusy = false;
        if (!j || !j.ok || RT.session !== sess || sess.step !== 3) return;
        mergeAiReport(sess, j);
        updateLastHistory(sess); saveDB(); render();
      });
    }
  }

  /* ═══════════════ 마이크 (Web Speech API) ═══════════════ */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function setInterim(text) {
    RT.interim = text || '';
    var box = $('#ttInterim');
    if (box) { box.textContent = RT.interim; box.classList.toggle('show', !!RT.interim); }
  }
  function clearSilence() { if (RT.silenceT) { clearTimeout(RT.silenceT); RT.silenceT = null; } }
  function armSilence() {
    clearSilence();
    RT.silenceT = setTimeout(function () {
      if (RT.listening && String(RT.draft || '').trim()) stopListen(true);
    }, 4500);
  }
  function startListen() {
    if (!SR) { toast('이 브라우저는 음성 인식을 지원하지 않아요. 직접 적어 주세요.'); return; }
    if (RT.listening || RT.busy) return;
    stopSay();
    RT.listening = true; RT.sttWanted = true; RT.sttText = ''; RT.interim = '';
    setStatus('listening'); render();
    try {
      var rec = new SR();
      rec.lang = 'en-US'; rec.continuous = true; rec.interimResults = true;
      RT.stt = rec;
      rec.onresult = function (ev) {
        if (!RT.listening) return;
        var fin = '', itr = '';
        for (var i = ev.resultIndex; i < ev.results.length; i++) {
          var res = ev.results[i];
          if (res.isFinal) fin += res[0].transcript + ' '; else itr += res[0].transcript;
        }
        if (fin) {
          RT.sttText = (RT.sttText ? RT.sttText.replace(/\s+$/, '') + ' ' : '') + fin.replace(/\s+/g, ' ').trim() + ' ';
        }
        setInterim(itr);
        RT.draft = (RT.sttText + itr).replace(/\s+/g, ' ').trim();
        var ta = $('#ttInput'); if (ta) ta.value = RT.draft;
        armSilence();
      };
      rec.onerror = function (ev) {
        var err = ev && ev.error;
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          toast('마이크 권한을 허용해 주세요. 직접 적어도 돼요.');
          RT.sttWanted = false; RT.listening = false;
          setStatus('idle'); render();
        }
      };
      rec.onend = function () {
        if (RT.sttWanted && RT.listening) { try { rec.start(); return; } catch (e) { } }
        if (RT.listening) { RT.listening = false; clearSilence(); setStatus('idle'); render(); }
      };
      rec.start();
      armSilence();
    } catch (e) {
      RT.listening = false; RT.sttWanted = false;
      toast('마이크를 시작할 수 없어요. 직접 적어 주세요.');
      setStatus('idle'); render();
    }
  }
  function stopListen(autoSubmit) {
    clearSilence();
    RT.sttWanted = false;
    var was = RT.listening;
    RT.listening = false;
    if (RT.stt) { try { RT.stt.stop(); } catch (e) { } RT.stt = null; }
    if (was) {
      if (autoSubmit && String(RT.draft || '').trim()) { submitByStep(); }
      else { setStatus('idle'); if (document.body.dataset.mode === 'tutor') render(); }
    }
  }
  function toggleMic() {
    if (RT.listening) stopListen(false); else startListen();
  }
  function submitByStep() {
    var sess = RT.session; if (!sess) return;
    if (!canAnswer()) { toast('선생님이 말씀하시는 중이에요. 잠깐만 기다려 주세요.'); return; }
    var ta = $('#ttInput');
    var text = String((ta ? ta.value : RT.draft) || RT.draft || '').trim();
    if (!text) { toast('먼저 대답을 적거나 🎤로 말해 주세요.'); return; }
    if (RT.listening) stopListen(false);
    RT.draft = ''; RT.showHints = false;
    if (sess.step === 0) submitWarm(text);
    else if (sess.step === 1) submitRepeat(text);
    else if (sess.step === 2) submitTalk(text);
  }
  function fillHint(text) {
    RT.draft = String(text || '');
    var ta = $('#ttInput');
    if (ta) { ta.value = RT.draft; ta.focus(); }
  }

  /* ═══════════════ 토글 · 재생 ═══════════════ */
  function setTeacher(id) {
    if (!TEACHERS[id]) return;
    DB.settings.teacher = id; saveDB();
    if (RT.session) { RT.session.teacher = id; saveDB(); }
    render();
    toast(TEACHERS[id].name + ' 선생님으로 바꿨어요');
    if (RT.session) {
      var sess = RT.session;
      var line = "Hi Kevin! It's me, " + TEACHERS[id].name + ". Let's keep going!";
      var ko = '안녕 Kevin! 나야, ' + TEACHERS[id].name + ' 선생님. 계속 이어서 해 보자!';
      sess.lastSay = { en: line, ko: ko };
      speakLine(line, { ko: ko, onDone: function () { if (RT.session === sess) { setStatus('idle'); paintControls(); } } });
    }
  }
  function setRate(r) {
    if (RATES.indexOf(+r) < 0) return;
    DB.settings.rate = +r; saveDB();
    $$('.tt-ratebtn').forEach(function (b) { b.classList.toggle('on', +b.dataset.rate === +r); });
    toast('선생님 말하기 속도 ' + r + 'x');
  }
  function toggleKo() {
    DB.settings.showKo = !DB.settings.showKo; saveDB();
    paintSubtitle();
  }
  function toggleTts() {
    DB.settings.tts = !DB.settings.tts; saveDB();
    if (!DB.settings.tts) stopSay();
    syncHud();
    var b = $('[data-tt="tts"]'); if (b) b.textContent = DB.settings.tts ? '🔊 목소리 켜짐' : '🔇 목소리 꺼짐';
    toast(DB.settings.tts ? '선생님 목소리를 켰어요' : '선생님 목소리를 껐어요');
  }
  function replay() {
    if (!RT.lastSay.en) return;
    var sess = RT.session;
    speakLine(RT.lastSay.en, { ko: RT.lastSay.ko, onDone: function () { if (RT.session === sess) { setStatus('idle'); paintControls(); } } });
  }
  function slowReplay() {
    if (!RT.lastSay.en) return;
    var sess = RT.session;
    var r = Math.max(0.55, effectiveRate() - 0.25);
    speakLine(RT.lastSay.en, { ko: RT.lastSay.ko, rate: r, onDone: function () { if (RT.session === sess) { setStatus('idle'); paintControls(); } } });
  }
  function stopAll() {
    clearSilence();
    RT.sttWanted = false; RT.listening = false;
    if (RT.stt) { try { RT.stt.stop(); } catch (e) { } RT.stt = null; }
    if (RT.greatTimer) { clearTimeout(RT.greatTimer); RT.greatTimer = null; }
    if (RT.thinkTimer) { clearTimeout(RT.thinkTimer); RT.thinkTimer = null; }
    RT.sayTok++;
    if (RT.sayTimer) { clearTimeout(RT.sayTimer); RT.sayTimer = null; }
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { }
    RT.busy = false; RT.reportAiBusy = false; RT.interim = ''; RT.sttText = '';
    if (RT.status !== 'idle') RT.status = 'idle';
  }

  /* ═══════════════ 화면 HTML ═══════════════ */
  function stepperHtml(sess) {
    return '<ol class="tt-steps" aria-label="수업 단계">' + STEPNAMES.map(function (n, i) {
      var cls = i < sess.step ? 'done' : (i === sess.step ? 'on' : '');
      return '<li class="' + cls + '"><span class="tt-stepnum">' + (i < sess.step ? '✓' : (i + 1)) + '</span><span class="tt-stepic">' + STEPICONS[i] + '</span><b>' + n + '</b></li>';
    }).join('') + '</ol>';
  }
  function logHtml(sess) {
    if (!sess.log || !sess.log.length) return '<div class="tt-lognone">수업을 시작하면 대화가 여기에 쌓여요.</div>';
    return sess.log.map(function (m) {
      if (m.who === 'kevin') {
        return '<div class="tt-bubble kevin"><span class="tt-who">🧒 Kevin</span><p>' + esc(m.en) + '</p></div>';
      }
      var tip = m.tip ? '<div class="tt-tip">💡 <s>' + esc(m.tip.from) + '</s> → <b>' + esc(m.tip.to) + '</b><small>' + esc(m.tip.why) + '</small></div>' : '';
      return '<div class="tt-bubble teacher"><span class="tt-who">' + esc(curTeacher(sess).name) + '</span><p>' + esc(m.en) + '</p>' + tip + '</div>';
    }).join('');
  }
  function feedbackStripHtml(fb) {
    if (!fb) return '';
    var h = '<div class="tt-fb">';
    h += '<div class="tt-fb-praise">🌟 <b>' + esc(fb.praise || 'Great job, Kevin!') + '</b></div>';
    if (fb.reaction) h += '<div class="tt-fb-re">' + esc(fb.reaction) + '</div>';
    if (fb.tip) h += '<div class="tt-tip">💡 <s>' + esc(fb.tip.from) + '</s> → <b>' + esc(fb.tip.to) + '</b><small>' + esc(fb.tip.why) + '</small></div>';
    h += '</div>';
    return h;
  }
  function answerBoxHtml(hints, placeholder, sendLabel) {
    var hh = '';
    if (hints && hints.length) {
      hh = '<div class="tt-hints' + (RT.showHints ? ' show' : '') + '">' +
        hints.map(function (t) { return '<button type="button" class="tt-hintchip" data-tt="hintchip" data-text="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div>';
    }
    return '<div class="tt-answerbox">' +
      '<div class="tt-ansrow">' +
      '<button type="button" class="tt-mic' + (RT.listening ? ' on' : '') + '" id="ttMic" data-tt="mic">' + (RT.listening ? '⏹ 듣기 끝내기' : '🎤 말하기') + '</button>' +
      (hints && hints.length ? '<button type="button" class="tt-hintbtn' + (RT.showHints ? ' on' : '') + '" data-tt="hints" aria-pressed="' + (RT.showHints ? 'true' : 'false') + '">💡 말하기 힌트</button>' : '') +
      '</div>' + hh +
      '<div class="tt-inputrow">' +
      '<textarea id="ttInput" class="tt-input" rows="2" placeholder="' + esc(placeholder || '영어로 대답을 적거나 🎤를 눌러 말해요') + '" autocapitalize="off" autocomplete="off" spellcheck="false">' + esc(RT.draft) + '</textarea>' +
      '<button type="button" class="tt-send" id="ttSend" data-tt="send"' + (canAnswer() ? '' : ' disabled') + '>' + esc(sendLabel || '보내기') + ' ➤</button>' +
      '</div>' +
      '<div class="tt-interim" id="ttInterim">' + esc(RT.interim) + '</div>' +
      '<div class="tt-inputnote">🎤 마이크를 누르고 영어로 말하거나, 위에 직접 적어도 돼요. (Enter로 보내기)</div>' +
      '</div>';
  }
  function panelHtml(sess) {
    var topic = curTopic(sess), teacher = curTeacher(sess);
    var kb = DB.settings.showKo;
    if (sess.step === 0) {
      var wq = topic.warm;
      var h = '<div class="tt-phead"><span class="tt-stepbadge">Step 1</span><h2>Warm-up <small>선생님과 인사하고 첫 질문에 대답해요</small></h2></div>';
      h += '<div class="tt-qcard"><div class="tt-qlabel">' + esc(teacher.name) + ' 선생님의 첫 질문</div>' +
        '<div class="tt-qen">' + esc(wq.q) + '</div>' +
        (kb ? '<div class="tt-qko">' + esc(wq.qKo) + '</div>' : '') + '</div>';
      if (sess.warmDone) {
        h += feedbackStripHtml(sess.warmFeedback);
        h += '<button type="button" class="tt-btn primary wide" data-tt="to-expr">📖 Key Expressions 보기 →</button>';
      } else if (RT.status === 'thinking') {
        h += '<div class="tt-thinkingbar"><span class="tt-dots"><i></i><i></i><i></i></span> 선생님이 대답을 듣고 있어요…</div>' + answerBoxHtml(wq.hints, '선생님의 첫 질문에 영어로 대답해 보세요', '보내기');
      } else {
        h += answerBoxHtml(wq.hints, '선생님의 첫 질문에 영어로 대답해 보세요', '보내기');
      }
      return h;
    }
    if (sess.step === 1) {
      var key = topic.key, ex = key[sess.exprIdx] || key[0];
      var dots = key.map(function (_, i) { return '<i class="' + (sess.exprDone[i] ? 'done' : (i === sess.exprIdx ? 'on' : '')) + '"></i>'; }).join('');
      var h2 = '<div class="tt-phead"><span class="tt-stepbadge">Step 2</span><h2>Key Expressions <small>오늘의 표현을 선생님처럼 따라 말해요</small></h2></div>';
      h2 += '<div class="tt-exprdots">' + dots + '<span>' + (sess.exprIdx + 1) + ' / ' + key.length + '</span></div>';
      h2 += '<div class="tt-exprcard">' +
        '<div class="tt-expr-en">' + esc(ex.en) + '</div>' +
        '<div class="tt-expr-ko">' + esc(ex.ko) + '</div>' +
        '<div class="tt-expr-ex"><small>예문</small> ' + esc(ex.ex) + '</div>' +
        '<div class="tt-expr-actions">' +
        '<button type="button" class="tt-ctl" data-tt="say-expr">🔊 듣기</button>' +
        '<button type="button" class="tt-ctl" data-tt="slow-expr">🐢 천천히</button>' +
        '</div></div>';
      if (sess.repeatMsg && sess.repeatMsg.idx === sess.exprIdx) {
        h2 += '<div class="tt-repeat ' + (sess.repeatMsg.ok ? 'ok' : 'retry') + '">' + esc(sess.repeatMsg.text) + '</div>';
      }
      h2 += answerBoxHtml(null, '선생님이 읽은 표현을 그대로 따라 말해 보세요', '따라 말하기');
      h2 += '<div class="tt-nextrow"><button type="button" class="tt-btn primary" data-tt="expr-next">' + (sess.exprIdx < key.length - 1 ? '다음 표현 →' : '💬 Topic Talk 시작 →') + '</button></div>';
      return h2;
    }
    if (sess.step === 2) {
      var h3 = '<div class="tt-phead"><span class="tt-stepbadge">Step 3</span><h2>Topic Talk <small>' + esc(topic.en) + ' · 선생님과 5번 대화해요</small></h2></div>';
      if (sess.talkDone) {
        h3 += '<div class="tt-donecard"><div class="tt-doneem">🎉</div><h3>모든 질문에 대답했어요!</h3><p>' + esc(teacher.name) + ' 선생님과의 대화를 마쳤어요. 오늘 배운 표현과 피드백을 정리해 볼게요.</p></div>';
        h3 += feedbackStripHtml(sess.lastFeedback);
        h3 += '<button type="button" class="tt-btn primary wide" data-tt="to-report">🎉 수업 리포트 보기 →</button>';
        return h3;
      }
      var qs2 = sessQs(sess);
      var q = qs2[sess.turn];
      var prog = Math.round(((sess.turn) / qs2.length) * 100);
      h3 += '<div class="tt-progress"><div class="tt-progress-head"><span>Question ' + (sess.turn + 1) + ' / ' + qs2.length + '</span><span class="tt-pbar"><i style="width:' + prog + '%"></i></span></div>';
      h3 += '<div class="tt-qcard"><div class="tt-qlabel">' + esc(teacher.name) + ' 선생님의 질문</div>' +
        '<div class="tt-qen">' + esc(q.q) + '</div>' +
        (kb ? '<div class="tt-qko">' + esc(q.qKo) + '</div>' : '') + '</div></div>';
      if (sess.turn > 0 || sess.lastFeedback) h3 += feedbackStripHtml(sess.lastFeedback);
      if (RT.status === 'thinking' || RT.busy) {
        h3 += '<div class="tt-thinkingbar"><span class="tt-dots"><i></i><i></i><i></i></span> ' + esc(teacher.name) + ' 선생님이 Kevin의 대답을 듣고 있어요…</div>';
      }
      h3 += answerBoxHtml(q.hints, '선생님의 질문에 영어로 대답해 보세요. 막히면 💡 말하기 힌트!', '보내기');
      return h3;
    }
    /* step 3. Wrap-up */
    var r = sess.report || buildLocalReport(sess);
    var stars = r.stars || 2;
    var starHtml = '';
    for (var i = 0; i < 3; i++) starHtml += '<span class="' + (i < stars ? 'on' : '') + '">★</span>';
    var h4 = '<div class="tt-report">' +
      '<div class="tt-report-top"><div class="tt-reyebrow">LESSON COMPLETE · ' + STEPNAMES[3] + '</div>' +
      '<h2>🎉 Great job, Kevin!</h2>' +
      '<div class="tt-stars" aria-label="별 ' + stars + '개">' + starHtml + '</div>' +
      '<div class="tt-reptopic">' + topic.emoji + ' ' + esc(topic.en) + ' <small>' + esc(topic.ko) + ' · ' + esc(teacher.name) + ' · ' + fmtWhen(sess.startedAt) + '</small></div>' +
      '<div class="tt-repbadge">' + (r.engine === 'ai' ? '🤖 AI 선생님 리포트' : '📱 기본 튜터 리포트') + '</div>' +
      '<p class="tt-repsummary">' + esc(r.summary || '') + '</p>' +
      '</div>' +
      '<div class="tt-repstats"><div><b>' + (r.turns || (sess.answers || []).length) + '/' + sessQs(sess).length + '</b><small>대답한 질문</small></div>' +
      '<div><b>' + (r.totalWords || sess.words || 0) + '</b><small>말한 영어 단어</small></div>' +
      '<div><b>' + topic.key.length + '</b><small>배운 핵심 표현</small></div></div>' +
      '<div class="tt-repblock"><h3>📖 오늘 배운 핵심 표현</h3><ul class="tt-exprlist">' +
      (r.expressions || []).map(function (e) { return '<li><b>' + esc(e.en) + '</b><small>' + esc(e.ko) + '</small></li>'; }).join('') + '</ul></div>' +
      '<div class="tt-repblock"><h3>✅ 잘한 점</h3><ul class="tt-goodlist">' +
      (r.good || []).map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="tt-repblock"><h3>💡 교정 포인트</h3><ul class="tt-tiplist">' +
      (r.tips || []).map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="tt-ticketbanner"><span class="tt-tk">🎟️</span><div><b>버스 티켓 +1장 적립!</b><small>지금 모은 버스 티켓 ' + ticketsNow() + ' / 20장</small></div></div>' +
      '<div class="tt-repactions">' +
      '<button type="button" class="tt-btn primary" data-tt="home">🔁 다른 주제로 수업하기</button>' +
      '<button type="button" class="tt-btn ghost" data-tt="restart-topic">▶ 같은 주제로 한 번 더</button>' +
      '<button type="button" class="tt-btn ghost" data-tt="replay-report">🔊 선생님 총평 듣기</button>' +
      '</div></div>';
    return h4;
  }
  function lessonHtml(sess) {
    var topic = curTopic(sess), teacher = curTeacher(sess);
    var say = sess.lastSay || RT.lastSay || { en: '', ko: '' };
    var stepLabel = STEPNAMES[sess.step] || STEPNAMES[0];
    return '<div class="tt-wrap tt-lesson">' +
      '<div class="tt-lesson-top">' +
      '<button type="button" class="tt-back" data-tt="home">← 주제 고르기</button>' +
      '<div class="tt-topicpill">' + topic.emoji + ' <b>' + esc(topic.en) + '</b><span>' + esc(topic.ko) + '</span></div>' +
      '</div>' +
      stepperHtml(sess) +
      '<div class="tt-grid">' +
      '<section class="tt-stage" id="ttStage" data-state="' + RT.status + '" data-teacher="' + teacher.id + '">' +
      '<div class="tt-video">' +
      '<div class="tt-topbar">' +
      '<div class="tt-nameplate"><span class="tt-livedot"></span>' + teacher.flag + ' <b>' + esc(teacher.name) + '</b><small>' + esc(teacher.from) + '</small></div>' +
      '<div class="tt-status" id="ttStatus">' + statusChipHtml(RT.status) + '</div>' +
      '</div>' +
      '<div class="tt-avatar-wrap">' +
      '<div class="tt-ring r1"></div><div class="tt-ring r2"></div><div class="tt-ring r3"></div>' +
      '<div class="tt-wavebars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
      '<img class="tt-avatar" id="ttAvatar" src="' + teacher.img + '" alt="' + esc(teacher.name) + ' English teacher" width="768" height="768" draggable="false">' +
      '<div class="tt-greatbadge">🌟 Great Job!</div>' +
      '<div class="tt-thinkdots"><i></i><i></i><i></i></div>' +
      '</div>' +
      '<div class="tt-subtitle" id="ttSubtitle">' +
      '<div class="tt-say-en" id="ttSayEn">' + esc(say.en) + '</div>' +
      '<div class="tt-say-ko" id="ttSayKo"' + (DB.settings.showKo ? '' : ' hidden') + '>' + esc(say.ko) + '</div>' +
      '</div>' +
      '</div>' +
      '<div class="tt-controls">' +
      '<button type="button" class="tt-ctl" data-tt="replay">🔊 다시 듣기</button>' +
      '<button type="button" class="tt-ctl" data-tt="slow">🐢 느리게 듣기</button>' +
      '<button type="button" class="tt-ctl' + (DB.settings.showKo ? ' on' : '') + '" data-tt="ko" aria-pressed="' + (DB.settings.showKo ? 'true' : 'false') + '">한글 뜻 보기</button>' +
      '<div class="tt-rate" role="group" aria-label="말하기 속도">' +
      RATES.map(function (r) { return '<button type="button" class="tt-ratebtn' + (+DB.settings.rate === r ? ' on' : '') + '" data-tt="rate" data-rate="' + r + '">' + r + 'x</button>'; }).join('') +
      '</div>' +
      '<button type="button" class="tt-ctl tt-switch" data-tt="switch-teacher" title="선생님 바꾸기">🔁 ' + esc(teacher.id === 'emma' ? 'Mr. Alex' : 'Ms. Emma') + '</button>' +
      '</div>' +
      '<div class="tt-livebar' + ((RT.listening || RT.status === 'thinking') ? ' on' : '') + '" id="ttLivebar"><span class="tt-livedot"></span><span id="ttLiveText">' + (RT.status === 'listening' ? 'Listening to Kevin...' : RT.status === 'thinking' ? '선생님이 Kevin의 대답을 듣고 있어요…' : 'Your turn, Kevin!') + '</span></div>' +
      '</section>' +
      '<section class="tt-panel" id="ttPanel">' + panelHtml(sess) + '</section>' +
      '</div>' +
      '<section class="tt-logbox"><div class="tt-loghead">🗒️ 오늘의 수업 대화 <span>' + (sess.log ? sess.log.length : 0) + '줄 · Step ' + (sess.step + 1) + ' ' + stepLabel + '</span></div><div class="tt-log" id="ttLog">' + logHtml(sess) + '</div></section>' +
      '</div>';
  }
  function homeHtml() {
    var t = curTeacher(null);
    var hist = DB.history.slice().reverse();
    var next = (function () { var d = new Date(); return d.getMonth() + 1 + '/' + d.getDate(); })();
    var resume = '';
    var pend = RT.pending || DB.session;
    if (pend && pend.step < 3) {
      var sp = topicById(pend.topicId, pend.custom) || { emoji: '📘', en: 'Lesson', ko: '' };
      resume = '<div class="tt-resume"><div class="tt-resumecopy"><b>📖 이어서 하기</b><small>' + sp.emoji + ' ' + esc(sp.en) + ' · Step ' + (pend.step + 1) + ' ' + STEPNAMES[pend.step] + '</small></div>' +
        '<button type="button" class="tt-btn primary" data-tt="resume">이어서 계속하기 →</button></div>';
    }
    var topics = TOPICS.map(function (tp) {
      var done = DB.history.some(function (h) { return h.topicId === tp.id; });
      return '<button type="button" class="tt-topic' + (done ? ' done' : '') + '" data-tt="pick-topic" data-id="' + tp.id + '">' +
        '<span class="tt-temoji">' + tp.emoji + '</span>' +
        '<span class="tt-tbody"><b>' + esc(tp.en) + '</b><small>' + esc(tp.ko) + '</small>' +
        (tp.tag ? '<i class="tt-tag">' + esc(tp.tag) + '</i>' : (done ? '<i class="tt-tag done">✓ 수업 완료</i>' : '')) + '</span>' +
        '</button>';
    }).join('');
    var histHtml = '';
    if (hist.length) {
      histHtml = '<section class="tt-hist"><div class="tt-secthead"><h2>🗂️ 최근 수업</h2><span>' + hist.length + '번</span></div><div class="tt-histlist">' +
        hist.slice(0, 5).map(function (h) {
          var st = h.stars || 2;
          return '<div class="tt-hitem"><span class="tt-hemoji">' + (h.emoji || '📘') + '</span><div class="tt-hbody"><b>' + esc(h.topicTitle) + '</b>' +
            '<small>' + esc(h.topicKo || '') + ' · ' + esc(h.teacherName || '') + ' · ' + fmtWhen(h.at) + '</small>' +
            '<p>' + esc(String(h.summary || '').slice(0, 100)) + '</p></div>' +
            '<span class="tt-hstars">' + '★'.repeat(st) + '☆'.repeat(Math.max(0, 3 - st)) + '</span></div>';
        }).join('') + '</div></section>';
    }
    return '<div class="tt-wrap tt-home">' +
      '<section class="tt-hero">' +
      '<div class="tt-hero-stage">' +
      '<div class="tt-hero-glow"></div>' +
      '<img class="tt-hero-img" src="' + t.img + '" alt="' + esc(t.name) + ' 선생님" width="768" height="768">' +
      '<div class="tt-hero-live"><span class="tt-livedot"></span>ONLINE · ' + t.flag + ' ' + esc(t.name) + '</div>' +
      '<div class="tt-hero-note">' + (t.id === 'emma' ? '“Hi Kevin! Let\'s speak English together!”' : '“Hello Kevin! Are you ready for fun English?”') + '</div>' +
      '</div>' +
      '<div class="tt-hero-copy">' +
      '<div class="tt-eyebrow">AI ENGLISH TEACHER · 원어민 선생님과 1:1 스피킹 수업</div>' +
      '<h1>' + esc(t.name) + ' 선생님과<br><em>영어로 수업해요</em></h1>' +
      '<p>10살 Kevin의 눈높이에 맞춘 10개 주제 · 4단계 수업. 선생님이 영어로 말을 걸고, Kevin이 말하거나 입력하면 칭찬과 부드러운 교정 팁을 주고 다음 질문으로 이어 가요. 수업을 마치면 <b>🎟️ 버스 티켓 +1장</b>!</p>' +
      '<div class="tt-teachers">' +
      ['emma', 'alex'].map(function (id) {
        var tt = TEACHERS[id];
        return '<button type="button" class="tt-tcard' + (t.id === id ? ' on' : '') + '" data-tt="teacher" data-id="' + id + '">' +
          '<img src="' + tt.img + '" alt="' + esc(tt.name) + '" width="768" height="768" loading="lazy">' +
          '<span><b>' + tt.flag + ' ' + esc(tt.name) + '</b><small>' + esc(tt.country) + ' · ' + esc(tt.tagline) + '</small></span>' +
          '</button>';
      }).join('') + '</div>' +
      '<div class="tt-settingrow">' +
      '<div class="tt-rate" role="group" aria-label="말하기 속도">' +
      RATES.map(function (r) { return '<button type="button" class="tt-ratebtn' + (+DB.settings.rate === r ? ' on' : '') + '" data-tt="rate" data-rate="' + r + '">' + r + 'x</button>'; }).join('') +
      '</div>' +
      '<button type="button" class="tt-ctl" data-tt="tts">' + (DB.settings.tts ? '🔊 목소리 켜짐' : '🔇 목소리 꺼짐') + '</button>' +
      '</div>' +
      '</div>' +
      '</section>' +
      resume +
      '<section class="tt-topics">' +
      '<div class="tt-secthead"><h2>오늘은 어떤 이야기를 해 볼까요?</h2><span>10개 주제 + ✨ 자유 주제 · 오늘 ' + next + '</span></div>' +
      '<div class="tt-tgrid">' + topics + '</div>' +
      '<div class="tt-free">' +
      '<div class="tt-free-head"><span class="tt-temoji">✨</span><div><b>Free Topic · 자유 주제</b><small>영어나 한글로 원하는 주제를 적으면 선생님이 그 주제로 수업을 준비해요.</small></div></div>' +
      '<div class="tt-free-row"><input id="ttFreeInput" type="text" maxlength="40" placeholder="예: robots, my pet, taekwondo (영어/한글 모두 OK)" value="' + esc(RT.freeInput || '') + '" autocomplete="off">' +
      '<button type="button" class="tt-btn primary" data-tt="free-start">수업 시작 →</button></div>' +
      '</div>' +
      '</section>' +
      histHtml +
      '</div>';
  }
  function tutorSubHtml() {
    if (RT.session) {
      var topic = curTopic(RT.session);
      var step = STEPNAMES[RT.session.step] || STEPNAMES[0];
      return '<span class="chip on" style="pointer-events:none">' + topic.emoji + ' ' + esc(topic.en) + '</span>' +
        '<span class="chip" style="pointer-events:none">Step ' + (RT.session.step + 1) + '/4 · ' + step + '</span>' +
        '<div class="grow"></div><span class="tt-aibadge-wrap">' + aiBadgeHtml() + '</span>' +
        '<button type="button" class="chip" data-tt="home">← 주제 바꾸기</button>';
    }
    return '<span class="chip on" style="pointer-events:none">👩‍🏫 AI 외국인 영어 선생님</span>' +
      '<span class="chip" style="pointer-events:none">🎟️ 버스 티켓 ' + ticketsNow() + ' / 20</span>' +
      '<div class="grow"></div><span class="tt-aibadge-wrap">' + aiBadgeHtml() + '</span>';
  }

  /* ═══════════════ render 훅 (index.html) ═══════════════ */
  function render() {
    var sb = $('#subbar');
    if (sb && document.body.dataset.mode === 'tutor') sb.innerHTML = tutorSubHtml();
    if (typeof window.renderTutor === 'function') window.renderTutor();
    else {
      var v = $('#view'); if (v) v.innerHTML = RT.session ? lessonHtml(RT.session) : homeHtml();
      paintStatus(); syncHud();
    }
  }
  window.tutorViewHtml = function () { return RT.session ? lessonHtml(RT.session) : homeHtml(); };
  window.tutorSubHtml = function () { return tutorSubHtml(); };
  window.tutorAfterRender = function () {
    paintStatus(); syncHud();
    if (!RT.aiChecked && !RT.aiProbing) probeAI();
  };
  window.tutorModeChange = function (m) {
    if (m !== 'tutor') {
      stopAll();
      if (RT.session && RT.session.lastSay) RT.lastSay = RT.session.lastSay;
    } else {
      syncHud();
      if (!RT.aiChecked) probeAI();
    }
  };

  /* ═══════════════ 이벤트 ═══════════════ */
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-tt]') : null;
    if (!t) return;
    var act = t.dataset.tt;
    if (act === 'home') { goHome(); return; }
    if (act === 'pick-topic') { startLesson(t.dataset.id, ''); return; }
    if (act === 'free-start') {
      var inp = $('#ttFreeInput'); var v = String((inp ? inp.value : RT.freeInput) || '').trim();
      if (!v) { toast('원하는 주제를 먼저 적어 주세요'); if (inp) inp.focus(); return; }
      RT.freeInput = v; startLesson('free', v); return;
    }
    if (act === 'teacher') { setTeacher(t.dataset.id); return; }
    if (act === 'rate') { setRate(+t.dataset.rate); return; }
    if (act === 'tts') { toggleTts(); return; }
    if (act === 'resume') { resumeLesson(); return; }
    if (!RT.session) return;
    if (act === 'ko') { toggleKo(); return; }
    if (act === 'replay') { replay(); return; }
    if (act === 'slow') { slowReplay(); return; }
    if (act === 'switch-teacher') { setTeacher(DB.settings.teacher === 'emma' ? 'alex' : 'emma'); return; }
    if (act === 'mic') { toggleMic(); return; }
    if (act === 'hints') { RT.showHints = !RT.showHints; render(); var i2 = $('#ttInput'); if (i2) i2.focus(); return; }
    if (act === 'hintchip') { fillHint(t.dataset.text); return; }
    if (act === 'send') { submitByStep(); return; }
    if (act === 'to-expr') { enterExpressions(); return; }
    if (act === 'say-expr') { speakCurrentExpr(); return; }
    if (act === 'slow-expr') { speakCurrentExpr(0.65); return; }
    if (act === 'expr-next') { nextExpression(); return; }
    if (act === 'to-report') { enterWrapup(); return; }
    if (act === 'restart-topic') { restartLesson(); return; }
    if (act === 'replay-report') { speakReportSummary(); return; }
  });
  document.addEventListener('input', function (e) {
    if (!e.target) return;
    if (e.target.id === 'ttInput') RT.draft = e.target.value;
    if (e.target.id === 'ttFreeInput') RT.freeInput = e.target.value;
  });
  document.addEventListener('keydown', function (e) {
    if (!e.target) return;
    if (e.target.id === 'ttInput' && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault(); submitByStep();
    }
    if (e.target.id === 'ttFreeInput' && e.key === 'Enter') {
      e.preventDefault();
      var freeBtn = document.querySelector('[data-tt="free-start"]');
      if (freeBtn) freeBtn.click();
    }
  });
  window.addEventListener('beforeunload', function () { stopAll(); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden' && RT.listening) stopListen(false);
  });
  (function bindHud() {
    var b = document.getElementById('tutorSoundBtn');
    if (b) b.addEventListener('click', function () { toggleTts(); });
    if (window.speechSynthesis && window.speechSynthesis.addEventListener) {
      window.speechSynthesis.addEventListener('voiceschanged', function () { /* 목소리 목록 갱신 시 자동으로 다시 고름 */ });
    }
    syncHud();
  })();

  /* 검증·테스트용 음성 선택 결과 노출 (실제 재생에는 영향 없음) */
  window.TutorTeacherVoice = {
    plan: function (id) { return voicePlan(TEACHERS[id] || TEACHERS.emma); },
    plans: function () { return { alex: voicePlan(TEACHERS.alex), emma: voicePlan(TEACHERS.emma) }; },
    savePitch: { alexMale: ALEX_MALE_PITCH, alexFallback: ALEX_FALLBACK_PITCH, emma: EMMA_PITCH }
  };
})();

/* ═══════════════════════════════════════════════════════════
   Every Studytime · OPIc 실전 모의고사 — 문항 데이터 (1/2)
   배경 설문 15개 항목 · 자기소개 · 난이도 1~6 · 추천 세트
   각 항목 = 실제 OPIc 콤보 3문항(묘사 → 습관 → 경험) + AL 모범 답변
   ═══════════════════════════════════════════════════════════ */
window.OEX_DATA = window.OEX_DATA || {};
(function (D) {
  function Q(en, ko, al, keys) { return { en: en, ko: ko, al: al, keys: keys || [] }; }
  function S(id, cat, label, ko, words, qs) { return { id: id, cat: cat, label: label, ko: ko, words: words, qs: qs }; }

  /* ── 자기소개 (1번) ── */
  D.INTRO = Q(
    "Tell me a little about yourself. Where do you live, what do you do, and what do you like to do in your free time?",
    "자기소개를 해 주세요. 어디에 사는지, 무슨 일을 하는지, 여가에는 무엇을 하는지 말해 주세요.",
    "Let me introduce myself. I live in Suwon with my wife and our ten-year-old son, and I work in the IT department of a manufacturing company, where I take care of the systems that keep the factory running. I have been in this field for about fifteen years. In my free time I like to read, hike on the small mountain near my apartment, and travel with my family whenever we can. I am also trying to improve my English, which is why I am taking this test today. I would describe myself as a careful person who likes to finish what he starts.",
    ["take care of (~을 맡아 돌보다)", "which is why (~그래서)", "I would describe myself as (~라고 말하고 싶어요)", "finish what he starts (시작한 일은 끝낸다)"]
  );

  /* ── 난이도(Self-Assessment) 1~6 ── */
  D.LEVELS = [
    { n: 1, name: "1단계 · 기초", ko: "단어와 짧은 문장으로 답해도 괜찮아요", sample: "I like movies. I watch movies at home." },
    { n: 2, name: "2단계 · 초급", ko: "짧은 문장 2~3개를 이어서 말해요", sample: "I usually watch movies on weekends with my family. It is fun." },
    { n: 3, name: "3단계 · 중급", ko: "이유를 붙여 한두 문장 더 말해요", sample: "I like watching movies at home because it is comfortable, and I can pause when I want." },
    { n: 4, name: "4단계 · 중상급", ko: "구체적인 예를 들어 3~4문장으로 답해요", sample: "I enjoy movies with a strong story, and I usually watch them at home on weekends after my son goes to bed." },
    { n: 5, name: "5단계 · 고급 (AL 권장)", ko: "경험·비교·감정을 섞어 길게 답해요", sample: "I prefer character-driven films to action movies, mainly because I enjoy stories that make me think about ordinary people." },
    { n: 6, name: "6단계 · 최상급 (AL 권장)", ko: "복문·관용표현으로 자연스럽게 이어 말해요", sample: "To be honest, I tend to prefer quiet, character-driven films over big action movies, simply because they leave me thinking long after the credits roll." }
  ];

  /* ── 배경 설문 15개 항목 ── */
  D.SURVEY = [

    S("office", "직업·일", "사무직 회사원", "회사 사무직", ["office", "work", "company", "team", "meeting", "report", "department", "deadline"], [
      Q("You said you work at an office. Describe your job and your workplace in detail.",
        "사무직이라고 하셨죠. 하는 일과 사무실 모습을 자세히 묘사해 주세요.",
        "I work as an operations manager at a mid-sized manufacturing company just outside Seoul. My team of six keeps the company's systems running, so my day is a mix of checking servers, answering requests from other departments, and writing short reports for my boss. Our office is on the fifth floor, with a big window facing the parking lot, and it is usually quiet in the morning but noisy after lunch when everyone comes back from the cafeteria. I enjoy it because I can see the results of my work right away.",
        ["a mix of A and B (A와 B가 섞인)", "keep ~ running (~을 돌아가게 하다)", "just outside Seoul (서울 근교)", "see the results of my work (내 일의 결과를 보다)"]),
      Q("Tell me about a typical day at work, from the moment you arrive until you leave.",
        "출근해서 퇴근할 때까지, 회사에서의 하루를 이야기해 주세요.",
        "I usually get to the office around eight thirty, and the first thing I do is make a cup of coffee and check my email. At nine we have a short team meeting where we share what we are working on, and after that I answer requests from other departments, which can take all morning. I have lunch with my colleagues at the company cafeteria, and in the afternoon I focus on bigger projects, like planning a system upgrade. I try to leave by six, but when a deadline is close, I stay until eight or nine.",
        ["the first thing I do is (~하는 것이 첫 일이에요)", "which can take all morning (오전 내내 걸리기도 해요)", "when a deadline is close (마감이 가까우면)"]),
      Q("Talk about a memorable project you worked on. What was it, what did you do, and how did it turn out?",
        "기억에 남는 프로젝트가 있나요? 무엇이었고, 어떻게 했고, 결과는 어땠는지 말해 주세요.",
        "Last spring my team had to move an old file server to a new data center without stopping the factory. It was stressful because even ten minutes of downtime would have cost us a lot, so we practiced the switch twice at night and wrote a step-by-step checklist. On the actual day, everything went smoothly until one cable was plugged into the wrong port, and I caught it in the first two minutes. We finished ahead of schedule, and my boss mentioned it in the quarterly meeting. I learned that rehearsal matters more than confidence.",
        ["downtime (가동 중단)", "went smoothly (순조롭게 진행됐다)", "ahead of schedule (예정보다 빨리)", "rehearsal matters more than confidence (연습이 자신감보다 중요하다)"])
    ]),

    S("tech", "직업·일", "IT·개발 직장인", "IT·개발 직장인", ["IT", "system", "server", "database", "engineer", "problem", "tool", "code"], [
      Q("You said you work in IT. Describe what you do and the people you work with.",
        "IT 분야에서 일한다고 하셨죠. 무슨 일을 하고, 어떤 사람들과 일하는지 묘사해 주세요.",
        "I work in the IT department of a company that builds parts for electric buses, and my main job is to keep our internal tools and databases stable. I spend about half of my time fixing problems that people report, and the other half building small improvements, such as an automatic report that used to be made by hand. I work with four engineers and two planners, and we sit in an open office where people often talk across the desks. The atmosphere is casual, but everyone takes deadlines seriously.",
        ["keep ~ stable (~을 안정적으로 유지하다)", "such as (~와 같은)", "take deadlines seriously (마감을 중요하게 여기다)"]),
      Q("Tell me about a typical week at work. What do you usually do, and when is the busiest time?",
        "보통 한 주가 어떻게 흘러가는지, 가장 바쁜 때는 언제인지 말해 주세요.",
        "My week usually starts with a planning meeting on Monday morning, where we decide which requests to handle first. Tuesday and Wednesday are for focused work, so I keep my calendar empty and only answer urgent messages. On Thursday I check the weekly reports and prepare a short summary for my manager, and Friday is for finishing small tasks and cleaning up. The busiest time is the end of the month, when the finance team needs extra data and everyone asks me for help at the same time.",
        ["keep my calendar empty (일정을 비워 두다)", "the busiest time is (가장 바쁜 때는)", "at the same time (동시에)"]),
      Q("Talk about a time you solved a difficult problem at work. What happened?",
        "회사에서 어려운 문제를 해결한 경험을 말해 주세요. 무슨 일이 있었나요?",
        "About a year ago our main database suddenly became very slow in the middle of the day, and nobody knew why. I asked the users what they had been doing right before it started, and one person told me that she had opened a huge report. I checked the query and found that it was loading every record in the table, so I rewrote it to load only the last month. The speed came back in a few minutes. Since then, we have a rule that every new report is tested before it goes live.",
        ["in the middle of the day (한낮에)", "had been doing (그 전에 하고 있던 일)", "since then (그 후로)"]),
    ]),

    S("apartment", "주거 형태", "아파트 거주", "아파트에 살아요", ["apartment", "floor", "living room", "kitchen", "neighborhood", "park", "building", "quiet"], [
      Q("You said you live in an apartment. Describe your apartment and the neighborhood in detail.",
        "아파트에 산다고 하셨죠. 집과 동네를 자세히 묘사해 주세요.",
        "I live in a three-bedroom apartment on the twelfth floor of a large complex in Suwon. It is not very big, about eighty square meters, but the living room faces south, so it is bright almost all day. The kitchen is small and open, and we turned the smallest room into a study where I keep my books and a desk. Outside there is a park with a walking path and a small playground, and there are two supermarkets and a subway station within five minutes. What I like most is how quiet it is at night.",
        ["within five minutes (5분 거리에)", "What I like most is (~에서 가장 좋은 점은)", "faces south (남향이다)"]),
      Q("Tell me about a typical evening at home. What do you usually do?",
        "집에서 보내는 저녁은 보통 어떻게 보내나요?",
        "On a typical evening I get home around seven, and the first thing I do is open the windows and put my bag down. Then I usually cook something simple or order food if I am too tired, and we eat together while talking about the day. After dinner I wash the dishes, and if the weather is nice I walk around the park for twenty minutes. Before bed I read for a while, and I try to turn off the lights by eleven, though I often answer a few work messages first.",
        ["if I am too tired (너무 피곤하면)", "while talking about the day (그날 이야기를 하면서)", "though I often (~하긴 하지만)"]),
      Q("Tell me about a time something went wrong in your apartment, or a memorable day there.",
        "집에서 있었던 문제나 기억에 남는 날을 이야기해 주세요.",
        "One winter night the water pipe in our bathroom froze, and we did not notice until the floor was wet. I called the maintenance office, and a repairman arrived in about thirty minutes, which was surprisingly fast. While he fixed the pipe, we moved everything out of the bathroom and dried the floor with towels. It was annoying, but the whole family worked together and we ended up laughing about it. Now I always keep the tap slightly open on very cold nights.",
        ["did not notice until (~하고 나서야 알았다)", "a repairman arrived (수리 기사가 왔다)", "ended up laughing (결국 웃게 됐다)"])
    ]),

    S("house", "주거 형태", "단독주택 거주", "단독주택에 살아요", ["house", "garden", "yard", "neighborhood", "stairs", "roof", "quiet"], [
      Q("You said you live in a house. Describe your house and the area around it.",
        "단독주택에 산다고 하셨죠. 집과 주변을 묘사해 주세요.",
        "We live in a two-story house in a small town about an hour south of Seoul. The house is not new, maybe thirty years old, but it has a small garden in the front where my parents grow peppers and tomatoes every summer. On the first floor there is a living room, a kitchen, and my parents' room, and upstairs there are two bedrooms and a small balcony. The street is quiet, and the neighbors have lived here for a long time, so everyone knows each other.",
        ["two-story (2층집)", "grow peppers and tomatoes (고추와 토마토를 기르다)", "everyone knows each other (모두가 서로를 안다)"]),
      Q("What do you usually do around the house on weekends?",
        "주말에 집 주변에서 보통 무엇을 하나요?",
        "On weekends I usually start with small jobs around the house, like cleaning the balcony or fixing something that broke during the week. In the afternoon, if the weather is good, I work in the garden with my father, and we usually end up talking about old stories instead of working. On Sunday evenings I water the plants and clean the car, and then the whole family eats dinner together. It is a slow routine, but I like it because the week is so busy.",
        ["end up -ing (결국 ~하게 되다)", "instead of -ing (~하는 대신)", "a slow routine (느긋한 일과)"]),
      Q("Tell me about a memorable event that happened at your house, or a problem you had there.",
        "집에서 있었던 기억에 남는 일이나 문제를 말해 주세요.",
        "Two years ago we had a big family dinner in the garden to celebrate my parents' wedding anniversary. We borrowed tables and chairs from the neighbors, and my sister and I cooked for about twenty people. Halfway through the evening it started to rain, so we moved everything into the living room in about ten minutes, which was chaotic but fun. My grandmother said it was the happiest dinner she could remember, and we still laugh about the rain. Since then, we always check the weather before planning anything outside.",
        ["halfway through (중간쯤에)", "chaotic but fun (정신없지만 즐거웠다)", "the happiest dinner she could remember (기억에 남는 가장 행복한 저녁)"]),
    ]),

    S("family", "가족", "가족과 함께 거주", "가족과 함께 살아요", ["family", "wife", "son", "parents", "dinner", "weekend", "home"], [
      Q("You said you live with your family. Describe your family members and your home life.",
        "가족과 함께 산다고 하셨죠. 가족과 집에서의 생활을 묘사해 주세요.",
        "I live with my wife and our ten-year-old son in an apartment, and my parents live about forty minutes away, so we see them almost every weekend. My wife works at a bank and she is much more organized than I am, so she usually plans our meals and trips. Our son is curious about everything, especially buses and trains, and he asks questions that I cannot always answer. Our home life is fairly ordinary: we eat dinner together, help with homework, and watch a movie on Friday nights.",
        ["much more organized than I am (나보다 훨씬 꼼꼼하다)", "fairly ordinary (꽤 평범한)", "help with homework (숙제를 봐주다)"]),
      Q("Tell me about a typical weekend with your family. What do you usually do together?",
        "가족과 보내는 주말은 보통 어떤가요? 함께 무엇을 하나요?",
        "Our weekends usually start slowly. On Saturday morning my wife goes to the market while I make breakfast with my son, and then we usually go somewhere together, like a park, a museum, or just a shopping mall if it is raining. In the afternoon my son has a class, so I use that time to do errands or take a short nap. On Sunday we visit my parents or stay home and clean the apartment. We try to keep one evening free with no plans at all, because that is when we talk the most.",
        ["start slowly (느긋하게 시작하다)", "run errands (볼일을 보다)", "keep one evening free (저녁 하나는 비워 두다)"]),
      Q("Talk about a memorable family trip or event. What happened and how did you feel?",
        "가족과의 여행이나 행사 중 기억에 남는 것을 말해 주세요. 무슨 일이 있었고 기분은 어땠나요?",
        "Last summer we took our son to Busan for three days, mostly because he had been asking to ride the new high-speed train. The trip did not go as planned: it rained the whole first day, and the beach was closed, so we spent the afternoon in a small seafood restaurant playing cards with the owner. The next morning the weather cleared, and we watched the sunrise from the hotel window. It was not the trip we planned, but it became one of our favorite memories. I felt grateful for the time we had together.",
        ["did not go as planned (계획대로 되지 않았다)", "the whole first day (첫날 내내)", "one of our favorite memories (가장 좋아하는 기억 중 하나)"]),
    ]),

    S("movie", "여가 활동", "영화·공연 보기", "영화 보는 걸 좋아해요", ["movie", "film", "theater", "screen", "story", "actor", "ending"], [
      Q("You said you enjoy movies. Describe the kinds of movies you like and how you usually watch them.",
        "영화를 좋아한다고 하셨죠. 어떤 영화를 좋아하고 어떻게 보는지 묘사해 주세요.",
        "I enjoy movies that are quiet and character-driven rather than full of action, especially ones about ordinary people in difficult situations. I usually watch them at home on a big screen with a cup of tea, because I can pause when I want, and I do not have to fight for a good seat. About once a month, though, I go to a theater with my wife, and we try to pick something that looks beautiful on a large screen. Afterwards we always talk about the ending on the way home.",
        ["character-driven (인물 중심의)", "rather than (~보다는)", "fight for a good seat (좋은 자리를 차지하려 애쓰다)"]),
      Q("Tell me about your movie-watching routine. When and where do you watch movies?",
        "영화를 보는 습관을 말해 주세요. 언제, 어디서 보나요?",
        "I usually watch movies on weekend evenings, after my son goes to bed, so the living room is quiet. I check reviews during the week and add two or three films to a list, and then I choose one depending on my mood. If I am tired, I prefer something light, but when I have energy I like a long, slow film. I almost never watch movies during the day, because I feel guilty about the work I should be doing, so evenings are my only real movie time.",
        ["depending on my mood (기분에 따라)", "something light (가벼운 것)", "my only real movie time (유일한 영화 시간)"]),
      Q("Talk about a movie that impressed you. What was it about, and why did you like it?",
        "인상 깊었던 영화를 이야기해 주세요. 어떤 내용이었고 왜 좋았나요?",
        "The last movie that really impressed me was a Korean film about a family running a small restaurant. The story was simple, but the details were so real that I felt like I was sitting in the kitchen with them. What I liked most was how the director showed emotions without explaining them, just through small gestures and silence. When it ended, I sat for a while without saying anything. It made me think about my own parents and how little I ask them about their lives.",
        ["What I liked most was (가장 좋았던 점은)", "without explaining them (설명하지 않고)", "It made me think about (~에 대해 생각하게 했다)"])
    ]),

    S("cafe", "여가 활동", "카페·맛집 탐방", "카페 가는 걸 좋아해요", ["cafe", "coffee", "seat", "window", "owner", "quiet", "atmosphere", "restaurant"], [
      Q("You said you enjoy going to cafes. Describe a cafe you like and what makes it special.",
        "카페를 좋아한다고 하셨죠. 좋아하는 카페와 그 카페가 특별한 이유를 묘사해 주세요.",
        "There is a small cafe near my office that I go to maybe twice a week. It is on the second floor of an old building, with wooden tables, large windows, and about ten seats, so it never feels crowded. The owner roasts the beans himself, and he remembers how I like my coffee. I usually sit by the window and read or answer emails for an hour. What makes it special is not the coffee, honestly, but the fact that nobody hurries you and the music is always low.",
        ["never feels crowded (붐비지 않는다)", "What makes it special is (~을 특별하게 만드는 것은)", "nobody hurries you (아무도 재촉하지 않는다)"]),
      Q("Tell me about your routine when you visit a cafe. What do you usually order and do?",
        "카페에 가면 보통 무엇을 주문하고 무엇을 하며 시간을 보내나요?",
        "When I visit a cafe, I almost always order an Americano, and if I am hungry I get a simple sandwich instead of cake. I choose a seat away from the door and the speakers, put my phone on silent, and open my laptop or a book. I usually stay for about an hour: the first twenty minutes I do something useful, and the rest I just read or watch people outside. I try not to go after three o'clock, because the caffeine keeps me awake at night.",
        ["almost always (거의 항상)", "instead of (~대신에)", "keeps me awake (잠을 못 자게 한다)"]),
      Q("Talk about a memorable time you went to a cafe or restaurant. What happened?",
        "카페나 식당에 갔던 기억에 남는 일을 말해 주세요. 무슨 일이 있었나요?",
        "Last winter I met an old friend at a cafe we used to visit in university, and we had not seen each other for almost ten years. We planned to stay for an hour, but we ended up talking for four, and the owner kept bringing us water without saying anything. We talked about people we had lost touch with and about how our plans had changed. When I left, it was already dark and snowing. It was a simple afternoon, but I still remember it clearly.",
        ["had not seen each other for (서로 만나지 않은 지 ~가 되었다)", "ended up talking (결국 이야기를 계속했다)", "lost touch with (~와 연락이 끊기다)"])
    ]),

    S("reading", "취미", "독서", "독서를 좋아해요", ["book", "read", "novel", "author", "chapter", "story", "library"], [
      Q("You said you enjoy reading. Describe what you read and how you choose your books.",
        "독서를 좋아한다고 하셨죠. 무엇을 읽고, 책은 어떻게 고르는지 묘사해 주세요.",
        "I read mostly nonfiction, especially books about history, cities, and how people make decisions, though I also enjoy a good novel on long trips. I choose books in a fairly random way: I read reviews, listen to interviews, or pick something a friend mentions, and then I buy two or three at once. I prefer paper books to digital ones because I remember more when I can underline and turn pages. Before I start, I always read the last chapter first, which some people find strange.",
        ["mostly (~주로)", "prefer A to B (B보다 A를 좋아하다)", "which some people find strange (어떤 사람들은 이상하게 여긴다)"]),
      Q("Tell me about your reading habits. When and where do you usually read?",
        "독서 습관을 말해 주세요. 언제, 어디서 주로 읽나요?",
        "I usually read for about thirty minutes before I go to sleep, lying on the sofa with a small lamp on. On weekends I sometimes read in the morning with coffee, which is my favorite time, because the apartment is still quiet. I keep one book in my bag for the subway and another next to my bed, so I always have something to read. When a book is really good, I finish it in two or three days; when it is not, I stop after fifty pages, because life is too short.",
        ["which is my favorite time (그게 내가 가장 좋아하는 시간)", "so I always have something to read (그래서 항상 읽을게 있다)", "life is too short (인생은 짧다)"]),
      Q("Talk about a book that changed your thinking or that you remember well.",
        "생각을 바꿔 준 책이나 기억에 남는 책을 이야기해 주세요.",
        "A few years ago I read a book about how people in different cities spend their days, and it completely changed the way I think about time. The author followed dozens of ordinary people and showed that most of us are busy without being productive. I started writing down how I spent my evenings, and I was surprised to see how many hours disappeared into my phone. Since then, I have tried to protect one quiet hour a day, and I sleep much better because of it.",
        ["changed the way I think about (~에 대한 생각을 바꿨다)", "busy without being productive (바쁘지만 성과는 없는)", "disappeared into my phone (휴대폰 속으로 사라졌다)"])
    ]),

    S("cooking", "취미", "요리", "요리를 좋아해요", ["cook", "kitchen", "recipe", "ingredient", "taste", "dish", "dinner"], [
      Q("You said you like cooking. Describe the food you make and how you learned to cook.",
        "요리를 좋아한다고 하셨죠. 어떤 음식을 만들고 어떻게 배웠는지 묘사해 주세요.",
        "I cook mostly simple Korean food: stews, stir-fried vegetables, and grilled fish, the kind of food my mother made when I was young. I learned by watching her in the kitchen and by calling her whenever something went wrong, which was often at the beginning. Now I can make about ten dishes well, and I usually cook three or four times a week. I am not a creative cook, so I follow recipes carefully, but I always taste as I go and adjust the salt at the end.",
        ["the kind of food my mother made (어머니가 해 주시던 음식)", "whenever something went wrong (뭔가 잘못될 때마다)", "taste as I go (하면서 맛을 보다)"]),
      Q("Tell me about your cooking routine. What do you usually make during the week?",
        "요리하는 일상을 말해 주세요. 평일에는 주로 무엇을 만드나요?",
        "During the week I keep cooking simple, because I get home late and nobody wants to wait. I usually make a stew on Sunday and eat it for two days, and on other nights I make something quick like egg fried rice or noodles with vegetables. My son is a picky eater, so I cook separately for him more often than I would like. On Fridays I do not cook at all; we order food and watch something together, which has become a small family tradition.",
        ["keep cooking simple (간단하게 한다)", "more often than I would like (내키는 것보다 자주)", "has become a small tradition (작은 전통이 되었다)"]),
      Q("Talk about a dish you made that you are proud of, or a cooking mistake.",
        "뿌듯했던 요리나 실수했던 요리를 이야기해 주세요.",
        "The dish I am most proud of is a beef soup I made for my parents' anniversary. I started it the night before, boiling the bones for hours, and I was so worried about the taste that I checked it every twenty minutes. My father, who is usually quiet about food, said it tasted exactly like his mother's, and that meant more to me than any compliment. I have made it three times since, and it is slowly getting better each time.",
        ["the dish I am most proud of (가장 뿌듯한 요리)", "meant more to me than (나에게 ~보다 큰 의미였다)", "getting better each time (할 때마다 나아지고 있다)"])
    ]),

    S("game", "취미", "게임", "게임을 즐겨요", ["game", "play", "phone", "level", "score", "player"], [
      Q("You said you play games. Describe the games you play and how you started.",
        "게임을 즐긴다고 하셨죠. 어떤 게임을 하고 어떻게 시작했는지 묘사해 주세요.",
        "I play simple strategy and puzzle games on my phone, mostly during short breaks or on the subway, and occasionally a racing game with my son. I do not play for hours like some people; twenty or thirty minutes is enough for me. I started when my son asked me to play with him, and I have to admit that I got more interested than I expected. What I like is the feeling of solving something, which is quite different from the problems I deal with at work.",
        ["occasionally (가끔)", "I have to admit (인정하자면)", "more interested than I expected (생각보다 더 재미있어졌다)"]),
      Q("Tell me about when you usually play and how it fits into your day.",
        "언제 주로 게임을 하고, 하루 중 어디에 들어가는지 말해 주세요.",
        "I usually play for ten or fifteen minutes while I wait for something: the subway, a meeting, or water to boil. It fills small gaps rather than taking a big block of time, and that is why I have never felt it was a problem. On weekends, if my son is bored, we sometimes play together, and he usually wins, which he enjoys a lot. I stop as soon as something more important comes up, because I know how quickly games can eat an evening.",
        ["fills small gaps (자투리 시간을 채운다)", "rather than (~보다는)", "as soon as (~하자마자)"]),
      Q("Talk about a game that was difficult for you. How did you handle it?",
        "어려웠던 게임을 이야기해 주세요. 어떻게 해결했나요?",
        "There was a puzzle game that my son finished in a week, and for some reason I could not get past level forty. Every evening I tried it two or three times, and I kept failing in the same place. Instead of giving up, I watched a short video of someone else playing and realized I had missed a simple rule. After that it took me ten minutes. It was a small thing, but it reminded me that asking for help is usually faster than being stubborn.",
        ["get past (~을 통과하다)", "Instead of giving up (포기하는 대신)", "faster than being stubborn (고집 부리는 것보다 빠르다)"])
    ]),

    S("gym", "운동", "헬스·요가", "헬스·요가를 해요", ["gym", "exercise", "workout", "weight", "stretch", "morning", "health"], [
      Q("You said you exercise. Describe what you do to stay in shape and where you do it.",
        "운동한다고 하셨죠. 건강을 위해 무엇을, 어디서 하는지 묘사해 주세요.",
        "I go to a small gym near my apartment three times a week, usually early in the morning before work. I do not follow a complicated program: thirty minutes of weights, twenty minutes on the bike, and some stretching at the end. The gym is in the basement of a shopping building, so it is quiet at six in the morning and I often have the place almost to myself. I started going because my back hurt from sitting all day, and it has helped more than I expected.",
        ["stay in shape (몸매를 유지하다)", "have the place almost to myself (거의 혼자 쓰다)", "more than I expected (생각보다 더)"]),
      Q("Tell me about your exercise routine during a normal week.",
        "평소 한 주의 운동 계획을 말해 주세요.",
        "On Monday, Wednesday, and Friday I get up at five forty and go to the gym before work, which sounds terrible but is actually the easiest time, because nothing else is happening. On Tuesday and Thursday I just walk for about forty minutes after dinner, often with my wife. I try not to exercise too hard on Sunday, so my body can rest. If I miss a morning, I do not try to make it up at night; I just accept it and go again the next day, which keeps me from quitting.",
        ["sounds terrible but (끔찍하게 들리지만)", "make it up (만회하다)", "keeps me from quitting (그만두지 않게 해 준다)"]),
      Q("Talk about a time exercise helped you, or a fitness goal you reached.",
        "운동이 도움이 된 순간이나 이루어 낸 목표를 이야기해 주세요.",
        "Two years ago I signed up for a ten-kilometer run with almost no preparation, mostly because a colleague dared me. The first five kilometers were fine, but after that my legs felt like stone, and I honestly thought about stopping. I finished in fifty-eight minutes, which is not fast at all, but I was proud of it. More importantly, I trained properly for the next one and finished eight minutes faster. That experience taught me that a clear goal is much more useful than vague good intentions.",
        ["signed up for (~에 신청했다)", "felt like stone (돌덩이 같았다)", "a clear goal is better than vague intentions (막연한 의욕보다 분명한 목표)"]),
    ]),

    S("hiking", "운동", "등산·러닝", "등산이나 러닝을 해요", ["hike", "mountain", "trail", "top", "outdoor", "walk", "view"], [
      Q("You said you enjoy hiking or running outdoors. Describe where you go and what it is like.",
        "등산이나 야외 러닝을 즐긴다고 하셨죠. 어디로 가고 그곳이 어떤지 묘사해 주세요.",
        "I live close to a low mountain with a well-marked trail, and I go there almost every other weekend, usually early in the morning when the air is still cool. The path is about four kilometers to the top, partly stairs and partly soft dirt, and it takes me about an hour. At the top there is a small wooden platform where older people do stretching, and on clear days you can see the whole city. I bring water, a cap, and nothing else, because I like to travel light.",
        ["well-marked trail (안내가 잘 된 등산로)", "partly A and partly B (일부는 A, 일부는 B)", "travel light (가볍게 다니다)"]),
      Q("Tell me about your routine when you go hiking or running.",
        "등산이나 러닝을 할 때의 일과를 말해 주세요.",
        "When I go hiking, I leave the house around six thirty, before my family wakes up, and I am usually back by nine. I do not eat much beforehand, just a banana and some water, and I take the same route every time, which some people find boring but I find relaxing. I walk fast on the way up and slowly on the way down, because my knees are not what they used to be. Afterwards I always eat a proper breakfast, and I feel good for the rest of the day.",
        ["before my family wakes up (가족이 깨기 전에)", "not what they used to be (예전 같지 않다)", "feel good for the rest of the day (하루 종일 기분이 좋다)"]),
      Q("Talk about a memorable hiking or running experience. What happened?",
        "기억에 남는 등산·러닝 경험을 이야기해 주세요. 무슨 일이 있었나요?",
        "Last autumn I went hiking with two friends, and we started later than we should have. By the time we reached the top, the sun was already going down, and we realized we had forgotten to bring a flashlight. We walked down very carefully, using our phones, and it took almost twice as long as usual. Nobody was hurt, but it was a good lesson: now I always check the time and pack a light, even for a short trail I know well.",
        ["later than we should have (마땅히 해야 할 때보다 늦게)", "By the time (~할 때쯤에는)", "twice as long as usual (평소의 두 배)"])
    ]),

    S("vacation", "휴가·출장", "국내 여행", "국내 여행을 다녀요", ["trip", "travel", "beach", "hotel", "stay", "city", "vacation"], [
      Q("You said you take vacations in Korea. Describe a place you like to visit and what you do there.",
        "국내 여행을 다닌다고 하셨죠. 좋아하는 여행지와 그곳에서 하는 일을 묘사해 주세요.",
        "One place I keep going back to is Gangneung, a small city on the east coast, about two and a half hours from Seoul by train. I like it because it has both a quiet beach and a busy market, so I can swim in the morning and eat fresh seafood in the afternoon. The town is small enough to walk around, and there are several coffee shops near the sea where you can sit for hours. We usually stay two nights, which feels long enough to rest but short enough to go back to work.",
        ["keep going back to (계속 다시 찾게 되는)", "small enough to walk around (걸어 다닐 만큼 작은)", "long enough to rest (쉴 만큼 긴)"]),
      Q("Tell me about how you usually plan and spend your vacations.",
        "휴가를 보통 어떻게 계획하고 보내는지 말해 주세요.",
        "I am not a detailed planner, so I usually book the train and the hotel first and leave everything else open. My wife makes a list of places she wants to see, and we pick two or three depending on the weather and how tired our son is. We try to have one slow day with no schedule, because the best parts of a trip are often unplanned. I also avoid famous restaurants with long lines; I would rather eat somewhere ordinary and spend the time walking.",
        ["leave everything else open (나머지는 열어 두다)", "I would rather (~하는 편이 낫다)", "the best parts are often unplanned (최고의 순간은 대개 계획 밖에 있다)"]),
      Q("Talk about a vacation you remember well. What made it special?",
        "기억에 남는 휴가를 이야기해 주세요. 무엇이 특별했나요?",
        "The vacation I remember best was a short trip to the mountains with my family when my son was six. We stayed in a small guesthouse with no television, so in the evening we played board games and talked, which almost never happens at home. In the morning we walked to a river and skipped stones for an hour. Nothing special happened, but for some reason I remember every detail. I think it was special because we were not trying to do anything impressive.",
        ["a short trip to (~로의 짧은 여행)", "almost never happens (거의 일어나지 않는다)", "not trying to do anything impressive (대단한 걸 하려 애쓰지 않았다)"])
    ]),

    S("overseas", "휴가·출장", "해외 여행", "해외 여행을 다녀요", ["abroad", "country", "trip", "travel", "language", "culture", "food"], [
      Q("You said you travel abroad. Describe a country you have visited and what it was like.",
        "해외 여행을 다닌다고 하셨죠. 가 본 나라와 그곳이 어땠는지 묘사해 주세요.",
        "I have been to Japan several times, most recently to Hiroshima, and it has become one of my favorite places to travel. What I like is how calm and orderly everything is: trains are exactly on time, streets are clean, and people are polite without being cold. The food is also a big reason I go back, especially the small restaurants where you sit at a counter and watch the owner cook. The city is not too big, so after two days I already feel like I know the streets.",
        ["calm and orderly (조용하고 질서 있는)", "polite without being cold (차갑지 않게 예의 바른)", "feel like I know the streets (길을 아는 것 같다)"]),
      Q("Tell me about how you prepare for a trip abroad.",
        "해외여행을 준비하는 방식을 말해 주세요.",
        "When I travel abroad, I start by checking the flight and the hotel, and then I make a short list of things I really want to do, usually three or four, not twenty. I download an offline map and a translation app, and I exchange a small amount of local money before I leave, just in case a card does not work. I pack very light, because I hate carrying a heavy bag around a city. The night before, I always check the weather and print my reservations, which makes me feel prepared.",
        ["just in case (혹시 몰라서)", "pack very light (아주 가볍게 짐을 싸다)", "The night before (전날 밤에)"]),
      Q("Talk about a memorable experience you had while traveling abroad.",
        "해외여행 중 기억에 남는 경험을 이야기해 주세요.",
        "On my last trip to Japan, I got lost in a residential area while looking for a small noodle shop. An older woman noticed me staring at my phone and, instead of just pointing, walked with me for almost ten minutes until we found it. She refused to take anything in return and simply waved goodbye. I was tired and hungry before that, but the whole day felt better afterwards. I still think about how a small kindness can change a stranger's day.",
        ["got lost (길을 잃었다)", "instead of just pointing (그냥 가리키는 대신)", "refused to take anything in return (아무것도 받지 않으려 했다)"])
    ]),

    S("biztrip", "휴가·출장", "출장", "출장을 다녀요", ["business", "trip", "meeting", "hotel", "schedule", "team", "report"], [
      Q("You said you go on business trips. Describe a typical business trip and what you do.",
        "출장을 다닌다고 하셨죠. 보통 출장이 어떤지, 무엇을 하는지 묘사해 주세요.",
        "I go on business trips about once every two months, usually to our factory in another city, and they are much less exciting than people imagine. I take the early train, spend the day in meetings about systems and schedules, and eat dinner with the local team, which is usually the most useful part. I stay in a business hotel near the station, so I can leave early the next morning. The whole trip is usually two days, and I always come back with a longer list of work than I left with.",
        ["much less exciting than people imagine (사람들이 생각하는 것보다 훨씬 재미없다)", "the most useful part (가장 유용한 부분)", "a longer list of work (더 긴 업무 목록)"]),
      Q("Tell me about how you usually prepare for a business trip.",
        "출장을 준비하는 방식을 말해 주세요.",
        "Before a business trip I make a short plan: what I need to check, who I need to meet, and what documents I have to bring. I print the important things, because I do not trust the internet in factories, and I put everything in one folder. I also pack the night before, which sounds obvious but saves me from forgetting chargers and badges. I try to keep the trip as short as possible, because I do not like being away from home, and I always tell my son exactly when I will be back.",
        ["sounds obvious but (뻔한 말 같지만)", "saves me from -ing (~하는 걸 막아 준다)", "as short as possible (가능한 한 짧게)"]),
      Q("Talk about a business trip that was difficult or memorable. What happened?",
        "힘들었거나 기억에 남는 출장을 이야기해 주세요. 무슨 일이 있었나요?",
        "One trip to a factory in the south turned into a small disaster: our train was delayed by two hours because of heavy snow, and I arrived after the meeting had already started. I apologized, joined the last half hour, and then asked the team leader if we could talk over dinner instead, which actually worked better than the meeting. I learned two things that day: always take the earlier train in winter, and a good dinner can save a bad schedule.",
        ["turned into (결국 ~이 되었다)", "delayed by two hours (두 시간 지연되었다)", "save a bad schedule (망친 일정을 살리다)"])
    ]),
  ];

  /* ── 배경 설문 추천 세트 ── */
  D.PRESETS = [
    { id: "it", label: "💻 IT 직장인 추천", items: ["office", "tech", "apartment", "family", "movie", "cafe", "reading", "game", "gym", "vacation", "biztrip", "overseas"] },
    { id: "trip", label: "✈️ 여행 좋아하는 사람", items: ["vacation", "overseas", "biztrip", "cafe", "movie", "hiking", "apartment", "family", "reading", "cooking", "gym", "office"] },
    { id: "parent", label: "👨‍👩‍👦 아이 키우는 부모", items: ["family", "apartment", "cooking", "movie", "vacation", "office", "reading", "gym", "cafe", "house", "hiking", "game"] }
  ];
})(window.OEX_DATA);

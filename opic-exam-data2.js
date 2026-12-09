/* ═══════════════════════════════════════════════════════════
   Every Studytime · OPIc 실전 모의고사 — 문항 데이터 (2/2)
   돌발 콤보 5세트 · 롤플레이 4세트 · 고급 비교/이슈 4세트
   ═══════════════════════════════════════════════════════════ */
window.OEX_DATA = window.OEX_DATA || {};
(function (D) {
  function Q(en, ko, al, keys) { return { en: en, ko: ko, al: al, keys: keys || [] }; }

  /* ── 돌발 콤보 (8~10번) ── */
  D.UNEXPECTED = [
    {
      id: "u_phone", topic: "휴대폰이 회의 중에 울렸을 때", words: ["phone", "meeting", "silent", "apologize", "embarrassing", "notifications"],
      qs: [
        Q("Tell me about a time your phone rang at a bad moment. What happened?",
          "휴대폰이 곤란한 순간에 울렸던 경험을 말해 주세요. 무슨 일이 있었나요?",
          "A few months ago my phone rang in the middle of a meeting with our director, because I had forgotten to turn off the sound. Everyone looked at me, and I could feel my face getting red. I quickly turned it off and apologized, and the director just smiled and continued. Later I found out it was a delivery call, which made it even more embarrassing. Since then I always put my phone on silent before I enter a meeting room, and I check it once at the end.",
          ["in the middle of (~한가운데에)", "I could feel my face getting red (얼굴이 빨개지는 게 느껴졌다)", "turn it off (끄다)"]),
        Q("What do you usually do to avoid this kind of situation?",
          "이런 상황을 피하려고 보통 어떻게 하나요?",
          "I have made a simple habit: as soon as I sit down in a meeting or on a train, I check that my phone is on silent. I also turned off most notifications, so only calls from my family make a sound, and even those are quiet during working hours. If I am waiting for something important, I put the phone on the table in front of me and warn the people around me. These small rules have saved me from more than one awkward moment.",
          ["as soon as (~하자마자)", "turn off notifications (알림을 끄다)", "saved me from (~에서 구해 줬다)"]),
        Q("How did people around you react, and what did you learn?",
          "주변 사람들은 어떻게 반응했고, 무엇을 배웠나요?",
          "People were kind about it, honestly. One colleague said it happens to everyone, and another told a story about his own phone ringing during a presentation, which made the room laugh. But I still felt responsible, because in a meeting everyone's time is connected. What I learned is that small preparation saves a lot of embarrassment, and that apologizing quickly and moving on is better than explaining too much. Now I even check my phone before I go into a movie theater.",
          ["were kind about it (이해해 주었다)", "happens to everyone (누구나 겪는 일이다)", "moving on (넘어가기)"])
      ]
    },
    {
      id: "u_lost", topic: "여행지에서 물건을 잃어버렸을 때", words: ["wallet", "lost", "hotel", "find", "police", "pocket"],
      qs: [
        Q("Tell me about a time you lost something important while traveling. What happened?",
          "여행 중에 중요한 물건을 잃어버린 경험을 말해 주세요. 무슨 일이 있었나요?",
          "Two years ago, on a trip to Japan, I lost my wallet somewhere between the station and the hotel. I only noticed when I tried to pay for dinner, and for a moment I felt sick. I went back along the same street, checked the shops, and asked at the station office, but nobody had seen it. It turned out I had left it on the counter of a small shop, and the owner had kept it behind the register for me. I got it back the next morning with everything inside.",
          ["I only noticed when (~하고 나서야 알았다)", "It turned out (알고 보니)", "kept it for me (나를 위해 보관했다)"]),
        Q("What did you do to solve the problem, and who helped you?",
          "문제를 해결하려고 무엇을 했고, 누가 도와줬나요?",
          "First I retraced my steps and wrote down every place I had stopped, which helped me stay calm. Then I asked the hotel staff for help, and one of them called the station and the police box for me, which I could not have done in Japanese. In the end it was the shop owner who solved it, simply because she had kept the wallet instead of throwing it away. I bought a small gift for the hotel staff afterwards, because their help made a big difference.",
          ["retraced my steps (왔던 길을 되짚었다)", "In the end (~결국)", "made a big difference (큰 차이를 만들었다)"]),
        Q("What did you learn from that experience, and what do you do differently now?",
          "그 경험에서 무엇을 배웠고, 지금은 무엇을 다르게 하나요?",
          "I learned that panic makes everything harder, so now I stop, breathe, and write down where I have been. I also keep my wallet in the same pocket every time, and I take a photo of my passport and cards in case something disappears. When I travel, I put a small card with my hotel name and phone number inside my wallet, so anyone who finds it knows where to send it. These habits are simple, but they make me feel much more relaxed.",
          ["in case (~할 경우를 대비해)", "anyone who finds it (그것을 발견하는 사람은 누구든)", "feel much more relaxed (훨씬 편안해진다)"])
      ]
    },
    {
      id: "u_delay", topic: "날씨·교통으로 길이 막혔을 때", words: ["delay", "traffic", "snow", "late", "wait", "schedule"],
      qs: [
        Q("Tell me about a time you were delayed by weather or traffic. What happened?",
          "날씨나 교통 때문에 지연된 경험을 말해 주세요. 무슨 일이 있었나요?",
          "Last winter I was coming back from a business trip when heavy snow closed part of the highway. What should have been a two-hour drive turned into almost five hours, and we sat in the same place for more than an hour without moving. I had no food and my phone battery was almost dead, so I turned it off and talked with the driver instead. We arrived after midnight, and I was exhausted, but at least I got home safely.",
          ["What should have been (~여야 했던 것이)", "turned into (결국 ~이 되었다)", "was almost dead (거의 방전이었다)"]),
        Q("How did you handle the situation while you were waiting?",
          "기다리는 동안 그 상황을 어떻게 대처했나요?",
          "At first I was annoyed, because I had planned to be home for dinner. Then I realized that complaining would not change the road, so I called my wife to tell her I would be late, and I tried to sleep for a while. The driver had some water and biscuits, and we shared them, which made the mood better. I also used the time to think about a work problem I had been avoiding, and strangely I found a simple answer.",
          ["complaining would not change the road (불평해도 길이 바뀌지 않는다)", "made the mood better (분위기가 나아졌다)", "I had been avoiding (미뤄 두었던)"]),
        Q("What would you do differently next time?",
          "다음에는 무엇을 다르게 하겠나요?",
          "Next time I would check the weather before I leave, and I would take the train instead of the car if snow is expected. I would also carry a power bank and some snacks, which sounds small but makes a big difference when you are stuck. And I would tell people at home an hour later than my real estimate, so nobody worries if I am delayed. Being a little pessimistic about travel time is actually a good habit.",
          ["instead of (~대신)", "when you are stuck (갇혔을 때)", "a little pessimistic (조금 비관적인)"])
      ]
    },
    {
      id: "u_neighbor", topic: "이웃과의 소음 문제", words: ["neighbor", "noise", "apartment", "complain", "polite", "renovation"],
      qs: [
        Q("Tell me about a problem you had with a neighbor or the place where you live. What happened?",
          "이웃이나 사는 곳에서 겪은 문제를 말해 주세요. 무슨 일이 있었나요?",
          "For about two months, the family upstairs was renovating their apartment, and the noise started at seven in the morning, even on weekends. It was impossible to sleep late or work from home, and my son could not concentrate on his homework. At first I said nothing, because I knew renovation is temporary, but after a few weeks I went upstairs and talked to the owner. He was actually very polite, and we agreed that the loud work would start at nine on weekends.",
          ["was renovating (공사를 하고 있었다)", "sleep late (늦잠을 자다)", "we agreed that (~하기로 합의했다)"]),
        Q("How did you deal with it, and what did the other person say?",
          "어떻게 해결했고, 상대는 뭐라고 했나요?",
          "I knocked on the door in the evening, when I hoped they would be less busy, and I explained the problem calmly instead of complaining. I said that I understood the work had to be done, but asked if they could start a little later on weekends. The owner apologized immediately; he said he had not realized how loud it was in our apartment. He even gave me his phone number so I could call if it became unbearable. The rest of the renovation was much easier after that.",
          ["instead of complaining (불평하는 대신)", "had not realized (미처 몰랐다)", "if it became unbearable (견딜 수 없게 되면)"]),
        Q("What did you learn about living close to other people?",
          "다른 사람들과 가까이 사는 것에 대해 무엇을 배웠나요?",
          "I learned that most problems between neighbors are not about bad intentions but about missing information. People often do not know how their actions affect others until someone tells them politely. I also learned that it is better to speak early, because waiting makes you angry and makes the conversation harder. Now I try to be the neighbor who says hello in the elevator and who warns others before I make noise, which makes the whole building feel friendlier.",
          ["not A but B (A가 아니라 B)", "until someone tells them (누가 말해 주기 전까지는)", "makes the whole building feel friendlier (건물 전체가 더 친근해진다)"])
      ]
    },
    {
      id: "u_sick", topic: "갑자기 몸이 아팠을 때", words: ["sick", "dizzy", "water", "hospital", "rest", "help"],
      qs: [
        Q("Tell me about a time you suddenly felt sick or had a small accident. What happened?",
          "갑자기 몸이 아팠거나 작은 사고가 있었던 경험을 말해 주세요. 무슨 일이 있었나요?",
          "A few years ago, on a very hot summer day, I felt dizzy while walking to the station and had to sit down on the stairs. I had skipped breakfast and had been outside for hours, so I was probably dehydrated. A stranger stopped and asked if I was okay, and another person brought me some water. After ten minutes I felt well enough to take a taxi home, and I slept for the rest of the afternoon. It was not serious, but it scared me.",
          ["felt dizzy (어지러웠다)", "skipped breakfast (아침을 거르다)", "well enough to (~할 만큼 괜찮아졌다)"]),
        Q("What did you do, and who helped you?",
          "무엇을 했고, 누가 도와줬나요?",
          "I sat in the shade and drank water slowly, and I called my wife to tell her where I was, in case something worse happened. The stranger who helped me stayed until the taxi arrived, which I did not expect at all. At home I ate something light and checked my temperature, and the next day I went to a clinic just to be sure. The doctor said it was simple heat exhaustion and told me to drink more water, especially in the morning.",
          ["in the shade (그늘에서)", "which I did not expect at all (전혀 예상하지 못한 일이었다)", "just to be sure (확실히 하려고)"]),
        Q("How has that experience changed your habits?",
          "그 경험이 습관을 어떻게 바꾸었나요?",
          "Since then, I always eat breakfast, even when I am in a hurry, and I carry a small bottle of water in my bag. In summer I avoid walking long distances in the middle of the day and take the subway instead. I also pay more attention when my body feels tired, because I used to ignore it and keep working. It sounds like common sense, but it took a small accident for me to actually change anything.",
          ["in a hurry (서두를 때)", "avoid -ing (~하는 것을 피하다)", "It took ~ for me to (내가 ~하기까지 ~가 걸렸다)"])
      ]
    }
  ];

  /* ── 롤플레이 (11~13번) ── */
  D.ROLEPLAY = [
    {
      id: "r_store", topic: "매장에서 교환·환불 문의", words: ["store", "return", "receipt", "exchange", "refund", "model", "warranty"],
      qs: [
        Q("You are at a store and want to return a product you bought last week. Ask the clerk three questions about the return policy.",
          "매장에서 일주일 전에 산 물건을 환불하려고 합니다. 환불 규정에 대해 점원에게 세 가지를 물어보세요.",
          "Excuse me, I bought this speaker here last week, and I would like to ask a few questions. First, how many days do I have to return it? Second, do I need the original receipt, or is a card statement enough? And finally, can I exchange it for a different model instead of getting my money back? Thank you.",
          ["How many days do I have to ~? (~하려면 며칠 안에 해야 하나요?)", "instead of getting my money back (환불받는 대신)", "is a card statement enough (카드 내역서로 충분한가요)"]),
        Q("The product you bought is broken. Explain the problem to the clerk and ask for a solution.",
          "산 물건이 고장 났습니다. 점원에게 문제를 설명하고 해결 방법을 요청하세요.",
          "I bought this speaker seven days ago, and after two days the sound started cutting out whenever I turned the volume up. I tried it with a different cable and another phone, so I am sure the problem is with the speaker itself. I have the receipt and the box right here. I would prefer an exchange for the same model, but if that is not possible today, could I get a refund instead?",
          ["started cutting out (소리가 끊기기 시작했다)", "I am sure the problem is with (~에 문제가 있다고 확신해요)", "if that is not possible (그게 안 된다면)"]),
        Q("You want to buy a laptop, but you are not sure which model. Ask the clerk for help.",
          "노트북을 사려는데 어떤 모델이 좋을지 모르겠습니다. 점원에게 도움을 청하세요.",
          "I am looking for a laptop for work, mostly for documents and video calls, and I do not need anything for games. Could you recommend two or three models in the middle price range? Also, I would like to know how long the battery lasts and whether the warranty covers the screen. If possible, could I see them turned on before I decide?",
          ["I am looking for (~를 찾고 있어요)", "in the middle price range (중간 가격대)", "whether the warranty covers (~을 보증이 포함하는지)"])
      ]
    },
    {
      id: "r_hotel", topic: "호텔 예약 확인·문제 해결", words: ["hotel", "reservation", "room", "check-in", "noise", "front desk", "rate"],
      qs: [
        Q("You are calling a hotel to confirm a reservation. Ask three questions.",
          "호텔에 전화해 예약을 확인하려 합니다. 세 가지를 물어보세요.",
          "Hello, I have a reservation for two nights starting this Friday, and I would like to check a few things. First, what time is check-in, and can I leave my bags if I arrive early? Second, is breakfast included in my rate? Third, is there parking at the hotel, and do I need to reserve a space in advance? Thank you.",
          ["check-in (체크인)", "included in my rate (요금에 포함된)", "in advance (미리)"]),
        Q("Your room is too noisy and not what you booked. Explain the problem and ask for a solution.",
          "방이 시끄럽고 예약한 방과 다릅니다. 문제를 설명하고 해결을 요청하세요.",
          "Excuse me, I reserved a quiet room with a city view, but the room I was given is right next to the elevator and faces the street, so I could hear traffic all night. I did not sleep well at all. Would it be possible to move me to another room, even a smaller one, as long as it is quieter? If nothing is available tonight, could you change my room tomorrow morning?",
          ["right next to (~바로 옆)", "as long as (~하기만 하면)", "If nothing is available (가능한 방이 없다면)"]),
        Q("You want to extend your stay by one night. Ask the front desk.",
          "하루 더 묵고 싶습니다. 프런트에 문의하세요.",
          "I am staying in room 802 until Sunday, and I would like to stay one more night if possible. Could you check whether the same room is available on Sunday? If it is not, I am willing to move to another room. Also, would the price be the same as my current rate, or is there an extra charge for the weekend? Thank you for checking.",
          ["extend my stay (숙박을 연장하다)", "I am willing to (~할 의향이 있어요)", "an extra charge (추가 요금)"])
      ]
    },
    {
      id: "r_class", topic: "학원·강좌 수강 문의", words: ["class", "course", "teacher", "level", "schedule", "fee"],
      qs: [
        Q("You are interested in a class at a community center. Ask three questions.",
          "문화센터의 강좌에 관심이 있습니다. 세 가지를 물어보세요.",
          "Hello, I saw the notice about your evening English conversation class, and I have a few questions. When does the next course start, and how many weeks does it run? How many students are usually in one class? And is there a level test before I join, or can I just sign up? Thank you.",
          ["the next course starts (다음 과정이 시작되다)", "how many weeks does it run (몇 주 동안 하나요)", "sign up (등록하다)"]),
        Q("You missed the first two classes. Explain the situation and ask what you should do.",
          "첫 두 수업을 빠졌습니다. 상황을 설명하고 어떻게 해야 할지 물어보세요.",
          "I signed up for the Tuesday evening class, but I had to go on a business trip and missed the first two sessions. I am worried that I have fallen behind the others. Could you tell me what we covered, and whether there is any material I should study before the next class? If the teacher thinks it is better, I am also willing to move to the next course instead.",
          ["fell behind the others (다른 사람들보다 뒤처졌다)", "what we covered (무엇을 다뤘는지)", "move to the next course (다음 과정으로 옮기다)"]),
        Q("You want to change your class time. Ask the staff.",
          "수업 시간을 바꾸고 싶습니다. 직원에게 문의하세요.",
          "I am currently in the Wednesday class, but my work schedule has changed and I can no longer attend. Is it possible to move to the Friday class instead? I would like to keep the same teacher if possible. If Friday is full, could you put me on a waiting list and let me know? I am happy to pay any difference in the fee.",
          ["I can no longer attend (더 이상 참석할 수 없다)", "put me on a waiting list (대기자 명단에 올려 주다)", "any difference in the fee (요금 차액)"])
      ]
    },
    {
      id: "r_rent", topic: "렌터카·차량 문제", words: ["car", "rent", "insurance", "return", "engine", "replace", "charge"],
      qs: [
        Q("You are renting a car. Ask three questions.",
          "렌터카를 빌리려 합니다. 세 가지를 물어보세요.",
          "Hello, I reserved a compact car for three days from Friday. I have a few questions before I pick it up. Is insurance included in the price, or is it an extra charge? Can I return the car at the airport instead of this office? And what should I do if something goes wrong on the road, like a flat tire?",
          ["a compact car (소형차)", "included in the price (가격에 포함된)", "a flat tire (타이어 펑크)"]),
        Q("There is a problem with the car you rented. Explain it and ask for a solution.",
          "빌린 차에 문제가 생겼습니다. 설명하고 해결을 요청하세요.",
          "I picked up the car yesterday, and this morning the engine warning light came on and the car started shaking when I accelerated. I stopped driving immediately because I did not want to make it worse. I am about an hour from the office. Could you send someone to help, or should I bring it back? I would also need a replacement car, because I have meetings tomorrow.",
          ["the engine warning light came on (엔진 경고등이 켜졌다)", "make it worse (더 나쁘게 만들다)", "a replacement car (대체 차량)"]),
        Q("You want to extend the rental for one more day. Ask the office.",
          "차를 하루 더 빌리고 싶습니다. 사무실에 문의하세요.",
          "I would like to keep the car one more day, until Saturday evening instead of Friday. Is that possible with the same car? How much would the extra day cost, and does my insurance still cover it? If the car is already reserved by someone else, could you give me another one at the same price?",
          ["one more day (하루 더)", "How much would it cost (얼마인가요)", "at the same price (같은 가격으로)"])
      ]
    }
  ];

  /* ── 고급 비교(14)·이슈(15) ── */
  D.ADVANCED = [
    {
      id: "a_shopping", topic: "온라인 쇼핑 vs 오프라인 쇼핑", words: ["online", "shopping", "store", "price", "delivery", "convenient", "local"],
      qs: [
        Q("Compare shopping online with shopping in a store. Which do you prefer and why?",
          "온라인 쇼핑과 매장 쇼핑을 비교해 주세요. 어느 쪽을 선호하고 그 이유는 무엇인가요?",
          "Online shopping and shopping in a store each have clear advantages, so I use them for different things. Online is much more convenient: I can compare prices in a few minutes, read reviews, and have things delivered to my door, which is a huge benefit when I am busy. In a store, on the other hand, I can see and touch the product before I pay, and I can take it home immediately. For clothes and shoes I still prefer stores, because sizes vary so much; for books and household items I almost always buy online. Overall, I would say I prefer online for speed and stores for certainty.",
          ["each have clear advantages (각각 분명한 장점이 있다)", "on the other hand (반면에)", "Overall, I would say (~라고 말하고 싶어요)"]),
        Q("Some people say online shopping is destroying local businesses. What is your opinion?",
          "온라인 쇼핑이 지역 상권을 무너뜨린다는 사람들이 있습니다. 어떻게 생각하나요?",
          "I understand the concern, but I think the situation is more complicated than it sounds. It is true that small shops have lost customers, especially bookstores and clothing stores, and that is a real problem for local neighborhoods. However, online shopping has also given small business owners a chance to sell to the whole country without renting an expensive store. In my opinion, the answer is not to stop online shopping but to support local shops in other ways, for example by shopping there for fresh food and services. Cities also need to think about how to keep main streets alive.",
          ["more complicated than it sounds (들리는 것보다 복잡하다)", "In my opinion (내 생각에는)", "for example (예를 들어)"]),
      ]
    },
    {
      id: "a_work", topic: "재택근무 vs 출근", words: ["work", "home", "office", "commute", "colleague", "focus", "flexible", "team"],
      qs: [
        Q("Compare working from home with working in an office. What are the advantages of each?",
          "재택근무와 사무실 근무를 비교해 주세요. 각각의 장점은 무엇인가요?",
          "Working from home and working in an office feel completely different to me. At home I save the commuting time, which is almost two hours a day, and I can focus on difficult tasks without interruptions. However, it is easy to keep working late, because there is no clear line between work and rest, and I miss the small conversations that solve problems quickly. In the office, communication is much faster and I separate work from home more easily, but the open space is noisy. For my job, a mix of both is probably the best answer: two or three days at home and the rest in the office.",
          ["which is almost two hours a day (하루 거의 두 시간인)", "there is no clear line between (~사이에 분명한 경계가 없다)", "a mix of both (둘을 섞은 것)"]),
        Q("Do you think companies should let employees choose where they work? Why?",
          "회사가 직원에게 근무 장소를 선택하게 해야 한다고 생각하나요? 왜 그런가요?",
          "I think companies should allow it, but with clear rules rather than complete freedom. When people can choose, they usually pick the place where they work best, and that can improve both the quality and the speed of their work. It also helps people with long commutes or family responsibilities, which is fairer. On the other hand, some jobs need people to be together, and new employees learn a lot by sitting next to experienced colleagues. In my opinion, the best system is a few required days in the office and flexible days at home, decided by the team rather than by each person alone.",
          ["with clear rules rather than complete freedom (완전한 자유보다 분명한 규칙과 함께)", "family responsibilities (가족 책임)", "rather than by each person alone (각자 혼자 정하기보다)"]),
      ]
    },
    {
      id: "a_travel", topic: "혼자 여행 vs 함께 여행·관광지 과밀", words: ["travel", "alone", "together", "plan", "tourist", "city", "local", "season"],
      qs: [
        Q("Compare traveling alone with traveling with other people. Which do you prefer?",
          "혼자 여행과 함께 여행을 비교해 주세요. 어느 쪽을 선호하나요?",
          "Traveling alone and traveling with others give you completely different experiences. Alone, you can change plans whenever you want, eat wherever you like, and spend an hour in a museum without feeling guilty, which is very freeing. The disadvantage is that there is nobody to share small moments with, and practical problems feel heavier when you are by yourself. With other people, everything is more fun and usually cheaper, but you spend a lot of time deciding what to do next. Personally, I prefer traveling with my family now, but I still enjoy a short solo trip once a year.",
          ["whenever you want (원할 때마다)", "feel heavier (더 무겁게 느껴진다)", "Personally, I prefer (~나는 ~을 선호한다)"]),
        Q("Overtourism is a growing problem in many cities. What do you think should be done?",
          "관광지 과밀은 여러 도시에서 커지는 문제입니다. 무엇을 해야 한다고 생각하나요?",
          "Overtourism is a real problem, especially in cities like Venice or Kyoto, where local life becomes difficult for the people who live there. I think the most effective solution is to manage numbers rather than to blame tourists. Cities can limit the number of visitors at famous sites, raise prices during the busiest weeks, and promote other neighborhoods and seasons. It is also important to protect housing, because when apartments become short-term rentals, residents are pushed out. Travelers like me should also change our habits: visit in the off-season and spend money in local shops instead of only at famous spots.",
          ["manage numbers rather than blame tourists (관광객을 탓하기보다 수를 관리하다)", "are pushed out (밀려난다)", "in the off-season (비수기에)"]),
      ]
    },
    {
      id: "a_food", topic: "집밥 vs 외식·건강한 식습관", words: ["food", "cook", "restaurant", "health", "vegetable", "habit", "salt"],
      qs: [
        Q("Compare eating at home with eating out. What are the differences?",
          "집에서 먹는 것과 외식의 차이를 비교해 주세요.",
          "Eating at home and eating out are different in cost, health, and time. Cooking at home is much cheaper, and I know exactly what is in the food, so it is usually healthier. It also gives me a quiet hour in the kitchen, which I find relaxing. Eating out, on the other hand, saves time and lets me try food I cannot make well, like good pasta or sushi, and it is more social. During the week I mostly eat at home because I am tired, but on weekends we often go out as a family, which has become part of our routine.",
          ["different in cost, health, and time (비용·건강·시간에서 다르다)", "what is in the food (음식에 무엇이 들었는지)", "more social (더 사교적이다)"]),
        Q("What do you think is the most important thing for a healthy diet?",
          "건강한 식습관에서 가장 중요한 것은 무엇이라고 생각하나요?",
          "In my opinion, the most important thing is not a specific food but a steady habit. People often try extreme diets for a few weeks and then return to their old patterns, which does not help at all. I think it is better to eat vegetables every day, drink water instead of sweet drinks, and not skip breakfast, even if the meals are simple. Cooking at home also makes a big difference, because restaurant food usually has much more salt and oil. Finally, I believe people should allow themselves to enjoy food; stress about eating is probably worse than a piece of cake.",
          ["not A but B (A가 아니라 B)", "return to their old patterns (예전 습관으로 돌아가다)", "allow themselves to enjoy (스스로 즐길 수 있게 하다)"]),
      ]
    }
  ];
})(window.OEX_DATA);

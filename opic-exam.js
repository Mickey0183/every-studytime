/* ═══════════════════════════════════════════════════════════
   Every Studytime · OPIc 실전 모의고사 — 엔진
   시험지 구성 · 규칙 기반 채점(과제/구조/어휘/문법/유창성) ·
   보완 피드백 · 누적 기록 저장(localStorage + Apps Script 동기화)
   ═══════════════════════════════════════════════════════════ */
window.OEX = window.OEX || {};
(function (X) {
  'use strict';
  var D = window.OEX_DATA || {};
  var HKEY = 'jiyong.opic.history.v1';
  var DKEY = 'jiyong.opic.exam.v1';
  var MAXREC = 30;

  /* ───────── 저장 ───────── */
  function loadH() {
    var o = {};
    try { o = JSON.parse(localStorage.getItem(HKEY) || '{}') || {}; } catch (e) { o = {}; }
    if (!Array.isArray(o.list)) o.list = [];
    o.v = 1;
    return o;
  }
  function saveH(o) { try { localStorage.setItem(HKEY, JSON.stringify(o)); } catch (e) {} }
  function loadDraft() {
    try { var d = JSON.parse(localStorage.getItem(DKEY) || 'null'); return (d && d.qs && d.qs.length) ? d : null; } catch (e) { return null; }
  }
  function saveDraft(d) { try { localStorage.setItem(DKEY, JSON.stringify(d)); } catch (e) {} }
  function clearDraft() { try { localStorage.removeItem(DKEY); } catch (e) {} }

  function addRecord(rec) {
    var h = loadH();
    h.list = h.list.filter(function (x) { return x.id !== rec.id; });
    h.list.push(rec);
    if (h.list.length > MAXREC) h.list = h.list.slice(-MAXREC);
    saveH(h);
    return h;
  }
  function delRecord(id) {
    var h = loadH();
    h.list = h.list.filter(function (x) { return x.id !== id; });
    saveH(h);
    return h;
  }
  function history() { return loadH().list; }

  /* ───────── 시험지 구성 ───────── */
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function shuffled(a) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) { var j = rnd(i + 1); var t = b[i]; b[i] = b[j]; b[j] = t; }
    return b;
  }
  function surveyItem(id) {
    var L = D.SURVEY || [];
    for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i];
    return null;
  }

  function buildExam(mode, level, surveyIds) {
    var pool = (D.SURVEY || []).filter(function (s) { return surveyIds.indexOf(s.id) >= 0; });
    if (pool.length < 2) pool = (D.SURVEY || []).slice(0, 2);
    var topics = shuffled(pool).slice(0, 2);
    if (topics.length < 2) topics.push(topics[0]);
    var u = pick(D.UNEXPECTED), r = pick(D.ROLEPLAY), a = pick(D.ADVANCED);
    var qs = [];
    function add(q, type, topic, limit) {
      qs.push({ no: qs.length + 1, en: q.en, ko: q.ko, al: q.al, keys: q.keys || [], type: type, topic: topic, limit: limit });
    }
    add(D.INTRO, '자기소개', '자기소개', 60);
    if (mode === 'full') {
      topics[0].qs.forEach(function (q) { add(q, '콤보', topics[0].label, 90); });
      topics[1].qs.forEach(function (q) { add(q, '콤보', topics[1].label, 90); });
      u.qs.forEach(function (q) { add(q, '돌발', u.topic, 90); });
      r.qs.forEach(function (q) { add(q, '롤플레이', r.topic, 60); });
      add(a.qs[0], '비교', a.topic, 120);
      add(a.qs[1], '이슈', a.topic, 120);
    } else {
      add(topics[0].qs[0], '콤보', topics[0].label, 90);
      add(topics[0].qs[1], '콤보', topics[0].label, 90);
      add(u.qs[0], '돌발', u.topic, 90);
      add(r.qs[0], '롤플레이', r.topic, 60);
      add(r.qs[1], '롤플레이', r.topic, 60);
      add(a.qs[0], '비교', a.topic, 120);
      add(a.qs[1], '이슈', a.topic, 120);
    }
    return {
      mode: mode, level: level, survey: surveyIds.slice(),
      topics: [topics[0].label, topics[1].label],
      qs: qs, ans: qs.map(function () { return ''; }), spoken: qs.map(function () { return false; }),
      secs: qs.map(function () { return 0; }), plays: qs.map(function () { return 0; }),
      step: 0, startedAt: new Date().toISOString()
    };
  }

  /* ───────── 텍스트 분석 ───────── */
  var STOP = {};
  ('the a an and or but so to of in on at for with is am are was were be been being do does did have has had i you he she it we they ' +
    'my your his her its our their this that these those as by from not no can could will would should may might must just very also then ' +
    'there here when where what who how if than too about into up out over after before some any more most much many one two three ' +
    'like get got go going').split(' ').forEach(function (w) { STOP[w] = 1; });

  var CONNECTOR_RE = /\b(because|although|though|however|while|whereas|since|even though|in addition|for example|actually|basically|especially|therefore|moreover|as a result|which|when|if|but|so that)\b/gi;

  var ADV = [
    'to be honest', 'in my opinion', 'as far as i know', 'it depends on', 'look forward to', 'get used to',
    'instead of', 'rather than', 'even though', 'as soon as', 'by the time', 'in the end', 'on the other hand',
    'what i like most', 'the reason why', 'i would say', 'i tend to', 'i used to', 'it turns out', 'at the same time',
    'for that reason', 'in that case', 'as a result', 'compared to', 'more likely', 'less likely', 'make a difference',
    'spend time', 'take care of', 'keep in mind', 'end up', 'come up with', 'deal with', 'figure out', 'point of view',
    'opportunity', 'experience', 'atmosphere', 'convenient', 'flexible', 'stressful', 'responsible', 'challenging',
    'significant', 'benefit', 'advantage', 'disadvantage', 'neighborhood', 'schedule', 'colleague', 'recommend',
    'improve', 'manage', 'organize', 'prepare', 'realize', 'appreciate', 'confident', 'comfortable', 'efficient'
  ];

  var IRREG = { go: 'went', is: 'was', are: 'were', visit: 'visited', eat: 'ate', buy: 'bought', take: 'took', make: 'made', see: 'saw', have: 'had', feel: 'felt', get: 'got', come: 'came', meet: 'met', spend: 'spent', find: 'found', think: 'thought' };

  var GR = [
    { re: /\bi\s+am\s+agree\b/gi, to: 'I agree', why: 'agree는 동사라서 be동사 없이 씁니다.' },
    { re: /\bi\s+am\s+(like|love|want|need|enjoy)\b/gi, to: 'I $1', why: '일반동사 앞에는 be동사를 쓰지 않습니다.' },
    { re: /\b(he|she|it)\s+don't\b/gi, to: "$1 doesn't", why: '3인칭 단수 주어에는 doesn\'t를 씁니다.' },
    { re: /\b(he|she|it)\s+have\b/gi, to: '$1 has', why: '3인칭 단수 주어에는 has를 씁니다.' },
    { re: /\b(he|she|it)\s+(go|like|want|need|make|take|feel|think)\b/gi, to: '$1 $2s', why: '3인칭 단수 주어 뒤 동사에는 -s를 붙입니다.' },
    { re: /\bpeople\s+is\b/gi, to: 'people are', why: 'people은 복수로 취급합니다.' },
    { re: /\bmore\s+(better|easier|bigger|cheaper|faster|worse|harder)\b/gi, to: '$1', why: '비교급에 more를 겹쳐 쓰지 않습니다.' },
    { re: /\bmost\s+(best|easiest|biggest|cheapest|fastest|worst|hardest)\b/gi, to: '$1', why: '최상급에 most를 겹쳐 쓰지 않습니다.' },
    { re: /\bvery\s+(like|love|enjoy|want)\b/gi, to: 'really $1', why: 'very는 동사를 꾸미지 못합니다. really를 씁니다.' },
    { re: /\binformations\b/gi, to: 'information', why: 'information은 셀 수 없는 명사입니다.' },
    { re: /\badvices\b/gi, to: 'advice', why: 'advice는 셀 수 없는 명사입니다.' },
    { re: /\bpeoples\b/gi, to: 'people', why: 'people 자체가 복수입니다.' },
    { re: /\bequipments\b/gi, to: 'equipment', why: 'equipment는 셀 수 없는 명사입니다.' },
    { re: /\bdidn't\s+(went|saw|took|made|ate|bought|came)\b/gi, to: "didn't go/see/take/make/eat/buy/come (동사원형)", why: 'didn\'t 뒤에는 동사원형을 씁니다.' },
    { re: /\bdid\s+(went|saw|took|made|ate|bought)\b/gi, to: 'did go/see/take/make/eat/buy (동사원형)', why: 'did 뒤에는 동사원형을 씁니다.' }
  ];

  function countRe(text, re) { var m = text.match(re); return m ? m.length : 0; }

  function analyze(text) {
    var t = String(text || '');
    var lower = ' ' + t.toLowerCase() + ' ';
    var w = t.toLowerCase().match(/[a-z']+/g) || [];
    var W = w.length;
    var sents = t.split(/[.!?]+/).map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 2; });
    var S = sents.length || (W ? 1 : 0);
    var content = w.filter(function (x) { return !STOP[x] && x.length > 2; });
    var uniq = {}; content.forEach(function (x) { uniq[x] = 1; });
    var contentUniq = Object.keys(uniq).length;
    var ur = content.length ? contentUniq / content.length : 0;
    var connectors = countRe(t, CONNECTOR_RE);
    var advHits = 0;
    ADV.forEach(function (p) { if (lower.indexOf(p) >= 0) advHits++; });
    var fillers = countRe(t, /\b(um+|uh+|you know|like,|so,|actually,)\b/gi);
    var errs = [];
    GR.forEach(function (r) { if (countRe(t, r.re) > 0) errs.push(r.why); });
    /* 시제 일치: 과거 표현 + 현재형 동사 */
    var pastMark = /\b(yesterday|last (night|weekend|week|month|year)|ago|when i was|in (19|20)\d\d)\b/i;
    sents.forEach(function (s) {
      if (!pastMark.test(s)) return;
      var m = s.toLowerCase().match(/\b(go|is|are|visit|eat|buy|take|make|see|have|feel|get|come|meet)\b/);
      if (m) errs.push('과거 표현(' + m[1] + ' 주변)이 있는데 동사가 현재형이에요. 과거형으로 바꿔 보세요.');
    });
    return {
      text: t, W: W, S: S, asl: S ? W / S : 0, ur: ur, contentUniq: contentUniq,
      connectors: connectors, advHits: advHits, fillers: fillers,
      errors: errs, errorCount: errs.length, sentences: sents, words: w
    };
  }

  function corrected(text) {
    var out = String(text || '');
    GR.forEach(function (r) { out = out.replace(r.re, r.to); });
    return out;
  }

  function targetWords(type, level) {
    var base = { '자기소개': 70, '콤보': 90, '돌발': 95, '롤플레이': 55, '비교': 110, '이슈': 115 }[type] || 90;
    var f = level >= 6 ? 1.1 : level === 5 ? 1.0 : level === 4 ? 0.9 : level === 3 ? 0.8 : 0.65;
    return Math.round(base * f);
  }

  var LEVEL_F = { 1: 0.55, 2: 0.65, 3: 0.78, 4: 0.88, 5: 0.96, 6: 1.0 };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function typeFit(q, text, a) {
    var low = text.toLowerCase();
    if (q.type === '롤플레이') {
      var qs = countRe(text, /\?/g);
      if (/three questions|세 가지|ask .*questions/i.test(q.en + q.ko)) return qs >= 3 ? 100 : qs === 2 ? 80 : qs === 1 ? 55 : 25;
      return qs >= 1 ? 90 : 65;
    }
    if (q.type === '비교') {
      return /(while|whereas|compared|on the other hand|however|but|both|each)/.test(low) ? 100 : 55;
    }
    if (q.type === '이슈') {
      return /(i think|in my opinion|i believe|should|need to|i would say)/.test(low) ? 100 : 60;
    }
    return clamp(60 + a.connectors * 10, 60, 100);
  }

  function topicHits(q, text) {
    var low = String(text || '').toLowerCase(), n = 0;
    (q.words || []).forEach(function (w) { if (low.indexOf(String(w).toLowerCase()) >= 0) n++; });
    return n;
  }

  function avgContentLen(a) {
    var ws = a.words.filter(function (x) { return !STOP[x] && x.length > 2; });
    if (!ws.length) return 0;
    var t = 0; ws.forEach(function (x) { t += x.length; });
    return t / ws.length;
  }

  /* 채점: 같은 문항의 AL 모범 답변을 기준선으로 삼아 상대 평가한다 */
  function scoreOne(q, text, secs, spoken, level) {
    var a = analyze(text);
    if (!q._m) q._m = analyze(q.al);
    var m = q._m;
    var lv = LEVEL_F[level] || 0.96;
    var target = Math.round(Math.max(35, m.W * lv));
    if (!a.W) {
      return { no: q.no, type: q.type, topic: q.topic, en: q.en, ko: q.ko, ans: '', al: q.al, keys: q.keys,
        score: 0, areas: { task: 0, structure: 0, vocab: 0, grammar: 0, fluency: 0 },
        areas4: { task: 0, context: 0, texttype: 0, comprehensibility: 0 }, rel: 0,
        notes: ['답변이 비어 있어요. 시험에서는 10초라도 말하는 편이 점수에 유리해요.'], fixes: [], corrected: '', words: 0, secs: 0, spoken: false, target: target };
    }
    var lenF = clamp(a.W / target, 0, 1.08);
    var hits = topicHits(q, a.text), mHits = topicHits(q, q.al);
    var rel = mHits ? clamp(hits / mHits, 0, 1) : (hits > 0 ? 1 : 0.85);
    var fit = typeFit(q, text, a);
    var task = 100 * (0.50 * Math.min(1, lenF) + 0.30 * rel + 0.20 * (fit / 100));

    var aslRel = clamp(a.asl / Math.max(8, m.asl * 0.8), 0, 1);
    var connRel = clamp(a.connectors / Math.max(2, m.connectors * 0.6), 0, 1);
    var clause = clamp(a.connectors / 4, 0, 1);
    var structure = 100 * (0.48 * aslRel + 0.32 * connRel + 0.20 * clause);

    var urScore = clamp((a.ur - 0.55) / 0.40, 0, 1);
    var advRel = m.advHits ? clamp(a.advHits / Math.max(1, m.advHits * 0.7), 0, 1) : (a.advHits ? 0.9 : 0.7);
    var wlen = clamp((avgContentLen(a) - 4.2) / 2.2, 0, 1);
    var vocab = 100 * (0.40 * urScore + 0.35 * advRel + 0.25 * wlen);

    var errDensity = a.errorCount / Math.max(1, a.W / 50);
    var grammar = clamp(96 - errDensity * 14 - (a.W < 15 ? 18 : 0), 20, 100);

    var wpm = (spoken && secs >= 10) ? a.W / (secs / 60) : null;
    var pace = wpm === null ? 82 : (wpm < 50 ? 55 : wpm < 70 ? 78 : wpm <= 135 ? 100 : Math.max(60, 100 - (wpm - 135) * 0.7));
    var fillerRate = a.fillers / Math.max(1, a.W);
    var fluency = 100 * (0.45 * clamp(a.W / (target * 0.95), 0, 1) + 0.30 * (1 - clamp(fillerRate * 8, 0, 1)) + 0.25 * (pace / 100));

    var score = Math.round(0.30 * task + 0.25 * (0.75 * vocab + 0.25 * (rel * 100)) + 0.25 * structure + 0.20 * (0.55 * grammar + 0.45 * fluency));

    /* 보완 포인트 */
    var notes = [];
    if (a.W < target * 0.6) notes.push('권장 분량(약 ' + target + '단어)의 ' + Math.round(a.W / target * 100) + '%만 말했어요. 이유와 예시를 한 문장씩 더 붙이면 과제 수행 점수가 올라요.');
    else if (a.W > target * 1.8) notes.push('분량은 충분하지만 ' + a.W + '단어로 길어요. 핵심을 먼저 말하고 세부 내용을 붙이는 2단 구조로 정리해 보세요.');
    if (a.connectors < 2) notes.push('연결어가 ' + a.connectors + '개뿐이에요. because · although · which · so that 중 2개를 넣으면 문장 구조 점수가 크게 올라요.');
    if (a.advHits < Math.max(1, m.advHits * 0.5)) notes.push('AL다운 표현이 적어요. "What I like most is ~", "It depends on ~", "I tend to ~" 같은 틀을 하나씩 붙여 보세요.');
    if (a.errorCount > 0) notes.push('문법 지적 ' + a.errorCount + '건 — ' + a.errors.slice(0, 2).join(' / '));
    if (q.type === '롤플레이' && countRe(text, /\?/g) < 2) notes.push('롤플레이는 질문하기가 핵심이에요. "Could you ~?", "Is it possible to ~?"로 2~3개를 물어보세요.');
    if (q.type === '비교' && !/(while|whereas|compared|on the other hand|however|but|both)/i.test(text)) notes.push('비교 문항은 "A is ~, while B is ~" 또는 "Compared to A, B is ~" 틀을 쓰면 두 대상이 분명해져요.');
    if (q.type === '이슈' && !/(i think|in my opinion|i believe|should)/i.test(text)) notes.push('의견 문항은 "In my opinion, ..."처럼 입장을 먼저 밝히고 이유를 두 가지 붙이세요.');
    if (!notes.length) notes.push('구성과 분량이 안정적이에요. 이 답변에 구체적인 숫자나 고유명사를 하나 더하면 AL에 더 가까워져요.');

    return {
      no: q.no, type: q.type, topic: q.topic, en: q.en, ko: q.ko, ans: a.text, al: q.al, keys: q.keys,
      score: clamp(score, 0, 100),
      areas: { task: Math.round(clamp(task, 0, 100)), structure: Math.round(clamp(structure, 0, 100)), vocab: Math.round(clamp(vocab, 0, 100)), grammar: Math.round(clamp(grammar, 0, 100)), fluency: Math.round(clamp(fluency, 0, 100)) },
      areas4: {
        task: Math.round(clamp(task, 0, 100)),
        context: Math.round(clamp(0.75 * vocab + 0.25 * (rel * 100), 0, 100)),
        texttype: Math.round(clamp(structure, 0, 100)),
        comprehensibility: Math.round(clamp(0.55 * grammar + 0.45 * fluency, 0, 100))
      },
      rel: rel,
      notes: notes, fixes: a.errors, corrected: corrected(a.text), words: a.W, secs: secs || 0, spoken: !!spoken,
      wpm: wpm ? Math.round(wpm) : null, target: target
    };
  }

  function gradeOf(score) {
    if (score >= 88) return 'AL';
    if (score >= 80) return 'IH';
    if (score >= 73) return 'IM3';
    if (score >= 66) return 'IM2';
    if (score >= 59) return 'IM1';
    if (score >= 50) return 'IL';
    if (score >= 38) return 'NH';
    return 'NL';
  }

  function gradeKo(g) {
    return { AL: '최상위 · 모든 주제에서 자연스럽게', IH: '상위 · 대부분 주제를 편하게', IM3: '중상 · 익숙한 주제는 유창', IM2: '중급 · 익숙한 주제는 가능', IM1: '중하 · 짧은 문장 위주', IL: '기초 · 단문으로 답변', NH: '입문 · 단어 수준', NL: '시작 단계' }[g] || '';
  }

  /* ───────── ACTFL OPIc 공식 4대 평가 영역 ───────── */
  var AREA_ORDER = ['task', 'context', 'texttype', 'comprehensibility'];
  var AREA_LABEL = { task: '과제 수행', context: '맥락·어휘', texttype: '문단 구성', comprehensibility: '전달력·정확성' };
  var AREA_EN = { task: 'Global Tasks', context: 'Context & Content', texttype: 'Text Type', comprehensibility: 'Comprehensibility' };

  /* 예전 5영역 기록을 4영역으로 변환 (기존 응시 기록 호환) */
  function areas4of(a) {
    if (!a) return { task: 0, context: 0, texttype: 0, comprehensibility: 0 };
    if (typeof a.texttype === 'number') {
      return { task: a.task || 0, context: a.context || 0, texttype: a.texttype, comprehensibility: a.comprehensibility || 0 };
    }
    return {
      task: a.task || 0,
      context: Math.round((a.vocab || 0) * 0.75 + (a.task || 0) * 0.25),
      texttype: a.structure || 0,
      comprehensibility: Math.round((a.grammar || 0) * 0.55 + (a.fluency || 0) * 0.45)
    };
  }

  function coachFor(areas) {
    var tips = [];
    if (areas.task < 70) tips.push(['과제 수행 (Global Tasks)', '질문이 요구한 것을 빠짐없이 다루는 것이 먼저입니다. "묘사 → 습관 → 경험"처럼 질문마다 요구가 다르니, 경험 문항에서는 시제를 과거로 바꾸고 결과·감정까지 말하세요.']);
    if (areas.context < 70) tips.push(['맥락·어휘 (Context & Content)', '주제에 맞는 구체적인 디테일이 필요합니다. "nice, good, fun" 대신 "quiet, well-organized, relaxing"처럼 장면이 그려지는 형용사를 고르고 숫자·이름·이유를 하나씩 붙이세요.']);
    if (areas.texttype < 70) tips.push(['문단 구성 (Text Type)', '단문만 이어지면 IM에서 멈춥니다. "which", "because", "although", "so that"으로 두 문장을 하나로 붙이고, 이유와 결과를 연결해 문단처럼 이어 말하는 연습을 하루 5문장씩 해 보세요.']);
    if (areas.comprehensibility < 70) tips.push(['전달력·정확성 (Comprehensibility)', '경험을 말할 때 현재형으로 시작해 과거로 돌아오는 실수가 가장 많습니다. "Last year I went..."로 시작하고, 지금과 비교할 때만 현재형으로 돌아오세요.']);
    if (!tips.length) tips.push(['유지 전략', '지금 수준이면 실전에서는 속도보다 안정감이 중요합니다. 15문항을 끝까지 같은 밀도로 말하고, 마지막 이슈 문항에서 입장을 먼저 밝히는 습관을 유지하세요.']);
    return tips.slice(0, 3);
  }

  function gradeExam(qs, ans, spoken, secs, level) {
    var per = qs.map(function (q, i) { return scoreOne(q, ans[i] || '', secs[i] || 0, spoken[i], level || 5); });
    var sum = { task: 0, context: 0, texttype: 0, comprehensibility: 0 };
    per.forEach(function (p) {
      var a4 = p.areas4 || areas4of(p.areas);
      AREA_ORDER.forEach(function (k) { sum[k] += (a4[k] || 0); });
    });
    var n = per.length || 1;
    var areas = {};
    AREA_ORDER.forEach(function (k) { areas[k] = Math.round(sum[k] / n); });
    var overall = Math.round(0.30 * areas.task + 0.25 * areas.context + 0.25 * areas.texttype + 0.20 * areas.comprehensibility);
    var answered = per.filter(function (p) { return p.words > 0; }).length;
    return {
      score: overall, grade: gradeOf(overall), areas: areas, per: per,
      answered: answered, total: per.length,
      words: per.reduce(function (a, p) { return a + p.words; }, 0),
      coach: coachFor(areas)
    };
  }

  /* ───────── 클라우드 동기화용 요약 ───────── */
  function historyCompact() {
    return history().slice(-MAXREC).map(function (r) {
      return { id: r.id, at: r.at, mode: r.mode, level: r.level, grade: r.grade, score: r.score,
        areas: areas4of(r.areas), engine: r.engine || 'local' };
    });
  }
  function mergeRemote(list) {
    if (!Array.isArray(list) || !list.length) return 0;
    var h = loadH(), ids = {};
    h.list.forEach(function (x) { ids[x.id] = 1; });
    var added = 0;
    list.forEach(function (r) {
      if (!r || !r.id || ids[r.id] || typeof r.score !== 'number') return;
      h.list.push({ id: r.id, at: r.at || new Date().toISOString(), mode: r.mode || 'full', level: r.level || 5, grade: r.grade || gradeOf(r.score), score: r.score, remote: true, per: [], areas: r.areas || null });
      added++;
    });
    if (added) {
      h.list.sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); });
      while (h.list.length > MAXREC) h.list.shift();
      saveH(h);
    }
    return added;
  }

  /* ───────── 점수 추이 차트 (SVG) ───────── */
  function chartSvg(list) {
    if (!list || !list.length) return '';
    var data = list.slice(-12);
    var W = 660, H = 210, pl = 30, pr = 14, pt = 16, pb = 28;
    var n = data.length;
    var x = function (i) { return n === 1 ? pl + (W - pl - pr) / 2 : pl + i * (W - pl - pr) / (n - 1); };
    var y = function (v) { return pt + (100 - v) / 100 * (H - pt - pb); };
    var grid = [0, 25, 50, 75, 100].map(function (v) {
      return '<line x1="' + pl + '" y1="' + y(v) + '" x2="' + (W - pr) + '" y2="' + y(v) + '" stroke="#e6eaf3" stroke-width="1"/>' +
        '<text x="' + (pl - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="10" fill="#8b97ad">' + v + '</text>';
    }).join('');
    var pts = data.map(function (r, i) { return x(i) + ',' + y(r.score); }).join(' ');
    var area = pl + ',' + y(0) + ' ' + pts + ' ' + x(n - 1) + ',' + y(0);
    var dots = data.map(function (r, i) {
      var col = r.score >= 80 ? '#0f9d76' : r.score >= 66 ? '#5667f2' : r.score >= 50 ? '#f0a500' : '#d94848';
      return '<circle cx="' + x(i) + '" cy="' + y(r.score) + '" r="5" fill="#fff" stroke="' + col + '" stroke-width="3"><title>' +
        chartDate(r.at) + ' · ' + (r.mode === 'full' ? 'Full' : 'Short') + ' · ' + r.grade + ' ' + r.score + '점</title></circle>' +
        '<text x="' + x(i) + '" y="' + (y(r.score) - 10) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="' + col + '">' + r.score + '</text>';
    }).join('');
    var xl = '<text x="' + pl + '" y="' + (H - 8) + '" font-size="10" fill="#8b97ad">' + chartDate(data[0].at) + '</text>' +
      (n > 1 ? '<text x="' + (W - pr) + '" y="' + (H - 8) + '" text-anchor="end" font-size="10" fill="#8b97ad">' + chartDate(data[n - 1].at) + '</text>' : '');
    return '<svg class="oex-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="OPIc 점수 추이">' +
      '<defs><linearGradient id="oexg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f5bd7" stop-opacity=".22"/><stop offset="1" stop-color="#5f5bd7" stop-opacity="0"/></linearGradient></defs>' +
      grid + (n > 1 ? '<polygon points="' + area + '" fill="url(#oexg)"/>' : '') +
      '<polyline points="' + pts + '" fill="none" stroke="#5f5bd7" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>' +
      dots + xl + '</svg>';
  }

  function chartDate(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return (d.getMonth() + 1) + '/' + d.getDate();
  }

  function summaryOf(list) {
    if (!list.length) return null;
    var scores = list.map(function (r) { return r.score; });
    var avg = Math.round(scores.reduce(function (a, b) { return a + b; }, 0) / scores.length);
    var best = Math.max.apply(null, scores);
    var last = list[list.length - 1];
    var prev = list.length > 1 ? list[list.length - 2].score : null;
    var areas = { task: 0, context: 0, texttype: 0, comprehensibility: 0 }, an = 0;
    list.forEach(function (r) { if (r.areas) { var a4 = areas4of(r.areas); an++; AREA_ORDER.forEach(function (k) { areas[k] += a4[k]; }); } });
    if (an) AREA_ORDER.forEach(function (k) { areas[k] = Math.round(areas[k] / an); });
    var weak = an ? AREA_ORDER.slice().sort(function (a, b) { return areas[a] - areas[b]; }).slice(0, 2) : [];
    return { n: list.length, avg: avg, best: best, last: last, delta: prev === null ? null : last.score - prev, areas: an ? areas : null, weak: weak };
  }

  /* ═══════════␍ ACTFL OPIc 공식 기준 AI 채점 ═══════════␍ */

  /* AI 채점관 시스템 프롬프트 — ACTFL Proficiency Guidelines 2024(FACT) 기준 */
  var OPI_RUBRIC = [
    '당신은 ACTFL 공인 OPIc 채점관입니다. ACTFL Proficiency Guidelines 2024—Speaking 의 네 가지 채점 기준(FACT)에 따라 응시자의 발화 전사를 평가합니다.',
    '',
    '[네 가지 채점 기준]',
    '1) Global Tasks & Functions(과제 수행·기능): 질문이 요구한 과제를 실제로 수행했는가. 묘사, 과거 경험 이야기(서사), 습관·비교, 롤플레이(질문하기·대안 제시), 의견·사회 이슈(입장+근거). 질문의 요구를 빠뜨리면 그 문항의 상한이 내려간다.',
    '2) Context & Content(맥락·어휘): 주제에 맞는 답인가, 어휘가 정확하고 다양하며 구체적인가, 세부 정보(이름·장소·숫자·감정·이유)가 있는가.',
    '3) Text Type(문단 구성): 단어·목록(Novice) → 문장(Intermediate) → 연결어와 관계절로 이어지는 문단 단위 담화(Advanced). 단문 나열은 IM에서 멈추고, 이유·결과·배경을 연결해 문단처럼 이어야 IH 이상이다. 롤플레이는 질문 3~4개와 대안 제시가 있어야 상위 등급이다.',
    '4) Comprehensibility(전달력·정확성): 문법·시제 정확성, 시제 일관성(과거 서사에서 현재형으로 흔들리지 않는가), 어순, 듣는 사람이 이해하기 쉬운가.',
    '',
    '[등급 사다리 — 응시자가 네 기준 모두에서 안정적으로 유지하는 가장 높은 등급을 준다]',
    '- NL: 단어·암기 표현 수준. 문장이 거의 완성되지 않음.',
    '- NM: 암기한 표현·목록·인사말. 아주 익숙한 질문에 단어로 답함.',
    '- NH: 짧은 문장과 구. 익숙한 주제의 단순 질문에 답하고 간단한 질문을 할 수 있음. 문장 사이 연결이 어려움.',
    '- IL: 문장 단위. 익숙한 주제에서 간단한 대화·거래를 처리. 시제는 현재 위주이고 과거는 불안정.',
    '- IM1: 문장을 이어 말하기 시작. 익숙한 주제는 문장 몇 개로 답하지만 이유·세부가 얕음.',
    '- IM2: 익숙한 주제에서 문장들을 연결해 답함(중급의 안정적 중심). 과거 경험을 말하되 시제 오류가 잦고 문단 구성은 미흡.',
    '- IM3: 중급 상단~고급 초입. 문장 연결이 자연스럽고 세부 묘사·이유가 붙지만, 문단 단위 서사·복잡한 상황 처리는 아직 불안정.',
    '- IH: 문단 단위 담화. 대부분의 익숙한 주제에서 현재·과거·미래 시제를 사용해 서사·묘사가 가능하고, 낯선 주제도 부분적으로 대응. 오류가 있으나 의사소통을 막지 않음.',
    '- AL: 익숙한 주제와 일부 낯선 주제에서 문단 단위로 서사·묘사·설명. 세 시제를 일관되게 사용하고, 복잡한 상황(롤플레이)에서 대안을 제시하며, 의견을 근거와 예시로 지지. 어휘가 정확하고 구체적.',
    '',
    '[채점 원칙]',
    '- 전체를 통합적으로(holistically) 본다. 좋은 문항 몇 개가 아니라 모든 문항에서 유지되는 수준이 등급이다. 무응답 문항은 그 수준을 유지하지 못한 증거로 본다.',
    '- 점수(score)는 0~100 정수. 등급과 어긋나지 않게: NL 10~30, NM 31~40, NH 41~52, IL 53~62, IM1 63~70, IM2 71~77, IM3 78~84, IH 85~91, AL 92~100.',
    '- 한국어로 쓴다. 과장·칭찬 위주의 총평을 피하고, 실제 발화에서 확인되는 근거만 말한다.',
    '- 문장 교정은 응시자가 실제로 쓴 문장에서만 뽑는다. 원문 그대로 from 에, 고친 문장을 to 에 넣는다.',
    '- 응시자가 말한 사실(나이·이름·학교·가족·사는 곳)은 바꾸지 않는다. 사실을 모르면 고치지 말고 문법·표현만 교정한다.',
    '- summary 는 3문장 이내(각 60자 이내), 영역 comment 는 2문장 이내, 문항 comment 는 1문장으로 짧게 쓴다.',
    '- 문항별 score 도 0~100 정수이며, 그 문항의 과제 수행·문단 구성·정확성을 함께 반영한다.',
    '',
    '[출력 — 아래 키만 가진 JSON 객체 하나. 설명·마크다운·코드블록 없이 JSON 만]',
    '{',
    '  "grade": "NL|NM|NH|IL|IM1|IM2|IM3|IH|AL",',
    '  "score": 0-100,',
    '  "summary": "총평 2~3문장(한국어)",',
    '  "areas": {',
    '    "task": {"score": 0-100, "comment": "과제 수행 코멘트 1~2문장"},',
    '    "context": {"score": 0-100, "comment": "맥락·어휘 코멘트 1~2문장"},',
    '    "texttype": {"score": 0-100, "comment": "문단 구성 코멘트 1~2문장"},',
    '    "comprehensibility": {"score": 0-100, "comment": "전달력·정확성 코멘트 1~2문장"}',
    '  },',
    '  "improvements": ["가장 중요한 보완점 3가지 — 각 1문장, 행동 지침으로"],',
    '  "items": [',
    '    {"no": 1, "score": 0-100, "comment": "이 문항 핵심 코멘트 1문장", "corrections": [{"from": "응시자가 쓴 표현", "to": "고친 표현", "why": "왜(짧게)"}]}',
    '  ]',
    '}',
    '- items 는 받은 문항 수와 같게, no 는 1부터 순서대로.',
    '- corrections 는 문항당 최대 2개. 고칠 것이 없으면 빈 배열 [].',
    '- 모든 문장은 짧게. JSON 문자열 안에 줄바꿈을 넣지 않는다.'
  ].join('\n');

  function aiPayload(exam) {
    var items = exam.qs.map(function (q, i) {
      var a = exam.ans[i] || '';
      return {
        no: i + 1, type: q.type, topic: q.topic, q: q.en, qko: q.ko, ans: a, model: q.al,
        secs: exam.secs[i] || 0, words: a.trim() ? a.trim().split(/\s+/).length : 0
      };
    });
    return { action: 'opic_grade', app: 'every-studytime', mode: exam.mode, level: exam.level, topics: exam.topics, system: OPI_RUBRIC, items: items };
  }

  /* Apps Script opic_grade 호출 — 일시 과부하(503)에 대비해 최대 3번 시도 */
  function gradeWithAi(exam, onProgress) {
    var url = (typeof SYNC_URL === 'string') ? SYNC_URL : '';
    if (!url) return Promise.resolve({ ok: false, code: 'NO_ENDPOINT' });
    var body = JSON.stringify(aiPayload(exam));
    function attempt(n) {
      if (typeof onProgress === 'function') onProgress(n);
      var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var tm = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 95000) : null;
      return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        signal: ctl ? ctl.signal : undefined,
        body: body
      }).then(function (res) { return res.json(); }).then(function (j) {
        if (tm) clearTimeout(tm);
        if (j && j.ok && j.grade) return j;
        var code = (j && j.code) || 'AI_FAIL';
        return { ok: false, code: code, error: (j && j.error) || '' };
      }, function (err) {
        if (tm) clearTimeout(tm);
        return { ok: false, code: 'NETWORK', error: String(err || '') };
      }).then(function (r) {
        if (r.ok) return r;
        if (n < 3 && r.code !== 'NO_API_KEY' && r.code !== 'NO_ITEMS') {
          return new Promise(function (resolve) { setTimeout(resolve, n === 1 ? 3000 : 6000); }).then(function () { return attempt(n + 1); });
        }
        return r;
      });
    }
    return attempt(1);
  }

  X.loadH = loadH; X.saveH = saveH; X.history = history; X.addRecord = addRecord; X.delRecord = delRecord;
  X.loadDraft = loadDraft; X.saveDraft = saveDraft; X.clearDraft = clearDraft;
  X.buildExam = buildExam; X.gradeExam = gradeExam; X.gradeOf = gradeOf; X.gradeKo = gradeKo;
  X.scoreOne = scoreOne; X.analyze = analyze; X.chartSvg = chartSvg; X.summaryOf = summaryOf;
  X.historyCompact = historyCompact; X.mergeRemote = mergeRemote;
  X.AREA_LABEL = AREA_LABEL; X.AREA_EN = AREA_EN; X.AREA_ORDER = AREA_ORDER; X.areas4of = areas4of; X.MAXREC = MAXREC; X.surveyItem = surveyItem;
  X.gradeWithAi = gradeWithAi; X.aiPayload = aiPayload; X.OPI_RUBRIC = OPI_RUBRIC;
  X.targetWords = targetWords;
})(window.OEX);

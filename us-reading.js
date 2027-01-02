/* ═══════════════════════════════════════════════════════════════════
 * Every Studytime · 🇺🇸 미국교과서 리딩 (Basic 1 · Core 1) — 자체 제작 학습 모듈
 *  - 데이터: us-reading-data.js (window.US_READING_DATA, 57유닛)
 *  - 스타일: us-reading.css (usr- 접두사)
 *  - 진행도: localStorage 'us_reading_progress_v1' (기존 state.json 동기화 스키마와 분리)
 *  - 진입: 지용이 학습 홈 카드(USR.homeCard) · 영어 탭 칩(lv.tab === 'usreading')
 *  - 모든 지문·어휘 예문·퀴즈는 목차 주제와 난이도를 참고해 새로 쓴 자체 제작 자료입니다.
 * ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var D = window.US_READING_DATA;
  if (!D || !D.units) { console.warn('[USR] US_READING_DATA 가 없어요.'); return; }

  var PKEY = 'us_reading_progress_v1';
  var BOOKS = D.books || [];
  var CHAPTERS = D.chapters || [];
  var UNITS = D.units || [];
  var BOOK_BY = {}, CHAPTER_BY = {}, UNIT_BY = {};
  BOOKS.forEach(function (b) { BOOK_BY[b.id] = b; });
  CHAPTERS.forEach(function (c) { CHAPTER_BY[c.no] = c; });
  UNITS.forEach(function (u) { UNIT_BY[u.id] = u; });

  /* ───────────── 공용 헬퍼 ───────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function $(sel) { return document.querySelector(sel); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function toastMsg(m) { try { if (typeof window.toast === 'function') window.toast(m); } catch (e) { } }
  function dingSnd(ok) { try { if (typeof window.ding === 'function') window.ding(ok); } catch (e) { } }
  function scrollTop() { try { window.scrollTo(0, 0); } catch (e) { } }
  function letter(i) { return 'ABCD'.charAt(i); }

  function unitsOfBook(bookId) {
    return UNITS.filter(function (u) { return u.book === bookId; });
  }
  function unitNeighbors(u) {
    var arr = unitsOfBook(u.book);
    var i = arr.indexOf(u);
    return { prev: i > 0 ? arr[i - 1] : null, next: (i >= 0 && i < arr.length - 1) ? arr[i + 1] : null };
  }

  /* ───────────── 저장 상태 (localStorage 'us_reading_progress_v1') ───────────── */
  function blankState() { return { v: 1, units: {}, prefs: { book: 'basic1', rate: 1 } }; }
  function loadState() {
    var s = blankState();
    try {
      var raw = localStorage.getItem(PKEY); if (!raw) return s;
      var d = JSON.parse(raw); if (!d || typeof d !== 'object') return s;
      if (d.units && typeof d.units === 'object') {
        Object.keys(d.units).forEach(function (id) {
          if (!UNIT_BY[id]) return;
          var p = d.units[id]; if (!p || typeof p !== 'object') return;
          var total = UNIT_BY[id].questions.length;
          var answers = [];
          for (var i = 0; i < total; i++) {
            var a = (p.answers && Array.isArray(p.answers)) ? p.answers[i] : null;
            answers.push((typeof a === 'number' && a >= 0 && a < 4) ? a : null);
          }
          var score = 0;
          answers.forEach(function (a, qi) { if (a != null && a === UNIT_BY[id].questions[qi].ans) score++; });
          var answered = answers.filter(function (a) { return a != null; }).length;
          s.units[id] = { answers: answers, score: score, total: total, done: answered >= total, at: p.at || '' };
        });
      }
      if (d.prefs && typeof d.prefs === 'object') {
        if (d.prefs.book === 'basic1' || d.prefs.book === 'core1') s.prefs.book = d.prefs.book;
        s.prefs.rate = (Number(d.prefs.rate) === 0.85) ? 0.85 : 1;
      }
    } catch (e) { return s; }
    return s;
  }
  var state = loadState();
  function saveState() { try { localStorage.setItem(PKEY, JSON.stringify(state)); } catch (e) { } }

  function progOf(id) {
    var p = state.units[id];
    if (!p) return null;
    return p;
  }
  function answeredCount(p) {
    if (!p || !p.answers) return 0;
    return p.answers.filter(function (a) { return a != null; }).length;
  }
  function doneCount(bookId) {
    return unitsOfBook(bookId).filter(function (u) {
      var p = state.units[u.id]; return !!(p && p.done);
    }).length;
  }
  function quizTotals(bookId) {
    var correct = 0, answered = 0, done = 0;
    unitsOfBook(bookId).forEach(function (u) {
      var p = state.units[u.id]; if (!p) return;
      if (p.done) done++;
      answered += answeredCount(p);
      correct += p.score || 0;
    });
    return { correct: correct, answered: answered, done: done };
  }

  /* ───────────── 오늘의 숙제 연동 (2027-01-01) ─────────────
     · 추천 규칙: Basic 1(b1-01~b1-36)에서 아직 완료(done)하지 않은 가장 앞 유닛 →
       Basic 1을 다 마치면 Core 1(c1-01~c1-21)으로 자동으로 이어 간다.
     · '오늘의 배정 유닛'을 날짜별로 고정하는 기록은 index.html의 오늘의 숙제 기록
       (jiyong.hw.v3 days[dYYYYMMDD].usr)이 맡는다. 여기서는 진행도 조회·추천·유닛 열기만 제공한다. */
  function bookUnitsInOrder(bookId) {
    return unitsOfBook(bookId).slice().sort(function (a, b) { return a.unitNo - b.unitNo; });
  }
  function hwUnitInfo(u) {
    var p = state.units[u.id];
    var b = BOOK_BY[u.book] || {};
    return {
      id: u.id, bookId: u.book, bookName: b.name || '',
      unitNo: u.unitNo, unitNoLabel: 'UNIT ' + pad2(u.unitNo),
      title: u.title, titleKo: u.titleKo,
      done: !!(p && p.done), score: p ? (p.score || 0) : 0, total: u.questions.length,
      answered: answeredCount(p), at: p ? (p.at || '') : ''
    };
  }
  function hwRecommend() {
    var all = [];
    BOOKS.forEach(function (b) { bookUnitsInOrder(b.id).forEach(function (u) { all.push(u); }); });
    var done = 0, first = null;
    all.forEach(function (u) {
      var p = state.units[u.id];
      if (p && p.done) done++; else if (!first) first = u;
    });
    return { allDone: !first, unit: first ? hwUnitInfo(first) : null, doneCount: done, totalCount: all.length };
  }
  function hwUnit(id) { var u = UNIT_BY[id]; return u ? hwUnitInfo(u) : null; }
  function hwOpenUnit(id) {
    var u = UNIT_BY[id]; if (!u) return false;
    stopSpeak();
    UI.book = u.book; UI.chapter = 0; UI.unit = id; UI.showKo = false;
    state.prefs.book = UI.book; saveState();
    try {
      if (typeof lv !== 'undefined' && lv) { lv.tab = 'usreading'; lv.unit = null; lv.step = 0; lv.review = null; }
      if (typeof S !== 'undefined' && S) { S.subj = 'eng'; try { if (typeof saveS === 'function') saveS(); } catch (e) { } }
      if (document.body) document.body.dataset.subj = 'eng';
      if (typeof MODE !== 'undefined' && MODE !== 'learn' && typeof window.setMode === 'function') window.setMode('learn');
      else if (typeof window.renderAll === 'function') window.renderAll();
    } catch (e) { }
    scrollTop();
    return true;
  }
  function notifyHwChanged() {
    try { if (typeof window.hwUsrChanged === 'function') window.hwUsrChanged(); } catch (e) { }
  }

  /* ───────────── 화면 상태 (메모리) ───────────── */
  var UI = {
    book: state.prefs.book || 'basic1',
    chapter: 0,
    unit: null,
    showKo: false,
    confirmRetry: false,
    rate: (state.prefs.rate === 0.85) ? 0.85 : 1
  };

  /* ───────────── 원어민 TTS (Web Speech API) ───────────── */
  var speakGen = 0;
  var speaking = false;
  function pickVoice() {
    try {
      var vs = window.speechSynthesis ? (window.speechSynthesis.getVoices() || []) : [];
      var en = vs.filter(function (v) { return /^en([-_]|$)/i.test(v.lang || ''); });
      var pref = /Samantha|Google US English|Microsoft (Aria|Jenny|Zira|Michelle)|Karen|Ava/i;
      return en.filter(function (v) { return /^en-US/i.test(v.lang || '') && pref.test(v.name || ''); })[0] ||
        en.filter(function (v) { return /^en-US/i.test(v.lang || ''); })[0] ||
        en.filter(function (v) { return /^en/i.test(v.lang || ''); })[0] || null;
    } catch (e) { return null; }
  }
  function stopSpeak() {
    speakGen++; speaking = false;
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { }
  }
  function ttsRate() { return UI.rate === 0.85 ? 0.85 : 1; }
  function rateLabel(r) { return (Number(r) === 0.85) ? '0.85x' : '1.0x'; }
  function speakText(text) {
    if (!text) return;
    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') {
      toastMsg('이 브라우저에서는 소리를 낼 수 없어요.'); return;
    }
    stopSpeak();
    try {
      var u = new window.SpeechSynthesisUtterance(String(text));
      u.lang = 'en-US'; u.rate = ttsRate(); u.pitch = 1;
      var v = pickVoice(); if (v) u.voice = v;
      speaking = true;
      u.onend = function () { speaking = false; };
      u.onerror = function () { speaking = false; };
      window.speechSynthesis.speak(u);
    } catch (e) { speaking = false; }
  }
  function splitSentences(text) {
    var safe = String(text || '').replace(/U\.S\./g, 'US\u0001');
    var m = safe.match(/[^.!?]+[.!?]+["'’”]?|[^.!?]+$/g) || [];
    return m.map(function (s) { return s.replace(/US\u0001/g, 'U.S.').trim(); }).filter(function (s) { return s.length; });
  }
  function speakPassage() {
    var u = UNIT_BY[UI.unit]; if (!u) return;
    var sents = splitSentences(u.passage);
    if (!sents.length) return;
    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') {
      toastMsg('이 브라우저에서는 소리를 낼 수 없어요.'); return;
    }
    stopSpeak();
    var gen = speakGen, i = 0;
    speaking = true;
    toastMsg('🔊 지문을 읽어줘요 (' + rateLabel(ttsRate()) + ')');
    function next() {
      if (gen !== speakGen || i >= sents.length) { if (gen === speakGen) speaking = false; return; }
      try {
        var ut = new window.SpeechSynthesisUtterance(sents[i]);
        ut.lang = 'en-US'; ut.rate = ttsRate(); ut.pitch = 1;
        var v = pickVoice(); if (v) ut.voice = v;
        ut.onend = function () { i++; next(); };
        ut.onerror = function () { i++; next(); };
        window.speechSynthesis.speak(ut);
      } catch (e) { speaking = false; }
    }
    next();
  }

  /* ───────────── 목록 화면 ───────────── */
  function statusBadge(u) {
    var p = progOf(u.id);
    if (!p) return '<span class="usr-cstat">시작 전</span>';
    if (p.done) {
      if (p.score === p.total) return '<span class="usr-cstat perfect">🏆 만점 ' + p.score + '/' + p.total + '</span>';
      return '<span class="usr-cstat ok">✅ 완료 ' + p.score + '/' + p.total + '</span>';
    }
    return '<span class="usr-cstat ing">푼 문제 ' + answeredCount(p) + '/' + p.total + '</span>';
  }
  function unitCard(u) {
    var ch = CHAPTER_BY[u.chapter] || { icon: '', ko: '' };
    var p = progOf(u.id);
    return '<button type="button" class="usr-card' + (p && p.done ? ' done' : '') + '" data-usr="unit" data-id="' + esc(u.id) + '" aria-label="UNIT ' + pad2(u.unitNo) + ' ' + esc(u.title) + ' 열기">' +
      '<span class="usr-card-top"><span class="usr-cnum">UNIT ' + pad2(u.unitNo) + '</span>' + statusBadge(u) + '</span>' +
      '<b class="usr-ctitle" lang="en">' + esc(u.title) + '</b>' +
      (u.subtitle ? '<span class="usr-csub" lang="en">' + esc(u.subtitle) + '</span>' : '') +
      '<span class="usr-ctitleko">' + esc(u.titleKo) + '</span>' +
      '<span class="usr-cmeta"><span class="usr-ctag">' + ch.icon + ' ' + esc(ch.ko) + '</span><span class="usr-clex">LEXILE ' + u.lexile + 'L</span></span>' +
      '</button>';
  }
  function bookSwitch() {
    return '<div class="usr-books" role="tablist" aria-label="교재 레벨 선택">' + BOOKS.map(function (b) {
      var total = unitsOfBook(b.id).length;
      var done = doneCount(b.id);
      var pct = total ? Math.round(done / total * 100) : 0;
      var on = UI.book === b.id;
      return '<button type="button" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" class="usr-book' + (on ? ' on' : '') + '" data-usr="book" data-id="' + esc(b.id) + '">' +
        '<span class="usr-book-head"><b>' + esc(b.name) + '</b><span class="usr-lex">LEXILE ' + esc(b.lexileLabel) + '</span></span>' +
        '<span class="usr-book-tag">' + esc(b.tagline || '') + '</span>' +
        '<span class="usr-book-meta"><span>완료 ' + done + ' / ' + total + '유닛</span><span>' + b.edition + '</span></span>' +
        '<span class="usr-bbar"><i style="width:' + pct + '%"></i></span>' +
        '</button>';
    }).join('') + '</div>';
  }
  function chapterChips() {
    var arr = unitsOfBook(UI.book);
    var chips = '<button type="button" class="usr-ch' + (UI.chapter === 0 ? ' on' : '') + '" data-usr="chapter" data-no="0">전체 <span>' + arr.length + '</span></button>';
    CHAPTERS.forEach(function (c) {
      var n = arr.filter(function (u) { return u.chapter === c.no; }).length;
      chips += '<button type="button" class="usr-ch' + (UI.chapter === c.no ? ' on' : '') + '" data-usr="chapter" data-no="' + c.no + '">' + c.icon + ' ' + esc(c.ko) + ' <span>' + n + '</span></button>';
    });
    return '<div class="usr-chapters" role="group" aria-label="챕터 필터">' + chips + '</div>';
  }
  function groupList() {
    var arr = unitsOfBook(UI.book).filter(function (u) { return UI.chapter === 0 || u.chapter === UI.chapter; });
    var html = '';
    CHAPTERS.forEach(function (c) {
      var list = arr.filter(function (u) { return u.chapter === c.no; });
      if (!list.length) return;
      html += '<section class="usr-chsec" aria-label="' + esc(c.en) + '">' +
        '<div class="usr-chhead"><span class="usr-chic">' + c.icon + '</span><div><b>' + esc(c.ko) + '</b><small lang="en">' + esc(c.en) + '</small></div><span class="usr-chn">' + list.length + '유닛</span></div>';
      if (UI.book === 'basic1') {
        // Basic 1은 주제(Theme)별로 2유닛씩 묶어 교재 목차처럼 보여 줍니다.
        var i = 0;
        while (i < list.length) {
          var th = list[i].theme;
          var grp = [];
          while (i < list.length && list[i].theme === th) { grp.push(list[i]); i++; }
          html += '<div class="usr-themegrp"><div class="usr-themeh"><span>Theme</span> <b lang="en">' + esc(th) + '</b>' + (grp[0].themeKo ? ' <em>' + esc(grp[0].themeKo) + '</em>' : '') + '</div>' +
            '<div class="usr-grid">' + grp.map(unitCard).join('') + '</div></div>';
        }
      } else {
        html += '<div class="usr-grid">' + list.map(unitCard).join('') + '</div>';
      }
      html += '</section>';
    });
    return html || '<div class="usr-empty">이 챕터에는 아직 유닛이 없어요.</div>';
  }
  function noticeHtml() {
    return '<p class="usr-notice">' + esc(D.meta && D.meta.notice ? D.meta.notice : '목차 주제·난이도(630L/830L)를 참고해 자체 제작한 학습 자료입니다. 원서 본문은 포함하지 않습니다.') + '</p>';
  }
  function listView() {
    var b = BOOK_BY[UI.book] || BOOKS[0];
    var t = quizTotals(UI.book);
    var total = unitsOfBook(UI.book).length;
    var pct = total ? Math.round(t.done / total * 100) : 0;
    var statLine = t.answered
      ? ('퀴즈 정답 <b>' + t.correct + '</b> / ' + t.answered + '문항')
      : '아직 시작 전';
    return '<div class="usr-top">' +
        '<div class="usr-hero">' +
          '<span class="usr-kicker">AMERICAN SCHOOL TEXTBOOK READING · 자체 제작</span>' +
          '<h1>🇺🇸 미국교과서 리딩 <small>Basic 1 · Core 1</small></h1>' +
          '<p>미국 교과서 목차의 주제를 따라 <b>사회·역사·지리</b>, <b>과학</b>, <b>수학·언어·예술·음악</b>을 읽어요. 모든 지문·어휘·퀴즈는 난이도에 맞춰 새로 쓴 자체 제작 자료예요.</p>' +
          '<div class="usr-herostats"><span>📚 총 57유닛</span><span>📝 자체 지문 57편</span><span>🔤 핵심 단어 285개</span><span>✅ 독해 퀴즈 171문항</span></div>' +
        '</div>' +
        bookSwitch() +
        chapterChips() +
        '<div class="usr-progress" aria-label="현재 교재 진행도">' +
          '<div class="usr-progress-head"><b>' + esc(b.name) + ' 진행도</b><span>🏆 완료 <b>' + t.done + '</b> / ' + total + '유닛 · ' + statLine + '</span></div>' +
          '<div class="usr-pbar"><i style="width:' + pct + '%"></i></div>' +
        '</div>' +
      '</div>' +
      groupList() +
      noticeHtml();
  }

  /* ───────────── 유닛 상세 화면 ───────────── */
  function vocabSection(u) {
    return '<section class="usr-step" id="usrStep1" aria-label="STEP 1 핵심 영단어">' +
      '<div class="usr-sh"><span class="usr-sn">STEP 1</span><h2>🔤 핵심 영단어</h2><span class="usr-hint">카드를 누르면 영어 발음이 나와요</span></div>' +
      '<div class="usr-vocab">' + u.vocab.map(function (v) {
        return '<button type="button" class="usr-vcard" data-usr="say" data-w="' + esc(v.w) + '" aria-label="' + esc(v.w) + ' 영어 발음 듣기">' +
          '<span class="usr-vtop"><b class="usr-vw" lang="en">' + esc(v.w) + '</b><span class="usr-vpos">' + esc(v.pos) + '</span><span class="usr-play" aria-hidden="true">🔊</span></span>' +
          '<span class="usr-vko">' + esc(v.ko) + '</span>' +
          '<span class="usr-vex" lang="en">' + esc(v.ex) + '</span>' +
          '</button>';
      }).join('') + '</div></section>';
  }
  function passageSection(u) {
    var rateBtns = [0.85, 1].map(function (r) {
      return '<button type="button" class="usr-ratebtn' + (UI.rate === r ? ' on' : '') + '" data-usr="rate" data-rate="' + r + '" aria-pressed="' + (UI.rate === r ? 'true' : 'false') + '">' + rateLabel(r) + '</button>';
    }).join('');
    return '<section class="usr-step" id="usrStep2" aria-label="STEP 2 영어 지문 읽기">' +
      '<div class="usr-sh"><span class="usr-sn">STEP 2</span><h2>📖 영어 지문 읽기</h2><span class="usr-hint" lang="en">LEXILE ' + u.lexile + 'L</span></div>' +
      '<div class="usr-readbar">' +
        '<button type="button" class="usr-btn primary" data-usr="read">🔊 전체 읽어주기</button>' +
        '<button type="button" class="usr-btn ghost" data-usr="stop">⏹ 멈추기</button>' +
        '<div class="usr-rate" role="group" aria-label="읽기 속도"><span class="usr-ratelabel">속도</span>' + rateBtns + '</div>' +
        '<button type="button" class="usr-btn ghost usr-kobtn' + (UI.showKo ? ' on' : '') + '" data-usr="ko" aria-pressed="' + (UI.showKo ? 'true' : 'false') + '">' + (UI.showKo ? '🙈 한글 해석 숨기기' : '📄 한글 해석 보기') + '</button>' +
      '</div>' +
      '<div class="usr-passage" lang="en"><p>' + esc(u.passage) + '</p></div>' +
      (UI.showKo ? '<div class="usr-ko" lang="ko"><div class="usr-kohead">한글 해석</div><p>' + esc(u.passageKo) + '</p></div>' : '') +
      '</section>';
  }
  function quizSection(u) {
    var p = progOf(u.id);
    var answers = p ? p.answers : u.questions.map(function () { return null; });
    var answered = answers.filter(function (a) { return a != null; }).length;
    var allDone = answered >= u.questions.length && u.questions.length > 0;
    var qs = u.questions.map(function (q, qi) {
      var picked = answers[qi];
      var isAnswered = picked != null;
      var ok = isAnswered && picked === q.ans;
      var choices = q.choices.map(function (c, ci) {
        var cls = 'usr-choice';
        var mark = '';
        if (isAnswered) {
          if (ci === q.ans) { cls += ' correct'; mark = '✅'; }
          else if (ci === picked) { cls += ' wrong'; mark = '❌'; }
          else { cls += ' dim'; }
        }
        return '<button type="button" class="' + cls + '" data-usr="pick" data-q="' + qi + '" data-c="' + ci + '"' + (isAnswered ? ' disabled' : '') + '>' +
          '<span class="usr-cl">' + letter(ci) + '</span><span class="usr-ct">' + esc(c) + '</span><span class="usr-cmark" aria-hidden="true">' + mark + '</span></button>';
      }).join('');
      return '<div class="usr-q' + (isAnswered ? (ok ? ' ok' : ' no') : '') + '" data-qi="' + qi + '">' +
        '<div class="usr-qq"><span class="usr-qn">Q' + (qi + 1) + '</span><span>' + esc(q.q) + '</span></div>' +
        '<div class="usr-choices">' + choices + '</div>' +
        (isAnswered ? '<div class="usr-exp ' + (ok ? 'ok' : 'no') + '"><b>' + (ok ? '정답이에요! ✅' : '아쉬워요! 정답은 ' + letter(q.ans) + ' — ' + esc(q.choices[q.ans]) + ' ❌') + '</b> ' + esc(q.explain) + '</div>' : '') +
        '</div>';
    }).join('');
    var score = p ? p.score : 0;
    var doneBanner = '';
    if (allDone) {
      var perfect = score === u.questions.length;
      doneBanner = '<div class="usr-done' + (perfect ? ' perfect' : '') + '" role="status">' +
        '<span class="usr-done-ic" aria-hidden="true">🎉</span>' +
        '<div class="usr-done-tx"><b>완료!</b> <span>' + score + ' / ' + u.questions.length + '문항 정답' + (perfect ? ' · 만점이에요! 🏆' : ' — 해설을 읽고 다시 풀어 보세요.') + '</span></div>' +
        '<button type="button" class="usr-btn ghost" data-usr="retry">🔄 다시 풀기</button>' +
        '</div>';
      /* 🛡️ 오클릭 방지: "다시 풀기"는 바로 지우지 않고 [계속 보기] / [다시 풀기]를 먼저 묻는다 */
      if (UI.confirmRetry) {
        doneBanner += '<div class="usr-retryask" role="alertdialog" aria-label="다시 풀기 확인">' +
          '<span class="usr-retryask-ic" aria-hidden="true">🛡️</span>' +
          '<span class="usr-retryask-tx"><b>퀴즈를 처음부터 다시 풀까요?</b> 지금까지 맞힌 답이 사라져요.</span>' +
          '<span class="usr-retryask-btns">' +
            '<button type="button" class="usr-btn primary" data-usr="retryno">계속 보기</button>' +
            '<button type="button" class="usr-btn greedy" data-usr="retryyes">🔄 다시 풀기</button>' +
          '</span></div>';
      }
    }
    return '<section class="usr-step" id="usrStep3" aria-label="STEP 3 독해 퀴즈">' +
      '<div class="usr-sh"><span class="usr-sn">STEP 3</span><h2>✏️ 독해 퀴즈</h2><span class="usr-hint">' + answered + ' / ' + u.questions.length + ' 문항 풀었어요</span></div>' +
      '<div class="usr-qs">' + qs + '</div>' + doneBanner +
      '</section>';
  }
  function unitView() {
    var u = UNIT_BY[UI.unit];
    if (!u) { UI.unit = null; return listView(); }
    var b = BOOK_BY[u.book], ch = CHAPTER_BY[u.chapter] || {};
    var p = progOf(u.id);
    var nb = unitNeighbors(u);
    var badge = p && p.done ? (p.score === p.total ? '🏆 만점 ' + p.score + '/' + p.total : '✅ 완료 ' + p.score + '/' + p.total) : '';
    return '<div class="usr-detail">' +
      '<div class="usr-dbar">' +
        '<button type="button" class="usr-back" data-usr="back">← 유닛 목록</button>' +
        '<span class="usr-crumb">' + esc(b.name) + ' · UNIT ' + pad2(u.unitNo) + ' · ' + (ch.icon || '') + ' ' + esc(ch.ko || '') + '</span>' +
      '</div>' +
      '<header class="usr-dhead">' +
        '<div class="usr-dkicker"><span class="usr-dpill">' + esc(b.name) + '</span><span class="usr-dpill">UNIT ' + pad2(u.unitNo) + '</span><span class="usr-dpill lex">LEXILE ' + u.lexile + 'L</span>' + (badge ? '<span class="usr-dpill ok">' + badge + '</span>' : '') + '</div>' +
        '<h1 lang="en">' + esc(u.title) + '</h1>' +
        (u.subtitle ? '<div class="usr-dsub" lang="en">' + esc(u.subtitle) + '</div>' : '') +
        '<div class="usr-dko">' + esc(u.titleKo) + '</div>' +
        (u.book === 'basic1' && u.theme ? '<div class="usr-theme"><span>Theme</span> <b lang="en">' + esc(u.theme) + '</b>' + (u.themeKo ? ' <em>' + esc(u.themeKo) + '</em>' : '') + '</div>' : '') +
      '</header>' +
      vocabSection(u) +
      passageSection(u) +
      quizSection(u) +
      '<div class="usr-unav">' +
        (nb.prev ? '<button type="button" class="usr-btn ghost" data-usr="unit" data-id="' + esc(nb.prev.id) + '">← UNIT ' + pad2(nb.prev.unitNo) + ' ' + esc(nb.prev.title) + '</button>' : '<span></span>') +
        (nb.next ? '<button type="button" class="usr-btn ghost" data-usr="unit" data-id="' + esc(nb.next.id) + '">UNIT ' + pad2(nb.next.unitNo) + ' ' + esc(nb.next.title) + ' →</button>' : '<span></span>') +
      '</div>' +
      noticeHtml() +
      '</div>';
  }

  /* ───────────── 공개 view / 새로고침 ───────────── */
  function view() {
    return '<div class="usr-wrap" id="usrWrap">' + (UI.unit ? unitView() : listView()) + '</div>';
  }
  function savePrefs() {
    state.prefs.book = UI.book;
    state.prefs.rate = UI.rate;
    saveState();
  }
  function refresh() {
    try {
      if (document.body.dataset.mode === 'learn' && typeof window.renderLearn === 'function' &&
        typeof lv !== 'undefined' && lv.tab === 'usreading') window.renderLearn();
    } catch (e) { }
  }
  function openUsr() {
    stopSpeak();
    try {
      if (typeof lv !== 'undefined' && lv) { lv.tab = 'usreading'; lv.unit = null; lv.step = 0; lv.review = null; }
      if (typeof MODE !== 'undefined' && MODE !== 'learn' && typeof window.setMode === 'function') {
        window.setMode('learn');
      } else if (typeof window.renderAll === 'function') {
        window.renderAll();
      }
    } catch (e) { }
    scrollTop();
  }

  /* ───────────── 퀴즈 채점 ───────────── */
  function pickAnswer(qi, ci) {
    var u = UNIT_BY[UI.unit]; if (!u) return;
    if (!(qi >= 0 && qi < u.questions.length)) return;
    if (!(ci >= 0 && ci < 4)) return;
    var p = state.units[u.id];
    if (!p) {
      p = state.units[u.id] = { answers: u.questions.map(function () { return null; }), score: 0, total: u.questions.length, done: false, at: '' };
    }
    if (p.answers[qi] != null) return;
    p.answers[qi] = ci;
    var score = 0, answered = 0;
    p.answers.forEach(function (a, i) {
      if (a != null) { answered++; if (a === u.questions[i].ans) score++; }
    });
    p.score = score;
    p.total = u.questions.length;
    var wasDone = p.done;
    if (answered >= u.questions.length) {
      p.done = true; p.at = new Date().toISOString();
    }
    saveState();
    notifyHwChanged();
    var ok = ci === u.questions[qi].ans;
    dingSnd(ok);
    refresh();
    if (!wasDone && p.done) {
      var perfect = score === u.questions.length;
      toastMsg(perfect ? '🎉 완료! ' + score + '/' + p.total + ' 만점이에요!' : '🎉 완료! ' + score + '/' + p.total + ' 정답 — 해설을 읽어 보세요.');
    }
    /* 채점 직후 그 문제가 보이도록 위치 유지 */
    try {
      var el = document.querySelector('.usr-q[data-qi="' + qi + '"]');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (e) { }
  }
  function retryUnit() {
    var u = UNIT_BY[UI.unit]; if (!u) return;
    delete state.units[u.id];
    saveState();
    notifyHwChanged();
    refresh();
    toastMsg('퀴즈를 처음부터 다시 풀어요.');
    try {
      var el = document.getElementById('usrStep3');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) { }
  }

  /* ───────────── 클릭 동작 ───────────── */
  function onClick(e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-usr]') : null;
    if (!t) return;
    var act = t.getAttribute('data-usr') || '';
    if (act === 'open') { e.preventDefault(); openUsr(); return; }
    if (act === 'book') {
      var bid = t.getAttribute('data-id');
      if (!BOOK_BY[bid] || UI.book === bid) return;
      UI.book = bid; UI.chapter = 0; UI.unit = null; UI.showKo = false; UI.confirmRetry = false;
      stopSpeak(); savePrefs(); refresh(); scrollTop(); return;
    }
    if (act === 'chapter') {
      UI.chapter = +t.getAttribute('data-no') || 0;
      stopSpeak(); refresh(); return;
    }
    if (act === 'unit') {
      var uid = t.getAttribute('data-id');
      if (!UNIT_BY[uid]) return;
      UI.unit = uid; UI.showKo = false; UI.confirmRetry = false;
      stopSpeak(); refresh(); scrollTop(); return;
    }
    if (act === 'back') {
      UI.unit = null; UI.confirmRetry = false; stopSpeak(); refresh(); scrollTop(); return;
    }
    if (act === 'ko') {
      UI.showKo = !UI.showKo; refresh(); return;
    }
    if (act === 'rate') {
      var r = Number(t.getAttribute('data-rate'));
      UI.rate = (r === 0.85) ? 0.85 : 1;
      stopSpeak(); savePrefs(); refresh();
      toastMsg('읽기 속도를 ' + rateLabel(UI.rate) + '로 바꿨어요.');
      return;
    }
    if (act === 'read') { e.preventDefault(); speakPassage(); return; }
    if (act === 'stop') { e.preventDefault(); stopSpeak(); toastMsg('읽어주기를 멈췄어요.'); return; }
    if (act === 'say') { e.preventDefault(); speakText(t.getAttribute('data-w')); return; }
    if (act === 'pick') {
      e.preventDefault();
      pickAnswer(Number(t.getAttribute('data-q')), Number(t.getAttribute('data-c')));
      return;
    }
    if (act === 'retry') { e.preventDefault(); UI.confirmRetry = true; refresh(); return; }
    if (act === 'retryno') { e.preventDefault(); UI.confirmRetry = false; refresh(); return; }
    if (act === 'retryyes') { e.preventDefault(); UI.confirmRetry = false; retryUnit(); return; }
  }

  /* ───────────── 홈 진입 카드 · 공개 API ───────────── */
  function homeCard() {
    var b = UI.book || 'basic1';
    var done = doneCount(b);
    var total = unitsOfBook(b).length;
    var rec = hwRecommend();
    return '<button type="button" class="usr-entry" data-usr="open" aria-label="미국교과서 리딩 (Basic 1 · Core 1) 열기">' +
      '<span class="usr-entry-ic" aria-hidden="true">🇺🇸</span>' +
      '<span class="usr-entry-tx"><b>미국교과서 리딩 <small>(Basic 1 · Core 1)</small></b>' +
        '<small>키출판사 미국교과서 목차 주제·난이도(630L / 830L)에 맞춰 새로 쓴 자체 제작 지문 · 핵심 단어 · 독해 퀴즈 · 총 57유닛</small>' +
        (rec.unit ? '<small class="usr-entry-rec">📌 오늘의 추천: 미국교과서 리딩 ' + esc(rec.unit.bookName) + ' ' + esc(rec.unit.unitNoLabel) + ' · ' + esc(rec.unit.title) + '</small>'
          : '<small class="usr-entry-rec">🎉 미국교과서 리딩 57유닛을 모두 완료했어요!</small>') + '</span>' +
      '<span class="usr-entry-meta">' + esc(BOOK_BY[b] ? BOOK_BY[b].name : 'Basic 1') + ' 완료 ' + done + '/' + total + '<em>들어가기 →</em></span>' +
      '</button>';
  }

  function afterRender() {
    /* 화면이 다시 그려졌을 때 특별히 할 일은 없지만, 훅을 열어 둡니다. */
  }
  function leaveCheck() { if (speaking) stopSpeak(); }

  window.USR = {
    view: view,
    homeCard: homeCard,
    open: openUsr,
    afterRender: afterRender,
    leaveCheck: leaveCheck,
    stop: stopSpeak,
    _ui: function () { return UI; },
    _state: function () { return state; },
    _key: PKEY,
    _units: UNITS,
    hw: { recommend: hwRecommend, unit: hwUnit, openUnit: hwOpenUnit }
  };

  document.addEventListener('click', onClick);

  /* 모듈 로드 직후: 이미 그려진 '지용이 학습' 홈에 진입 카드를 끼워 넣는다 (toefl-junior.js와 같은 방식) */
  try {
    if (document.body.dataset.mode === 'learn' && typeof window.renderLearn === 'function' &&
      (typeof lv === 'undefined' || (!lv.unit && !lv.review && lv.tab === 'learn'))) {
      window.renderLearn();
    }
  } catch (e) { }
  /* 모듈 로드 직후: 오늘의 숙제 카운터(0/7)·홈 카드·열려 있는 숙제 모달에 미국교과서 리딩 1유닛을 반영 */
  try { if (typeof window.updateHwBadges === 'function') window.updateHwBadges(); } catch (e) { }
  try {
    if (typeof MODE !== 'undefined' && MODE === 'hw' && typeof window.renderHw === 'function') window.renderHw();
    var _hm = document.getElementById('hwModal');
    if (_hm && _hm.classList.contains('show')) {
      var _hb = document.getElementById('hwBox');
      if (_hb && typeof window.hwModalHtml === 'function') _hb.innerHTML = window.hwModalHtml();
    }
  } catch (e) { }
})();

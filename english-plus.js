/* ═══════════════════════════════════════════════════════════════════
 * Every Studytime · 🚀 English Plus (기초 문법 · 영어책 읽기 · 영어 동영상)
 *  - 데이터: english-plus-data.js (window.ENGLISH_PLUS_DATA)
 *  - 스타일: english-plus.css (ep- 접두사)
 *  - 학습 탭의 '영어 기초' 칩(lv.tab === 'engplus')과 영어 홈 허브에서 열립니다.
 *  - 진행도는 localStorage 'jiyong.engplus.v1' 에 저장합니다.
 * ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var D = window.ENGLISH_PLUS_DATA;
  if (!D) { console.warn('[EP] ENGLISH_PLUS_DATA 가 없어요.'); return; }

  var EPKEY = 'jiyong.engplus.v1';
  var TRACKS = D.grammar || [];
  var BOOKS = D.reading || [];
  var VIDEOS = D.videos || [];
  var VCATS = D.videoCats || [];
  var TRACK_BY = {}, BOOK_BY = {}, VIDEO_BY = {};
  TRACKS.forEach(function (t) { TRACK_BY[t.id] = t; });
  BOOKS.forEach(function (b) { BOOK_BY[b.id] = b; });
  VIDEOS.forEach(function (v) { VIDEO_BY[v.id] = v; });

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function $(sel) { return document.querySelector(sel); }
  function toastMsg(m) { try { if (typeof window.toast === 'function') window.toast(m); } catch (e) { } }
  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toLowerCase(); }
  function normSent(s) { return norm(s).replace(/\s+([.,?!])/g, '$1'); }
  function hashStr(s) {
    var h = 2166136261; s = String(s);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rnd) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1)); var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }
  function todayKey() {
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  /* ───────────── 저장 상태 ───────────── */
  function blankState() { return { v: 1, grammar: {}, reading: {}, videoViewed: {} }; }
  function loadState() {
    var s = blankState();
    try {
      var raw = localStorage.getItem(EPKEY); if (!raw) return s;
      var d = JSON.parse(raw); if (!d || typeof d !== 'object') return s;
      s.grammar = (d.grammar && typeof d.grammar === 'object') ? d.grammar : {};
      s.reading = (d.reading && typeof d.reading === 'object') ? d.reading : {};
      s.videoViewed = (d.videoViewed && typeof d.videoViewed === 'object') ? d.videoViewed : {};
    } catch (e) { return s; }
    return s;
  }
  var state = loadState();
  function saveState() { try { localStorage.setItem(EPKEY, JSON.stringify(state)); } catch (e) { } }

  function gprog(id) {
    var g = state.grammar[id];
    if (!g || typeof g !== 'object') g = state.grammar[id] = { idx: 0, ans: {}, miss: {} };
    if (!g.ans || typeof g.ans !== 'object') g.ans = {};
    if (!g.miss || typeof g.miss !== 'object') g.miss = {};
    if (!(g.idx >= 0)) g.idx = 0;
    return g;
  }
  function rprog(id) {
    var r = state.reading[id];
    if (!r || typeof r !== 'object') r = state.reading[id] = { read: false, at: '', quiz: {} };
    if (!r.quiz || typeof r.quiz !== 'object') r.quiz = {};
    return r;
  }
  function gStats(t) {
    var g = state.grammar[t.id] || {}, ans = g.ans || {};
    var correct = 0, done = 0, first = 0;
    t.questions.forEach(function (q, i) {
      if (ans[i]) done++;
      if (ans[i] && ans[i].ok) { correct++; if (!(g.miss && g.miss[i])) first++; }
    });
    var total = t.questions.length;
    return { correct: correct, done: done, first: first, total: total, complete: correct >= total, started: done > 0 };
  }
  function grammarDoneCount() {
    var n = 0; TRACKS.forEach(function (t) { if (gStats(t).complete) n++; }); return n;
  }
  function bookDoneCount() { var n = 0; BOOKS.forEach(function (b) { if (state.reading[b.id] && state.reading[b.id].read) n++; }); return n; }

  /* ───────────── 화면 상태(메모리) ───────────── */
  var UI = { sec: 'home', track: null, qkey: '', order: [], shuf: [], book: null, showKo: false, videoCat: 'all', openVideo: '' };

  /* ───────────── 원어민 TTS ───────────── */
  var speakGen = 0;
  function pickVoice() {
    try {
      var vs = window.speechSynthesis ? (window.speechSynthesis.getVoices() || []) : [];
      var en = vs.filter(function (v) { return /^en([-_]|$)/i.test(v.lang || ''); });
      var pref = /Samantha|Google US English|Microsoft (Aria|Jenny|Zira|Michelle)|Karen/i;
      return en.filter(function (v) { return /^en-US/i.test(v.lang || '') && pref.test(v.name || ''); })[0] ||
        en.filter(function (v) { return /^en-US/i.test(v.lang || ''); })[0] ||
        en.filter(function (v) { return /^en/i.test(v.lang || ''); })[0] || null;
    } catch (e) { return null; }
  }
  function stopSpeak() {
    speakGen++;
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { }
  }
  function speak(text, slow) {
    if (!text) return;
    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') { toastMsg('이 브라우저에서는 소리를 낼 수 없어요.'); return; }
    stopSpeak();
    try {
      var u = new window.SpeechSynthesisUtterance(String(text));
      u.lang = 'en-US'; u.rate = slow ? 0.72 : 0.95; u.pitch = 1;
      var v = pickVoice(); if (v) u.voice = v;
      window.speechSynthesis.speak(u);
    } catch (e) { }
  }
  function speakSeq(texts, slow) {
    if (!texts || !texts.length) return;
    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') { toastMsg('이 브라우저에서는 소리를 낼 수 없어요.'); return; }
    stopSpeak();
    var gen = speakGen, i = 0;
    function next() {
      if (gen !== speakGen || i >= texts.length) return;
      try {
        var u = new window.SpeechSynthesisUtterance(String(texts[i]));
        u.lang = 'en-US'; u.rate = slow ? 0.72 : 0.95; u.pitch = 1;
        var v = pickVoice(); if (v) u.voice = v;
        u.onend = function () { i++; next(); };
        u.onerror = function () { i++; next(); };
        window.speechSynthesis.speak(u);
      } catch (e) { }
    }
    next();
  }
  function sayBtn(text, slow, label) {
    return '<button type="button" class="ep-say' + (slow ? ' slow' : '') + '" data-act="ep-say" data-t="' + esc(text) + '"' + (slow ? ' data-slow="1"' : '') +
      ' aria-label="' + esc(label || (slow ? '느리게 듣기' : '듣기')) + '">' + (slow ? '🐢 느리게' : '🔊 듣기') + '</button>';
  }

  /* ═══════════════ 허브 (영어 홈 · 기초 탭 공용) ═══════════════ */
  function hubInner(showAll) {
    var gDone = grammarDoneCount(), rDone = bookDoneCount();
    var vInfo = null; try { vInfo = (window.SV && SV.todaysInfo) ? SV.todaysInfo() : null; } catch (e) { }
    var vocabMeta = vInfo ? ('Day ' + vInfo.day + ' · ' + vInfo.status) : '오늘의 20단어';
    var tiles =
      '<button type="button" class="ep-tile tv" data-act="ep-sparta">' +
        '<span class="ep-tile-ic">✍️</span>' +
        '<span class="ep-tile-k">SPARTA VOCAB</span>' +
        '<b class="ep-tile-t">스파르타 영단어 <em>영어로 쓰기 집중</em></b>' +
        '<span class="ep-tile-d">뜻을 보고 영단어 철자를 직접 써요. 20문제 모두 철자 쓰기!</span>' +
        '<span class="ep-tile-m">' + esc(vocabMeta) + '</span>' +
      '</button>' +
      '<button type="button" class="ep-tile tg" data-act="ep-open" data-sec="grammar">' +
        '<span class="ep-tile-ic">🧩</span>' +
        '<span class="ep-tile-k">GRAMMAR</span>' +
        '<b class="ep-tile-t">기초 문법 &amp; 문장 만들기</b>' +
        '<span class="ep-tile-d">단어 카드를 탭해 문장을 조립하고, 빈칸 문법을 채워요. 7개 트랙!</span>' +
        '<span class="ep-tile-m">7트랙 중 <b>' + gDone + '</b>개 완료</span>' +
      '</button>' +
      '<button type="button" class="ep-tile tr" data-act="ep-open" data-sec="reading">' +
        '<span class="ep-tile-ic">📖</span>' +
        '<span class="ep-tile-k">READING</span>' +
        '<b class="ep-tile-t">영어책 읽기</b>' +
        '<span class="ep-tile-d">A1~A2 짧은 영어 이야기 8권. 원어민 읽어주기와 퀴즈!</span>' +
        '<span class="ep-tile-m">8권 중 <b>' + rDone + '</b>권 읽음</span>' +
      '</button>' +
      '<button type="button" class="ep-tile tp" data-act="ep-open" data-sec="video">' +
        '<span class="ep-tile-ic">📺</span>' +
        '<span class="ep-tile-k">VIDEO</span>' +
        '<b class="ep-tile-t">영어 동영상</b>' +
        '<span class="ep-tile-d">기초 회화 · 영어 동화 · 기초 문법 · 파닉스, 직접 고른 영상!</span>' +
        '<span class="ep-tile-m">' + VIDEOS.length + '개 영상</span>' +
      '</button>';
    return '<div class="ep-hub-head">' +
        '<div class="ep-hub-tt"><span class="ep-kicker">ENGLISH PLUS</span>' +
          '<h2>🚀 영어 기초를 한눈에 — 쓰기 · 문법 · 읽기 · 영상</h2>' +
          '<p>단어를 직접 쓰고, 문장을 조립하고, 짧은 영어책과 영상으로 귀와 눈을 함께 열어요.</p></div>' +
        (showAll ? '<button type="button" class="ep-hub-all" data-act="ep-open" data-sec="home">전체 보기 →</button>' : '') +
      '</div>' +
      '<div class="ep-tiles">' + tiles + '</div>';
  }
  function homeHub() {
    try { if (typeof S === 'undefined' || !S || S.subj !== 'eng') return ''; } catch (e) { return ''; }
    return '<section class="ep-hub" aria-label="English Plus 영어 기초 허브">' + hubInner(true) + '</section>';
  }

  function secTabs(sec) {
    var items = [
      ['grammar', '🧩 기초 문법'], ['reading', '📖 영어책 읽기'], ['video', '📺 영어 동영상']
    ];
    return '<div class="ep-sectabs">' +
      '<button type="button" class="ep-secbtn home" data-act="ep-open" data-sec="home">🏠 <span>영어 기초 전체</span></button>' +
      items.map(function (it) {
        return '<button type="button" class="ep-secbtn' + (sec === it[0] ? ' on' : '') + '" data-act="ep-open" data-sec="' + it[0] + '">' + it[1] + '</button>';
      }).join('') +
      '<button type="button" class="ep-secbtn sv" data-act="ep-sparta">✍️ <span>스파르타 쓰기</span></button>' +
      '</div>';
  }

  /* ═══════════════ ① 기초 문법 ═══════════════ */
  function grammarHome() {
    var done = grammarDoneCount();
    var cards = TRACKS.map(function (t) {
      var st = gStats(t);
      var pct = Math.round(st.correct / st.total * 100);
      var badge = st.complete ? '<span class="ep-tbadge ok">🏆 완료</span>' : (st.started ? '<span class="ep-tbadge ing">공부 중 ' + st.correct + '/' + st.total + '</span>' : '<span class="ep-tbadge">시작 전</span>');
      return '<button type="button" class="ep-tcard' + (st.complete ? ' done' : '') + '" data-act="ep-gopen" data-id="' + t.id + '">' +
          '<span class="ep-tnum">' + t.n + '</span>' +
          '<span class="ep-tbody">' +
            '<span class="ep-ttop"><span class="ep-temoji">' + t.emoji + '</span><b>' + esc(t.title) + '</b>' + badge + '</span>' +
            '<span class="ep-tpoint">' + esc(t.point) + '</span>' +
            '<span class="ep-tbar"><i style="width:' + pct + '%"></i></span>' +
            '<span class="ep-tmeta">' + t.questions.length + '문항 · 단어 순서 조립 + 빈칸 · 맞힌 문제 ' + st.correct + '/' + st.total + '</span>' +
          '</span>' +
          '<span class="ep-tgo">›</span>' +
        '</button>';
    }).join('');
    return '<div class="ep-head">' +
        '<span class="ep-kicker">GRAMMAR · 문장 만들기</span>' +
        '<h1>🧩 기초 문법 &amp; 문장 만들기</h1>' +
        '<p>단어 카드를 탭해서 문장을 만들고, 빈칸에 알맞은 말을 골라요. 7개 트랙을 차례로 깨 보세요!</p>' +
        '<div class="ep-progrow"><span class="ep-progchip">🏆 완료 <b>' + done + ' / ' + TRACKS.length + '</b></span>' +
          '<div class="ep-bigbar"><i style="width:' + Math.round(done / TRACKS.length * 100) + '%"></i></div></div>' +
      '</div>' +
      '<div class="ep-tlist">' + cards + '</div>';
  }

  function makeShuffle(t, idx, q) {
    var r = rng(hashStr(t.id + ':' + idx));
    var arr = shuffle(q.tokens.slice(), r);
    var tries = 0;
    while (normSent(arr.join(' ')) === normSent(q.answer) && tries++ < 4) shuffle(arr, r);
    if (normSent(arr.join(' ')) === normSent(q.answer)) arr = arr.slice(1).concat(arr.slice(0, 1));
    return arr;
  }

  function trackView() {
    var t = TRACK_BY[UI.track]; if (!t) { UI.track = null; return grammarHome(); }
    var g = gprog(t.id), n = t.questions.length, idx = Math.min(g.idx, n);
    var head = '<div class="ep-backrow"><button type="button" class="ep-back" data-act="ep-glist">← 기초 문법 목록</button>' +
      '<span class="ep-trackchip">' + t.emoji + ' ' + t.n + '. ' + esc(t.title) + '</span></div>';
    if (idx >= n) return head + trackResultHtml(t);

    var q = t.questions[idx], a = g.ans[idx];
    var dots = '';
    for (var i = 0; i < n; i++) {
      var cls = 'ep-dot';
      if (g.ans[i] && g.ans[i].ok) cls += ' ok';
      else if (g.ans[i]) cls += ' bad';
      if (i === idx) cls += ' on';
      dots += '<i class="' + cls + '"></i>';
    }
    var pct = Math.round((idx + (a && a.ok ? 1 : 0)) / n * 100);
    var sentence = q.type === 'order' ? q.answer : q.text.replace('___', q.ans);

    var body = '';
    if (q.type === 'order') {
      var key = t.id + ':' + idx;
      if (UI.qkey !== key) { UI.qkey = key; UI.shuf = makeShuffle(t, idx, q); UI.order = []; }
      var built = UI.order.map(function (ti, k) {
        return '<span class="ep-chip built">' + esc(UI.shuf[ti]) + '</span>';
      }).join('');
      var pool = UI.shuf.map(function (tok, ti) {
        var used = UI.order.indexOf(ti) >= 0;
        return '<button type="button" class="ep-chip tok' + (used ? ' used' : '') + '" data-act="ep-gtok" data-i="' + ti + '"' + (used || a ? ' disabled' : '') + '>' + esc(tok) + '</button>';
      }).join('');
      body =
        '<div class="ep-qtype">🧩 단어 카드를 순서대로 탭해서 문장을 만들어요</div>' +
        '<div class="ep-qko">' + esc(q.ko) + '</div>' +
        '<div class="ep-built' + (a ? (a.ok ? ' ok' : ' bad') : '') + '" id="epBuilt">' +
          (built || '<span class="ep-placeholder">아래 단어 카드를 눌러 여기에 문장을 만드세요</span>') +
        '</div>' +
        (a ? '' :
          '<div class="ep-buildtools">' +
            '<button type="button" class="ep-tool" data-act="ep-gundo"' + (UI.order.length ? '' : ' disabled') + '>↩ 되돌리기</button>' +
            '<button type="button" class="ep-tool" data-act="ep-gclear"' + (UI.order.length ? '' : ' disabled') + '>🗑 비우기</button>' +
          '</div>') +
        '<div class="ep-pool" aria-label="단어 카드">' + pool + '</div>' +
        (a ? '' : '<div class="ep-actrow"><button type="button" class="ep-btn primary big" data-act="ep-gcheck">확인 ✓</button></div>');
    } else {
      var filled = a ? esc(q.ans) : '___';
      var opts = q.choices.map(function (c) {
        var cls = 'ep-opt';
        if (a) {
          if (norm(c) === norm(q.ans)) cls += ' ok';
          else if (norm(c) === norm(a.val)) cls += ' bad';
          else cls += ' dim';
        }
        return '<button type="button" class="' + cls + '" data-act="ep-gblank" data-v="' + esc(c) + '"' + (a ? ' disabled' : '') + '>' + esc(c) + '</button>';
      }).join('');
      var parts = q.text.split('___');
      var sentHtml = esc(parts[0]) + '<span class="ep-blankslot' + (a ? (a.ok ? ' ok' : ' bad') : '') + '">' + filled + '</span>' + esc(parts[1] || '');
      body =
        '<div class="ep-qtype">✏️ 빈칸에 알맞은 말을 골라요</div>' +
        '<div class="ep-qko">' + esc(q.ko) + '</div>' +
        '<div class="ep-sent">' + sentHtml + '</div>' +
        '<div class="ep-opts">' + opts + '</div>';
    }

    var fb = '';
    if (a) {
      if (a.ok) {
        fb = '<div class="ep-fb ok"><b>✅ 정답!</b> <span>' + esc(sentence) + '</span>' +
          (q.type === 'blank' && q.why ? '<small>💡 ' + esc(q.why) + '</small>' : '') +
          '<div class="ep-fbtools">' + sayBtn(sentence, false, '문장 듣기') + sayBtn(sentence, true, '느리게 듣기') + '</div></div>' +
          '<div class="ep-actrow"><button type="button" class="ep-btn primary big" data-act="ep-gnext">' + (idx >= n - 1 ? '🎉 결과 보기 →' : '다음 문제 →') + '</button></div>';
      } else {
        fb = '<div class="ep-fb bad"><b>❌ 아쉬워요!</b> <span>정답은 <u>' + esc(sentence) + '</u></span>' +
          (q.type === 'blank' && q.why ? '<small>💡 ' + esc(q.why) + '</small>' : '') +
          '<div class="ep-fbtools">' + sayBtn(sentence, false, '정답 듣기') + sayBtn(sentence, true, '느리게 듣기') + '</div></div>' +
          '<div class="ep-actrow"><button type="button" class="ep-btn ghost" data-act="ep-gretry">🔄 다시 해보기</button>' +
            '<button type="button" class="ep-btn primary" data-act="ep-gnext">다음 문제 →</button></div>';
      }
    }

    return head +
      '<div class="ep-card">' +
        '<div class="ep-pointbox"><span class="ep-pointlb">💡 한 줄 문법 포인트</span><b>' + esc(t.point) + '</b>' +
          '<div class="ep-tips">' + t.tips.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div></div>' +
        '<div class="ep-qtop"><span class="ep-qnum">문제 <b>' + (idx + 1) + '</b> / ' + n + '</span>' +
          '<div class="ep-dots">' + dots + '</div></div>' +
        '<div class="ep-qbar"><i style="width:' + pct + '%"></i></div>' +
        body + fb +
      '</div>';
  }

  function trackResultHtml(t) {
    var st = gStats(t);
    var idxNext = TRACKS.indexOf(t) + 1; var next = TRACKS[idxNext];
    var wrongs = [];
    t.questions.forEach(function (q, i) { if (gprog(t.id).miss && gprog(t.id).miss[i]) wrongs.push(i); });
    return '<div class="ep-card ep-result">' +
        '<div class="ep-remoji">' + (st.complete ? '🏆' : '💪') + '</div>' +
        '<h2>' + (st.complete ? '트랙 완료!' : '조금만 더!') + '</h2>' +
        '<p>' + t.emoji + ' ' + esc(t.title) + '</p>' +
        '<div class="ep-rstats"><div><b>' + st.correct + ' / ' + st.total + '</b><span>맞힌 문제</span></div>' +
          '<div><b>' + st.first + ' / ' + st.total + '</b><span>한 번에 맞힘</span></div></div>' +
        '<div class="ep-ract">' +
          '<button type="button" class="ep-btn primary big" data-act="ep-grestart">🔄 이 트랙 다시 풀기</button>' +
          (next ? '<button type="button" class="ep-btn ghost" data-act="ep-gopen" data-id="' + next.id + '">다음 트랙: ' + esc(next.title) + ' →</button>' : '') +
          '<button type="button" class="ep-btn ghost" data-act="ep-glist">← 기초 문법 목록</button>' +
        '</div>' +
      '</div>';
  }

  function currentTrackQ() {
    var t = TRACK_BY[UI.track]; if (!t) return null;
    var g = gprog(t.id), idx = Math.min(g.idx, t.questions.length - 1);
    if (g.idx >= t.questions.length) return { t: t, g: g, idx: -1, q: null };
    return { t: t, g: g, idx: idx, q: t.questions[idx] };
  }

  /* ═══════════════ ② 영어책 읽기 ═══════════════ */
  function readingHome() {
    var done = bookDoneCount();
    var cards = BOOKS.map(function (b) {
      var r = state.reading[b.id] || {};
      var isRead = !!r.read;
      return '<button type="button" class="ep-bcard' + (isRead ? ' done' : '') + '" data-act="ep-book" data-id="' + b.id + '">' +
          '<span class="ep-bemoji">' + b.emoji + '</span>' +
          '<span class="ep-bbody">' +
            '<span class="ep-btop"><span class="ep-lv">' + esc(b.level) + '</span><span class="ep-cat">' + esc(b.cat) + '</span>' +
              (isRead ? '<span class="ep-bbadge">✅ 읽음 완료</span>' : '') + '</span>' +
            '<b class="ep-btitle">' + esc(b.title) + '</b>' +
            '<span class="ep-bko">' + esc(b.titleKo) + '</span>' +
            '<span class="ep-bmeta">문장 ' + b.sentences.length + '개 · 퀴즈 ' + b.quiz.length + '문항 · 약 ' + b.mins + '분</span>' +
          '</span>' +
          '<span class="ep-tgo">›</span>' +
        '</button>';
    }).join('');
    return '<div class="ep-head">' +
        '<span class="ep-kicker">READING · 영어책 읽기</span>' +
        '<h1>📖 영어책 읽기</h1>' +
        '<p>짧고 재미있는 영어 이야기를 읽어요. 원어민 목소리로 듣고, 한국어 해석은 필요할 때만 펼쳐요.</p>' +
        '<div class="ep-progrow"><span class="ep-progchip">✅ 읽은 책 <b>' + done + ' / ' + BOOKS.length + '</b></span>' +
          '<div class="ep-bigbar"><i style="width:' + Math.round(done / BOOKS.length * 100) + '%"></i></div></div>' +
      '</div>' +
      '<div class="ep-blist">' + cards + '</div>';
  }

  function bookView() {
    var b = BOOK_BY[UI.book]; if (!b) { UI.book = null; return readingHome(); }
    var r = rprog(b.id);
    var answered = Object.keys(r.quiz).filter(function (k) { return r.quiz[k] != null; }).length;
    var allQuiz = answered >= b.quiz.length;
    if (allQuiz && !r.read) { r.read = true; r.at = new Date().toISOString(); saveState(); }

    var sents = b.sentences.map(function (s, i) {
      return '<div class="ep-rsent">' +
          '<span class="ep-rnum">' + (i + 1) + '</span>' +
          '<div class="ep-rtext"><div class="ep-ren">' + esc(s.en) + '</div>' +
            '<div class="ep-rko"' + (UI.showKo ? '' : ' hidden') + '>' + esc(s.ko) + '</div></div>' +
          '<div class="ep-rbtns"><button type="button" class="ep-say" data-act="ep-say" data-t="' + esc(s.en) + '" aria-label="문장 듣기">🔊</button>' +
            '<button type="button" class="ep-say slow" data-act="ep-say" data-t="' + esc(s.en) + '" data-slow="1" aria-label="느리게 듣기">🐢</button></div>' +
        '</div>';
    }).join('');

    var words = b.words.map(function (w) {
      return '<div class="ep-word"><b>' + esc(w.w) + '</b><span>' + esc(w.m) + '</span></div>';
    }).join('');
    var phrases = b.phrases.map(function (p) {
      return '<div class="ep-phrase"><b>' + esc(p.en) + '</b><span>' + esc(p.ko) + '</span>' +
        '<button type="button" class="ep-say" data-act="ep-say" data-t="' + esc(p.en) + '" aria-label="표현 듣기">🔊</button></div>';
    }).join('');

    var quizHtml = b.quiz.map(function (q, qi) {
      var picked = r.quiz[qi];
      var has = picked != null;
      var opts = q.choices.map(function (c, ci) {
        var cls = 'ep-opt';
        if (has) {
          if (ci === q.ans) cls += ' ok';
          else if (ci === picked) cls += ' bad';
          else cls += ' dim';
        }
        return '<button type="button" class="' + cls + '" data-act="ep-rquiz" data-i="' + qi + '" data-v="' + ci + '"' + (has ? ' disabled' : '') + '>' + esc(c) + '</button>';
      }).join('');
      return '<div class="ep-quiz' + (has ? (picked === q.ans ? ' ok' : ' bad') : '') + '">' +
          '<div class="ep-qq"><b>Q' + (qi + 1) + '.</b> ' + esc(q.q) + '</div>' +
          '<div class="ep-opts">' + opts + '</div>' +
          (has ? '<div class="ep-qfb">' + (picked === q.ans ? '✅ 맞았어요! ' : '❌ 아쉬워요! 정답은 <u>' + esc(q.choices[q.ans]) + '</u>. ') + '<span>' + esc(q.ex) + '</span></div>' : '') +
        '</div>';
    }).join('');

    var doneBanner = r.read
      ? '<div class="ep-donebanner"><span class="ep-doneic">🎉</span><div><b>읽음 완료! 이 책을 다 읽었어요.</b>' +
          '<span>' + esc(b.title) + ' · 퀴즈 ' + b.quiz.filter(function (q, qi) { return r.quiz[qi] === q.ans; }).length + '/' + b.quiz.length + ' 정답</span></div></div>'
      : '';

    var texts = b.sentences.map(function (s) { return s.en; });
    return '<div class="ep-backrow"><button type="button" class="ep-back" data-act="ep-blist">← 영어책 목록</button>' +
        '<span class="ep-trackchip">' + b.emoji + ' ' + esc(b.title) + '</span></div>' +
      '<div class="ep-card ep-book">' +
        '<div class="ep-bookhead">' +
          '<span class="ep-bemoji big">' + b.emoji + '</span>' +
          '<div class="ep-booktt"><span class="ep-btop"><span class="ep-lv">' + esc(b.level) + '</span><span class="ep-cat">' + esc(b.cat) + '</span>' +
            (r.read ? '<span class="ep-bbadge">✅ 읽음 완료</span>' : '') + '</span>' +
            '<h2>' + esc(b.title) + '</h2><span class="ep-bko">' + esc(b.titleKo) + '</span></div>' +
        '</div>' +
        '<div class="ep-readtools">' +
          '<button type="button" class="ep-btn primary" data-act="ep-readall">🔊 전체 읽어주기</button>' +
          '<button type="button" class="ep-btn ghost" data-act="ep-readall" data-slow="1">🐢 느리게 듣기</button>' +
          '<button type="button" class="ep-btn ghost" data-act="ep-stop">⏹ 멈춤</button>' +
          '<button type="button" class="ep-btn ' + (UI.showKo ? 'dark' : 'ghost') + '" data-act="ep-kotoggle" aria-pressed="' + (UI.showKo ? 'true' : 'false') + '">' + (UI.showKo ? '🙉 한국어 해석 숨기기' : '🙈 한국어 해석 보기') + '</button>' +
        '</div>' +
        '<div class="ep-rsents">' + sents + '</div>' +
        '<div class="ep-sect"><h3>🔑 핵심 단어</h3><div class="ep-words">' + words + '</div></div>' +
        '<div class="ep-sect"><h3>💬 핵심 표현</h3><div class="ep-phrases">' + phrases + '</div></div>' +
        '<div class="ep-sect"><h3>🧠 읽기 확인 퀴즈 <small>' + b.quiz.length + '문항</small></h3>' + quizHtml + '</div>' +
        doneBanner +
        '<div class="ep-actrow"><button type="button" class="ep-btn ghost" data-act="ep-blist">← 다른 책 보기</button></div>' +
      '</div>';
  }

  /* ═══════════════ ③ 영어 동영상 ═══════════════ */
  function videoView() {
    var cat = UI.videoCat || 'all';
    var filters = VCATS.map(function (c) {
      var n = c.id === 'all' ? VIDEOS.length : VIDEOS.filter(function (v) { return v.cat === c.id; }).length;
      return '<button type="button" class="ep-vfilter' + (cat === c.id ? ' on' : '') + '" data-act="ep-vcat" data-c="' + c.id + '">' + c.emoji + ' ' + esc(c.name) + ' <em>' + n + '</em></button>';
    }).join('');
    var list = VIDEOS.filter(function (v) { return cat === 'all' || v.cat === cat; });
    var catName = {}; VCATS.forEach(function (c) { catName[c.id] = c; });
    var cards = list.map(function (v) {
      var c = catName[v.cat] || { emoji: '🎬', name: v.cat };
      var open = UI.openVideo === v.id;
      var seen = !!state.videoViewed[v.id];
      return '<div class="ep-vcard' + (open ? ' open' : '') + '" id="epV-' + v.id + '">' +
          '<div class="ep-vtop"><span class="ep-vcat">' + c.emoji + ' ' + esc(c.name) + '</span>' +
            '<span class="ep-lv">' + esc(v.level) + '</span>' + (v.dur ? '<span class="ep-vdur">⏱ ' + esc(v.dur) + '</span>' : '') +
            (seen ? '<span class="ep-vseen">✅ 봤어요</span>' : '') + '</div>' +
          '<div class="ep-vtitle"><span class="ep-vemoji">' + v.emoji + '</span><div><b>' + esc(v.title) + '</b><span>' + esc(v.channel) + '</span></div></div>' +
          '<p class="ep-vwhy">💡 ' + esc(v.why) + '</p>' +
          '<div class="ep-vkeys"><span class="ep-vklb">핵심 표현 3</span>' +
            v.keys.map(function (k) { return '<span class="ep-vkey">' + esc(k) + '</span>'; }).join('') + '</div>' +
          (open
            ? '<div class="ep-vframe"><iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.id) + '?autoplay=1&amp;rel=0" title="' + esc(v.title) + '" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>'
            : '') +
          '<div class="ep-vacts">' +
            '<button type="button" class="ep-btn primary" data-act="ep-play" data-id="' + v.id + '">' + (open ? '⏹ 접기' : '▶ 여기서 보기') + '</button>' +
            '<a class="ep-btn ghost" href="https://www.youtube.com/watch?v=' + encodeURIComponent(v.id) + '" target="_blank" rel="noopener noreferrer">유튜브에서 보기 ↗</a>' +
          '</div>' +
        '</div>';
    }).join('');
    return '<div class="ep-head">' +
        '<span class="ep-kicker">VIDEO · 영어 동영상</span>' +
        '<h1>📺 영어 동영상</h1>' +
        '<p>초등 영어 기초에 좋은 실제 유튜브 영상을 직접 골랐어요. 카테고리를 골라 보고, 마음에 들면 유튜브에서 이어서 봐요.</p>' +
      '</div>' +
      '<div class="ep-vfilters" role="group" aria-label="동영상 카테고리">' + filters + '</div>' +
      '<div class="ep-vlist">' + cards + '</div>' +
      '<p class="ep-note">모든 영상은 YouTube 제목·채널을 직접 확인한 실제 영상이에요. 영상이 보이지 않으면 <b>유튜브에서 보기</b>를 눌러 주세요.</p>';
  }

  /* ═══════════════ 전체 화면 ═══════════════ */
  function view() {
    var sec = UI.sec || 'home';
    var inner;
    if (sec === 'grammar') inner = UI.track ? trackView() : grammarHome();
    else if (sec === 'reading') inner = UI.book ? bookView() : readingHome();
    else if (sec === 'video') inner = videoView();
    else inner = '<section class="ep-hub ep-hub-page">' + hubInner(false) + '</section>' +
      '<div class="ep-tips-grid">' +
        '<div class="ep-tipcard"><b>✍️ 영어로 쓰기</b><span>스파르타 영단어 시험이 기본으로 <b>20문제 모두 철자 쓰기</b>로 나와요.</span></div>' +
        '<div class="ep-tipcard"><b>🧩 문장 만들기</b><span>단어 카드를 순서대로 탭하고, 빈칸 문법도 채우면서 7개 트랙을 완주해요.</span></div>' +
        '<div class="ep-tipcard"><b>📖 영어책 읽기</b><span>먼저 소리로 듣고, 한국어 해석은 버튼을 눌러서 확인해요. 퀴즈까지 풀면 읽음 완료!</span></div>' +
        '<div class="ep-tipcard"><b>📺 영어 동영상</b><span>기초 회화 · 동화 · 문법 · 파닉스 영상을 골라 보고 핵심 표현 3개를 기억해요.</span></div>' +
      '</div>';
    return '<div class="ep-wrap" id="epWrap">' + secTabs(sec) + inner + '</div>';
  }

  function afterRender() {
    /* 영상 '여기서 보기'를 누르면 그 카드로 부드럽게 스크롤 */
    if (UI.sec === 'video' && UI.openVideo) {
      try {
        var el = document.getElementById('epV-' + UI.openVideo);
        if (el && el.scrollIntoView) setTimeout(function () { try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { } }, 60);
      } catch (e) { }
    }
  }

  function refresh() {
    try {
      if (typeof window.renderLearn === 'function' && document.body.dataset.mode === 'learn') window.renderLearn();
    } catch (e) { }
  }
  function goTop() { try { window.scrollTo(0, 0); } catch (e) { } }
  function openSection(sec) {
    UI.sec = sec || 'home';
    if (sec === 'grammar') UI.track = null;
    if (sec === 'reading') UI.book = null;
    stopSpeak();
    try {
      if (typeof lv !== 'undefined' && lv) { lv.tab = 'engplus'; lv.unit = null; lv.step = 0; lv.review = null; }
      if (typeof window.renderAll === 'function') window.renderAll();
    } catch (e) { }
    goTop();
  }

  /* ═══════════════ 클릭 동작 ═══════════════ */
  function gradeGrammarOrder() {
    var cur = currentTrackQ(); if (!cur || !cur.q || cur.q.type !== 'order') return;
    var t = cur.t, g = cur.g, idx = cur.idx, q = cur.q;
    if (g.ans[idx]) return;
    if (UI.order.length < UI.shuf.length) { toastMsg('단어 카드를 모두 눌러 문장을 완성해 주세요!'); return; }
    var val = UI.order.map(function (ti) { return UI.shuf[ti]; }).join(' ');
    var ok = normSent(val) === normSent(q.answer);
    if (!ok) g.miss[idx] = 1;
    g.ans[idx] = { ok: ok, val: val };
    saveState();
    try { if (typeof ding === 'function') ding(ok); } catch (e) { }
    refresh();
  }
  function gradeGrammarBlank(val) {
    var cur = currentTrackQ(); if (!cur || !cur.q || cur.q.type !== 'blank') return;
    var t = cur.t, g = cur.g, idx = cur.idx, q = cur.q;
    if (g.ans[idx]) return;
    var ok = norm(val) === norm(q.ans);
    if (!ok) g.miss[idx] = 1;
    g.ans[idx] = { ok: ok, val: String(val) };
    saveState();
    try { if (typeof ding === 'function') ding(ok); } catch (e) { }
    refresh();
  }

  function onClick(e) {
    var t = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.dataset.act || '';
    if (act.indexOf('ep-') !== 0) return;
    var cur;

    if (act === 'ep-say') { e.preventDefault(); speak(t.dataset.t, t.dataset.slow === '1'); return; }
    if (act === 'ep-open') { e.preventDefault(); openSection(t.dataset.sec || 'home'); return; }
    if (act === 'ep-sparta') {
      e.preventDefault(); stopSpeak();
      try { if (window.SV && SV.setTestMode) SV.setTestMode('spell', true); } catch (err) { }
      try { if (window.SV) { SV.tab = 'today'; if (SV.resetTodayToTest) SV.resetTodayToTest(); } } catch (err) { }
      try { if (typeof setMode === 'function') setMode('vocab'); } catch (err) { }
      goTop();
      return;
    }

    /* 기초 문법 */
    if (act === 'ep-gopen') {
      UI.sec = 'grammar'; UI.track = t.dataset.id; UI.qkey = ''; UI.order = []; stopSpeak();
      var g0 = gprog(UI.track);
      if (g0.idx > TRACK_BY[UI.track].questions.length) g0.idx = 0;
      refresh(); goTop(); return;
    }
    if (act === 'ep-glist') { UI.track = null; stopSpeak(); refresh(); goTop(); return; }
    if (act === 'ep-gtok') {
      cur = currentTrackQ(); if (!cur || !cur.q || cur.q.type !== 'order' || cur.g.ans[cur.idx]) return;
      var ti = +t.dataset.i;
      if (UI.order.indexOf(ti) >= 0) return;
      UI.order.push(ti); refresh(); return;
    }
    if (act === 'ep-gundo') { if (UI.order.length) { UI.order.pop(); refresh(); } return; }
    if (act === 'ep-gclear') { UI.order = []; refresh(); return; }
    if (act === 'ep-gcheck') { gradeGrammarOrder(); return; }
    if (act === 'ep-gblank') { gradeGrammarBlank(t.dataset.v); return; }
    if (act === 'ep-gretry') {
      cur = currentTrackQ(); if (!cur || !cur.q) return;
      delete cur.g.ans[cur.idx]; UI.order = []; saveState(); refresh(); return;
    }
    if (act === 'ep-gnext') {
      cur = currentTrackQ(); if (!cur || !cur.q) return;
      cur.g.idx = cur.idx + 1; UI.order = []; UI.qkey = ''; saveState(); refresh(); goTop(); return;
    }
    if (act === 'ep-grestart') {
      cur = currentTrackQ(); if (!cur) return;
      cur.g.ans = {}; cur.g.miss = {}; cur.g.idx = 0; UI.order = []; UI.qkey = ''; saveState(); refresh(); goTop(); return;
    }

    /* 영어책 읽기 */
    if (act === 'ep-book') { UI.sec = 'reading'; UI.book = t.dataset.id; UI.showKo = false; stopSpeak(); refresh(); goTop(); return; }
    if (act === 'ep-blist') { UI.book = null; stopSpeak(); refresh(); goTop(); return; }
    if (act === 'ep-kotoggle') { UI.showKo = !UI.showKo; refresh(); return; }
    if (act === 'ep-readall') {
      var b = BOOK_BY[UI.book]; if (!b) return;
      speakSeq(b.sentences.map(function (s) { return s.en; }), t.dataset.slow === '1'); return;
    }
    if (act === 'ep-stop') { stopSpeak(); toastMsg('읽어주기를 멈췄어요.'); return; }
    if (act === 'ep-rquiz') {
      var bk = BOOK_BY[UI.book]; if (!bk) return;
      var qi = +t.dataset.i, ci = +t.dataset.v;
      var r = rprog(bk.id);
      if (r.quiz[qi] != null) return;
      r.quiz[qi] = ci;
      var qq = bk.quiz[qi], okq = ci === qq.ans;
      var answeredNow = Object.keys(r.quiz).filter(function (k) { return r.quiz[k] != null; }).length;
      var justDone = false;
      if (answeredNow >= bk.quiz.length && !r.read) { r.read = true; r.at = new Date().toISOString(); justDone = true; }
      saveState();
      try { if (typeof ding === 'function') ding(okq); } catch (err) { }
      refresh();
      if (justDone) { toastMsg('🎉 책을 다 읽었어요! 읽음 완료 배지를 얻었어요.'); }
      return;
    }

    /* 영어 동영상 */
    if (act === 'ep-vcat') { UI.videoCat = t.dataset.c || 'all'; UI.openVideo = ''; stopSpeak(); refresh(); return; }
    if (act === 'ep-play') {
      var id = t.dataset.id;
      if (UI.openVideo === id) { UI.openVideo = ''; refresh(); return; }
      UI.openVideo = id;
      state.videoViewed[id] = true; saveState();
      try { if (typeof scheduleAutoSync === 'function') scheduleAutoSync(); } catch (err) { }
      refresh(); return;
    }
  }

  /* ═══════════════ 공개 API ═══════════════ */
  var EP = window.EP = {
    view: view,
    afterRender: afterRender,
    homeHub: homeHub,
    openSection: openSection,
    grammarDoneCount: grammarDoneCount,
    bookDoneCount: bookDoneCount,
    _state: function () { return state; },
    _ui: function () { return UI; },
    _tracks: TRACKS, _books: BOOKS, _videos: VIDEOS
  };

  document.addEventListener('click', onClick);
})();

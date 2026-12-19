/* Every Studytime · 🧠 필수암기 15단계 & 80점 통과 시험 — 로직/UI
 *  - 데이터: window.STUDY_MASTERY_DATA (study-mastery-data.js)
 *  - index.html(지용이 학습) 안에서 window.StudyMastery 로 호출됩니다.
 *    · StudyMastery.view()        → lv.tab === 'mastery' 화면 HTML
 *    · StudyMastery.homeBanner()  → 학습 홈 상단 진입 배너 HTML
 *    · StudyMastery.syncRecord()  → 동기화 record.mastery 스냅샷
 *    · StudyMastery.hydrate(rec)  → 서버 record.mastery 복원
 *    · StudyMastery.hasProgress() → localStateUsable() 가드용
 *  - 저장: localStorage 'jiyong.mastery.v1' + autosync(record.mastery)
 *  - 80점 이상 통과, 통과한 단계는 언제든 복습·재시험 가능, 3·6·9·12·15단계 마일스톤은 🎟️ 버스 티켓 +1장
 */
(function () {
  'use strict';
  var D = window.STUDY_MASTERY_DATA;
  if (!D || !D.steps || !D.steps.length) return;

  var MKEY = 'jiyong.mastery.v1';
  var PASS = D.passScore || 80;
  var MILESTONES = D.milestoneSteps || [3, 6, 9, 12, 15];
  var STEP_BY_N = {};
  D.steps.forEach(function (s) { STEP_BY_N[s.n] = s; });
  var SUBJ_ORDER = ['math', 'eng', 'kor', 'soc', 'sci'];

  /* ───────────── 상태 ───────────── */
  function loadM() {
    var out = { v: 1, steps: {}, tickets: {}, updatedAt: 0 };
    try {
      var raw = localStorage.getItem(MKEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && typeof d === 'object') {
          out.steps = (d.steps && typeof d.steps === 'object' && !Array.isArray(d.steps)) ? d.steps : {};
          out.tickets = (d.tickets && typeof d.tickets === 'object' && !Array.isArray(d.tickets)) ? d.tickets : {};
          out.updatedAt = Number(d.updatedAt) || 0;
        }
      }
    } catch (e) {}
    return out;
  }
  var M = loadM();

  var U = { screen: 'roadmap', step: null, hideTest: false, peek: {}, cardFocus: null, reviewCards: null, quiz: null, result: null, timer: null };

  function saveM() {
    M.updatedAt = Date.now();
    try { localStorage.setItem(MKEY, JSON.stringify(M)); } catch (e) {}
    try { if (typeof scheduleAutoSync === 'function') scheduleAutoSync(); } catch (e) {}
  }
  function saveMLocalOnly() {
    M.updatedAt = Math.max(M.updatedAt || 0, Date.now());
    try { localStorage.setItem(MKEY, JSON.stringify(M)); } catch (e) {}
  }

  function stepRec(n) { return M.steps[n] || (M.steps[n] = {}); }
  function recOf(n) { return M.steps[n] || {}; }
  function isPassed(n) { var r = M.steps[n]; return !!(r && r.passed); }
  function firstUnpassed() {
    for (var i = 0; i < D.steps.length; i++) {
      if (!isPassed(D.steps[i].n)) return D.steps[i].n;
    }
    return null;
  }
  function stepOpen(n) {
    if (isPassed(n)) return true;
    return firstUnpassed() === n;
  }
  function passCount() {
    var c = 0;
    D.steps.forEach(function (s) { if (isPassed(s.n)) c++; });
    return c;
  }
  function cardsDoneIn(n) {
    var r = M.steps[n];
    if (!r || !r.cards) return 0;
    var c = 0;
    var max = (STEP_BY_N[n] ? STEP_BY_N[n].cards.length : 0);
    for (var i = 0; i < max; i++) { if (r.cards[i]) c++; }
    return c;
  }
  function cardsDoneTotal() {
    var c = 0;
    D.steps.forEach(function (s) { c += cardsDoneIn(s.n); });
    return c;
  }
  function hasProgress() {
    for (var k in M.steps) {
      if (!Object.prototype.hasOwnProperty.call(M.steps, k)) continue;
      var r = M.steps[k] || {};
      if (r.passed || r.best || r.last || (r.attempts || 0) > 0) return true;
      if (r.cards) { for (var i in r.cards) { if (r.cards[i]) return true; } }
    }
    return false;
  }

  /* ───────────── 동기화 스냅샷 / 복원 ───────────── */
  function syncRecord() {
    var passed = [], best = {}, cards = {}, tickets = [];
    D.steps.forEach(function (s) {
      var r = M.steps[s.n];
      if (!r) return;
      if (r.passed) passed.push(s.n);
      if (Number(r.best) > 0) best[s.n] = Number(r.best);
      var cs = [];
      for (var i = 0; i < s.cards.length; i++) { if (r.cards && r.cards[i]) cs.push(i); }
      if (cs.length) cards[s.n] = cs;
    });
    Object.keys(M.tickets || {}).forEach(function (k) { if (M.tickets[k]) tickets.push(Number(k)); });
    var cd = 0;
    Object.keys(cards).forEach(function (k) { cd += cards[k].length; });
    return {
      v: 1, passed: passed, best: best, cards: cards, tickets: tickets,
      totalPassed: passed.length, cardsDone: cd, updatedAt: M.updatedAt || 0
    };
  }
  function hydrate(rec) {
    if (!rec || typeof rec !== 'object') return false;
    var changed = false;
    (rec.passed || []).forEach(function (raw) {
      var n = Number(raw);
      if (!STEP_BY_N[n]) return;
      var r = stepRec(n);
      if (!r.passed) { r.passed = true; changed = true; }
      if (!r.passedAt) r.passedAt = Number(rec.updatedAt) || Date.now();
    });
    if (rec.best && typeof rec.best === 'object') {
      Object.keys(rec.best).forEach(function (k) {
        var n = Number(k);
        if (!STEP_BY_N[n]) return;
        var b = Math.max(0, Math.min(100, Number(rec.best[k]) || 0));
        var r = stepRec(n);
        if (b > (Number(r.best) || 0)) { r.best = b; changed = true; }
      });
    }
    if (rec.cards && typeof rec.cards === 'object') {
      Object.keys(rec.cards).forEach(function (k) {
        var n = Number(k);
        if (!STEP_BY_N[n]) return;
        var r = stepRec(n);
        var cur = r.cards || (r.cards = {});
        (rec.cards[k] || []).forEach(function (raw) {
          var i = Number(raw);
          if (i >= 0 && i < STEP_BY_N[n].cards.length && !cur[i]) { cur[i] = true; changed = true; }
        });
      });
    }
    (rec.tickets || []).forEach(function (raw) {
      var n = Number(raw);
      if (!STEP_BY_N[n]) return;
      if (!M.tickets[n]) { M.tickets[n] = true; changed = true; }
    });
    if (changed) {
      M.updatedAt = Math.max(M.updatedAt || 0, Number(rec.updatedAt) || 0) || Date.now();
      saveMLocalOnly();
    }
    return changed;
  }

  /* ───────────── 공통 도우미 ───────────── */
  function h(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function normAns(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[\s\u00a0]+/g, '')
      .replace(/[.,'"’‘`~!?·:;()\[\]{}]/g, '')
      .replace(/(입니다|이에요|예요|이다)$/, '');
  }
  function fmtTime(ms) {
    var sec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    var m = Math.floor(sec / 60), s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }
  function subjOf(s) { return D.subjects[s.subject] || { name: s.subject, icon: '📘' }; }
  function isMilestone(n) { return MILESTONES.indexOf(n) >= 0; }
  function top() { try { window.scrollTo(0, 0); } catch (e) {} }
  function toastMsg(msg) { try { if (typeof toast === 'function') toast(msg); } catch (e) {} }
  function focusEl(sel, ms) {
    setTimeout(function () {
      try { var el = document.querySelector(sel); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    }, ms || 40);
  }

  /* ───────────── 15단계 로드맵 ───────────── */
  function secRange(subj) {
    var ns = D.steps.filter(function (s) { return s.subject === subj; }).map(function (s) { return s.n; });
    if (!ns.length) return '';
    return ns[0] === ns[ns.length - 1] ? ns[0] + '단계' : ns[0] + '~' + ns[ns.length - 1] + '단계';
  }
  function stepCardHtml(s) {
    var passed = isPassed(s.n), open = stepOpen(s.n);
    var r = recOf(s.n);
    var cls = passed ? 'passed' : (open ? 'open' : 'locked');
    var status = passed
      ? '<span class="sm-st pass">✅ 통과</span>'
      : (open ? '<span class="sm-st open">🔓 도전 가능</span>' : '<span class="sm-st locked">🔒 이전 단계 통과 필요</span>');
    var best = (Number(r.best) > 0) ? '<span class="sm-best">최고 ' + Number(r.best) + '점</span>' : '';
    var ms = isMilestone(s.n)
      ? '<span class="sm-ms' + (M.tickets[s.n] ? ' got' : '') + '">🎟️ +1' + (M.tickets[s.n] ? ' 획득' : '') + '</span>'
      : '';
    var sj = subjOf(s);
    var cardN = cardsDoneIn(s.n);
    return '<button type="button" class="sm-step ' + cls + ' sj-' + s.subject + '" data-act="smopen" data-n="' + s.n + '"'
      + (open ? '' : ' aria-disabled="true"') + ' aria-label="' + s.n + '단계 ' + h(s.title) + '">'
      + '<span class="sm-num">' + s.n + '</span>'
      + '<span class="sm-sj">' + sj.icon + ' ' + sj.name + '</span>'
      + '<b class="sm-title">' + h(s.title) + '</b>'
      + '<span class="sm-meta">' + ms + status + best + '</span>'
      + '<span class="sm-subline">📖 카드 ' + cardN + '/' + s.cards.length + ' · 📝 ' + s.quiz.length + '문항</span>'
      + '<span class="sm-stamp" aria-hidden="true">통과</span>'
      + '</button>';
  }
  function roadmapHtml() {
    var passed = passCount(), total = D.steps.length, next = firstUnpassed();
    var pct = Math.round(passed / total * 100);
    var qTotal = D.steps.reduce(function (a, s) { return a + s.quiz.length; }, 0);
    var groups = SUBJ_ORDER.map(function (k) {
      var list = D.steps.filter(function (s) { return s.subject === k; });
      if (!list.length) return '';
      var sj = D.subjects[k];
      var done = list.filter(function (s) { return isPassed(s.n); }).length;
      return '<div class="sm-sec sj-' + k + '"><span class="sm-secic">' + sj.icon + '</span><b>' + sj.name + '</b>'
        + '<span class="sm-secrange">' + secRange(k) + '</span><span class="sm-seccnt">' + done + ' / ' + list.length + ' 통과</span></div>'
        + '<div class="sm-grid">' + list.map(stepCardHtml).join('') + '</div>';
    }).join('');
    return '<section class="sm-hero">'
      + '<div class="sm-eyebrow">MUST-MEMORIZE · 15 STEPS · PASS 80</div>'
      + '<h1>🧠 필수암기 15단계</h1>'
      + '<p class="sm-sub">핵심 암기 카드로 외우고 → <b>단계 시험</b>에서 <b>80점 이상</b>이면 통과! 1단계부터 차례대로 열려요.</p>'
      + '<div class="sm-progrow"><div class="sm-pbar lg"><i style="width:' + pct + '%"></i></div><b class="sm-prognum">' + passed + ' / ' + total + ' 통과</b></div>'
      + '<div class="sm-chips">'
      + '<span class="sm-chip">📖 암기 카드 ' + cardsDoneTotal() + '장 외웠어요</span>'
      + '<span class="sm-chip">📝 시험 ' + qTotal + '문항</span>'
      + '<span class="sm-chip gold">🎟️ 3·6·9·12·15단계 통과 → 버스 티켓 +1장</span>'
      + '</div>'
      + (next
        ? '<button type="button" class="btn primary sm-cta" data-act="smopen" data-n="' + next + '">' + next + '단계 도전하기 →</button>'
        : '<div class="sm-allpass">🏆 15단계 모두 통과했어요! 아무 단계나 골라 복습·재시험해도 돼요.</div>')
      + '</section>'
      + groups;
  }

  /* ───────────── 암기 카드 화면 ───────────── */
  function cardHtml(s, c, i, r) {
    var got = !!(r.cards && r.cards[i]);
    var masked = U.hideTest && !U.peek[i];
    var review = U.reviewCards && U.reviewCards.indexOf(i) >= 0;
    var focus = U.cardFocus === i;
    var cls = (got ? ' got' : '') + (masked ? ' masked' : '') + (review ? ' review' : '') + (focus ? ' focus' : '');
    var body = masked
      ? '<button type="button" class="sm-peek" data-act="smpeek" data-i="' + i + '">👆 눌러서 핵심 보기</button>'
      : '<div class="sm-fbody">'
        + '<div class="sm-sum"><span class="sm-sumi">💡</span><span>' + c.summary + '</span></div>'
        + '<div class="sm-det">' + c.detail + '</div>'
        + '<div class="sm-ex"><b>예</b><span>' + c.example + '</span></div>'
        + '<div class="sm-tip"><b>🧠 기억 팁</b><span>' + c.tip + '</span></div>'
        + '</div>';
    return '<article class="sm-flash' + cls + '" data-i="' + i + '">'
      + '<div class="sm-fhead">'
      + '<span class="sm-fnum">' + (i + 1) + '</span>'
      + '<h3>' + c.title + '</h3>'
      + '<button type="button" class="sm-mem' + (got ? ' on' : '') + '" data-act="smmem" data-i="' + i + '" aria-pressed="' + got + '">'
      + (got ? '외웠어요 ✓' : '외웠어요') + '</button>'
      + '</div>' + body + '</article>';
  }
  function cardsHtml() {
    var s = STEP_BY_N[U.step];
    if (!s) { U.screen = 'roadmap'; return roadmapHtml(); }
    var r = recOf(s.n), n = s.cards.length, done = cardsDoneIn(s.n);
    var sj = subjOf(s);
    var needQ = Math.ceil(s.quiz.length * PASS / 100);
    var passedNote = isPassed(s.n)
      ? '✅ 이미 통과한 단계예요 (최고 ' + (Number(r.best) || 0) + '점) · 언제든 다시 복습하고 재시험해도 돼요!'
      : '📝 시험은 ' + s.quiz.length + '문항, ' + needQ + '문항 이상 맞히면 <b>80점 통과</b>!';
    var reviewNote = (U.reviewCards && U.reviewCards.length)
      ? '<div class="sm-reviewnote">🔎 틀린 개념 카드 ' + U.reviewCards.length + '장을 표시했어요. 노란 테두리 카드부터 복습해요!</div>'
      : '';
    return '<div class="sm-head">'
      + '<div class="sm-backrow"><button type="button" class="back" data-act="smroad">← 15단계 로드맵</button>'
      + '<button type="button" class="back sub" data-act="smtab" data-tab="learn">📖 단원 학습</button></div>'
      + '<div class="sm-stephead sj-' + s.subject + '">'
      + '<div class="sm-badges"><span class="sm-badge">' + s.n + '단계</span><span class="sm-badge sj">' + sj.icon + ' ' + sj.name + '</span>'
      + (isMilestone(s.n) ? '<span class="sm-badge gold">🎟️ 마일스톤 · 통과 시 버스 티켓 +1장</span>' : '')
      + (isPassed(s.n) ? '<span class="sm-badge pass">✅ 통과 완료</span>' : '')
      + '</div>'
      + '<h2>' + h(s.title) + '</h2>'
      + '<p>' + h(s.subtitle) + '</p>'
      + '<div class="sm-openrow">'
      + '<span class="sm-count">📖 암기 카드 <b>' + done + '</b> / ' + n + '장</span>'
      + '<button type="button" class="sm-toggle' + (U.hideTest ? ' on' : '') + '" data-act="smhide" aria-pressed="' + U.hideTest + '">'
      + (U.hideTest ? '🙈 핵심 가리기 ON' : '👀 핵심 가리기 테스트') + '</button>'
      + '</div>'
      + (U.hideTest ? '<div class="sm-hint">🙈 카드의 <b>제목</b>만 보고 핵심을 떠올려 보세요. <b>눌러서 핵심 보기</b>로 정답을 확인해요!</div>' : '')
      + reviewNote
      + '</div></div>'
      + '<div class="sm-cards">' + s.cards.map(function (c, i) { return cardHtml(s, c, i, r); }).join('') + '</div>'
      + '<div class="sm-ctawrap">'
      + '<button type="button" class="btn primary wide sm-testbtn" data-act="smstart" data-n="' + s.n + '">'
      + '📝 단계 시험 보기 (' + s.quiz.length + '문항 · 80점 이상 통과)</button>'
      + '<div class="sm-ctasmall">' + passedNote + '</div>'
      + '</div>';
  }

  /* ───────────── 시험 화면 ───────────── */
  var CIRCLED = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];
  function quizHtml() {
    var qz = U.quiz;
    if (!qz) { U.screen = 'roadmap'; return roadmapHtml(); }
    var s = STEP_BY_N[qz.n];
    var total = s.quiz.length, i = qz.i, q = s.quiz[i];
    var a = qz.answers[i];
    var answered = (q.type === 'choice') ? (a != null) : (a != null && String(a).trim() !== '');
    var isLast = i === total - 1;
    var pct = Math.round((i + (answered ? 1 : 0)) / total * 100);
    var elapsed = Date.now() - qz.startAt;
    var sj = subjOf(s);
    var body;
    if (q.type === 'choice') {
      body = '<div class="sm-opts">' + q.choices.map(function (c, ci) {
        return '<button type="button" class="sm-opt' + (a === ci ? ' sel' : '') + '" data-act="smopt" data-v="' + ci + '">'
          + '<span class="sm-optn">' + (CIRCLED[ci] || (ci + 1)) + '</span><span>' + c + '</span></button>';
      }).join('') + '</div>';
    } else {
      body = '<div class="sm-shortwrap">'
        + '<input id="smShortInput" class="sm-short" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" '
        + 'placeholder="답을 입력하세요" value="' + h(a == null ? '' : a) + '" aria-label="단답형 답">'
        + '<div class="sm-shorthint">✏️ 답을 쓰고 <b>Enter</b> 또는 아래 버튼을 눌러요.</div>'
        + '</div>';
    }
    return '<div class="sm-quiz">'
      + '<div class="sm-quiztop">'
      + '<div class="sm-quizhead">'
      + '<span class="sm-qbadge sj-' + s.subject + '">' + s.n + '단계 · ' + sj.icon + ' ' + sj.name + ' 시험</span>'
      + '<div class="sm-qtools"><span class="sm-timer" aria-label="걸린 시간">⏱ <b id="smTimer">' + fmtTime(elapsed) + '</b></span>'
      + '<button type="button" class="sm-quit" data-act="smquit">✕ 그만두기</button></div>'
      + '</div>'
      + '<div class="sm-qprog"><div class="sm-pbar"><i style="width:' + pct + '%"></i></div>'
      + '<span class="sm-qcount">문제 <b>' + (i + 1) + '</b> / ' + total + '</span></div>'
      + '</div>'
      + '<div class="sm-qcard">'
      + '<div class="sm-qmeta"><span class="sm-qtype ' + (q.type === 'choice' ? 'c' : 's') + '">' + (q.type === 'choice' ? '객관식' : '단답형') + '</span>'
      + '<span class="sm-qno">' + (i + 1) + '번 문제</span></div>'
      + '<div class="sm-qtext">' + q.q + '</div>'
      + body
      + '<div class="sm-qnav">'
      + '<button type="button" class="back" data-act="smprev"' + (i === 0 ? ' disabled' : '') + '>← 이전 문제</button>'
      + '<button type="button" class="btn primary ' + (isLast ? 'sm-submit' : '') + '" id="smNextBtn" data-act="smnext"' + (answered ? '' : ' disabled') + '>'
      + (isLast ? '제출하고 채점하기 ✓' : '다음 문제 →') + '</button>'
      + '</div>'
      + '</div>'
      + '<div class="sm-quiznote">💡 80점 이상이면 통과! 답은 마지막에 한 번에 채점돼요.</div>'
      + '</div>';
  }
  function stopTimer() {
    if (U.timer) { clearInterval(U.timer); U.timer = null; }
  }
  function startTimer() {
    stopTimer();
    U.timer = setInterval(function () {
      var el = document.getElementById('smTimer');
      if (!el || !U.quiz) { stopTimer(); return; }
      el.textContent = fmtTime(Date.now() - U.quiz.startAt);
    }, 1000);
  }
  function focusShort() {
    setTimeout(function () {
      try {
        var el = document.getElementById('smShortInput');
        if (el) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) {} }
      } catch (e) {}
    }, 30);
  }

  function startQuiz(n) {
    var s = STEP_BY_N[n];
    if (!s) return;
    if (!stepOpen(n)) { toastMsg('🔒 ' + (n - 1) + '단계를 먼저 통과하면 열려요!'); return; }
    U.step = n;
    U.screen = 'quiz';
    U.result = null;
    U.hideTest = false;
    U.peek = {};
    U.cardFocus = null;
    U.reviewCards = null;
    U.quiz = { n: n, i: 0, answers: new Array(s.quiz.length).fill(null), startAt: Date.now() };
    render();
    top();
    if (s.quiz[0].type === 'short') focusShort();
  }
  function nextQuiz() {
    var qz = U.quiz;
    if (!qz) return;
    var s = STEP_BY_N[qz.n], q = s.quiz[qz.i], a = qz.answers[qz.i];
    if (q.type === 'choice') {
      if (a == null) { toastMsg('답을 하나 골라 주세요'); return; }
    } else {
      if (a == null || String(a).trim() === '') { toastMsg('답을 입력해 주세요'); return; }
      qz.answers[qz.i] = String(a).trim();
    }
    if (qz.i >= s.quiz.length - 1) { gradeQuiz(); return; }
    qz.i += 1;
    render();
    top();
    if (s.quiz[qz.i].type === 'short') focusShort();
  }

  /* ───────────── 채점 & 결과 ───────────── */
  function gradeQuiz() {
    var qz = U.quiz;
    if (!qz) return;
    var s = STEP_BY_N[qz.n];
    var total = s.quiz.length, correct = 0, review = [], wrongCards = [];
    s.quiz.forEach(function (q, i) {
      var a = qz.answers[i], ok = false, mine = '';
      if (q.type === 'choice') {
        ok = (a != null && Number(a) === q.answer);
        mine = (a != null && q.choices[Number(a)] != null) ? q.choices[Number(a)] : '';
      } else {
        mine = String(a == null ? '' : a).trim();
        var nm = normAns(mine);
        ok = !!nm && q.answers.some(function (x) { return normAns(x) === nm; });
      }
      if (ok) correct++;
      else if (wrongCards.indexOf(q.card) < 0) wrongCards.push(q.card);
      review.push({
        i: i, type: q.type, q: q.q, ok: ok, mine: mine,
        right: (q.type === 'choice') ? q.choices[q.answer] : q.answers[0],
        explain: q.explain, card: q.card, cardTitle: (s.cards[q.card] ? s.cards[q.card].title : '')
      });
    });
    var score = Math.round(correct / total * 100);
    var passed = score >= PASS;
    var now = Date.now();
    var r = stepRec(s.n);
    var wasPassed = !!r.passed;
    var prevBest = Number(r.best) || 0;
    r.attempts = (Number(r.attempts) || 0) + 1;
    r.last = score;
    if (score > prevBest) r.best = score;
    r.updatedAt = now;
    var newPass = passed && !wasPassed;
    if (passed) { r.passed = true; if (!r.passedAt) r.passedAt = now; }
    var ticket = false;
    if (passed && isMilestone(s.n) && !M.tickets[s.n]) { M.tickets[s.n] = true; ticket = true; }
    U.result = {
      n: s.n, correct: correct, total: total, score: score, passed: passed,
      newPass: newPass, wasPassed: wasPassed, prevBest: prevBest, best: Number(r.best) || score,
      ticket: ticket, review: review, wrongCards: wrongCards, elapsed: now - qz.startAt
    };
    U.quiz = null;
    U.screen = 'result';
    saveM();
    if (ticket) {
      try { if (typeof addTickets === 'function') addTickets(1, '필수암기 ' + s.n + '단계 통과'); } catch (e) {}
      saveM();
    }
    try { if (typeof ding === 'function') ding(passed); } catch (e) {}
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function resultHtml() {
    var R = U.result;
    if (!R) { U.screen = 'roadmap'; return roadmapHtml(); }
    var s = STEP_BY_N[R.n];
    var next = D.steps.filter(function (x) { return x.n === R.n + 1; })[0];
    var nextOpen = next && stepOpen(next.n) && !isPassed(next.n);
    var allDone = passCount() === D.steps.length;
    var wrongN = R.review.filter(function (x) { return !x.ok; }).length;
    var passHead, passSub;
    if (R.passed) {
      if (R.n === D.steps.length) { passHead = '🏆 15단계 종합 마스터 달성!'; passSub = '필수암기 15단계를 모두 통과했어요!'; }
      else if (nextOpen) { passHead = '🎉 통과! ' + next.n + '단계가 열렸어요'; passSub = '다음 단계의 암기 카드를 펼쳐 보세요!'; }
      else { passHead = '🎉 통과! 참 잘했어요!'; passSub = '이미 통과한 단계를 다시 시험 봤어요.'; }
    } else {
      passHead = '아쉬워요! (' + R.score + '점)';
      passSub = '<b>80점 이상</b>이면 통과예요. ' + (PASS - R.score) + '점만 더 올리면 돼요!';
    }
    var reviewHtml = R.review.map(function (x) {
      return '<div class="sm-rv ' + (x.ok ? 'ok' : 'no') + '">'
        + '<div class="sm-rvhead"><span class="sm-rvic">' + (x.ok ? '✓' : '✗') + '</span><b>' + (x.i + 1) + '번</b>'
        + '<span class="sm-rvtype">' + (x.type === 'choice' ? '객관식' : '단답형') + '</span>'
        + '<span class="sm-rvcard">📖 ' + h(x.cardTitle) + '</span></div>'
        + '<div class="sm-rvq">' + x.q + '</div>'
        + '<div class="sm-rvans">'
        + '<span class="mine">내 답 <b>' + (x.mine ? h(x.mine) : '(선택 안 함)') + '</b></span>'
        + (x.ok ? '<span class="right">정답 ✓</span>' : '<span class="right">정답 <b>' + h(x.right) + '</b></span>')
        + '</div>'
        + '<div class="sm-rvwhy"><span>💡</span><span>' + x.explain + '</span></div>'
        + (x.ok ? '' : '<div class="sm-rvact"><button type="button" class="sm-mini" data-act="smcards" data-n="' + R.n + '" data-card="' + x.card + '">📖 이 개념 카드 다시 보기</button></div>')
        + '</div>';
    }).join('');
    return '<div class="sm-result">'
      + '<div class="sm-scorecard ' + (R.passed ? 'pass' : 'fail') + '">'
      + '<div class="sm-ring" style="--p:' + R.score + '%"><div class="in"><b>' + R.score + '</b><span>점 / 100</span></div></div>'
      + '<div class="sm-rtext">'
      + (R.passed ? '<div class="sm-stamp2">통과</div>' : '')
      + '<div class="sm-rtag">' + R.n + '단계 · ' + subjOf(s).icon + ' ' + subjOf(s).name + ' 시험</div>'
      + '<h2>' + passHead + '</h2>'
      + '<p class="sm-rsub">' + passSub + '</p>'
      + '<div class="sm-rmeta">' + R.correct + ' / ' + R.total + '문항 정답 · ⏱ ' + fmtTime(R.elapsed) + ' · 최고 점수 ' + R.best + '점</div>'
      + (R.ticket ? '<div class="sm-ticket">🎟️ 마일스톤 달성! 버스 티켓 +1장 획득!</div>' : '')
      + (R.passed && isMilestone(R.n) && !R.ticket && M.tickets[R.n] ? '<div class="sm-ticket got">🎟️ 이 단계의 버스 티켓은 이미 받았어요</div>' : '')
      + '<div class="sm-ractions">'
      + (R.passed
        ? (nextOpen ? '<button type="button" class="btn primary" data-act="smopen" data-n="' + next.n + '">' + next.n + '단계 도전 →</button>' : '')
        : '<button type="button" class="btn primary" data-act="smstart" data-n="' + R.n + '">📝 재시험 보기</button>')
      + '<button type="button" class="btn ghost" data-act="smcards" data-n="' + R.n + '">📖 암기 카드 다시 보기</button>'
      + '<button type="button" class="btn ghost" data-act="smroad">🗺️ 로드맵</button>'
      + '</div>'
      + '</div></div>'
      + (R.passed ? '' : '<div class="sm-failcta">'
        + '<div class="sm-failmsg">❌ 틀린 문제 <b>' + wrongN + '개</b> · 아래 <b>오답 해설</b>을 읽고, 틀린 개념 카드를 먼저 복습해요!</div>'
        + '<div class="sm-failbtns">'
        + '<button type="button" class="btn primary" data-act="smreview" data-n="' + R.n + '">📖 틀린 개념 카드 바로 복습 (' + R.wrongCards.length + '장)</button>'
        + '<button type="button" class="btn ghost" data-act="smstart" data-n="' + R.n + '">📝 재시험 보기</button>'
        + '</div></div>')
      + '<h3 class="sm-rvtitle">📋 채점 결과 · 오답 해설 <span>' + (R.total - R.correct) + '개 틀림</span></h3>'
      + '<div class="sm-rvlist">' + reviewHtml + '</div>'
      + (allDone ? '<div class="sm-allpass" style="margin-top:16px">🏆 15단계를 모두 통과했어요! 어떤 단계든 다시 복습하고 재시험해 볼 수 있어요.</div>' : '')
      + '</div>';
  }

  /* ───────────── 진입 화면 ───────────── */
  function view() {
    if (U.screen === 'quiz') { if (U.quiz) startTimer(); else U.screen = 'roadmap'; }
    else stopTimer();
    if (U.screen === 'cards') return cardsHtml();
    if (U.screen === 'quiz') return quizHtml();
    if (U.screen === 'result') return resultHtml();
    return roadmapHtml();
  }
  function homeBanner() {
    var passed = passCount(), total = D.steps.length, next = firstUnpassed();
    var pct = Math.round(passed / total * 100);
    return '<section class="sm-banner" aria-label="필수암기 15단계">'
      + '<div class="sm-banner-l"><span class="sm-banner-ic">🧠</span>'
      + '<div class="sm-banner-tx"><b>필수암기 15단계 <em>80점↑ 통과</em></b>'
      + '<span>수학·영어·국어·사회·과학 핵심 15단계 · <b>' + passed + '/' + total + '</b> 통과'
      + (next ? ' · 다음은 <b>' + next + '단계</b>' : ' · 🏆 모두 통과!') + '</span></div></div>'
      + '<div class="sm-banner-r"><div class="sm-pbar"><i style="width:' + pct + '%"></i></div>'
      + '<button type="button" class="btn primary sm-banner-btn" data-act="smenter">'
      + (next ? next + '단계 도전 →' : '복습하러 가기 →') + '</button></div>'
      + '</section>';
  }

  /* ───────────── 이벤트 ───────────── */
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act') || '';
    if (act.indexOf('sm') !== 0) return;

    if (act === 'smenter') {
      try {
        if (typeof lv !== 'undefined') { lv.tab = 'mastery'; lv.unit = null; lv.review = null; }
        U.screen = 'roadmap';
        if (typeof renderAll === 'function') renderAll();
      } catch (err) {}
      top();
      return;
    }
    if (act === 'smtab') {
      try {
        if (typeof lv !== 'undefined') { lv.tab = t.getAttribute('data-tab') || 'learn'; lv.review = null; if (lv.tab === 'learn') lv.unit = null; }
        if (typeof renderAll === 'function') renderAll();
      } catch (err) {}
      top();
      return;
    }
    if (act === 'smopen') {
      var n = Number(t.getAttribute('data-n'));
      if (!STEP_BY_N[n]) return;
      if (!stepOpen(n)) { toastMsg('🔒 ' + (n - 1) + '단계를 먼저 통과하면 ' + n + '단계가 열려요!'); return; }
      U.step = n; U.screen = 'cards'; U.peek = {}; U.hideTest = false;
      U.cardFocus = null; U.reviewCards = null; U.quiz = null;
      render(); top();
      return;
    }
    if (act === 'smroad') {
      U.screen = 'roadmap'; U.quiz = null; U.result = null; U.reviewCards = null; U.cardFocus = null;
      stopTimer(); render(); top();
      return;
    }
    if (act === 'smcards') {
      var cn = Number(t.getAttribute('data-n'));
      if (!STEP_BY_N[cn]) return;
      var cardAttr = t.getAttribute('data-card');
      U.step = cn; U.screen = 'cards'; U.peek = {}; U.hideTest = false; U.quiz = null;
      U.reviewCards = null;
      U.cardFocus = (cardAttr != null && cardAttr !== '') ? Number(cardAttr) : null;
      render(); top();
      if (U.cardFocus != null) focusEl('.sm-flash.focus', 60);
      return;
    }
    if (act === 'smmem') {
      if (!U.step) return;
      var i = Number(t.getAttribute('data-i'));
      var s = STEP_BY_N[U.step];
      if (!s || !(i >= 0 && i < s.cards.length)) return;
      var r = stepRec(s.n);
      r.cards = r.cards || {};
      if (r.cards[i]) delete r.cards[i]; else r.cards[i] = true;
      r.updatedAt = Date.now();
      saveM(); render();
      if (cardsDoneIn(s.n) === s.cards.length) toastMsg('🎉 암기 카드를 다 외웠어요! 이제 시험에 도전해 봐요!');
      return;
    }
    if (act === 'smhide') {
      U.hideTest = !U.hideTest; U.peek = {}; render();
      return;
    }
    if (act === 'smpeek') {
      var pi = Number(t.getAttribute('data-i'));
      U.peek[pi] = !U.peek[pi]; render();
      return;
    }
    if (act === 'smstart') {
      var sn = Number(t.getAttribute('data-n'));
      startQuiz(sn);
      return;
    }
    if (act === 'smopt') {
      if (!U.quiz) return;
      U.quiz.answers[U.quiz.i] = Number(t.getAttribute('data-v'));
      render();
      return;
    }
    if (act === 'smprev') {
      if (!U.quiz) return;
      if (U.quiz.i > 0) { U.quiz.i -= 1; render(); top(); focusShort(); }
      return;
    }
    if (act === 'smnext') {
      nextQuiz();
      return;
    }
    if (act === 'smquit') {
      var qn = U.quiz ? U.quiz.n : U.step;
      stopTimer();
      U.quiz = null; U.screen = 'cards'; U.step = qn;
      render(); top();
      toastMsg('시험을 그만뒀어요. 언제든 다시 도전할 수 있어요!');
      return;
    }
    if (act === 'smreview') {
      if (!U.result) return;
      U.step = U.result.n;
      U.reviewCards = U.result.wrongCards.slice();
      U.screen = 'cards'; U.hideTest = false; U.peek = {};
      U.cardFocus = U.reviewCards.length ? U.reviewCards[0] : null;
      render(); top();
      if (U.reviewCards.length) focusEl('.sm-flash.review', 60);
      return;
    }
  });

  document.addEventListener('input', function (e) {
    if (!e.target || e.target.id !== 'smShortInput' || !U.quiz) return;
    U.quiz.answers[U.quiz.i] = e.target.value;
    var b = document.getElementById('smNextBtn');
    if (b) b.disabled = String(e.target.value || '').trim() === '';
  });
  document.addEventListener('keydown', function (e) {
    if (e.target && e.target.id === 'smShortInput' && e.key === 'Enter') {
      e.preventDefault();
      nextQuiz();
    }
  });

  function render() {
    try {
      if (typeof renderLearn === 'function' && document.body && document.body.dataset.mode === 'learn') renderLearn();
    } catch (e) {}
  }

  window.StudyMastery = {
    view: view,
    homeBanner: homeBanner,
    syncRecord: syncRecord,
    hydrate: hydrate,
    hasProgress: hasProgress,
    passCount: passCount,
    resetUi: function () { U.screen = 'roadmap'; U.quiz = null; U.result = null; stopTimer(); },
    state: function () { return M; }
  };
})();

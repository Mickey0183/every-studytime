/* Every Studytime · 🧠 과목별 필수암기 15단계 & 80점 통과 시험 — 로직/UI
 *  - 데이터: window.STUDY_MASTERY_DATA (study-mastery-data.js) — 5과목 × 각 15단계 = 75단계
 *  - index.html(지용이 학습) 안에서 window.StudyMastery 로 호출됩니다.
 *    · StudyMastery.view()        → lv.tab === 'mastery' 화면 HTML (현재 과목 탭 S.subj 기준)
 *    · StudyMastery.homeBanner()  → 학습 홈 상단 진입 배너 HTML (현재 과목 기준)
 *    · StudyMastery.setSubject(k) → 로드맵 과목 전환 (상단 과목 탭·본문 칩 공용)
 *    · StudyMastery.syncRecord()  → 동기화 record.mastery 스냅샷 (v2 · 과목별 키)
 *    · StudyMastery.hydrate(rec)  → 서버 record.mastery 복원 (구 v1 통합 15단계 기록도 자동 이전)
 *    · StudyMastery.hasProgress() → localStateUsable() 가드용
 *  - 저장: localStorage 'jiyong.mastery.v1' (내부 v2 · 키 'eng-3' 형식) + autosync(record.mastery)
 *    · 기존 통합 1~15단계 기록(Math 1~5, Eng 6~8, Kor 9~10, Soc 11~12, Sci 13~15)은
 *      과목별 단계로 안전하게 자동 이전됩니다.
 *  - 과목마다 독립: 1단계부터 차례로 열리고, 80점 이상 통과.
 *    각 과목 3·6·9·12·15단계 마일스톤은 🎟️ 버스 티켓 +1장 (과목별 · 단계별 1회).
 */
(function () {
  'use strict';
  var D = window.STUDY_MASTERY_DATA;
  if (!D || !D.steps || !D.steps.length) return;

  var MKEY = 'jiyong.mastery.v1';
  var PASS = D.passScore || 80;
  var MILESTONES = D.milestoneSteps || [3, 6, 9, 12, 15];
  var SUBJ_ORDER = ['math', 'eng', 'kor', 'soc', 'sci'];

  /* ───────────── 단계 색인 (과목별 1~15) ───────────── */
  var STEP_BY_KEY = {}, STEPS_BY_SUBJ = {};
  D.steps.forEach(function (s) {
    if (!s.id) s.id = s.subject + '-' + s.n;
    STEP_BY_KEY[s.id] = s;
    (STEPS_BY_SUBJ[s.subject] = STEPS_BY_SUBJ[s.subject] || []).push(s);
  });
  SUBJ_ORDER.forEach(function (k) {
    (STEPS_BY_SUBJ[k] || []).sort(function (a, b) { return a.n - b.n; });
  });

  /* 기존 통합 15단계(v1) → 과목별 단계 이전 표.
     1~5 수학, 6~8 영어, 9~10 국어, 11~12 사회, 13~15 과학 → 각 과목 순서대로 */
  var LEGACY_STEP = {
    1: 'math-1', 2: 'math-2', 3: 'math-3', 4: 'math-4', 5: 'math-5',
    6: 'eng-1', 7: 'eng-2', 8: 'eng-3',
    9: 'kor-1', 10: 'kor-2',
    11: 'soc-1', 12: 'soc-2',
    13: 'sci-1', 14: 'sci-2', 15: 'sci-15'
  };
  function legacyTicketKey(n) {
    var k = LEGACY_STEP[Number(n)];
    if (!k) return null;
    return k.split('-')[0] + '-3'; /* 과목별 첫 마일스톤(3단계)으로 이전 */
  }
  function normKey(raw) {
    if (raw == null) return null;
    var s = String(raw);
    if (s.indexOf(':') >= 0) s = s.replace(':', '-');
    if (STEP_BY_KEY[s]) return s;
    if (/^\d+$/.test(s) && LEGACY_STEP[Number(s)]) return LEGACY_STEP[Number(s)];
    return null;
  }
  function normTicketKey(raw) {
    if (raw == null) return null;
    var s = String(raw);
    if (/^\d+$/.test(s)) return legacyTicketKey(s);
    if (s.indexOf(':') >= 0) s = s.replace(':', '-');
    return STEP_BY_KEY[s] ? s : null;
  }

  /* ───────────── 상태 (localStorage · v1 키 유지, 내부 v2 + 자동 이전) ───────────── */
  function loadM() {
    var out = { v: 2, steps: {}, tickets: {}, updatedAt: 0 };
    var migrated = false;
    try {
      var raw = localStorage.getItem(MKEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && typeof d === 'object') {
          if (d.steps && typeof d.steps === 'object' && !Array.isArray(d.steps)) {
            Object.keys(d.steps).forEach(function (k) {
              var nk = normKey(k);
              if (/^\d+$/.test(k)) migrated = true;
              if (nk && d.steps[k] && typeof d.steps[k] === 'object') out.steps[nk] = d.steps[k];
            });
          }
          if (d.tickets && typeof d.tickets === 'object' && !Array.isArray(d.tickets)) {
            Object.keys(d.tickets).forEach(function (k) {
              if (/^\d+$/.test(k)) migrated = true;
              var nk = normTicketKey(k);
              if (nk && d.tickets[k]) out.tickets[nk] = true;
            });
          }
          out.updatedAt = Number(d.updatedAt) || 0;
          if (Number(d.v) !== 2) migrated = true;
        }
      }
    } catch (e) {}
    /* 알 수 없는 키·카드 번호 정리 */
    Object.keys(out.steps).forEach(function (k) {
      var s = STEP_BY_KEY[k], r = out.steps[k];
      if (!s || !r || typeof r !== 'object') { delete out.steps[k]; return; }
      if (r.cards && typeof r.cards === 'object') {
        var c = {};
        for (var i = 0; i < s.cards.length; i++) { if (r.cards[i]) c[i] = true; }
        r.cards = c;
      }
    });
    Object.keys(out.tickets).forEach(function (k) { if (!STEP_BY_KEY[k]) delete out.tickets[k]; });
    if (migrated) {
      out.updatedAt = out.updatedAt || Date.now();
      try { localStorage.setItem(MKEY, JSON.stringify(out)); } catch (e) {}
    }
    return out;
  }
  var M = loadM();

  var U = { screen: 'roadmap', subj: null, key: null, hideTest: false, peek: {}, cardFocus: null, reviewCards: null, quiz: null, result: null, timer: null };

  function getS() { try { if (typeof S !== 'undefined' && S) return S; } catch (e) {} return null; }
  function activeSubj() { var s = getS(); if (s && D.subjects[s.subj]) return s.subj; if (U.subj && D.subjects[U.subj]) return U.subj; return SUBJ_ORDER[0]; }
  function curSubj() { return (U.subj && D.subjects[U.subj]) ? U.subj : activeSubj(); }
  function setSubject(subj) {
    if (!D.subjects[subj]) return false;
    U.subj = subj;
    var s = getS();
    if (s && s.subj !== subj) {
      s.subj = subj;
      try { if (typeof saveS === 'function') saveS(); } catch (e) {}
      try { document.body.dataset.subj = subj; } catch (e) {}
    }
    return true;
  }

  function saveM() {
    M.updatedAt = Date.now();
    try { localStorage.setItem(MKEY, JSON.stringify(M)); } catch (e) {}
    try { if (typeof scheduleAutoSync === 'function') scheduleAutoSync(); } catch (e) {}
  }
  function saveMLocalOnly() {
    M.updatedAt = Math.max(M.updatedAt || 0, Date.now());
    try { localStorage.setItem(MKEY, JSON.stringify(M)); } catch (e) {}
  }
  function stepRec(key) { return M.steps[key] || (M.steps[key] = {}); }
  function recOf(key) { return M.steps[key] || {}; }
  function isPassed(key) { var r = M.steps[key]; return !!(r && r.passed); }
  function stepsOf(subj) { return STEPS_BY_SUBJ[subj] || []; }
  function firstUnpassedKey(subj) {
    var list = stepsOf(subj);
    for (var i = 0; i < list.length; i++) { if (!isPassed(list[i].id)) return list[i].id; }
    return null;
  }
  function stepOpen(key) {
    var s = STEP_BY_KEY[key];
    if (!s) return false;
    if (isPassed(key)) return true;
    return firstUnpassedKey(s.subject) === key;
  }
  function passCount(subj) {
    if (subj) return stepsOf(subj).filter(function (s) { return isPassed(s.id); }).length;
    return D.steps.filter(function (s) { return isPassed(s.id); }).length;
  }
  function cardsDoneIn(key) {
    var r = M.steps[key], s = STEP_BY_KEY[key];
    if (!r || !r.cards || !s) return 0;
    var c = 0;
    for (var i = 0; i < s.cards.length; i++) { if (r.cards[i]) c++; }
    return c;
  }
  function cardsDoneTotal(subj) {
    var c = 0;
    (subj ? stepsOf(subj) : D.steps).forEach(function (s) { c += cardsDoneIn(s.id); });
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

  /* ───────────── 동기화 스냅샷 / 복원 (v2 과목별 키 + v1 호환) ───────────── */
  function syncRecord() {
    var passed = [], best = {}, cards = {}, tickets = [], bySubject = {};
    SUBJ_ORDER.forEach(function (k) { bySubject[k] = { passed: 0, total: stepsOf(k).length, cardsDone: 0 }; });
    D.steps.forEach(function (s) {
      var r = M.steps[s.id];
      if (!r) return;
      if (r.passed) { passed.push(s.id); if (bySubject[s.subject]) bySubject[s.subject].passed++; }
      if (Number(r.best) > 0) best[s.id] = Number(r.best);
      var cs = [];
      for (var i = 0; i < s.cards.length; i++) { if (r.cards && r.cards[i]) cs.push(i); }
      if (cs.length) { cards[s.id] = cs; if (bySubject[s.subject]) bySubject[s.subject].cardsDone += cs.length; }
    });
    Object.keys(M.tickets || {}).forEach(function (k) { if (M.tickets[k] && STEP_BY_KEY[k]) tickets.push(k); });
    var cd = 0;
    Object.keys(cards).forEach(function (k) { cd += cards[k].length; });
    return {
      v: 2, passed: passed, best: best, cards: cards, tickets: tickets,
      totalPassed: passed.length, cardsDone: cd, totalSteps: D.steps.length,
      bySubject: bySubject, updatedAt: M.updatedAt || 0
    };
  }
  function hydrate(rec) {
    if (!rec || typeof rec !== 'object') return false;
    var changed = false, stamp = Number(rec.updatedAt) || Date.now();
    (rec.passed || []).forEach(function (raw) {
      var k = normKey(raw);
      if (!k) return;
      var r = stepRec(k);
      if (!r.passed) { r.passed = true; changed = true; }
      if (!r.passedAt) r.passedAt = stamp;
    });
    if (rec.best && typeof rec.best === 'object') {
      Object.keys(rec.best).forEach(function (raw) {
        var k = normKey(raw);
        if (!k) return;
        var b = Math.max(0, Math.min(100, Number(rec.best[raw]) || 0));
        var r = stepRec(k);
        if (b > (Number(r.best) || 0)) { r.best = b; changed = true; }
      });
    }
    if (rec.cards && typeof rec.cards === 'object') {
      Object.keys(rec.cards).forEach(function (raw) {
        var k = normKey(raw);
        if (!k) return;
        var s = STEP_BY_KEY[k], r = stepRec(k), cur = r.cards || (r.cards = {});
        (rec.cards[raw] || []).forEach(function (rawI) {
          var i = Number(rawI);
          if (i >= 0 && i < s.cards.length && !cur[i]) { cur[i] = true; changed = true; }
        });
      });
    }
    (rec.tickets || []).forEach(function (raw) {
      var k = normTicketKey(raw);
      if (!k) return;
      if (!M.tickets[k]) { M.tickets[k] = true; changed = true; }
    });
    if (changed) {
      M.updatedAt = Math.max(M.updatedAt || 0, stamp) || Date.now();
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
      .replace(/[.,'\"’‘`~!?·:;()\[\]{}]/g, '')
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
  function nextInSubject(key) {
    var s = STEP_BY_KEY[key];
    if (!s) return null;
    var list = stepsOf(s.subject);
    for (var i = 0; i < list.length; i++) { if (list[i].id === key) return list[i + 1] || null; }
    return null;
  }

  /* ───────────── 과목별 15단계 로드맵 ───────────── */
  function subjectChipsHtml(subj) {
    return '<div class="sm-subjchips" role="group" aria-label="과목별 필수암기 15단계">'
      + SUBJ_ORDER.map(function (k) {
        var sj = D.subjects[k];
        if (!sj) return '';
        return '<button type="button" class="sm-subjchip sj-' + k + (k === subj ? ' on' : '') + '" data-act="smsubj" data-s="' + k + '" aria-pressed="' + (k === subj) + '">'
          + sj.icon + ' ' + sj.name + ' <small>' + passCount(k) + '/' + stepsOf(k).length + '</small></button>';
      }).join('') + '</div>';
  }
  function stepCardHtml(s) {
    var key = s.id, passed = isPassed(key), open = stepOpen(key);
    var r = recOf(key);
    var cls = passed ? 'passed' : (open ? 'open' : 'locked');
    var status = passed
      ? '<span class="sm-st pass">✅ 통과</span>'
      : (open ? '<span class="sm-st open">🔓 도전 가능</span>' : '<span class="sm-st locked">🔒 이전 단계 통과 필요</span>');
    var best = (Number(r.best) > 0) ? '<span class="sm-best">최고 ' + Number(r.best) + '점</span>' : '';
    var ms = isMilestone(s.n)
      ? '<span class="sm-ms' + (M.tickets[key] ? ' got' : '') + '">🎟️ +1' + (M.tickets[key] ? ' 획득' : '') + '</span>'
      : '';
    var sj = subjOf(s);
    var cardN = cardsDoneIn(key);
    return '<button type="button" class="sm-step ' + cls + ' sj-' + s.subject + '" data-act="smopen" data-key="' + key + '"'
      + (open ? '' : ' aria-disabled="true"') + ' aria-label="' + s.n + '단계 ' + h(s.title) + '">'
      + '<span class="sm-num">' + s.n + '</span>'
      + '<span class="sm-sj">' + sj.icon + ' ' + sj.name + ' · ' + s.n + '/15</span>'
      + '<b class="sm-title">' + h(s.title) + '</b>'
      + '<span class="sm-meta">' + ms + status + best + '</span>'
      + '<span class="sm-subline">📖 카드 ' + cardN + '/' + s.cards.length + ' · 📝 ' + s.quiz.length + '문항</span>'
      + '<span class="sm-stamp" aria-hidden="true">통과</span>'
      + '</button>';
  }
  function roadmapHtml() {
    var subj = curSubj(), sj = D.subjects[subj], list = stepsOf(subj);
    var passed = passCount(subj), total = list.length, nextKey = firstUnpassedKey(subj);
    var nextStep = nextKey ? STEP_BY_KEY[nextKey] : null;
    var pct = total ? Math.round(passed / total * 100) : 0;
    var qTotal = list.reduce(function (a, s) { return a + s.quiz.length; }, 0);
    return '<section class="sm-hero sj-' + subj + '">'
      + subjectChipsHtml(subj)
      + '<div class="sm-eyebrow">MUST-MEMORIZE · ' + sj.name.toUpperCase() + ' 15 STEPS · PASS 80</div>'
      + '<h1>' + sj.icon + ' ' + sj.name + ' 필수암기 15단계</h1>'
      + '<p class="sm-sub">' + sj.name + ' 핵심 개념을 암기 카드로 외우고 → <b>단계 시험</b>에서 <b>80점 이상</b>이면 통과! ' + sj.name + ' <b>1단계부터 차례대로</b> 열려요.</p>'
      + '<div class="sm-progrow"><div class="sm-pbar lg"><i style="width:' + pct + '%"></i></div><b class="sm-prognum">' + passed + ' / ' + total + ' 통과</b></div>'
      + '<div class="sm-chips">'
      + '<span class="sm-chip">📖 ' + sj.name + ' 암기 카드 ' + cardsDoneTotal(subj) + '장 외웠어요</span>'
      + '<span class="sm-chip">📝 시험 ' + qTotal + '문항</span>'
      + '<span class="sm-chip gold">🎟️ 3·6·9·12·15단계 통과 → 버스 티켓 +1장</span>'
      + '</div>'
      + (nextStep
        ? '<button type="button" class="btn primary sm-cta" data-act="smopen" data-key="' + nextKey + '">' + nextStep.n + '단계 도전하기 →</button>'
        : '<div class="sm-allpass">🏆 ' + sj.icon + ' ' + sj.name + ' 15단계를 모두 통과했어요! 아무 단계나 골라 복습·재시험해도 돼요.</div>')
      + '</section>'
      + '<div class="sm-sec sj-' + subj + '"><span class="sm-secic">' + sj.icon + '</span><b>' + sj.name + ' 15단계</b>'
      + '<span class="sm-secrange">1~15단계</span><span class="sm-seccnt">' + passed + ' / ' + total + ' 통과</span></div>'
      + '<div class="sm-grid">' + list.map(stepCardHtml).join('') + '</div>';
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
    var s = STEP_BY_KEY[U.key];
    if (!s) { U.screen = 'roadmap'; return roadmapHtml(); }
    var r = recOf(s.id), n = s.cards.length, done = cardsDoneIn(s.id);
    var sj = subjOf(s);
    var needQ = Math.ceil(s.quiz.length * PASS / 100);
    var passedNote = isPassed(s.id)
      ? '✅ 이미 통과한 단계예요 (최고 ' + (Number(r.best) || 0) + '점) · 언제든 다시 복습하고 재시험해도 돼요!'
      : '📝 시험은 ' + s.quiz.length + '문항, ' + needQ + '문항 이상 맞히면 <b>80점 통과</b>!';
    var reviewNote = (U.reviewCards && U.reviewCards.length)
      ? '<div class="sm-reviewnote">🔎 틀린 개념 카드 ' + U.reviewCards.length + '장을 표시했어요. 노란 테두리 카드부터 복습해요!</div>'
      : '';
    return '<div class="sm-head">'
      + '<div class="sm-backrow"><button type="button" class="back" data-act="smroad">← ' + sj.name + ' 15단계 로드맵</button>'
      + '<button type="button" class="back sub" data-act="smtab" data-tab="learn">📖 단원 학습</button></div>'
      + '<div class="sm-stephead sj-' + s.subject + '">'
      + '<div class="sm-badges"><span class="sm-badge">' + sj.name + ' ' + s.n + '단계</span><span class="sm-badge sj">' + sj.icon + ' ' + sj.name + '</span>'
      + (isMilestone(s.n) ? '<span class="sm-badge gold">🎟️ 마일스톤 · 통과 시 버스 티켓 +1장</span>' : '')
      + (isPassed(s.id) ? '<span class="sm-badge pass">✅ 통과 완료</span>' : '')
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
      + '<button type="button" class="btn primary wide sm-testbtn" data-act="smstart" data-key="' + s.id + '">'
      + '📝 ' + sj.name + ' ' + s.n + '단계 시험 보기 (' + s.quiz.length + '문항 · 80점 이상 통과)</button>'
      + '<div class="sm-ctasmall">' + passedNote + '</div>'
      + '</div>';
  }

  /* ───────────── 시험 화면 ───────────── */
  var CIRCLED = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];
  function quizHtml() {
    var qz = U.quiz;
    if (!qz) { U.screen = 'roadmap'; return roadmapHtml(); }
    var s = STEP_BY_KEY[qz.key];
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
      + '<span class="sm-qbadge sj-' + s.subject + '">' + sj.name + ' ' + s.n + '단계 · ' + sj.icon + ' 시험</span>'
      + '<div class="sm-qtools"><span class="sm-timer" aria-label="걸린 시간">⏱ <b id="smTimer">' + fmtTime(elapsed) + '</b></span>'
      + '<button type="button" class="sm-quit" data-act="smquit">✕ 그만두기</button></div>'
      + '</div>'
      + '<div class="sm-qprog"><div class="sm-pbar"><i style="width:' + pct + '%"></i></div>'
      + '<span class="sm-qcount">문제 <b>' + (i + 1) + '</b> / ' + total + '</span></div>'
      + '</div>'
      + '<div class="sm-qcard">'
      + '<div class="sm-qmeta"><span class="sm-qtype ' + (q.type === 'choice' ? 'c' : 's') + '">' + (q.type === 'choice' ? '객관식' : '단답형') + '</span>'
      + '<span class="sm-qno">' + sj.name + ' ' + s.n + '단계 · ' + (i + 1) + '번 문제</span></div>'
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

  function startQuiz(key) {
    var s = STEP_BY_KEY[key];
    if (!s) return;
    if (!stepOpen(key)) { toastMsg('🔒 이전 단계를 먼저 통과하면 열려요!'); return; }
    U.subj = s.subject; U.key = key;
    U.screen = 'quiz';
    U.result = null;
    U.hideTest = false;
    U.peek = {};
    U.cardFocus = null;
    U.reviewCards = null;
    U.quiz = { key: key, i: 0, answers: new Array(s.quiz.length).fill(null), startAt: Date.now() };
    render();
    top();
    if (s.quiz[0].type === 'short') focusShort();
  }
  function nextQuiz() {
    var qz = U.quiz;
    if (!qz) return;
    var s = STEP_BY_KEY[qz.key], q = s.quiz[qz.i], a = qz.answers[qz.i];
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
    var s = STEP_BY_KEY[qz.key], sj = subjOf(s);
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
    var r = stepRec(s.id);
    var wasPassed = !!r.passed;
    var prevBest = Number(r.best) || 0;
    r.attempts = (Number(r.attempts) || 0) + 1;
    r.last = score;
    if (score > prevBest) r.best = score;
    r.updatedAt = now;
    var newPass = passed && !wasPassed;
    if (passed) { r.passed = true; if (!r.passedAt) r.passedAt = now; }
    var ticket = false;
    if (passed && isMilestone(s.n) && !M.tickets[s.id]) { M.tickets[s.id] = true; ticket = true; }
    U.result = {
      key: s.id, subj: s.subject, n: s.n, correct: correct, total: total, score: score, passed: passed,
      newPass: newPass, wasPassed: wasPassed, prevBest: prevBest, best: Number(r.best) || score,
      ticket: ticket, review: review, wrongCards: wrongCards, elapsed: now - qz.startAt
    };
    U.quiz = null;
    U.screen = 'result';
    saveM();
    if (ticket) {
      try { if (typeof addTickets === 'function') addTickets(1, '필수암기 ' + sj.name + ' ' + s.n + '단계 통과'); } catch (e) {}
      saveM();
    }
    try { if (typeof ding === 'function') ding(passed); } catch (e) {}
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function resultHtml() {
    var R = U.result;
    if (!R) { U.screen = 'roadmap'; return roadmapHtml(); }
    var s = STEP_BY_KEY[R.key], sj = subjOf(s);
    var next = nextInSubject(R.key);
    var nextOpen = next && stepOpen(next.id) && !isPassed(next.id);
    var allDone = passCount(s.subject) === stepsOf(s.subject).length;
    var wrongN = R.review.filter(function (x) { return !x.ok; }).length;
    var passHead, passSub;
    if (R.passed) {
      if (R.n === stepsOf(s.subject).length) { passHead = '🏆 ' + sj.name + ' 15단계 마스터 달성!'; passSub = sj.icon + ' ' + sj.name + ' 필수암기 15단계를 모두 통과했어요!'; }
      else if (nextOpen) { passHead = '🎉 통과! ' + sj.name + ' ' + next.n + '단계가 열렸어요'; passSub = '다음 단계의 암기 카드를 펼쳐 보세요!'; }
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
        + (x.ok ? '' : '<div class="sm-rvact"><button type="button" class="sm-mini" data-act="smcards" data-key="' + R.key + '" data-card="' + x.card + '">📖 이 개념 카드 다시 보기</button></div>')
        + '</div>';
    }).join('');
    return '<div class="sm-result">'
      + '<div class="sm-scorecard ' + (R.passed ? 'pass' : 'fail') + '">'
      + '<div class="sm-ring" style="--p:' + R.score + '%"><div class="in"><b>' + R.score + '</b><span>점 / 100</span></div></div>'
      + '<div class="sm-rtext">'
      + (R.passed ? '<div class="sm-stamp2">통과</div>' : '')
      + '<div class="sm-rtag">' + sj.name + ' ' + R.n + '단계 · ' + sj.icon + ' 시험</div>'
      + '<h2>' + passHead + '</h2>'
      + '<p class="sm-rsub">' + passSub + '</p>'
      + '<div class="sm-rmeta">' + R.correct + ' / ' + R.total + '문항 정답 · ⏱ ' + fmtTime(R.elapsed) + ' · 최고 점수 ' + R.best + '점</div>'
      + (R.ticket ? '<div class="sm-ticket">🎟️ 마일스톤 달성! 버스 티켓 +1장 획득!</div>' : '')
      + (R.passed && isMilestone(R.n) && !R.ticket && M.tickets[R.key] ? '<div class="sm-ticket got">🎟️ 이 단계의 버스 티켓은 이미 받았어요</div>' : '')
      + '<div class="sm-ractions">'
      + (R.passed
        ? (nextOpen ? '<button type="button" class="btn primary" data-act="smopen" data-key="' + next.id + '">' + next.n + '단계 도전 →</button>' : '')
        : '<button type="button" class="btn primary" data-act="smstart" data-key="' + R.key + '">📝 재시험 보기</button>')
      + '<button type="button" class="btn ghost" data-act="smcards" data-key="' + R.key + '">📖 암기 카드 다시 보기</button>'
      + '<button type="button" class="btn ghost" data-act="smroad">🗺️ 로드맵</button>'
      + '</div>'
      + '</div></div>'
      + (R.passed ? '' : '<div class="sm-failcta">'
        + '<div class="sm-failmsg">❌ 틀린 문제 <b>' + wrongN + '개</b> · 아래 <b>오답 해설</b>을 읽고, 틀린 개념 카드를 먼저 복습해요!</div>'
        + '<div class="sm-failbtns">'
        + '<button type="button" class="btn primary" data-act="smreview" data-key="' + R.key + '">📖 틀린 개념 카드 바로 복습 (' + R.wrongCards.length + '장)</button>'
        + '<button type="button" class="btn ghost" data-act="smstart" data-key="' + R.key + '">📝 재시험 보기</button>'
        + '</div></div>')
      + '<h3 class="sm-rvtitle">📋 채점 결과 · 오답 해설 <span>' + (R.total - R.correct) + '개 틀림</span></h3>'
      + '<div class="sm-rvlist">' + reviewHtml + '</div>'
      + (allDone ? '<div class="sm-allpass" style="margin-top:16px">🏆 ' + sj.icon + ' ' + sj.name + ' 15단계를 모두 통과했어요! 어떤 단계든 다시 복습하고 재시험해 볼 수 있어요.</div>' : '')
      + '</div>';
  }

  /* ───────────── 진입 화면 ───────────── */
  function view() {
    if (U.screen === 'quiz') { if (U.quiz) startTimer(); else U.screen = 'roadmap'; }
    else stopTimer();
    if (!U.subj || !D.subjects[U.subj]) U.subj = activeSubj();
    if (U.screen === 'cards') return cardsHtml();
    if (U.screen === 'quiz') return quizHtml();
    if (U.screen === 'result') return resultHtml();
    return roadmapHtml();
  }
  function homeBanner() {
    var subj = activeSubj(), sj = D.subjects[subj], list = stepsOf(subj);
    var passed = passCount(subj), total = list.length, nextKey = firstUnpassedKey(subj);
    var next = nextKey ? STEP_BY_KEY[nextKey] : null;
    var pct = total ? Math.round(passed / total * 100) : 0;
    return '<section class="sm-banner sj-' + subj + '" aria-label="' + sj.name + ' 필수암기 15단계">'
      + '<div class="sm-banner-l"><span class="sm-banner-ic">🧠</span>'
      + '<div class="sm-banner-tx"><b>' + sj.icon + ' ' + sj.name + ' 필수암기 15단계 <em>80점↑ 통과</em></b>'
      + '<span>' + sj.name + ' 과목 15단계 · <b>' + passed + '/' + total + '</b> 통과'
      + (next ? ' · 다음은 <b>' + next.n + '단계</b>' : ' · 🏆 모두 통과!') + '</span></div></div>'
      + '<div class="sm-banner-r"><div class="sm-pbar"><i style="width:' + pct + '%"></i></div>'
      + '<button type="button" class="btn primary sm-banner-btn" data-act="smenter">'
      + (next ? next.n + '단계 도전 →' : '복습하러 가기 →') + '</button></div>'
      + '</section>';
  }

  /* ───────────── 이벤트 ───────────── */
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act') || '';
    if (act.indexOf('sm') !== 0) return;

    function keyFromEl() {
      var k = t.getAttribute('data-key');
      if (k) return normKey(k);
      var n = t.getAttribute('data-n');
      if (n) { var sj = t.getAttribute('data-s') || curSubj(); return normKey(sj + '-' + Number(n)); }
      return null;
    }

    if (act === 'smenter') {
      try {
        var cs = activeSubj();
        if (typeof lv !== 'undefined') { lv.tab = 'mastery'; lv.unit = null; lv.review = null; }
        U.subj = cs;
        U.screen = 'roadmap'; U.quiz = null; U.result = null;
        if (typeof renderAll === 'function') renderAll();
      } catch (err) {}
      top();
      return;
    }
    if (act === 'smsubj') {
      var sk = t.getAttribute('data-s');
      if (!D.subjects[sk]) return;
      setSubject(sk);
      U.screen = 'roadmap'; U.key = null; U.quiz = null; U.result = null; U.reviewCards = null; U.cardFocus = null;
      stopTimer();
      try { if (typeof renderAll === 'function') renderAll(); else render(); } catch (err) {}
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
      var key = keyFromEl();
      if (!key) return;
      if (!stepOpen(key)) { toastMsg('🔒 이전 단계를 먼저 통과하면 열려요!'); return; }
      var s = STEP_BY_KEY[key];
      U.subj = s.subject; U.key = key; U.screen = 'cards'; U.peek = {}; U.hideTest = false;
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
      var ck = keyFromEl();
      if (!ck) return;
      var cardAttr = t.getAttribute('data-card');
      var cs2 = STEP_BY_KEY[ck];
      U.subj = cs2.subject; U.key = ck; U.screen = 'cards'; U.peek = {}; U.hideTest = false; U.quiz = null;
      U.reviewCards = null;
      U.cardFocus = (cardAttr != null && cardAttr !== '') ? Number(cardAttr) : null;
      render(); top();
      if (U.cardFocus != null) focusEl('.sm-flash.focus', 60);
      return;
    }
    if (act === 'smmem') {
      if (!U.key) return;
      var i = Number(t.getAttribute('data-i'));
      var sm = STEP_BY_KEY[U.key];
      if (!sm || !(i >= 0 && i < sm.cards.length)) return;
      var r = stepRec(sm.id);
      r.cards = r.cards || {};
      if (r.cards[i]) delete r.cards[i]; else r.cards[i] = true;
      r.updatedAt = Date.now();
      saveM(); render();
      if (cardsDoneIn(sm.id) === sm.cards.length) toastMsg('🎉 암기 카드를 다 외웠어요! 이제 시험에 도전해 봐요!');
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
      var stKey = keyFromEl();
      if (stKey) startQuiz(stKey);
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
      var qk = U.quiz ? U.quiz.key : U.key;
      stopTimer();
      U.quiz = null; U.screen = 'cards'; U.key = qk;
      render(); top();
      toastMsg('시험을 그만뒀어요. 언제든 다시 도전할 수 있어요!');
      return;
    }
    if (act === 'smreview') {
      if (!U.result) return;
      U.key = U.result.key; U.subj = U.result.subj;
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
    setSubject: setSubject,
    currentSubject: curSubj,
    syncRecord: syncRecord,
    hydrate: hydrate,
    hasProgress: hasProgress,
    passCount: passCount,
    resetUi: function () { U.screen = 'roadmap'; U.quiz = null; U.result = null; stopTimer(); },
    state: function () { return M; }
  };
})();

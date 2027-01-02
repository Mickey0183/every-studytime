/* ═══════════════════════════════════════════════════════════════════
 * Every Studytime · 🔥 스파르타 영단어 (Sparta Vocab)
 *  - 하루 목표: 새 단어 15개 + 누적 복습 5개 = 20단어
 *  - Step 1 스파르타 단어 시험 먼저(기본: 영어로 단어 쓰기 집중)
 *    → Step 2 100% 통과까지 오답 드릴(2번 따라 쓰기) & 무한 재시험
 *    · 시험 화면의 '📖 단어장 먼저 보기'로 암기 카드를 미리 볼 수도 있음
 *  - localStorage 'jiyong.vocab.v1' + record.vocab(autosync) 연동
 *  - index.html(학습 사이트) 안에서 window.SV 로 호출됩니다.
 * ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var D = window.SPARTA_VOCAB_DATA;
  if (!D) { console.warn('[SV] SPARTA_VOCAB_DATA 가 없어요.'); return; }
  var WORDS = D.words, DAYS = D.days, BY_ID = D.byId;
  var TOTAL_DAYS = D.totalDays, TOTAL_WORDS = D.totalWords;
  var NEW_PER_DAY = 15, REVIEW_PER_DAY = 5, TOTAL_Q = NEW_PER_DAY + REVIEW_PER_DAY;
  var SVKEY = 'jiyong.vocab.v1';
  var SV_SESSION_KEY = 'jiyong.vocab.session.v1';          /* 진행 중인 시험 세션(이어서 풀기) 미러 */
  var SV_WEAK_SESSION_KEY = 'jiyong.vocab.weaksession.v1'; /* 진행 중인 약점 미니 테스트 세션 */
  var resumePrompt = false;                                /* 새로 열었을 때 '이어서 풀기 / 새로 시작' 배너 표시 여부 */
  var DRILL_TIMES = 2;               /* 틀린 단어는 철자를 2번 따라 써야 통과 */

  /* ───────────── 공용 도우미 ───────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayKey() { return ymd(new Date()); }
  function parseYmd(k) {
    var p = String(k || '').split('-');
    if (p.length !== 3) return null;
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return isNaN(d.getTime()) ? null : d;
  }
  function dateAdd(k, n) { var d = parseYmd(k); if (!d) return k; d.setDate(d.getDate() + n); return ymd(d); }
  function daysAgo(fromKey, toKey) {
    var a = parseYmd(fromKey), b = parseYmd(toKey);
    if (!a || !b) return 999;
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }
  function hashStr(s) {
    var h = 2166136261;
    s = String(s);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffleSeeded(arr, rnd) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1)); var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }
  function uniq(arr) { var out = [], seen = {}; arr.forEach(function (x) { if (!seen[x]) { seen[x] = 1; out.push(x); } }); return out; }
  function dayTitle(n) { var d = DAYS[n - 1]; return d ? d.title : ''; }
  function wordsOfDay(n) { return WORDS.filter(function (w) { return w.day === n; }); }
  function normAnswer(s) { return String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, ' '); }
  function normSpell(s) { return String(s == null ? '' : s).trim().toLowerCase().replace(/[^a-z]/g, ''); }

  /* ───────────── 저장 상태 ─────────────
   * state = {
   *   cursor: 다음에 배울 Day 번호,
   *   prog: { wordId: { r:맞힌수, w:틀린수, crun:연속 맞힘, seen:학습함, last:'YYYY-MM-DD', star:헷갈려요 } },
   *   passed: { 'YYYY-MM-DD': true },   // 그날 스파르타 영단어 100% 통과
   *   days: { 'YYYY-MM-DD': { day, newIds, reviewIds, stage, questions, answers, ... } }
   * }
   */
  function blankState() { return { ver: 1, cursor: 1, prog: {}, passed: {}, days: {}, testMode: 'spell' }; }
  function loadState() {
    var s = blankState();
    try {
      var raw = localStorage.getItem(SVKEY);
      if (!raw) return s;
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return s;
      s.cursor = (+d.cursor >= 1) ? (+d.cursor | 0) : 1;
      s.prog = (d.prog && typeof d.prog === 'object') ? d.prog : {};
      s.passed = (d.passed && typeof d.passed === 'object') ? d.passed : {};
      s.days = (d.days && typeof d.days === 'object') ? d.days : {};
      /* 시험 방식: 기본은 '영어로 단어 쓰기 집중'(spell 20문제), 필요하면 'mixed'(4지선다+철자) */
      s.testMode = (d.testMode === 'mixed') ? 'mixed' : 'spell';
    } catch (e) { return s; }
    return s;
  }
  var state = loadState();

  function saveState() {
    /* 오래된 날짜 세션은 최근 12일만 남긴다 */
    try {
      var keys = Object.keys(state.days).sort();
      while (keys.length > 12) { delete state.days[keys.shift()]; }
    } catch (e) {}
    try { localStorage.setItem(SVKEY, JSON.stringify(state)); } catch (e) {}
    syncSessionMirror();
  }
  function pget(id) { return state.prog[id] || null; }
  function ensureP(id) {
    var p = state.prog[id];
    if (!p) { p = state.prog[id] = { r: 0, w: 0, crun: 0, seen: 0, last: '', star: false }; }
    p.r = p.r || 0; p.w = p.w || 0; p.crun = p.crun || 0; p.seen = p.seen || 0;
    if (!p.last) p.last = '';
    return p;
  }
  function isWeakId(id) {
    var p = state.prog[id];
    return !!(p && p.w > 0 && (p.crun || 0) < 2);
  }
  function weakWords() {
    return WORDS.filter(function (w) { return isWeakId(w.id); }).sort(function (a, b) {
      var pa = pget(a.id) || {}, pb = pget(b.id) || {};
      if ((pb.w || 0) !== (pa.w || 0)) return (pb.w || 0) - (pa.w || 0);
      if ((pa.crun || 0) !== (pb.crun || 0)) return (pa.crun || 0) - (pb.crun || 0);
      return String(pa.last || '').localeCompare(String(pb.last || ''));
    });
  }
  function learnedCount() {
    var n = 0;
    Object.keys(state.prog).forEach(function (id) {
      var p = state.prog[id];
      if (p && ((p.seen || 0) > 0 || ((p.r || 0) + (p.w || 0)) > 0)) n++;
    });
    return n;
  }
  function masteryOf(id) {
    var p = state.prog[id];
    if (!p || (!p.seen && !p.r && !p.w)) return 0;
    if ((p.w || 0) > 0 && (p.crun || 0) < 2) return 1;      /* 약점 · 연습 중 */
    if ((p.r || 0) >= 3 && (p.crun || 0) >= 2) return 3;    /* 숙련 */
    if ((p.r || 0) >= 1) return 2;                           /* 익숙 */
    return 1;
  }
  function masteryLabel(m) { return ['새 단어', '연습 중', '익숙함', '숙련'][m] || '새 단어'; }

  function recordAnswer(wid, ok) {
    var p = ensureP(wid);
    p.seen = (p.seen || 0) + 1;
    p.last = todayKey();
    if (ok) { p.r = (p.r || 0) + 1; p.crun = (p.crun || 0) + 1; }
    else { p.w = (p.w || 0) + 1; p.crun = 0; }
  }
  function touchSeen(wid) {
    var p = ensureP(wid); var changed = false;
    if (!p.seen) { p.seen = 1; changed = true; }
    if (!p.last) { p.last = todayKey(); changed = true; }
    if (changed) saveState();
  }

  /* ───────────── 오늘의 20단어 설계 (새 15 + 복습 5) ───────────── */
  function dayNoFromCursor() {
    var c = state.cursor || 1;
    return ((c - 1) % TOTAL_DAYS) + 1;
  }
  /* 복습 5개: ① 약점 단어(틀린 적 있고 연속 2회 미만) → ② ⭐헷갈려요 → ③ 1·3·7일 전 학습 단어 → ④ 최근 학습 단어 순 */
  function pickReview(newIds, dayNo, dateKey) {
    var newSet = {}; newIds.forEach(function (id) { newSet[id] = 1; });
    var learned = WORDS.filter(function (w) {
      if (newSet[w.id]) return false;
      if (w.day >= dayNo) return false;                 /* 이전 Day 단어만 누적 복습 대상 */
      var p = state.prog[w.id];
      return !!(p && ((p.seen || 0) > 0 || ((p.r || 0) + (p.w || 0)) > 0));
    });
    var picked = [];
    function add(id) { if (picked.length < REVIEW_PER_DAY && picked.indexOf(id) < 0 && !newSet[id]) picked.push(id); }

    /* ① 약점 단어 — 틀린 횟수가 많고 최근에 틀린 것부터 */
    learned.filter(function (w) { return isWeakId(w.id); })
      .sort(function (a, b) {
        var pa = pget(a.id) || {}, pb = pget(b.id) || {};
        if ((pb.w || 0) !== (pa.w || 0)) return (pb.w || 0) - (pa.w || 0);
        var ta = pa.last || '', tb = pb.last || '';
        return ta < tb ? 1 : (ta > tb ? -1 : 0);
      }).forEach(function (w) { add(w.id); });

    /* ② ⭐ 헷갈려요 체크한 단어 */
    learned.filter(function (w) { var p = pget(w.id); return p && p.star && !isWeakId(w.id); })
      .forEach(function (w) { add(w.id); });

    /* ③ 1일 · 3일 · 7일 전에 마지막으로 학습한 단어 */
    [1, 3, 7].forEach(function (off) {
      if (picked.length >= REVIEW_PER_DAY) return;
      var key = dateAdd(dateKey, -off);
      learned.filter(function (w) { var p = pget(w.id); return p && p.last === key; })
        .forEach(function (w) { add(w.id); });
    });

    /* ④ 그 밖의 배운 단어 — 마지막 학습이 오래된 순 → 틀린 횟수 많은 순 */
    if (picked.length < REVIEW_PER_DAY) {
      learned.slice().sort(function (a, b) {
        var pa = pget(a.id) || {}, pb = pget(b.id) || {};
        var la = pa.last || '0000', lb = pb.last || '0000';
        if (la !== lb) return la < lb ? -1 : 1;
        return (pb.w || 0) - (pa.w || 0);
      }).forEach(function (w) { add(w.id); });
    }

    /* ⑤ 첫날(배운 단어가 없을 때) — 오늘 새 단어 중 5개를 '첫날 보너스 복습'으로 한 번 더 */
    var cold = false;
    if (picked.length < REVIEW_PER_DAY) {
      cold = true;
      var step = Math.max(1, Math.floor(newIds.length / Math.max(1, REVIEW_PER_DAY)));
      for (var i = newIds.length - 1; i >= 0 && picked.length < REVIEW_PER_DAY; i -= step) {
        if (picked.indexOf(newIds[i]) < 0) picked.push(newIds[i]);
      }
      for (var j = 0; j < newIds.length && picked.length < REVIEW_PER_DAY; j++) {
        if (picked.indexOf(newIds[j]) < 0) picked.push(newIds[j]);
      }
    }
    return { ids: picked.slice(0, REVIEW_PER_DAY), cold: cold };
  }

  function makeQuestions(wordIds, newCount, seedStr, mode) {
    var rnd = mulberry32(hashStr(seedStr));
    var m = (mode === 'mixed') ? 'mixed' : 'spell';
    if (m === 'spell') {
      /* ✍️ 영어로 단어 쓰기 집중 — 20문제 모두 철자 쓰기 */
      return shuffleSeeded(wordIds.map(function (id) { return { wid: id, type: 'spell' }; }), rnd);
    }
    var newTypes = ['spell', 'spell', 'spell', 'spell', 'en2ko', 'en2ko', 'en2ko', 'en2ko', 'en2ko', 'en2ko', 'ko2en', 'ko2en', 'ko2en', 'ko2en', 'ko2en'];
    var rvTypes = ['spell', 'spell', 'en2ko', 'en2ko', 'ko2en'];
    shuffleSeeded(newTypes, rnd); shuffleSeeded(rvTypes, rnd);
    var seenWT = {};
    var qs = wordIds.map(function (id, i) {
      var t = (i < newCount) ? newTypes[i % newTypes.length] : rvTypes[(i - newCount) % rvTypes.length];
      var w = BY_ID[id];
      var key = normSpell(w.word) + ':' + t;
      var guard = 0;
      while (seenWT[key] && guard++ < 3) {
        t = (t === 'en2ko') ? 'ko2en' : (t === 'ko2en' ? 'spell' : 'en2ko');
        key = normSpell(w.word) + ':' + t;
      }
      seenWT[key] = 1;
      return { wid: id, type: t };
    });
    return shuffleSeeded(qs, rnd);
  }
  function makeRetest(wrongIds, round, seedStr) {
    var rnd = mulberry32(hashStr(seedStr + ':' + round));
    var qs = wrongIds.map(function (id, i) {
      var t;
      if (i % 2 === 0) t = 'spell';                       /* 재시험은 철자 쓰기를 우선! */
      else t = (round % 2 === 0) ? 'en2ko' : 'ko2en';
      return { wid: id, type: t };
    });
    return shuffleSeeded(qs, rnd);
  }
  function buildDay(dayNo, dateKey, forceOpen) {
    var dw = wordsOfDay(dayNo);
    var newIds = dw.map(function (w) { return w.id; });
    var rv = pickReview(newIds, dayNo, dateKey);
    var wordIds = newIds.concat(rv.ids);
    /* forceOpen: Day 직접 전환 — 오늘 이미 통과했어도 잠그지 않고 새 Day를 시험 단계로 바로 연다.
       단, 오늘 첫 통과 티켓은 이미 지급됐으므로 ticketGiven=true로 중복 지급을 막는다. */
    var dayPassedBefore = !!(state.passed && state.passed[dateKey]);
    var passedAlready = !forceOpen && dayPassedBefore;
    var d = {
      day: dayNo, date: dateKey, newIds: newIds, reviewIds: rv.ids, reviewCold: rv.cold,
      dataVer: 2,                                     /* v2: 학습장(암기 카드) 대신 스파르타 단어 시험부터 시작 */
      stage: passedAlready ? 'done' : 'test',
      mem: { i: 0, back: false, list: false },
      testMode: (state.testMode === 'mixed') ? 'mixed' : 'spell',
      questions: makeQuestions(wordIds, newIds.length, dateKey + ':' + dayNo, state.testMode),
      qIndex: 0, answers: {},
      retries: 0, attempts: 0, retest: null,
      wrongIds: [], drillIndex: 0, drill: {}, drillDone: {}, drillHint: {},
      memFrom: null,                                   /* 📖 단어장 먼저 보기로 잠시 멈출 때 돌아올 단계 */
      passed: passedAlready, passedAt: passedAlready ? new Date().toISOString() : null,
      ticketGiven: dayPassedBefore
    };
    return d;
  }
  function getDay(dateKey) {
    dateKey = dateKey || todayKey();
    var d = state.days[dateKey];
    if (!d) { d = state.days[dateKey] = buildDay(dayNoFromCursor(), dateKey); saveState(); }
    /* 필수 필드 보정 (구버전/부분 복원 대비) */
    if (!d.mem || typeof d.mem !== 'object') d.mem = { i: 0, back: false, list: false };
    /* v2(시험 먼저) 마이그레이션: 구버전 당일 세션(암기 카드/cards 단계·옛 단어 응답)은
       같은 단어 ID(d01-01~d21-15)를 그대로 쓰므로 시험 단계로 깔끔하게 다시 연다. */
    if (d.dataVer !== 2) {
      d.dataVer = 2;
      if (!d.passed) {
        d.stage = 'test'; d.qIndex = 0; d.answers = {};
        d.retest = null; d.retries = 0;
        d.wrongIds = []; d.drillIndex = 0; d.drill = {}; d.drillDone = {}; d.drillHint = {};
      }
      saveState();
    }
    if (!d.answers || typeof d.answers !== 'object') d.answers = {};
    if (!d.drill || typeof d.drill !== 'object') d.drill = {};
    if (!d.drillDone || typeof d.drillDone !== 'object') d.drillDone = {};
    if (!d.drillHint || typeof d.drillHint !== 'object') d.drillHint = {};
    if (!Array.isArray(d.wrongIds)) d.wrongIds = [];
    if (!Array.isArray(d.questions) || !d.questions.length) {
      var ids = (d.newIds || []).concat(d.reviewIds || []);
      d.testMode = (state.testMode === 'mixed') ? 'mixed' : 'spell';
      d.questions = makeQuestions(ids, (d.newIds || []).length, dateKey + ':' + d.day, d.testMode);
    }
    /* 구버전 오늘 세션 보정: 시험방식 표시가 없으면
       - 아직 한 문제도 안 풀었으면 새 기본값(철자 쓰기 집중)으로 다시 만들고
       - 이미 풀고 있으면 기존 문제 성격을 그대로 표시한다 */
    if (!d.testMode) {
      var wantMode = (state.testMode === 'mixed') ? 'mixed' : 'spell';
      var noAns = !d.answers || !Object.keys(d.answers).length;
      if (noAns && (d.stage === 'memorize' || d.stage === 'test')) {
        d.testMode = wantMode;
        d.questions = makeQuestions((d.newIds || []).concat(d.reviewIds || []), (d.newIds || []).length, dateKey + ':' + d.day + ':' + wantMode, wantMode);
        d.qIndex = 0; d.answers = {};
      } else {
        d.testMode = (d.questions && d.questions.some(function (q) { return q.type !== 'spell'; })) ? 'mixed' : 'spell';
      }
    }
    return d;
  }
  /* 시험 방식 전환 — 바꾸면 오늘 문제를 새 방식으로 다시 만든다
     · 진행 중(푼 문제가 있음)이면 바로 초기화하지 않고 확인 모달을 거친다 */
  function applyTestMode(mode, opts) {
    opts = opts || {};
    var m = (mode === 'mixed') ? 'mixed' : 'spell';
    var d = getDay(todayKey());
    if (d.testMode !== m) {
      if (!d.passed && (isQuizActive(d) || hasAnswers(d)) && !opts.force) {
        openGuard('mode', quizProgress(d), function () { applyTestMode(mode, { force: true, silent: !!opts.silent }); });
        return (state.testMode === 'mixed') ? 'mixed' : 'spell';
      }
      state.testMode = m;
      d.testMode = m;
      d.questions = makeQuestions((d.newIds || []).concat(d.reviewIds || []), (d.newIds || []).length, (d.date || todayKey()) + ':' + d.day + ':' + m, m);
      d.qIndex = 0; d.answers = {}; d.retest = null; d.memFrom = null;
      if (d.stage !== 'done') d.stage = 'test';
    } else {
      state.testMode = m;
    }
    saveState();
    if (document.body.dataset.mode === 'vocab' && typeof renderAll === 'function') renderAll();
    if (!opts.silent) {
      try { if (typeof toast === 'function') toast(m === 'spell' ? '✍️ 영어로 단어 쓰기 집중 모드 — 20문제 모두 철자 쓰기!' : '🔀 혼합 모드 — 4지선다 + 철자 쓰기'); } catch (e) {}
    }
    return m;
  }
  /* Day 번호 순환(1..TOTAL_DAYS)과 Day 전환 — 오늘 세션을 고른 Day로 새로 연다 */
  function wrapDay(n) {
    var N = TOTAL_DAYS || 1;
    return ((((n | 0) - 1) % N) + N) % N + 1;
  }
  function setDay(dayNo, opts) {
    opts = opts || {};
    var today = todayKey();
    var n = wrapDay(dayNo);
    state.cursor = n;                                  /* 이어서 배울 Day로 커서도 옮긴다 */
    state.days[today] = buildDay(n, today, true);      /* 이미 통과한 날이어도 새 Day를 바로 암기·시험하게 연다 */
    saveState();
    try { if (typeof scheduleAutoSync === 'function') scheduleAutoSync(); } catch (e) {}
    SV.tab = 'today';
    if (!opts.silent) {
      var passedToday = !!(state.passed && state.passed[today]);
      try { if (typeof toast === 'function') toast('📅 Day ' + n + ' · ' + dayTitle(n) + (passedToday ? ' (오늘 티켓은 이미 받았어요)' : '')); } catch (e) {}
    }
    refreshAll();
    topScroll();
    return state.days[today];
  }
  function answeredCount(d) {
    if (!d) return 0;
    if (d.stage === 'done') return TOTAL_Q;
    if (d.stage === 'retest' && d.retest) return Object.keys(d.retest.answers || {}).length;
    if (d.stage === 'memorize') return d.memFrom ? Object.keys(d.answers || {}).length : 0;   /* 잠시 멈춘 시험은 푼 개수 유지 */
    return Object.keys(d.answers || {}).length;
  }
  function todaysInfo() {
    var date = todayKey();
    var d = state.days[date];
    var passed = !!(state.passed && state.passed[date]) || !!(d && d.passed);
    var dayNo = d ? d.day : dayNoFromCursor();
    var st = '아직 시작 전';
    if (passed) st = '오늘 100% 통과 완료! 🎉';
    else if (d) {
      if (d.stage === 'memorize') st = (d.memFrom || hasAnswers(d))
        ? ('⏸️ 시험이 잠시 멈춰 있어요 · ' + Object.keys(d.answers || {}).length + '/' + TOTAL_Q)
        : (d.mem && d.mem.i > 0 ? ('단어장 먼저 보기 ' + (d.mem.i + 1) + '/20') : '단어장 먼저 보기 중');
      else if (d.stage === 'test') {
        var ansN = Object.keys(d.answers || {}).length;
        st = ansN ? ('스파르타 시험 ' + ansN + '/' + TOTAL_Q) : '🔥 단어 시험 볼 차례!';
      }
      else if (d.stage === 'retest') st = '오답 재시험 도전 중!';
      else st = '오답 스파르타 드릴 중!';
    }
    return { date: date, day: dayNo, title: dayTitle(dayNo), passed: passed, status: st, d: d };
  }

  /* ───────────── 시험 문제 만들기 ───────────── */
  function choicesFor(q, seedStr) {
    var w = BY_ID[q.wid];
    var rnd = mulberry32(hashStr(seedStr));
    var picks = [], used = {}, i;
    if (q.type === 'en2ko') {
      var correctM = w.meaning;
      used[correctM] = 1;
      var poolM = WORDS.filter(function (x) { return x.id !== w.id && x.meaning !== correctM && x.day === w.day; });
      if (poolM.length < 6) poolM = WORDS.filter(function (x) { return x.id !== w.id && x.meaning !== correctM; });
      var arrM = shuffleSeeded(poolM.slice(), rnd);
      for (i = 0; i < arrM.length && picks.length < 3; i++) {
        if (used[arrM[i].meaning]) continue; used[arrM[i].meaning] = 1; picks.push(arrM[i].meaning);
      }
      return shuffleSeeded(picks.concat([correctM]), rnd);
    }
    var correctW = w.word;
    used[normSpell(correctW)] = 1;
    var poolW = WORDS.filter(function (x) { return x.id !== w.id && normSpell(x.word) !== normSpell(correctW) && x.pos === w.pos; });
    if (poolW.length < 8) poolW = WORDS.filter(function (x) { return x.id !== w.id && normSpell(x.word) !== normSpell(correctW); });
    var arrW = shuffleSeeded(poolW.slice(), rnd);
    for (i = 0; i < arrW.length && picks.length < 3; i++) {
      var k = normSpell(arrW[i].word); if (used[k]) continue; used[k] = 1; picks.push(arrW[i].word);
    }
    return shuffleSeeded(picks.concat([correctW]), rnd);
  }
  function exampleBlank(w) {
    try {
      var re = new RegExp('\\b' + w.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
      if (re.test(w.example)) return w.example.replace(re, '______');
    } catch (e) {}
    return w.example.replace(new RegExp(w.word, 'i'), '______');
  }
  function highlightWord(sentence, word) {
    try {
      var re = new RegExp('\\b' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'gi');
      return esc(sentence).replace(re, function (m) { return '<b>' + m + '</b>'; });
    } catch (e) { return esc(sentence); }
  }
  function hintPattern(w, reveal) {
    var letters = w.word.split('');
    var shown = 0, out = [];
    for (var i = 0; i < letters.length; i++) {
      var ch = letters[i];
      if (ch === ' ') { out.push(' '); continue; }
      shown++;
      out.push(shown <= reveal ? ch : '_');
    }
    return out.join(' ');
  }

  /* ───────────── 음성(TTS) ───────────── */
  var svLastSpoken = 0;
  function svSpeak(text, slow) {
    if (!text) return;
    try {
      if (!('speechSynthesis' in window)) return;
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text).replace(/\s+/g, ' '));
      u.lang = 'en-US'; u.rate = slow ? 0.58 : 0.94; u.pitch = 1.06;
      var vs = speechSynthesis.getVoices ? (speechSynthesis.getVoices() || []) : [];
      var v = vs.find(function (x) { return /en-US/i.test(x.lang) && /Samantha|Google US English|Microsoft (Aria|Jenny|Zira|Michelle)|Karen/i.test(x.name); })
        || vs.find(function (x) { return /en-US/i.test(x.lang); })
        || vs.find(function (x) { return /^en/i.test(x.lang); });
      if (v) u.voice = v;
      svLastSpoken = Date.now();
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  function sayBtn(text, slow, label) {
    return '<button type="button" class="sv-say' + (slow ? ' slow' : '') + '" data-act="svsay" data-t="' + esc(text) + '"' + (slow ? ' data-slow="1"' : '') + ' aria-label="' + esc(label || (slow ? '느리게 듣기' : '발음 듣기')) + '">' + (slow ? '🐢' : '🔊') + '</button>';
  }

  /* ───────────── 1) 오늘의 20단어 — 암기 카드 ───────────── */
  function dayNavHtml(curDay) {
    var cells = '';
    for (var i = 1; i <= TOTAL_DAYS; i++) {
      var dd = DAYS[i - 1] || {};
      cells += '<button type="button" class="svdaycell' + (i === curDay ? ' on' : '') + '" data-act="svsetday" data-d="' + i + '"' +
        (dd.title ? ' title="Day ' + i + ' · ' + esc(dd.title) + '"' : '') + (i === curDay ? ' aria-current="true"' : '') + '>D' + i + '</button>';
    }
    return '<div class="svdaynav" role="group" aria-label="Day 전환">' +
        '<button type="button" class="svdaybtn" data-act="svprevday" aria-label="이전 Day">◀ 이전 Day</button>' +
        '<button type="button" class="svdaybtn" data-act="svnextday" aria-label="다음 Day">다음 Day ▶</button>' +
      '</div>' +
      '<details class="svdaypick">' +
        '<summary>📅 Day 선택 · 지금 Day ' + curDay + ' / ' + TOTAL_DAYS + '</summary>' +
        '<div class="svdaygrid">' + cells + '</div>' +
      '</details>';
  }
  function svExitBtn(label) {
    return '<button type="button" class="svqexit" data-act="svmemagain" aria-label="단어장 먼저 보기">' + (label || '📖 단어장 먼저 보기') + '</button>';
  }
  /* 외부(홈·숙제·영어 허브)에서 영단어 화면으로 들어올 때, '단어장 먼저 보기' 중이던 세션은 시험부터 열는다 */
  function resetTodayToTest() {
    var d = state.days[todayKey()];
    if (!d || d.passed) return;
    if (d.stage !== 'memorize') return;
    if (hasAnswers(d) || d.memFrom) {
      /* 풀던 문제가 있으면 그 문제·점수를 그대로 두고 멈춘 단계로 돌아간다 (절대 초기화하지 않음) */
      resumeFromPause(d);
      saveState();
      return;
    }
    d.stage = 'test'; d.qIndex = 0; d.answers = {}; d.retest = null; d.memFrom = null;
    saveState();
  }

  /* ───────────── 시험 세션 보호(오클릭 방지) 도우미 ───────────── */
  function hasAnswers(d) { return !!(d && d.answers && Object.keys(d.answers).length > 0); }
  function stageOf(d) { return (d.stage === 'memorize') ? (d.memFrom || 'test') : d.stage; }
  function quizProgress(d) {
    /* 진행 중인 시험/재시험/드릴의 현재 상태 — '이어서 풀기'·확인 모달·저장에 쓴다.
       '단어장 먼저 보기'로 잠시 멈춘(memorize) 세션은 memFrom 단계 기준으로 센다. */
    if (!d || d.passed) return null;
    var stage = stageOf(d);
    if (stage === 'test') {
      var ans = d.answers || {}, n = Object.keys(ans).length, ok = 0;
      Object.keys(ans).forEach(function (k) { if (ans[k] && ans[k].ok) ok++; });
      var total = (d.questions || []).length || TOTAL_Q;
      return { kind: 'test', label: '🔥 스파르타 단어 시험', answered: n, ok: ok, bad: n - ok, total: total,
               current: Math.min(Math.max(0, d.qIndex || 0), total - 1) + 1, active: n > 0 };
    }
    if (stage === 'retest' && d.retest) {
      var ra = d.retest.answers || {}, rn = Object.keys(ra).length, rok = 0;
      Object.keys(ra).forEach(function (k) { if (ra[k] && ra[k].ok) rok++; });
      var rt = (d.retest.questions || []).length || 1;
      return { kind: 'retest', label: '⚡ 오답 재시험', answered: rn, ok: rok, bad: rn - rok, total: rt,
               current: Math.min(Math.max(0, d.retest.qIndex || 0), rt - 1) + 1, active: rn > 0 };
    }
    if (stage === 'drill' || stage === 'drillintro' || stage === 'retestintro') {
      var done = 0, all = 0, wl = d.wrongIds || [];
      wl.forEach(function (id) { all += DRILL_TIMES; done += Math.min(DRILL_TIMES, (d.drill && d.drill[id]) || 0); });
      return { kind: stage, label: stage === 'retestintro' ? '⚡ 오답 재시험 준비' : '🔥 오답 스파르타 드릴',
               answered: done, ok: done, bad: 0, total: all || wl.length, current: Math.min((d.drillIndex || 0) + 1, wl.length || 1), active: true };
    }
    return null;
  }
  function isQuizActive(d) {
    if (!d || d.stage === 'memorize') return false;
    var p = quizProgress(d);
    return !!(p && p.active);
  }
  function weakProgress() {
    var q = weakUI.quiz;
    if (weakUI.mode !== 'quiz' || !q || !Array.isArray(q.qs) || !q.qs.length) return null;
    if (q.idx >= q.qs.length) return null;
    var ans = q.answers || {}, n = Object.keys(ans).length, ok = 0;
    Object.keys(ans).forEach(function (k) { if (ans[k] && ans[k].ok) ok++; });
    return { kind: 'weak', label: '⚡ 약점 미니 테스트', answered: n, ok: ok, bad: n - ok, total: q.qs.length,
             current: Math.min(q.idx || 0, q.qs.length - 1) + 1, active: n > 0 };
  }
  function weakQuizActive() { var p = weakProgress(); return !!(p && p.active); }
  function progressNote(p) {
    if (!p) return '';
    return p.label + ' · ' + p.current + ' / ' + p.total + ' 문제' + (p.answered ? (' · 맞힘 ' + p.ok + (p.bad ? ' · 틀림 ' + p.bad : '')) : '');
  }
  /* 진행 중인 시험이 있을 때 '단어장 먼저 보기'로 잠시 멈춘다 — 풀던 문제·답은 그대로 보관 */
  function pauseToMemorize(d) {
    if (d.stage !== 'memorize') d.memFrom = d.stage;
    d.stage = 'memorize'; d.mem.i = 0; d.mem.back = false;
    resumePrompt = false;
    saveState(); refreshAll(); topScroll();
  }
  /* 잠시 멈췄던 시험으로 돌아간다 */
  function resumeFromPause(d) {
    var st = d.memFrom || 'test';
    if (st === 'memorize') st = 'test';
    if ((st === 'drill' || st === 'drillintro' || st === 'retestintro') && !(d.wrongIds && d.wrongIds.length)) st = 'test';
    if (st === 'retest' && !d.retest) st = 'test';
    d.stage = st; d.memFrom = null;
    if (st === 'test' && (d.qIndex || 0) >= (d.questions || []).length) d.qIndex = 0;
    resumePrompt = false;
  }
  /* 오늘 세션을 처음(1번 문제)부터 다시 — 확인 모달에서 [처음부터 다시]를 골랐을 때만 부른다 */
  function resetDaySession(d) {
    d.stage = 'test'; d.qIndex = 0; d.answers = {}; d.retest = null; d.retries = 0; d.attempts = 0;
    d.wrongIds = []; d.drillIndex = 0; d.drill = {}; d.drillDone = {}; d.drillHint = {};
    d.memFrom = null; d.mem = { i: 0, back: false, list: false };
    resumePrompt = false;
  }

  /* ───────────── 진행 중 시험 세션 저장(이어서 풀기) ─────────────
     시험 문제 목록·현재 문항·맞힘/틀림 답안을 localStorage에 따로 미러링해 둔다.
     시험 완료(pass)나 정상 초기화 때는 세션 키를 지운다. */
  function sessionPayload(d) {
    var p = quizProgress(d);
    if (!p || !p.active) return null;
    return {
      v: 1, date: d.date, day: d.day, stage: d.stage, memFrom: d.memFrom || null, testMode: d.testMode,
      qIndex: d.qIndex, answers: d.answers, questions: d.questions, retest: d.retest,
      retries: d.retries, attempts: d.attempts, wrongIds: d.wrongIds, drillIndex: d.drillIndex,
      drill: d.drill, drillDone: d.drillDone, drillHint: d.drillHint,
      updatedAt: new Date().toISOString()
    };
  }
  function syncSessionMirror() {
    try {
      var d = state.days[todayKey()];
      var pl = sessionPayload(d);
      if (!pl) { localStorage.removeItem(SV_SESSION_KEY); return; }
      localStorage.setItem(SV_SESSION_KEY, JSON.stringify(pl));
    } catch (e) {}
  }
  /* 페이지가 새로 열렸을 때: 저장된 세션이 오늘 것이면 복원하고 '이어서 풀기 / 새로 시작' 배너를 띄운다 */
  function restoreSession() {
    try {
      var raw = localStorage.getItem(SV_SESSION_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (!s || s.v !== 1 || s.date !== todayKey()) { localStorage.removeItem(SV_SESSION_KEY); return; }
      var d = state.days[todayKey()];
      var hasState = !!(d && d.date === s.date && (hasAnswers(d) || d.stage === 'drill' || d.stage === 'drillintro' || d.stage === 'retestintro' || (d.wrongIds && d.wrongIds.length)));
      if (!hasState) {
        /* state에는 없고 세션 미러만 남아 있으면 미러로 오늘 세션을 되살린다 */
        d = buildDay(s.day, s.date, !!(state.passed && state.passed[s.date]));
        d.stage = s.stage || 'test'; d.memFrom = s.memFrom || null; d.testMode = (s.testMode === 'mixed') ? 'mixed' : 'spell';
        d.qIndex = Math.max(0, s.qIndex | 0); d.answers = s.answers || {};
        d.questions = (s.questions && s.questions.length) ? s.questions : d.questions;
        d.retest = s.retest || null; d.retries = s.retries || 0; d.attempts = s.attempts || 0;
        d.wrongIds = s.wrongIds || []; d.drillIndex = s.drillIndex || 0;
        d.drill = s.drill || {}; d.drillDone = s.drillDone || {}; d.drillHint = s.drillHint || {};
        state.days[s.date] = d;
      }
      var p = quizProgress(d);
      if (p && p.active) resumePrompt = true;
    } catch (e) {}
  }

  /* ───────────── 진행 중 이탈 확인 모달 (confirm() 대신 사이트 디자인 인라인) ───────────── */
  var guardState = { kind: '', proceed: null };
  var guardOpenedAt = 0;
  function guardEl() {
    var el = document.getElementById('svGuard');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'svGuard'; el.className = 'svguard';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'svGuardTitle'); el.setAttribute('aria-describedby', 'svGuardMsg');
    el.innerHTML = '<div class="svguard-box" role="document">' +
        '<div class="svguard-ic" id="svGuardIc" aria-hidden="true">🛡️</div>' +
        '<h3 id="svGuardTitle"></h3>' +
        '<p id="svGuardMsg"></p>' +
        '<div class="svguard-prog" id="svGuardProg"></div>' +
        '<div class="svguard-row">' +
          '<button type="button" class="svbtn primary big" data-act="svguardstay" id="svGuardStay">계속 풀기</button>' +
          '<button type="button" class="svbtn ghost" data-act="svguardleave" id="svGuardLeave">잠시 나가기</button>' +
        '</div>' +
        '<div class="svguard-note" id="svGuardNote"></div>' +
      '</div>';
    /* 바깥(어두운 영역)을 눌러도 '나가기'가 되지 않는다 — 계속 풀기로 남는다.
       방금 열린 직후(더블탭의 두 번째 택)에는 무시해서 모달이 그대로 보이게 한다. */
    el.addEventListener('click', function (e) {
      if (e.target !== el) return;
      e.preventDefault();
      if (Date.now() - guardOpenedAt < 400) return;
      closeGuard(false);
    });
    document.body.appendChild(el);
    return el;
  }
  function openGuard(kind, p, proceed) {
    var el = guardEl();
    var d = state.days[todayKey()];
    if (!p) p = quizProgress(d);
    if (!p || !p.active) p = weakProgress();
    var ic = '🛡️', title = '시험이 진행 중이에요!', msg = '지금 나가면 풀던 문제가 중단돼요.', stay = '계속 풀기', leave = '잠시 나가기';
    var note = '바깥을 눌러도 닫히지 않아요 · 풀던 문제는 저장돼 있어 다시 오면 이어서 풀 수 있어요.';
    if (kind === 'day') { title = 'Day를 바꿀까요?'; msg = '지금 Day를 바꾸면 풀던 시험이 중단되고 새 Day가 시작돼요.'; leave = 'Day 바꾸기'; note = '바깥을 눌러도 닫히지 않아요 · 계속 풀려면 [계속 풀기]를 눌러 주세요.'; }
    else if (kind === 'mode') { ic = '🔀'; title = '시험 방식을 바꿀까요?'; msg = '시험 방식을 바꾸면 지금까지 푼 문제를 처음부터 다시 풀게 돼요.'; leave = '모드 바꾸기'; note = '바깥을 눌러도 닫히지 않아요 · 계속 풀려면 [계속 풀기]를 눌러 주세요.'; }
    else if (kind === 'restart') { ic = '🔄'; title = '처음부터 다시 풀까요?'; msg = '지금까지 푼 ' + (p ? p.answered : 0) + '문제가 사라지고 1번 문제부터 새로 시작해요.'; leave = '처음부터 다시'; note = '바깥을 눌러도 닫히지 않아요 · 계속 풀려면 [계속 풀기]를 눌러 주세요.'; }
    var q = function (id) { return el.querySelector(id); };
    q('#svGuardIc').textContent = ic; q('#svGuardTitle').textContent = title; q('#svGuardMsg').textContent = msg;
    q('#svGuardProg').textContent = p ? progressNote(p) : '';
    q('#svGuardProg').style.display = p ? '' : 'none';
    q('#svGuardStay').textContent = stay; q('#svGuardLeave').textContent = leave; q('#svGuardNote').textContent = note;
    guardState = { kind: kind, proceed: proceed || null };
    guardOpenedAt = Date.now();
    el.classList.add('show');
    try { document.body.classList.add('svguard-on'); } catch (e) {}
    try { q('#svGuardStay').focus(); } catch (e) {}
  }
  function closeGuard(run) {
    var el = document.getElementById('svGuard');
    if (el) el.classList.remove('show');
    try { document.body.classList.remove('svguard-on'); } catch (e) {}
    var g = guardState; guardState = { kind: '', proceed: null };
    if (run && g.proceed) { try { g.proceed(); } catch (e) { console.error('[SV] guard proceed', e); } }
  }
  function guardOpen() {
    var el = document.getElementById('svGuard');
    return !!(el && el.classList.contains('show'));
  }
  /* 진행 중인 시험이 있으면 확인 모달을 띄우고 false(보류)를 돌려준다. 없으면 바로 proceed. */
  function requestLeave(kind, proceed) {
    var d = state.days[todayKey()];
    var p = isQuizActive(d) ? quizProgress(d) : null;
    if (!p) p = weakQuizActive() ? weakProgress() : null;
    if (!p) { if (proceed) proceed(); return true; }
    openGuard('exit', p, proceed);
    return false;
  }
  function memorizeDeck(d) {
    var out = [], seen = {};
    (d.newIds || []).forEach(function (id) { if (!seen[id]) { seen[id] = 1; out.push({ id: id, tag: 'new' }); } });
    (d.reviewIds || []).forEach(function (id) { if (!seen[id]) { seen[id] = 1; out.push({ id: id, tag: 'review' }); } });
    return out;
  }
  function memorizeHtml(d) {
    var deck = memorizeDeck(d);
    var idx = Math.max(0, Math.min(deck.length - 1, (d.mem && d.mem.i) || 0));
    var cur = deck[idx], w = BY_ID[cur.id];
    var back = !!(d.mem && d.mem.back);
    if (!d.mem || d.mem.i !== idx) d.mem = { i: idx, back: back, list: !!(d.mem && d.mem.list) };
    touchSeen(cur.id);
    var p = pget(cur.id) || {};
    var tag = cur.tag === 'new'
      ? '<span class="svtag new">NEW · 새 단어</span>'
      : '<span class="svtag rv">' + (d.reviewCold ? '첫날 보너스 복습' : '누적 복습') + '</span>';
    var flipTxt = back ? '🙈 뜻 가리기' : '👀 뜻 보기 (카드 뒤집기)';
    var curMode = (d.testMode === 'mixed') ? 'mixed' : 'spell';
    var pausedProg = quizProgress(d);
    var canResume = !d.passed && (hasAnswers(d) || !!d.memFrom);
    var startTxt, startNote;
    if (d.passed) {
      startTxt = '🔥 오늘 시험 다시 풀기 (' + TOTAL_Q + '문제)';
      startNote = '📖 단어장 먼저 보기 중 — 준비됐으면 아래에서 오늘 시험을 다시 풀어 보세요!';
    } else if (canResume) {
      startTxt = '▶ 풀던 시험 이어서 풀기' + (pausedProg && pausedProg.kind === 'test' ? (' (' + pausedProg.current + '번 문제부터)') : (pausedProg ? (' (' + pausedProg.label + ')') : ''));
      startNote = '💾 풀던 시험이 저장돼 있어요 — <b>' + (pausedProg ? (pausedProg.answered + '문제 풀고 ' + pausedProg.current + '번 문제') : '') + '</b>부터 이어서 풀거나, 처음부터 새로 시작할 수 있어요.';
    } else {
      startTxt = '🔥 스파르타 단어 시험 시작 (' + TOTAL_Q + '문제)';
      startNote = '📖 단어장 먼저 보기 중 — 준비됐으면 아래에서 시험 시작!';
    }

    var heroSteps =
      '<div class="svsteps">' +
        '<span class="svstep"><i>1</i>스파르타 단어 시험</span><span class="svarrow">→</span>' +
        '<span class="svstep on"><i>2</i>📖 단어장 먼저 보기</span><span class="svarrow">→</span>' +
        '<span class="svstep"><i>3</i>100% 통과까지 재시험</span>' +
      '</div>';

    var listHtml = '';
    if (d.mem && d.mem.list) {
      listHtml = '<div class="svmemlist">' + deck.map(function (it, i) {
        var ww = BY_ID[it.id];
        return '<button type="button" class="svmemrow' + (i === idx ? ' on' : '') + '" data-act="svmemgo" data-i="' + i + '">' +
          '<span class="num">' + (i + 1) + '</span>' +
          '<span class="svmemrow-w"><b>' + esc(ww.word) + '</b><em>' + (it.tag === 'new' ? '새' : '복습') + '</em></span>' +
          '<span class="svmemrow-m">' + esc(ww.meaning) + '</span></button>';
      }).join('') + '</div>';
    }

    return heroSteps +
      '<div class="svtopcard">' +
        '<div class="svtop-l"><span class="svkicker">DAY ' + d.day + ' · ' + esc(dayTitle(d.day)) + '</span>' +
          '<h1>🔥 오늘의 스파르타 영단어 <span>20단어</span></h1>' +
          '<p>새 단어 <b>15개</b> + 복습 <b>5개</b>' + (d.reviewCold ? ' <em class="svcold">첫날 보너스 — 오늘 단어 중 5개를 한 번 더 확인해요</em>' : '') +
            ' <em class="svcold">' + startNote + '</em></p>' +
          dayNavHtml(d.day) + '</div>' +
        '<div class="svtop-r"><div class="svring"><b>' + (idx + 1) + '</b><span>/ ' + deck.length + '</span></div><small>단어장 보기</small></div>' +
      '</div>' +

      '<div class="svflash' + (back ? ' back' : '') + '">' +
        '<div class="svflash-top">' + tag + (p.star ? '<span class="svtag star">⭐ 헷갈려요</span>' : '') + '<span class="svidx">' + (idx + 1) + ' / ' + deck.length + '</span></div>' +
        '<div class="svflash-word">' + esc(w.word) + '</div>' +
        '<div class="svflash-pron">[' + esc(w.pron) + '] · ' + esc(w.pos) + '</div>' +
        '<div class="svaudio">' + sayBtn(w.word, false, '발음 듣기') + sayBtn(w.word, true, '느리게 듣기') + '</div>' +
        (back ? (
          '<div class="svflash-back enter">' +
            '<div class="svflash-mean"><span>뜻</span><b>' + esc(w.meaning) + '</b></div>' +
            '<div class="svflash-ex"><div class="en">' + highlightWord(w.example, w.word) + ' ' + sayBtn(w.example, false, '예문 듣기') + '</div>' +
              '<div class="ko">' + esc(w.exampleKo) + '</div></div>' +
            '<div class="svflash-tip">💡 <b>암기 팁</b> ' + esc(w.tip) + '</div>' +
          '</div>'
        ) : '<div class="svflash-hide">뜻과 예문은 카드를 뒤집으면 보여요 👆</div>') +
        '<div class="svflash-acts">' +
          '<button type="button" class="svbtn flip" data-act="svflip">' + flipTxt + '</button>' +
          '<button type="button" class="svbtn star' + (p.star ? ' on' : '') + '" data-act="svstar" data-w="' + cur.id + '">' + (p.star ? '⭐ 헷갈려요 해제' : '☆ 헷갈려요') + '</button>' +
        '</div>' +
      '</div>' +

      '<div class="svmemnav">' +
        '<button type="button" class="svnav" data-act="svmemprev"' + (idx <= 0 ? ' disabled' : '') + '>← 이전 카드</button>' +
        '<button type="button" class="svnav" data-act="svmemnext"' + (idx >= deck.length - 1 ? ' disabled' : '') + '>다음 카드 →</button>' +
      '</div>' +

      '<div class="svmodebox">' +
        '<div class="svmodelb">✍️ 오늘의 시험 방식</div>' +
        '<div class="svmodeseg" role="group" aria-label="시험 방식 선택">' +
          '<button type="button" class="' + (curMode === 'spell' ? 'on' : '') + '" data-act="svmode" data-m="spell" aria-pressed="' + (curMode === 'spell') + '">' +
            '<b>✍️ 영어로 단어 쓰기 집중</b><em>20문제 모두 철자 쓰기</em></button>' +
          '<button type="button" class="' + (curMode === 'mixed' ? 'on' : '') + '" data-act="svmode" data-m="mixed" aria-pressed="' + (curMode === 'mixed') + '">' +
            '<b>🔀 혼합 모드</b><em>4지선다 + 철자 쓰기</em></button>' +
        '</div>' +
      '</div>' +
      '<div class="svstartrow">' +
        '<button type="button" class="svbtn primary big" data-act="svteststart">' + startTxt + '</button>' +
        (canResume ? '<button type="button" class="svbtn ghost" data-act="svrestart">🔄 처음부터 새로 시작</button>' : '') +
        '<button type="button" class="svbtn ghost" data-act="svmemlist">' + (d.mem && d.mem.list ? '▲ ' + deck.length + '단어 목록 접기' : '📋 ' + deck.length + '단어 한눈에 보기') + '</button>' +
      '</div>' +
      '<div class="svnote">' + (curMode === 'spell'
        ? '지금은 <b>✍️ 영어로 단어 쓰기 집중</b> 모드 — 20문제가 모두 <b>직접 철자 쓰기</b>로 나와요. 뜻과 예문을 보고 영단어를 써 보세요!'
        : '지금은 <b>🔀 혼합 모드</b> — 4지선다(영→뜻 · 뜻→영)와 <b>직접 철자 쓰기</b>가 섞여 나와요.') +
        ' <b>100%</b>를 맞혀야 오늘 통과!</div>' +
      listHtml;
  }

  /* ───────────── 2) 스파르타 시험 / 재시험 (문제 풀이) ───────────── */
  function quizState(d, kind) {
    if (kind === 'retest') return { qs: d.retest.questions, idx: d.retest.qIndex, ans: d.retest.answers };
    return { qs: d.questions, idx: d.qIndex, ans: d.answers };
  }
  function quizHtml(d, kind) {
    var st = quizState(d, kind);
    var qs = st.qs, idx = Math.min(st.idx, qs.length - 1), q = qs[idx], w = BY_ID[q.wid];
    var a = st.ans[idx];
    var isLast = idx >= qs.length - 1;
    var typeLabel = q.type === 'en2ko' ? '영단어 → 뜻 고르기' : (q.type === 'ko2en' ? '뜻 → 영단어 고르기' : '✍️ 직접 철자 쓰기');
    var pct = Math.round(((idx + (a ? 1 : 0)) / qs.length) * 100);
    var kindLabel = kind === 'retest' ? ('⚡ 재시험 · 틀렸던 단어 ' + qs.length + '개') : ('🔥 스파르타 단어 시험' + (d.testMode === 'mixed' ? '' : ' · ✍️ 철자 쓰기'));
    var body = '';

    if (q.type === 'en2ko' || q.type === 'ko2en') {
      var choices = choicesFor(q, d.date + ':' + kind + ':' + idx);
      var opts = choices.map(function (c) {
        var cls = 'svopt';
        if (a) {
          var isCorrect = q.type === 'en2ko' ? (normAnswer(c) === normAnswer(w.meaning)) : (normAnswer(c) === normAnswer(w.word));
          var isMine = normAnswer(c) === normAnswer(a.val);
          if (isCorrect) cls += ' ok';
          else if (isMine) cls += ' bad';
          else cls += ' dim';
        }
        return '<button type="button" class="' + cls + '" data-act="svopt" data-kind="' + kind + '" data-v="' + esc(c) + '"' + (a ? ' disabled' : '') + '>' + esc(c) + '</button>';
      }).join('');
      body = q.type === 'en2ko' ? (
        '<div class="svq-prompt"><span class="svq-lb">이 영단어의 뜻은?</span>' +
          '<div class="svq-word">' + esc(w.word) + '</div>' +
          '<div class="svq-pron">[' + esc(w.pron) + ']</div>' +
          '<div class="svaudio">' + sayBtn(w.word, false) + sayBtn(w.word, true) + '</div></div>' +
        '<div class="svopts">' + opts + '</div>'
      ) : (
        '<div class="svq-prompt"><span class="svq-lb">이 뜻에 맞는 영단어는?</span>' +
          '<div class="svq-mean">' + esc(w.meaning) + '</div>' +
          '<div class="svq-pos">' + esc(w.pos) + '</div></div>' +
        '<div class="svopts">' + opts + '</div>'
      );
      /* 카드가 렌더된 뒤(답하기 전)에는 정답을 미리 알려주지 않는다 */
    } else {
      var written = a ? a.val : '';
      body = '<div class="svq-prompt"><span class="svq-lb">뜻과 예문을 보고 영단어 철자를 직접 써 보세요!</span>' +
          '<div class="svq-mean">' + esc(w.meaning) + '</div>' +
          '<div class="svq-pos">' + esc(w.pos) + '</div>' +
          '<div class="svq-ex">' + esc(exampleBlank(w)) + '<small>' + esc(w.exampleKo) + '</small></div>' +
          '<div class="svaudio">' + sayBtn(w.word, false, '발음 다시 듣기') + sayBtn(w.word, true, '느리게 듣기') + '</div></div>' +
        '<div class="svspell">' +
          '<input type="text" id="svSpell" data-kind="' + kind + '" class="' + (a ? (a.ok ? 'ok' : 'bad') : '') + '" value="' + esc(written) + '" placeholder="영단어를 여기에 입력"' +
            ' autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="en" inputmode="latin"' + (a ? ' disabled' : '') + '>' +
          (a ? '' : '<button type="button" class="svbtn primary" data-act="svcheck" data-kind="' + kind + '">확인 ✓</button>') +
        '</div>' +
        (a ? '' : '<div class="svnote small">철자를 다 썼으면 <b>Enter</b>를 눌러도 돼요. 기억이 안 나면 🔊 발음을 다시 들어 보세요.</div>');
    }

    var fb = '';
    if (a) {
      if (a.ok) {
        fb = '<div class="svfb ok"><b>✅ 정답!</b> <span>' + esc(w.word) + ' — ' + esc(w.meaning) + '</span>' +
             '<small>' + esc(w.example) + ' · ' + esc(w.exampleKo) + '</small></div>';
      } else {
        var correctTxt = q.type === 'en2ko' ? w.meaning : (q.type === 'ko2en' ? w.word : w.word);
        fb = '<div class="svfb bad"><b>❌ 아쉬워요!</b> <span>정답은 <u>' + esc(correctTxt) + '</u> (' + esc(w.word) + ' · ' + esc(w.meaning) + ')</span>' +
             '<small>💡 ' + esc(w.tip) + '</small></div>';
      }
      fb += '<button type="button" class="svbtn primary big wide" data-act="svnext" data-kind="' + kind + '">' + (isLast ? (kind === 'retest' ? '재시험 결과 보기 →' : '시험 결과 보기 →') : '다음 문제 →') + '</button>';
    }

    return (kind === 'test'
        ? '<div class="svsteps">' +
            '<span class="svstep on"><i>1</i>스파르타 단어 시험</span><span class="svarrow">→</span>' +
            '<span class="svstep"><i>2</i>오답 드릴</span><span class="svarrow">→</span>' +
            '<span class="svstep"><i>3</i>100% 통과까지 재시험</span>' +
          '</div>'
        : '') +
      '<div class="svqhead">' +
        '<div class="svqhead-l"><span class="svbadge ' + (kind === 'retest' ? 'retest' : 'test') + '">' + kindLabel + '</span>' +
          '<span class="svqnum"><b>' + (idx + 1) + '</b> / ' + qs.length + '</span>' + svExitBtn() + '</div>' +
        '<div class="svbar"><i style="width:' + pct + '%"></i></div>' +
      '</div>' +
      '<div class="svqcard card">' +
        '<div class="svqtype">' + typeLabel + '</div>' +
        body + fb +
      '</div>' +
      (kind === 'test'
        ? '<div class="svquizfoot"><button type="button" class="svbtn ghost small" data-act="svmemagain">📖 단어장 먼저 보기 — 오늘 단어 미리 보기</button></div>'
        : '');
  }

  function finalizeRound(d, kind) {
    var qs = kind === 'retest' ? d.retest.questions : d.questions;
    var ans = kind === 'retest' ? d.retest.answers : d.answers;
    var wrong = [];
    qs.forEach(function (q, i) { var a = ans[i]; if (!a || !a.ok) wrong.push(q.wid); });
    wrong = uniq(wrong);
    d.attempts = (d.attempts || 0) + 1;
    if (!wrong.length) { passDay(d); return; }
    d.wrongIds = wrong;
    d.stage = 'drillintro';
    d.drillIndex = 0; d.drill = {}; d.drillDone = {}; d.drillHint = {};
    d.retest = null;
    saveState();
  }
  function passDay(d) {
    d.passed = true;
    if (!d.passedAt) d.passedAt = new Date().toISOString();
    d.stage = 'done';
    state.passed = state.passed || {};
    state.passed[d.date] = true;
    if (d.day >= (state.cursor || 1)) state.cursor = Math.max(state.cursor || 1, d.day + 1);
    if (!d.ticketGiven) {
      d.ticketGiven = true;
      saveState();
      try { if (typeof addTickets === 'function') addTickets(1, '스파르타 영단어 100% 통과'); } catch (e) {}
      try { if (typeof ding === 'function') ding(true); } catch (e) {}
      try { if (typeof scheduleAutoSync === 'function') scheduleAutoSync(); } catch (e) {}
    } else saveState();
    saveState();
    try { if (typeof scheduleAutoSync === 'function') scheduleAutoSync(); } catch (e) {}
  }

  /* ───────────── 3) 오답 드릴 & 무한 재시험 ───────────── */
  function drillIntroHtml(d) {
    var rows = d.wrongIds.map(function (id) {
      var w = BY_ID[id];
      return '<div class="svwl-row"><span class="svwl-w">' + esc(w.word) + ' <em>[' + esc(w.pron) + ']</em></span>' +
        '<span class="svwl-m">' + esc(w.meaning) + '</span>' + sayBtn(w.word, false) + '</div>';
    }).join('');
    return '<div class="svqhead"><div class="svqhead-l">' + svExitBtn() + '</div></div>' +
      '<div class="svresult card bad enter">' +
        '<div class="svres-ic">💥</div>' +
        '<h2>아직 통과가 아니에요!</h2>' +
        '<p class="svres-lead"><b>' + d.wrongIds.length + '개</b>를 틀렸어요. 스파르타 규칙은 하나 — <b>100%</b>를 맞혀야 오늘의 영단어를 통과!</p>' +
        '<div class="svres-score"><div><b>' + (TOTAL_Q - d.wrongIds.length) + ' / ' + TOTAL_Q + '</b><span>이번 점수</span></div>' +
          '<div><b>' + d.wrongIds.length + '</b><span>틀린 단어</span></div><div><b>' + (d.retries || 0) + '</b><span>재시험 횟수</span></div></div>' +
        '<div class="svwronglist"><div class="svwl-title">🔥 틀린 단어만 모았어요</div>' + rows + '</div>' +
        '<button type="button" class="svbtn primary big wide" data-act="svdrillstart">🔥 틀린 단어 다시 외우기 (' + d.wrongIds.length + '개)</button>' +
        '<div class="svnote">틀린 단어마다 발음·뜻·암기 팁을 보고 <b>철자를 2번 따라 쓴 뒤</b>, 틀렸던 단어만 다시 시험 봐요. 100% 맞힐 때까지 반복!</div>' +
      '</div>';
  }

  function drillHtml(d) {
    var total = d.wrongIds.length;
    var idx = Math.min(d.drillIndex || 0, total - 1);
    var id = d.wrongIds[idx], w = BY_ID[id];
    if (d.drillIndex !== idx) d.drillIndex = idx;
    var cnt = d.drill[id] || 0;
    var doneList = d.drillDone[id] || [];
    var hintN = d.drillHint[id] || 0;
    var finished = cnt >= DRILL_TIMES;
    var lastWord = idx >= total - 1;
    var dots = '';
    for (var i = 0; i < DRILL_TIMES; i++) dots += '<span class="svdot' + (i < cnt ? ' on' : '') + '">' + (i < cnt ? '✓' : (i + 1)) + '</span>';
    var writtenRows = doneList.map(function (s, k) { return '<span class="svwrote">' + (k + 1) + '. ' + esc(s) + ' ✓</span>'; }).join('');

    return '<div class="svqhead">' +
        '<div class="svqhead-l"><span class="svbadge drill">🔥 오답 스파르타 드릴</span><span class="svqnum"><b>' + (idx + 1) + '</b> / ' + total + '</span>' + svExitBtn() + '</div>' +
        '<div class="svbar"><i style="width:' + Math.round(((idx + (finished ? 1 : 0)) / total) * 100) + '%"></i></div>' +
      '</div>' +
      '<div class="svdrill card enter">' +
        '<div class="svw-tag">틀린 단어 · ' + esc(w.pos) + ' · ' + masteryLabel(masteryOf(id)) + '</div>' +
        '<div class="svw-word">' + esc(w.word) + '</div>' +
        '<div class="svw-pron">[' + esc(w.pron) + ']</div>' +
        '<div class="svaudio">' + sayBtn(w.word, false, '발음 듣기') + sayBtn(w.word, true, '느리게 듣기') + '</div>' +
        '<div class="svw-mean">' + esc(w.meaning) + '</div>' +
        '<div class="svw-ex"><div class="en">' + highlightWord(w.example, w.word) + ' ' + sayBtn(w.example, false, '예문 듣기') + '</div><div class="ko">' + esc(w.exampleKo) + '</div></div>' +
        '<div class="svw-tip">💡 <b>암기 팁</b> ' + esc(w.tip) + '</div>' +
        '<div class="svdrill-head"><span>✍️ 철자를 <b>' + DRILL_TIMES + '번</b> 따라 써서 손과 눈에 익히세요</span><span class="svdots">' + dots + '</span></div>' +
        '<div class="svdrill-box">' +
          '<input type="text" id="svDrillIn" value="" placeholder="' + esc(w.word) + ' 를 그대로 써 보세요" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="en" inputmode="latin"' + (finished ? ' disabled' : '') + '>' +
          (finished ? '' : '<button type="button" class="svbtn primary" data-act="svdrillcheck">쓰기 ✓</button>') +
        '</div>' +
        (hintN > 0 ? '<div class="svhintbox"><span>💡 힌트: <b>' + esc(hintPattern(w, Math.min(hintN, w.word.length))) + '</b></span></div>' : '') +
        (writtenRows ? '<div class="svwritten">' + writtenRows + '</div>' : '') +
        (finished ? (
          '<div class="svdrill-ok">✅ ' + DRILL_TIMES + '번 모두 맞게 썼어요! 이 단어는 이제 손에 익었어요.</div>' +
          '<button type="button" class="svbtn primary big wide" data-act="svdrillnext">' + (lastWord ? '⚡ 틀린 단어만 재시험 보기 →' : '다음 틀린 단어 →') + '</button>'
        ) : (
          '<div class="svdrill-tools"><button type="button" class="svbtn ghost small" data-act="svdrillhint">💡 힌트 보기 (' + hintN + '/' + w.word.length + ')</button></div>'
        )) +
      '</div>';
  }

  function retestIntroHtml(d) {
    return '<div class="svqhead"><div class="svqhead-l">' + svExitBtn() + '</div></div>' +
      '<div class="svresult card good enter">' +
        '<div class="svres-ic">⚡</div>' +
        '<h2>오답 드릴 완료!</h2>' +
        '<p class="svres-lead">이제 <b>틀렸던 ' + d.wrongIds.length + '개</b>만 모아서 재시험을 봐요.<br>여기서 <b>100%</b>를 맞히면 오늘 통과! 🏆</p>' +
        '<div class="svwronglist"><div class="svwl-title">⚡ 재시험 볼 단어</div>' +
          d.wrongIds.map(function (id) { var w = BY_ID[id]; return '<span class="svpill">' + esc(w.word) + ' <em>' + esc(w.meaning) + '</em></span>'; }).join('') +
        '</div>' +
        '<button type="button" class="svbtn primary big wide" data-act="svreteststart">⚡ 틀린 단어만 재시험 보기 (' + d.wrongIds.length + '문제)</button>' +
        '<div class="svnote">이번이 ' + ((d.retries || 0) + 1) + '번째 재시험이에요. 하나라도 틀리면 그 단어만 다시 외우고 또 봐요!</div>' +
      '</div>';
  }

  /* ───────────── 통과 완료 리포트 ───────────── */
  function doneHtml(d) {
    var deck = memorizeDeck(d);
    var wordCards = deck.map(function (it) {
      var w = BY_ID[it.id];
      return '<div class="svwg' + (isWeakId(w.id) ? ' weak' : '') + '">' +
        '<div class="svwg-w">' + esc(w.word) + ' <em>[' + esc(w.pron) + ']</em></div>' +
        '<div class="svwg-m">' + esc(w.meaning) + '</div>' +
        '<div class="svwg-b">' + sayBtn(w.word, false) + (isWeakId(w.id) ? '<span class="svtag star">약점</span>' : '') + '</div></div>';
    }).join('');
    var retryTxt = (d.retries || 0) === 0 ? '한 번에 통과! 🎯' : ('재시험 ' + d.retries + '번 만에 통과! 🔥');
    var weakN = weakWords().length;
    var at = '';
    try { var dt = new Date(d.passedAt); if (!isNaN(dt)) at = pad2(dt.getHours()) + ':' + pad2(dt.getMinutes()); } catch (e) {}

    return '<div class="svdone card enter">' +
        '<div class="svdone-top"><div class="svtrophy">🏆</div>' +
          '<div><div class="svkicker">DAY ' + d.day + ' · ' + esc(dayTitle(d.day)) + (at ? ' · ' + at + ' 통과' : '') + '</div>' +
          '<h2>오늘의 스파르타 영단어 100% 통과!</h2>' +
          '<p>새 단어 15개 + 복습 5개, <b>' + TOTAL_Q + ' / ' + TOTAL_Q + '</b> — 100%를 채웠어요!</p></div></div>' +
        '<div class="svstats">' +
          '<div class="svstat"><b>20 / 20</b><span>오늘 점수</span></div>' +
          '<div class="svstat"><b>' + esc(retryTxt) + '</b><span>도전 기록</span></div>' +
          '<div class="svstat gold"><b>🎟️ +1</b><span>버스 티켓 적립' + (d.ticketGiven ? '' : ' 대기') + '</span></div>' +
          '<div class="svstat"><b>약점 ' + weakN + '개</b><span>내 약점 단어</span></div>' +
        '</div>' +
        '<div class="svsecttl">📚 오늘 외운 20단어</div>' +
        '<div class="svwordsgrid">' + wordCards + '</div>' +
        '<div class="svactions">' +
          '<button type="button" class="svbtn primary big" data-act="svteststart">🔥 오늘 시험 다시 풀기</button>' +
          '<button type="button" class="svbtn dark" data-act="svnextday">➡️ 다음 Day(Day ' + wrapDay(d.day + 1) + ') 풀기</button>' +
          '<button type="button" class="svbtn ghost" data-act="svprevday">◀ 이전 Day(Day ' + wrapDay(d.day - 1) + ')</button>' +
          '<button type="button" class="svbtn primary" data-act="svweakgo">⚡ 약점 단어 집중 복습</button>' +
          '<button type="button" class="svbtn ghost" data-act="svtab" data-tab="all">📚 전체 단어장</button>' +
          '<button type="button" class="svbtn ghost" data-act="svmemagain">🃏 오늘 단어 다시 암기</button>' +
          '<button type="button" class="svbtn ghost" data-act="mode" data-mode="learn">👦 학습 홈으로</button>' +
        '</div>' +
        '<div class="svnote">🎟️ 버스 티켓은 하루에 한 번, 스파르타 영단어를 <b>100% 통과</b>했을 때만 적립돼요. 내일은 Day ' + (((d.day) % TOTAL_DAYS) + 1) + '이 기다려요!</div>' +
      '</div>';
  }

  /* ───────────── 오늘 화면 조립 ───────────── */
  function normalizeToday(d) {
    /* 마지막 문제는 피드백을 본 뒤 '결과 보기'를 눌러야 넘어간다. 여기서는 인덱스가 범위를 벗어난 경우만 복구 */
    if (d.stage === 'test' && d.qIndex >= d.questions.length) {
      finalizeRound(d, 'test');
      return true;
    }
    if (d.stage === 'retest' && d.retest && d.retest.qIndex >= d.retest.questions.length) {
      finalizeRound(d, 'retest');
      return true;
    }
    return false;
  }
  /* 새로고침·재방문 뒤 풀던 시험이 저장돼 있을 때 보여 주는 '이어서 풀기 / 새로 시작' 배너 */
  function resumeBannerHtml(d) {
    if (!resumePrompt) return '';
    var p = quizProgress(d);
    if (!p || !p.active || d.stage === 'memorize' || d.stage === 'done') return '';
    return '<div class="svresume-banner" role="status" aria-live="polite">' +
        '<div class="svresume-ic" aria-hidden="true">💾</div>' +
        '<div class="svresume-tx"><b>풀던 시험이 저장돼 있어요!</b>' +
          '<span>' + esc(p.label) + ' · ' + p.current + ' / ' + p.total + ' 문제 · 맞힘 ' + p.ok + (p.bad ? ' · 틀림 ' + p.bad : '') + ' — 이어서 풀까요?</span></div>' +
        '<div class="svresume-btns">' +
          '<button type="button" class="svbtn primary" data-act="svresumeok">▶ 이어서 풀기</button>' +
          '<button type="button" class="svbtn ghost" data-act="svresumefresh">🔄 새로 시작</button>' +
        '</div>' +
      '</div>';
  }
  function todayView() {
    var d = getDay(todayKey());
    if (normalizeToday(d)) { d = getDay(todayKey()); }
    var banner = resumeBannerHtml(d);
    if (d.stage === 'memorize') return memorizeHtml(d);
    if (d.stage === 'test') return banner + quizHtml(d, 'test');
    if (d.stage === 'drillintro') return banner + drillIntroHtml(d);
    if (d.stage === 'drill') return banner + drillHtml(d);
    if (d.stage === 'retestintro') return banner + retestIntroHtml(d);
    if (d.stage === 'retest') return banner + quizHtml(d, 'retest');
    return doneHtml(d);
  }

  /* ───────────── ⚡ 약점 단어 집중 복습 ───────────── */
  var weakUI = { mode: 'list', i: 0, back: false, quiz: null };
  function weakView() {
    var list = weakWords();
    /* 미니 테스트를 시작했으면, 도중에 약점 단어가 모두 졸업해도 결과 화면까지 보여 준다 */
    if (weakUI.mode === 'quiz' && weakUI.quiz) return weakQuizHtml(list);
    if (!list.length) {
      return '<div class="svresult card good enter">' +
        '<div class="svres-ic">⚡</div><h2>약점 단어가 없어요!</h2>' +
        '<p class="svres-lead">시험에서 틀린 단어가 생기면 여기에 모여요.<br>틀린 단어는 <b>2번 연속 맞히면</b> 약점 목록에서 졸업해요! 🎓</p>' +
        '<button type="button" class="svbtn primary big wide" data-act="svtab" data-tab="today">🔥 오늘의 20단어 하러 가기</button>' +
      '</div>';
    }
    if (weakUI.mode === 'cards') return weakCardsHtml(list);
    if (weakUI.mode === 'quiz') return weakQuizHtml(list);
    var rows = list.map(function (w) {
      var p = pget(w.id) || {};
      return '<div class="svweakrow">' +
        '<div class="svweak-main"><div class="svweak-w"><b>' + esc(w.word) + '</b> <em>[' + esc(w.pron) + ']</em> <span class="svlib-pos">' + esc(w.pos) + '</span> <span class="svtag star">틀린 ' + (p.w || 1) + '번</span></div>' +
          '<div class="svweak-m">' + esc(w.meaning) + '</div>' +
          '<div class="svweak-meta">' + (p.last ? ('마지막 학습 ' + esc(p.last)) : '') + ' · 연속 맞힘 ' + (p.crun || 0) + '/2 · ' + masteryLabel(masteryOf(w.id)) + '</div></div>' +
        '<div class="svweak-btns">' + sayBtn(w.word, false) + sayBtn(w.word, true) +
          '<button type="button" class="sv-say" data-act="svstar" data-w="' + w.id + '" aria-label="헷갈려요">' + (p.star ? '⭐' : '☆') + '</button></div>' +
      '</div>';
    }).join('');
    return '<div class="svtopcard weak">' +
        '<div class="svtop-l"><span class="svkicker">⚡ WEAK WORDS</span><h1>약점 단어 집중 복습 <span>' + list.length + '개</span></h1>' +
        '<p>시험에서 틀린 단어만 모았어요. 플래시카드로 다시 외우고 미니 테스트에 <b>2번 연속</b> 맞히면 졸업! 🎓</p></div>' +
        '<div class="svtop-r"><div class="svring"><b>' + list.length + '</b><span>개</span></div><small>약점 단어</small></div>' +
      '</div>' +
      '<div class="svweak-btns2">' +
        '<button type="button" class="svbtn primary" data-act="svweakmode" data-m="cards">🃏 약점 단어 플래시카드</button>' +
        '<button type="button" class="svbtn dark" data-act="svweakmode" data-m="quiz">⚡ 미니 테스트 (' + Math.min(list.length, 20) + '문제)</button>' +
      '</div>' +
      '<div class="svweaklist">' + rows + '</div>';
  }
  function weakCardsHtml(list) {
    var idx = Math.max(0, Math.min(list.length - 1, weakUI.i || 0));
    var w = BY_ID[list[idx].id], p = pget(w.id) || {};
    var back = !!weakUI.back;
    return '<div class="svqhead"><div class="svqhead-l"><span class="svbadge weak">🃏 약점 단어 플래시카드</span><span class="svqnum"><b>' + (idx + 1) + '</b> / ' + list.length + '</span></div></div>' +
      '<div class="svflash' + (back ? ' back' : '') + '">' +
        '<div class="svflash-top"><span class="svtag star">약점 · 틀린 ' + (p.w || 1) + '번</span><span class="svidx">' + (idx + 1) + ' / ' + list.length + '</span></div>' +
        '<div class="svflash-word">' + esc(w.word) + '</div>' +
        '<div class="svflash-pron">[' + esc(w.pron) + '] · ' + esc(w.pos) + '</div>' +
        '<div class="svaudio">' + sayBtn(w.word, false) + sayBtn(w.word, true) + '</div>' +
        (back ? '<div class="svflash-back enter"><div class="svflash-mean"><span>뜻</span><b>' + esc(w.meaning) + '</b></div>' +
          '<div class="svflash-ex"><div class="en">' + highlightWord(w.example, w.word) + ' ' + sayBtn(w.example, false) + '</div><div class="ko">' + esc(w.exampleKo) + '</div></div>' +
          '<div class="svflash-tip">💡 <b>암기 팁</b> ' + esc(w.tip) + '</div></div>'
          : '<div class="svflash-hide">뜻과 예문은 카드를 뒤집으면 보여요 👆</div>') +
        '<div class="svflash-acts"><button type="button" class="svbtn flip" data-act="svweakflip">' + (back ? '🙈 뜻 가리기' : '👀 뜻 보기 (카드 뒤집기)') + '</button></div>' +
      '</div>' +
      '<div class="svmemnav"><button type="button" class="svnav" data-act="svweakprev"' + (idx <= 0 ? ' disabled' : '') + '>← 이전</button>' +
        '<button type="button" class="svnav" data-act="svweaknext"' + (idx >= list.length - 1 ? ' disabled' : '') + '>다음 →</button></div>' +
      '<div class="svstartrow"><button type="button" class="svbtn primary big" data-act="svweakmode" data-m="quiz">⚡ 이 단어들로 미니 테스트</button>' +
        '<button type="button" class="svbtn ghost" data-act="svweakmode" data-m="list">← 목록으로</button></div>';
  }
  /* 약점 미니 테스트도 진행 상태를 localStorage에 저장 — 탭 전환·새로고침으로 날아가지 않게 */
  function saveWeakSession() {
    try {
      var q = weakUI.quiz;
      if (weakUI.mode === 'quiz' && q && Array.isArray(q.qs) && q.qs.length && q.idx < q.qs.length && Object.keys(q.answers || {}).length) {
        localStorage.setItem(SV_WEAK_SESSION_KEY, JSON.stringify({ v: 1, date: todayKey(), ids: q.ids, qs: q.qs, idx: q.idx, answers: q.answers }));
      } else {
        localStorage.removeItem(SV_WEAK_SESSION_KEY);
      }
    } catch (e) {}
  }
  function loadWeakSession() {
    try {
      var raw = localStorage.getItem(SV_WEAK_SESSION_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (!s || s.v !== 1 || s.date !== todayKey() || !Array.isArray(s.qs) || !s.qs.length || !(s.idx < s.qs.length) || !Object.keys(s.answers || {}).length) {
        localStorage.removeItem(SV_WEAK_SESSION_KEY); return;
      }
      weakUI.quiz = { ids: s.ids || s.qs.map(function (q) { return q.wid; }), qs: s.qs, idx: s.idx | 0, answers: s.answers || {} };
      weakUI.mode = 'quiz';
    } catch (e) {}
  }
  function weakQuizEnsure(list) {
    if (weakUI.quiz && Array.isArray(weakUI.quiz.qs)) return weakUI.quiz;
    var ids = list.slice(0, 20).map(function (w) { return w.id; });
    var rnd = mulberry32(hashStr('weak:' + todayKey()));
    var qs = ids.map(function (id, i) {
      var t = (i % 3 === 0) ? 'spell' : (i % 3 === 1 ? 'en2ko' : 'ko2en');
      return { wid: id, type: t };
    });
    shuffleSeeded(qs, rnd);
    weakUI.quiz = { ids: ids, qs: qs, idx: 0, answers: {} };
    return weakUI.quiz;
  }
  function weakQuizHtml(list) {
    var q = weakQuizEnsure(list);
    if (q.idx >= q.qs.length) return weakQuizResultHtml(q);
    var qi = q.qs[q.idx], w = BY_ID[qi.wid], a = q.answers[q.idx];
    var isLast = q.idx >= q.qs.length - 1;
    var typeLabel = qi.type === 'en2ko' ? '영단어 → 뜻 고르기' : (qi.type === 'ko2en' ? '뜻 → 영단어 고르기' : '✍️ 직접 철자 쓰기');
    var body = '';
    if (qi.type === 'en2ko' || qi.type === 'ko2en') {
      var choices = choicesFor(qi, 'weakq:' + weakUI.quiz.ids.length + ':' + q.idx);
      var opts = choices.map(function (c) {
        var cls = 'svopt';
        if (a) {
          var isCorrect = qi.type === 'en2ko' ? (normAnswer(c) === normAnswer(w.meaning)) : (normAnswer(c) === normAnswer(w.word));
          var isMine = normAnswer(c) === normAnswer(a.val);
          if (isCorrect) cls += ' ok'; else if (isMine) cls += ' bad'; else cls += ' dim';
        }
        return '<button type="button" class="' + cls + '" data-act="svwopt" data-v="' + esc(c) + '"' + (a ? ' disabled' : '') + '>' + esc(c) + '</button>';
      }).join('');
      body = qi.type === 'en2ko'
        ? '<div class="svq-prompt"><span class="svq-lb">이 영단어의 뜻은?</span><div class="svq-word">' + esc(w.word) + '</div><div class="svq-pron">[' + esc(w.pron) + ']</div><div class="svaudio">' + sayBtn(w.word, false) + sayBtn(w.word, true) + '</div></div><div class="svopts">' + opts + '</div>'
        : '<div class="svq-prompt"><span class="svq-lb">이 뜻에 맞는 영단어는?</span><div class="svq-mean">' + esc(w.meaning) + '</div><div class="svq-pos">' + esc(w.pos) + '</div></div><div class="svopts">' + opts + '</div>';
    } else {
      body = '<div class="svq-prompt"><span class="svq-lb">뜻과 예문을 보고 영단어 철자를 써 보세요!</span><div class="svq-mean">' + esc(w.meaning) + '</div><div class="svq-pos">' + esc(w.pos) + '</div>' +
          '<div class="svq-ex">' + esc(exampleBlank(w)) + '<small>' + esc(w.exampleKo) + '</small></div><div class="svaudio">' + sayBtn(w.word, false) + sayBtn(w.word, true) + '</div></div>' +
        '<div class="svspell"><input type="text" id="svWeakIn" class="' + (a ? (a.ok ? 'ok' : 'bad') : '') + '" value="' + esc(a ? a.val : '') + '" placeholder="영단어를 여기에 입력" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="en" inputmode="latin"' + (a ? ' disabled' : '') + '>' +
          (a ? '' : '<button type="button" class="svbtn primary" data-act="svwcheck">확인 ✓</button>') + '</div>';
    }
    var fb = '';
    if (a) {
      fb = a.ok
        ? '<div class="svfb ok"><b>✅ 정답!</b> <span>' + esc(w.word) + ' — ' + esc(w.meaning) + '</span><small>연속 맞힘 ' + (pget(w.id) ? pget(w.id).crun : 0) + '/2 — 2번 연속 맞히면 약점 졸업! 🎓</small></div>'
        : '<div class="svfb bad"><b>❌ 아쉬워요!</b> <span>정답은 <u>' + esc(w.word) + '</u> (' + esc(w.meaning) + ')</span><small>💡 ' + esc(w.tip) + '</small></div>';
      fb += '<button type="button" class="svbtn primary big wide" data-act="svwnext">' + (isLast ? '미니 테스트 결과 보기 →' : '다음 문제 →') + '</button>';
    }
    return '<div class="svqhead"><div class="svqhead-l"><span class="svbadge weak">⚡ 약점 미니 테스트</span><span class="svqnum"><b>' + (q.idx + 1) + '</b> / ' + q.qs.length + '</span></div>' +
        '<div class="svbar"><i style="width:' + Math.round(((q.idx + (a ? 1 : 0)) / q.qs.length) * 100) + '%"></i></div></div>' +
      '<div class="svqcard card"><div class="svqtype">' + typeLabel + '</div>' + body + fb + '</div>';
  }
  function weakQuizResultHtml(q) {
    var ok = 0;
    q.qs.forEach(function (_, i) { if (q.answers[i] && q.answers[i].ok) ok++; });
    var left = weakWords().length;
    return '<div class="svresult card ' + (ok === q.qs.length ? 'good' : 'bad') + ' enter">' +
      '<div class="svres-ic">' + (ok === q.qs.length ? '🎓' : '💪') + '</div>' +
      '<h2>약점 미니 테스트 ' + ok + ' / ' + q.qs.length + '</h2>' +
      '<p class="svres-lead">' + (ok === q.qs.length ? '전부 맞혔어요! 맞힌 단어는 연속 맞힘 횟수가 쌓여 약점에서 졸업해요 🎓' : '틀린 단어는 약점 목록에 그대로 남아요. 다시 외우고 또 도전!') + '</p>' +
      '<div class="svres-score"><div><b>' + ok + '</b><span>맞힘</span></div><div><b>' + (q.qs.length - ok) + '</b><span>틀림</span></div><div><b>' + left + '</b><span>남은 약점</span></div></div>' +
      '<div class="svactions">' +
        '<button type="button" class="svbtn primary big" data-act="svweakquizagain">⚡ 약점 미니 테스트 다시 보기</button>' +
        '<button type="button" class="svbtn ghost" data-act="svweakmode" data-m="list">📋 약점 단어 목록으로</button>' +
        '<button type="button" class="svbtn ghost" data-act="svweakmode" data-m="cards">🃏 약점 플래시카드로 외우기</button>' +
      '</div></div>';
  }

  /* ───────────── 📚 전체 단어장 ───────────── */
  var lib = { q: '', day: 'all', hide: false, limit: 60 };
  function libFiltered() {
    var q = normAnswer(lib.q);
    return WORDS.filter(function (w) {
      if (lib.day !== 'all' && w.day !== (+lib.day)) return false;
      if (!q) return true;
      return normAnswer(w.word).indexOf(q) >= 0 || normAnswer(w.meaning).indexOf(q) >= 0 || normAnswer(w.example).indexOf(q) >= 0;
    });
  }
  function libListHtml() {
    var list = libFiltered();
    if (!list.length) return '<div class="sv-empty"><div class="e">🔍</div><b>찾는 단어가 없어요</b><span>다른 검색어나 Day를 골라 보세요.</span></div>';
    var shown = list.slice(0, lib.limit);
    var rows = shown.map(function (w) {
      var p = pget(w.id) || {};
      var badges = (isWeakId(w.id) ? '<span class="svtag star">약점</span>' : '') +
        ((p.seen || 0) > 0 ? '<span class="svtag seen">' + masteryLabel(masteryOf(w.id)) + '</span>' : '');
      return '<div class="svlibrow">' +
          '<div class="svlib-main">' +
            '<div class="svlib-w"><b>' + esc(w.word) + '</b> <em>[' + esc(w.pron) + ']</em> <span class="svlib-pos">' + esc(w.pos) + '</span> ' + badges + '</div>' +
            '<div class="svlib-mean">' + (lib.hide ? '<span class="svblur">뜻 가리기</span>' : esc(w.meaning)) + '</div>' +
            (lib.hide ? '' :
              '<div class="svlib-ex">' + highlightWord(w.example, w.word) + '<span>' + esc(w.exampleKo) + '</span></div>' +
              '<div class="svlib-tip">💡 ' + esc(w.tip) + '</div>') +
          '</div>' +
          '<div class="svlib-btns">' + sayBtn(w.word, false) + sayBtn(w.word, true) +
            '<button type="button" class="sv-say' + (p.star ? ' on' : '') + '" data-act="svstar" data-w="' + w.id + '" aria-label="헷갈려요">' + (p.star ? '⭐' : '☆') + '</button></div>' +
        '</div>';
    }).join('');
    var more = list.length > shown.length
      ? '<button type="button" class="svbtn ghost wide" data-act="svmore">더 보기 (' + shown.length + ' / ' + list.length + ')</button>' : '';
    return rows + more;
  }
  function libDayChips() {
    var out = '<button type="button" class="svday' + (lib.day === 'all' ? ' on' : '') + '" data-act="svday" data-d="all">전체</button>';
    DAYS.forEach(function (dd) {
      out += '<button type="button" class="svday' + (String(lib.day) === String(dd.day) ? ' on' : '') + '" data-act="svday" data-d="' + dd.day + '" title="' + esc(dd.title) + '">D' + dd.day + '</button>';
    });
    return out;
  }
  function libView() {
    var list = libFiltered();
    return '<div class="svtopcard lib">' +
        '<div class="svtop-l"><span class="svkicker">📚 WORD BOOK</span><h1>전체 단어장 <span>' + TOTAL_WORDS + '단어 · ' + TOTAL_DAYS + '일</span></h1>' +
        '<p>Day별 주제로 묶인 초등 필수 + 선행 영단어예요. 검색하거나 <b>뜻 가리기</b> 모드로 셀프 테스트!</p></div>' +
        '<div class="svtop-r"><div class="svring"><b>' + learnedCount() + '</b><span>/ ' + TOTAL_WORDS + '</span></div><small>외운 단어</small></div>' +
      '</div>' +
      '<div class="svlib-tools">' +
        '<input type="search" id="svSearch" placeholder="🔍 영단어 · 뜻 검색" value="' + esc(lib.q) + '" autocomplete="off">' +
        '<button type="button" class="svbtn ' + (lib.hide ? 'dark' : 'ghost') + ' togglehide" data-act="svhide">' + (lib.hide ? '🙈 뜻 가리기 ON' : '👀 뜻 가리기') + '</button>' +
      '</div>' +
      '<div class="svdays">' + libDayChips() + '</div>' +
      '<div class="svlibcount">' + (lib.day === 'all' ? '전체' : ('Day ' + lib.day + ' · ' + esc(dayTitle(+lib.day)))) + ' · <b>' + list.length + '</b>개</div>' +
      '<div class="svliblist" id="svLibList">' + libListHtml() + '</div>';
  }

  /* ───────────── 서브바 · HUD · 홈/숙제 카드 ───────────── */
  function subbar() {
    var t = SV.tab || 'today';
    var info = todaysInfo();
    var wk = weakWords().length;
    var d = info.d;
    var todayChip = info.passed ? '🎉 오늘 통과 완료' : ('오늘 ' + (d ? answeredCount(d) : 0) + '/' + TOTAL_Q);
    return '<div class="seg svseg" role="tablist" aria-label="스파르타 영단어 메뉴">' +
        '<button type="button" class="' + (t === 'today' ? 'on' : '') + '" data-act="svtab" data-tab="today" role="tab">🔥 오늘의 20단어</button>' +
        '<button type="button" class="' + (t === 'weak' ? 'on' : '') + '" data-act="svtab" data-tab="weak" role="tab">⚡ 약점 단어 <span class="svcnt">' + wk + '</span></button>' +
        '<button type="button" class="' + (t === 'all' ? 'on' : '') + '" data-act="svtab" data-tab="all" role="tab">📚 전체 단어장</button>' +
      '</div>' +
      '<button type="button" class="chip svtodaychip ' + (info.passed ? 'done' : '') + '" data-act="svtab" data-tab="today">' + todayChip + '</button>';
  }
  function updateHud() {
    var info = todaysInfo();
    var n = $('#svHudN'), tk = $('#svHudT');
    if (n) n.textContent = info.passed ? TOTAL_Q : (info.d ? answeredCount(info.d) : 0);
    if (tk && typeof TR !== 'undefined' && TR) tk.textContent = TR.tickets;
  }
  function homeCard() {
    var info;
    try { info = todaysInfo(); } catch (e) { return ''; }
    return '<button type="button" class="svhome' + (info.passed ? ' done' : '') + '" data-act="svgo">' +
        '<span class="svhome-ic">' + (info.passed ? '🏆' : '🔥') + '</span>' +
        '<span class="svhome-tx"><b>오늘의 스파르타 영단어 <em>새 15 + 복습 5</em></b>' +
          '<span>Day ' + info.day + ' · ' + esc(info.title) + ' · ' + esc(info.status) + '</span></span>' +
        '<span class="svhome-cta">' + (info.passed ? '다시 보기' : '바로 시작 →') + '</span>' +
      '</button>';
  }
  function hwCard() {
    var info;
    try { info = todaysInfo(); } catch (e) { return ''; }
    return '<div class="svhw' + (info.passed ? ' done' : '') + '">' +
        '<div class="svhw-tx"><b>🔥 오늘의 스파르타 영단어 (새 15 + 복습 5)</b>' +
          '<span>Day ' + info.day + ' · ' + esc(info.title) + ' · ' + esc(info.status) + '</span></div>' +
        '<button type="button" class="svbtn ' + (info.passed ? 'ghost' : 'primary') + '" data-act="svgo">' + (info.passed ? '완료 다시 보기' : '바로 시작 →') + '</button>' +
      '</div>';
  }
  function goToday() {
    SV.tab = 'today';
    if (document.body.dataset.mode === 'vocab' && typeof renderAll === 'function') renderAll();
  }

  /* ───────────── 메인 렌더 ───────────── */
  function afterRender() {
    /* 철자 쓰기 문제는 원어민 발음을 자동으로 한 번 들려준다 */
    try {
      var d = getDay(todayKey());
      var q = null;
      if (d.stage === 'test') q = d.questions[d.qIndex];
      else if (d.stage === 'retest' && d.retest) q = d.retest.questions[d.retest.qIndex];
      if (q && q.type === 'spell') {
        var ans = d.stage === 'test' ? d.answers[d.qIndex] : (d.retest ? d.retest.answers[d.retest.qIndex] : null);
        if (!ans) {
          var w = BY_ID[q.wid];
          setTimeout(function () { svSpeak(w.word, false); }, 260);
        }
      }
    } catch (e) {}
  }
  var lastRenderedDate = '';
  function render() {
    var v = document.getElementById('view'); if (!v) return;
    var t = SV.tab || 'today';
    var html;
    try {
      if (t === 'weak') html = weakView();
      else if (t === 'all') html = libView();
      else html = todayView();
    } catch (e) {
      console.error('[SV] render error', e);
      html = '<div class="sv-empty"><div class="e">⚠️</div><b>영단어 화면을 그리는 중 문제가 생겼어요</b><span>' + esc(e && e.message) + '</span></div>';
    }
    v.innerHTML = html;
    lastRenderedDate = todayKey();
    updateHud();
    afterRender();
  }
  /* 자정을 넘겨 탭을 다시 켜거나 창에 포커스가 오면 날짜가 바뀐 걸 감지해 오늘 화면으로 새로 그린다 */
  function checkDateRollover() {
    try {
      if (!document.body || document.body.dataset.mode !== 'vocab') return;
      if (typeof document.visibilityState === 'string' && document.visibilityState === 'hidden') return;
      if (lastRenderedDate === todayKey()) return;
      lastRenderedDate = todayKey();
      refreshAll();
    } catch (e) {}
  }

  /* ───────────── 동작(액션) 처리 ───────────── */
  function refreshAll() {
    if (typeof renderAll === 'function' && document.body.dataset.mode === 'vocab') renderAll();
    else render();
  }
  function topScroll() { try { window.scrollTo(0, 0); } catch (e) {} }

  function evalToday(d, kind, val) {
    resumePrompt = false;                                    /* 답을 쓰기 시작하면 '이어서 풀기' 배너는 자연히 닫힌다 */
    var st = kind === 'retest' ? { qs: d.retest.questions, idx: d.retest.qIndex, ans: d.retest.answers } : { qs: d.questions, idx: d.qIndex, ans: d.answers };
    if (st.ans[st.idx]) return;                              /* 이미 답한 문제 */
    var q = st.qs[st.idx], w = BY_ID[q.wid];
    var ok;
    if (q.type === 'en2ko') ok = normAnswer(val) === normAnswer(w.meaning);
    else if (q.type === 'ko2en') ok = normAnswer(val) === normAnswer(w.word);
    else ok = normSpell(val) === normSpell(w.word);
    st.ans[st.idx] = { ok: !!ok, val: String(val == null ? '' : val).slice(0, 60) };
    recordAnswer(q.wid, ok);
    saveState();
    try { if (typeof ding === 'function') ding(!!ok); } catch (e) {}
    refreshAll();
  }
  function nextToday(d, kind) {
    if (kind === 'retest') {
      if (!d.retest) return;
      if (d.retest.qIndex >= d.retest.questions.length - 1) finalizeRound(d, 'retest');
      else d.retest.qIndex++;
    } else {
      if (d.qIndex >= d.questions.length - 1) finalizeRound(d, 'test');
      else d.qIndex++;
    }
    qNavAt = Date.now();
    saveState();
    refreshAll(); topScroll();
  }
  function checkDrill(d) {
    var inp = document.getElementById('svDrillIn'); if (!inp) return;
    var id = d.wrongIds[d.drillIndex], w = BY_ID[id];
    var cnt = d.drill[id] || 0;
    if (cnt >= DRILL_TIMES) return;
    var val = inp.value;
    if (!val || !val.trim()) { try { if (typeof toast === 'function') toast('영단어를 먼저 써 보세요!'); } catch (e) {} return; }
    if (normSpell(val) === normSpell(w.word)) {
      d.drill[id] = cnt + 1;
      d.drillDone[id] = (d.drillDone[id] || []).concat([val.trim()]);
      saveState();
      try { if (typeof ding === 'function') ding(true); } catch (e) {}
      try { if (typeof toast === 'function') toast((d.drill[id] >= DRILL_TIMES ? '✅ ' : '✓ ') + cnt + 1 + '/' + DRILL_TIMES + ' 번 썼어요!'); } catch (e) {}
      refreshAll();
      var nx = document.getElementById('svDrillIn');
      if (d.drill[id] < DRILL_TIMES && nx) { nx.value = ''; try { nx.focus(); } catch (e) {} }
    } else {
      try { if (typeof ding === 'function') ding(false); } catch (e) {}
      try { if (typeof toast === 'function') toast('철자가 달라요! 단어를 천천히 보고 다시 써 보세요.'); } catch (e) {}
      var box = inp.closest('.svdrill');
      if (box) { box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
    }
  }
  function weakEval(val) {
    var q = weakUI.quiz; if (!q) return;
    if (q.answers[q.idx]) return;
    resumePrompt = false;
    var qi = q.qs[q.idx], w = BY_ID[qi.wid];
    var ok;
    if (qi.type === 'en2ko') ok = normAnswer(val) === normAnswer(w.meaning);
    else if (qi.type === 'ko2en') ok = normAnswer(val) === normAnswer(w.word);
    else ok = normSpell(val) === normSpell(w.word);
    q.answers[q.idx] = { ok: !!ok, val: String(val == null ? '' : val).slice(0, 60) };
    recordAnswer(qi.wid, ok);
    saveState();
    saveWeakSession();
    try { if (typeof ding === 'function') ding(!!ok); } catch (e) {}
    refreshAll();
  }
  function weakNext() {
    var q = weakUI.quiz; if (!q) return;
    q.idx++;
    qNavAt = Date.now();
    saveState();
    saveWeakSession();
    refreshAll(); topScroll();
  }

  /* 더블탭 방지: 문제를 넘긴 직후 아주 짧은 동안(200ms) 답안·다음 버튼 클릭을 무시한다.
     빠르게 두 번 눌러도 다음 문제의 보기를 의도치 않게 고르거나 두 번 넘어가지 않는다. */
  var qNavAt = 0;
  function justAdvanced(act) {
    if (act !== 'svopt' && act !== 'svcheck' && act !== 'svnext' && act !== 'svwopt' && act !== 'svwcheck' && act !== 'svwnext') return false;
    return (Date.now() - qNavAt) < 200;
  }
  function onClick(e) {
    var t = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.dataset.act || '';
    if (act.indexOf('sv') !== 0) return;
    var d, today = todayKey();

    /* 확인 모달 (이탈·재시작 방지) */
    if (act === 'svguardstay') { e.preventDefault(); closeGuard(false); return; }
    if (act === 'svguardleave') { e.preventDefault(); closeGuard(true); return; }
    if (guardOpen()) { e.preventDefault(); return; }   /* 모달이 떠 있으면 뒤쪽 버튼은 눌리지 않는다 */
    if (justAdvanced(act)) { e.preventDefault(); return; }

    /* 공통 */
    if (act === 'svsay') { e.preventDefault(); svSpeak(t.dataset.t, t.dataset.slow === '1'); return; }
    if (act === 'svgo') {
      e.preventDefault();
      try { if (typeof closeToday === 'function') closeToday(); } catch (err) {}
      SV.tab = 'today';
      resetTodayToTest();
      if (typeof setMode === 'function') { setMode('vocab'); } else refreshAll();
      SV.tab = 'today';
      if (typeof renderAll === 'function') renderAll();
      topScroll();
      return;
    }
    if (act === 'svtab') {
      var wantTab = t.dataset.tab || 'today';
      var goTab = function () {
        if (wantTab === 'today' && SV.tab === 'today') { resetTodayToTest(); refreshAll(); topScroll(); return; }
        SV.tab = wantTab;
        if (SV.tab === 'weak') { if (weakUI.mode !== 'quiz' || !weakUI.quiz) weakUI.mode = 'list'; }
        if (SV.tab === 'today') resetTodayToTest();      /* 오늘 탭 = 시험부터 (풀던 게 있으면 이어서) */
        refreshAll(); topScroll();
      };
      if (SV.tab === 'today' && wantTab !== 'today' && isQuizActive(state.days[today])) {
        openGuard('exit', quizProgress(state.days[today]), goTab); return;
      }
      if (SV.tab === 'weak' && wantTab !== 'weak' && weakQuizActive()) {
        openGuard('exit', weakProgress(), goTab); return;
      }
      goTab(); return;
    }
    if (act === 'svstar') {
      var p = ensureP(t.dataset.w); p.star = !p.star; saveState();
      try { if (typeof toast === 'function') toast(p.star ? '⭐ 헷갈려요에 담았어요 — 복습 때 우선으로 나와요' : '헷갈려요에서 뺐어요'); } catch (err) {}
      refreshAll(); return;
    }
    if (act === 'svweakgo') { SV.tab = 'weak'; if (weakUI.mode !== 'quiz' || !weakUI.quiz) weakUI.mode = 'list'; refreshAll(); topScroll(); return; }

    /* 이어서 풀기 / 새로 시작 (새로고침 뒤 저장된 세션 배너) */
    if (act === 'svresumeok') { resumePrompt = false; refreshAll(); topScroll(); return; }
    if (act === 'svresumefresh') {
      d = getDay(today);
      openGuard('restart', quizProgress(d), function () {
        resetDaySession(d); saveState(); refreshAll(); topScroll();
        try { if (typeof toast === 'function') toast('🔄 처음부터 새로 시작!'); } catch (err) {}
      });
      return;
    }
    if (act === 'svrestart') {
      d = getDay(today);
      if (isQuizActive(d) || hasAnswers(d) || (d.wrongIds && d.wrongIds.length && d.stage !== 'done')) {
        openGuard('restart', quizProgress(d), function () {
          resetDaySession(d); saveState(); refreshAll(); topScroll();
          try { if (typeof toast === 'function') toast('🔄 처음부터 새로 시작!'); } catch (err) {}
        });
      } else { resetDaySession(d); saveState(); refreshAll(); topScroll(); }
      return;
    }

    /* 오늘의 20단어 — 암기 카드 */
    if (act === 'svflip') { d = getDay(today); d.mem.back = !d.mem.back; saveState(); refreshAll(); return; }
    if (act === 'svmemprev') { d = getDay(today); d.mem.i = Math.max(0, (d.mem.i || 0) - 1); d.mem.back = false; saveState(); refreshAll(); topScroll(); return; }
    if (act === 'svmemnext') {
      d = getDay(today); var deckN = memorizeDeck(d).length;
      d.mem.i = Math.min(deckN - 1, (d.mem.i || 0) + 1); d.mem.back = false; saveState(); refreshAll(); topScroll(); return;
    }
    if (act === 'svmemgo') { d = getDay(today); d.mem.i = Math.max(0, Math.min(memorizeDeck(d).length - 1, +t.dataset.i || 0)); d.mem.back = false; saveState(); refreshAll(); topScroll(); return; }
    if (act === 'svmemlist') { d = getDay(today); d.mem.list = !d.mem.list; saveState(); refreshAll(); return; }
    if (act === 'svteststart') {
      d = getDay(today);
      if (d.passed) {
        /* 통과한 뒤 '오늘 시험 다시 풀기' — 티켓은 중복 적립되지 않음 */
        resetDaySession(d);
        saveState(); refreshAll(); topScroll();
        try { if (typeof toast === 'function') toast('🔥 오늘 시험 다시 풀기! 100%를 맞혀야 통과!'); } catch (err) {}
        return;
      }
      if (d.stage === 'memorize' && (hasAnswers(d) || d.memFrom)) {
        /* ★ 풀던 시험이 있으면 절대 초기화하지 않고 이어서 푼다 */
        resumeFromPause(d);
        saveState(); refreshAll(); topScroll();
        try { if (typeof toast === 'function') toast('▶ 풀던 데서 이어서!' + (d.stage === 'test' ? (' ' + ((d.qIndex || 0) + 1) + '번 문제') : '')); } catch (err) {}
        return;
      }
      d.stage = 'test'; d.qIndex = 0; d.answers = {}; d.retest = null; d.memFrom = null;
      saveState(); refreshAll(); topScroll();
      try { if (typeof toast === 'function') toast('🔥 스파르타 단어 시험 시작! 100%를 맞혀야 통과!'); } catch (err) {}
      return;
    }
    if (act === 'svmemagain') {
      d = getDay(today);
      if (d.stage === 'memorize') { refreshAll(); return; }
      if (isQuizActive(d)) { openGuard('exit', quizProgress(d), function () { pauseToMemorize(d); }); return; }
      pauseToMemorize(d); return;
    }

    /* Day 전환 — 이전/다음/직접 선택 (진행 중이면 확인 모달) */
    if (act === 'svprevday' || act === 'svnextday' || act === 'svsetday') {
      d = getDay(today);
      var targetDay;
      if (act === 'svprevday') targetDay = d.day - 1;
      else if (act === 'svnextday') targetDay = d.day + 1;
      else {
        targetDay = +t.dataset.d;
        if (!(targetDay >= 1 && targetDay <= TOTAL_DAYS) || targetDay === d.day) {
          try { if (typeof toast === 'function') toast('이미 Day ' + d.day + '이에요'); } catch (err) {}
          return;
        }
      }
      var goDay = function () { setDay(targetDay); };
      if (isQuizActive(d) || (d.stage === 'memorize' && hasAnswers(d))) {
        openGuard('day', quizProgress(d) || { label: '🔥 스파르타 단어 시험', answered: 0, ok: 0, bad: 0, total: TOTAL_Q, current: 1, active: true }, goDay); return;
      }
      goDay(); return;
    }
    if (act === 'svmode') { applyTestMode(t.dataset.m || 'spell'); return; }

    /* 오늘의 20단어 — 시험/재시험 */
    if (act === 'svopt') {
      d = getDay(today);
      evalToday(d, t.dataset.kind || 'test', t.dataset.v); return;
    }
    if (act === 'svcheck') {
      d = getDay(today);
      var inp = document.getElementById('svSpell');
      if (!inp) return;
      if (!inp.value.trim()) { try { if (typeof toast === 'function') toast('영단어 철자를 먼저 써 보세요!'); } catch (err) {} inp.focus(); return; }
      evalToday(d, t.dataset.kind || 'test', inp.value); return;
    }
    if (act === 'svnext') { d = getDay(today); nextToday(d, t.dataset.kind || 'test'); return; }

    /* 오답 드릴 */
    if (act === 'svdrillstart') { d = getDay(today); d.stage = 'drill'; d.drillIndex = 0; d.drill = {}; d.drillDone = {}; d.drillHint = {}; saveState(); refreshAll(); topScroll(); return; }
    if (act === 'svdrillcheck') { d = getDay(today); checkDrill(d); return; }
    if (act === 'svdrillhint') {
      d = getDay(today); var hid = d.wrongIds[d.drillIndex]; var hw = BY_ID[hid];
      d.drillHint[hid] = Math.min(hw.word.length, (d.drillHint[hid] || 0) + 1); saveState(); refreshAll();
      var nn = document.getElementById('svDrillIn'); if (nn) { try { nn.focus(); } catch (err) {} }
      return;
    }
    if (act === 'svdrillnext') {
      d = getDay(today); d.drillIndex = (d.drillIndex || 0) + 1;
      if (d.drillIndex >= d.wrongIds.length) d.stage = 'retestintro';
      saveState(); refreshAll(); topScroll(); return;
    }
    if (act === 'svreteststart') {
      d = getDay(today);
      d.retries = (d.retries || 0) + 1;
      d.retest = { questions: makeRetest(d.wrongIds.slice(), d.retries, today + ':' + d.day), qIndex: 0, answers: {} };
      d.stage = 'retest'; saveState(); refreshAll(); topScroll();
      try { if (typeof toast === 'function') toast('⚡ 틀린 단어만 재시험! 100%를 맞히면 통과!'); } catch (err) {}
      return;
    }

    /* 약점 단어 */
    if (act === 'svweakmode') {
      weakUI.mode = t.dataset.m || 'list'; weakUI.i = 0; weakUI.back = false;
      if (weakUI.mode === 'quiz' && t.dataset.m === 'quiz') weakUI.quiz = null;
      saveWeakSession();
      refreshAll(); topScroll(); return;
    }
    if (act === 'svweakflip') { weakUI.back = !weakUI.back; refreshAll(); return; }
    if (act === 'svweakprev') { weakUI.i = Math.max(0, (weakUI.i || 0) - 1); weakUI.back = false; refreshAll(); return; }
    if (act === 'svweaknext') { var wl = weakWords(); weakUI.i = Math.min(Math.max(0, wl.length - 1), (weakUI.i || 0) + 1); weakUI.back = false; refreshAll(); return; }
    if (act === 'svwopt') { weakEval(t.dataset.v); return; }
    if (act === 'svwcheck') { var wi = document.getElementById('svWeakIn'); if (!wi) return; if (!wi.value.trim()) { try { if (typeof toast === 'function') toast('영단어 철자를 먼저 써 보세요!'); } catch (err) {} wi.focus(); return; } weakEval(wi.value); return; }
    if (act === 'svwnext') { weakNext(); return; }
    if (act === 'svweakquizagain') { weakUI.quiz = null; weakUI.mode = 'quiz'; saveWeakSession(); refreshAll(); topScroll(); return; }

    /* 전체 단어장 */
    if (act === 'svday') { lib.day = t.dataset.d || 'all'; lib.limit = 60; refreshAll(); return; }
    if (act === 'svhide') { lib.hide = !lib.hide; refreshAll(); return; }
    if (act === 'svmore') { lib.limit += 60; var box = document.getElementById('svLibList'); if (box) box.innerHTML = libListHtml(); return; }
  }

  function onInput(e) {
    if (e.target && e.target.id === 'svSearch') {
      lib.q = e.target.value || '';
      lib.limit = 60;
      clearTimeout(onInput._t);
      onInput._t = setTimeout(function () {
        var box = document.getElementById('svLibList'); if (box) box.innerHTML = libListHtml();
        var cnt = document.querySelector('.svlibcount');
        if (cnt && lib.day === 'all') cnt.innerHTML = '전체 · <b>' + libFiltered().length + '</b>개';
      }, 180);
    }
  }
  function onKeydown(e) {
    if (e.key === 'Escape' && guardOpen()) { e.preventDefault(); closeGuard(false); return; }   /* Esc = 계속 풀기 */
    if (guardOpen()) {
      /* 모달이 떠 있으면 Enter = 기본 버튼(계속 풀기). 단 [잠시 나가기]에 포커스가 있을 때만 그 버튼으로 나간다 */
      if (e.key === 'Enter' && !(e.target && e.target.id === 'svGuardLeave')) { e.preventDefault(); closeGuard(false); }
      return;
    }
    if (e.key !== 'Enter') return;
    var id = e.target && e.target.id;
    if (id === 'svSpell') {
      e.preventDefault();
      var kind = e.target.dataset.kind || 'test';
      var d = getDay(todayKey());
      if (!e.target.value.trim()) { try { if (typeof toast === 'function') toast('영단어 철자를 먼저 써 보세요!'); } catch (err) {} return; }
      evalToday(d, kind, e.target.value);
    } else if (id === 'svDrillIn') {
      e.preventDefault();
      checkDrill(getDay(todayKey()));
    } else if (id === 'svWeakIn') {
      e.preventDefault();
      if (!e.target.value.trim()) return;
      weakEval(e.target.value);
    } else if (id === 'svSearch') {
      e.preventDefault();
    }
  }

  /* ───────────── 동기화(record.vocab) ───────────── */
  function syncSnapshot() {
    var prog = {};
    Object.keys(state.prog).forEach(function (id) {
      var p = state.prog[id]; if (!p || !BY_ID[id]) return;
      if ((p.seen || 0) > 0 || ((p.r || 0) + (p.w || 0)) > 0 || p.star) {
        prog[id] = [p.w || 0, p.r || 0, p.crun || 0, p.last || '', p.star ? 1 : 0];
      }
    });
    var passed = Object.keys(state.passed || {}).sort().slice(-60);
    var wk = weakWords().map(function (w) { return w.id; });
    return {
      v: 1, updatedAt: new Date().toISOString(), learned: learnedCount(), weakCount: wk.length,
      weak: wk.slice(0, 100), passed: passed, cursor: state.cursor || 1, prog: prog
    };
  }
  function hydrate(snap) {
    if (!snap || typeof snap !== 'object' || snap.v !== 1) return false;
    if (learnedCount() > 0) return false;                    /* 로컬 기록이 있으면 로컬 우선 */
    if (!snap.prog || typeof snap.prog !== 'object') return false;
    var n = 0;
    Object.keys(snap.prog).forEach(function (id) {
      if (!BY_ID[id]) return;
      var a = snap.prog[id]; if (!Array.isArray(a)) return;
      state.prog[id] = { w: +a[0] || 0, r: +a[1] || 0, crun: +a[2] || 0, seen: 1, last: String(a[3] || ''), star: !!a[4] };
      n++;
    });
    if (!n) return false;
    if (Array.isArray(snap.passed)) {
      state.passed = state.passed || {};
      snap.passed.forEach(function (k) { if (typeof k === 'string') state.passed[k] = true; });
    }
    if (+snap.cursor >= 1) state.cursor = Math.max(state.cursor || 1, +snap.cursor | 0);
    saveState();
    if (document.body.dataset.mode === 'vocab' && typeof renderAll === 'function') renderAll();
    return true;
  }

  /* ───────────── 공개 API ───────────── */
  var SV = window.SV = {
    tab: 'today',
    render: render,
    subbar: subbar,
    hud: updateHud,
    homeCard: homeCard,
    hwCard: hwCard,
    goToday: goToday,
    resetTodayToTest: resetTodayToTest,
    learnedCount: learnedCount,
    weakCount: function () { return weakWords().length; },
    todaysInfo: todaysInfo,
    syncSnapshot: syncSnapshot,
    hydrate: hydrate,
    speak: svSpeak,
    requestLeave: requestLeave,
    setTestMode: function (mode, silent) { return applyTestMode(mode, { silent: !!silent }); },
    getTestMode: function () { return state.testMode || 'spell'; },
    /* 테스트/디버그용 */
    _state: function () { return state; },
    _weak: function () { return weakUI; },
    _guard: function () { return guardState.kind; },
    _resumePrompt: function () { return resumePrompt; },
    _progress: function () { return quizProgress(state.days[todayKey()]); },
    _keys: { session: SV_SESSION_KEY, weakSession: SV_WEAK_SESSION_KEY },
    _words: WORDS, _days: DAYS
  };

  restoreSession();
  loadWeakSession();
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('keydown', onKeydown);
  document.addEventListener('visibilitychange', checkDateRollover);
  window.addEventListener('focus', checkDateRollover);
})();

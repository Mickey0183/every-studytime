/* ═══════════════════════════════════════════════════════════════
   Every Studytime · 🎓 TOEFL Junior 기초 입문 — 화면 · 채점 · 기록

   · 문항: toefl-junior-data.js (window.TJ_DATA) · 스타일: toefl-junior.css
   · 진입: 지용이 학습 홈 카드(toeflLearnCard) · OPIc AL 홈 카드(toeflOpicEntry)
           → setMode('toefl') → index.html의 renderToefl()/renderToeflSub() 훅
   · 3가지 영역: Part 1 Listening · Part 2 Language Form & Meaning · Part 3 Reading (총 48문항)
               + 기초 미니 테스트 10문항 × 3가지
                 Set 1(D.mini, 기존 10문항) · Set 2(D.mini2, 새 문제 중심 10문항)
                 · 🎲 랜덤(48문항 중 듣기 3 + 어법 4 + 독해 3을 매번 새로 뽑기)
   · 기록: localStorage 'jiyong.toefl.v1' (최근 20회 · 영역별 최고 점수)
           최고 점수 키: 미니 Set 1 'mini' · Set 2 'mini2' · 랜덤 'minirandom' (기존 'mini' 호환)
           동기화 요약: toeflRecordCompact() → record.toefl
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var D = window.TJ_DATA || { parts: [], mini: [] };
  var VIDEOS = D.videos || [];
  var VCATS = D.videoCats || [];
  var VKEY = 'jiyong.toefl.videos.v1';
  function loadVState() {
    try {
      var d = JSON.parse(localStorage.getItem(VKEY) || '{}') || {};
      return (d.viewed && typeof d.viewed === 'object') ? d : { v: 1, viewed: {} };
    } catch (e) { return { v: 1, viewed: {} }; }
  }
  var VSTATE = loadVState();
  function saveVState() { try { localStorage.setItem(VKEY, JSON.stringify(VSTATE)); } catch (e) { } }
  var KEY = 'jiyong.toefl.v1';
  var MAXATT = 20;
  var NUM = ['①', '②', '③', '④'];
  var ABC = ['A', 'B', 'C', 'D'];

  /* ───────── 공용 도우미 ───────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function toastMsg(m) { try { if (typeof window.toast === 'function') window.toast(m); } catch (e) { } }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function fmtWhen(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function fmtSecs(n) {
    n = Math.max(0, n | 0); var m = Math.floor(n / 60), s = n % 60;
    return m ? (m + '분 ' + s + '초') : (s + '초');
  }

  /* ───────── 문항 색인 만들기 ───────── */
  function blankSnippet(passage, no) {
    var paras = String(passage || '').split(/\n{2,}/);
    for (var i = 0; i < paras.length; i++) {
      if (paras[i].indexOf('{{' + no + '}}') < 0) continue;
      var flat = paras[i].replace(/\n/g, ' ');
      var sents = flat.match(/[^.!?]+[.!?]+["']?|[^.!?]+$/g) || [flat];
      for (var j = 0; j < sents.length; j++) {
        if (sents[j].indexOf('{{' + no + '}}') < 0) continue;
        return sents[j].trim().replace(/\{\{(\d+)\}\}/g, function (m, n) {
          n = +n;
          return n === no ? '_____ (' + n + ')' : '(빈칸 ' + n + ')';
        });
      }
    }
    return '';
  }

  var QMAP = {}, PARTMAP = {}, PARTLIST = [], PARTQ = {};
  (D.parts || []).forEach(function (part) {
    PARTMAP[part.id] = part; PARTLIST.push(part);
    var ids = [];
    (part.groups || []).forEach(function (g) {
      if (part.id === 'language') {
        (g.blanks || []).forEach(function (b) {
          var id = g.id + '-' + b.no;
          QMAP[id] = {
            id: id, partId: part.id, group: g, blank: b,
            kind: g.kind, icon: g.icon || '✏️', badge: '빈칸 (' + b.no + ')',
            text: '빈칸 (' + b.no + ')에 들어갈 알맞은 말을 고르세요.',
            qKo: '', context: blankSnippet(g.passage, b.no),
            choices: b.choices, ans: b.ans, ex: b.ex
          };
          ids.push(id);
        });
      } else {
        (g.items || []).forEach(function (it) {
          QMAP[it.id] = {
            id: it.id, partId: part.id, group: g,
            kind: g.kind, icon: g.icon || (part.emoji || ''), badge: g.badge || '',
            text: it.q, qKo: it.qKo || '', context: '',
            choices: it.choices, ans: it.ans, ex: it.ex
          };
          ids.push(it.id);
        });
      }
    });
    PARTQ[part.id] = ids;
  });

  function totalQuestions() { var n = 0; PARTLIST.forEach(function (p) { n += (PARTQ[p.id] || []).length; }); return n; }
  function partLabel(partId) {
    var p = PARTMAP[partId];
    return p ? ('Part ' + p.no + ' · ' + p.ko) : 'TOEFL Junior';
  }

  /* ───────── 저장 기록 (localStorage 'jiyong.toefl.v1') ───────── */
  function loadDB() {
    var d = {};
    try { d = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { d = {}; }
    var out = { attempts: [], best: {}, updatedAt: null };
    if (Array.isArray(d.attempts)) out.attempts = d.attempts.filter(function (a) { return a && a.at && a.total; });
    if (d.best && typeof d.best === 'object') out.best = d.best;
    if (d.updatedAt) out.updatedAt = d.updatedAt;
    return out;
  }
  var DB = loadDB();
  function saveDB() {
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, updatedAt: DB.updatedAt, attempts: DB.attempts, best: DB.best })); } catch (e) { }
  }
  function computeBest(attempts) {
    var best = {};
    (attempts || []).forEach(function (a) {
      if (!a || !a.total || a.correct == null) return;
      var k = (a.mode === 'mini') ? miniBestKey(a) : (a.partId || 'mini');
      var cur = best[k];
      if (!cur || a.pct > cur.pct || (a.pct === cur.pct && a.total > cur.total)) {
        best[k] = { correct: a.correct, total: a.total, pct: a.pct, at: a.at };
      }
    });
    return best;
  }
  function bestOf(key) { var b = DB.best && DB.best[key]; return (b && b.total) ? b : null; }
  /* 미니 테스트 세트: set1(기존 D.mini) · set2(D.mini2 새 문제) · random(48문항 중 새로 뽑기) */
  function miniSetOf(a) { return (a && a.set === 'set2') ? 'set2' : (a && a.set === 'random') ? 'random' : 'set1'; }
  function miniBestKey(a) { var s = miniSetOf(a); return s === 'set2' ? 'mini2' : s === 'random' ? 'minirandom' : 'mini'; }
  function miniTitle(set) { return set === 'set2' ? '기초 미니 테스트 Set 2' : set === 'random' ? '랜덤 미니 테스트' : '기초 미니 테스트'; }
  function findAttempt(id) {
    if (!id) return null;
    for (var i = DB.attempts.length - 1; i >= 0; i--) { if (DB.attempts[i].id === id) return DB.attempts[i]; }
    return null;
  }

  /* ───────── 실행 상태 ───────── */
  var TJ = {
    view: 'home',          /* home | quiz | result | detail | history */
    session: null,         /* { mode, partId, qids, i, answers, plays, script, startedAt } */
    lastResult: null,
    detail: null,
    showAll: false,
    prevMode: 'learn',
    speakQid: null,
    speakMode: null,
    voiceWarned: false,
    videoCat: 'all',
    openVideo: ''
  };

  function refresh() {
    try {
      if (document.body.dataset.mode === 'toefl' && typeof window.renderAll === 'function') { window.renderAll(); return; }
      if (document.body.dataset.mode === 'learn' && typeof window.renderLearn === 'function') {
        if (typeof lv !== 'undefined' && !lv.unit && !lv.review && lv.tab === 'learn') window.renderLearn();
      }
    } catch (e) { }
  }

  /* ═══════════ 원어민 TTS (듣기 오디오 · 질문 읽어 주기) ═══════════ */
  function pickEnVoice() {
    try {
      var vs = window.speechSynthesis ? (window.speechSynthesis.getVoices() || []) : [];
      var en = vs.filter(function (v) { return /^en([-_]|$)/i.test(v.lang || ''); });
      if (!en.length) return null;
      var pref = /Samantha|Google US English|Aria|Jenny|Michelle|Zira|Karen|Moira|Tessa|Victoria|Allison|Ava|Serena|Kate|Stephanie/i;
      return en.filter(function (v) { return /^en-US/i.test(v.lang || '') && pref.test(v.name || ''); })[0] ||
        en.filter(function (v) { return /^en-US/i.test(v.lang || ''); })[0] ||
        en.filter(function (v) { return pref.test(v.name || ''); })[0] ||
        en.filter(function (v) { return /^en-GB/i.test(v.lang || ''); })[0] ||
        en[0];
    } catch (e) { return null; }
  }
  function cleanAudio(a) {
    return String(a || '').replace(/^[A-Z][a-z]+:\s*/gm, '').replace(/\s*\n+\s*/g, ' ');
  }
  function stopSpeak() {
    TJ.speakQid = null; TJ.speakMode = null;
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { }
  }
  function speakStart(key, mode, text, rate) {
    stopSpeak();
    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') return false;
    var u;
    try { u = new window.SpeechSynthesisUtterance(text); } catch (e) { return false; }
    u.lang = 'en-US'; u.rate = rate; u.pitch = 1.0;
    var v = pickEnVoice(); if (v) { u.voice = v; if (v.lang) u.lang = v.lang; }
    function end(err) {
      if (TJ.speakQid !== key || TJ.speakMode !== mode) return;
      TJ.speakQid = null; TJ.speakMode = null;
      if (err && err !== 'interrupted' && err !== 'canceled' && err !== 'canceled-by-user') {
        if (!TJ.voiceWarned) { TJ.voiceWarned = true; toastMsg('소리를 재생하지 못했어요. 📄 스크립트를 보며 확인해 보세요.'); }
      }
      refresh();
    }
    u.onend = function () { end(null); };
    u.onerror = function (ev) { end(ev && ev.error); };
    TJ.speakQid = key; TJ.speakMode = mode;
    try { window.speechSynthesis.speak(u); } catch (e) { TJ.speakQid = null; TJ.speakMode = null; return false; }
    return true;
  }
  function playAudio(qid, slow) {
    var s = TJ.session; if (!s) return;
    var q = QMAP[qid]; if (!q) return;
    var mode = slow ? 'slow' : 'normal';
    /* 같은 버튼을 다시 누르면 멈춤 (듣기 횟수는 늘지 않음) */
    if (TJ.speakQid === qid && TJ.speakMode === mode) { stopSpeak(); refresh(); return; }
    var used = s.plays[qid] || 0;
    if (used >= 2) { toastMsg('듣기는 2번까지 들을 수 있어요. 📄 스크립트를 보며 확인해 보세요!'); return; }
    var ok = speakStart(qid, mode, cleanAudio(q.group.audio), slow ? 0.68 : 0.92);
    if (!ok) { toastMsg('이 브라우저는 음성 재생을 지원하지 않아요. 📄 스크립트로 확인해 보세요.'); return; }
    s.plays[qid] = used + 1;
    refresh();
  }
  function speakQuestion(qid) {
    var q = QMAP[qid]; if (!q) return;
    var key = 'q:' + qid;
    if (TJ.speakQid === key) { stopSpeak(); refresh(); return; }
    var txt = q.text + ' ' + q.choices.map(function (c, i) { return ABC[i] + '. ' + c + '.'; }).join(' ');
    if (!speakStart(key, 'q', txt, 0.9)) { toastMsg('이 브라우저는 음성 재생을 지원하지 않아요.'); return; }
    refresh();
  }

  /* ═══════════ 세션 진행 ═══════════ */
  function startQids(ids, mode, partId, set) {
    if (!ids || !ids.length) return;
    stopSpeak();
    TJ.openVideo = '';
    TJ.session = { mode: mode, partId: partId || null, set: set || null, qids: ids.slice(), i: 0, answers: {}, plays: {}, script: {}, startedAt: Date.now() };
    TJ.view = 'quiz'; TJ.showAll = false; TJ.detail = null;
    refresh(); window.scrollTo(0, 0);
  }
  function startPart(partId) { startQids(PARTQ[partId] || [], 'part', partId, null); }
  function shuffled(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function pickRandomMini() {
    var pools = { listening: [], language: [], reading: [] };
    Object.keys(QMAP).forEach(function (id) { var q = QMAP[id]; if (pools[q.partId]) pools[q.partId].push(id); });
    function take(list, n) { return shuffled(list).slice(0, n); }
    return take(pools.listening, 3).concat(take(pools.language, 4), take(pools.reading, 3));
  }
  function miniIds(set) {
    var list;
    if (set === 'set2') list = D.mini2 || [];
    else if (set === 'random') list = pickRandomMini();
    else list = D.mini || [];
    return list.filter(function (id) { return !!QMAP[id]; });
  }
  function startMini(set) {
    set = (set === 'set2' || set === 'random') ? set : 'set1';
    var ids = miniIds(set);
    if (!ids.length) return;
    startQids(ids, 'mini', null, set);
  }
  function pickAnswer(c) {
    var s = TJ.session; if (!s) return;
    var qid = s.qids[s.i]; if (!qid) return;
    if (!(c >= 0 && c < QMAP[qid].choices.length)) return;
    s.answers[qid] = c;
    refresh();
  }
  function goNext() {
    var s = TJ.session; if (!s) return;
    if (s.i >= s.qids.length - 1) { submitQuiz(); return; }
    stopSpeak(); s.i++; refresh(); window.scrollTo(0, 0);
  }
  function goPrev() {
    var s = TJ.session; if (!s || s.i <= 0) return;
    stopSpeak(); s.i--; refresh(); window.scrollTo(0, 0);
  }
  function jumpTo(t) {
    var s = TJ.session; if (!s) return;
    var idx = -1;
    var qid = t.getAttribute('data-qid');
    if (qid) idx = s.qids.indexOf(qid);
    else if (t.getAttribute('data-i') != null) idx = +t.getAttribute('data-i');
    if (!(idx >= 0 && idx < s.qids.length)) return;
    stopSpeak(); s.i = idx; refresh(); window.scrollTo(0, 0);
  }
  function toggleScript(qid) {
    var s = TJ.session; if (!s) return;
    s.script[qid] = !s.script[qid]; refresh();
  }
  function submitQuiz() {
    var s = TJ.session; if (!s) return;
    var missing = s.qids.filter(function (id) { return s.answers[id] == null; });
    if (missing.length) {
      stopSpeak(); s.i = s.qids.indexOf(missing[0]); refresh(); window.scrollTo(0, 0);
      toastMsg('아직 안 푼 문제가 ' + missing.length + '개 있어요. 먼저 풀어 보세요!');
      return;
    }
    stopSpeak();
    var correct = 0, byPart = {}, wrong = [];
    s.qids.forEach(function (id) {
      var q = QMAP[id], ok = s.answers[id] === q.ans;
      if (ok) correct++; else wrong.push(id);
      var bp = byPart[q.partId] || (byPart[q.partId] = { c: 0, t: 0 });
      bp.t++; if (ok) bp.c++;
    });
    var total = s.qids.length, pct = Math.round(correct / total * 100);
    var isMini = s.mode === 'mini';
    var att = {
      id: 'tj-' + Date.now(), at: new Date().toISOString(),
      mode: isMini ? 'mini' : 'part', partId: isMini ? null : s.partId,
      set: isMini ? (s.set || 'set1') : null,
      title: isMini ? miniTitle(s.set || 'set1') : partLabel(s.partId),
      qids: s.qids.slice(), answers: Object.assign({}, s.answers),
      correct: correct, total: total, pct: pct, byPart: byPart, wrong: wrong,
      secs: Math.max(1, Math.round((Date.now() - (s.startedAt || Date.now())) / 1000))
    };
    DB.attempts.push(att);
    if (DB.attempts.length > MAXATT) DB.attempts = DB.attempts.slice(-MAXATT);
    DB.best = computeBest(DB.attempts);
    DB.updatedAt = att.at;
    saveDB();
    TJ.lastResult = att; TJ.detail = null; TJ.view = 'result'; TJ.showAll = false; TJ.session = null;
    refresh(); window.scrollTo(0, 0);
    try { if (typeof window.scheduleAutoSync === 'function') window.scheduleAutoSync(); } catch (e) { }
    toastMsg('채점 완료! ' + correct + ' / ' + total + ' (' + pct + '%)');
  }

  /* ═══════════ 화면 조각 ═══════════ */
  function scriptHtml(a) {
    return String(a || '').split('\n').map(function (line) {
      var m = line.match(/^([A-Z][a-z]+):\s*(.*)$/);
      if (m) return '<p><b>' + esc(m[1]) + ':</b> ' + esc(m[2]) + '</p>';
      return '<p>' + esc(line) + '</p>';
    }).join('');
  }
  function plainPassageHtml(text) {
    return String(text || '').split(/\n{2,}/).map(function (par) {
      return '<p>' + esc(par).replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }

  function audioBoxHtml(q, s) {
    var g = q.group, qid = q.id;
    var used = s.plays[qid] || 0;
    var playingN = TJ.speakQid === qid && TJ.speakMode === 'normal';
    var playingS = TJ.speakQid === qid && TJ.speakMode === 'slow';
    var showScript = !!s.script[qid];
    return '<div class="tj-context tj-audio">' +
      '<div class="tj-ahead"><span class="tj-akind">' + g.icon + ' ' + esc(g.kind) + '</span>' +
        '<span class="tj-acount">듣기 <b>' + used + '</b> / 2</span></div>' +
      '<div class="tj-aplay">' +
        '<button class="tjbtn primary' + (playingN ? ' playing' : '') + '" data-tj="play" data-q="' + qid + '">' + (playingN ? '⏹️ 멈추기' : '🔊 재생') + '</button>' +
        '<button class="tjbtn ghost' + (playingS ? ' playing' : '') + '" data-tj="slow" data-q="' + qid + '">' + (playingS ? '⏹️ 멈추기' : '🐢 천천히') + '</button>' +
        '<button class="tjbtn ghost" data-tj="script" data-q="' + qid + '">' + (showScript ? '🙈 스크립트 숨기기' : '📄 스크립트 보기') + '</button>' +
      '</div>' +
      '<div class="tj-hint">' + (used >= 2 ? '듣기를 2번 다 들었어요! 이제 📄 스크립트를 보며 문제를 풀어 보세요.' : '영어로 최대 2번까지 들을 수 있어요. (지금 ' + used + '번 들었어요)') + '</div>' +
      (showScript ? '<div class="tj-script">' + scriptHtml(g.audio) + '</div>' : '') +
      '</div>';
  }

  function languagePassageHtml(q, s) {
    var g = q.group;
    var curNo = q.blank ? q.blank.no : 0;
    var body = String(g.passage || '').split(/\n{2,}/).map(function (par) {
      var inner = esc(par).replace(/\n/g, '<br>').replace(/\{\{(\d+)\}\}/g, function (m, num) {
        var no = +num, id = g.id + '-' + no, ans = s.answers[id];
        var cls = 'tj-blank' + (no === curNo ? ' cur' : '') + (ans != null ? ' filled' : '');
        var label = (ans != null && QMAP[id]) ? (NUM[ans] + ' ' + esc(QMAP[id].choices[ans])) : ('(' + no + ')');
        return '<button class="' + cls + '" data-tj="jump" data-qid="' + id + '" aria-label="빈칸 ' + no + '">' + label + '</button>';
      });
      return '<p>' + inner + '</p>';
    }).join('');
    return '<div class="tj-context tj-passage">' +
      '<div class="tj-phead"><span class="tj-akind">' + g.icon + ' ' + esc(g.kind) + '</span><span class="tj-ptitle">' + esc(g.title) + '</span></div>' +
      '<div class="tj-pbody">' + body + '</div>' +
      '<div class="tj-phint">빈칸을 누르면 그 문제로 바로 이동해요. 지금은 <b>(' + curNo + ')</b>번 빈칸이에요.</div>' +
      '</div>';
  }

  function readingPassageHtml(q) {
    var g = q.group;
    var glos = (g.glossary || []).length ? '<div class="tj-gloss">' + g.glossary.map(function (w) {
      return '<span><b>' + esc(w.w) + '</b> ' + esc(w.m) + '</span>';
    }).join('') + '</div>' : '';
    return '<div class="tj-context tj-passage">' +
      '<div class="tj-phead"><span class="tj-akind">' + g.icon + ' ' + esc(g.kind) + '</span><span class="tj-ptitle">' + esc(g.title) + '</span></div>' +
      '<div class="tj-pbody">' + plainPassageHtml(g.text) + '</div>' + glos +
      '</div>';
  }

  function homeHtml() {
    var totalQ = totalQuestions();    var recents = DB.attempts.slice(-5).reverse();
    var last = recents[0] || null;
    var parts = PARTLIST.map(function (p) {
      var b = bestOf(p.id), cnt = (PARTQ[p.id] || []).length, groups = (p.groups || []).length;
      return '<button class="tj-pcard" data-tj="start" data-part="' + p.id + '">' +
        '<span class="tj-pe">' + p.emoji + '</span>' +
        '<span class="tj-pbody">' +
          '<span class="tj-pk">PART ' + p.no + ' · ' + esc(p.en) + '</span>' +
          '<b class="tj-pt">' + esc(p.ko) + ' <small>' + cnt + '문항</small></b>' +
          '<span class="tj-pd">' + esc(p.desc) + '</span>' +
          '<span class="tj-pm">' + (b ? ('최고 ' + b.correct + '/' + b.total + ' · ' + b.pct + '%') : ('아직 안 풀었어요 · ' + groups + '개 ' + (p.id === 'language' ? '글' : '지문'))) + '</span>' +
        '</span>' +
        '<span class="tj-pgo">시작 →</span>' +
      '</button>';
    }).join('');
    function miniDescOf(ids) {
      var mc = {}; (ids || []).forEach(function (id) { var q = QMAP[id]; if (q) mc[q.partId] = (mc[q.partId] || 0) + 1; });
      return ['listening', 'language', 'reading'].filter(function (k) { return mc[k]; }).map(function (k) {
        return PARTMAP[k].ko + ' ' + mc[k];
      }).join(' · ');
    }
    function miniBestText(key) { var b = bestOf(key); return b ? (' · 최고 ' + b.correct + '/' + b.total) : ''; }
    var mini1Ids = miniIds('set1'), mini2Ids = miniIds('set2');
    var miniN = mini1Ids.length, mini2N = mini2Ids.length;
    var miniDesc = miniDescOf(mini1Ids), mini2Desc = miniDescOf(mini2Ids);
    var miniBest = bestOf('mini');
    var miniCards =
      '<div class="tj-minis">' +
        '<button class="tj-mini set1" data-tj="mini" data-set="set1">' +
          '<span class="tj-mini-ic">🎯</span>' +
          '<span class="tj-mini-tx"><b>기초 미니 테스트 <small>Set 1 · ' + miniN + '문항 · 약 10분</small></b>' +
            '<span>' + esc(miniDesc) + '을 한 번에 맛보기' + miniBestText('mini') + '</span></span>' +
          '<span class="tj-mini-go">시작 →</span>' +
        '</button>' +
        '<button class="tj-mini set2" data-tj="mini" data-set="set2">' +
          '<span class="tj-mini-ic">🆕</span>' +
          '<span class="tj-mini-tx"><b>새 문제 미니 테스트 <small>Set 2 · ' + mini2N + '문항 · 약 10분</small></b>' +
            '<span>' + esc(mini2Desc) + ' — 새로 추가한 문제 중심' + miniBestText('mini2') + '</span></span>' +
          '<span class="tj-mini-go">시작 →</span>' +
        '</button>' +
        '<button class="tj-mini random" data-tj="mini" data-set="random">' +
          '<span class="tj-mini-ic">🎲</span>' +
          '<span class="tj-mini-tx"><b>랜덤 미니 테스트 <small>10문항 · 매번 새로 뽑기</small></b>' +
            '<span>총 ' + totalQ + '문항 중 듣기 3 · 어법·어휘 4 · 독해 3을 새로 뽑아 계속 풀어요' + miniBestText('minirandom') + '</span></span>' +
          '<span class="tj-mini-go">뽑기 →</span>' +
        '</button>' +
      '</div>';
    var recentHtml = recents.length
      ? '<div class="tj-hlist">' + recents.map(attemptRow).join('') + '</div>' +
        (DB.attempts.length > 5 ? '<button class="tjbtn ghost wide" data-tj="history">전체 기록 보기 (' + DB.attempts.length + '회) →</button>' : '')
      : '<div class="tj-empty"><span>📊</span><b>아직 기록이 없어요</b><p>위에서 영역을 골라 첫 문제를 풀어 보세요. 다 풀면 점수와 해설이 바로 나와요.</p></div>';
    return '<div class="tj-wrap">' +
      '<section class="tj-hero">' +
        '<div class="tj-eyebrow">TOEFL JUNIOR · 기초 입문</div>' +
        '<h1>🎓 TOEFL Junior 기초 — 듣기 · 어법 · 독해 첫걸음</h1>' +
        '<p>초4~5 눈높이로 토플 주니어의 3가지 영역을 하나씩 맛보는 기본 연습이에요. 문제는 총 ' + totalQ + '문항! 풀면 바로 채점하고 한글 해설로 왜 그런지 알려 줘요.</p>' +
        '<div class="tj-hstats"><span>총 <b>' + totalQ + '</b>문항</span><span>3가지 영역</span>' +
          '<span>🎯 미니 테스트 <b>10</b>문항 × 3가지</span>' +
          (last ? ('<span>최근 <b>' + last.correct + '/' + last.total + ' · ' + last.pct + '%</b></span>') : '<span>첫 도전을 기다려요!</span>') +
        '</div>' +
      '</section>' +
      miniCards +
      '<div class="sectitle"><h2>📚 영역별 기초 연습</h2><span>하고 싶은 영역부터 골라요</span></div>' +
      '<div class="tj-pgrid">' + parts + '</div>' +
      videosHtml() +
      '<div class="sectitle"><h2>📊 최근 기록</h2><span>' + (DB.attempts.length ? ('최근 ' + Math.min(5, DB.attempts.length) + '회') : '아직 없음') + '</span></div>' +
      recentHtml +
      '<div class="tj-note">기록은 이 기기(<b>jiyong.toefl.v1</b>)에 저장되고, 아빠한테 전송하면 <b>record.toefl</b> 요약도 함께 올라가요.</div>' +
      '</div>';
  }

  /* ═══════════ 🎬 토플 주니어 추천 영상 ═══════════ */
  function videosHtml() {
    if (!VIDEOS.length) return '';
    var cat = TJ.videoCat || 'all';
    var filters = VCATS.map(function (c) {
      var n = c.id === 'all' ? VIDEOS.length : VIDEOS.filter(function (v) { return v.cat === c.id; }).length;
      return '<button type="button" class="tj-vfilter' + (cat === c.id ? ' on' : '') + '" data-tj="vcat" data-c="' + esc(c.id) + '" aria-pressed="' + (cat === c.id) + '">' + c.emoji + ' ' + esc(c.name) + ' <em>' + n + '</em></button>';
    }).join('');
    var list = VIDEOS.filter(function (v) { return cat === 'all' || v.cat === cat; });
    var catName = {}; VCATS.forEach(function (c) { catName[c.id] = c; });
    var cards = list.map(function (v) {
      var c = catName[v.cat] || { emoji: '🎬', name: v.cat };
      var open = TJ.openVideo === v.id;
      var seen = !!(VSTATE.viewed && VSTATE.viewed[v.id]);
      return '<div class="tj-vcard' + (open ? ' open' : '') + '" id="tjV-' + esc(v.id) + '">' +
          '<div class="tj-vtop"><span class="tj-vcat">' + c.emoji + ' ' + esc(c.name) + '</span>' +
            '<span class="tj-vlv">' + esc(v.level || '') + '</span>' + (v.dur ? '<span class="tj-vdur">⏱ ' + esc(v.dur) + '</span>' : '') +
            (seen ? '<span class="tj-vseen">✅ 봤어요</span>' : '') + '</div>' +
          '<div class="tj-vtitle"><span class="tj-vemoji">' + v.emoji + '</span><div><b>' + esc(v.title) + '</b><span>' + esc(v.channel) + '</span></div></div>' +
          '<p class="tj-vwhy">💡 ' + esc(v.why) + '</p>' +
          '<div class="tj-vkeys"><span class="tj-vklb">핵심 포인트 ' + (v.keys || []).length + '</span>' +
            (v.keys || []).map(function (k) { return '<span class="tj-vkey">' + esc(k) + '</span>'; }).join('') + '</div>' +
          (open
            ? '<div class="tj-vframe"><iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.id) + '?autoplay=1&amp;rel=0" title="' + esc(v.title) + '" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>'
            : '') +
          '<div class="tj-vacts">' +
            '<button type="button" class="tjbtn primary" data-tj="vplay" data-id="' + esc(v.id) + '">' + (open ? '⏹ 접기' : '▶ 여기서 보기') + '</button>' +
            '<a class="tjbtn ghost" href="https://www.youtube.com/watch?v=' + encodeURIComponent(v.id) + '" target="_blank" rel="noopener noreferrer">유튜브에서 보기 ↗</a>' +
          '</div>' +
        '</div>';
    }).join('');
    return '<div class="sectitle tj-vtitlebar"><h2>🎬 토플 주니어 추천 영상</h2><span>듣기 · 어법 · 독해 기초를 영상으로</span></div>' +
      '<div class="tj-vfilters" role="group" aria-label="영상 영역 선택">' + filters + '</div>' +
      '<div class="tj-vlist">' + cards + '</div>' +
      '<p class="tj-vnote">모든 영상은 YouTube 제목·채널을 oEmbed로 확인한 실제 영상이에요. 영상이 보이지 않으면 <b>유튜브에서 보기</b>를 눌러 주세요.</p>';
  }

  function attemptRow(a) {
    var isMini = a.mode === 'mini';
    var p = PARTMAP[a.partId];
    var label = isMini ? ('🎯 ' + esc(a.title || miniTitle(miniSetOf(a)))) : (p ? (p.emoji + ' ' + esc(partLabel(a.partId))) : 'TOEFL Junior');
    var id = a.id || ('at-' + a.at);
    return '<button class="tj-hrow" data-tj="attempt" data-id="' + esc(id) + '">' +
      '<span class="tj-hwhen">' + esc(fmtWhen(a.at)) + '</span>' +
      '<span class="tj-hname">' + label + (a.remote ? ' <small>☁️</small>' : '') + '</span>' +
      '<b class="tj-hsc' + (a.pct >= 80 ? ' hi' : '') + '">' + a.correct + '/' + a.total + ' · ' + a.pct + '%</b>' +
      '<span class="tj-hgo">보기 →</span></button>';
  }

  function historyHtml() {
    var list = DB.attempts.slice().reverse();
    return '<div class="tj-wrap">' +
      '<div class="tj-top"><button class="tj-back" data-tj="home">← TOEFL 홈</button>' +
        '<span class="tj-pill">📊 최근 기록</span><span class="tj-count">' + list.length + '회</span></div>' +
      (list.length ? '<div class="tj-hlist">' + list.map(attemptRow).join('') + '</div>'
        : '<div class="tj-empty"><span>📊</span><b>아직 기록이 없어요</b><p>문제를 풀고 채점하면 여기에 쌓여요.</p></div>') +
      '</div>';
  }

  function quizHtml() {
    var s = TJ.session, qid = s.qids[s.i], q = QMAP[qid];
    if (!q) { TJ.view = 'home'; TJ.session = null; return homeHtml(); }
    var n = s.qids.length, isLast = s.i >= n - 1;
    var dots = s.qids.map(function (id, i) {
      var cls = 'tj-dot' + (i === s.i ? ' on' : '') + (s.answers[id] != null ? ' done' : '');
      return '<button class="' + cls + '" data-tj="jump" data-i="' + i + '" aria-label="' + (i + 1) + '번 문제">' + (i + 1) + '</button>';
    }).join('');
    var ctx = '';
    if (q.partId === 'listening') ctx = audioBoxHtml(q, s);
    else if (q.partId === 'language') ctx = languagePassageHtml(q, s);
    else ctx = readingPassageHtml(q);
    var sel = s.answers[qid];
    var choices = q.choices.map(function (c, i) {
      var on = sel === i;
      return '<button class="tj-choice' + (on ? ' on' : '') + '" data-tj="pick" data-c="' + i + '" aria-pressed="' + on + '">' +
        '<span class="tj-num">' + NUM[i] + '</span><span class="tj-ctext">' + esc(c) + '</span></button>';
    }).join('');
    var qsay = (q.partId !== 'language')
      ? '<button class="tj-qsay" data-tj="qsay" data-q="' + qid + '">' + (TJ.speakQid === 'q:' + qid ? '⏹️ 멈추기' : '🔈 질문 듣기') + '</button>'
      : '';
    return '<div class="tj-wrap">' +
      '<div class="tj-dots" role="navigation" aria-label="문제 번호">' + dots + '</div>' +
      ctx +
      '<div class="tj-qcard">' +
        '<div class="tj-qhead"><span class="tj-qno">Q' + (s.i + 1) + '</span>' +
          '<span class="tj-qkind">' + q.icon + ' ' + esc(q.kind) + '</span>' +
          (q.badge ? '<span class="tj-qbadge">' + esc(q.badge) + '</span>' : '') +
          qsay +
        '</div>' +
        '<div class="tj-qtext">' + esc(q.text) + '</div>' +
        (q.qKo ? '<div class="tj-qko">' + esc(q.qKo) + '</div>' : '') +
        (q.context ? '<div class="tj-ctx">' + esc(q.context) + '</div>' : '') +
        '<div class="tj-choices">' + choices + '</div>' +
        '<div class="tj-nav">' +
          '<button class="tjbtn ghost" data-tj="prev"' + (s.i === 0 ? ' disabled' : '') + '>← 이전</button>' +
          (isLast
            ? '<button class="tjbtn submit" data-tj="submit">✅ 채점하기</button>'
            : '<button class="tjbtn primary" data-tj="next">다음 →</button>') +
        '</div>' +
      '</div>' +
      '</div>';
  }

  function reviewCard(qid, att) {
    var q = QMAP[qid]; if (!q) return '';
    var mine = att.answers ? att.answers[qid] : null;
    var ok = mine === q.ans;
    var mineTxt = (mine == null) ? '(안 풂)' : (NUM[mine] + ' ' + esc(q.choices[mine]));
    var ansTxt = NUM[q.ans] + ' ' + esc(q.choices[q.ans]);
    var qno = (att.qids || []).indexOf(qid);
    var extra = '';
    if (q.partId === 'listening') {
      extra = '<details class="tj-details"><summary>🎧 듣기 스크립트 보기</summary><div class="tj-script">' + scriptHtml(q.group.audio) + '</div></details>';
    } else if (q.partId === 'reading') {
      extra = '<details class="tj-details"><summary>📖 지문 다시 보기</summary><div class="tj-pbody small">' + plainPassageHtml(q.group.text) + '</div></details>';
    } else if (q.partId === 'language' && q.context) {
      extra = '<div class="tj-rev-ctx">' + esc(q.context) + '</div>';
    }
    return '<div class="tj-rev ' + (ok ? 'ok' : 'no') + '">' +
      '<div class="tj-rev-head"><span class="tj-rev-q">Q' + (qno + 1) + '</span>' +
        '<span class="tj-rev-kind">' + q.icon + ' ' + esc(q.kind) + '</span>' +
        '<span class="tj-rev-mark">' + (ok ? '✓ 정답' : '✗ 오답') + '</span></div>' +
      '<div class="tj-rev-qtext">' + esc(q.text) + '</div>' +
      (q.qKo ? '<div class="tj-rev-ko">' + esc(q.qKo) + '</div>' : '') +
      extra +
      '<div class="tj-rev-ans"><span>내 답 <b>' + mineTxt + '</b></span><span>정답 <b>' + ansTxt + '</b></span></div>' +
      '<div class="tj-rev-ex"><b>해설</b> ' + esc(q.ex) + '</div>' +
      '</div>';
  }

  function resultHtml(att) {
    var pct = att.pct || 0, cor = att.correct || 0, tot = att.total || 0;
    var emoji = pct >= 90 ? '🏆' : pct >= 70 ? '🎉' : pct >= 50 ? '💪' : '🌱';
    var msg = pct >= 90 ? '완벽해요! 토플 주니어 기초를 아주 잘했어요!'
      : pct >= 70 ? '잘했어요! 조금만 더 연습하면 금방 늘어요.'
        : pct >= 50 ? '좋아요! 틀린 문제 해설을 읽고 다시 도전해 봐요.'
          : '괜찮아요! 해설을 읽고 천천히 다시 풀어 보면 돼요.';
    var isMini = att.mode === 'mini';
    var title = att.title || (isMini ? miniTitle(miniSetOf(att)) : partLabel(att.partId));
    var byPart = '';
    if (isMini && att.byPart) {
      byPart = '<div class="tj-by">' + ['listening', 'language', 'reading'].filter(function (k) { return att.byPart[k]; }).map(function (k) {
        var b = att.byPart[k], pm = PARTMAP[k], p = b.t ? Math.round(b.c / b.t * 100) : 0;
        return '<div class="tj-bp"><span>' + pm.emoji + ' ' + pm.ko + '</span><b>' + b.c + ' / ' + b.t + '</b><i style="width:' + p + '%"></i></div>';
      }).join('') + '</div>';
    }
    var hasAnswers = !!(att.answers && att.qids && att.qids.length);
    var wrongs = att.wrong || [];
    var wrongHtml = '';
    if (hasAnswers) {
      if (wrongs.length) {
        wrongHtml = '<div class="sectitle tj-rtitle"><h2>❌ 오답 확인 · ' + wrongs.length + '문제</h2><span>정답과 해설을 꼭 읽어 보세요</span></div>' +
          '<div class="tj-revs">' + wrongs.map(function (qid) { return reviewCard(qid, att); }).join('') + '</div>';
      } else {
        wrongHtml = '<div class="tj-perfect">🎉 모두 맞혔어요! 오답이 하나도 없어요.</div>';
      }
    } else {
      wrongHtml = '<div class="tj-remote-note">☁️ 다른 기기에서 본 기록은 점수 요약만 보여요.</div>';
    }
    var allBtn = hasAnswers ? '<button class="tjbtn ghost wide tj-allbtn" data-tj="all">' + (TJ.showAll ? '▲ 전체 해설 접기' : '📖 전체 문제 해설 보기 (' + tot + '문항)') + '</button>' : '';
    var allHtml = (hasAnswers && TJ.showAll) ? '<div class="tj-revs tj-revs-all">' + (att.qids || []).map(function (qid) { return reviewCard(qid, att); }).join('') + '</div>' : '';
    var retryBtn;
    if (isMini) {
      var mset = miniSetOf(att);
      retryBtn = '<button class="tjbtn primary" data-tj="mini" data-set="' + mset + '">' + (mset === 'random' ? '🎲 새 랜덤 10문항' : '🔁 다시 풀기') + '</button>' +
        (mset === 'set1' ? '<button class="tjbtn ghost" data-tj="mini" data-set="set2">🆕 새 문제 Set 2 풀기</button>'
          : mset === 'set2' ? '<button class="tjbtn ghost" data-tj="mini" data-set="random">🎲 랜덤 10문항 도전</button>'
            : '<button class="tjbtn ghost" data-tj="mini" data-set="set2">🆕 새 문제 Set 2</button>');
    } else {
      retryBtn = '<button class="tjbtn primary" data-tj="retry" data-part="' + esc(att.partId || '') + '">🔁 다시 풀기</button>';
    }
    return '<div class="tj-wrap">' +
      '<div class="tj-top"><button class="tj-back" data-tj="home">← TOEFL 홈</button>' +
        '<span class="tj-pill">' + esc(title) + ' · 결과</span>' +
        '<span class="tj-count">' + esc(fmtWhen(att.at)) + '</span></div>' +
      '<div class="tj-resultcard">' +
        '<div class="tj-remoji">' + emoji + '</div>' +
        '<div class="tj-rlabel">' + esc(title) + '</div>' +
        '<div class="tj-rscore"><b>' + cor + '</b><span>/ ' + tot + ' · ' + pct + '%</span></div>' +
        '<div class="tj-rmsg">' + msg + '</div>' +
        byPart +
        (att.secs ? '<div class="tj-rtime">⏱️ ' + fmtSecs(att.secs) + ' 걸렸어요</div>' : '') +
      '</div>' +
      wrongHtml + allBtn + allHtml +
      '<div class="tj-rnav">' + retryBtn + '<button class="tjbtn ghost" data-tj="home">🏠 TOEFL 홈</button></div>' +
      '</div>';
  }

  function viewHtml() {
    if (TJ.view === 'quiz' && TJ.session) return quizHtml();
    if (TJ.view === 'result' && TJ.lastResult) return resultHtml(TJ.lastResult);
    if (TJ.view === 'detail' && TJ.detail) return resultHtml(TJ.detail);
    if (TJ.view === 'history') return historyHtml();
    return homeHtml();
  }

  function subHtml() {
    var backLabel = (TJ.prevMode === 'opic') ? '← OPIc AL' : '← 지용이 학습';
    var back = '<button class="chip" data-tj="back">' + backLabel + '</button>';
    if (TJ.view === 'quiz' && TJ.session) {
      var s = TJ.session, q = QMAP[s.qids[s.i]];
      var part = q ? PARTMAP[q.partId] : null;
      var title = (s.mode === 'mini') ? ('🎯 ' + miniTitle(s.set)) : (part ? ('🎓 Part ' + part.no + ' · ' + part.ko) : '🎓 TOEFL Junior');
      return '<button class="chip" data-tj="home">← TOEFL 홈</button>' +
        '<span class="chip on" style="pointer-events:none">' + title + '</span>' +
        '<span class="chip" style="pointer-events:none">' + (s.i + 1) + ' / ' + s.qids.length + '문제</span>';
    }
    return back + '<span class="chip on" style="pointer-events:none">🎓 TOEFL Junior 기초</span>' +
      '<div class="grow"></div><span class="chip" style="pointer-events:none">듣기 · 어법 · 독해</span>';
  }

  /* ═══════════ 진입 · 나가기 ═══════════ */
  function openToefl() {
    var cur = document.body.dataset.mode || 'learn';
    if (cur !== 'toefl') TJ.prevMode = cur;
    stopSpeak();
    if (typeof window.setMode === 'function') window.setMode('toefl');
    maybeSyncRemote();
  }
  function leaveToefl() {
    stopSpeak();
    if (typeof window.setMode === 'function') window.setMode(TJ.prevMode || 'learn');
  }

  /* ═══════════ 동기화 (record.toefl) ═══════════ */
  window.toeflRecordCompact = function () {
    var atts = DB.attempts.slice(-8).map(function (a) {
      return {
        id: a.id || null, at: a.at, mode: a.mode, partId: a.partId || null,
        set: a.set || null, title: a.title || null,
        correct: a.correct, total: a.total, pct: a.pct, byPart: a.byPart || null
      };
    });
    return { v: 1, updatedAt: DB.updatedAt || null, best: DB.best || {}, attempts: atts };
  };
  window.toeflMergeRemote = function (remote) {
    if (!remote || typeof remote !== 'object') return 0;
    var added = 0, ra = Array.isArray(remote.attempts) ? remote.attempts : [];
    ra.forEach(function (r) {
      if (!r || !r.at) return;
      var exists = DB.attempts.some(function (a) {
        return (a.id && r.id && a.id === r.id) || (a.at === r.at && a.mode === r.mode && (a.partId || null) === (r.partId || null));
      });
      if (exists) return;
      DB.attempts.push({
        id: r.id || ('remote-' + r.at), at: r.at, mode: (r.mode === 'mini') ? 'mini' : 'part', partId: r.partId || null,
        set: (r.mode === 'mini') ? (r.set || 'set1') : null,
        title: (r.mode === 'mini') ? (r.title || miniTitle(miniSetOf(r))) : partLabel(r.partId),
        correct: Number(r.correct) || 0, total: Number(r.total) || 0, pct: Number(r.pct) || 0,
        byPart: r.byPart || null, remote: true
      });
      added++;
    });
    if (remote.best && typeof remote.best === 'object') {
      Object.keys(remote.best).forEach(function (k) {
        var rb = remote.best[k]; if (!rb || !rb.total) return;
        var cur = DB.best[k];
        if (!cur || (Number(rb.pct) || 0) > (Number(cur.pct) || 0)) {
          DB.best[k] = { correct: rb.correct, total: rb.total, pct: rb.pct, at: rb.at };
          added++;
        }
      });
    }
    if (added) {
      DB.attempts.sort(function (a, b) { return new Date(a.at) - new Date(b.at); });
      if (DB.attempts.length > MAXATT) DB.attempts = DB.attempts.slice(-MAXATT);
      DB.updatedAt = new Date().toISOString();
      saveDB();
      refresh();
    }
    return added;
  };
  var remoteTried = false;
  function maybeSyncRemote() {
    if (remoteTried) return;
    remoteTried = true;
    try {
      if (typeof SYNC_URL !== 'string' || typeof window.fetch !== 'function') return;
      window.fetch(SYNC_URL + '?t=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var found = null;
          (function scan(o, d) {
            if (!o || typeof o !== 'object' || d > 4 || found) return;
            if (o.toefl && typeof o.toefl === 'object') { found = o.toefl; return; }
            Object.keys(o).forEach(function (k) { scan(o[k], d + 1); });
          })(j, 0);
          if (found) { var n = window.toeflMergeRemote(found); if (n) refresh(); }
        })
        .catch(function () { });
    } catch (e) { }
  }

  /* ═══════════ index.html 훅 ═══════════ */
  window.toeflViewHtml = function () { return viewHtml(); };
  window.toeflSubHtml = function () { return subHtml(); };
  window.toeflAfterRender = function () {
    if (TJ.view === 'home' && TJ.openVideo) {
      try {
        var el = document.getElementById('tjV-' + TJ.openVideo);
        if (el && el.scrollIntoView) setTimeout(function () { try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { } }, 60);
      } catch (e) { }
    }
  };
  window.toeflModeChange = function (m) { if (m !== 'toefl') stopSpeak(); };

  /* 지용이 학습 홈 카드 */
  window.toeflLearnCard = function () {
    var last = DB.attempts.length ? DB.attempts[DB.attempts.length - 1] : null;
    var meta = last ? ('최근 ' + last.correct + '/' + last.total + ' · ' + last.pct + '%') : ('첫 도전 ' + totalQuestions() + '문항');
    return '<button class="tj-entry" data-tj="open" aria-label="TOEFL Junior 기초 열기">' +
      '<span class="tj-entry-ic">🎓</span>' +
      '<span class="tj-entry-tx"><b>TOEFL Junior 기초</b>' +
        '<small>토플 주니어 3영역(듣기 · 어법 · 독해)을 초4~5 눈높이로 맛보기 · 총 ' + totalQuestions() + '문항</small></span>' +
      '<span class="tj-entry-meta">' + esc(meta) + '<em>들어가기 →</em></span>' +
      '</button>';
  };

  /* OPIc AL 홈 안의 진입 카드 */
  window.toeflOpicEntry = function () {
    var bestMini = bestOf('mini');
    var cL = (PARTQ.listening || []).length, cG = (PARTQ.language || []).length, cR = (PARTQ.reading || []).length;
    return '<button class="tj-entry tj-entry-opic" data-tj="open" aria-label="TOEFL Junior 기초 열기">' +
      '<span class="tj-entry-ic">🎓</span>' +
      '<span class="tj-entry-tx"><b>TOEFL Junior 기초 <small>초4~5 토플 주니어 입문</small></b>' +
        '<small>듣기 ' + cL + ' · 어법·어휘 ' + cG + ' · 독해 ' + cR + ' · 기초 미니 테스트 10문항 × 3 — 토플 주니어 유형을 가볍게 맛봐요</small></span>' +
      '<span class="tj-entry-meta">' + (bestMini ? ('미니 최고 ' + bestMini.correct + '/' + bestMini.total) : '미니 테스트 10문항 × 3') + '<em>들어가기 →</em></span>' +
      '</button>';
  };

  /* ═══════════ 이벤트 ═══════════ */
  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-tj]') : null;
    if (!t) return;
    var act = t.getAttribute('data-tj');
    if (act === 'open') { ev.preventDefault(); openToefl(); }
    else if (act === 'back') { leaveToefl(); }
    else if (act === 'home') { stopSpeak(); TJ.session = null; TJ.detail = null; TJ.view = 'home'; TJ.showAll = false; TJ.openVideo = ''; refresh(); window.scrollTo(0, 0); }
    else if (act === 'start') { startPart(t.getAttribute('data-part')); }
    else if (act === 'mini') { startMini(t.getAttribute('data-set')); }
    else if (act === 'pick') { pickAnswer(+t.getAttribute('data-c')); }
    else if (act === 'next') { goNext(); }
    else if (act === 'prev') { goPrev(); }
    else if (act === 'jump') { jumpTo(t); }
    else if (act === 'submit') { submitQuiz(); }
    else if (act === 'play') { playAudio(t.getAttribute('data-q'), false); }
    else if (act === 'slow') { playAudio(t.getAttribute('data-q'), true); }
    else if (act === 'qsay') { speakQuestion(t.getAttribute('data-q')); }
    else if (act === 'script') { toggleScript(t.getAttribute('data-q')); }
    else if (act === 'all') { TJ.showAll = !TJ.showAll; refresh(); }
    else if (act === 'attempt') {
      var a = findAttempt(t.getAttribute('data-id'));
      if (a) { stopSpeak(); TJ.detail = a; TJ.view = 'detail'; TJ.showAll = false; refresh(); window.scrollTo(0, 0); }
    }
    else if (act === 'history') { stopSpeak(); TJ.view = 'history'; refresh(); window.scrollTo(0, 0); }
    else if (act === 'vcat') { TJ.videoCat = t.getAttribute('data-c') || 'all'; TJ.openVideo = ''; refresh(); }
    else if (act === 'vplay') {
      var vid = t.getAttribute('data-id');
      if (!vid) return;
      if (TJ.openVideo === vid) { TJ.openVideo = ''; refresh(); return; }
      TJ.openVideo = vid;
      if (!VSTATE.viewed || typeof VSTATE.viewed !== 'object') VSTATE.viewed = {};
      VSTATE.viewed[vid] = true; saveVState();
      refresh();
    }
    else if (act === 'retry') { startPart(t.getAttribute('data-part')); }
  });

  /* 디버그 · 검증용 */
  window.TJ = { open: openToefl, state: TJ, db: function () { return DB; }, startPart: startPart, startMini: startMini, miniIds: miniIds, pickRandomMini: pickRandomMini };

  /* 모듈 로드 직후: 이미 그려진 '지용이 학습' 홈에 TOEFL Junior 카드를 끼워 넣는다 */
  try {
    if (document.body.dataset.mode === 'learn' && typeof window.renderLearn === 'function' &&
      (typeof lv === 'undefined' || (!lv.unit && !lv.review && lv.tab === 'learn'))) {
      window.renderLearn();
    }
  } catch (e) { }
})();

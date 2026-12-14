/* ═══════════════════════════════════════════════════════════
   Every Studytime · OPIc 실전 모의고사 — 화면과 진행
   설정(설문·난이도·모드) → 시험 진행(Eva 음성·녹음·타이머) →
   평가 리포트 → 누적 기록·점수 추이
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var D = window.OEX_DATA || {}, X = window.OEX || {};
  var PKEY = 'jiyong.opic.prefs.v1';

  var OE = {
    view: '', mode: 'full', level: 5, survey: [], exam: null, result: null, detailId: null,
    qSec: 0, tick: null, rec: null, listening: false, sub: false, reselect: false, saveT: null, interim: '',
    manualStop: false, micTimer: null, micRestarts: 0
  };

  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function two(n) { return String(n).padStart(2, '0'); }
  function clock(s) { s = Math.max(0, s | 0); return two(Math.floor(s / 60)) + ':' + two(s % 60); }
  function dstr(iso) { var d = new Date(iso); if (isNaN(d)) return ''; return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + two(d.getHours()) + ':' + two(d.getMinutes()); }
  function rerender() {
    if (typeof window.renderAll === 'function') window.renderAll();
    else if (typeof renderOpic === 'function') renderOpic();
  }

  /* ───────── 환경설정 저장 ───────── */
  function loadPrefs() {
    try {
      var p = JSON.parse(localStorage.getItem(PKEY) || '{}') || {};
      if (p.mode === 'short') OE.mode = 'short';
      if (p.level >= 1 && p.level <= 6) OE.level = p.level;
      if (Array.isArray(p.survey)) OE.survey = p.survey.filter(function (id) { return !!X.surveyItem(id); });
    } catch (e) {}
  }
  function savePrefs() {
    try { localStorage.setItem(PKEY, JSON.stringify({ mode: OE.mode, level: OE.level, survey: OE.survey })); } catch (e) {}
  }

  /* ───────── 공통 조각 ───────── */
  function gradeClass(g) { return 'g-' + String(g).toLowerCase(); }

  function areaBar(k, v) {
    var col = v >= 80 ? '#0f9d76' : v >= 66 ? '#5667f2' : v >= 50 ? '#f0a500' : '#d94848';
    return '<div class="oex-abar"><span class="lb">' + X.AREA_LABEL[k] + '<em>' + (X.AREA_EN[k] || '') + '</em></span>' +
      '<span class="tr"><i style="width:' + v + '%;background:' + col + '"></i></span>' +
      '<b style="color:' + col + '">' + v + '</b></div>';
  }

  function recentChip(r) {
    return '<span class="oex-rchip ' + gradeClass(r.grade) + '">' + (r.mode === 'full' ? 'F' : 'S') + ' · ' + r.grade + ' ' + r.score + '점</span>';
  }

  /* ───────── 허브 (OPIc 홈 상단) ───────── */
  window.opicExamHub = function () {
    syncRemoteOnce();
    var list = X.history ? X.history() : [];
    var sum = list.length ? X.summaryOf(list) : null;
    var draft = X.loadDraft ? X.loadDraft() : null;
    var draftHtml = draft ? '<button class="oex-resume" data-act="oxresume"><span class="ic">⏱️</span><span><b>응시 중인 시험이 있어요</b>' +
      '<small>' + (draft.mode === 'full' ? 'Full 15문항' : 'Short 8문항') + ' · ' + (draft.step + 1) + '번 문제부터 이어서</small></span><span class="go">이어서 →</span></button>' : '';
    var stat = sum ? '<div class="oex-hstats"><span>응시 <b>' + sum.n + '회</b></span><span>평균 <b>' + sum.avg + '점</b></span><span>최고 <b>' + sum.best + '점</b></span>' +
      (sum.delta === null ? '' : '<span class="' + (sum.delta >= 0 ? 'up' : 'down') + '">직전 대비 <b>' + (sum.delta >= 0 ? '+' : '') + sum.delta + '</b></span>') + '</div>' : '';
    return '<section class="oex-hero">' +
      '<div class="oex-eyebrow">OPIC AL MOCK TEST · 실전 모의고사</div>' +
      '<h1>실제 시험 그대로 — <em>15문항 Full</em> · <em>8문항 Short</em></h1>' +
      '<p>배경 설문 12개 이상 → 난이도 1~6단계 → Eva 음성 질문 → 말로 답하면 <b>AI 평가관이 ACTFL OPIc 기준으로 채점</b>해 예상 등급 · 4대 영역 점수 · 문장 교정까지 보여 줘요. 응시 기록은 이 기기에 쌓여 점수 추이로 보여요.</p>' +
      '<div class="oex-cta"><button class="oexbtn primary" data-act="oxsetup">🎬 실전 시험 보기</button>' +
      '<button class="oexbtn ghost" data-act="oxhist">📊 누적 기록 · 점수 추이</button></div>' +
      stat + draftHtml + '</section>';
  };

  /* ───────── 홈 안의 누적 기록 섹션 ───────── */
  window.opicHistorySection = function () {
    var list = X.history ? X.history() : [];
    if (!list.length) {
      return '<div class="sectitle"><h2>📊 누적 시험 기록 &amp; 점수 추이</h2><span>실전 모의고사를 보면 여기에 쌓여요</span></div>' +
        '<div class="oex-emptycard"><span class="e">📈</span><div><b>아직 응시 기록이 없어요</b><p>위의 <b>실전 시험 보기</b>로 첫 시험을 보면 등급·점수·약점이 기록되고, 회차별 추이가 여기에 그려집니다.</p></div></div>';
    }
    var sum = X.summaryOf(list);
    var last = list.slice(-5).reverse();
    var weak = (sum.weak || []).map(function (k) { return X.AREA_LABEL[k] + ' ' + sum.areas[k] + '점'; });
    var rows = last.map(function (r) {
      return '<button class="oex-hrow" data-act="oxdetail" data-id="' + r.id + '">' +
        '<span class="when">' + dstr(r.at) + '</span>' +
        '<span class="md">' + (r.mode === 'full' ? 'Full' : 'Short') + ' · ' + r.level + '단계' + (r.engine === 'ai' ? ' · 🤖' : '') + '</span>' +
        '<span class="gr ' + gradeClass(r.grade) + '">' + r.grade + '</span>' +
        '<b class="sc">' + r.score + '점</b><span class="go">보기 →</span></button>';
    }).join('');
    return '<div class="sectitle"><h2>📊 누적 시험 기록 &amp; 점수 추이</h2><span>' + sum.n + '회 · 평균 ' + sum.avg + '점</span></div>' +
      '<div class="oex-histcard">' +
      '<div class="oex-hsum"><div><span>최근</span><b>' + sum.last.grade + ' · ' + sum.last.score + '점</b></div>' +
      '<div><span>평균</span><b>' + sum.avg + '점</b></div><div><span>최고</span><b>' + sum.best + '점</b></div>' +
      (sum.delta === null ? '' : '<div><span>직전 대비</span><b class="' + (sum.delta >= 0 ? 'up' : 'down') + '">' + (sum.delta >= 0 ? '+' : '') + sum.delta + '</b></div>') + '</div>' +
      X.chartSvg(list) +
      (weak.length ? '<div class="oex-weak">🎯 보완 우선순위 · <b>' + weak.join('</b> / <b>') + '</b></div>' : '') +
      '<div class="oex-hlist">' + rows + '</div>' +
      '<button class="oexbtn ghost wide" data-act="oxhist">전체 기록 보기 →</button>' +
      '</div>';
  };

  /* ───────── 설정 화면 ───────── */
  function setupHtml() {
    var cats = [], byCat = {};
    (D.SURVEY || []).forEach(function (s) {
      if (!byCat[s.cat]) { byCat[s.cat] = []; cats.push(s.cat); }
      byCat[s.cat].push(s);
    });
    var surveyHtml = cats.map(function (c) {
      return '<div class="oex-cat"><div class="oex-catname">' + c + '</div><div class="oex-items">' +
        byCat[c].map(function (s) {
          var on = OE.survey.indexOf(s.id) >= 0;
          return '<button class="oex-item' + (on ? ' on' : '') + '" data-act="oxsurvey" data-id="' + s.id + '" aria-pressed="' + on + '">' +
            '<span class="ck">' + (on ? '✓' : '') + '</span>' + esc(s.label) + '</button>';
        }).join('') + '</div></div>';
    }).join('');
    var presets = (D.PRESETS || []).map(function (p) {
      return '<button class="oex-preset" data-act="oxpreset" data-p="' + p.id + '">' + p.label + '</button>';
    }).join('');
    var levels = (D.LEVELS || []).map(function (L) {
      var on = OE.level === L.n;
      return '<div class="oex-lv' + (on ? ' on' : '') + '" data-act="oxlevel" data-n="' + L.n + '" role="button" tabindex="0">' +
        '<span class="n">' + L.n + '</span><div class="tx"><b>' + esc(L.name) + '</b><span>' + esc(L.ko) + '</span>' +
        '<em>"' + esc(L.sample) + '"</em></div>' +
        '<button class="oex-vox" data-act="oxvox" data-n="' + L.n + '" aria-label="' + L.n + '단계 샘플 듣기">🔊</button></div>';
    }).join('');
    var ok = OE.survey.length >= 12;
    var modeCard = function (m, title, sub, desc) {
      var on = OE.mode === m;
      return '<button class="oex-mode' + (on ? ' on' : '') + '" data-act="oxmode" data-m="' + m + '" aria-pressed="' + on + '">' +
        '<span class="mt">' + title + '</span><span class="ms">' + sub + '</span><span class="md">' + desc + '</span></button>';
    };
    return '<div class="oex-top"><button class="oexback" data-act="oxhub">← OPIc 홈</button><span>실전 시험 설정</span></div>' +
      '<div class="oex-wrap">' +

      '<section class="oex-card"><div class="oex-step"><span class="n">1</span><h3>시험 모드</h3><span class="hint">실제 OPIc과 같은 구성</span></div>' +
      '<div class="oex-modes">' +
      modeCard('full', 'Full 테스트', '15문항 · 약 25분', '자기소개 1 + 설문 콤보 6 + 돌발 3 + 롤플레이 3 + 비교·이슈 2 · 7번 뒤 난이도 재조정') +
      modeCard('short', 'Short 테스트', '8문항 · 약 12분', '자기소개 1 + 설문 콤보 2 + 돌발 1 + 롤플레이 2 + 비교·이슈 2') +
      '</div></section>' +

      '<section class="oex-card"><div class="oex-step"><span class="n">2</span><h3>배경 설문 (Background Survey)</h3>' +
      '<span class="hint">실제 규정처럼 <b>12개 이상</b> 골라 주세요</span></div>' +
      '<div class="oex-counter" id="oexCounter"><b>' + OE.survey.length + '</b> / 12 선택' + (ok ? ' <span class="ok">✓ 준비됐어요</span>' : ' <span class="need">' + (12 - OE.survey.length) + '개 더 골라 주세요</span>') + '</div>' +
      '<div class="oex-presets">' + presets + '<button class="oex-preset ghost" data-act="oxclear">선택 초기화</button></div>' +
      surveyHtml + '</section>' +

      '<section class="oex-card"><div class="oex-step"><span class="n">3</span><h3>난이도 (Self-Assessment)</h3><span class="hint">AL 목표는 <b>5~6단계</b> 권장</span></div>' +
      '<div class="oex-levels">' + levels + '</div></section>' +

      '<div class="oex-startbar"><div class="s">' + (OE.mode === 'full' ? 'Full 15문항' : 'Short 8문항') + ' · 난이도 ' + OE.level + ' · 설문 ' + OE.survey.length + '개</div>' +
      '<button class="oexbtn primary" data-act="oxstart" id="oexStart"' + (ok ? '' : ' disabled') + '>🎬 시험 시작</button></div>' +
      '<div class="oex-note">질문은 원어민 여성 음성(Eva)으로 들려주고, 답변은 마이크로 말하거나 직접 입력할 수 있어요. 제출하면 AI 평가관이 ACTFL OPIc 네 가지 기준(과제 수행·맥락/어휘·문단 구성·전달력)으로 채점하고, AI가 응답하지 않으면 이 기기에서 규칙 기반으로 임시 채점해 그 사실을 표시합니다.</div>' +
      '</div>';
  }

  /* ───────── 시험 진행 ───────── */
  function startExam() {
    var draft = X.buildExam(OE.mode, OE.level, OE.survey.slice());
    OE.exam = draft; OE.view = 'exam'; OE.reselect = false; OE.qSec = 0; OE.sub = false;
    X.saveDraft(draft); savePrefs();
    rerender(); window.scrollTo({ top: 0 });
    setTimeout(function () { playQuestion(true); }, 500);
  }

  function currentQ() { return OE.exam ? OE.exam.qs[OE.exam.step] : null; }

  function saveCurrentAnswer() {
    if (!OE.exam) return;
    var ta = document.getElementById('oexText');
    if (ta) OE.exam.ans[OE.exam.step] = ta.value;
    OE.exam.secs[OE.exam.step] = (OE.exam.secs[OE.exam.step] || 0) + OE.qSec;
    OE.qSec = 0;
    X.saveDraft(OE.exam);
  }

  function examHtml() {
    var e = OE.exam;
    if (!e) { OE.view = ''; return ''; }
    if (e.step >= e.qs.length) return '';
    var q = e.qs[e.step];
    if (OE.reselect) return reselectHtml(q);

    var pct = Math.round(e.step / e.qs.length * 100);
    var played = e.plays[e.step] || 0;
    var remain = Math.max(0, 2 - played);
    var ans = e.ans[e.step] || '';
    var wc = ans.trim() ? ans.trim().split(/\s+/).length : 0;
    var sub = OE.sub;
    return '<div class="oex-wrap oex-exam">' +
      '<div class="oex-exambar"><span class="qno">Q' + (e.step + 1) + ' <i>/ ' + e.qs.length + '</i></span>' +
      '<span class="oex-pbar2"><i style="width:' + pct + '%"></i></span>' +
      '<span class="tag">' + esc(q.type) + '</span>' +
      '<span class="oex-clock" id="oexClock">' + clock(OE.qSec) + '</span></div>' +

      '<section class="oex-qcard">' +
      '<div class="oex-evabox"><div class="ava">🎧</div><div class="tx"><b>Eva</b><span>' + (OE.listening ? '듣고 있어요…' : '질문을 들려드릴게요') + '</span></div>' +
      '<button class="oex-play" data-act="oxplay">' + (played ? '🔊 다시 듣기 <em>' + remain + '회</em>' : '🔊 질문 듣기 <em>2회까지</em>') + '</button></div>' +

      '<div class="oex-qtoggle"><button class="oex-mini" data-act="oxsub">' + (sub ? '🙈 자막 숨기기' : '👀 자막 보기') + '</button>' +
      '<span class="oex-qtype">' + (sub ? esc(q.topic) : '질문은 음성으로만 들려드려요') + '</span></div>' +
      (sub ? '<div class="oex-sub"><b>English</b><p>' + esc(q.en) + '</p><span>' + esc(q.ko) + '</span></div>' : '') +

      '<div class="oex-answerbox"><label for="oexText">내 답변 <span class="rec">' + (OE.listening ? '🔴 녹음 중' : '🎤 말하거나 직접 입력') + '</span></label>' +
      '<textarea id="oexText" rows="6" placeholder="영어로 답해 보세요. 마이크를 누르면 말한 내용이 여기에 적혀요." autocapitalize="off" spellcheck="false">' + esc(ans) + '</textarea>' +
      '<div class="oex-arow"><button class="oexbtn ' + (OE.listening ? 'rec' : 'ghost') + '" data-act="oxmic">' + (OE.listening ? '⏹ 녹음 끝내기' : '🎤 답변 녹음') + '</button>' +
      '<span class="oex-wc" id="oexWc">' + wc + ' words</span>' +
      '<span class="oex-limit">권장 ' + clock(q.limit) + ' · 지금 ' + clock(OE.qSec) + '</span></div>' +
      '<div class="oex-interim" id="oexInterim">' + esc(OE.interim) + '</div></div>' +

      '<div class="oex-qnav"><button class="oexbtn ghost" data-act="oxprev"' + (e.step === 0 ? ' disabled' : '') + '>← 이전</button>' +
      '<button class="oexbtn ghost" data-act="oxskip">건너뛰기</button>' +
      '<button class="oexbtn primary" data-act="oxnext">' + (e.step === e.qs.length - 1 ? '시험 종료 · 채점하기' : '다음 질문 →') + '</button></div>' +
      '</section>' +
      '<div class="oex-note">답변은 자동 저장돼요. 시험을 나갔다 들어와도 이어서 볼 수 있습니다.</div>' +
      '</div>';
  }

  function reselectHtml(q) {
    var rows = (D.LEVELS || []).map(function (L) {
      return '<button class="oex-lv mini' + (OE.level === L.n ? ' on' : '') + '" data-act="oxrelevel" data-n="' + L.n + '"><span class="n">' + L.n + '</span><div class="tx"><b>' + esc(L.name) + '</b><span>' + esc(L.ko) + '</span></div></button>';
    }).join('');
    return '<div class="oex-wrap"><div class="oex-card oex-reselect">' +
      '<div class="oex-eyebrow dark">난이도 재조정</div>' +
      '<h2>7번까지 마쳤어요. 난이도를 다시 고를 수 있어요.</h2>' +
      '<p>지금까지 답변이 편했다면 <b>한 단계 위</b>로, 어려웠다면 <b>한 단계 아래</b>로 조정하세요. 실제 OPIc에도 있는 단계입니다. (다음 문항: 8번 · 돌발)</p>' +
      '<div class="oex-levels">' + rows + '</div>' +
      '<div class="oex-reselect-btns"><button class="oexbtn ghost" data-act="oxrekeep">현재 난이도(' + OE.level + ')로 계속</button>' +
      '<button class="oexbtn primary" data-act="oxrego">이 난이도로 계속 →</button></div></div></div>';
  }

  function playQuestion(auto) {
    var q = currentQ(); if (!q) return;
    if (!auto) {
      var left = 2 - (OE.exam.plays[OE.exam.step] || 0);
      if (left <= 0) { toast('질문은 두 번까지 다시 들을 수 있어요'); return; }
      OE.exam.plays[OE.exam.step] = (OE.exam.plays[OE.exam.step] || 0) + 1;
      X.saveDraft(OE.exam);
    }
    evaSpeak(q.en, 0.9);
    var box = document.querySelector('.oex-evabox'); if (box) box.classList.add('speaking');
    setTimeout(function () { var b = document.querySelector('.oex-evabox'); if (b) b.classList.remove('speaking'); }, 1200);
  }

  function evaSpeak(text, rate) {
    if (!('speechSynthesis' in window)) { toast('이 브라우저는 음성을 지원하지 않아요. 자막을 켜고 읽어 보세요.'); return; }
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US'; u.rate = rate || 0.9; u.pitch = 1.02;
      var vs = speechSynthesis.getVoices() || [];
      var v = vs.filter(function (x) { return /^en/i.test(x.lang); }).sort(function (a, b) {
        var fa = /(Samantha|Google US English|Aria|Jenny|Zira|Female|Eva)/i.test(a.name) ? 0 : 1;
        var fb = /(Samantha|Google US English|Aria|Jenny|Zira|Female|Eva)/i.test(b.name) ? 0 : 1;
        return fa - fb;
      })[0];
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  window.oexSpeak = evaSpeak;

  function startClock() {
    stopClock();
    OE.tick = setInterval(function () {
      try { if (typeof MODE !== 'undefined' && MODE !== 'opic') { stopClock(); return; } } catch (e) {}
      OE.qSec++;
      var c = document.getElementById('oexClock');
      if (c) c.textContent = clock(OE.qSec);
      var l = document.querySelector('.oex-limit');
      if (l) { var q = currentQ(); if (q) l.textContent = '권장 ' + clock(q.limit) + ' · 지금 ' + clock(OE.qSec); }
      if (OE.qSec > 240) stopClock();
    }, 1000);
  }
  function stopClock() { if (OE.tick) { clearInterval(OE.tick); OE.tick = null; } }

  function nextQuestion() {
    saveCurrentAnswer();
    stopMic();
    var e = OE.exam;
    if (e.step === 6 && e.mode === 'full') { OE.reselect = true; rerender(); window.scrollTo({ top: 0 }); return; }
    if (e.step >= e.qs.length - 1) { finishExam(); return; }
    e.step++; OE.qSec = 0; OE.sub = false; X.saveDraft(e);
    rerender(); window.scrollTo({ top: 0 });
    setTimeout(function () { playQuestion(true); }, 450);
  }
  function prevQuestion() {
    saveCurrentAnswer(); stopMic();
    if (OE.exam.step > 0) { OE.exam.step--; OE.qSec = OE.exam.secs[OE.exam.step] || 0; }
    X.saveDraft(OE.exam); rerender(); window.scrollTo({ top: 0 });
  }

  function finishExam() {
    saveCurrentAnswer(); stopMic();
    var e = OE.exam;
    var empty = e.ans.filter(function (a) { return !String(a || '').trim(); }).length;
    if (empty && !confirm('아직 ' + empty + '문항이 비어 있어요. 그래도 채점할까요?')) return;
    var local = X.gradeExam(e.qs, e.ans, e.spoken, e.secs, e.level);
    OE.pending = { exam: e, local: local };
    OE.gradeStart = Date.now(); OE.gradeTry = 1; OE.gradeCode = '';
    OE.view = 'grading'; OE.qSec = 0;
    stopClock(); rerender(); window.scrollTo({ top: 0 });
    startGradeTicker();
    X.gradeWithAi(e, function (n) {
      OE.gradeTry = n;
      var t = document.getElementById('oexTry');
      if (t) t.textContent = n > 1 ? ('AI가 붐비네요. 다시 시도 중… (' + n + '/3)') : '보통 20~40초 걸려요';
    }).then(function (res) {
      stopGradeTicker();
      if (res && res.ok) commitAi(res); else commitLocal((res && res.code) || 'AI_FAIL');
    }, function () { stopGradeTicker(); commitLocal('AI_FAIL'); });
  }

  /* ───────── 채점 진행 화면 ───────── */
  function startGradeTicker() {
    stopGradeTicker();
    OE.gtick = setInterval(function () {
      var el = document.getElementById('oexElapsed');
      if (el) el.textContent = Math.round((Date.now() - (OE.gradeStart || Date.now())) / 1000) + '초';
    }, 500);
  }
  function stopGradeTicker() { if (OE.gtick) { clearInterval(OE.gtick); OE.gtick = null; } }

  function gradingHtml() {
    var p = OE.pending;
    if (!p) { OE.view = ''; return ''; }
    var n = OE.gradeTry || 1;
    return '<div class="oex-wrap"><section class="oex-grading">' +
      '<div class="oex-gspin"><i></i><i></i><i></i></div>' +
      '<div class="oex-eyebrow dark">ACTFL OPIc · AI 실전 채점</div>' +
      '<h2>AI 평가관이 실제 OPIc(ACTFL) 기준으로 채점 중입니다…</h2>' +
      '<p>과제 수행 · 맥락/어휘 · 문단 구성 · 전달력 네 가지 기준으로 ' + p.exam.qs.length + '문항의 답변을 읽고 있어요.</p>' +
      '<div class="oex-gmeta"><span>경과 <b id="oexElapsed">0초</b></span><span id="oexTry">' + (n > 1 ? 'AI가 붐비네요. 다시 시도 중… (' + n + '/3)' : '보통 20~40초 걸려요') + '</span></div>' +
      '<div class="oex-gnote">화면을 닫지 마세요. AI가 응답하지 않으면 이 기기의 규칙 기반 채점으로 자동 전환되고, 그 사실을 리포트에 표시해요.</div>' +
      '</section></div>';
  }

  function buildRecord(exam, local, ai) {
    var per = (local.per || []).map(function (p, i) {
      var o = {};
      for (var k in p) o[k] = p[k];
      if (ai) {
        var a = null, list = ai.items || [];
        for (var j = 0; j < list.length; j++) if (Number(list[j].no) === (i + 1)) { a = list[j]; break; }
        if (a) {
          if (typeof a.score === 'number') o.score = a.score;
          o.aiComment = a.comment || '';
          o.corrections = a.corrections || [];
        }
      }
      return o;
    });
    var areas = {}, comments = {};
    var src = (ai && ai.areas) ? ai.areas : null;
    X.AREA_ORDER.forEach(function (k) {
      areas[k] = (src && src[k] && typeof src[k].score === 'number') ? Math.round(src[k].score) : (local.areas[k] || 0);
      if (src && src[k] && src[k].comment) comments[k] = src[k].comment;
    });
    var score = (ai && typeof ai.score === 'number') ? Math.round(ai.score) : local.score;
    var grade = (ai && ai.grade) ? ai.grade : X.gradeOf(score);
    return {
      id: 'ox' + Date.now(), at: new Date().toISOString(), mode: exam.mode, level: exam.level,
      survey: exam.survey, topics: exam.topics, grade: grade, score: score, areas: areas, areaComments: comments,
      per: per, coach: X.coachFor(areas),
      improvements: (ai && ai.improvements) || [], aiSummary: (ai && ai.summary) || '',
      engine: ai ? 'ai' : 'local', aiModel: ai ? (ai.model || ai.label || '') : '',
      words: local.words, answered: local.answered, total: local.total,
      duration: exam.qs.reduce(function (a, q, i) { return a + (exam.secs[i] || 0); }, 0)
    };
  }

  function finishWithRecord(rec) {
    X.addRecord(rec);
    var onGrading = OE.view === 'grading';
    OE.result = rec; OE.pending = null; OE.exam = null; OE.qSec = 0;
    X.clearDraft();
    if (onGrading) { OE.view = 'report'; rerender(); window.scrollTo({ top: 0 }); }
    else { toast('채점이 끝났어요. 누적 기록에서 결과를 볼 수 있어요.'); }
    if (typeof window.syncSend === 'function') { try { window.syncSend('autosync'); } catch (err) {} }
  }

  function commitAi(ai) {
    var p = OE.pending; if (!p) return;
    finishWithRecord(buildRecord(p.exam, p.local, ai));
  }
  function commitLocal(code) {
    var p = OE.pending; if (!p) return;
    var rec = buildRecord(p.exam, p.local, null);
    rec.localReason = code || '';
    finishWithRecord(rec);
  }

  /* ───────── 리포트 ───────── */
  function reportHtml(rec, backAct) {
    if (!rec) return '';
    var ai = rec.engine === 'ai';
    var areas = X.areas4of(rec.areas);
    var comments = rec.areaComments || {};
    var bars = X.AREA_ORDER.map(function (k) {
      return areaBar(k, areas[k] || 0) + (comments[k] ? '<p class="oex-acom">' + esc(comments[k]) + '</p>' : '');
    }).join('');
    var coach = (rec.coach || []).map(function (c) { return '<div class="oex-coachrow"><b>' + esc(c[0]) + '</b><p>' + esc(c[1]) + '</p></div>'; }).join('');
    var impsHtml = (rec.improvements || []).map(function (t, i) {
      return '<div class="oex-coachrow"><b>보완 ' + (i + 1) + '</b><p>' + esc(t) + '</p></div>';
    }).join('');
    var per = (rec.per || []).map(function (p) {
      var low = p.score < 60;
      var corr = (p.corrections || []).map(function (c) {
        return '<div class="oex-correction"><div class="bad">' + esc(c.from || '(없음)') + '</div>' +
          '<div class="arrow">→</div><div class="good">' + esc(c.to || '') + '</div>' +
          (c.why ? '<div class="why">' + esc(c.why) + '</div>' : '') + '</div>';
      }).join('');
      return '<details class="oex-q"' + (low ? ' low' : '') + '><summary><span class="qn">Q' + p.no + '</span>' +
        '<span class="qt">' + esc(p.type) + '</span><span class="qq">' + esc(String(p.en).slice(0, 52)) + (String(p.en).length > 52 ? '…' : '') + '</span>' +
        '<span class="qs">' + p.score + '</span></summary>' +
        '<div class="oex-qbody">' +
        '<div class="oex-qfull"><b>Question</b><p>' + esc(p.en) + '</p><span>' + esc(p.ko) + '</span></div>' +
        '<div class="oex-cmp"><div class="mine"><b>내 답변</b><p>' + (p.ans ? esc(p.ans) : '<i>무응답</i>') + '</p>' +
        '<span>' + p.words + '단어' + (p.secs ? ' · ' + clock(p.secs) : '') + (p.spoken ? ' · 말로 답변' : '') + (p.wpm ? ' · ' + p.wpm + 'wpm' : '') + '</span></div>' +
        '<div class="model"><b>AL 모범 답변</b><p>' + esc(p.al) + '</p></div></div>' +
        (p.aiComment ? '<div class="oex-aicomment"><b>AI 평가</b><p>' + esc(p.aiComment) + '</p></div>' : '') +
        (corr ? '<div class="oex-fix"><b>이렇게 고쳐 말하면</b>' + corr + '</div>' : '') +
        (p.fixes && p.fixes.length ? '<details class="oex-rulenotes"><summary>규칙 기반 참고 · 고칠 점 ' + p.fixes.length + '개</summary><ul>' + p.fixes.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' +
          (p.corrected ? '<p class="corr">' + esc(p.corrected) + '</p>' : '') + '</details>' : '') +
        (!ai ? '<div class="oex-notes"><b>보완 포인트</b><ul>' + (p.notes || []).map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></div>' : '') +
        '<div class="oex-keys"><b>가져올 표현</b><div>' + (p.keys || []).map(function (k) { return '<span>' + esc(k) + '</span>'; }).join('') + '</div></div>' +
        '</div></details>';
    }).join('');
    var reasonKo = { NO_API_KEY: 'AI 키 미연결', AI_ERROR: 'AI 일시 과부하', NETWORK: '네트워크 오류', NO_ENDPOINT: 'AI 주소 없음', BAD_JSON: 'AI 응답 형식 오류', AI_FAIL: 'AI 응답 실패' };
    var badge = ai
      ? '<div class="oex-badge ai">🤖 AI 실전 채점 · ACTFL 기준' + (rec.aiModel ? ' <em>' + esc(rec.aiModel) + '</em>' : '') + '</div>'
      : '<div class="oex-badge local">로컬 기준 임시 채점 (' + esc(reasonKo[rec.localReason] || 'AI 키 미연결') + ')</div>';
    return '<div class="oex-wrap">' +
      '<div class="oex-top"><button class="oexback" data-act="' + (backAct || 'oxhub') + '">← ' + (backAct === 'oxhist' ? '누적 기록' : 'OPIc 홈') + '</button><span>' + dstr(rec.at) + ' 응시</span></div>' +
      badge +
      '<section class="oex-report">' +
      '<div class="oex-rhead ' + gradeClass(rec.grade) + '"><div class="gbox"><span>예상 등급</span><b>' + rec.grade + '</b></div>' +
      '<div class="rtx"><div class="eyebrow">OPIC MOCK RESULT · ' + (rec.mode === 'full' ? 'Full 15문항' : 'Short 8문항') + ' · 난이도 ' + rec.level + '단계</div>' +
      '<h2>종합 <b>' + rec.score + '</b>점 <small>/ 100</small></h2><p>' + X.gradeKo(rec.grade) + ' · ' + rec.answered + '/' + rec.total + '문항 응답 · ' + rec.words + '단어</p></div>' +
      '<div class="dial" style="--v:' + rec.score + '"><span>' + rec.score + '</span></div></div>' +
      (rec.aiSummary ? '<div class="oex-aisummary"><b>AI 총평</b><p>' + esc(rec.aiSummary) + '</p></div>' : '') +
      '<div class="oex-areas">' + bars + '</div>' +
      '</section>' +
      '<div class="sectitle"><h2>🔧 보완할 부분</h2><span>' + (ai ? 'AI가 고른 보완 전략 3가지' : '다음 시험 전에 이 3가지만 고쳐도 등급이 달라져요') + '</span></div>' +
      '<div class="oex-coach">' + (impsHtml || coach) + '</div>' +
      '<div class="sectitle"><h2>📝 문항별 내 답변 vs AL 모범 답변</h2><span>' + (rec.per || []).length + '문항 · 눌러서 펼치기</span></div>' +
      '<div class="oex-qlist">' + per + '</div>' +
      '<div class="oex-actions"><button class="oexbtn primary" data-act="oxretry">🔁 같은 설정으로 다시 보기</button>' +
      '<button class="oexbtn ghost" data-act="oxsetup">⚙ 설정 바꿔 보기</button>' +
      '<button class="oexbtn ghost" data-act="oxcopy">📋 리포트 복사</button></div>' +
      '<div class="oex-note">' + (ai
        ? '이 리포트는 ACTFL Proficiency Guidelines 2024 의 네 가지 채점 기준(FACT)으로 AI가 채점한 결과예요. 실제 OPIc은 사람이 평가하므로 점수는 연습용 지표로 봐 주세요.'
        : (rec.localReason === 'NO_API_KEY'
          ? 'AI 평가관에 연결하지 못해 이 기기의 규칙 기반 채점으로 계산했어요. AI 채점을 쓰려면 Apps Script 스크립트 속성에 GEMINI_API_KEY가 필요합니다.'
          : 'AI가 잠시 응답하지 않아(과부하·네트워크) 이 기기의 규칙 기반 채점으로 계산했어요. 잠시 뒤 같은 설정으로 다시 보면 AI 채점으로 바뀝니다.')) + '</div>' +
      '</div>';
  }

  /* ───────── 누적 기록 화면 ───────── */
  function historyHtml() {
    var list = X.history();
    if (!list.length) {
      return '<div class="oex-wrap"><div class="oex-top"><button class="oexback" data-act="oxhub">← OPIc 홈</button><span>누적 기록</span></div>' +
        '<div class="oex-emptycard"><span class="e">📊</span><div><b>아직 기록이 없어요</b><p>실전 모의고사를 한 번 보면 점수·등급·약점이 여기에 쌓입니다.</p></div></div></div>';
    }
    var sum = X.summaryOf(list);
    var asc = list.slice();
    var rows = asc.slice().reverse().map(function (r, i) {
      var idx = asc.length - i;
      return '<div class="oex-hitem"><button class="main" data-act="oxdetail" data-id="' + r.id + '">' +
        '<span class="no">#' + idx + '</span><div class="tx"><b>' + (r.mode === 'full' ? 'Full 15문항' : 'Short 8문항') + ' · ' + r.level + '단계' + (r.engine === 'ai' ? ' · 🤖 AI' : '') + '</b>' +
        '<span>' + dstr(r.at) + ' · ' + (r.words || 0) + '단어' + (r.duration ? ' · ' + Math.round(r.duration / 60) + '분' : '') + '</span></div>' +
        '<span class="gr ' + gradeClass(r.grade) + '">' + r.grade + '</span><b class="sc">' + r.score + '</b></button>' +
        '<button class="del" data-act="oxdel" data-id="' + r.id + '" aria-label="이 기록 지우기">🗑</button></div>';
    }).join('');
    var weak = (sum.weak || []).map(function (k) {
      return '<div class="oex-wrow"><span>' + X.AREA_LABEL[k] + '</span><em class="tr"><i style="width:' + sum.areas[k] + '%"></i></em><b>' + sum.areas[k] + '</b></div>';
    }).join('');
    var grades = {};
    list.forEach(function (r) { grades[r.grade] = (grades[r.grade] || 0) + 1; });
    var gdist = Object.keys(grades).sort(function (a, b) { return list.length && a < b ? 1 : -1; }).map(function (g) { return '<span class="oex-gtag ' + gradeClass(g) + '">' + g + ' <b>' + grades[g] + '</b></span>'; }).join('');
    return '<div class="oex-wrap"><div class="oex-top"><button class="oexback" data-act="oxhub">← OPIc 홈</button><span>누적 기록 · 점수 추이</span></div>' +
      '<section class="oex-hsum big"><div><span>응시</span><b>' + sum.n + '회</b></div><div><span>평균</span><b>' + sum.avg + '점</b></div>' +
      '<div><span>최고</span><b>' + sum.best + '점</b></div><div><span>최근</span><b>' + sum.last.grade + ' ' + sum.last.score + '</b></div></section>' +
      '<section class="oex-histcard">' + X.chartSvg(list) +
      '<div class="oex-gdist">' + gdist + '</div>' +
      (weak ? '<div class="oex-weakbars"><b>약점 영역 (평균 점수)</b>' + weak + '</div>' : '') + '</section>' +
      '<div class="sectitle"><h2>회차별 기록</h2><span>' + sum.n + '회 · 최근 순</span></div>' +
      '<div class="oex-hitems">' + rows + '</div>' +
      '<div class="oex-note">기록은 이 기기의 브라우저에 저장되고, 아빠 가이드 동기화가 연결돼 있으면 요약(날짜·모드·등급·점수)만 함께 보내요. 답변 전문은 이 기기에만 남습니다.</div></div>';
  }

  /* ───────── 뷰 라우터 ───────── */
  window.opicExamView = function () {
    if (OE.view === 'setup') return setupHtml();
    if (OE.view === 'exam') return examHtml();
    if (OE.view === 'grading') return gradingHtml();
    if (OE.view === 'report') return reportHtml(OE.result, 'oxhub');
    if (OE.view === 'history') return historyHtml();
    if (OE.view === 'detail') {
      var r = X.history().filter(function (x) { return x.id === OE.detailId; })[0];
      if (!r) { OE.view = 'history'; return historyHtml(); }
      return reportHtml(r, 'oxhist');
    }
    return '';
  };

  window.opicExamStrip = function () {
    var list = X.history();
    var last = list.length ? list[list.length - 1] : null;
    return '<div class="oex-strip"><div class="tx"><b>🎯 OPIc 실전 모의고사</b><span>' +
      (last ? '최근 ' + last.grade + ' · ' + last.score + '점 · ' + list.length + '회 응시' : 'Full 15문항 · Short 8문항 · ACTFL 기준 AI 채점') +
      '</span></div><button class="oexbtn primary sm" data-act="oxsetup">실전 시험 보기</button>' +
      '<button class="oexbtn ghost sm" data-act="oxhist">📊 누적 기록</button></div>';
  };

  window.opicExamSub = function () {
    if (OE.view === 'exam' && OE.exam) {
      return '<span class="chip on" style="pointer-events:none">🎯 OPIc 실전 ' + Math.min(OE.exam.step + 1, OE.exam.qs.length) + '/' + OE.exam.qs.length + '</span>' +
        '<div class="grow"></div><button class="chip" data-act="oxabort">그만두기</button>';
    }
    if (OE.view === 'grading') {
      return '<span class="chip on" style="pointer-events:none">🤖 AI 채점 중…</span><div class="grow"></div>';
    }
    if (OE.view && OE.view !== '') return '<button class="chip" data-act="oxhub">← OPIc 홈</button><div class="grow"></div>';
    return '';
  };

  window.opicHistoryCompact = function () { return X.historyCompact ? X.historyCompact() : []; };
  window.opicHistoryMerge = function (list) { return X.mergeRemote ? X.mergeRemote(list) : 0; };

  /* ───────── 음성 인식 ─────────
     안드로이드 크롬·삼성 인터넷은 continuous:true 를 줘도 말이 1~2초만 끊겨도
     onend 를 불러 녹음이 끝나 버립니다. 사용자가 ⏹(녹음 끝내기)로 직접 끄기
     전까지는(manualStop=false) 잠깐 쉬었다 새 인스턴스로 이어 듣습니다. */
  var MIC_FATAL = { 'not-allowed': 1, 'service-not-allowed': 1, 'audio-capture': 1, 'language-not-supported': 1 };

  function micPaint(on) {
    var b = document.querySelector('[data-act="oxmic"]');
    if (b) {
      b.textContent = on ? '⏹ 녹음 끝내기' : '🎤 답변 녹음';
      if (on) { b.classList.add('rec'); b.classList.remove('ghost'); }
      else { b.classList.remove('rec'); b.classList.add('ghost'); }
    }
    var lb = document.querySelector('.oex-answerbox label .rec');
    if (lb) lb.textContent = on ? '🔴 녹음 중' : '🎤 말하거나 직접 입력';
    var ev = document.querySelector('.oex-evabox .tx span');
    if (ev) ev.textContent = on ? '듣고 있어요…' : '질문을 들려드릴게요';
  }
  function micTimerClear() { if (OE.micTimer) { clearTimeout(OE.micTimer); OE.micTimer = null; } }

  function stopMic() {
    OE.manualStop = true; OE.micRestarts = 0;
    micTimerClear();
    var r = OE.rec; OE.rec = null;
    if (r) {
      try { r.onend = null; r.onerror = null; r.onresult = null; if (r.abort) r.abort(); else r.stop(); } catch (e) {}
    }
    OE.listening = false; OE.interim = '';
    var box = document.getElementById('oexInterim'); if (box) box.textContent = '';
  }

  /* onend 로 세션이 끊겼을 때 — 조금 기다렸다 새 인스턴스로 이어 듣기 */
  function micResume() {
    micTimerClear();
    OE.micRestarts = (OE.micRestarts || 0) + 1;
    if (OE.micRestarts > 60) {   /* 계속 붙었다 끊기는 상황 — 무한 반복을 멈춘다 */
      OE.listening = false; OE.manualStop = true; micPaint(false);
      toast('음성 인식이 계속 끊겨요. ⏹ 를 누른 뒤 다시 시작해 주세요.');
      return;
    }
    var wait = OE.micRestarts > 10 ? 800 : 200;   /* 빠르게 반복되면 간격을 늘려 부하를 줄임 */
    OE.micTimer = setTimeout(function () {
      OE.micTimer = null;
      if (OE.manualStop || !OE.listening) return;
      micListen(true);
    }, wait);
  }

  function micListen(resuming) {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    var r;
    try { r = new SR(); } catch (e) { if (resuming) micResume(); return; }
    r.lang = 'en-US'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    OE.rec = r;
    r.onresult = function (ev) {
      if (OE.rec !== r) return;
      var finalTxt = '', interim = '';
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        var res = ev.results[i];
        if (res.isFinal) finalTxt += res[0].transcript + ' '; else interim += res[0].transcript;
      }
      var ta = document.getElementById('oexText');
      if (finalTxt && ta) {
        ta.value = (ta.value ? ta.value.replace(/\s+$/, '') + ' ' : '') + finalTxt.replace(/\s+/g, ' ').trim() + ' ';
        if (OE.exam) {
          OE.exam.ans[OE.exam.step] = ta.value;
          OE.exam.spoken[OE.exam.step] = true;
          X.saveDraft(OE.exam);
        }
        var w = document.getElementById('oexWc'); if (w) w.textContent = ta.value.trim().split(/\s+/).length + ' words';
        OE.micRestarts = 0;   /* 정상적으로 알아들었으니 재시작 한도 초기화 */
      }
      OE.interim = interim;
      var box = document.getElementById('oexInterim'); if (box) box.textContent = interim;
    };
    r.onerror = function (ev) {
      var err = (ev && ev.error) || '';
      if (MIC_FATAL[err]) {   /* 권한 거부·마이크 없음 — 다시 붙여도 소용없음 */
        OE.manualStop = true; OE.listening = false; micTimerClear();
        if (OE.rec === r) OE.rec = null;
        micPaint(false);
        toast(err === 'audio-capture' ? '마이크를 찾을 수 없어요. 직접 입력해 주세요.' : '마이크 권한을 허용해 주세요. 직접 입력으로도 연습할 수 있어요.');
        return;
      }
      /* no-speech·aborted·network 등은 onend 로 이어져 자동 재시작됩니다 */
    };
    r.onend = function () {
      if (OE.rec !== r) return;      /* 이미 새 세션으로 바뀌었거나 정지된 상태 */
      OE.rec = null;
      if (OE.manualStop || !OE.listening) { OE.listening = false; micPaint(false); return; }
      micResume();
    };
    try { r.start(); }
    catch (e) {
      if (OE.rec === r) OE.rec = null;
      if (resuming) { micResume(); return; }
      OE.listening = false; OE.manualStop = true;
      micPaint(false);
      toast('마이크를 시작할 수 없어요. 직접 입력해 주세요.');
      return;
    }
    OE.listening = true;
    micPaint(true);
  }

  function startMic() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('이 브라우저는 음성 인식을 지원하지 않아요. 직접 입력해 주세요.'); return; }
    if (OE.listening) { stopMic(); micPaint(false); return; }
    micTimerClear();
    OE.manualStop = false; OE.micRestarts = 0; OE.interim = '';
    OE.listening = true;
    micListen(false);
    toast('영어로 답해 보세요. 다 말하면 ⏹ 를 눌러 주세요.');
  }

  /* ───────── 이벤트 ───────── */
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.dataset.act;
    if (String(act).indexOf('ox') !== 0) return;

    if (act === 'oxhub') { saveCurrentAnswerIfExam(); OE.view = ''; OE.result = null; OE.reselect = false; stopClock(); stopMic(); rerender(); window.scrollTo({ top: 0 }); }
    else if (act === 'oxsetup') { saveCurrentAnswerIfExam(); OE.view = 'setup'; stopClock(); stopMic(); rerender(); window.scrollTo({ top: 0 }); }
    else if (act === 'oxmode') { OE.mode = t.dataset.m; savePrefs(); rerender(); }
    else if (act === 'oxsurvey') {
      var id = t.dataset.id, i = OE.survey.indexOf(id);
      if (i >= 0) OE.survey.splice(i, 1); else OE.survey.push(id);
      savePrefs();
      var on = i < 0;
      t.classList.toggle('on', on);
      t.setAttribute('aria-pressed', String(on));
      var ck = t.querySelector('.ck'); if (ck) ck.textContent = on ? '✓' : '';
      var cnt = document.getElementById('oexCounter'), n = OE.survey.length, okNow = n >= 12;
      if (cnt) cnt.innerHTML = '<b>' + n + '</b> / 12 선택' + (okNow ? ' <span class="ok">✓ 준비됐어요</span>' : ' <span class="need">' + (12 - n) + '개 더 골라 주세요</span>');
      var st = document.getElementById('oexStart'); if (st) st.disabled = !okNow;
      var sum = document.querySelector('.oex-startbar .s');
      if (sum) sum.textContent = (OE.mode === 'full' ? 'Full 15문항' : 'Short 8문항') + ' · 난이도 ' + OE.level + ' · 설문 ' + n + '개';
    }
    else if (act === 'oxpreset') {
      var p = (D.PRESETS || []).filter(function (x) { return x.id === t.dataset.p; })[0];
      if (p) { OE.survey = p.items.slice(0, 12); savePrefs(); rerender(); }
    }
    else if (act === 'oxclear') { OE.survey = []; savePrefs(); rerender(); }
    else if (act === 'oxlevel') { OE.level = +t.dataset.n; savePrefs(); rerender(); }
    else if (act === 'oxvox') { var L = (D.LEVELS || []).filter(function (x) { return x.n === +t.dataset.n; })[0]; if (L) evaSpeak(L.sample, 0.92); }
    else if (act === 'oxstart') { if (OE.survey.length < 12) { toast('배경 설문을 12개 이상 골라 주세요'); return; } startExam(); }
    else if (act === 'oxresume') {
      var dr = X.loadDraft();
      if (!dr) { toast('이어서 볼 시험이 없어요'); return; }
      OE.exam = dr; OE.mode = dr.mode; OE.level = dr.level; OE.survey = dr.survey || []; OE.view = 'exam'; OE.qSec = 0; OE.reselect = false;
      rerender(); window.scrollTo({ top: 0 });
      setTimeout(function () { playQuestion(true); }, 500);
    }
    else if (act === 'oxplay') { playQuestion(false); }
    else if (act === 'oxsub') { OE.sub = !OE.sub; rerender(); }
    else if (act === 'oxmic') { startMic(); }
    else if (act === 'oxnext') { nextQuestion(); }
    else if (act === 'oxprev') { prevQuestion(); }
    else if (act === 'oxskip') {
      var ta = document.getElementById('oexText'); if (ta) { ta.value = ''; OE.exam.ans[OE.exam.step] = ''; }
      nextQuestion();
    }
    else if (act === 'oxrelevel') { OE.level = +t.dataset.n; rerender(); }
    else if (act === 'oxrekeep' || act === 'oxrego') {
      OE.reselect = false; OE.exam.level = OE.level; OE.exam.step = 7; OE.qSec = 0;
      X.saveDraft(OE.exam); savePrefs(); rerender(); window.scrollTo({ top: 0 });
      setTimeout(function () { playQuestion(true); }, 450);
    }
    else if (act === 'oxabort') {
      if (!confirm('시험을 그만둘까요? 지금까지의 답변은 저장되지만 채점되지는 않아요.')) return;
      saveCurrentAnswer(); stopClock(); stopMic(); OE.view = ''; OE.exam = null; rerender(); window.scrollTo({ top: 0 });
    }
    else if (act === 'oxhist') { OE.view = 'history'; stopClock(); rerender(); window.scrollTo({ top: 0 }); }
    else if (act === 'oxdetail') { OE.detailId = t.dataset.id; OE.view = 'detail'; rerender(); window.scrollTo({ top: 0 }); }
    else if (act === 'oxdel') {
      if (!confirm('이 시험 기록을 지울까요? 되돌릴 수 없어요.')) return;
      X.delRecord(t.dataset.id); rerender();
    }
    else if (act === 'oxretry') {
      if (OE.result) { OE.mode = OE.result.mode; OE.level = OE.result.level; OE.survey = (OE.result.survey || []).slice(); savePrefs(); }
      startExam();
    }
    else if (act === 'oxcopy') { copyReport(); }
  }, false);

  function saveCurrentAnswerIfExam() {
    if (OE.view === 'exam' && OE.exam) { saveCurrentAnswer(); X.saveDraft(OE.exam); }
  }

  document.addEventListener('input', function (ev) {
    if (ev.target && ev.target.id === 'oexText') {
      if (!OE.exam) return;
      OE.exam.ans[OE.exam.step] = ev.target.value;
      var w = document.getElementById('oexWc');
      if (w) w.textContent = (ev.target.value.trim() ? ev.target.value.trim().split(/\s+/).length : 0) + ' words';
      clearTimeout(OE.saveT);
      OE.saveT = setTimeout(function () { X.saveDraft(OE.exam); }, 500);
    }
  });

  /* 시작/종료 시 타이머 정리 */
  window.addEventListener('beforeunload', function () { saveCurrentAnswerIfExam(); });

  /* 타이머: 시험 화면이 그려질 때마다 1회만 */
  var _origView = window.opicExamView;
  window.opicExamView = function () {
    var html = _origView();
    if (OE.view === 'exam' && OE.exam && !OE.reselect) {
      if (!OE.tick) setTimeout(startClock, 30);
    } else if (OE.tick && OE.view !== 'exam') { stopClock(); }
    return html;
  };

  /* ───────── 유틸 ───────── */
  function toast(msg) { if (typeof window.toast === 'function') return window.toast(msg); }

  function copyReport() {
    var r = OE.result; if (!r) return;
    var a4 = X.areas4of(r.areas);
    var lines = ['[OPIc 모의고사] ' + dstr(r.at) + ' · ' + (r.mode === 'full' ? 'Full 15문항' : 'Short 8문항') + ' · 난이도 ' + r.level,
      '예상 등급 ' + r.grade + ' · 종합 ' + r.score + '점' + (r.engine === 'ai' ? ' · 🤖 AI 채점 (ACTFL 기준)' : ' · 로컬 임시 채점')];
    X.AREA_ORDER.forEach(function (k) { lines.push('· ' + X.AREA_LABEL[k] + ' (' + X.AREA_EN[k] + ') ' + a4[k]); });
    lines.push('');
    if (r.aiSummary) { lines.push('[AI 총평] ' + r.aiSummary); lines.push(''); }
    if (r.improvements && r.improvements.length) {
      lines.push('[보완 전략]');
      r.improvements.forEach(function (t, i) { lines.push((i + 1) + '. ' + t); });
    } else {
      (r.coach || []).forEach(function (c) { lines.push('[' + c[0] + '] ' + c[1]); });
    }
    lines.push('');
    (r.per || []).forEach(function (p) {
      lines.push('Q' + p.no + ' (' + p.type + ') ' + p.score + '점');
      lines.push('내 답변: ' + (p.ans || '(무응답)'));
      if (p.aiComment) lines.push('AI 평가: ' + p.aiComment);
      (p.corrections || []).forEach(function (c) { lines.push('교정: ' + (c.from || '') + ' → ' + (c.to || '') + (c.why ? ' (' + c.why + ')' : '')); });
      if (p.notes && p.notes.length && r.engine !== 'ai') lines.push('보완: ' + p.notes.join(' / '));
    });
    var txt = lines.join('\n');
    var done = function () { toast('리포트를 복사했어요'); };
    try { navigator.clipboard.writeText(txt).then(done, function () { fallbackCopy(txt); }); }
    catch (e) { fallbackCopy(txt); }
  }
  function fallbackCopy(txt) {
    try {
      var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('리포트를 복사했어요');
    } catch (e) { toast('복사하지 못했어요'); }
  }

  /* ───────── 시작 ───────── */
  loadPrefs();
  if (!OE.survey.length) {
    var pre = (D.PRESETS || [])[0];
    if (pre) OE.survey = pre.items.slice(0, 12);
  }

  /* 클라우드에 쌓인 요약 기록을 한 번 합쳐 오기 (OPIc 탭을 열 때 1회, 실패해도 조용히 넘어감) */
  var remoteTried = false;
  function syncRemoteOnce() {
    if (remoteTried) return;
    remoteTried = true;
    try {
      if (typeof SYNC_URL !== 'string') return;
      fetch(SYNC_URL + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        var found = null;
        (function scan(o, d) {
          if (!o || typeof o !== 'object' || d > 4 || found) return;
          if (o.opic && Array.isArray(o.opic.history)) { found = o.opic.history; return; }
          Object.keys(o).forEach(function (k) { scan(o[k], d + 1); });
        })(j, 0);
        if (found && X.mergeRemote) { var n = X.mergeRemote(found); if (n) rerender(); }
      }).catch(function () {});
    } catch (e) {}
  }

  window.OEX_UI = { state: OE, startExam: startExam, render: rerender };
})();

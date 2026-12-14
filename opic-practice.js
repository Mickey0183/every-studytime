/* ═══════════════════════════════════════════════════════════════
   Every Studytime · OPIc 「연습하기」 (Practice)
   ───────────────────────────────────────────────────────────────
   강사님이 준 「ChatGPT 오픽 연습 프롬프트」 4단계를 그대로 옮겼습니다.
     ① 질문 고르기 / 직접 입력
     ② 들리는 그대로 전사 — 녹음 오디오를 AI가 발음 그대로 받아쓰기
        (F를 P로 발음하면 P로. 브라우저 음성인식은 자동 보정되므로 '보조'로만 씀)
     ③ 원본 스크립트 vs 수정본 + 오류 개수 세기
     ④ 질문 요구사항에서 벗어난 부분 표시 → 같은 질문으로 반복 연습
   ※ '평가보기'(실전 모의고사)는 opic-exam.js / opic-exam-ui.js 그대로이고,
     이 파일은 OPIc 홈의 '연습하기' 화면만 맡습니다. (index.html의 renderOpic 훅)
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var KEY = 'jiyong.opic.practice.v1';   /* 이 기기에만 저장 (모의고사 기록과 분리) */
  var MAXA = 40;                          /* 보관할 최대 시도 수 */

  function $(s) { return document.querySelector(s); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function toast(m) { if (typeof window.toast === 'function') window.toast(m); }
  function wc(t) { t = String(t || '').trim(); return t ? t.split(/\s+/).length : 0; }
  function two(n) { return String(n).padStart(2, '0'); }
  function clock(s) { s = Math.max(0, s | 0); return two(Math.floor(s / 60)) + ':' + two(s % 60); }
  function when(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + two(d.getHours()) + ':' + two(d.getMinutes());
  }

  /* ───────── 저장 상태 ───────── */
  function load() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { }
    if (!d || typeof d !== 'object') d = {};
    if (!Array.isArray(d.attempts)) d.attempts = [];
    if (typeof d.stage !== 'string') d.stage = '';
    if (typeof d.en !== 'string') d.en = '';
    if (typeof d.ko !== 'string') d.ko = '';
    if (typeof d.qid !== 'string') d.qid = '';
    if (typeof d.qtype !== 'string') d.qtype = '';
    return d;
  }
  var S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }

  /* ───────── 실행 중 상태(저장 안 함) ───────── */
  var RT = {
    rec: null, stream: null, chunks: [], mime: '', audio: null, stt: null,
    interim: '', secs: 0, tick: null, busy: false, text: '', res: null, ai: null
  };

  /* ═══════════════ ① 진입 카드 (OPIc 홈 상단) ═══════════════ */
  window.opicPracticeHub = function () {
    var last = S.attempts[S.attempts.length - 1];
    var lastHtml = last
      ? '<div class="opc-last"><span>최근 연습</span><b>' + when(last.at) + ' · 오류 ' + (last.counts && last.counts.total != null ? last.counts.total : (last.errors || []).length) + '건</b>' +
        '<i>' + esc(short(last.en, 44)) + '</i></div>'
      : '';
    return '<section class="opc-hero">' +
      '<div class="opc-eyebrow">OPIC PRACTICE · 연습하기</div>' +
      '<h1>말한 그대로 받아쓰고 <em>교정본·오류 개수</em>로 되돌아보기</h1>' +
      '<p>녹음한 답변을 <b>발음 그대로</b> 전사하고, 원본과 수정본을 나란히 비교해 <b>오류가 몇 건인지</b> 세어 줘요. ' +
      '질문이 요구한 것에서 벗어난 부분도 따로 표시되니, 같은 질문으로 다시 말해 보면 좋아요.</p>' +
      '<div class="opc-steps">' +
      '<span><b>1</b> 질문</span><span><b>2</b> 말하기 · 전사</span><span><b>3</b> 비교 · 오류 세기</span><span><b>4</b> 반복</span>' +
      '</div>' +
      '<div class="oex-cta"><button class="oexbtn primary" data-pact="start">🎤 연습 시작</button>' +
      (S.stage ? '<button class="oexbtn ghost" data-pact="resume">이어서 하기</button>' : '') +
      '</div>' + lastHtml + '</section>';
  };

  /* ═══════════════ 화면 라우터 ═══════════════ */
  window.opicPracticeView = function () {
    if (S.stage === 'q') return pickHtml();
    if (S.stage === 'ans') return ansHtml();
    if (S.stage === 'res') return resHtml();
    return '';
  };

  window.opicPracticeSub = function () {
    if (!S.stage) return '';
    var chip = S.stage === 'res' ? '🎯 연습 · 결과' : '🎯 연습 · ' + (S.stage === 'ans' ? '말하기' : '질문 고르기');
    return '<span class="chip on" style="pointer-events:none">' + chip + '</span><div class="grow"></div>' +
      '<button class="chip" data-pact="back">← 돌아가기</button>';
  };

  /* ═══════════════ ① 질문 고르기 ═══════════════ */
  function pickHtml() {
    var sets = (typeof OPIC !== 'undefined' && OPIC) ? OPIC : [];
    var opts = sets.map(function (s, i) {
      return '<optgroup label="' + esc(String(i + 1).padStart(2, '0') + ' ' + s.title + ' · ' + s.survey) + '">' +
        s.questions.map(function (q, j) {
          return '<option value="' + esc(s.id + '|' + j) + '"' + (S.qid === s.id + '@' + j ? ' selected' : '') + '>' +
            esc(short(q.q, 70)) + '</option>';
        }).join('') + '</optgroup>';
    }).join('');
    var recent = S.attempts.slice(-3).reverse().map(function (a) {
      return '<button class="opc-rchip" data-pact="useq" data-en="' + esc(a.en) + '"><b>' + esc(short(a.en, 40)) + '</b>' +
        '<small>오류 ' + (a.errors || []).length + '건 · ' + when(a.at) + '</small></button>';
    }).join('');
    return '<div class="opc-wrap">' +
      '<div class="opc-top"><button class="opc-back" data-pact="back">← 돌아가기</button><span>연습할 질문 고르기</span></div>' +

      '<section class="opc-card"><div class="opc-h"><span class="n">1</span><h3>42문항에서 고르기</h3><span class="hint">세트 · 주제별 3문항</span></div>' +
      '<select id="opcPick" class="opc-select">' + opts + '</select>' +
      '<div class="opc-mini">고른 질문은 다음 화면에 크게 나오고, 🔊 질문 듣기도 돼요.</div></section>' +

      '<section class="opc-card"><div class="opc-h"><span class="n">2</span><h3>직접 입력 · 붙여넣기</h3><span class="hint">수업·교재 질문도 OK</span></div>' +
      '<textarea id="opcCustom" class="opc-text" rows="3" placeholder="예: Tell me about a time you had a problem with technology. What happened and how did you solve it?"></textarea>' +
      (recent ? '<div class="opc-recent"><span>최근 연습한 질문</span><div class="opc-rchips">' + recent + '</div></div>' : '') +
      '</section>' +

      '<div class="opc-startbar"><div class="s">질문을 고르면 답변 화면으로 넘어가요</div>' +
      '<button class="oexbtn primary" data-pact="go">▶ 이 질문으로 연습</button></div>' +
      '<div class="opc-note">연습 기록은 이 기기에만 쌓여요. 실전 모의고사(평가보기) 기록과는 따로 저장됩니다.</div>' +
      '</div>';
  }

  /* ═══════════════ ② 말하기 + 들리는 그대로 ═══════════════ */
  function ansHtml() {
    var q = currentQ();
    var t = RT.text || '';
    if (!RT.text && RT.sttText) t = RT.sttText;
    var recording = !!RT.rec;
    return '<div class="opc-wrap opc-run">' +
      '<div class="opc-top"><button class="opc-back" data-pact="back">← 돌아가기</button>' +
      '<span>' + (S.qtype ? esc(S.qtype) : '내 질문') + '</span>' +
      '<button class="opc-mini-btn" data-pact="repick">질문 바꾸기</button></div>' +

      '<section class="opc-qcard">' +
      '<div class="opc-qtools"><button class="opc-play" data-pact="say">🔊 질문 듣기</button>' +
      '<button class="opc-play" data-pact="slow">🐢 천천히</button>' +
      '<span class="opc-secs" id="opcClock">' + clock(RT.secs) + '</span></div>' +
      '<div class="opc-qen">' + esc(S.en) + '</div>' +
      (S.ko ? '<div class="opc-qko">' + esc(S.ko) + '</div>' : '') +
      '</section>' +

      '<section class="opc-card opc-anscard">' +
      '<div class="opc-h"><span class="n">2</span><h3>답변하기</h3><span class="hint">권장 1분 30초 · AL은 5~7문장</span></div>' +
      '<div class="opc-recrow">' +
      '<button class="opc-mic' + (recording ? ' on' : '') + '" id="opcMic" data-pact="mic">' +
      (recording ? '⏹ 녹음 끝내기' : '🎤 답변 녹음') + '</button>' +
      '<span class="opc-wc" id="opcWc">' + wc(t) + ' words</span>' +
      '</div>' +
      '<div class="opc-live" id="opcLive">' + esc(RT.interim) + '</div>' +
      '<label class="opc-lb" for="opcText">전사 결과 — 말한 그대로 (직접 고쳐도 돼요)</label>' +
      '<textarea id="opcText" class="opc-text" rows="6" autocapitalize="off" spellcheck="false" ' +
      'placeholder="🎤를 누르고 영어로 답해 보세요. 마이크를 쓸 수 없으면 여기에 직접 적어도 됩니다.">' + esc(t) + '</textarea>' +
      '<div class="opc-hintline">🎤 원본 녹음은 <b>발음 그대로</b> 전사되고, 위 칸의 글자는 브라우저가 자동 보정한 <b>보조 전사</b>예요. ' +
      '녹음이 없으면 여기 적은 글로 분석해요.</div>' +
      '<div class="opc-actions"><button class="oexbtn primary" data-pact="analyze" id="opcGo">🔍 분석하기</button>' +
      '<button class="oexbtn ghost" data-pact="clear">지우기</button></div>' +
      '<div class="opc-busy" id="opcBusy" hidden></div>' +
      '</section>' +

      '<section class="opc-card"><div class="opc-h"><span class="n">4</span><h3>이 질문이 요구하는 것</h3><span class="hint">답할 때 미리 체크</span></div>' +
      '<div class="opc-needs">' + reqHints(S.en).map(function (r) { return '<span>' + esc(r) + '</span>'; }).join('') + '</div>' +
      '</section>' +
      '</div>';
  }

  /* ═══════════════ ③④ 결과 ═══════════════ */
  function resHtml() {
    var a = RT.res || S.attempts[S.attempts.length - 1];
    if (!a) return pickHtml();
    var total = (a.counts && a.counts.total != null) ? a.counts.total : (a.errors || []).length;
    var reqs = a.reqs || [];
    var okN = reqs.filter(function (r) { return r.done === true; }).length;
    var ai = a.engine === 'ai';
    var byType = typeTally(a.errors || []);

    var errRows = (a.errors || []).map(function (e, i) {
      return '<li><span class="i">' + (i + 1) + '</span>' +
        '<div class="tx"><div class="ln"><s>' + esc(e.from || '') + '</s><span class="ar">→</span><b>' + esc(e.to || '') + '</b></div>' +
        '<div class="why">' + esc(e.why || '') + '</div></div>' +
        '<span class="tag">' + esc(e.type || '기타') + '</span></li>';
    }).join('') || '<li class="none">문법·표현 오류를 찾지 못했어요 👏</li>';

    var reqRows = reqs.map(function (r) {
      var st = r.done === true ? 'ok' : (r.done === false ? 'no' : 'q');
      var mark = st === 'ok' ? '✓' : (st === 'no' ? '✗' : '?');
      return '<li class="' + st + '"><span class="mk">' + mark + '</span><div><b>' + esc(r.need || '') + '</b>' +
        (r.note ? '<p>' + esc(r.note) + '</p>' : '') + '</div></li>';
    }).join('');

    var offHtml = (a.off || []).length
      ? '<div class="opc-off"><b>질문에서 벗어난 부분</b><ul>' + a.off.map(function (o) {
          return '<li>“' + esc(o.quote || '') + '” — ' + esc(o.why || '') + '</li>';
        }).join('') + '</ul></div>'
      : (ai ? '<div class="opc-off none">질문의 요구에서 크게 벗어난 부분은 없었어요.</div>' : '');

    var prev = sameQ(a).filter(function (x) { return x.id !== a.id; });
    var prevHtml = prev.length
      ? '<div class="opc-prev"><b>같은 질문 기록</b><div class="rows">' + prev.slice(-4).reverse().map(function (x) {
          var n = (x.errors || []).length;
          var d = n - total;
          return '<div class="row"><span>' + when(x.at) + '</span><span>오류 <b>' + n + '건</b></span>' +
            '<span>요구 ' + ((x.reqs || []).filter(function (r) { return r.done === true; }).length) + '/' + (x.reqs || []).length + '</span>' +
            '<i class="' + (d > 0 ? 'up' : d < 0 ? 'down' : '') + '">' + (d === 0 ? '같음' : (d > 0 ? '+' + d : d)) + '</i></div>';
        }).join('') + '</div></div>'
      : '';

    var model = modelOf(a);
    var modelHtml = model
      ? '<details class="opc-model"><summary>📘 AL 모범 스크립트와 비교해 보기</summary><p>' + esc(model) + '</p></details>'
      : '';

    return '<div class="opc-wrap opc-res">' +
      '<div class="opc-top"><button class="opc-back" data-pact="back">← 돌아가기</button><span>연습 결과</span></div>' +

      '<section class="opc-qcard sm"><div class="opc-qen">' + esc(a.en) + '</div></section>' +

      '<section class="opc-scorecard">' +
      '<div class="score"><b>' + total + '</b><span>오류</span></div>' +
      '<div class="score"><b>' + okN + '/' + reqs.length + '</b><span>요구 충족</span></div>' +
      '<div class="score"><b>' + (a.words || wc(a.verbatim)) + '</b><span>단어</span></div>' +
      '<div class="score"><b>' + clock(a.secs || 0) + '</b><span>말한 시간</span></div>' +
      '<div class="who">' + (ai ? '🤖 AI 분석' : '📱 기기 간이 점검') + '<i>' + when(a.at) + '</i></div>' +
      '</section>' +

      (ai ? '' : '<div class="opc-warn">AI 정밀 분석(발음 그대로 전사·요구사항 자동 점검)은 서버 업데이트 후 켜져요. ' +
        '지금은 기기에서 찾을 수 있는 것만 표시했어요.</div>') +

      (a.summary ? '<div class="opc-summary">' + esc(a.summary) + '</div>' : '') +

      '<section class="opc-card"><div class="opc-h"><span class="n">③</span><h3>원본 vs 수정본</h3><span class="hint">오류 ' + total + '건</span></div>' +
      '<div class="opc-cmp">' +
      '<div class="pane"><label>' + (ai ? '원본 — 들리는 그대로' : '원본 — 자동 전사(보정됨)') + '</label><p>' + esc(a.verbatim || '(전사 없음)') + '</p></div>' +
      '<div class="pane fix"><label>수정본</label><p>' + esc(a.corrected || '(교정 없음)') + '</p></div>' +
      '</div>' +
      (byType.length ? '<div class="opc-tally">' + byType.map(function (t) { return '<span>' + esc(t[0]) + ' <b>' + t[1] + '</b></span>'; }).join('') + '</div>' : '') +
      '</section>' +

      '<section class="opc-card"><div class="opc-h"><span class="n">③</span><h3>오류 목록</h3><span class="hint">총 ' + total + '건</span></div>' +
      '<ul class="opc-errs">' + errRows + '</ul></section>' +

      '<section class="opc-card"><div class="opc-h"><span class="n">④</span><h3>질문 요구사항 점검</h3><span class="hint">' + okN + '/' + reqs.length + ' 충족</span></div>' +
      (reqRows ? '<ul class="opc-reqs">' + reqRows + '</ul>' : '<div class="opc-mini">요구사항을 뽑지 못했어요.</div>') +
      offHtml + '</section>' +

      modelHtml +
      prevHtml +

      '<div class="opc-actions"><button class="oexbtn primary" data-pact="again">🔁 같은 질문으로 다시 연습</button>' +
      '<button class="oexbtn ghost" data-pact="repick">다른 질문 고르기</button>' +
      '<button class="oexbtn ghost" data-pact="sayq">🔊 질문 다시 듣기</button></div>' +
      '<div class="opc-note">같은 질문으로 다시 말하면 오류 개수가 어떻게 달라지는지 위 기록에서 바로 볼 수 있어요.</div>' +
      '</div>';
  }

  function typeTally(errors) {
    var m = {}, order = [];
    errors.forEach(function (e) {
      var k = e.type || '기타';
      if (!m[k]) { m[k] = 0; order.push(k); }
      m[k]++;
    });
    return order.map(function (k) { return [k, m[k]]; });
  }

  function short(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  /* ═══════════════ 질문 다루기 ═══════════════ */
  function currentQ() {
    if (!S.qid) return null;
    var parts = S.qid.split('@');
    if (parts.length !== 2) return null;
    if (typeof OPIC === 'undefined' || !OPIC) return null;
    var set = OPIC.filter(function (s) { return s.id === parts[0]; })[0];
    return set ? set.questions[+parts[1]] || null : null;
  }
  function modelOf(a) {
    var q = currentQ();
    if (q && (a.qid || '') === S.qid) return q.al || '';
    return a.model || '';
  }
  function sameQ(a) {
    return S.attempts.filter(function (x) { return (x.key || x.en) === (a.key || a.en); });
  }

  /* 질문이 요구하는 것 — 화면 안내용(로컬 추정). AI가 켜져 있으면 결과에서 다시 뽑아 줍니다. */
  function reqHints(q) {
    var t = String(q || '').toLowerCase();
    var out = [];
    if (/why|reason/.test(t)) out.push('이유 2~3가지');
    if (/describe|what .*look like|tell me about|explain/.test(t)) out.push('구체적인 묘사 2문장 이상');
    if (/last|when you were|experience|went|had/.test(t)) out.push('과거 시제로 경험 1개');
    if (/how often|usually|often/.test(t)) out.push('빈도 표현 1개');
    if (/compare|different|changed|in the past|these days/.test(t)) out.push('과거와 지금 비교');
    if (/recommend|suggest/.test(t)) out.push('추천 + 이유');
    if (/ask|questions|could you/.test(t)) out.push('질문 3개 + 대안 제시');
    if (/\b(two|three|2|3)\b/.test(t)) out.push('요구한 개수만큼');
    if (!out.length) out.push('질문의 핵심에 바로 답하기', '이유·예시 붙이기', '1분 30초 채우기');
    return out;
  }

  /* ═══════════════ 화면 조작 ═══════════════ */
  function render() { if (typeof window.renderOpic === 'function') window.renderOpic(); }

  function beginSet(setId, idx) {
    var set = (typeof OPIC !== 'undefined' && OPIC) ? OPIC.filter(function (s) { return s.id === setId; })[0] : null;
    if (!set) return;
    var q = set.questions[idx];
    if (!q) return;
    S.qid = setId + '@' + idx; S.en = q.q; S.ko = q.ko || ''; S.qtype = q.type || '';
    S.stage = 'ans'; save(); resetRun(); render(); window.scrollTo({ top: 0 });
  }
  function beginCustom(text) {
    S.qid = ''; S.en = text; S.ko = ''; S.qtype = '';
    S.stage = 'ans'; save(); resetRun(); render(); window.scrollTo({ top: 0 });
  }
  function backHome() {
    stopRec(true); S.stage = ''; save(); render(); window.scrollTo({ top: 0 });
  }
  function resetRun() {
    stopRec(true);
    RT.audio = null; RT.chunks = []; RT.mime = ''; RT.secs = 0; RT.text = ''; RT.sttText = ''; RT.interim = ''; RT.res = null;
  }

  /* ═══════════════ 녹음 ═══════════════ */
  function pickMime() {
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
    var list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    for (var i = 0; i < list.length; i++) { if (MediaRecorder.isTypeSupported(list[i])) return list[i]; }
    return '';
  }

  function startRec() {
    if (RT.rec) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      toast('이 브라우저는 녹음을 지원하지 않아요. 답변을 직접 적어 주세요.'); return;
    }
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } })
      .then(function (st) {
        RT.stream = st; RT.chunks = [];
        var mime = pickMime();
        try { RT.rec = mime ? new MediaRecorder(st, { mimeType: mime, audioBitsPerSecond: 32000 }) : new MediaRecorder(st); }
        catch (e) { RT.rec = new MediaRecorder(st); }
        RT.mime = RT.rec.mimeType || mime || 'audio/webm';
        RT.rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) RT.chunks.push(ev.data); };
        RT.rec.onstop = function () { finishRec(); };
        try { RT.rec.start(); } catch (e) { toast('녹음을 시작하지 못했어요.'); return; }
        RT.discard = false; RT.secs = 0; startTick(); startStt(); paintRec();
        toast('답변을 시작해 보세요. 90초를 채우면 좋아요.');
      })
      .catch(function () { toast('마이크 권한을 허용해 주세요. 직접 입력으로도 연습할 수 있어요.'); });
  }

  function releaseStream() {
    if (RT.stream) { try { RT.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { } RT.stream = null; }
  }

  /* silent=true: 그냥 버리는 중지(화면 이동·초기화). stream 해제는 finishRec 에서 */
  function stopRec(silent) {
    if (silent) RT.discard = true;
    if (RT.rec) { try { RT.rec.stop(); } catch (e) { RT.rec = null; releaseStream(); } }
    stopStt();
    stopTick();
    if (!silent) paintRec();
  }

  function finishRec() {
    RT.rec = null;
    stopTick(); releaseStream();
    if (RT.discard) { RT.discard = false; RT.chunks = []; paintRec(); return; }
    var blob = null;
    try { if (RT.chunks.length) blob = new Blob(RT.chunks, { type: RT.mime || 'audio/webm' }); } catch (e) { }
    if (blob && blob.size > 1200) RT.audio = { blob: blob, mime: RT.mime || 'audio/webm', secs: RT.secs };
    RT.chunks = [];
    paintRec();
    if (RT.audio) toast('녹음 완료 · ' + clock(RT.audio.secs) + ' · 이제 분석하기를 눌러 보세요');
  }

  function startTick() {
    stopTick();
    RT.tick = setInterval(function () {
      RT.secs++;
      var el = document.getElementById('opcClock'); if (el) el.textContent = clock(RT.secs);
      if (RT.secs >= 300) stopRec();
    }, 1000);
  }
  function stopTick() { if (RT.tick) { clearInterval(RT.tick); RT.tick = null; } }

  function paintRec() {
    var b = document.getElementById('opcMic');
    if (b) {
      b.textContent = RT.rec ? '⏹ 녹음 끝내기' : (RT.audio ? '🎤 다시 녹음' : '🎤 답변 녹음');
      b.classList.toggle('on', !!RT.rec);
    }
    var live = document.getElementById('opcLive');
    if (live) live.textContent = RT.interim || (RT.rec ? '듣고 있어요…' : '');
  }

  /* 브라우저 음성인식 — 녹음이 없거나 AI가 꺼졌을 때의 '보조 전사' */
  function startStt() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    try {
      var r = new SR(); r.lang = 'en-US'; r.continuous = true; r.interimResults = true;
      RT.stt = r;
      r.onresult = function (ev) {
        var fin = '', itr = '';
        for (var i = ev.resultIndex; i < ev.results.length; i++) {
          var res = ev.results[i];
          if (res.isFinal) fin += res[0].transcript + ' '; else itr += res[0].transcript;
        }
        if (fin) {
          var ta = document.getElementById('opcText');
          if (ta) {
            ta.value = (ta.value ? ta.value.replace(/\s+$/, '') + ' ' : '') + fin.replace(/\s+/g, ' ').trim() + ' ';
            RT.text = ta.value;
            var w = document.getElementById('opcWc'); if (w) w.textContent = wc(ta.value) + ' words';
          }
          RT.sttText = RT.text;
        }
        RT.interim = itr;
        var box = document.getElementById('opcLive'); if (box) box.textContent = itr;
      };
      r.onerror = function () { /* 마이크를 녹음이 함께 쓰면 실패할 수 있음 — 조용히 넘어감 */ };
      r.onend = function () { RT.stt = null; };
      r.start();
    } catch (e) { /* 무시 */ }
  }
  function stopStt() { if (RT.stt) { try { RT.stt.stop(); } catch (e) { } RT.stt = null; } }

  /* ═══════════════ AI 분석 ═══════════════ */
  var PRACTICE_SYSTEM = [
    '[역할]', '너는 OPIc AL을 준비하는 한국인 학습자의 말하기 답변을 첨삭하는 원어민 영어 강사다.',
    '학습자가 실제로 "말한 것"만 다룬다. 없는 내용을 지어내지 않는다.', '',
    '[1단계 · 들리는 그대로 전사 — 가장 중요]',
    '- 오디오를 듣고 학습자가 발음한 그대로 적는다. 문법·어휘·철자·발음을 절대 고쳐 쓰지 않는다.',
    '- 학습자가 F를 P로 발음하면 P로, R을 L로, TH를 D/S로 발음하면 들린 소리대로 적는다. (예: family→pamily, really→reary, think→tink)',
    '- 말한 순서, 반복, 머뭇거림(um, uh, well), 자기 수정도 그대로 남긴다. 문장부호는 최소한만. 고유명사는 들리는 대로.',
    '- 오디오가 없고 전사문만 있으면 그 전사문을 그대로 verbatim 에 넣고 audio:false 로 표시한다.',
    '',
    '[2단계 · 수정본]',
    '- 같은 내용·같은 사실(이름·나이·직장·가족·여행지)을 유지한 채, 학습자가 말하려던 문장을 자연스러운 OPIc AL 수준 영어로 고친다.',
    '- 발음 왜곡은 철자·단어를 바르게 되돌려 쓴다. 내용을 늘리거나 새 이야기를 넣지 않는다.',
    '- corrected 에는 고친 문단 전체를 넣는다(문장 단위 나열 금지).',
    '',
    '[3단계 · 오류 세기]',
    '- errors 배열에 원문 그대로(from) → 고친 표현(to) → 이유(why, 한국어 1문장) → 유형(type)을 넣는다.',
    '- type 은 문법|시제|어휘|관사|전치사|발음|연결|기타 중 하나.',
    '- 같은 오류가 여러 번 나오면 각각 센다. errors 길이가 곧 오류 총 건수다. 최대 20건.',
    '',
    '[4단계 · 질문 요구사항 점검]',
    '- 질문이 실제로 요구한 조건(예: 이유 2~3가지, 과거 경험 1개, 장소 묘사 2문장, 롤플레이 질문 3개+대안)을 2~5개 뽑아 reqs 에 넣는다.',
    '- 각 항목마다 done(true/false)과 근거(note, 한국어 1문장)를 쓴다.',
    '- 질문의 의도에서 벗어난 부분(다른 이야기로 샘, 요구를 빠뜨림)은 off 배열에 quote(원문 발췌)·why(한국어)로 넣는다.',
    '- summary 는 이번 시도에서 가장 중요한 1~2문장(한국어). focus 는 다음 시도에서 신경 쓸 것 1가지(한국어).',
    '',
    '[출력 — 아래 키만 가진 JSON 객체 하나. 설명·마크다운·코드블록 없이 JSON 만]',
    '{', '  "audio": true,', '  "verbatim": "들리는 그대로 전사한 전체 글",', '  "corrected": "고친 전체 문단",',
    '  "errors": [{"from": "원문", "to": "고친 표현", "type": "문법", "why": "이유(한국어)"}],',
    '  "reqs": [{"need": "요구 조건", "done": true, "note": "근거(한국어)"}],',
    '  "off": [{"quote": "발췌", "why": "왜 벗어났는지(한국어)"}],',
    '  "summary": "총평 1~2문장(한국어)",', '  "focus": "다음 시도 포인트 1가지(한국어)"', '}',
    '- 모든 문장은 짧게. JSON 문자열 안에 줄바꿈을 넣지 않는다.'
  ].join('\n');

  function endpoint() {
    try { return (typeof SYNC_URL === 'string') ? SYNC_URL : ''; } catch (e) { return ''; }
  }

  /* 서버(Apps Script)가 opic_practice 를 지원하는지 확인 — 읽기 전용 GET 이라 안전 */
  function probe() {
    if (RT.ai !== null) return Promise.resolve(RT.ai);
    var url = endpoint();
    if (!url) { RT.ai = false; return Promise.resolve(false); }
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var tm = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) { } }, 8000) : null;
    return fetch(url + '?action=opic_practice_status&t=' + Date.now(), { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (tm) clearTimeout(tm);
        /* 응답을 받았는데 practice 플래그가 없으면 = 아직 v6 미배포(확정) */
        RT.ai = !!(j && j.practice === true);
        return RT.ai;
      }, function () {
        /* 네트워크·시간 초과는 '모른다'로 남겨 다음에 다시 확인 (콜드 스타트 대비) */
        if (tm) clearTimeout(tm);
        RT.ai = null;
        return false;
      });
  }

  function blobB64(blob) {
    return new Promise(function (resolve, reject) {
      try {
        var fr = new FileReader();
        fr.onload = function () {
          var s = String(fr.result || '');
          var i = s.indexOf(',');
          resolve(i >= 0 ? s.slice(i + 1) : s);
        };
        fr.onerror = function () { reject(new Error('read fail')); };
        fr.readAsDataURL(blob);
      } catch (e) { reject(e); }
    });
  }

  function post(body) {
    var url = endpoint();
    if (!url) return Promise.resolve({ ok: false, code: 'NO_ENDPOINT' });
    var payload = JSON.stringify(body);
    function attempt(n) {
      var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var tm = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) { } }, 110000) : null;
      return fetch(url, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        signal: ctl ? ctl.signal : undefined, body: payload
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (tm) clearTimeout(tm);
        if (j && j.ok && (j.verbatim || j.corrected)) return j;
        return { ok: false, code: (j && j.code) || 'AI_FAIL', error: (j && j.error) || '' };
      }, function (err) { if (tm) clearTimeout(tm); return { ok: false, code: 'NETWORK', error: String(err || '') }; })
        .then(function (r) {
          if (r.ok) return r;
          if (n < 2 && r.code !== 'NO_API_KEY' && r.code !== 'NO_Q' && r.code !== 'AUDIO_TOO_BIG') {
            return new Promise(function (res) { setTimeout(res, 2500); }).then(function () { return attempt(n + 1); });
          }
          return r;
        });
    }
    return attempt(1);
  }

  function showBusy(on, msg) {
    var b = document.getElementById('opcBusy');
    if (b) { b.hidden = !on; b.innerHTML = on ? (msg || '<span class="dot"></span>들리는 그대로 받아쓰고 교정하는 중… 20~40초 걸려요') : ''; }
    var g = document.getElementById('opcGo');
    if (g) { g.disabled = !!on; g.textContent = on ? '분석 중…' : '🔍 분석하기'; }
  }

  function analyze() {
    if (RT.busy) return;
    var ta = document.getElementById('opcText');
    if (ta) RT.text = ta.value;
    var text = String(RT.text || '').trim();
    if (!RT.audio && !text) { toast('먼저 🎤로 말하거나 답변을 직접 적어 주세요.'); return; }
    RT.busy = true; showBusy(true);

    probe().then(function (ok) {
      if (!ok) {
        if (!text) { RT.busy = false; showBusy(false); toast('AI 분석이 켜지기 전에는 전사된 글자가 필요해요. 위 칸에 말한 내용을 적어 주세요.'); return; }
        localAnalyze(text); return;
      }
      var body = {
        action: 'opic_practice', app: 'every-studytime',
        q: S.en, qko: S.ko, qtype: S.qtype, reqs: reqHints(S.en),
        secs: RT.secs, words: wc(text), transcript: text, system: PRACTICE_SYSTEM
      };
      var job = RT.audio ? blobB64(RT.audio.blob).then(function (b64) {
        body.audio = { mime: RT.audio.mime, b64: b64, secs: RT.audio.secs };
        return body;
      }) : Promise.resolve(body);
      return job.then(post).then(function (j) {
        if (!j.ok) { RT.busy = false; showBusy(false); toast('AI 분석이 잠시 안 돼요 (' + (j.code || 'AI_ERROR') + ') — 기기 점검으로 보여 줄게요'); localAnalyze(text); return; }
        applyAi(j, text);
      });
    }).catch(function () { RT.busy = false; showBusy(false); localAnalyze(text); });
  }

  function applyAi(j, text) {
    var a = {
      id: 'p' + Date.now(), at: new Date().toISOString(), key: S.qid || S.en, qid: S.qid, en: S.en,
      engine: 'ai', model: j.model || '', secs: RT.secs,
      verbatim: String(j.verbatim || text || ''), corrected: String(j.corrected || ''),
      errors: normErrors(j.errors), reqs: normReqs(j.reqs, j.done), off: normOff(j.off),
      summary: String(j.summary || '') + (j.focus ? ' 다음엔 ' + j.focus : ''),
      words: wc(j.verbatim || text), model: modelOf({ qid: S.qid })
    };
    a.counts = { total: a.errors.length };
    finishAttempt(a);
  }

  function normErrors(list) {
    if (!Array.isArray(list)) return [];
    return list.slice(0, 24).map(function (e) {
      return { from: String(e && e.from || '').slice(0, 240), to: String(e && e.to || '').slice(0, 240), type: String(e && e.type || '기타').slice(0, 12), why: String(e && e.why || '').slice(0, 200) };
    }).filter(function (e) { return e.from || e.to; });
  }
  function normReqs(list, fallback) {
    if (!Array.isArray(list) || !list.length) return (fallback || []).map(function (r) { return { need: String(r), done: null, note: '' }; });
    return list.slice(0, 6).map(function (r) {
      if (typeof r === 'string') return { need: r, done: null, note: '' };
      return { need: String(r.need || '').slice(0, 80), done: (r.done === true ? true : r.done === false ? false : null), note: String(r.note || '').slice(0, 200) };
    }).filter(function (r) { return r.need; });
  }
  function normOff(list) {
    if (!Array.isArray(list)) return [];
    return list.slice(0, 5).map(function (o) {
      return { quote: String(o && o.quote || '').slice(0, 160), why: String(o && o.why || '').slice(0, 200) };
    }).filter(function (o) { return o.quote || o.why; });
  }

  /* AI가 꺼져 있을 때 — 기기에서 찾을 수 있는 것만, 그렇다고 밝히고 보여 줌 */
  var RULES = [
    { re: /\ban\s+(?=[bcdfgjklmnpqrstvwxyz])/gi, to: 'a', type: '관사', why: '자음 소리 앞에는 a' },
    { re: /\ba\s+(?=[aeiou])/gi, to: 'an', type: '관사', why: '모음 소리 앞에는 an' },
    { re: /\b(he|she|it)\s+(go|do|have|make|take|like|want|need|say|play|study|watch)\b/gi, to: null, type: '문법', why: '3인칭 단수 현재는 동사에 -s' },
    { re: /\bI\s+very\s+(like|love|enjoy|want)\b/gi, to: 'I really $1', type: '어휘', why: 'very는 동사를 꾸미지 못해요 — really' },
    { re: /\bmore\s+(better|worse|easier|bigger)\b/gi, to: '$1', type: '문법', why: '비교급 중복(more + -er)' },
    { re: /\bdidn't\s+(went|had|was|were|took|made|saw)\b/gi, to: null, type: '시제', why: 'didn\'t 뒤에는 동사원형' },
    { re: /\bpeople\s+is\b/gi, to: 'people are', type: '문법', why: 'people은 복수 취급' },
    { re: /\bthere\s+is\s+(many|a lot of)\b/gi, to: 'there are $1', type: '문법', why: '복수에는 there are' },
    { re: /\binformations\b/gi, to: 'information', type: '어휘', why: 'information은 셀 수 없는 명사' },
    { re: /\bin\s+(last|next)\s+\w+/gi, to: null, type: '전치사', why: 'last/next 뒤에는 전치사를 쓰지 않아요' },
    { re: /\bwant\s+(go|eat|see|buy|do)\b/gi, to: 'want to $1', type: '문법', why: 'want 뒤에는 to + 동사원형' },
    { re: /\b(the|a|to|of|is|was|I|and)\s+\1\b/gi, to: '$1', type: '기타', why: '같은 단어가 두 번' }
  ];

  function localAnalyze(text) {
    var src = String(text || '').trim();
    var fixed = src, errors = [];
    RULES.forEach(function (r) {
      fixed = fixed.replace(r.re, function (m) {
        var to;
        if (r.to == null) {
          if (/^didn't/i.test(m)) to = m.replace(/^(didn't)\s+(\w+)/i, function (_, a, b) { return a + ' ' + b.replace(/^(went|had|was|were|took|made|saw)$/i, function (v) { return ({ went: 'go', had: 'have', was: 'be', were: 'be', took: 'take', made: 'make', saw: 'see' })[v.toLowerCase()] || v; }); });
          else if (/^(he|she|it)/i.test(m)) {
            var p = m.split(/\s+/); var v = p[1] || '';
            var irr = { have: 'has', do: 'does', go: 'goes' };
            to = p[0] + ' ' + (irr[v.toLowerCase()] || v + 's');
          } else if (/^in\s/i.test(m)) to = m.replace(/^in\s+/i, '');
          else to = m;
        } else { to = m.replace(r.re, r.to); }
        if (to && to !== m) errors.push({ from: m.slice(0, 120), to: to.slice(0, 120), type: r.type, why: r.why });
        return to || m;
      });
    });
    var a = {
      id: 'p' + Date.now(), at: new Date().toISOString(), key: S.qid || S.en, qid: S.qid, en: S.en,
      engine: 'local', secs: RT.secs, verbatim: src, corrected: fixed,
      errors: errors, reqs: normReqs(reqHints(S.en).map(function (x) { return { need: x, done: null, note: 'AI 분석이 켜지면 자동으로 채점돼요' }; })),
      off: [], summary: '기기에서 찾을 수 있는 표현만 점검했어요. 발음 그대로 전사와 요구사항 자동 점검은 AI 분석에서 이뤄져요.',
      words: wc(src), model: modelOf({ qid: S.qid })
    };
    a.counts = { total: a.errors.length };
    finishAttempt(a);
  }

  function finishAttempt(a) {
    S.attempts.push(a);
    if (S.attempts.length > MAXA) S.attempts = S.attempts.slice(-MAXA);
    S.stage = 'res'; save();
    RT.res = a; RT.busy = false; showBusy(false);
    render(); window.scrollTo({ top: 0 });
  }

  function again() {
    S.stage = 'ans'; save(); resetRun(); render(); window.scrollTo({ top: 0 });
    toast('같은 질문으로 다시! 이번엔 요구사항부터 채워 보세요.');
  }

  function speak(text, rate) {
    if (typeof window.speakEn === 'function') { window.speakEn(text, rate); return; }
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = rate || 0.92; speechSynthesis.speak(u);
    } catch (e) { }
  }

  /* ═══════════════ 이벤트 ═══════════════ */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-pact]');
    if (!t) return;
    var act = t.dataset.pact;

    if (act === 'start') { S.stage = 'q'; save(); resetRun(); render(); window.scrollTo({ top: 0 }); }
    else if (act === 'resume') { render(); window.scrollTo({ top: 0 }); }
    else if (act === 'back') { backHome(); }
    else if (act === 'repick') { stopRec(true); S.stage = 'q'; save(); render(); window.scrollTo({ top: 0 }); }
    else if (act === 'go') {
      var sel = document.getElementById('opcPick');
      var cust = document.getElementById('opcCustom');
      var ctxt = cust ? cust.value.trim() : '';
      if (ctxt) { beginCustom(ctxt); return; }
      if (sel && sel.value) {
        var p = sel.value.split('|');
        beginSet(p[0], +p[1]);
      } else toast('질문을 고르거나 직접 적어 주세요.');
    }
    else if (act === 'useq') { beginCustom(t.dataset.en || ''); }
    else if (act === 'fromSet') {
      var set = (typeof OS !== 'undefined' && OS.set) ? OS.set : '';
      if (set) beginSet(set, +t.dataset.i || 0);
    }
    else if (act === 'mic') { if (RT.rec) stopRec(); else startRec(); }
    else if (act === 'analyze') { analyze(); }
    else if (act === 'clear') {
      var ta = document.getElementById('opcText'); if (ta) ta.value = '';
      RT.text = ''; RT.sttText = ''; RT.audio = null; RT.secs = 0;
      var w = document.getElementById('opcWc'); if (w) w.textContent = '0 words';
      var c = document.getElementById('opcClock'); if (c) c.textContent = '00:00';
      paintRec();
    }
    else if (act === 'again') { again(); }
    else if (act === 'say') { speak(S.en, 0.9); }
    else if (act === 'slow') { speak(S.en, 0.68); }
    else if (act === 'sayq') { speak(S.en, 0.9); }
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'opcText') {
      RT.text = e.target.value;
      var w = document.getElementById('opcWc'); if (w) w.textContent = wc(e.target.value) + ' words';
    }
  });

  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'opcPick') {
      var cust = document.getElementById('opcCustom'); if (cust) cust.value = '';
    }
  });

  /* 모의고사(평가보기) 화면으로 넘어가면 연습 중이던 상태는 정리 — 두 화면이 겹치지 않게 */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!a) return;
    var act = String(a.dataset.act || '');
    if (act.indexOf('ox') === 0 && S.stage) { stopRec(true); S.stage = ''; save(); }
  });

  /* 페이지를 떠날 때 마이크 정리 */
  window.addEventListener('beforeunload', function () { stopRec(true); });

  /* 다른 화면으로 이동할 때 녹음이 남지 않도록 */
  var _renderOpic = window.renderOpic;
  if (typeof _renderOpic === 'function') {
    window.renderOpic = function () {
      if (!S.stage && RT.rec) stopRec(true);
      return _renderOpic.apply(this, arguments);
    };
  }
})();

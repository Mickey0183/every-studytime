/* ═══════════════════════════════════════════════════════════════════════════
   🗓️ Every Studytime · 주간 드래그 & 드롭 할 일 보드 (weekly-todo.js)
   - 상단/하단 내비게이션의 "🗓️ 주간 할 일" 탭(data-mode="todo")에서 열린다.
   - 기본 보관함 8종 + "＋ 추가하기"(이름·이모지·색상) + 사용자 항목 삭제
   - 월~일 7일 칸 · 주 이동(◀ 이전 주 / 이번 주 / 다음 주 ▶) · 오늘 강조
   - 데스크톱: HTML5 Drag & Drop (보관함 → 날짜 칸 복사 배치, 날짜 칸 → 날짜 칸 이동)
   - 태블릿/모바일(터치): "항목 탭해서 선택 → 원하는 날짜 칸 탭" · "↔ 버튼 → 다른 날짜 칸 탭" 이동
   - 완료 체크(취소선 + ⭐ 도장) · 메모 · 삭제(✕)
   - "📚 숙제와 함께 보기" 토글: 기존 Every Studytime의 실제 숙제·풀이 기록만 연결
     (오늘은 실시간 hwAllProgress(), 다른 날짜는 저장된 HWD.days · S.log만 읽음 — 없는 기록은 지어내지 않음)
   - 저장: localStorage 독립 키 2개
       everyStudytime.weeklyTodos.v1      { v, days:{'YYYY-MM-DD':[todo…]}, settings:{showHomework}, updatedAt }
       everyStudytime.customTodoItems.v1  { v, items:[{id,label,emoji,color}] }
     기존 상태(jiyong.study.v1 / TR / HWDKEY) · syncPayload · SyncGuard · 서버 스크립트는 건드리지 않는다.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__weeklyTodoInit) return;
  window.__weeklyTodoInit = true;

  var KEY_TODOS = 'everyStudytime.weeklyTodos.v1';
  var KEY_CUSTOM = 'everyStudytime.customTodoItems.v1';
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];

  /* 기본 보관함 8종 (미키 님 요청 항목 그대로) */
  var DEFAULT_ITEMS = [
    { id: 'piano',     label: '피아노치기',      emoji: '🎹', color: '#7c5cfc' },
    { id: 'dad-hw',    label: '아빠숙제',        emoji: '📝', color: '#2563eb' },
    { id: 'korean',    label: '국어',            emoji: '📖', color: '#e64980' },
    { id: 'english',   label: '영어',            emoji: '🔤', color: '#0ea79f' },
    { id: 'math-self', label: '수학개인공부하기', emoji: '🧮', color: '#f08c00' },
    { id: 'art',       label: '미술',            emoji: '🎨', color: '#e8590c' },
    { id: 'eng-acad',  label: '영어학원숙제',    emoji: '🏫', color: '#0b9488' },
    { id: 'math-acad', label: '수학학원숙제',    emoji: '📐', color: '#d9480f' }
  ];
  var COLOR_CHOICES = ['#7c5cfc', '#2563eb', '#0ea79f', '#0b9488', '#f08c00', '#e8590c', '#e64980', '#64748b'];
  var EMOJI_CHOICES = ['⭐', '📚', '✏️', '🎹', '🎨', '🧮', '📖', '🔤', '🏫', '📐', '🏊', '⚽', '🎻', '🎤', '🧹', '🐶', '🍀', '🌟'];

  /* ───────── 날짜 도우미 ───────── */
  function pad2(n) { return String(n).padStart(2, '0'); }
  function keyOf(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseKey(k) {
    var p = String(k || '').split('-');
    return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1, 12, 0, 0);
  }
  function todayStr() { return keyOf(new Date()); }
  function addDays(k, n) { var d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); }
  function mondayOf(k) { var d = parseKey(k); var off = (d.getDay() + 6) % 7; d.setDate(d.getDate() - off); return keyOf(d); }
  function ymdNum(k) { return String(k || '').replace(/-/g, ''); }
  function dateLabel(k) { var d = parseKey(k); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DOW[d.getDay()] + ')'; }
  function relTag(k) {
    var t = todayStr();
    if (k === t) return '오늘';
    if (k === addDays(t, -1)) return '어제';
    if (k === addDays(t, 1)) return '내일';
    return '';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function say(msg) { try { if (typeof toast === 'function') toast(msg); } catch (e) {} }

  /* ───────── 저장소 (독립 키) ───────── */
  function emptyDoc() { return { v: 1, days: {}, settings: { showHomework: true }, updatedAt: null }; }
  function loadTodos() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(KEY_TODOS) || 'null'); } catch (e) { d = null; }
    if (!d || typeof d !== 'object' || Array.isArray(d)) return emptyDoc();
    if (!d.days || typeof d.days !== 'object' || Array.isArray(d.days)) d.days = {};
    if (!d.settings || typeof d.settings !== 'object') d.settings = {};
    d.settings.showHomework = (d.settings.showHomework !== false);
    d.v = 1;
    /* 날짜 키 안의 배열만 정리 */
    Object.keys(d.days).forEach(function (k) {
      if (!Array.isArray(d.days[k])) { delete d.days[k]; return; }
      d.days[k] = d.days[k].filter(function (t) { return t && typeof t === 'object' && typeof t.uid === 'string' && typeof t.label === 'string'; });
    });
    return d;
  }
  function saveTodos(doc) {
    doc.updatedAt = new Date().toISOString();
    try { localStorage.setItem(KEY_TODOS, JSON.stringify(doc)); return true; }
    catch (e) { say('저장 공간이 부족해요. 기기 저장 공간을 확인해 주세요.'); return false; }
  }
  function loadCustom() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(KEY_CUSTOM) || 'null'); } catch (e) { d = null; }
    if (!d || !Array.isArray(d.items)) return [];
    return d.items.filter(function (x) { return x && typeof x.id === 'string' && typeof x.label === 'string' && x.label.trim(); });
  }
  function saveCustom(items) {
    try { localStorage.setItem(KEY_CUSTOM, JSON.stringify({ v: 1, items: items, updatedAt: new Date().toISOString() })); return true; }
    catch (e) { say('저장 공간이 부족해요.'); return false; }
  }
  var CUSTOM = [];

  function palette() {
    return DEFAULT_ITEMS.concat(CUSTOM.map(function (x) { return { id: x.id, label: x.label, emoji: x.emoji || '⭐', color: x.color || '#7c5cfc', custom: true }; }));
  }
  function findPalette(id) {
    var all = palette();
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }
  function findTodo(doc, dateKey, uid) {
    var list = (doc.days && doc.days[dateKey]) || [];
    for (var i = 0; i < list.length; i++) if (list[i].uid === uid) return list[i];
    return null;
  }

  /* ───────── 보기 상태(메모리) ───────── */
  var W = {
    weekAnchor: todayStr(),   /* 보고 있는 주에 속한 아무 날짜 */
    selectedDate: todayStr(), /* 통합 보기(요약 카드) 기준 날짜 */
    sel: null,                /* {type:'item', id} | {type:'todo', date, uid} */
    noteOpen: null,
    focusNote: null,
    addOpen: false,
    newLabel: '', newEmoji: '⭐', newColor: COLOR_CHOICES[0],
    justDone: null,
    needScroll: true,
    scrollLeft: 0,
    drag: null
  };

  /* ───────── 할 일 조작 ───────── */
  function newUid() { return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function addItemToDay(itemId, dateKey) {
    var it = findPalette(itemId); if (!it) return null;
    var doc = loadTodos();
    var list = doc.days[dateKey] || (doc.days[dateKey] = []);
    var todo = {
      uid: newUid(), itemId: it.id, label: it.label, emoji: it.emoji || '⭐', color: it.color || '#7c5cfc',
      done: false, note: '', created: new Date().toISOString()
    };
    list.push(todo);
    saveTodos(doc);
    return todo;
  }
  function moveTodo(fromDate, uid, toDate) {
    if (fromDate === toDate) return false;
    var doc = loadTodos();
    var src = doc.days[fromDate] || [];
    var idx = -1;
    for (var i = 0; i < src.length; i++) if (src[i].uid === uid) { idx = i; break; }
    if (idx < 0) return false;
    var todo = src.splice(idx, 1)[0];
    if (!src.length) delete doc.days[fromDate];
    (doc.days[toDate] || (doc.days[toDate] = [])).push(todo);
    saveTodos(doc);
    return true;
  }
  function toggleTodo(dateKey, uid) {
    var doc = loadTodos();
    var t = findTodo(doc, dateKey, uid); if (!t) return false;
    t.done = !t.done;
    t.doneAt = t.done ? new Date().toISOString() : null;
    saveTodos(doc);
    if (t.done) { W.justDone = uid; say('⭐ 완료! ' + t.label); } else { say('완료 취소 · ' + t.label); }
    return t.done;
  }
  function removeTodo(dateKey, uid) {
    var doc = loadTodos();
    var list = doc.days[dateKey] || [];
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].uid === uid) { idx = i; break; }
    if (idx < 0) return null;
    var removed = list.splice(idx, 1)[0];
    if (!list.length) delete doc.days[dateKey];
    saveTodos(doc);
    return removed;
  }
  function setNote(uid, value) {
    var doc = loadTodos();
    var found = null;
    Object.keys(doc.days).forEach(function (k) {
      doc.days[k].forEach(function (t) { if (t.uid === uid) found = t; });
    });
    if (!found) return;
    found.note = String(value == null ? '' : value).slice(0, 60);
    saveTodos(doc);
  }

  /* ───────── 기존 학습 기록 읽기 (실제 저장분만) ───────── */
  function subjMeta(k) {
    var fb = { math: ['🧮', '수학'], eng: ['🔤', '영어'], kor: ['📖', '국어'], soc: ['🌍', '사회'], sci: ['🔬', '과학'], ai: ['✨', 'AI'] };
    try { if (typeof DATA !== 'undefined' && DATA && DATA[k]) return [DATA[k].icon || '📚', DATA[k].name || k]; } catch (e) {}
    return fb[k] || ['📚', k];
  }

  /* 날짜별 숙제 정보
     - 오늘: 기존 앱의 실시간 hwAllProgress() (오늘 배정된 전과목 숙제 + 스파르타 영단어)
     - 다른 날짜: HWD.days['dYYYYMMDD'] 기록(핵심 숙제 n/total/done) + S.log[YYYY-MM-DD] 풀이 기록만
     - 저장된 기록이 없으면 has:false → "등록된 학습 기록 없음" */
  function hwInfoFor(dateKey) {
    var out = { today: dateKey === todayStr(), has: false, live: null, rec: null, log: null, solved: 0, bySubj: {}, units: [] };
    if (out.today) {
      try {
        if (typeof hwAllProgress === 'function') { out.live = hwAllProgress(); out.has = true; }
      } catch (e) { out.live = null; }
    }
    try {
      var HW = (typeof loadHW === 'function') ? loadHW() : null;
      var rec = HW && HW.days && HW.days['d' + ymdNum(dateKey)];
      if (rec && (Number(rec.total) || Number(rec.n))) out.rec = { n: Number(rec.n) || 0, total: Number(rec.total) || 0, done: !!rec.done };
    } catch (e) {}
    try {
      var L = (typeof S !== 'undefined' && S && S.log) ? S.log[dateKey] : null;
      if (L) {
        var solvedIds = Array.isArray(L.solved) ? L.solved : [];
        var passedIds = Array.isArray(L.passed) ? L.passed : [];
        var units = Object.keys(L.units || {}).map(function (k) { return { title: L.units[k] && L.units[k].title, n: L.units[k] && L.units[k].n }; });
        if (solvedIds.length || passedIds.length || units.length) {
          out.log = L;
          var seen = {}, counts = {};
          solvedIds.concat(passedIds).forEach(function (id) {
            if (seen[id]) return; seen[id] = 1;
            var k = 'math';
            try { if (typeof subjOf === 'function') k = subjOf(id) || 'math'; } catch (e) {}
            counts[k] = (counts[k] || 0) + 1;
          });
          out.solved = Object.keys(seen).length;
          out.bySubj = counts;
          out.units = units;
        }
      }
    } catch (e) {}
    if (out.rec || out.log) out.has = true;
    return out;
  }

  function hwDoneOfItem(it) {
    try { if (typeof hwItemDone === 'function') return !!hwItemDone(it); } catch (e) {}
    return false;
  }

  /* 날짜 칸 안의 숙제 미니 블록 */
  function dayHwHtml(dateKey, info) {
    if (!info || !info.has) {
      return '<div class="wt-hw wt-hw-none"><div class="wt-hw-k">📚 숙제</div><div class="wt-hw-empty">등록된 학습 기록 없음</div></div>';
    }
    if (info.today && info.live) {
      var P = info.live;
      var pills = (P.subj || []).map(function (s) {
        var d = 0; (s.items || []).forEach(function (it) { if (hwDoneOfItem(it)) d++; });
        var t = (s.items || []).length;
        var ok = t && d >= t;
        return '<span class="wt-hw-pill' + (ok ? ' ok' : '') + '">' + s.icon + ' ' + d + '/' + t + '</span>';
      }).join('');
      pills += '<span class="wt-hw-pill' + (P.vocabOk ? ' ok' : '') + '">🔥 ' + (P.vocabOk ? '완료' : '영단어') + '</span>';
      if (P.usr) pills += '<span class="wt-hw-pill' + (P.usrOk ? ' ok' : '') + '">🇺🇸 ' + (P.usrOk ? '완료' : '리딩') + '</span>';
      return '<div class="wt-hw wt-hw-today"><div class="wt-hw-k">📚 오늘의 숙제 <b>' + P.rowsDone + '/' + P.rows + '</b></div>'
        + '<div class="wt-hw-pills">' + pills + '</div>'
        + '<div class="wt-hw-sub">문제 ' + P.done + '/' + P.total + ' · ' + (P.allDone ? '모두 완료 🎉' : '조금만 더!') + '</div></div>';
    }
    var parts = '';
    if (info.rec) parts += '<div class="wt-hw-rec">숙제 기록 <b>' + info.rec.n + '/' + info.rec.total + '</b> ' + (info.rec.done ? '✅ 완료' : '· 진행 중') + '</div>';
    if (info.log) {
      var subjTxt = Object.keys(info.bySubj || {}).map(function (k) { var m = subjMeta(k); return m[0] + ' ' + info.bySubj[k]; }).join(' ');
      parts += '<div class="wt-hw-rec">푼 문제 <b>' + info.solved + '개</b>' + (subjTxt ? ' <span class="wt-hw-subj">' + esc(subjTxt) + '</span>' : '') + '</div>';
    }
    return '<div class="wt-hw"><div class="wt-hw-k">📚 숙제 · 풀이 기록</div>' + parts + '</div>';
  }

  /* 요약 카드 안의 숙제 상세 */
  function hwSummaryHtml(info) {
    if (!info || !info.has) return '<div class="wt-sum-empty">등록된 학습 기록 없음</div>';
    if (info.today && info.live) {
      var P = info.live, rows = '';
      (P.subj || []).forEach(function (s) {
        var d = 0; (s.items || []).forEach(function (it) { if (hwDoneOfItem(it)) d++; });
        var t = (s.items || []).length;
        var cls = d >= t ? 'ok' : (d > 0 ? 'mid' : '');
        var st = d >= t ? '✅ 완료' : (d > 0 ? '🟡 ' + d + '/' + t : '⬜ 진행 전');
        var unitTitle = (s.items && s.items[0] && s.items[0].unit && s.items[0].unit.title) || '';
        rows += '<div class="wt-sum-hwrow ' + cls + '"><span>' + s.icon + ' ' + esc(s.label || s.name) + ' <small>' + esc(unitTitle) + '</small></span><span class="st">' + st + '</span></div>';
      });
      var vok = !!P.vocabOk;
      var vDay = (P.vocab && P.vocab.day) ? ('Day ' + P.vocab.day) : '20단어';
      rows += '<div class="wt-sum-hwrow ' + (vok ? 'ok' : (P.vocab && P.vocab.d ? 'mid' : '')) + '"><span>🔥 스파르타 영단어 <small>' + esc(vDay) + '</small></span><span class="st">' + (vok ? '✅ 완료' : (P.vocab && P.vocab.d ? '🟡 진행 중' : '⬜ 진행 전')) + '</span></div>';
      if (P.usr) {
        var uLab = P.usr.allDone ? '57유닛 모두 완료' : (P.usr.unit ? ('미국교과서 리딩 ' + P.usr.unit.bookName + ' ' + P.usr.unit.unitNoLabel) : '매일 1유닛');
        rows += '<div class="wt-sum-hwrow ' + (P.usrOk ? 'ok' : '') + '"><span>🇺🇸 미국교과서 리딩 <small>' + esc(uLab) + '</small></span><span class="st">' + (P.usrOk ? '✅ 완료' : '⬜ 진행 전') + '</span></div>';
      }
      rows += '<div class="wt-sum-empty" style="margin-top:4px">오늘의 숙제 <b>' + P.rowsDone + '/' + P.rows + '</b> 항목 · 문제 <b>' + P.done + '/' + P.total + '</b>' + (P.allDone ? ' · 모두 완료 🎉' : '') + '</div>';
      return rows;
    }
    var out = '';
    if (info.rec) out += '<div class="wt-sum-hwrow ' + (info.rec.done ? 'ok' : 'mid') + '"><span>📝 숙제 기록 (핵심 숙제)</span><span class="st">' + info.rec.n + '/' + info.rec.total + (info.rec.done ? ' ✅ 완료' : ' · 진행 중') + '</span></div>';
    if (info.log) {
      var subjTxt = Object.keys(info.bySubj || {}).map(function (k) { var m = subjMeta(k); return m[0] + ' ' + m[1] + ' ' + info.bySubj[k]; }).join(' · ');
      out += '<div class="wt-sum-hwrow ok"><span>✏️ 그날 푼 문제</span><span class="st">' + info.solved + '개</span></div>';
      if (subjTxt) out += '<div class="wt-sum-empty">' + esc(subjTxt) + '</div>';
      if (info.units && info.units.length) out += '<div class="wt-sum-empty">단원: ' + info.units.map(function (u) { return esc(u.title || '') + (u.n ? ' ' + u.n : ''); }).join(', ') + '</div>';
    }
    if (!out) out = '<div class="wt-sum-empty">등록된 학습 기록 없음</div>';
    return out;
  }

  /* ───────── HTML 조각 ───────── */
  function todoHtml(t, dateKey) {
    var done = !!t.done;
    var isSel = !!(W.sel && W.sel.type === 'todo' && W.sel.uid === t.uid);
    var noteOpen = W.noteOpen === t.uid || !!(t.note && String(t.note).length);
    return '<div class="wt-todo' + (done ? ' done' : '') + (isSel ? ' sel' : '') + (W.justDone === t.uid ? ' justdone' : '') + '" draggable="true" data-wt-todo="' + esc(t.uid) + '" data-wt-date="' + dateKey + '" style="--c:' + esc(t.color || '#7c5cfc') + '">'
      + '<div class="wt-todo-main">'
        + '<button type="button" class="wt-check" data-wt="toggle" data-date="' + dateKey + '" data-uid="' + esc(t.uid) + '" aria-pressed="' + (done ? 'true' : 'false') + '" aria-label="' + esc(t.label) + ' 완료 체크">' + (done ? '✓' : '') + '</button>'
        + '<span class="wt-emoji" aria-hidden="true">' + esc(t.emoji || '⭐') + '</span>'
        + '<span class="wt-label">' + esc(t.label) + '</span>'
        + (done ? '<span class="wt-stamp" aria-label="완료 도장">⭐</span>' : '')
      + '</div>'
      + '<div class="wt-acts">'
        + '<button type="button" class="wt-mini' + (noteOpen ? ' on' : '') + '" data-wt="note" data-uid="' + esc(t.uid) + '" title="메모" aria-label="' + esc(t.label) + ' 메모">📝</button>'
        + '<button type="button" class="wt-mini' + (isSel ? ' on' : '') + '" data-wt="move" data-date="' + dateKey + '" data-uid="' + esc(t.uid) + '" title="다른 날짜로 옮기기" aria-label="' + esc(t.label) + ' 옮기기">↔</button>'
        + '<button type="button" class="wt-mini" data-wt="del" data-date="' + dateKey + '" data-uid="' + esc(t.uid) + '" title="삭제" aria-label="' + esc(t.label) + ' 삭제">✕</button>'
      + '</div>'
      + (noteOpen ? '<input type="text" class="wt-note" data-wt-note="' + esc(t.uid) + '" maxlength="60" placeholder="메모 (예: 30분, 12~15쪽)" value="' + esc(t.note || '') + '" aria-label="' + esc(t.label) + ' 메모">' : '')
      + '</div>';
  }

  function dayHtml(k, doc, showHw) {
    var d = parseKey(k), t = todayStr();
    var list = doc.days[k] || [];
    var doneN = list.filter(function (x) { return x.done; }).length;
    var isToday = k === t, isSelDay = W.selectedDate === k;
    var wknd = (d.getDay() === 0 || d.getDay() === 6);
    var pickable = !!W.sel;
    var info = showHw ? hwInfoFor(k) : null;
    return '<article class="wt-day' + (isToday ? ' today' : '') + (isSelDay ? ' selected' : '') + (wknd ? ' weekend' : '') + (pickable ? ' pickable' : '') + '" data-wt-day="' + k + '" aria-label="' + dateLabel(k) + ' 할 일 칸">'
      + '<header class="wt-day-head" data-wt="selday" data-date="' + k + '" title="눌러서 이 날 통합 보기">'
        + '<span class="wt-dow">' + DOW[d.getDay()] + '</span>'
        + '<span class="wt-date">' + (d.getMonth() + 1) + '.' + d.getDate() + '</span>'
        + (isToday ? '<span class="wt-today-badge">오늘</span>' : '')
        + '<span class="wt-day-count">' + (list.length ? '✓ ' + doneN + '/' + list.length : '') + '</span>'
      + '</header>'
      + '<div class="wt-todos">'
        + (list.length ? list.map(function (x) { return todoHtml(x, k); }).join('') : '<div class="wt-drop-hint">' + (pickable ? '여기를 탭해 넣기' : '끌어다 놓기 · 탭으로 넣기') + '</div>')
      + '</div>'
      + '<button type="button" class="wt-placebtn" data-wt="place" data-date="' + k + '">＋ 여기에 넣기</button>'
      + (showHw ? dayHwHtml(k, info) : '')
      + '</article>';
  }

  function paletteHtml() {
    var all = palette();
    var chips = all.map(function (it) {
      var selected = !!(W.sel && W.sel.type === 'item' && W.sel.id === it.id);
      return '<span class="wt-pal' + (selected ? ' sel' : '') + '" draggable="true" data-wt-pal="' + esc(it.id) + '">'
        + '<button type="button" class="wt-chip' + (selected ? ' sel' : '') + '" data-wt="item" data-item="' + esc(it.id) + '" style="--c:' + esc(it.color) + '" aria-pressed="' + (selected ? 'true' : 'false') + '"><span class="wt-chip-e" aria-hidden="true">' + esc(it.emoji) + '</span><span>' + esc(it.label) + '</span></button>'
        + (it.custom ? '<button type="button" class="wt-x" data-wt="itemdel" data-item="' + esc(it.id) + '" aria-label="' + esc(it.label) + ' 보관함에서 삭제" title="보관함에서 삭제">✕</button>' : '')
        + '</span>';
    }).join('');
    var addForm = '';
    if (W.addOpen) {
      addForm = '<form class="wt-addform" data-wt-addform autocomplete="off">'
        + '<div class="wt-addrow"><input type="text" data-wt-add-name maxlength="20" placeholder="새 할 일 이름 (예: 태권도, 피아노 연습)" value="' + esc(W.newLabel) + '" aria-label="새 할 일 이름"></div>'
        + '<div class="wt-addrow"><label>이모지</label><div class="wt-emojirow">' + EMOJI_CHOICES.map(function (em) {
            return '<button type="button" class="wt-em-b' + (W.newEmoji === em ? ' on' : '') + '" data-wt="emojipick" data-emoji="' + em + '" aria-label="이모지 ' + em + '">' + em + '</button>';
          }).join('') + '</div></div>'
        + '<div class="wt-addrow"><label>색상</label><div class="wt-colorrow">' + COLOR_CHOICES.map(function (c) {
            return '<button type="button" class="wt-col-b' + (W.newColor === c ? ' on' : '') + '" data-wt="colorpick" data-color="' + c + '" style="background:' + c + '" aria-label="색상 ' + c + '"></button>';
          }).join('') + '</div></div>'
        + '<div class="wt-add-actions"><button type="button" class="wt-btn" data-wt="addcancel">취소</button><button type="submit" class="wt-btn this">＋ 보관함에 추가</button></div>'
        + '</form>';
    }
    var hint = '';
    if (W.sel) {
      var label = '';
      if (W.sel.type === 'item') { var it = findPalette(W.sel.id); label = it ? it.label : ''; }
      else { var tt = findTodo(loadTodos(), W.sel.date, W.sel.uid); label = tt ? tt.label : ''; }
      hint = '<div class="wt-selhint" role="status"><span>👉 ‘' + esc(label) + '’ ' + (W.sel.type === 'todo' ? '옮기는 중 — 옮길 날짜 칸을 탭하세요.' : '선택됨 — 넣을 날짜 칸을 탭하거나 그대로 끌어다 놓으세요.') + '</span><button type="button" data-wt="deselect">선택 해제</button></div>';
    }
    return '<section class="wt-palette" aria-label="할 일 보관함">'
      + '<div class="wt-sec-head"><h2>🎒 할 일 보관함</h2><span>끌어다 놓기 · 또는 항목을 탭해 선택 → 날짜 칸 탭</span></div>'
      + '<div class="wt-chips">' + chips + '<button type="button" class="wt-add" data-wt="addopen">＋ 추가하기</button></div>'
      + addForm + hint
      + '</section>';
  }

  function summaryHtml(doc, showHw) {
    var k = W.selectedDate || todayStr();
    var list = doc.days[k] || [];
    var doneN = list.filter(function (x) { return x.done; }).length;
    var rel = relTag(k);
    var info = showHw ? hwInfoFor(k) : null;
    var items = list.length ? list.map(function (x) {
      return '<button type="button" class="wt-sum-item' + (x.done ? ' done' : '') + '" data-wt="toggle" data-date="' + k + '" data-uid="' + esc(x.uid) + '" title="눌러서 완료/취소">'
        + '<span class="ic">' + (x.done ? '✓' : '') + '</span><span class="wt-sum-em">' + esc(x.emoji || '⭐') + '</span><span>' + esc(x.label) + '</span>'
        + (x.note ? '<small>· ' + esc(x.note) + '</small>' : '') + '</button>';
    }).join('') : '<div class="wt-sum-empty">이 날에 넣은 할 일이 아직 없어요. 보관함에서 끌어다 놓거나 탭해서 넣어 보세요.</div>';
    var hwCard = showHw
      ? '<div class="wt-sum-card wt-sum-hw"><h3>📚 숙제 <small>' + (k === todayStr() ? '오늘의 숙제 (실시간)' : '저장된 숙제 · 풀이 기록') + '</small></h3>' + hwSummaryHtml(info) + '</div>'
      : '';
    return '<section class="wt-summary" aria-live="polite">'
      + '<div class="wt-sum-head"><h2>📋 <b>' + dateLabel(k) + '</b> ' + (showHw ? '숙제 + 할 일 한눈에 보기' : '할 일 한눈에 보기') + '</h2>' + (rel ? '<span class="wt-sum-tag' + (rel === '오늘' ? ' today' : '') + '">' + rel + '</span>' : '') + '</div>'
      + '<div class="wt-sum-grid' + (showHw ? '' : ' one') + '">'
        + '<div class="wt-sum-card"><h3>✅ 할 일 <small>' + doneN + ' / ' + list.length + ' 완료</small></h3><div class="wt-sum-list">' + items + '</div></div>'
        + hwCard
      + '</div></section>';
  }

  function weekDates() {
    var mon = mondayOf(W.weekAnchor), arr = [];
    for (var i = 0; i < 7; i++) arr.push(addDays(mon, i));
    return arr;
  }
  function rangeLabel(dates) {
    var a = parseKey(dates[0]), b = parseKey(dates[6]);
    var head = a.getFullYear() + '년 ' + (a.getMonth() + 1) + '월 ' + a.getDate() + '일 (' + DOW[a.getDay()] + ')';
    var tail = (a.getFullYear() !== b.getFullYear() ? b.getFullYear() + '년 ' : '')
      + (b.getMonth() + 1) + '월 ' + b.getDate() + '일 (' + DOW[b.getDay()] + ')';
    return head + ' ~ ' + tail;
  }
  function weekTag() {
    var diff = Math.round((parseKey(mondayOf(W.weekAnchor)) - parseKey(mondayOf(todayStr()))) / 86400000) / 7;
    if (diff === 0) return { text: '이번 주', now: true };
    if (diff === -1) return { text: '지난 주', now: false };
    if (diff === 1) return { text: '다음 주', now: false };
    return { text: (diff < 0 ? Math.abs(diff) + '주 전' : diff + '주 후'), now: false };
  }

  function viewHtml(doc) {
    var dates = weekDates();
    var showHw = doc.settings.showHomework !== false;
    var total = 0, done = 0;
    dates.forEach(function (k) { (doc.days[k] || []).forEach(function (x) { total++; if (x.done) done++; }); });
    var pct = total ? Math.round(done / total * 100) : 0;
    var wt = weekTag();
    return '<div class="wt-wrap">'
      + '<section class="wt-hero">'
        + '<div class="wt-hero-top">'
          + '<div class="wt-hero-tx"><div class="wt-kicker">WEEKLY TODO BOARD</div>'
            + '<h1>🗓️ 주간 할 일</h1>'
            + '<p>할 일을 날짜 칸에 <b>끌어다 놓거나</b>, 항목을 <b>탭해 선택 → 날짜 칸 탭</b>으로 넣어요. 넣은 할 일은 다른 날로 옮기고 완료 ⭐ 도장도 찍을 수 있어요.</p></div>'
          + '<div class="wt-weeknav" role="group" aria-label="주 이동">'
            + '<button type="button" class="wt-btn" data-wt="prev" aria-label="이전 주">◀ 이전 주</button>'
            + '<button type="button" class="wt-btn this" data-wt="thisweek" aria-label="이번 주로">이번 주</button>'
            + '<button type="button" class="wt-btn" data-wt="next" aria-label="다음 주">다음 주 ▶</button>'
          + '</div>'
        + '</div>'
        + '<div class="wt-hero-meta">'
          + '<span class="wt-range">' + rangeLabel(dates) + '</span>'
          + '<span class="wt-wtag' + (wt.now ? ' now' : '') + '">' + wt.text + '</span>'
          + '<span class="wt-prog">이번 주 할 일 <b>' + done + '</b> / ' + total + ' 완료<span class="wt-pbar" aria-hidden="true"><i style="width:' + pct + '%"></i></span></span>'
          + '<label class="wt-hwtoggle' + (showHw ? ' on' : '') + '" title="날짜 칸에 그날의 실제 숙제·풀이 기록을 함께 보여 줘요"><input type="checkbox" data-wt="hwtoggle"' + (showHw ? ' checked' : '') + ' aria-label="숙제와 함께 보기"><span>📚 숙제와 함께 보기</span></label>'
        + '</div>'
      + '</section>'
      + summaryHtml(doc, showHw)
      + paletteHtml()
      + '<section class="wt-board" aria-label="주간 할 일 보드">'
        + '<div class="wt-days">' + dates.map(function (k) { return dayHtml(k, doc, showHw); }).join('') + '</div>'
        + '<div class="wt-swipehint">← 좌우로 넘겨서 월~일 7일을 모두 볼 수 있어요 →</div>'
      + '</section>'
      + '<div class="wt-footnote">💾 이 기기에 자동 저장돼요 (localStorage · everyStudytime.weeklyTodos.v1) · 숙제 기록은 Every Studytime에 저장된 실제 학습 기록만 표시해요.</div>'
      + '</div>';
  }

  /* ───────── 선택·배치 동작 ───────── */
  function placeSelInto(dateKey) {
    if (!W.sel) return false;
    if (W.sel.type === 'item') {
      var todo = addItemToDay(W.sel.id, dateKey);
      if (todo) {
        say('🗓️ ' + todo.label + ' → ' + dateLabel(dateKey));
        W.sel = null; W.selectedDate = dateKey; render();
        return true;
      }
      W.sel = null; render(); return false;
    }
    if (W.sel.type === 'todo') {
      var from = W.sel.date, uid = W.sel.uid;
      var doc = loadTodos(); var t = findTodo(doc, from, uid);
      var label = t ? t.label : '';
      if (from === dateKey) { W.sel = null; render(); return false; }
      if (moveTodo(from, uid, dateKey)) {
        say('↔ ' + label + ' → ' + dateLabel(dateKey));
        W.sel = null; W.selectedDate = dateKey; render();
        return true;
      }
      W.sel = null; render(); return false;
    }
    return false;
  }
  function toggleItemSel(id) {
    if (W.sel && W.sel.type === 'item' && W.sel.id === id) W.sel = null;
    else W.sel = { type: 'item', id: id };
    render();
  }
  function selectTodoForMove(dateKey, uid) {
    if (W.sel && W.sel.type === 'todo' && W.sel.uid === uid) W.sel = null;
    else { W.sel = { type: 'todo', date: dateKey, uid: uid }; W.selectedDate = dateKey; }
    render();
  }
  function selectDay(dateKey) {
    W.selectedDate = dateKey; render();
  }
  function toggleNote(uid) {
    var doc = loadTodos(); var t = null;
    Object.keys(doc.days).forEach(function (k) { doc.days[k].forEach(function (x) { if (x.uid === uid) t = x; }); });
    if (!t) return;
    if (W.noteOpen === uid) { W.noteOpen = null; render(); return; }
    /* 메모가 이미 있으면 칸이 계속 보이므로 닫기 대신 포커스만 */
    W.noteOpen = uid; W.focusNote = uid; render();
  }
  function syncAddName() {
    var inp = document.querySelector('[data-wt-add-name]');
    if (inp) W.newLabel = inp.value;
  }
  function deleteCustom(id) {
    var items = loadCustom().filter(function (x) { return x.id !== id; });
    saveCustom(items); CUSTOM = items;
    if (W.sel && W.sel.type === 'item' && W.sel.id === id) W.sel = null;
    render();
    say('🗑️ 보관함에서 지웠어요 (이미 날짜에 넣은 할 일은 그대로 남아요)');
  }

  /* ───────── 렌더 ───────── */
  var pendingRender = false;
  function render() {
    if (pendingRender) return;
    pendingRender = true;
    window.requestAnimationFrame(function () {
      pendingRender = false;
      if (document.body.dataset.mode !== 'todo') return;
      var view = document.getElementById('view'); if (!view) return;
      var oldBox = view.querySelector('.wt-days');
      if (oldBox) W.scrollLeft = oldBox.scrollLeft;
      var doc = loadTodos(); CUSTOM = loadCustom();
      view.innerHTML = viewHtml(doc);
      syncBoardScroll(view);
      if (W.focusNote) {
        var ni = view.querySelector('[data-wt-note="' + W.focusNote + '"]');
        if (ni) { ni.focus(); try { ni.selectionStart = ni.selectionEnd = ni.value.length; } catch (e) {} }
        W.focusNote = null;
      }
      if (W.addOpen && W.focusAdd) {
        var ai = view.querySelector('[data-wt-add-name]');
        if (ai) ai.focus();
        W.focusAdd = false;
      }
      W.justDone = null;
    });
  }
  /* 동기 렌더(첫 진입 직후 상태를 바로 맞출 때) */
  function renderNow() {
    if (document.body.dataset.mode !== 'todo') return;
    var view = document.getElementById('view'); if (!view) return;
    var oldBox = view.querySelector('.wt-days');
    if (oldBox) W.scrollLeft = oldBox.scrollLeft;
    var doc = loadTodos(); CUSTOM = loadCustom();
    view.innerHTML = viewHtml(doc);
    syncBoardScroll(view);
    W.justDone = null;
  }
  /* 가로 스크롤 보드(1000px 미만)에서 처음 진입 시 오늘(또는 선택한 날) 칸이 가운데로 오게 */
  function syncBoardScroll(view) {
    var box = view.querySelector('.wt-days');
    if (!box) return;
    if (box.scrollWidth <= box.clientWidth + 4) return;
    if (W.needScroll) {
      var anchor = box.querySelector('.wt-day.today') || box.querySelector('.wt-day.selected') || box.querySelector('.wt-day');
      if (anchor) box.scrollLeft = Math.max(0, anchor.offsetLeft - Math.max(0, (box.clientWidth - anchor.offsetWidth) / 2));
      W.needScroll = false;
    } else {
      box.scrollLeft = W.scrollLeft || 0;
    }
  }

  /* ───────── 이벤트 (문서 위임) ───────── */
  function isTodoMode() { return document.body && document.body.dataset.mode === 'todo'; }

  document.addEventListener('click', function (e) {
    if (!isTodoMode()) return;
    var el = e.target.closest ? e.target.closest('[data-wt]') : null;
    if (el) {
      var act = el.dataset.wt;
      if (act === 'toggle') { e.preventDefault(); var d0 = el.dataset.date || W.selectedDate; toggleTodo(d0, el.dataset.uid); W.selectedDate = d0; render(); return; }
      if (act === 'del') { e.preventDefault(); var rm = removeTodo(el.dataset.date, el.dataset.uid); render(); if (rm) say('🗑️ ' + rm.label + ' 삭제'); return; }
      if (act === 'note') { e.preventDefault(); toggleNote(el.dataset.uid); return; }
      if (act === 'move') { e.preventDefault(); selectTodoForMove(el.dataset.date, el.dataset.uid); return; }
      if (act === 'place') { e.preventDefault(); placeSelInto(el.dataset.date); return; }
      if (act === 'item') { e.preventDefault(); toggleItemSel(el.dataset.item); return; }
      if (act === 'itemdel') { e.preventDefault(); e.stopPropagation(); deleteCustom(el.dataset.item); return; }
      if (act === 'addopen') { W.addOpen = true; W.focusAdd = true; render(); return; }
      if (act === 'addcancel') { W.addOpen = false; W.newLabel = ''; render(); return; }
      if (act === 'emojipick') { syncAddName(); W.newEmoji = el.dataset.emoji; W.focusAdd = true; render(); return; }
      if (act === 'colorpick') { syncAddName(); W.newColor = el.dataset.color; W.focusAdd = true; render(); return; }
      if (act === 'deselect') { e.preventDefault(); W.sel = null; render(); return; }
      if (act === 'prev' || act === 'next' || act === 'thisweek') {
        e.preventDefault();
        W.weekAnchor = act === 'thisweek' ? todayStr() : addDays(W.weekAnchor, act === 'prev' ? -7 : 7);
        var ds = weekDates(), tt = todayStr();
        W.selectedDate = ds.indexOf(tt) >= 0 ? tt : ds[0];
        W.sel = null; W.noteOpen = null; W.needScroll = true;
        render(); return;
      }
      /* act==='selday'는 아래 날짜 칸 클릭 처리로 흐른다 */
    }
    var day = e.target.closest ? e.target.closest('[data-wt-day]') : null;
    if (day) {
      var dd = day.dataset.wtDay;
      var inCtrl = e.target.closest('button,input,textarea,select,label,a');
      if (W.sel && !inCtrl) { placeSelInto(dd); return; }
      if (!inCtrl && !e.target.closest('[data-wt-todo]')) { selectDay(dd); return; }
    }
  });

  document.addEventListener('submit', function (e) {
    if (!isTodoMode()) return;
    var form = e.target.closest ? e.target.closest('[data-wt-addform]') : null;
    if (!form) return;
    e.preventDefault();
    var nameEl = form.querySelector('[data-wt-add-name]');
    var label = (nameEl ? nameEl.value : W.newLabel || '').trim().replace(/\s+/g, ' ').slice(0, 20);
    if (!label) { say('새 할 일 이름을 적어 주세요'); if (nameEl) nameEl.focus(); return; }
    var all = palette();
    for (var i = 0; i < all.length; i++) {
      if (all[i].label === label) { say('이미 보관함에 있는 항목이에요: ' + label); return; }
    }
    var items = loadCustom();
    items.push({ id: 'custom-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), label: label, emoji: W.newEmoji || '⭐', color: W.newColor || COLOR_CHOICES[0] });
    saveCustom(items); CUSTOM = items;
    W.addOpen = false; W.newLabel = ''; W.newEmoji = '⭐'; W.newColor = COLOR_CHOICES[0];
    render();
    say('➕ 보관함에 추가했어요: ' + label);
  });

  document.addEventListener('input', function (e) {
    if (!isTodoMode()) return;
    if (e.target && e.target.matches && e.target.matches('[data-wt-note]')) {
      setNote(e.target.dataset.wtNote, e.target.value);
      return;
    }
    if (e.target && e.target.matches && e.target.matches('[data-wt-add-name]')) {
      W.newLabel = e.target.value;
    }
  });

  document.addEventListener('change', function (e) {
    if (!isTodoMode()) return;
    if (e.target && e.target.matches && e.target.matches('[data-wt="hwtoggle"]')) {
      var doc = loadTodos();
      doc.settings.showHomework = !!e.target.checked;
      saveTodos(doc);
      render();
      say(e.target.checked ? '📚 숙제와 함께 보기 ON' : '📚 숙제와 함께 보기 OFF');
      return;
    }
    if (e.target && e.target.matches && e.target.matches('[data-wt-note]')) {
      setNote(e.target.dataset.wtNote, e.target.value);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (!isTodoMode()) return;
    if (e.key === 'Escape') {
      if (W.sel) { W.sel = null; render(); return; }
      if (W.addOpen) { W.addOpen = false; W.newLabel = ''; render(); return; }
    }
  });

  /* 스크롤 위치 기억 (모바일 가로 스크롤 보드) */
  document.addEventListener('scroll', function (e) {
    var t = e.target;
    if (t && t.classList && t.classList.contains('wt-days')) W.scrollLeft = t.scrollLeft;
  }, true);

  /* ───────── HTML5 드래그 & 드롭 (마우스) ───────── */
  function clearDragMarks() {
    Array.prototype.forEach.call(document.querySelectorAll('.wt-day.wt-over'), function (n) { n.classList.remove('wt-over'); });
    Array.prototype.forEach.call(document.querySelectorAll('.wt-pal.dragging'), function (n) { n.classList.remove('dragging'); });
    Array.prototype.forEach.call(document.querySelectorAll('.wt-todo.dragging'), function (n) { n.classList.remove('dragging'); });
  }

  document.addEventListener('dragstart', function (e) {
    if (!isTodoMode()) return;
    var todoEl = e.target.closest ? e.target.closest('[data-wt-todo]') : null;
    if (todoEl) {
      if (e.target.closest('button,input,textarea,select,label')) { e.preventDefault(); return; }
      W.drag = { type: 'todo', date: todoEl.dataset.wtDate, uid: todoEl.dataset.wtTodo };
      try {
        e.dataTransfer.setData('text/plain', 'wt-todo:' + W.drag.date + '|' + W.drag.uid);
        e.dataTransfer.effectAllowed = 'move';
      } catch (err) {}
      todoEl.classList.add('dragging');
      W.sel = null;
      return;
    }
    var palEl = e.target.closest ? e.target.closest('[data-wt-pal]') : null;
    if (palEl) {
      W.drag = { type: 'item', id: palEl.dataset.wtPal };
      try {
        e.dataTransfer.setData('text/plain', 'wt-item:' + W.drag.id);
        e.dataTransfer.effectAllowed = 'copy';
      } catch (err) {}
      palEl.classList.add('dragging');
      return;
    }
  });

  document.addEventListener('dragover', function (e) {
    if (!isTodoMode()) return;
    var day = e.target.closest ? e.target.closest('[data-wt-day]') : null;
    if (!day) return;
    if (!W.drag) return;
    e.preventDefault();
    try { e.dataTransfer.dropEffect = W.drag.type === 'todo' ? 'move' : 'copy'; } catch (err) {}
    Array.prototype.forEach.call(document.querySelectorAll('.wt-day.wt-over'), function (n) { if (n !== day) n.classList.remove('wt-over'); });
    day.classList.add('wt-over');
  });

  document.addEventListener('dragleave', function (e) {
    if (!isTodoMode()) return;
    var day = e.target.closest ? e.target.closest('[data-wt-day]') : null;
    if (day && !(e.relatedTarget && day.contains(e.relatedTarget))) day.classList.remove('wt-over');
  });

  document.addEventListener('drop', function (e) {
    if (!isTodoMode()) return;
    var day = e.target.closest ? e.target.closest('[data-wt-day]') : null;
    if (!day) return;
    e.preventDefault();
    var dr = W.drag;
    if (!dr) {
      try {
        var raw = e.dataTransfer.getData('text/plain') || '';
        if (raw.indexOf('wt-item:') === 0) dr = { type: 'item', id: raw.slice(8) };
        else if (raw.indexOf('wt-todo:') === 0) {
          var p = raw.slice(8).split('|');
          if (p.length === 2) dr = { type: 'todo', date: p[0], uid: p[1] };
        }
      } catch (err) {}
    }
    clearDragMarks();
    W.drag = null;
    if (!dr) return;
    var target = day.dataset.wtDay;
    if (dr.type === 'item') {
      var todo = addItemToDay(dr.id, target);
      if (todo) { say('🗓️ ' + todo.label + ' → ' + dateLabel(target)); }
      W.selectedDate = target; W.sel = null; render();
    } else if (dr.type === 'todo') {
      if (moveTodo(dr.date, dr.uid, target)) {
        var doc = loadTodos(); var t = findTodo(doc, target, dr.uid);
        say('↔ ' + (t ? t.label : '할 일') + ' → ' + dateLabel(target));
      }
      W.selectedDate = target; W.sel = null; render();
    }
  });

  document.addEventListener('dragend', function () {
    if (!isTodoMode()) return;
    clearDragMarks();
    W.drag = null;
  });

  /* ───────── 모드 진입 훅 (index.html setMode에서 호출) ───────── */
  window.weeklyTodoModeChange = function (m) {
    if (m === 'todo') {
      var t = todayStr();
      W.weekAnchor = t; W.selectedDate = t; W.sel = null; W.noteOpen = null; W.focusNote = null;
      W.addOpen = false; W.newLabel = ''; W.newEmoji = '⭐'; W.newColor = COLOR_CHOICES[0];
      W.justDone = null; W.needScroll = true; W.drag = null;
      CUSTOM = loadCustom();
    }
  };

  window.WeeklyTodo = {
    subbar: function () {
      return '<span class="chip on" style="pointer-events:none">🗓️ 주간 할 일 보드</span><span class="grow"></span><span class="chip" style="pointer-events:none">💾 이 기기에 자동 저장</span>';
    },
    render: function () { renderNow(); },
    /* 테스트·디버그용 */
    keys: { TODOS: KEY_TODOS, CUSTOM: KEY_CUSTOM },
    defaults: DEFAULT_ITEMS.slice()
  };
})();

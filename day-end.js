/* ═══════════════════════════════════════════════════════════════
   🌙 하루 일과 종료 버튼 & 따뜻한 마무리 모달 (day-end.js)
   - 홈 히어로의 '🌙 오늘 일과 마칠래요' 버튼([data-act="dayend"])을 누르면
     오늘 실제 학습 요약 + 따뜻한 마무리 메시지 + 반짝임/차임 모달을 보여줌
   - '오늘 하루 마무리 완료' → localStorage(jiyong.dayEnd.v1)에
     { dayEndDate: 'YYYY-MM-DD' } 저장 → 홈에 '오늘 일과 완료 ✨' 배지,
     날짜가 바뀌면 자동으로 다시 활성화
   - 진행 기록은 절대 지우지 않고, 언제든 '계속 공부하기'로 이어서 학습
   - 기존 상태 스키마(S / TR / hw) · SyncGuard · 동기화 payload 는 건드리지 않음
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__dayEndInit) return;
  window.__dayEndInit = true;

  var FLAG_KEY = 'jiyong.dayEnd.v1';

  function pad2(n) { return String(n).padStart(2, '0'); }
  function todayStr(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function readFlag() {
    try {
      var raw = localStorage.getItem(FLAG_KEY);
      if (!raw) return null;
      var v = JSON.parse(raw);
      if (v && typeof v === 'object' && typeof v.dayEndDate === 'string') return v;
      /* 예전/단순 문자열 형식도 허용 */
      if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return { dayEndDate: raw };
      return null;
    } catch (e) { return null; }
  }
  function isDoneToday() {
    var f = readFlag();
    return !!(f && f.dayEndDate === todayStr());
  }
  function syncDoneClass() {
    if (isDoneToday()) document.body.classList.add('dayend-done');
    else document.body.classList.remove('dayend-done');
  }
  function markDone() {
    try {
      localStorage.setItem(FLAG_KEY, JSON.stringify({ dayEndDate: todayStr(), at: new Date().toISOString() }));
    } catch (e) {}
    document.body.classList.add('dayend-done');
  }

  function num(v) { v = Number(v); return isFinite(v) ? v : 0; }

  /* 오늘의 실제 기록 읽기 (기존 앱 상태 그대로) */
  function readStats() {
    var st = { solved: 0, tickets: 0, todayTickets: 0, streak: 0, hwDone: false, hwN: 0, hwT: 0, passes: 0 };
    try { if (typeof todaySolved === 'function') st.solved = num(todaySolved()); } catch (e) {}
    try {
      if (typeof TR !== 'undefined' && TR) {
        st.tickets = num(TR.tickets);
        st.passes = Array.isArray(TR.passes) ? TR.passes.filter(function (p) { return p && p.status === 'unused'; }).length : 0;
      }
    } catch (e) {}
    try {
      if (typeof todayLog === 'function') {
        var L = todayLog();
        st.todayTickets = num(L && L.tickets);
      }
    } catch (e) {}
    try { if (typeof streakDays === 'function') st.streak = num(streakDays()); } catch (e) {}
    try {
      if (typeof hwProgress === 'function') {
        var hp = hwProgress();
        if (hp) {
          st.hwN = num(hp.done); st.hwT = num(hp.total);
          st.hwDone = st.hwT > 0 && st.hwN >= st.hwT;
        }
      }
    } catch (e) {}
    return st;
  }

  function praiseFor(st) {
    var parts = [];
    if (st.solved <= 0) {
      parts.push('오늘은 아직 문제를 풀지 않았어. 그래도 하루를 잘 보냈어 — 내일 다시 함께 달려 보자! 💪');
    } else if (st.solved <= 4) {
      parts.push('오늘 ' + st.solved + '문제나 풀었어! 시작한 것만으로도 정말 대단해. 🌟');
    } else {
      parts.push('오늘 ' + st.solved + '문제를 풀었어! 정말 대단한 집중력이었어. 🏆');
    }
    if (st.hwDone) parts.push('오늘의 숙제까지 완벽하게 끝냈어! 🎉');
    if (st.streak >= 2) parts.push('🔥 ' + st.streak + '일 연속 학습 중이야!');
    return parts.join(' ');
  }

  /* ───────────── DOM ───────────── */
  var el = {};

  function build() {
    if (el.overlay) return;
    var wrap = document.createElement('div');
    wrap.innerHTML =
      '<div id="dayEndOverlay" class="de-overlay" role="dialog" aria-modal="true" aria-labelledby="deTitle" aria-describedby="dePraise" hidden>' +
        '<canvas id="deFx" class="de-fx" aria-hidden="true"></canvas>' +
        '<div class="de-card" role="document">' +
          '<button class="de-close" id="deClose" type="button" aria-label="닫기">✕</button>' +
          '<div class="de-moon" aria-hidden="true">🌙</div>' +
          '<h2 id="deTitle">케빈, 오늘 하루 정말 고생했어! 🌙</h2>' +
          '<p class="de-praise" id="dePraise"></p>' +
          '<div class="de-stats">' +
            '<div class="de-stat"><span class="de-ic">✏️</span><b id="deSolved">0</b><span class="de-lb">오늘 푼 문제</span></div>' +
            '<div class="de-stat"><span class="de-ic">🎟️</span><b id="deTk">0</b><span class="de-lb">현재 보유 티켓</span><small id="deTkToday">오늘 +0장</small></div>' +
            '<div class="de-stat"><span class="de-ic">🔥</span><b id="deStreak">0일</b><span class="de-lb">연속 학습</span></div>' +
            '<div class="de-stat"><span class="de-ic">📅</span><b id="deHw">-</b><span class="de-lb">오늘의 숙제</span></div>' +
          '</div>' +
          '<p class="de-note" id="deNote">🌙 마무리해도 기록은 그대로 남아요. 언제든 다시 공부할 수 있어요!</p>' +
          '<div class="de-actions">' +
            '<button class="de-btn send" id="deSendDad" type="button">📤 아빠한테 오늘 기록 보내기</button>' +
            '<button class="de-btn done" id="deComplete" type="button">🌙 오늘 하루 마무리 완료</button>' +
            '<button class="de-btn ghost" id="deContinue" type="button">계속 공부하기</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap.firstChild);

    el.overlay = document.getElementById('dayEndOverlay');
    el.canvas = document.getElementById('deFx');
    el.close = document.getElementById('deClose');
    el.praise = document.getElementById('dePraise');
    el.solved = document.getElementById('deSolved');
    el.tk = document.getElementById('deTk');
    el.tkToday = document.getElementById('deTkToday');
    el.streak = document.getElementById('deStreak');
    el.hw = document.getElementById('deHw');
    el.note = document.getElementById('deNote');
    el.send = document.getElementById('deSendDad');
    el.complete = document.getElementById('deComplete');
    el.continueBtn = document.getElementById('deContinue');

    el.close.addEventListener('click', close);
    el.continueBtn.addEventListener('click', close);
    el.overlay.addEventListener('click', function (e) { if (e.target === el.overlay) close(); });
    el.complete.addEventListener('click', onComplete);
    el.send.addEventListener('click', openExport);
    document.addEventListener('keydown', function (e) {
      if (state.open && (e.key === 'Escape' || e.key === 'Esc')) close();
    });
    window.addEventListener('resize', function () { if (sfx.running) resizeFx(); });
  }

  /* ───────────── 열기 / 닫기 ───────────── */
  var state = { open: false, prevOverflow: '', doneTimer: 0, audioCtx: null };

  function open() {
    build();
    syncDoneClass();
    var st = readStats();
    el.praise.textContent = praiseFor(st);
    el.solved.textContent = st.solved + '문제';
    el.tk.textContent = st.tickets + '장';
    el.tkToday.textContent = '오늘 +' + st.todayTickets + '장';
    el.streak.textContent = st.streak + '일';
    el.hw.textContent = st.hwT ? (st.hwDone ? '완료 🎉' : st.hwN + ' / ' + st.hwT) : '-';

    var done = isDoneToday();
    el.complete.disabled = done;
    el.complete.textContent = done ? '✅ 오늘 일과 완료! ✨' : '🌙 오늘 하루 마무리 완료';
    el.note.textContent = done
      ? '오늘 일과는 마무리했어요. 기록은 그대로 남아 있으니 언제든 다시 공부해도 좋아요!'
      : '🌙 마무리해도 기록은 그대로 남아요. 언제든 다시 공부할 수 있어요!';

    state.prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    el.overlay.hidden = false;
    state.open = true;
    window.requestAnimationFrame(function () { el.overlay.classList.add('de-show'); });
    startFx();
    chime();
    try { el.continueBtn.focus({ preventScroll: true }); } catch (e) {}
  }

  function close() {
    if (!state.open) return;
    state.open = false;
    clearTimeout(state.doneTimer);
    stopFx();
    el.overlay.classList.remove('de-show');
    el.overlay.hidden = true;
    document.body.style.overflow = state.prevOverflow || '';
  }

  function onComplete() {
    if (isDoneToday()) return;
    markDone();
    if (el.complete) {
      el.complete.disabled = true;
      el.complete.textContent = '✅ 오늘 일과 완료! ✨';
    }
    if (el.note) el.note.textContent = '✅ 오늘 일과 마무리 완료! 내일 또 만나요, 케빈! 🌙✨';
    try { if (typeof toast === 'function') toast('🌙 오늘 일과 완료! 내일 또 만나요, 케빈! ✨'); } catch (e) {}
    state.doneTimer = setTimeout(close, 850);
  }

  /* 기존 '아빠에게 기록 보내기' 모달(#exportModal)을 그대로 열어 줌 */
  function openExport() {
    close();
    try {
      var ta = document.getElementById('exportCode');
      var m = document.getElementById('exportModal');
      if (ta && m) {
        if (typeof buildExport === 'function') ta.value = buildExport();
        m.classList.add('show');
        return;
      }
    } catch (e) {}
    try { if (typeof toast === 'function') toast('아빠에게 보내기 화면을 열지 못했어요. 여행 일기 탭의 📤 버튼을 눌러 주세요.'); } catch (e) {}
  }

  /* ───────────── 은은한 반짝임 + 작은 불꽃 캔버스 ───────────── */
  var sfx = { ctx: null, raf: 0, running: false, w: 0, h: 0, dpr: 1, stars: [], parts: [], lastBurst: 0 };
  var STAR_COLORS = ['#ffe08a', '#fff3c4', '#ffffff', '#bfd0ff', '#ffd6e7'];

  function resizeFx() {
    var c = el.canvas;
    if (!c) return;
    sfx.dpr = Math.min(2, window.devicePixelRatio || 1);
    sfx.w = c.clientWidth || window.innerWidth;
    sfx.h = c.clientHeight || window.innerHeight;
    c.width = Math.max(1, Math.floor(sfx.w * sfx.dpr));
    c.height = Math.max(1, Math.floor(sfx.h * sfx.dpr));
    sfx.ctx = c.getContext('2d');
    if (sfx.ctx) sfx.ctx.setTransform(sfx.dpr, 0, 0, sfx.dpr, 0, 0);
  }
  function rand(a, b) { return a + Math.random() * (b - a); }

  function initStars() {
    sfx.stars = [];
    var n = Math.max(26, Math.min(64, Math.floor(sfx.w / 20)));
    for (var i = 0; i < n; i++) {
      sfx.stars.push({
        x: rand(0, sfx.w), y: rand(0, sfx.h * 0.86),
        r: rand(0.8, 2.3), ph: rand(0, Math.PI * 2), sp: rand(0.02, 0.06),
        color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)]
      });
    }
  }
  function gentleBurst() {
    /* 카드 뒤에 가리지 않게 화면 가장자리(위 띠·좌우 여백)에서 작게 터뜨림 */
    var zones = [
      { x0: sfx.w * 0.08, x1: sfx.w * 0.92, y0: sfx.h * 0.02, y1: sfx.h * 0.09 },
      { x0: sfx.w * 0.02, x1: sfx.w * 0.20, y0: sfx.h * 0.20, y1: sfx.h * 0.80 },
      { x0: sfx.w * 0.80, x1: sfx.w * 0.98, y0: sfx.h * 0.20, y1: sfx.h * 0.80 }
    ];
    var z = zones[Math.floor(Math.random() * zones.length)];
    var cx = rand(z.x0, z.x1);
    var cy = rand(z.y0, z.y1);
    var n = 20 + Math.floor(Math.random() * 12);
    var col = STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)];
    var col2 = STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)];
    for (var i = 0; i < n; i++) {
      var ang = (Math.PI * 2 * i) / n + rand(-0.1, 0.1);
      var sp = rand(0.8, 2.6);
      sfx.parts.push({
        x: cx, y: cy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        g: 0.018, fr: 0.987, life: rand(44, 74), max: 74, size: rand(1.1, 2.2),
        color: (i % 4 === 0) ? col2 : col
      });
    }
  }
  function frame(now) {
    if (!sfx.running) return;
    var ctx = sfx.ctx;
    if (!ctx) { sfx.running = false; return; }
    ctx.clearRect(0, 0, sfx.w, sfx.h);

    /* 반짝이는 별 */
    for (var i = 0; i < sfx.stars.length; i++) {
      var s = sfx.stars[i];
      s.ph += s.sp;
      var a = 0.35 + 0.6 * Math.abs(Math.sin(s.ph));
      ctx.globalAlpha = a;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      /* 십자 반짝임 */
      ctx.globalAlpha = a * 0.55;
      ctx.fillRect(s.x - s.r * 3.2, s.y - 0.5, s.r * 6.4, 1);
      ctx.fillRect(s.x - 0.5, s.y - s.r * 3.2, 1, s.r * 6.4);
    }

    if (!sfx.lastBurst || now - sfx.lastBurst > 1250) {
      sfx.lastBurst = now;
      gentleBurst();
    }

    ctx.globalCompositeOperation = 'lighter';
    for (var j = sfx.parts.length - 1; j >= 0; j--) {
      var p = sfx.parts[j];
      p.x += p.vx; p.y += p.vy;
      p.vx *= p.fr; p.vy *= p.fr; p.vy += p.g;
      p.life--;
      if (p.life <= 0) { sfx.parts.splice(j, 1); continue; }
      var al = Math.max(0, p.life / p.max);
      ctx.globalAlpha = al;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.6 + al * 0.5) + 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    sfx.raf = window.requestAnimationFrame(frame);
  }
  function startFx() {
    if (sfx.running) return;
    resizeFx();
    sfx.running = true;
    sfx.parts = [];
    sfx.lastBurst = 0;
    initStars();
    gentleBurst();
    sfx.raf = window.requestAnimationFrame(frame);
  }
  function stopFx() {
    sfx.running = false;
    if (sfx.raf) window.cancelAnimationFrame(sfx.raf);
    sfx.raf = 0;
    sfx.parts = [];
    sfx.stars = [];
    if (sfx.ctx) sfx.ctx.clearRect(0, 0, sfx.w, sfx.h);
  }

  /* ───────────── 부드러운 차임 ───────────── */
  function chime() {
    try {
      if (typeof S !== 'undefined' && S && S.sound === false) return;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      state.audioCtx = state.audioCtx || new AC();
      var ac = state.audioCtx;
      if (ac.state === 'suspended') { try { ac.resume(); } catch (e) {} }
      var t0 = ac.currentTime + 0.03;
      var notes = [783.99, 987.77, 1174.66];
      for (var i = 0; i < notes.length; i++) {
        var o = ac.createOscillator();
        var g = ac.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(notes[i], t0 + i * 0.16);
        g.gain.setValueAtTime(0.0001, t0 + i * 0.16);
        g.gain.exponentialRampToValueAtTime(0.055, t0 + i * 0.16 + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.16 + 0.85);
        o.connect(g); g.connect(ac.destination);
        o.start(t0 + i * 0.16);
        o.stop(t0 + i * 0.16 + 0.9);
      }
    } catch (e) {}
  }

  /* ───────────── 초기화 ───────────── */
  function init() {
    syncDoneClass();
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-act="dayend"]') : null;
      if (!t) return;
      e.preventDefault();
      open();
    });
  }

  window.DayEnd = {
    open: open,
    close: close,
    isDoneToday: isDoneToday,
    todayStr: todayStr,
    readStats: readStats,
    praiseFor: praiseFor
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

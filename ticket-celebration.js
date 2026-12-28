/* ═══════════════════════════════════════════════════════════════
   🎟️🚌 버스 티켓 발행 축하 (ticket-celebration.js)
   - 버스 티켓이 "새로" 발행될 때만 호출됨 (index.html addTickets /
     syncRewards, bus/state.js addTickets 의 지급 지점에서 award 호출)
   - 화면 전체 폭죽 + 골든 컨페티, 버스 이동 영상(assets/bus-ticket-celebration.mp4),
     축하 메시지 · 받은 이유 · +N장 · 현재 총 N장 · 케빈 응원 멘트
   - 빠르게 여러 장이 지급되면 하나로 합쳐서(코얼레싱) 한 번만 띄움
   - 페이지 첫 로드/기록 동기화 때는 호출되지 않도록 award 호출부에서 제어
   - 기존 seoul-pass-gift.js(서울 여행권 축하 팝업, z 9000)와 분리된 standalone 스크립트
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__ticketCelebrationInit) return;
  window.__ticketCelebrationInit = true;

  var IS_BUS = /\/bus\/[^/]*$/.test(location.pathname);
  var BASE = IS_BUS ? '../' : '';
  var VIDEO_SRC = BASE + 'assets/bus-ticket-celebration.mp4';
  var PASS_VIDEO_SRC = BASE + 'assets/seoul-travel-pass-celebration.mp4';   /* 🎫 서울 여행권 새로 발급된 순간 */
  var BUS_HREF = IS_BUS ? 'index.html' : 'bus/';
  var CHECK_DELAY = 160;       /* 같은 순간에 여러 지급이 겹치면 합쳐서 한 번에 */
  var FX_COLORS = ['#ffd166', '#ff4d6d', '#38bdf8', '#34d399', '#f472b6', '#fb923c', '#a78bfa', '#ffe066', '#ffffff'];
  var CONF_COLORS = ['#ffd166', '#ffb703', '#ffe066', '#f6c453', '#ff4d6d', '#38bdf8', '#34d399', '#f472b6', '#ffffff'];
  var MESSAGES = [
    '케빈, 대단해요! 티켓이 쏙쏙 쌓이고 있어요! 🚌💨',
    '케빈, 최고예요! 버스가 다음 정거장으로 달려갈 준비를 마쳤어요!',
    '케빈, 멋져요! 오늘의 집중력은 최고급 전기버스급이에요! ⚡🚌',
    '케빈, 축하해요! 20장을 모으면 서울 여행권이 짠! 하고 생겨요! 🎫'
  ];

  var state = {
    open: false,
    shownCount: 0,
    prevOverflow: '',
    msgIdx: 0,
    audioCtx: null
  };
  var pending = null;      /* 합치고 있는 중인 지급 묶음 */
  var flushTimer = 0;

  var el = {};
  var video = null;

  /* ───────────── DOM ───────────── */
  function build() {
    if (el.overlay) return;
    var wrap = document.createElement('div');
    wrap.innerHTML =
      '<div id="ticketCelebrationOverlay" class="tc-overlay" role="dialog" aria-modal="true" aria-labelledby="tcTitle" aria-describedby="tcMsg" hidden>' +
        '<canvas class="tc-fx" id="tcFx" aria-hidden="true"></canvas>' +
        '<div class="tc-card" role="document">' +
          '<button class="tc-close" id="tcClose" type="button" aria-label="축하 닫기">✕</button>' +
          '<div class="tc-head">' +
            '<div class="tc-kicker" id="tcKicker">TICKET GET! · 버스 티켓 발행</div>' +
            '<h2 id="tcTitle">🎟️ 와! 버스 티켓 획득!</h2>' +
            '<div class="tc-reasons" id="tcReasons"></div>' +
          '</div>' +
          '<div class="tc-body">' +
            '<div class="tc-videowrap">' +
              '<video id="tcVideo" class="tc-video" playsinline controls preload="auto" webkit-playsinline="true"></video>' +
              '<div class="tc-tap" id="tcTap" hidden><button type="button" id="tcTapBtn">▶ 🔊 탭해서 소리와 함께 재생!</button></div>' +
            '</div>' +
            '<div class="tc-info">' +
              '<div class="tc-plus">🎟️ +<b id="tcCount">1</b>장</div>' +
              '<div class="tc-total">현재 총 <b id="tcTotal">0</b>장 🎫</div>' +
              '<div class="tc-pass" id="tcPass" hidden>🎉 버스 티켓 20장을 모아 서울 여행권이 생겼어요!</div>' +
              '<p class="tc-msg" id="tcMsg"></p>' +
              '<div class="tc-vctrl">' +
                '<button class="tc-mini" id="tcSoundBtn" type="button" aria-pressed="true">🔊 소리 켜짐</button>' +
                '<button class="tc-mini" id="tcReplayBtn" type="button">🔄 다시 보기</button>' +
              '</div>' +
              '<div class="tc-actions">' +
                '<button class="tc-btn primary" id="tcContinue" type="button">계속 공부하기</button>' +
                '<a class="tc-btn ghost" id="tcBusLink" href="' + BUS_HREF + '">🚌 버스 지도 보러 가기</a>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap.firstChild);

    el.overlay = document.getElementById('ticketCelebrationOverlay');
    el.canvas = document.getElementById('tcFx');
    el.close = document.getElementById('tcClose');
    el.reasons = document.getElementById('tcReasons');
    el.kicker = document.getElementById('tcKicker');
    el.title = document.getElementById('tcTitle');
    el.count = document.getElementById('tcCount');
    el.total = document.getElementById('tcTotal');
    el.pass = document.getElementById('tcPass');
    el.msg = document.getElementById('tcMsg');
    el.tap = document.getElementById('tcTap');
    el.tapBtn = document.getElementById('tcTapBtn');
    el.soundBtn = document.getElementById('tcSoundBtn');
    el.replayBtn = document.getElementById('tcReplayBtn');
    el.continueBtn = document.getElementById('tcContinue');
    el.busLink = document.getElementById('tcBusLink');
    video = document.getElementById('tcVideo');
    video.setAttribute('src', VIDEO_SRC);
    video.muted = false;

    if (IS_BUS) el.busLink.hidden = true;

    el.close.addEventListener('click', close);
    el.continueBtn.addEventListener('click', close);
    el.overlay.addEventListener('click', function (e) { if (e.target === el.overlay) close(); });
    el.soundBtn.addEventListener('click', toggleSound);
    el.replayBtn.addEventListener('click', replay);
    el.tapBtn.addEventListener('click', function () { el.tap.hidden = true; playUnmuted(); });
    video.addEventListener('play', function () { el.tap.hidden = true; });
    video.addEventListener('ended', function () { el.replayBtn.classList.add('on'); });
    video.addEventListener('playing', function () { el.replayBtn.classList.remove('on'); });

    document.addEventListener('keydown', function (e) {
      if (state.open && (e.key === 'Escape' || e.key === 'Esc')) close();
    });
    window.addEventListener('resize', function () { if (fx.running) resizeFx(); });
  }

  /* ───────────── 영상 제어 ───────────── */
  function playUnmuted() {
    if (!video) return;
    var p;
    try {
      if (video.currentTime > 0.05) video.currentTime = 0;
      p = video.play();
    } catch (e) { showTap(); return; }
    if (p && typeof p.then === 'function') {
      p.then(function () { el.tap.hidden = true; }).catch(function () { showTap(); });
    }
  }
  function showTap() {
    el.tap.hidden = false;
  }
  function toggleSound() {
    if (!video) return;
    video.muted = !video.muted;
    updateSoundBtn();
    if (!video.muted && video.paused) playUnmuted();
  }
  function updateSoundBtn() {
    if (!el.soundBtn) return;
    var on = !(video && video.muted);
    el.soundBtn.textContent = on ? '🔊 소리 켜짐' : '🔇 소리 꺼짐';
    el.soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    el.soundBtn.classList.toggle('on', on);
  }
  function replay() {
    if (!video) return;
    try { video.currentTime = 0; } catch (e) {}
    playUnmuted();
  }

  /* ───────────── 폭죽 + 골든 컨페티 캔버스 ───────────── */
  var fx = { ctx: null, raf: 0, running: false, w: 0, h: 0, dpr: 1, parts: [], conf: [], lastBurst: 0 };

  function resizeFx() {
    var c = el.canvas;
    if (!c) return;
    fx.dpr = Math.min(2, window.devicePixelRatio || 1);
    fx.w = c.clientWidth || window.innerWidth;
    fx.h = c.clientHeight || window.innerHeight;
    c.width = Math.max(1, Math.floor(fx.w * fx.dpr));
    c.height = Math.max(1, Math.floor(fx.h * fx.dpr));
    fx.ctx = c.getContext('2d');
    if (fx.ctx) fx.ctx.setTransform(fx.dpr, 0, 0, fx.dpr, 0, 0);
  }

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function burstZone() {
    /* 카드 뒤에 가리지 않게 화면 가장자리 띠에서 터뜨림 (위·아래 띠, 넓은 화면은 좌우도) */
    var w = fx.w, h = fx.h;
    var zones = [
      { x0: w * 0.08, x1: w * 0.92, y0: h * 0.03, y1: h * 0.16 },
      { x0: w * 0.08, x1: w * 0.92, y0: h * 0.86, y1: h * 0.95 }
    ];
    if (w >= 1380) {
      zones.push({ x0: w * 0.03, x1: w * 0.20, y0: h * 0.25, y1: h * 0.75 });
      zones.push({ x0: w * 0.80, x1: w * 0.97, y0: h * 0.25, y1: h * 0.75 });
    }
    var z = pick(zones);
    return { x: rand(z.x0, z.x1), y: rand(z.y0, z.y1) };
  }

  function spawnBurst(cx, cy, scale) {
    var k = Math.max(0.55, Math.min(1.5, Math.min(fx.w, fx.h) / 680));
    var n = Math.floor(rand(46, 68) * (scale || 1));
    var color = pick(FX_COLORS);
    var color2 = pick(FX_COLORS);
    if (cx == null || cy == null) { var p0 = burstZone(); cx = p0.x; cy = p0.y; }
    for (var i = 0; i < n; i++) {
      var ang = (Math.PI * 2 * i) / n + rand(-0.08, 0.08);
      var sp = rand(1.6, 6.2) * k;
      fx.parts.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        g: rand(0.035, 0.07) * k,
        fr: 0.985,
        life: rand(38, 70),
        max: 70,
        size: rand(1.6, 3.4) * k,
        color: (i % 3 === 0) ? color2 : color
      });
    }
  }

  function initConfetti() {
    fx.conf = [];
    var n = Math.max(24, Math.min(72, Math.floor(fx.w / 13)));
    for (var i = 0; i < n; i++) {
      fx.conf.push({
        x: rand(0, fx.w),
        y: rand(-fx.h, fx.h * 0.25),
        w: rand(5, 10),
        h: rand(8, 15),
        vx: rand(-0.5, 0.5),
        vy: rand(1.1, 3.0),
        rot: rand(0, Math.PI * 2),
        vr: rand(-0.12, 0.12),
        sway: rand(0.4, 1.4),
        ph: rand(0, Math.PI * 2),
        color: pick(CONF_COLORS),
        a: rand(0.75, 1)
      });
    }
  }

  function frame(now) {
    if (!fx.running) return;
    var ctx = fx.ctx;
    if (!ctx) { fx.running = false; return; }
    var w = fx.w, h = fx.h;
    ctx.clearRect(0, 0, w, h);

    /* 폭죽 발사 */
    if (!fx.lastBurst || now - fx.lastBurst > 360) {
      fx.lastBurst = now;
      spawnBurst();
      if (Math.random() < 0.35) spawnBurst();
    }

    /* 폭죽 입자 */
    ctx.globalCompositeOperation = 'lighter';
    for (var i = fx.parts.length - 1; i >= 0; i--) {
      var p = fx.parts[i];
      p.x += p.vx; p.y += p.vy;
      p.vx *= p.fr; p.vy *= p.fr; p.vy += p.g;
      p.life--;
      if (p.life <= 0) { fx.parts.splice(i, 1); continue; }
      var a = Math.max(0, p.life / p.max);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.55 + a * 0.55) + 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = a * 0.9;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    /* 골든 컨페티 */
    for (var j = 0; j < fx.conf.length; j++) {
      var c = fx.conf[j];
      c.ph += 0.045;
      c.x += c.vx + Math.sin(c.ph) * c.sway;
      c.y += c.vy;
      c.rot += c.vr;
      if (c.y > h + 24) { c.y = -20; c.x = rand(0, w); }
      if (c.x < -24) c.x = w + 20; else if (c.x > w + 24) c.x = -20;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.globalAlpha = c.a;
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    fx.raf = window.requestAnimationFrame(frame);
  }

  function startFx() {
    if (fx.running) return;
    resizeFx();
    fx.running = true;
    fx.parts = [];
    fx.lastBurst = 0;
    initConfetti();
    /* 시작하자마자 터지는 폭죽 3발 — 카드 바깥 가장자리에서 */
    var z0 = burstZone(); spawnBurst(z0.x, z0.y);
    var z1 = burstZone(); spawnBurst(z1.x, z1.y);
    var z2 = burstZone(); spawnBurst(z2.x, z2.y);
    fx.raf = window.requestAnimationFrame(frame);
  }
  function stopFx() {
    fx.running = false;
    if (fx.raf) window.cancelAnimationFrame(fx.raf);
    fx.raf = 0;
    fx.parts = [];
    fx.conf = [];
    if (fx.ctx) fx.ctx.clearRect(0, 0, fx.w, fx.h);
  }

  /* ───────────── 작은 팡파레 (Web Audio) ───────────── */
  function chime() {
    try {
      if (typeof S !== 'undefined' && S && S.sound === false) return;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      state.audioCtx = state.audioCtx || new AC();
      var ac = state.audioCtx;
      if (ac.state === 'suspended') { try { ac.resume(); } catch (e) {} }
      var t0 = ac.currentTime + 0.02;
      var notes = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < notes.length; i++) {
        var o = ac.createOscillator();
        var g = ac.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(notes[i], t0 + i * 0.1);
        g.gain.setValueAtTime(0.0001, t0 + i * 0.1);
        g.gain.exponentialRampToValueAtTime(0.085, t0 + i * 0.1 + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.1 + 0.34);
        o.connect(g); g.connect(ac.destination);
        o.start(t0 + i * 0.1);
        o.stop(t0 + i * 0.1 + 0.36);
      }
    } catch (e) {}
  }

  /* ───────────── 메시지·표시 ───────────── */
  function normReason(r) {
    var s = String(r == null ? '' : r).trim().replace(/[\s!.。！]+$/, '');
    if (!s) s = '첫 시도 정답';
    return s + '!';
  }
  function iconFor(r) {
    if (/연속/.test(r)) return '🔥';
    if (/단원/.test(r)) return '🏆';
    if (/영단어/.test(r)) return '🔥';
    if (/암기/.test(r)) return '🧠';
    if (/선생님/.test(r)) return '👩‍🏫';
    if (/숙제|도착/.test(r)) return '🏁';
    if (/서울|여행권/.test(r)) return '🎫';
    return '⭐';
  }

  function award(opts) {
    if (!opts || !(Number(opts.count) > 0)) return;
    if (!pending) pending = { count: 0, reasons: [], total: 0, passes: 0 };
    pending.count += Number(opts.count);
    if (typeof opts.total === 'number') pending.total = opts.total;
    pending.passes += Number(opts.gainedPasses) || 0;
    var rs = opts.reasons || (opts.reason ? [opts.reason] : []);
    for (var i = 0; i < rs.length; i++) {
      var n = normReason(rs[i]);
      if (pending.reasons.indexOf(n) < 0) pending.reasons.push(n);
    }
    clearTimeout(flushTimer);
    flushTimer = setTimeout(flush, CHECK_DELAY);
  }

  function flush() {
    flushTimer = 0;
    if (!pending) return;
    if (state.open) return;   /* 열려 있으면 닫힐 때 다시 flush */
    var batch = pending;
    pending = null;
    show(batch);
  }

  function show(batch) {
    build();
    /* 받은 이유 칩 */
    var rhtml = '';
    for (var i = 0; i < batch.reasons.length; i++) {
      rhtml += '<span class="tc-reason">' + iconFor(batch.reasons[i]) + ' ' + escapeHtml(batch.reasons[i]) + '</span>';
    }
    el.reasons.innerHTML = rhtml;
    el.count.textContent = String(batch.count);
    el.total.textContent = String(batch.total);
    var isPass = batch.passes > 0;
    el.pass.hidden = !isPass;
    state.msgIdx = (state.shownCount + batch.count) % MESSAGES.length;
    el.msg.textContent = MESSAGES[state.msgIdx];
    state.shownCount++;

    /* 🎫 서울 여행권이 새로 발급된 순간: 기본 버스 영상 대신 서울 여행권 축하 영상 · 전용 문구 */
    el.overlay.classList.toggle('tc-pass-mode', isPass);
    var nextSrc = isPass ? PASS_VIDEO_SRC : VIDEO_SRC;
    if (video.getAttribute('src') !== nextSrc) {
      video.setAttribute('src', nextSrc);
      try { video.load(); } catch (e) {}
    }
    if (el.kicker) el.kicker.textContent = isPass ? 'SEOUL TRAVEL PASS · 서울 여행권 획득' : 'TICKET GET! · 버스 티켓 발행';
    if (el.title) el.title.textContent = isPass ? '🎫✨ 케빈, 서울 여행권 획득!' : '🎟️ 와! 버스 티켓 획득!';
    if (isPass) el.msg.textContent = '케빈, 축하해요! 버스 티켓 20장을 모아 서울 여행권을 받았어요! 서울로 출발! 🚌💨';

    /* 영상 초기화 + 소리 켜진 자동 재생 시도 (막히면 탭 안내) */
    el.replayBtn.classList.remove('on');
    el.tap.hidden = true;
    video.muted = false;
    updateSoundBtn();
    try { video.currentTime = 0; } catch (e) {}

    state.prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    el.overlay.hidden = false;
    state.open = true;
    /* 다음 프레임에 페이드 인 */
    window.requestAnimationFrame(function () { el.overlay.classList.add('tc-show'); });
    startFx();
    chime();
    playUnmuted();
    try { el.continueBtn.focus({ preventScroll: true }); } catch (e) {}
  }

  function close() {
    if (!state.open) return;
    state.open = false;
    if (video) { try { video.pause(); } catch (e) {} }
    stopFx();
    el.overlay.classList.remove('tc-show');
    el.overlay.hidden = true;
    document.body.style.overflow = state.prevOverflow || '';
    if (pending) { clearTimeout(flushTimer); flushTimer = setTimeout(flush, 140); }
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  window.TicketCelebration = {
    award: award,
    close: close,
    isOpen: function () { return state.open; }
  };
})();

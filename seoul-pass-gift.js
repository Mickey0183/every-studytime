/* ═══════════════════════════════════════════════════════════════
   🎫✨ 서울 여행권 획득 축하 팝업 (seoul-pass-gift.js)
   - 케빈이 버스 티켓 20장을 모아 첫 서울 여행권을 받은 것을 축하!
   - 페이지를 열면 세션당 1회 자동 표시 (?nogift=1 또는 ?nopass=1 로 끌 수 있음)
   - 황금 티켓 「🎫 케빈의 첫 서울 여행권 도착!」을 누르면
     팡파르 + 폭죽과 함께 서울 여행권 축하 영상(16:9)이 소리와 함께 재생
   - 우측 아래 '🎫 서울 여행권 축하' 버튼으로 언제든 다시 열기
   - 기존 기능과 완전히 분리된 standalone 스크립트 (spg-* 클래스)
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__seoulPassGiftInit) return;
  window.__seoulPassGiftInit = true;

  var SESSION_KEY = 'spgSeoulPassGiftSeen_v1';
  var VIDEO_SRC = 'assets/seoul-travel-pass-celebration.mp4';
  var CONFETTI_COLORS = ['#ffd166', '#ffe9ad', '#38bdf8', '#7ac6ff', '#f472b6', '#ff4d6d', '#34d399', '#ffffff', '#fb923c', '#a78bfa'];

  var CAPTIONS = [
    '🎫 케빈, 서울 여행권 획득 축하해! ✨',
    '🚌 버스 티켓 20장을 모은 집중력, 정말 대단해!',
    '🏙️ 경복궁 · 남산타워 · 한강! 서울로 출발! 🚌💨',
    '🌟 케빈의 첫 서울 여행이 시작됐어요!'
  ];

  var state = {
    open: false,
    opening: false,
    captionIdx: 0,
    captionTimer: 0,
    confettiRaf: 0,
    audioCtx: null,
    prevBodyOverflow: '',
    ended: false
  };

  var el = {};

  /* ───────────── 세션 게이트 ───────────── */
  function seenInSession() {
    try { return sessionStorage.getItem(SESSION_KEY) === '1'; } catch (e) { return false; }
  }
  function markSeen() {
    try { sessionStorage.setItem(SESSION_KEY, '1'); } catch (e) {}
  }
  function skipByQuery() {
    return /[?&](?:nogift|nopass)=1\b/.test(location.search);
  }

  /* ───────────── 서울 야경 스카이라인 SVG ───────────── */
  function skylineSVG() {
    var wins = '';
    var blocks = [
      [40, 160, 34, 70], [84, 140, 26, 90], [230, 165, 40, 65], [300, 148, 28, 82],
      [860, 150, 36, 80], [910, 170, 30, 60], [1080, 145, 34, 85], [1130, 168, 42, 62]
    ];
    for (var b = 0; b < blocks.length; b++) {
      var bx = blocks[b][0], by = blocks[b][1], bw = blocks[b][2], bh = blocks[b][3];
      for (var wy = by + 8; wy < by + bh - 6; wy += 12) {
        for (var wx = bx + 5; wx < bx + bw - 4; wx += 10) {
          if (Math.random() < 0.55) wins += '<rect x="' + wx + '" y="' + wy + '" width="4" height="5" rx="1"/>';
        }
      }
    }
    var glide = '';
    for (var g = 0; g < 14; g++) {
      var gy = 238 + (g % 5) * 4;
      var gx = 30 + Math.random() * 1100;
      glide += '<rect x="' + gx.toFixed(0) + '" y="' + gy + '" width="' + (24 + Math.random() * 46).toFixed(0) + '" height="1.6" rx="1"/>';
    }
    return '' +
      '<svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">' +
        '<defs>' +
          '<linearGradient id="spgSkyFar" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#17408f"/><stop offset="1" stop-color="#071540"/>' +
          '</linearGradient>' +
          '<linearGradient id="spgSkyWater" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#1a5fc0" stop-opacity=".55"/><stop offset="1" stop-color="#051131" stop-opacity=".95"/>' +
          '</linearGradient>' +
        '</defs>' +
        /* 먼 능선·빌딩 */
        '<path d="M0 204 L60 184 L120 198 L190 158 L260 190 L330 174 L420 194 L520 180 L600 194 L700 170 L790 190 L880 156 L960 184 L1040 164 L1120 188 L1200 174 L1200 260 L0 260 Z" fill="url(#spgSkyFar)" opacity=".9"/>' +
        /* N 서울타워 (왼쪽) */
        '<g fill="#0a1b4e" stroke="#5aa7ff" stroke-opacity=".35" stroke-width="1">' +
          '<rect x="150" y="150" width="24" height="60"/>' +
          '<rect x="141" y="120" width="42" height="32" rx="7"/>' +
          '<rect x="158" y="58" width="8" height="64"/>' +
          '<polygon points="162,18 157,58 167,58"/>' +
        '</g>' +
        '<rect x="143" y="126" width="38" height="8" rx="3" fill="#5fd0ff" opacity=".85"/>' +
        '<rect x="147" y="141" width="30" height="4" rx="2" fill="#ffd166" opacity=".55"/>' +
        /* 롯데월드타워 (오른쪽) */
        '<path d="M962 210 L979 70 L985 16 L991 70 L1008 210 Z" fill="#0a1b4e" stroke="#5aa7ff" stroke-opacity=".4"/>' +
        '<path d="M985 16 L985 70" stroke="#8fd3ff" stroke-width="2"/>' +
        '<g fill="#ffd166" opacity=".6">' +
          '<rect x="980" y="92" width="3" height="8"/><rect x="987" y="108" width="3" height="8"/>' +
          '<rect x="981" y="132" width="3" height="8"/><rect x="989" y="150" width="3" height="8"/>' +
          '<rect x="977" y="166" width="3" height="8"/><rect x="992" y="182" width="3" height="8"/>' +
        '</g>' +
        /* 경복궁 실루엣 (가운데) */
        '<g>' +
          '<path d="M462 202 Q520 186 560 180 Q600 166 640 180 Q680 186 738 202 L706 206 L494 206 Z" fill="#07153f" stroke="#ffd166" stroke-opacity=".4" stroke-width="1.2"/>' +
          '<path d="M520 180 Q600 160 680 180" fill="none" stroke="#ffd166" stroke-opacity=".55" stroke-width="2"/>' +
          '<rect x="500" y="206" width="200" height="26" fill="#07153f"/>' +
          '<g fill="#0d2a6b">' +
            '<rect x="530" y="212" width="10" height="20"/><rect x="566" y="212" width="10" height="20"/>' +
            '<rect x="602" y="212" width="10" height="20"/><rect x="638" y="212" width="10" height="20"/>' +
            '<rect x="671" y="212" width="10" height="20"/>' +
          '</g>' +
        '</g>' +
        /* 도시 빌딩 */
        '<g fill="#0b1f56">' +
          '<rect x="40" y="160" width="34" height="70"/><rect x="84" y="140" width="26" height="90"/>' +
          '<rect x="230" y="165" width="40" height="65"/><rect x="300" y="148" width="28" height="82"/>' +
          '<rect x="860" y="150" width="36" height="80"/><rect x="910" y="170" width="30" height="60"/>' +
          '<rect x="1080" y="145" width="34" height="85"/><rect x="1130" y="168" width="42" height="62"/>' +
        '</g>' +
        '<g fill="#ffd166" opacity=".55">' + wins + '</g>' +
        /* 한강 다리 + 노란 시티투어버스 */
        '<g fill="none" stroke="#9fd8ff" stroke-opacity=".55" stroke-width="1.4">' +
          '<path d="M0 224 L1200 224"/>' +
          '<path d="M300 224 Q330 198 360 224 M300 224 L360 224"/>' +
          '<path d="M840 224 Q870 198 900 224 M840 224 L900 224"/>' +
          '<path d="M360 224 Q450 208 540 224 M660 224 Q750 208 840 224" stroke-opacity=".35"/>' +
        '</g>' +
        '<g transform="translate(560 196)">' +
          '<rect x="0" y="0" width="56" height="22" rx="6" fill="#ffd166"/>' +
          '<rect x="6" y="4" width="12" height="8" rx="2" fill="#0a1f5c"/>' +
          '<rect x="22" y="4" width="12" height="8" rx="2" fill="#0a1f5c"/>' +
          '<rect x="38" y="4" width="11" height="8" rx="2" fill="#0a1f5c"/>' +
          '<rect x="2" y="15" width="52" height="3" rx="1.5" fill="#f59e0b"/>' +
          '<circle cx="13" cy="23" r="4" fill="#04102e"/><circle cx="43" cy="23" r="4" fill="#04102e"/>' +
        '</g>' +
        /* 한강 물결 */
        '<rect x="0" y="232" width="1200" height="28" fill="url(#spgSkyWater)"/>' +
        '<g fill="#9fd8ff" opacity=".32">' + glide + '</g>' +
      '</svg>';
  }

  /* ───────────── DOM 만들기 ───────────── */
  function build() {
    var starsHTML = '';
    for (var i = 0; i < 46; i++) {
      var size = (1.5 + Math.random() * 3).toFixed(1);
      starsHTML += '<i style="--x:' + (Math.random() * 100).toFixed(1) + 'vw;--y:' + (Math.random() * 66).toFixed(1) +
        'vh;--s:' + size + 'px;--t:' + (2.6 + Math.random() * 4.2).toFixed(1) + 's;--d:' + (-Math.random() * 5).toFixed(1) +
        's;--o:' + (0.55 + Math.random() * 0.45).toFixed(2) + '"></i>';
    }

    var wrap = document.createElement('div');
    wrap.innerHTML =
      '<div id="seoulPassOverlay" class="spg-overlay" role="dialog" aria-modal="true" aria-labelledby="spgTitle" hidden>' +
        '<div class="spg-stars" aria-hidden="true">' + starsHTML + '</div>' +
        '<div class="spg-skyline" aria-hidden="true">' + skylineSVG() + '</div>' +
        '<button class="spg-close" id="spgClose" type="button" aria-label="서울 여행권 축하 닫기">✕</button>' +

        '<div class="spg-stage spg-stage-ticket" id="spgStageTicket">' +
          '<div class="spg-headline">' +
            '<div class="spg-badge">✨ SEOUL TRAVEL PASS ✨</div>' +
            '<h1 id="spgTitle">🎫 <span class="spg-gold">케빈의 첫 서울 여행권</span> 도착!</h1>' +
            '<p class="spg-sub">버스 티켓 20장을 모았어요! <b>황금 티켓을 꾹 눌러</b> 축하 영상을 열어 보세요.</p>' +
          '</div>' +
          '<button class="spg-ticket" id="spgTicket" type="button" aria-label="케빈의 첫 서울 여행권 황금 티켓 — 눌러서 축하 영상 열기">' +
            '<span class="spg-ticket-inner">' +
              '<span class="spg-tk-stub"><span class="spg-tk-ico">🎫</span><small>SEOUL</small></span>' +
              '<span class="spg-tk-main">' +
                '<span class="spg-tk-top">SEOUL TRAVEL PASS</span>' +
                '<span class="spg-tk-title">케빈의 첫 <em>서울 여행권</em></span>' +
                '<span class="spg-tk-sub">🎉 버스 티켓 20장 달성 · 서울로 출발!</span>' +
              '</span>' +
              '<span class="spg-tk-stub2"><span class="spg-globe">🌏</span><small>2026</small></span>' +
            '</span>' +
          '</button>' +
          '<div class="spg-tap-hint">👆 콕! 눌러서 축하 영상 보기</div>' +
        '</div>' +

        '<div class="spg-stage spg-stage-video" id="spgStageVideo" hidden>' +
          '<div class="spg-video-head">' +
            '<div class="spg-video-title">🎫✨ <span class="spg-gold">케빈, 서울 여행권 획득 축하해!</span></div>' +
            '<div class="spg-bubble" id="spgBubble" aria-live="polite"></div>' +
          '</div>' +
          '<div class="spg-player">' +
            '<video id="spgVideo" class="spg-video" src="' + VIDEO_SRC + '" preload="auto" playsinline controls webkit-playsinline="true"></video>' +
            '<div class="spg-tap" id="spgTap" hidden><button type="button" id="spgTapBtn">▶ 🔊 탭해서 소리와 함께 재생!</button></div>' +
          '</div>' +
          '<div class="spg-actions">' +
            '<button class="spg-btn spg-btn-replay" id="spgReplay" type="button">🔄 다시 보기</button>' +
            '<button class="spg-btn spg-btn-boom" id="spgBoom" type="button">🎊 폭죽 한 번 더!</button>' +
            '<button class="spg-btn spg-btn-done" id="spgDone" type="button">✅ 닫고 공부하러 가기</button>' +
          '</div>' +
        '</div>' +

        '<canvas class="spg-confetti" id="spgConfetti" aria-hidden="true"></canvas>' +
        '<div class="spg-flash" id="spgFlash" aria-hidden="true"></div>' +
      '</div>' +
      '<button id="seoulPassFab" class="spg-fab" type="button" aria-label="서울 여행권 축하 다시 보기">' +
        '<span class="spg-fab-ico" aria-hidden="true">🎫</span><span>서울 여행권 축하</span>' +
      '</button>';
    while (wrap.firstChild) document.body.appendChild(wrap.firstChild);

    el.overlay = document.getElementById('seoulPassOverlay');
    el.close = document.getElementById('spgClose');
    el.stageTicket = document.getElementById('spgStageTicket');
    el.stageVideo = document.getElementById('spgStageVideo');
    el.ticket = document.getElementById('spgTicket');
    el.bubble = document.getElementById('spgBubble');
    el.video = document.getElementById('spgVideo');
    el.tap = document.getElementById('spgTap');
    el.tapBtn = document.getElementById('spgTapBtn');
    el.replay = document.getElementById('spgReplay');
    el.boom = document.getElementById('spgBoom');
    el.done = document.getElementById('spgDone');
    el.fab = document.getElementById('seoulPassFab');
    el.canvas = document.getElementById('spgConfetti');
    el.ctx = el.canvas.getContext('2d');

    el.ticket.addEventListener('click', openTicket);
    el.close.addEventListener('click', closeGift);
    el.done.addEventListener('click', closeGift);
    el.replay.addEventListener('click', replayVideo);
    el.boom.addEventListener('click', function () { boom(); });
    el.fab.addEventListener('click', function () { openGift(); });
    el.tapBtn.addEventListener('click', function () { el.tap.hidden = true; playUnmuted(true); });
    el.video.addEventListener('ended', onVideoEnded);
    el.video.addEventListener('playing', function () {
      el.tap.hidden = true;
      state.ended = false;
      el.replay.classList.remove('is-pulse');
    });
    el.video.addEventListener('play', function () {
      state.ended = false;
      el.replay.classList.remove('is-pulse');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.open) closeGift();
    });
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
  }

  /* ───────────── 열기 / 닫기 ───────────── */
  function resetToTicketStage() {
    el.stageTicket.hidden = false;
    el.stageVideo.hidden = true;
    el.tap.hidden = true;
    el.bubble.textContent = CAPTIONS[0];
    el.replay.classList.remove('is-pulse');
    try { el.video.pause(); el.video.currentTime = 0; } catch (e) {}
    el.overlay.classList.remove('spg-opening', 'spg-flash-on');
    void el.overlay.offsetWidth; // 애니메이션 재시작용 리플로우
  }

  function openGift() {
    if (state.open) return;
    state.open = true;
    state.opening = false;
    state.ended = false;
    stopCaptions();
    clearParticles();
    resetToTicketStage();
    state.prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    el.overlay.hidden = false;
    markSeen();
    ensureAudio(); // 사용자 제스처 안에서 오디오 컨텍스트 잠금 해제
  }

  function closeGift() {
    if (!state.open) return;
    state.open = false;
    state.opening = false;
    stopCaptions();
    clearParticles();
    try { el.video.pause(); } catch (e) {}
    el.overlay.hidden = true;
    el.overlay.classList.remove('spg-opening', 'spg-flash-on');
    document.body.style.overflow = state.prevBodyOverflow || '';
  }

  /* ───────────── 1단계: 황금 티켓 터뜨리기 ───────────── */
  function openTicket() {
    if (!state.open || state.opening) return;
    state.opening = true;
    el.overlay.classList.add('spg-opening');
    ensureAudio();
    playFanfare();
    flash();
    setTimeout(function () { confettiBurst('center'); }, 180);
    setTimeout(function () { confettiBurst('sides'); }, 470);
    setTimeout(function () { showVideoStage(); }, 900);
  }

  /* ───────────── 2단계: 서울 여행권 축하 영상 ───────────── */
  function showVideoStage() {
    if (!state.open) return;
    state.opening = false;
    el.stageTicket.hidden = true;
    el.stageVideo.hidden = false;
    el.overlay.classList.remove('spg-opening');
    resizeCanvas();

    el.tap.hidden = true;
    el.replay.classList.remove('is-pulse');
    try {
      el.video.muted = false;
      el.video.volume = 1;
      el.video.currentTime = 0;
    } catch (e) {}
    playUnmuted(false);
    setCaption(0);
    startCaptions();
  }

  function playUnmuted(fromTap) {
    var p;
    try {
      var isEnded = el.video.ended || (el.video.duration && el.video.currentTime >= el.video.duration - 0.1);
      if (!fromTap || isEnded) {
        try { el.video.currentTime = 0; } catch (e) {}
      }
      el.video.muted = false;
      el.video.volume = 1;
      p = el.video.play();
    } catch (e) { el.tap.hidden = false; return; }
    if (p && typeof p.then === 'function') {
      p.then(function () { el.tap.hidden = true; }).catch(function () { el.tap.hidden = false; });
    }
  }

  function replayVideo() {
    ensureAudio();
    playChime();
    state.ended = false;
    el.replay.classList.remove('is-pulse');
    el.tap.hidden = true;
    try {
      el.video.currentTime = 0;
      el.video.muted = false;
      el.video.volume = 1;
      var p = el.video.play();
      if (p && typeof p.catch === 'function') p.catch(function () { el.tap.hidden = false; });
    } catch (e) { el.tap.hidden = false; }
    setCaption(0);
    startCaptions();
    confettiBurst('center');
  }

  function onVideoEnded() {
    state.ended = true;
    stopCaptions();
    setBubble('🎫✨ 신난다! 다시 보려면 「🔄 다시 보기」를 눌러 줘!');
    el.replay.classList.add('is-pulse');
  }

  function boom() {
    ensureAudio();
    playChime();
    flash();
    confettiBurst('center');
    setTimeout(function () { confettiBurst('sides'); }, 150);
  }

  function flash() {
    el.overlay.classList.remove('spg-flash-on');
    void el.overlay.offsetWidth;
    el.overlay.classList.add('spg-flash-on');
    setTimeout(function () { el.overlay.classList.remove('spg-flash-on'); }, 620);
  }

  /* ───────────── 말풍선 캡션 ───────────── */
  function setBubble(text) {
    el.bubble.textContent = text;
    el.bubble.style.animation = 'none';
    void el.bubble.offsetWidth;
    el.bubble.style.animation = '';
  }
  function setCaption(i) {
    state.captionIdx = i % CAPTIONS.length;
    setBubble(CAPTIONS[state.captionIdx]);
  }
  function startCaptions() {
    stopCaptions();
    state.captionTimer = setInterval(function () {
      if (!state.open || state.ended) return;
      setCaption(state.captionIdx + 1);
    }, 2800);
  }
  function stopCaptions() {
    if (state.captionTimer) { clearInterval(state.captionTimer); state.captionTimer = 0; }
  }

  /* ───────────── 폭죽 캔버스 ───────────── */
  var particles = [];
  var cw = 0, ch = 0, dpr = 1;

  function resizeCanvas() {
    if (!el.canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = el.canvas.clientWidth || window.innerWidth;
    ch = el.canvas.clientHeight || window.innerHeight;
    el.canvas.width = Math.max(1, Math.round(cw * dpr));
    el.canvas.height = Math.max(1, Math.round(ch * dpr));
    el.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawn(x, y, count, power, dirUp) {
    for (var i = 0; i < count; i++) {
      var ang = dirUp ? (-Math.PI / 2 + (Math.random() - 0.5) * 1.9) : (Math.random() * Math.PI * 2);
      var sp = power * (0.35 + Math.random() * 0.85);
      var shape = Math.random();
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - (dirUp ? 2.2 : 0),
        w: 5 + Math.random() * 8,
        h: 8 + Math.random() * 12,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.36,
        color: CONFETTI_COLORS[(Math.random() * CONFETTI_COLORS.length) | 0],
        shape: shape < 0.5 ? 'rect' : (shape < 0.72 ? 'ribbon' : (shape < 0.88 ? 'star' : 'circle')),
        life: 130 + Math.random() * 110,
        drag: 0.985 + Math.random() * 0.01,
        grav: 0.16 + Math.random() * 0.1
      });
    }
  }

  function confettiBurst(kind) {
    if (!el.canvas) return;
    if (!cw || !ch) resizeCanvas();
    if (kind === 'center') {
      spawn(cw / 2, ch * 0.58, 180, 17, true);
      spawn(cw / 2, ch * 0.58, 90, 11, false);
    } else {
      spawn(cw * 0.1, ch * 0.72, 95, 15, true);
      spawn(cw * 0.9, ch * 0.72, 95, 15, true);
    }
    if (!state.confettiRaf) state.confettiRaf = requestAnimationFrame(stepConfetti);
  }

  function clearParticles() {
    particles = [];
    if (state.confettiRaf) { cancelAnimationFrame(state.confettiRaf); state.confettiRaf = 0; }
    if (el.ctx) el.ctx.clearRect(0, 0, cw, ch);
  }

  function drawStar(ctx, r) {
    ctx.beginPath();
    for (var i = 0; i < 5; i++) {
      var a1 = (Math.PI * 2 * i) / 5 - Math.PI / 2;
      var a2 = a1 + Math.PI / 5;
      ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
      ctx.lineTo(Math.cos(a2) * r * 0.45, Math.sin(a2) * r * 0.45);
    }
    ctx.closePath();
    ctx.fill();
  }

  function stepConfetti() {
    state.confettiRaf = 0;
    var ctx = el.ctx;
    ctx.clearRect(0, 0, cw, ch);
    var alive = [];
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.vy += p.grav;
      p.vx *= p.drag;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life -= 1;
      if (p.life <= 0 || p.y > ch + 60 || p.x < -80 || p.x > cw + 80) continue;
      alive.push(p);

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.life < 30 ? Math.max(0, p.life / 30) : 1;
      ctx.fillStyle = p.color;
      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.w * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'ribbon') {
        ctx.fillRect(-p.w * 0.2, -p.h * 0.8, p.w * 0.45, p.h * 1.6);
      } else if (p.shape === 'star') {
        drawStar(ctx, p.w * 0.85);
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }
    particles = alive;
    if (particles.length) state.confettiRaf = requestAnimationFrame(stepConfetti);
  }

  /* ───────────── 효과음 (Web Audio, 파일 없음) ───────────── */
  function ensureAudio() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!state.audioCtx) state.audioCtx = new AC();
      if (state.audioCtx.state === 'suspended') state.audioCtx.resume();
      return state.audioCtx;
    } catch (e) { return null; }
  }

  function tone(ctx, t0, freq, delay, dur, gain, type) {
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, t0 + delay);
    g.gain.setValueAtTime(0.0001, t0 + delay);
    g.gain.exponentialRampToValueAtTime(gain, t0 + delay + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t0 + delay);
    o.stop(t0 + delay + dur + 0.03);
  }

  /* 서울로 출발! 축하 팡파르 — 경쾌한 3음 모티프 + 반짝이는 아르페지오 */
  function playFanfare() {
    var ctx = ensureAudio();
    if (!ctx) return;
    try {
      var t0 = ctx.currentTime + 0.03;
      var lead = [
        [523.25, 0.00, 0.16], [523.25, 0.14, 0.16], [523.25, 0.28, 0.16], [659.25, 0.46, 0.30],
        [783.99, 0.78, 0.20], [659.25, 1.00, 0.20], [783.99, 1.20, 0.24], [1046.5, 1.44, 0.52]
      ];
      for (var i = 0; i < lead.length; i++) {
        tone(ctx, t0, lead[i][0], lead[i][1], lead[i][2], 0.15, 'triangle');
        tone(ctx, t0, lead[i][0] / 2, lead[i][1], lead[i][2], 0.06, 'sine'); // 한 옥타브 아래 보강
      }
      var spark = [1567.98, 2093.0, 1567.98, 2637.02, 2093.0, 3135.96];
      for (var j = 0; j < spark.length; j++) {
        tone(ctx, t0, spark[j], 1.46 + j * 0.075, 0.22, 0.055, 'sine');
      }
      var bass = [[261.63, 0.00], [196.0, 0.46], [261.63, 0.78], [392.0, 1.44]];
      for (var k = 0; k < bass.length; k++) {
        tone(ctx, t0, bass[k][0], bass[k][1], 0.36, 0.07, 'sawtooth');
      }
    } catch (e) {}
  }

  function playChime() {
    var ctx = ensureAudio();
    if (!ctx) return;
    try {
      var t0 = ctx.currentTime + 0.02;
      var notes = [659.25, 783.99, 1046.5, 1318.51];
      for (var i = 0; i < notes.length; i++) {
        tone(ctx, t0, notes[i], i * 0.085, 0.32, 0.09, 'triangle');
      }
    } catch (e) {}
  }

  /* ───────────── 시작 ───────────── */
  function init() {
    if (document.getElementById('seoulPassOverlay')) return;
    if (!document.body) return;
    build();
    window.seoulPassGift = {
      open: openGift,
      close: closeGift,
      openTicket: openTicket,
      boom: boom,
      replay: replayVideo
    };
    if (skipByQuery()) return;
    if (!seenInSession()) {
      setTimeout(function () {
        if (!state.open) openGift();
      }, 550);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

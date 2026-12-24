/* ═══════════════════════════════════════════════════════════════
   🎁🚌 산타 버스 크리스마스 초대형 선물 (christmas-gift.js)
   - 페이지를 열면 화면을 꽉 채우는 거대한 선물 상자가 뿅!
   - 상자를 콕 누르면 뚜껑이 날아가고 폭죽 + 산타 버스 영상이 재생
   - 우측 아래 '🎁 산타 버스 선물' 버튼으로 언제든 다시 열기
   - 세션당 한 번 자동 표시 (?nogift=1 로 끌 수 있음)
   - 기존 기능과 완전히 분리된 standalone 스크립트
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__xmasGiftBusInit) return;
  window.__xmasGiftBusInit = true;

  var SESSION_KEY = 'xgXmasSantaBusSeen_v1';
  var VIDEO_SRC = 'assets/christmas-santa-bus-2026.mp4';
  var CONFETTI_COLORS = ['#ffd166', '#ff4d6d', '#38bdf8', '#34d399', '#f472b6', '#ffffff', '#fb923c', '#a78bfa', '#ffe066'];
  var BULB_COLORS = ['#ff4d6d', '#ffd166', '#38bdf8', '#34d399', '#f472b6', '#fb923c', '#a78bfa', '#fff3b0'];
  var EMOJIS = ['🎉', '✨', '🎄', '🦌', '🔔'];

  var CAPTIONS = [
    '🎅 산타: 얘들아, 버스 문 닫아라! 출발 빵빵!! 🚌💨',
    '🚌 산타 버스: 선물 3톤 실었더니 덜컹덜컹… 조심조심!',
    '🐧 펭귄 기사: 다음 정거장은 「케빈의 방」입니다! 빵빵!',
    '🦌 순록: 루돌프는 오늘 버스 기사로 취직했어요 ㅋㅋㅋ',
    '🎁 선물 상자: 나 지금 터질 것 같아요… 빨리 받아 가세요!',
    '🍪 산타: 쿠키 500개 먹고 왔더니 버스가 무거워요 ㅠㅠ',
    '🔔 빵빵! 산타 버스는 공부 잘하는 집 앞에 정차합니다!'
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

  /* ───────────── 세션/날짜 게이트 ───────────── */
  function inSeason() {
    var now = new Date();
    var m = now.getMonth(); // 0 = 1월
    var d = now.getDate();
    return (m === 11 && d >= 20) || (m === 0 && d <= 3); // 12/20 ~ 1/3
  }
  function seenInSession() {
    try { return sessionStorage.getItem(SESSION_KEY) === '1'; } catch (e) { return false; }
  }
  function markSeen() {
    try { sessionStorage.setItem(SESSION_KEY, '1'); } catch (e) {}
  }
  function skipByQuery() {
    return /[?&]nogift=1\b/.test(location.search);
  }

  /* ───────────── DOM 만들기 ───────────── */
  function build() {
    var snowHTML = '';
    for (var i = 0; i < 34; i++) {
      var size = (3 + Math.random() * 7).toFixed(1);
      snowHTML += '<i style="--x:' + (Math.random() * 100).toFixed(1) + 'vw;--s:' + size + 'px;--t:' +
        (6 + Math.random() * 9).toFixed(1) + 's;--d:' + (-Math.random() * 14).toFixed(1) + 's;--o:' +
        (0.45 + Math.random() * 0.5).toFixed(2) + '"></i>';
    }
    var lightsHTML = '';
    for (var j = 0; j < 24; j++) {
      lightsHTML += '<i style="--c:' + BULB_COLORS[j % BULB_COLORS.length] + ';--d:' +
        (Math.random() * 1.1).toFixed(2) + 's"></i>';
    }
    var emojiHTML = '';
    for (var k = 0; k < EMOJIS.length; k++) emojiHTML += '<span>' + EMOJIS[k] + '</span>';

    var wrap = document.createElement('div');
    wrap.innerHTML =
      '<div id="xmasGiftOverlay" class="xg-overlay" role="dialog" aria-modal="true" aria-labelledby="xgTitle" hidden>' +
        '<div class="xg-lights" aria-hidden="true">' + lightsHTML + '</div>' +
        '<div class="xg-snow" aria-hidden="true">' + snowHTML + '</div>' +
        '<button class="xg-close" id="xgClose" type="button" aria-label="선물 닫기">✕</button>' +

        '<div class="xg-stage xg-stage-gift" id="xgStageGift">' +
          '<div class="xg-headline">' +
            '<div class="xg-badge">🚨 긴급 배송 🚨</div>' +
            '<h1 id="xgTitle">🎁 긴급 배송!<br>초대형 크리스마스 선물 도착!</h1>' +
            '<p class="xg-sub">산타가 버스 타고 땀 흘리며 가져왔어요… <b>꾹 눌러서 터뜨려 보세요!</b> (빵빵!)</p>' +
          '</div>' +
          '<button class="xg-gift" id="xgBox" type="button" aria-label="거대한 크리스마스 선물 상자 열기">' +
            '<span class="xg-glow" aria-hidden="true"></span>' +
            '<span class="xg-box-body">' +
              '<span class="xg-box-sticker"><b>🎅🚌</b>산타 버스<br>탑승 완료!</span>' +
            '</span>' +
            '<span class="xg-box-lid" id="xgLid" aria-hidden="true">' +
              '<span class="xg-bow">🎀</span>' +
            '</span>' +
            '<span class="xg-burst-emojis" aria-hidden="true">' + emojiHTML + '</span>' +
          '</button>' +
          '<div class="xg-tap-hint">👆 콕! 눌러서 열어 보세요!</div>' +
        '</div>' +

        '<div class="xg-stage xg-stage-video" id="xgStageVideo" hidden>' +
          '<div class="xg-video-head">' +
            '<div class="xg-video-title">🚌🎅 빵빵! 산타 버스가 출발합니다!</div>' +
            '<div class="xg-bubble" id="xgBubble" aria-live="polite"></div>' +
          '</div>' +
          '<div class="xg-player">' +
            '<video id="xgVideo" src="' + VIDEO_SRC + '" preload="auto" playsinline controls></video>' +
          '</div>' +
          '<div class="xg-actions">' +
            '<button class="xg-btn xg-btn-replay" id="xgReplay" type="button">🔄 빵빵! 다시 보기</button>' +
            '<button class="xg-btn xg-btn-boom" id="xgBoom" type="button">🎊 폭죽 한 번 더!</button>' +
            '<button class="xg-btn xg-btn-done" id="xgDone" type="button">✅ 선물 받고 공부하러 가기</button>' +
          '</div>' +
        '</div>' +

        '<canvas class="xg-confetti" id="xgConfetti" aria-hidden="true"></canvas>' +
        '<div class="xg-flash" id="xgFlash" aria-hidden="true"></div>' +
      '</div>' +
      '<button id="xmasGiftFab" class="xg-fab" type="button" aria-label="산타 버스 선물 다시 보기">' +
        '<span class="xg-fab-ico" aria-hidden="true">🎁</span><span>산타 버스 선물</span>' +
      '</button>';
    while (wrap.firstChild) document.body.appendChild(wrap.firstChild);

    el.overlay = document.getElementById('xmasGiftOverlay');
    el.close = document.getElementById('xgClose');
    el.stageGift = document.getElementById('xgStageGift');
    el.stageVideo = document.getElementById('xgStageVideo');
    el.box = document.getElementById('xgBox');
    el.bubble = document.getElementById('xgBubble');
    el.video = document.getElementById('xgVideo');
    el.replay = document.getElementById('xgReplay');
    el.boom = document.getElementById('xgBoom');
    el.done = document.getElementById('xgDone');
    el.fab = document.getElementById('xmasGiftFab');
    el.canvas = document.getElementById('xgConfetti');
    el.ctx = el.canvas.getContext('2d');

    el.box.addEventListener('click', openBox);
    el.close.addEventListener('click', closeGift);
    el.done.addEventListener('click', closeGift);
    el.replay.addEventListener('click', replayVideo);
    el.boom.addEventListener('click', function () { boom(); });
    el.fab.addEventListener('click', function () { openGift(); });
    el.video.addEventListener('ended', onVideoEnded);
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
  function resetToGiftStage() {
    el.stageGift.hidden = false;
    el.stageVideo.hidden = true;
    el.bubble.textContent = CAPTIONS[0];
    el.replay.classList.remove('is-pulse');
    try { el.video.pause(); el.video.currentTime = 0; } catch (e) {}
    el.overlay.classList.remove('xg-opening', 'xg-flash-on', 'xg-video-mode');
    // 애니메이션 재시작용 리플로우
    void el.overlay.offsetWidth;
  }

  function openGift() {
    if (state.open) return;
    state.open = true;
    state.opening = false;
    state.ended = false;
    stopCaptions();
    clearParticles();
    resetToGiftStage();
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
    el.overlay.classList.remove('xg-opening', 'xg-flash-on', 'xg-video-mode');
    document.body.style.overflow = state.prevBodyOverflow || '';
  }

  /* ───────────── 1단계: 상자 터뜨리기 ───────────── */
  function openBox() {
    if (!state.open || state.opening) return;
    state.opening = true;
    el.overlay.classList.add('xg-opening');
    ensureAudio();
    playHonk();
    playFanfare();
    flash();
    setTimeout(function () { confettiBurst('center'); }, 240);
    setTimeout(function () { confettiBurst('sides'); }, 520);
    setTimeout(function () { showVideoStage(); }, 980);
  }

  /* ───────────── 2단계: 산타 버스 영상 ───────────── */
  function showVideoStage() {
    if (!state.open) return;
    state.opening = false;
    el.stageGift.hidden = true;
    el.stageVideo.hidden = false;
    el.overlay.classList.remove('xg-opening');
    el.overlay.classList.add('xg-video-mode');
    resizeCanvas();

    try {
      el.video.muted = false;
      el.video.volume = 1;
      el.video.currentTime = 0;
    } catch (e) {}
    var p = el.video.play();
    if (p && typeof p.catch === 'function') {
      p.catch(function () {
        // 자동 재생이 막히면 음소거로라도 바로 재생
        try {
          el.video.muted = true;
          el.video.play();
        } catch (e2) {}
      });
    }
    setCaption(0);
    startCaptions();
  }

  function replayVideo() {
    ensureAudio();
    playHonk();
    state.ended = false;
    el.replay.classList.remove('is-pulse');
    try {
      el.video.muted = false;
      el.video.currentTime = 0;
      var p = el.video.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
    setCaption(0);
    startCaptions();
    confettiBurst('center');
  }

  function onVideoEnded() {
    state.ended = true;
    stopCaptions();
    setBubble('🚌💨 끼이이익… 산타 버스 도착! 또 보려면 「빵빵! 다시 보기」를 눌러 줘!');
    el.replay.classList.add('is-pulse');
  }

  function boom() {
    ensureAudio();
    playHonk();
    flash();
    confettiBurst('center');
    setTimeout(function () { confettiBurst('sides'); }, 160);
  }

  function flash() {
    el.overlay.classList.remove('xg-flash-on');
    void el.overlay.offsetWidth;
    el.overlay.classList.add('xg-flash-on');
    setTimeout(function () { el.overlay.classList.remove('xg-flash-on'); }, 600);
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
    }, 2600);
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
        shape: shape < 0.55 ? 'rect' : (shape < 0.8 ? 'ribbon' : 'circle'),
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
      spawn(cw / 2, ch * 0.6, 170, 17, true);
      spawn(cw / 2, ch * 0.6, 80, 11, false);
    } else {
      spawn(cw * 0.1, ch * 0.72, 90, 15, true);
      spawn(cw * 0.9, ch * 0.72, 90, 15, true);
    }
    if (!state.confettiRaf) state.confettiRaf = requestAnimationFrame(stepConfetti);
  }

  function clearParticles() {
    particles = [];
    if (state.confettiRaf) { cancelAnimationFrame(state.confettiRaf); state.confettiRaf = 0; }
    if (el.ctx) el.ctx.clearRect(0, 0, cw, ch);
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

  function honkAt(ctx, t, base) {
    [1, 1.26].forEach(function (mult) {
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(base * mult, t);
      o.frequency.setValueAtTime(base * mult * 0.94, t + 0.15);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.11, t + 0.015);
      g.gain.setValueAtTime(0.11, t + 0.13);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.23);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.25);
    });
  }

  function playHonk() {
    var ctx = ensureAudio();
    if (!ctx) return;
    try {
      var t = ctx.currentTime + 0.01;
      honkAt(ctx, t, 392);
      honkAt(ctx, t + 0.27, 392); // 빵! 빵!
    } catch (e) {}
  }

  function playFanfare() {
    var ctx = ensureAudio();
    if (!ctx) return;
    try {
      var notes = [
        [659.25, 0], [659.25, 0.16], [659.25, 0.32], [783.99, 0.52],
        [523.25, 0.74], [587.33, 0.92], [659.25, 1.10], [587.33, 1.38],
        [783.99, 1.56], [1046.5, 1.86]
      ];
      var t0 = ctx.currentTime + 0.04;
      notes.forEach(function (n) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(n[0], t0 + n[1]);
        g.gain.setValueAtTime(0.0001, t0 + n[1]);
        g.gain.exponentialRampToValueAtTime(0.15, t0 + n[1] + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + 0.32);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t0 + n[1]);
        o.stop(t0 + n[1] + 0.36);
      });
    } catch (e) {}
  }

  /* ───────────── 시작 ───────────── */
  function init() {
    if (document.getElementById('xmasGiftOverlay')) return;
    if (!document.body) return;
    build();
    // 작동 확인용 핸들 (테스트/디버그용)
    window.xmasGiftBus = {
      open: openGift,
      close: closeGift,
      openBox: openBox,
      boom: boom
    };
    if (skipByQuery()) return;
    if (!seenInSession() && inSeason()) {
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

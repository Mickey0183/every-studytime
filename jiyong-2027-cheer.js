/* ═══════════════════════════════════════════════════════════════
   🎬✨ 2027 지용이 응원 영상 (jiyong-2027-cheer.js)
   - 학습 홈 맨 위 작은 배너 + "2027년 지용이 응원 영상" 모달 (16:9 · 15초 · 소리 있음)
   - 페이지를 열면 세션당 1회 자동으로 뜸 (?nocheer=1 로 끌 수 있음)
   - 버튼: 🔄 다시 보기 · 🔊 소리 켜기/끄기 · 🌙 오늘 그만 보기 · 닫기
   - 음소거 자동재생 정책 대응: 소리 켜서 재생 시도 → 막히면 음소거 자동재생 +
     "🔊 소리 켜고 처음부터 보기" 안내 버튼 표시
   - localStorage 키
       jyc2027CheerHideDate_v1  : '오늘 그만 보기'를 누른 날짜(YYYY-MM-DD) → 그날은 자동으로 안 뜸
       jyc2027CheerSound_v1     : 'on' | 'off' (소리 설정)
     sessionStorage 키
       jyc2027CheerSessionSeen_v1 : 이 탭 세션에서 이미 자동 표시함
   - 기존 기능과 완전히 분리된 standalone 스크립트 (jyc-* 클래스)
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__jyc2027CheerInit) return;
  window.__jyc2027CheerInit = true;

  var VIDEO_SRC = 'assets/jiyong-2027-cheer.mp4';
  var POSTER_SRC = 'assets/jiyong-2027-cheer-poster.jpg';
  var K_SESSION = 'jyc2027CheerSessionSeen_v1';
  var K_HIDE_DATE = 'jyc2027CheerHideDate_v1';
  var K_SOUND = 'jyc2027CheerSound_v1';
  var K_AUTOSEEN = 'jyc2027CheerAutoSeen_v1';

  var state = {
    open: false,
    auto: false,
    showHint: false,
    prevBodyOverflow: '',
    lastFocus: null,
    retry: 0,
    toastTimer: 0
  };
  var el = {};

  /* ───────────── 저장소 도우미 ───────────── */
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }

  function two(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
  }
  function skipByQuery() { return /[?&]nocheer=1\b/.test(location.search); }

  /* ───────────── 학습 홈 상단 작은 배너 ───────────── */
  function homeBanner() {
    return '<button type="button" class="jyc-banner" id="jycHomeBanner" data-jyc="open" aria-label="2027년 지용이 응원 영상 보기">' +
      '<span class="jyc-banner-ic" aria-hidden="true">🎬</span>' +
      '<span class="jyc-banner-tx"><b>2027년 지용이 응원 영상 <em>NEW</em></b>' +
      '<span>지용아, 2027년에도 화이팅! 매일 한 걸음씩 멋지게 자라는 너를 응원해 ✨</span></span>' +
      '<span class="jyc-banner-cta">▶ 영상 보기</span>' +
      '</button>';
  }

  function ensureHomeBanner() {
    if (document.getElementById('jycHomeBanner')) return;
    var hero = document.querySelector('#view > .hero2') || document.querySelector('#view .hero2');
    if (!hero || !hero.parentNode) return;
    var tmp = document.createElement('div');
    tmp.innerHTML = homeBanner();
    if (tmp.firstChild) hero.parentNode.insertBefore(tmp.firstChild, hero);
  }

  /* ───────────── 모달 DOM 만들기 ───────────── */
  function build() {
    var wrap = document.createElement('div');
    wrap.innerHTML =
      '<div id="jycOverlay" class="jyc-overlay" role="dialog" aria-modal="true" aria-labelledby="jycTitle" hidden>' +
        '<div class="jyc-dialog" id="jycDialog" tabindex="-1">' +
          '<div class="jyc-head">' +
            '<span class="jyc-head-ic" aria-hidden="true">🎉</span>' +
            '<div class="jyc-head-tx">' +
              '<b id="jycTitle">2027년 지용이 응원 영상</b>' +
              '<small>지용아, 2027년에도 화이팅! ✨ 매일 한 걸음씩 멋지게 자라는 너를 응원해</small>' +
            '</div>' +
            '<button type="button" class="jyc-x" id="jycX" aria-label="응원 영상 닫기">✕</button>' +
          '</div>' +
          '<div class="jyc-video-wrap">' +
            '<video id="jycVideo" class="jyc-video" src="' + VIDEO_SRC + '" poster="' + POSTER_SRC + '" preload="metadata" playsinline controls webkit-playsinline="true"></video>' +
            '<button type="button" class="jyc-soundhint" id="jycSoundHint" hidden><span>🔊 소리 켜고 처음부터 보기</span></button>' +
          '</div>' +
          '<div class="jyc-actions">' +
            '<button type="button" class="jyc-btn primary grow" id="jycReplay">🔄 다시 보기</button>' +
            '<button type="button" class="jyc-btn" id="jycSound" aria-pressed="true">🔇 소리 끄기</button>' +
            '<button type="button" class="jyc-btn" id="jycToday">🌙 오늘 그만 보기</button>' +
            '<button type="button" class="jyc-btn" id="jycClose">닫기</button>' +
          '</div>' +
          '<div class="jyc-note">💡 「오늘 그만 보기」를 누르면 오늘 하루는 자동으로 뜨지 않아요. 학습 홈 맨 위의 「2027년 지용이 응원 영상」 배너로 언제든 다시 볼 수 있어요.</div>' +
        '</div>' +
      '</div>' +
      '<div class="jyc-toast" id="jycToast" role="status" aria-live="polite"></div>';
    while (wrap.firstChild) document.body.appendChild(wrap.firstChild);

    el.overlay = document.getElementById('jycOverlay');
    el.dialog = document.getElementById('jycDialog');
    el.x = document.getElementById('jycX');
    el.video = document.getElementById('jycVideo');
    el.hint = document.getElementById('jycSoundHint');
    el.replay = document.getElementById('jycReplay');
    el.sound = document.getElementById('jycSound');
    el.today = document.getElementById('jycToday');
    el.close = document.getElementById('jycClose');
    el.toast = document.getElementById('jycToast');

    try { el.video.playsInline = true; el.video.setAttribute('playsinline', ''); } catch (e) {}

    el.x.addEventListener('click', closeModal);
    el.close.addEventListener('click', closeModal);
    el.today.addEventListener('click', hideToday);
    el.replay.addEventListener('click', replayVideo);
    el.sound.addEventListener('click', toggleSound);
    el.hint.addEventListener('click', soundOnRestart);
    el.overlay.addEventListener('click', function (e) { if (e.target === el.overlay) closeModal(); });

    el.video.addEventListener('playing', function () {
      el.replay.classList.remove('is-pulse');
      updateSoundUI();
    });
    el.video.addEventListener('play', function () {
      el.replay.classList.remove('is-pulse');
    });
    el.video.addEventListener('volumechange', updateSoundUI);
    el.video.addEventListener('ended', function () {
      el.replay.classList.add('is-pulse');
      updateSoundUI();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.open) closeModal();
    });
  }

  /* ───────────── 소리 UI ───────────── */
  function isMuted() { return !!(el.video && (el.video.muted || el.video.volume === 0)); }
  function updateSoundUI() {
    if (!el.video) return;
    var muted = isMuted();
    if (el.sound) {
      el.sound.textContent = muted ? '🔊 소리 켜기' : '🔇 소리 끄기';
      el.sound.setAttribute('aria-pressed', muted ? 'false' : 'true');
    }
    if (el.hint) el.hint.hidden = !(state.open && muted && state.showHint);
  }

  function playVideo(fromStart) {
    try {
      if (fromStart) { el.video.currentTime = 0; }
      var p = el.video.play();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (e) {}
  }

  /* 사용자가 직접 연 경우: 소리 켜고 처음부터 재생 */
  function startWithSound(fromStart) {
    try {
      el.video.muted = false;
      if (el.video.volume === 0) el.video.volume = 1;
    } catch (e) {}
    lsSet(K_SOUND, 'on');
    state.showHint = false;
    playVideo(fromStart);
    updateSoundUI();
  }

  /* 자동으로 뜬 경우: 소리 켜서 재생 시도 → 막히면 음소거 자동재생 + 소리 켜기 안내 */
  function startAuto() {
    var prefOff = lsGet(K_SOUND) === 'off';
    try { el.video.currentTime = 0; } catch (e) {}
    if (prefOff) {
      el.video.muted = true;
      state.showHint = true;
      playVideo(false);
      updateSoundUI();
      return;
    }
    el.video.muted = false;
    if (el.video.volume === 0) el.video.volume = 1;
    var p;
    try { p = el.video.play(); } catch (e) { p = null; }
    if (p && typeof p.then === 'function') {
      p.then(function () {
        state.showHint = false;
        updateSoundUI();
      }).catch(function () {
        try { el.video.muted = true; } catch (e) {}
        state.showHint = true;
        playVideo(false);
        updateSoundUI();
      });
    } else {
      state.showHint = true;
      updateSoundUI();
    }
  }

  function toggleSound() {
    if (isMuted()) {
      el.video.muted = false;
      if (el.video.volume === 0) el.video.volume = 1;
      lsSet(K_SOUND, 'on');
      state.showHint = false;
      if (el.video.paused || el.video.ended) playVideo(el.video.ended);
    } else {
      el.video.muted = true;
      lsSet(K_SOUND, 'off');
      state.showHint = false;
    }
    updateSoundUI();
  }

  function soundOnRestart() {
    state.showHint = false;
    startWithSound(true);
  }

  function replayVideo() {
    el.replay.classList.remove('is-pulse');
    state.showHint = false;
    var prefOff = lsGet(K_SOUND) === 'off';
    try {
      el.video.muted = prefOff;
      if (!prefOff && el.video.volume === 0) el.video.volume = 1;
    } catch (e) {}
    playVideo(true);
    updateSoundUI();
  }

  /* ───────────── 열기 / 닫기 ───────────── */
  function openModal(isAuto) {
    if (state.open) return;
    state.open = true;
    state.auto = !!isAuto;
    state.showHint = true;
    el.overlay.hidden = false;
    state.prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ssSet(K_SESSION, '1');
    ssSet(K_AUTOSEEN, '1');
    state.lastFocus = document.activeElement;
    try { el.dialog.focus({ preventScroll: true }); } catch (e) {}
    if (isAuto) startAuto(); else startWithSound(true);
  }

  function closeModal() {
    if (!state.open) return;
    state.open = false;
    try { el.video.pause(); } catch (e) {}
    el.overlay.hidden = true;
    el.hint.hidden = true;
    el.replay.classList.remove('is-pulse');
    document.body.style.overflow = state.prevBodyOverflow || '';
    ssSet(K_SESSION, '1');
    try { if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }

  function hideToday() {
    lsSet(K_HIDE_DATE, todayStr());
    ssSet(K_SESSION, '1');
    closeModal();
    toast('오늘은 응원 영상을 다시 띄우지 않을게요! 홈 맨 위 배너로 언제든 볼 수 있어요 🎬');
  }

  function toast(msg) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { el.toast.classList.remove('show'); }, 3400);
  }

  /* ───────────── 자동 표시 (세션당 1회 · 홈 화면에서) ───────────── */
  function onHome() { return !!document.querySelector('#view .hero2'); }
  function otherPopupOpen() {
    var spg = document.getElementById('seoulPassOverlay');
    if (spg && !spg.hidden) return true;
    return false;
  }
  function autoOpenTick() {
    if (state.open) return;
    if (skipByQuery()) return;
    if (ssGet(K_SESSION) === '1') return;
    if (lsGet(K_HIDE_DATE) === todayStr()) return;
    state.retry++;
    if (state.retry > 150) return;               /* 약 2분까지 기다림 */
    if (!onHome()) { setTimeout(autoOpenTick, 800); return; }
    if (otherPopupOpen()) { setTimeout(autoOpenTick, 700); return; }
    openModal(true);
  }

  /* ───────────── 시작 ───────────── */
  function init() {
    if (document.getElementById('jycOverlay')) return;
    if (!document.body) return;
    build();
    ensureHomeBanner();

    window.JYC2027 = {
      homeBanner: homeBanner,
      open: function () { openModal(false); },
      close: closeModal,
      replay: replayVideo,
      _state: function () { return state; }
    };

    if (!skipByQuery() && ssGet(K_SESSION) !== '1' && lsGet(K_HIDE_DATE) !== todayStr()) {
      setTimeout(autoOpenTick, 1300);
    }
  }

  /* 배너 클릭 · 기타 [data-jyc] 위임 */
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-jyc]') : null;
    if (!t) return;
    var act = t.getAttribute('data-jyc');
    if (act === 'open') {
      e.preventDefault();
      openModal(false);
    }
  });

  /* 화면이 다시 그려질 때(홈 복귀 등) 배너가 없으면 보완 */
  document.addEventListener('click', function () {
    setTimeout(ensureHomeBanner, 0);
  }, true);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

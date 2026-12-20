/* ═══════════════════════════════════════════════════════════════
   Every Studytime · 🎬 전 과목 교육동영상 (수학 · 영어 · 국어 · 사회 · 과학)

   · 데이터: edu-videos-data.js (window.EDU_VIDEOS_DATA) · 스타일: edu-videos.css
   · 진입: 지용이 학습 홈 카드(eduLearnCard) · 학습 서브바 칩(🎬 전 과목 영상)
           → setMode('videos') → index.html의 renderEdu()/renderEduSub() 훅
   · 5과목 필터(전체·수학·영어·국어·사회·과학)로 4~6학년 핵심 개념 영상만 모았어요.
   · 영상은 누를 때만 YouTube(no-cookie) 임베드로 재생하고, 항상 '유튜브에서 보기 ↗' 폴백이 있어요.
   · 본 기록: localStorage 'jiyong.eduvideos.v1' (영상별 봤어요 · 기기 로컬)
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var D = window.EDU_VIDEOS_DATA;
  if (!D) { console.warn('[EV] EDU_VIDEOS_DATA 가 없어요.'); return; }

  var SUBJS = D.subjects || [];
  var VIDEOS = D.videos || [];
  var KEY = 'jiyong.eduvideos.v1';
  var SUBJ_BY = {}, VIDEO_BY = {};
  SUBJS.forEach(function (s) { SUBJ_BY[s.id] = s; });
  VIDEOS.forEach(function (v) { VIDEO_BY[v.id] = v; });

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ───────── 저장 상태 (기기 로컬) ───────── */
  function blankState() { return { v: 1, viewed: {} }; }
  function loadState() {
    var s = blankState();
    try {
      var raw = localStorage.getItem(KEY); if (!raw) return s;
      var d = JSON.parse(raw); if (!d || typeof d !== 'object') return s;
      s.viewed = (d.viewed && typeof d.viewed === 'object') ? d.viewed : {};
    } catch (e) { return s; }
    return s;
  }
  var state = loadState();
  function saveState() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { } }
  function viewedCount() {
    var n = 0; VIDEOS.forEach(function (v) { if (state.viewed[v.id]) n++; }); return n;
  }

  /* ───────── 화면 상태 ───────── */
  var UI = { subj: 'all', openVideo: '' };
  var EV = window.EduVideos = { prevMode: 'learn' };

  function countOf(subj) {
    if (subj === 'all') return VIDEOS.length;
    return VIDEOS.filter(function (v) { return v.subj === subj; }).length;
  }

  /* ═══════════════ 화면 ═══════════════ */
  function cardHtml(v) {
    var sj = SUBJ_BY[v.subj] || { emoji: '🎬', name: v.subj };
    var open = UI.openVideo === v.id;
    var seen = !!state.viewed[v.id];
    var keys = (v.keys || []).map(function (k) {
      return '<span class="ev-key">' + esc(k) + '</span>';
    }).join('');
    var frame = open
      ? '<div class="ev-frame"><iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.id) +
        '?autoplay=1&amp;rel=0" title="' + esc(v.title) + '" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>'
      : '';
    return '<div class="ev-card' + (open ? ' open' : '') + '" id="evV-' + esc(v.id) + '">' +
        '<div class="ev-ctop">' +
          '<span class="ev-subj sj-' + esc(v.subj) + '">' + sj.emoji + ' ' + esc(sj.name) + '</span>' +
          '<span class="ev-topic">' + esc(v.topic || '') + '</span>' +
          (v.dur ? '<span class="ev-dur">⏱ ' + esc(v.dur) + '</span>' : '') +
          (seen ? '<span class="ev-seen">✅ 봤어요</span>' : '') +
        '</div>' +
        '<div class="ev-ctitle"><span class="ev-emoji">' + v.emoji + '</span>' +
          '<div><b>' + esc(v.title) + '</b><span>' + esc(v.channel) + '</span></div></div>' +
        '<p class="ev-why">💡 ' + esc(v.why) + '</p>' +
        '<div class="ev-keys"><span class="ev-klb">핵심 개념 ' + (v.keys || []).length + '</span>' + keys + '</div>' +
        frame +
        '<div class="ev-cacts">' +
          '<button type="button" class="ev-btn primary" data-edu="play" data-id="' + esc(v.id) + '">' +
            (open ? '⏹ 접기' : '▶ 여기서 보기') + '</button>' +
          '<a class="ev-btn ghost" href="https://www.youtube.com/watch?v=' + encodeURIComponent(v.id) +
            '" target="_blank" rel="noopener noreferrer">유튜브에서 보기 ↗</a>' +
        '</div>' +
      '</div>';
  }

  function viewHtml() {
    var cur = UI.subj || 'all';
    var filters = SUBJS.map(function (s) {
      var n = countOf(s.id);
      return '<button type="button" class="ev-filter' + (cur === s.id ? ' on' : '') + '" data-edu="subj" data-s="' + esc(s.id) +
        '" aria-pressed="' + (cur === s.id) + '">' + s.emoji + ' ' + esc(s.name) + ' <em>' + n + '</em></button>';
    }).join('');
    var list = VIDEOS.filter(function (v) { return cur === 'all' || v.subj === cur; });
    var curName = (SUBJ_BY[cur] && SUBJ_BY[cur].name) || '전체';
    var cards = list.map(cardHtml).join('');
    return '<div class="ev-wrap" id="evWrap">' +
        '<section class="ev-hero">' +
          '<div class="ev-eyebrow">EDU VIDEO · 전 과목 교육동영상</div>' +
          '<h1>🎬 전 과목 교육동영상</h1>' +
          '<p>수학 · 영어 · 국어 · 사회 · 과학 4~6학년 핵심 개념을 실제 유튜브 영상으로 골라 봐요. 과목을 고르고, 궁금한 개념을 눌러 바로 시청하세요.</p>' +
          '<div class="ev-hstats"><span>총 <b>' + VIDEOS.length + '</b>개 영상</span><span>5과목</span>' +
            '<span>✅ 봤어요 <b>' + viewedCount() + '</b></span><span>' + esc(curName) + ' <b>' + list.length + '</b>개</span></div>' +
        '</section>' +
        '<div class="ev-filters" role="group" aria-label="과목 선택">' + filters + '</div>' +
        '<div class="sectitle"><h2>' + curName + ' 교육동영상</h2><span>' + list.length + '개 영상 · 눌러서 바로 보기</span></div>' +
        '<div class="ev-list">' + cards + '</div>' +
        '<p class="ev-note">모든 영상은 YouTube 제목·채널을 oEmbed로 직접 확인한 실제 영상이에요. 영상이 보이지 않으면 <b>유튜브에서 보기</b>를 눌러 주세요.</p>' +
      '</div>';
  }

  function subHtml() {
    return '<button class="chip" data-edu="back">← 지용이 학습</button>' +
      '<span class="chip on" style="pointer-events:none">🎬 전 과목 교육동영상</span>' +
      '<div class="grow"></div>' +
      '<span class="chip" style="pointer-events:none">5과목 · ' + VIDEOS.length + '개 영상</span>';
  }

  function afterRender() {
    if (!UI.openVideo) return;
    try {
      var el = document.getElementById('evV-' + UI.openVideo);
      if (el && el.scrollIntoView) setTimeout(function () {
        try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { }
      }, 60);
    } catch (e) { }
  }

  /* ═══════════════ 진입 · 나가기 ═══════════════ */
  function openVideos() {
    var cur = document.body.dataset.mode || 'learn';
    if (cur !== 'videos') EV.prevMode = cur;
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { }
    if (typeof window.setMode === 'function') window.setMode('videos');
  }
  function leaveVideos() {
    if (typeof window.setMode === 'function') window.setMode(EV.prevMode || 'learn');
  }
  function refresh() {
    try {
      if (document.body.dataset.mode === 'videos' && typeof window.renderAll === 'function') window.renderAll();
    } catch (e) { }
  }

  /* ═══════════════ 클릭 동작 ═══════════════ */
  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-edu]') : null;
    if (!t) return;
    var act = t.getAttribute('data-edu');
    if (act === 'open') { ev.preventDefault(); openVideos(); }
    else if (act === 'back') { ev.preventDefault(); UI.openVideo = ''; leaveVideos(); }
    else if (act === 'subj') { ev.preventDefault(); UI.subj = t.getAttribute('data-s') || 'all'; UI.openVideo = ''; refresh(); }
    else if (act === 'play') {
      ev.preventDefault();
      var id = t.getAttribute('data-id');
      if (!id || !VIDEO_BY[id]) return;
      if (UI.openVideo === id) { UI.openVideo = ''; refresh(); return; }
      UI.openVideo = id;
      state.viewed[id] = true; saveState();
      refresh();
    }
  });

  /* ═══════════════ 지용이 학습 홈 카드 · 서브바 훅 ═══════════════ */
  window.eduLearnCard = function () {
    var seen = viewedCount();
    return '<button class="ev-entry" data-edu="open" aria-label="전 과목 교육동영상 열기">' +
      '<span class="ev-entry-ic">🎬</span>' +
      '<span class="ev-entry-tx"><b>전 과목 교육동영상</b>' +
        '<small>수학 · 영어 · 국어 · 사회 · 과학 4~6학년 핵심 개념을 골라 보는 유튜브 영상 ' + VIDEOS.length + '개</small></span>' +
      '<span class="ev-entry-meta">' + (seen ? ('✅ ' + seen + '개 봤어요') : ('5과목 · ' + VIDEOS.length + '개 영상')) +
        '<em>들어가기 →</em></span>' +
      '</button>';
  };

  /* ═══════════════ index.html 훅 ═══════════════ */
  window.eduViewHtml = function () { return viewHtml(); };
  window.eduSubHtml = function () { return subHtml(); };
  window.eduAfterRender = function () { afterRender(); };
  window.eduModeChange = function (m) {
    if (m !== 'videos') UI.openVideo = '';
  };

  /* 모듈 로드 직후: 이미 그려진 '지용이 학습' 홈에 전 과목 교육동영상 카드를 끼워 넣는다 */
  try {
    if (document.body.dataset.mode === 'learn' && typeof window.renderLearn === 'function' &&
      (typeof lv === 'undefined' || (!lv.unit && !lv.review && lv.tab === 'learn'))) {
      window.renderLearn();
    }
  } catch (e) { }
})();

/* Every Studytime · 오늘의 버스 회사 페이지 */
(function () {
  var LIST = window.BUS_COMPANIES || [];
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  var now = new Date();
  var idx = window.BUSCO_INDEX(now);
  var q = (location.search.match(/[?&]c=([^&]+)/) || [])[1];
  var picked = -1;
  if (q) LIST.forEach(function (c, i) { if (c.id === decodeURIComponent(q)) picked = i; });
  var showIdx = picked >= 0 ? picked : Math.max(0, idx);
  var started = idx >= 0;
  var c = LIST[showIdx];

  var MONTH_KO = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];
  function dstr(d) { return MONTH_KO[d.getMonth()] + ' ' + d.getDate() + '일'; }
  function nextDate() {
    var s = window.BUSCO_START.split('-').map(Number);
    var d = new Date(s[0], s[1] - 1, s[2]);
    return d;
  }
  function tomorrowOfToday() {
    if (!started) { var s0 = nextDate(); s0.setDate(s0.getDate() + 1); return s0; }
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    d.setDate(d.getDate() + 1);
    return d;
  }

  /* ── 오늘(또는 고른) 회사 상세 ── */
  function detailHtml(i) {
    var x = LIST[i];
    var photo = x.photo
      ? '<div class="ph"><img src="' + esc(x.photo.file) + '" alt="' + esc(x.photo.alt) + '">' +
        '<span class="credit">사진 ' + esc(x.photo.credit) + ' · ' + esc(x.photo.license) + ' · Wikimedia Commons</span></div>'
      : '<div class="noph" style="flex:1 1 300px;min-height:180px">사진 준비 중이에요</div>';
    var dayLabel = picked >= 0
      ? '회사 소개'
      : (started ? '오늘의 회사 · ' + dstr(now) : '내일의 첫 회사 · ' + dstr(nextDate()));
    return '<section class="card" style="margin-top:16px;padding:18px">' +
      '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">' +
      '<span class="chip2" style="background:#fff8e6;color:#8a5b00">' + esc(dayLabel) + '</span>' +
      '<span class="chip2">' + x.flag + ' ' + esc(x.country) + '</span>' +
      (picked >= 0 ? '<a class="chip2" href="company.html">← 오늘의 회사로</a>' : '') +
      '</div>' +
      '<div class="cocard" style="margin-top:0">' + photo +
      '<div class="tx"><div class="co">' + esc(x.en) + '</div><h3>' + esc(x.name) + '</h3>' +
      '<div class="sub">' + esc(x.tagline) + '</div>' +
      '<p>' + esc(x.short) + '</p>' +
      '<div class="modelrow">' + (x.models || []).map(function (mm) { return '<span class="chip2">' + esc(mm) + '</span>'; }).join('') + '</div>' +
      '</div></div>' +
      '<div class="cofacts">' +
      '  <div class="f"><small>나라</small><b>' + x.flag + ' ' + esc(x.country) + '</b></div>' +
      (x.since ? '  <div class="f"><small>만들어진 해</small><b>' + esc(x.since) + '년</b></div>' : '') +
      '  <div class="f"><small>있는 곳</small><b>' + esc(x.hq) + '</b></div>' +
      '  <div class="f"><small>대표 버스</small><b>' + esc((x.models || [])[0] || '-') + '</b></div>' +
      '</div>' +
      '<p style="margin-top:14px;font-size:14.5px;font-weight:600;color:#42506b;line-height:1.72">' + esc(x.body) + '</p>' +
      '<div class="fact">💡 알고 보면 · ' + esc(x.fact) + '</div>' +
      '</section>';
  }

  function nextHtml() {
    if (picked >= 0) return '';
    var j = (showIdx + 1) % LIST.length;
    var n = LIST[j];
    var d = tomorrowOfToday();
    return '<div class="sectitle"><h2>⏭️ 다음 회사</h2><span>' + dstr(d) + '에 만나요</span></div>' +
      '<a class="cocard2" style="flex-direction:row;align-items:center;gap:12px;padding:10px;max-width:520px" href="company.html?c=' + encodeURIComponent(n.id) + '">' +
      '<div class="im" style="width:108px;flex:0 0 108px;aspect-ratio:4/3;border-radius:12px">' +
      (n.photo ? '<img src="' + esc(n.photo.thumb) + '" alt="' + esc(n.photo.alt) + '" loading="lazy">' : '<div class="noph">🏭</div>') + '</div>' +
      '<div class="bd"><div class="co">' + n.flag + ' ' + esc(n.country) + '</div><b>' + esc(n.name) + '</b><span>' + esc(n.tagline) + '</span></div>' +
      '</a>';
  }

  function gridHtml() {
    return LIST.map(function (x, i) {
      var on = i === showIdx;
      return '<a class="cocard2' + (on ? ' today' : '') + '" href="company.html?c=' + encodeURIComponent(x.id) + '">' +
        '<div class="im">' +
        (x.photo ? '<img src="' + esc(x.photo.thumb) + '" alt="' + esc(x.photo.alt) + '" loading="lazy">' : '<div class="noph">🏭</div>') +
        (on ? '<span class="flag">' + (picked >= 0 ? '보는 중' : (started ? '오늘' : '첫 회사')) + '</span>' : '') +
        '</div>' +
        '<div class="bd"><div class="co">' + x.flag + ' ' + esc(x.country) + '</div><b>' + esc(x.name) + '</b><span>' + esc(x.tagline) + '</span></div></a>';
    }).join('');
  }

  function srcHtml() {
    return LIST.map(function (x) {
      var p = x.photo || {};
      return '<li>' + esc(x.name) + ' — <a href="' + esc(p.page || '#') + '" target="_blank" rel="noopener">' +
        esc((p.file || '').replace(/^photos\//, '')) + '</a> · 사진 ' + esc(p.credit || '') + ' · ' + esc(p.license || '') + '</li>';
    }).join('');
  }

  document.addEventListener('DOMContentLoaded', function () {
    var LK = window.BUSLOCK ? window.BUSLOCK.status() : { locked: false };
    if (LK.locked) {                       /* 오늘 숙제 전에는 회사 사진·설명을 잠가 둡니다 */
      var lb = document.getElementById('lockbox');
      if (lb) lb.innerHTML = window.BUSLOCK.gateHtml('company');
      if ($('#hero')) $('#hero').innerHTML = '';
      if ($('#grid')) $('#grid').innerHTML = '';
      if ($('#srcbox')) $('#srcbox').style.display = 'none';
      Array.prototype.forEach.call(document.querySelectorAll('.sectitle'), function (el) { el.style.display = 'none'; });
      document.title = '🔒 오늘의 버스 회사 · Every Studytime';
      if (window.BUSLOCK.watch) window.BUSLOCK.watch(function () { location.reload(); });
      return;
    }
    if (!LIST.length) { $('#hero').innerHTML = '<div class="card">회사 목록을 불러오지 못했어요.</div>'; return; }
    $('#hero').innerHTML = detailHtml(showIdx) + nextHtml();
    $('#grid').innerHTML = gridHtml();
    $('#srclist').innerHTML = srcHtml();
    document.title = c.name + ' · 오늘의 버스 회사 · Every Studytime';
  });
})();

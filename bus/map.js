/* Every Studytime · 12월 버스 지도 — 지도 위 버스 이동 · 도착 애니메이션 · 진도체크
   ─ 역 이름·순서는 실제 2호선, 위치는 실제 위·경도를 써서 그린 노선 모식도입니다.
   ─ 휴대폰처럼 좁은 화면에서는 지도를 세로로 돌려(북쪽이 왼쪽) 역 사이를 넓게 보여 줍니다. */
(function () {
  var ST = window.BUSSTATE, R = window.BUS_ROUTE, UNITS = window.BUS_UNITS || [];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  var now = new Date(), todayStr = ST.dstr(now);
  var S = ST.readS(), TR = ST.readTR(), HW = ST.readHW();
  var LK = window.BUSLOCK ? window.BUSLOCK.status() : { locked: false, n: 0, total: 5, pct: 0 };
  var stations = R.stations;
  var y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate();
  var monthStart = ST.parseDay(R.month + '-01');
  var inMonth = y === monthStart.getFullYear() && m === monthStart.getMonth() + 1;
  var todayDay = inMonth ? Math.min(Math.max(d, 1), stations.length) : (now < monthStart ? 0 : stations.length);

  /* ── 날짜별 상태 ── */
  function dayOf(n) { var dt = new Date(monthStart); dt.setDate(n); return dt; }
  var states = stations.map(function (s) { return ST.dayState(ST.dstr(dayOf(s.d)), HW, todayStr); });
  var doneCount = states.filter(function (s) { return s.k === 'done'; }).length;
  var todayState = todayDay >= 1 ? states[todayDay - 1] : { k: 'before' };
  var todayStation = todayDay >= 1 ? stations[todayDay - 1] : stations[0];
  var nextStation = todayDay + 1 <= stations.length ? stations[todayDay] : null;

  function toast(msg) {
    var el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(el._t); el._t = setTimeout(function () { el.classList.remove('show'); }, 2800);
  }

  /* ══════════ 지도 기하 ══════════ */
  var svg = $('#map');
  var VBW = 1000, VBH = 640, UPPX = 1, PORTRAIT = false, PAD = 46;
  var kmx = 88.3, kmy = 111.0;           // 위도 37.5°에서의 1° 거리(km)
  var lat0 = 1e9, lat1 = -1e9, lon0 = 1e9, lon1 = -1e9;
  stations.forEach(function (s) { lat0 = Math.min(lat0, s.lat); lat1 = Math.max(lat1, s.lat); lon0 = Math.min(lon0, s.lon); lon1 = Math.max(lon1, s.lon); });
  var Xmax = (lon1 - lon0) * kmx, Ymax = (lat1 - lat0) * kmy;   // km
  var sc = 1, ox = 0, oy = 0;

  function layout() {
    var w = svg.clientWidth || svg.getBoundingClientRect().width || (window.innerWidth - 40);
    PORTRAIT = w < 560;
    VBW = PORTRAIT ? 620 : 1000;
    VBH = PORTRAIT ? 1000 : 640;
    svg.setAttribute('viewBox', '0 0 ' + VBW + ' ' + VBH);
    UPPX = VBW / w;                       // 화면 1px = 몇 unit
    PAD = PORTRAIT ? 54 : 52;
    var innerW = VBW - PAD * 2, innerH = VBH - PAD * 2;
    var bw = PORTRAIT ? Ymax : Xmax, bh = PORTRAIT ? Xmax : Ymax;
    sc = Math.min(innerW / bw, innerH / bh) * 0.94;
    ox = PAD + (innerW - bw * sc) / 2;
    oy = PAD + (innerH - bh * sc) / 2;
  }
  function pr(lat, lon) {
    var X = (lon - lon0) * kmx, Y = (lat1 - lat) * kmy;
    return PORTRAIT ? { x: ox + Y * sc, y: oy + X * sc } : { x: ox + X * sc, y: oy + Y * sc };
  }
  var pts = stations.map(function (s) { return pr(s.lat, s.lon); });

  /* 부드러운 곡선 경로 (Catmull-Rom → 베지어) */
  function smoothPath(p, close) {
    if (p.length < 2) return '';
    var q = p.slice();
    if (close) q = [p[p.length - 1]].concat(p, [p[0]]);
    var d = 'M' + q[0].x.toFixed(1) + ' ' + q[0].y.toFixed(1);
    for (var i = 0; i < q.length - 1; i++) {
      var p0 = q[i - 1] || q[i], p1 = q[i], p2 = q[i + 1], p3 = q[i + 2] || p2;
      var c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
      var c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
      d += ' C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ' ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1);
    }
    return d;
  }
  function lastIdx() {
    var i = 0;
    for (var k = 0; k < stations.length; k++) if (stations[k].d <= Math.max(1, todayDay)) i = k;
    return i;
  }

  /* 배경: 한강 · 남산 · 격자 */
  function bg() {
    var river = smoothPath([
      pr(37.5500, 126.860), pr(37.5410, 126.940), pr(37.5330, 127.010), pr(37.5240, 127.080), pr(37.5170, 127.170)
    ], false);
    var nasan = pr(37.5515, 126.988);
    var g = [];
    for (var i = 1; i < 9; i++) { var xx = VBW * i / 9; g.push('<line x1="' + xx.toFixed(0) + '" y1="0" x2="' + xx.toFixed(0) + '" y2="' + VBH + '"/>'); }
    for (var j = 1; j < 6; j++) { var yy = VBH * j / 6; g.push('<line x1="0" y1="' + yy.toFixed(0) + '" x2="' + VBW + '" y2="' + yy.toFixed(0) + '"/>'); }
    var fs = 12 * UPPX;
    return '<defs>' +
      '<linearGradient id="riverG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe6fb"/><stop offset="1" stop-color="#b7d8f7"/></linearGradient>' +
      '<linearGradient id="lineG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#37b34a"/><stop offset="1" stop-color="#17a06a"/></linearGradient>' +
      '</defs>' +
      '<g stroke="#e3e9f4" stroke-width="1">' + g.join('') + '</g>' +
      '<path d="' + river + '" fill="none" stroke="url(#riverG)" stroke-width="' + (34 * UPPX).toFixed(1) + '" stroke-linecap="round"/>' +
      (function () { var hp = pr(37.5245, 127.075); return '<text x="' + hp.x.toFixed(0) + '" y="' + (hp.y + 3 * UPPX).toFixed(0) + '" text-anchor="middle" font-size="' + (11 * UPPX).toFixed(1) + '" font-weight="800" fill="#5f97cf">한강</text>'; })() +
      '<g opacity="0.95"><path d="M' + (nasan.x - 20 * UPPX).toFixed(0) + ' ' + (nasan.y + 8 * UPPX).toFixed(0) +
      ' l' + (20 * UPPX).toFixed(0) + ' -' + (17 * UPPX).toFixed(0) + ' l' + (20 * UPPX).toFixed(0) + ' ' + (17 * UPPX).toFixed(0) + ' z" fill="#d7e7d2"/>' +
      '<text x="' + nasan.x.toFixed(0) + '" y="' + (nasan.y + 24 * UPPX).toFixed(0) + '" text-anchor="middle" font-size="' + (10.5 * UPPX).toFixed(1) + '" font-weight="800" fill="#7fa077">남산</text></g>' +
      '<text x="' + (PAD - 14) + '" y="' + (26 * UPPX + 6).toFixed(0) + '" font-size="' + (11 * UPPX).toFixed(1) + '" font-weight="900" fill="#9aa8bd">서울 · 2호선 순환 노선도</text>';
  }

  /* 이름표: 겹치지 않는 자리를 찾고, 없으면 이름을 숨긴다 (누르면 아래에 이름이 나옴) */
  var dotBoxes = [], labelBoxes = [];
  function ov(a, b) { return !(a.x2 < b.x1 || a.x1 > b.x2 || a.y2 < b.y1 || a.y1 > b.y2); }
  function placeLabel(p, name, fsUnits) {
    var w = name.length * fsUnits * 0.97 + 3 * UPPX, h = fsUnits * 1.15;
    var dirs = [[0, -1], [0, 1], [1, 0], [-1, 0], [0.7, -0.7], [-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]];
    var rads = [16, 28, 40, 54];
    for (var r = 0; r < rads.length; r++) {
      for (var k = 0; k < dirs.length; k++) {
        var rad = rads[r] * UPPX, dx = dirs[k][0], dy = dirs[k][1];
        var cx = p.x + dx * rad, cy = p.y + dy * rad;
        var anchor = dx > 0.35 ? 'start' : (dx < -0.35 ? 'end' : 'middle');
        var x1 = anchor === 'start' ? cx : (anchor === 'end' ? cx - w : cx - w / 2);
        var box = { x1: x1 - 2, y1: cy - h, x2: x1 + w + 2, y2: cy + h * 0.5 };
        var bad = (box.x1 < 3 || box.x2 > VBW - 3 || box.y1 < 3 || box.y2 > VBH - 3);
        for (var i = 0; i < dotBoxes.length && !bad; i++) if (ov(box, dotBoxes[i])) bad = true;
        for (var j = 0; j < labelBoxes.length && !bad; j++) if (ov(box, labelBoxes[j])) bad = true;
        if (!bad) { labelBoxes.push(box); return { x: cx, y: cy, anchor: anchor }; }
      }
    }
    return null;
  }

  function stationSvg(s, i) {
    var p = pts[i], st = states[i];
    var isToday = todayDay >= 1 && s.d === todayDay;
    var ring, fill, inner;
    if (st.k === 'done') { ring = '#0f9d76'; fill = '#0f9d76'; inner = '#fff'; }
    else if (isToday) { ring = '#5667f2'; fill = '#5667f2'; inner = '#fff'; }
    else if (st.k === 'part') { ring = '#e0a020'; fill = '#f0a500'; inner = '#fff'; }
    else if (st.k === 'pre') { ring = '#dbe2ee'; fill = '#fff'; inner = '#a6b2c6'; }
    else if (st.k === 'future') { ring = '#c2ccdd'; fill = '#fff'; inner = '#8b98ad'; }
    else { ring = '#c9d3e3'; fill = '#fff'; inner = '#7b8aa0'; }
    var r = (isToday ? 9.5 : 7.6) * UPPX;
    var numFs = (isToday ? 10 : 8.8) * UPPX;
    var nameFs = (s.name.length > 6 ? 9.6 : 10.8) * UPPX;
    var pos = placeLabel(p, s.name, nameFs);
    var label = pos ? '<text class="stname" font-size="' + nameFs.toFixed(1) + '" x="' + pos.x.toFixed(1) + '" y="' + (pos.y + nameFs * 0.35).toFixed(1) + '" text-anchor="' + pos.anchor + '"' + (isToday ? ' style="fill:#3346c9;font-weight:900"' : '') + '>' + esc(s.name) + '</text>' : '';
    var pulse = isToday ? '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="#5667f2" opacity="0.18"><animate attributeName="r" values="' + r.toFixed(1) + ';' + (r * 1.8).toFixed(1) + ';' + r.toFixed(1) + '" dur="2.6s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.24;0;0.24" dur="2.6s" repeatCount="indefinite"/></circle>' : '';
    return '<g class="station st-' + st.k + '" data-day="' + s.d + '">' + pulse +
      '<circle class="stdot" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + fill + '" stroke="' + ring + '" stroke-width="' + (2 * UPPX).toFixed(1) + '"/>' +
      (st.k === 'done'
        ? '<text x="' + p.x.toFixed(1) + '" y="' + (p.y + numFs * 0.38).toFixed(1) + '" text-anchor="middle" font-size="' + numFs.toFixed(1) + '" font-weight="900" fill="#fff">✓</text>'
        : '<text x="' + p.x.toFixed(1) + '" y="' + (p.y + numFs * 0.38).toFixed(1) + '" text-anchor="middle" font-size="' + numFs.toFixed(1) + '" font-weight="900" fill="' + inner + '">' + s.d + '</text>') +
      label + '</g>';
  }

  /* 버스 아이콘 (CSS px 기준으로 그린 뒤 화면 배율만큼 확대) */
  function busMarkup(x, yy, angle) {
    var k = UPPX;
    return '<g class="busg" id="busG" transform="translate(' + x.toFixed(1) + ',' + yy.toFixed(1) + ') rotate(' + angle.toFixed(1) + ') scale(' + k.toFixed(3) + ')"><g class="businner">' +
      '<ellipse cx="0" cy="13" rx="17" ry="4" fill="#0e1726" opacity="0.16"/>' +
      '<rect x="-17" y="-10" width="34" height="21" rx="6" fill="#ffd24d" stroke="#e0a500" stroke-width="1.5"/>' +
      '<rect x="-13.5" y="-6.5" width="10.5" height="8" rx="2.2" fill="#eaf4ff"/>' +
      '<rect x="-0.5" y="-6.5" width="10.5" height="8" rx="2.2" fill="#eaf4ff"/>' +
      '<rect x="12.5" y="-2" width="3" height="6" rx="1.4" fill="#fff6dc"/>' +
      '<rect x="-16" y="3.5" width="32" height="3.6" rx="1.8" fill="#5667f2" opacity="0.9"/>' +
      '<circle cx="-8" cy="10.5" r="3.2" fill="#33405c"/><circle cx="8" cy="10.5" r="3.2" fill="#33405c"/>' +
      '<text x="0" y="2.4" text-anchor="middle" font-size="8" font-weight="900" fill="#8a5b00">BUS</text></g></g>';
  }

  function renderMap() {
    layout();
    pts = stations.map(function (s) { return pr(s.lat, s.lon); });
    dotBoxes = []; labelBoxes = [];
    pts.forEach(function (p) { dotBoxes.push({ x1: p.x - 8 * UPPX, y1: p.y - 8 * UPPX, x2: p.x + 8 * UPPX, y2: p.y + 8 * UPPX }); });
    /* 버스가 달리는 자리(어제 역 → 오늘 역)를 미리 비워 둔다 — 이름표가 버스에 가리지 않게 */
    (function () {
      var i = Math.max(1, todayDay) - 1, a = i > 0 ? pts[i - 1] : pts[0], b = pts[i];
      var m = 30 * UPPX;
      labelBoxes.push({
        x1: Math.min(a.x, b.x) - m, y1: Math.min(a.y, b.y) - m,
        x2: Math.max(a.x, b.x) + m, y2: Math.max(a.y, b.y) + m
      });
    })();
    var li = lastIdx();
    svg.innerHTML = '<g>' + bg() + '</g>' +
      '<path id="pTravel" d="' + smoothPath(pts.slice(0, li + 1), false) + '" fill="none" stroke="url(#lineG)" stroke-width="' + (5.5 * UPPX).toFixed(1) + '" stroke-linecap="round" opacity="0.95"/>' +
      '<path id="pRemain" d="' + smoothPath(pts.slice(li), false) + '" fill="none" stroke="#c2ccdd" stroke-width="' + (4.6 * UPPX).toFixed(1) + '" stroke-linecap="round" class="dashline"/>' +
      stations.map(stationSvg).join('') +
      '<g id="busLayer"></g>';
    $$('.station', svg).forEach(function (g) {
      g.addEventListener('click', function () { showStation(+g.dataset.day); });
    });
  }

  /* 경로 위 좌표 */
  var pathEl = null, pathLen = 0;
  function pathPoint(t) {
    if (!pathEl) return { x: pts[0].x, y: pts[0].y, a: 0 };
    var L = pathLen * Math.min(Math.max(t, 0), 1);
    var p = pathEl.getPointAtLength(L), q = pathEl.getPointAtLength(Math.min(L + 2, pathLen));
    var a = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
    if (a > 90 || a < -90) a += 180;
    return { x: p.x, y: p.y, a: a };
  }
  function findT(idx) {
    var p = pts[idx], best = 0, bd = 1e9;
    for (var i = 0; i <= 300; i++) {
      var q = pathEl.getPointAtLength(pathLen * i / 300);
      var dd = (q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y);
      if (dd < bd) { bd = dd; best = i / 300; }
    }
    return best;
  }
  function park(p) {           // 진행 방향 기준 위쪽으로 살짝 비켜 이름표를 가리지 않게
    var rad = p.a * Math.PI / 180, off = 19 * UPPX;
    return { x: p.x + Math.sin(rad) * off, y: p.y - Math.cos(rad) * off, a: p.a };
  }
  function drawBus(x, yy, a, bob) {
    var layer = $('#busLayer'); if (!layer) return;
    var pp = park({ x: x, y: yy, a: a });
    layer.innerHTML = busMarkup(pp.x, pp.y, pp.a);
    var g = $('#busG .businner'); if (g && bob) g.classList.add('bob');
  }
  var raf = null;
  function animateBus(fromT, toT, ms, done) {
    if (raf) cancelAnimationFrame(raf);
    var t0 = performance.now();
    (function step(t) {
      var k = Math.min(1, (t - t0) / ms);
      var e = k < .5 ? 2 * k * k : -1 + (4 - 2 * k) * k;
      var p = pathPoint(fromT + (toT - fromT) * e);
      drawBus(p.x, p.y, p.a, false);
      if (k < 1) raf = requestAnimationFrame(step);
      else { drawBus(p.x, p.y, p.a, true); if (done) done(); }
    })(performance.now());
  }
  function arrivedPop() {
    var layer = $('#busLayer'); if (!layer) return;
    var p = pts[Math.max(0, todayDay - 1)];
    var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.innerHTML = '<text class="arrivepop show" font-size="' + (14 * UPPX).toFixed(1) + '" x="' + p.x.toFixed(1) + '" y="' + (p.y - 20 * UPPX).toFixed(1) + '" text-anchor="middle">도착! 🎉</text>';
    layer.appendChild(g);
  }
  function placeBus(animate) {
    var idx = Math.max(1, todayDay) - 1;
    pathEl = $('#pTravel');
    if (!pathEl) return;
    pathLen = pathEl.getTotalLength();
    var tToday = findT(idx);
    if (!animate) { drawBus(pts[idx].x, pts[idx].y, 0, true); return; }
    if (todayState.k === 'done') {
      var tPrev = idx > 0 ? findT(idx - 1) : 0;
      animateBus(tPrev, tToday, 1500, arrivedPop);
    } else {
      var rec = todayState.rec || {};
      var frac = (rec.total && rec.n) ? Math.min(1, rec.n / rec.total) : 0;
      var tPrev2 = idx > 0 ? findT(idx - 1) : 0;
      animateBus(tPrev2, tPrev2 + (tToday - tPrev2) * Math.max(0.02, frac), 1200, null);
    }
  }

  /* ══════════ 화면 ══════════ */
  var MONTH_KO = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];
  function heroHtml() {
    var t = todayState, tt = todayStation, ns = nextStation;
    if (LK.locked && t.k !== 'done') {
      return '<section class="today">' +
        '<div class="eyebrow">TODAY\'S BUS · ' + (inMonth ? MONTH_KO[m - 1] + ' ' + d + '일' : MONTH_KO[monthStart.getMonth()] + ' 여행') + '</div>' +
        '<h1>오늘 숙제를 마치면 버스가 <b>출발</b>해요 🚌</h1>' +
        '<p>숙제 <b>' + (LK.total - LK.n) + '문제</b>만 더 풀면 버스가 다음 역으로 달려가요!</p>' +
        '<div class="lkbar" style="margin-top:14px;max-width:360px"><i style="width:' + LK.pct + '%;background:linear-gradient(90deg,#ffd58a,#e0a020)"></i></div>' +
        '<div class="row" style="margin-top:14px">' +
        '  <a class="tbtn solid" href="../index.html?today=1">📅 오늘 숙제 하러 가기 (' + LK.n + ' / ' + LK.total + ')</a>' +
        '  <a class="tbtn" href="company.html">🏭 버스 회사</a>' +
        '</div></section>';
    }
    var title, sub, badge;
    if (t.k === 'done') {
      badge = '오늘 숙제 완료 · 버스 도착!';
      title = '버스가 <b>' + esc(tt.name) + '</b> 역에 도착했어요 🎉';
      sub = ns ? '다음 역은 <b>' + esc(ns.name) + '</b>. 내일 숙제를 마치면 한 칸 더 달려요!' : '12월의 마지막 역에 도착했어요! 한 달 여행을 완주했어요 🏁';
    } else if (t.k === 'part') {
      var rec = t.rec || {};
      badge = '이동 중 · ' + (rec.n || 0) + '/' + (rec.total || 5);
      title = '<b>' + esc(tt.name) + '</b> 역으로 가는 중이에요 🚌';
      sub = '숙제 <b>' + ((rec.total || 5) - (rec.n || 0)) + '문제</b>만 더 풀면 버스가 도착해요!';
    } else if (t.k === 'open' || t.k === 'miss') {
      badge = '오늘의 정류장';
      title = '오늘은 <b>12월 ' + tt.d + '일 · ' + esc(tt.name) + '</b> 역';
      sub = '숙제 5문제를 마치면 버스가 이 역에 도착하고 <b>티켓 1장</b>을 더 받아요!';
    } else if (t.k === 'before') {
      badge = '여행 준비';
      title = '12월 1일부터 버스가 출발해요 🚌';
      sub = '첫 정류장은 <b>' + esc(stations[0].name) + '</b> 역이에요.';
    } else {
      badge = '여행 완주';
      title = '12월 버스 여행을 마쳤어요 🏁';
      sub = '한 달 동안 <b>' + doneCount + '일</b> 숙제를 완료했어요!';
    }
    return '<section class="today">' +
      '<div class="eyebrow">' + esc(badge) + ' · ' + (inMonth ? MONTH_KO[m - 1] + ' ' + d + '일' : MONTH_KO[monthStart.getMonth()] + ' 여행') + '</div>' +
      '<h1>' + title + '</h1>' +
      '<p>' + sub + '</p>' +
      '<div class="stats">' +
      '  <div class="st"><b id="tkHero">' + TR.tickets + ' / 20</b><small>🎟️ 버스 티켓</small></div>' +
      '  <div class="st"><b>' + TR.passes.filter(function (p) { return p.status === 'unused'; }).length + '장</b><small>🎫 서울 여행권</small></div>' +
      '  <div class="st"><b>' + doneCount + '일</b><small>✅ 이번 달 도착</small></div>' +
      '</div>' +
      '<div class="row">' +
      '  <a class="tbtn solid" href="../index.html">📅 오늘 숙제 하러 가기</a>' +
      '  <button class="tbtn" id="replay">▶ 버스 다시 달리기</button>' +
      '  <a class="tbtn" href="company.html">🏭 오늘의 버스 회사</a>' +
      '</div></section>';
  }

  function stripHtml() {
    var h = '';
    stations.forEach(function (s, i) {
      var st = states[i], cls = 'daybox';
      if (st.k === 'done') cls += ' done';
      else if (st.k === 'part') cls += ' part';
      else if (todayDay === s.d) cls += ' today';
      else if (st.k === 'future') cls += ' future';
      else if (st.k === 'pre') cls += ' pre';
      else if (st.k === 'miss') cls += ' miss';
      var mark;
      if (st.k === 'done') mark = '✓';
      else if (st.k === 'part') mark = (st.rec.n || 0) + '/' + (st.rec.total || 5);
      else if (todayDay === s.d) mark = '🚌';
      else if (st.k === 'future' || st.k === 'pre') mark = '·';
      else mark = '–';
      h += '<div class="' + cls + '" data-day="' + s.d + '"><b>' + s.d + '</b>' + mark + '</div>';
    });
    return '<div class="strip">' + h + '</div>';
  }

  function stationCard(day) {
    var s = stations[day - 1], st = states[day - 1];
    var badge, cls;
    if (st.k === 'done') { badge = '도착 완료 · 숙제 끝!'; cls = 'ok'; }
    else if (st.k === 'part') { badge = '숙제 ' + (st.rec.n || 0) + '/' + (st.rec.total || 5) + ' 진행 중'; cls = ''; }
    else if (st.k === 'future') { badge = '아직 오지 않은 정류장'; cls = 'no'; }
    else if (st.k === 'pre') { badge = '여행 시작 전'; cls = 'no'; }
    else if (todayDay === day) { badge = '오늘의 정류장'; cls = ''; }
    else { badge = '지나간 정류장'; cls = 'no'; }
    return '<div class="card stcard show" id="stcard">' +
      '<div class="h"><b>12월 ' + day + '일 · ' + esc(s.name) + ' 역</b><span class="badge ' + cls + '">' + badge + '</span></div>' +
      '<p>' + esc(s.spot) + '</p>' +
      '<div class="fact">💡 ' + esc(s.fact) + '</div>' +
      '</div>';
  }
  function showStation(day) {
    var box = $('#stcardBox'); if (!box) return;
    box.innerHTML = stationCard(day);
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function unitsHtml(subj) {
    var rows = ST.unitRows(S).filter(function (r) { return r.u.subj === subj; });
    return '<div class="ugrid">' + rows.map(function (r) {
      var pct = Math.round(r.first / r.n * 100);
      var tickets = r.setsGot + (r.unitGot ? 1 : 0);
      var all = r.setsTotal + 1;
      return '<div class="ucard' + (r.unitGot ? ' done' : '') + '">' +
        '<div class="top2"><span class="ue">' + r.u.emoji + '</span>' +
        '<span class="un"><b>' + esc(r.u.title) + '</b><small>' + esc(r.u.code) + ' · ' + r.first + '/' + r.n + ' 첫 시도 정답</small></span>' +
        '<span class="tk' + (tickets ? '' : ' zero') + '">🎟️ ' + tickets + '/' + all + '</span></div>' +
        '<div class="ubar2"><i style="width:' + pct + '%"></i></div>' +
        '<div class="um"><span>3문제마다 1장 · 단원 완주 +1장</span><span class="st">' + (r.unitGot ? '단원 완료 ✓' : (r.done === r.n ? '복습 중' : '')) + '</span></div>' +
        '</div>';
    }).join('') + '</div>';
  }

  function ticketsHtml() {
    var unused = TR.passes.filter(function (p) { return p.status === 'unused'; }).length;
    var pct = Math.round(TR.tickets / 20 * 100);
    return '<div class="card" id="ticketCard">' +
      '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">' +
      '<div style="font-size:30px">🎟️</div>' +
      '<div style="flex:1;min-width:170px"><b style="font-size:19px;font-weight:900;letter-spacing:-.4px" id="tkBig">' + TR.tickets + ' / 20</b>' +
      '<div class="ubar2" style="margin-top:6px"><i style="width:' + pct + '%"></i></div>' +
      '<div style="font-size:12.5px;font-weight:800;color:var(--mut);margin-top:6px">20장을 모으면 🎫 서울 여행권 1장! 지금 여행권 <b>' + unused + '장</b></div></div>' +
      '<div style="display:flex;gap:7px;flex-wrap:wrap">' +
      '<span class="chip2">문제 3개 첫 시도 정답 = 1장</span><span class="chip2">단원 완주 = +1장</span><span class="chip2">오늘 숙제 도착 = +1장</span>' +
      '</div></div></div>';
  }
  function refreshTickets() {
    TR = ST.readTR();
    ['#tkHero', '#tkBig'].forEach(function (sel) { var e = $(sel); if (e) e.textContent = TR.tickets + ' / 20'; });
    var t = $('#tkTop'); if (t) t.textContent = TR.tickets;
  }

  function todayCompany() {
    var list = window.BUS_COMPANIES || [];
    if (!list.length) return '';
    var idx = (typeof window.BUSCO_INDEX === 'function') ? window.BUSCO_INDEX(new Date()) : 0;
    var preview = idx < 0;
    var c = list[preview ? 0 : idx];
    return '<div class="cocard"><a class="ph" href="company.html">' +
      (c.photo ? '<img src="' + esc(c.photo.file) + '" alt="' + esc(c.photo.alt || c.name) + '" loading="lazy">' +
        '<span class="credit">사진 ' + esc(c.photo.credit) + ' · ' + esc(c.photo.license) + '</span>'
        : '<div class="noph" style="display:grid;place-items:center;height:100%;font-size:28px">🏭</div>') +
      '</a>' +
      '<div class="tx"><div class="co">' + (preview ? 'FIRST BUS COMPANY · 내일부터' : 'TODAY\'S BUS COMPANY') + '</div>' +
      '<h3>' + esc(c.name) + '</h3><div class="sub">' + esc(c.country) + ' · ' + esc(c.tagline) + '</div>' +
      '<p>' + esc(c.short) + '</p>' +
      '<div class="modelrow">' + (c.models || []).slice(0, 3).map(function (mm) { return '<span class="chip2">' + esc(mm) + '</span>'; }).join('') + '</div>' +
      '<div style="margin-top:12px"><a class="btn amber" href="company.html">🏭 회사 자세히 보기 →</a></div>' +
      '</div></div>';
  }

  function lockCompanyHtml() {
    return '<div class="lkgate">' +
      '<div class="lkic">🔒</div>' +
      '<div class="lkt">🏭 오늘의 버스 회사</div>' +
      '<p class="lk1">오늘 숙제를 끝내면 오늘의 버스 회사 <b>사진과 설명</b>이 열려요!</p>' +
      '<div class="lkprog"><span>오늘 푼 문제</span><b>' + LK.n + ' / ' + LK.total + '</b></div>' +
      '<div class="lkbar"><i style="width:' + LK.pct + '%"></i></div>' +
      '<a class="lkbtn" href="../index.html?today=1">📅 오늘 숙제 하러 가기</a>' +
      '</div>';
  }

  function renderAll() {
    if (LK.locked) {
      $('#hero').innerHTML = heroHtml();
      var mc = document.querySelector('.mapcard');
      if (mc) mc.innerHTML = window.BUSLOCK.gateHtml('map');
      $('#strip').innerHTML = '';
      var scb = $('#stcardBox'); if (scb) scb.innerHTML = '';
      $('#tick').innerHTML = ticketsHtml();
      $('#unitsMath').innerHTML = unitsHtml('math');
      $('#unitsEng').innerHTML = unitsHtml('eng');
      $('#co').innerHTML = lockCompanyHtml();
      var tk = $('#tkTop'); if (tk) tk.textContent = TR.tickets;
      $$('.daybox').forEach(function (b) { b.addEventListener('click', function () { toast('🔒 오늘 숙제를 끝내면 지도가 열려요!'); }); });
      return;
    }
    $('#hero').innerHTML = heroHtml();
    $('#strip').innerHTML = stripHtml();
    $('#tick').innerHTML = ticketsHtml();
    $('#unitsMath').innerHTML = unitsHtml('math');
    $('#unitsEng').innerHTML = unitsHtml('eng');
    $('#co').innerHTML = todayCompany();
    var t = $('#tkTop'); if (t) t.textContent = TR.tickets;
    $('#replay').addEventListener('click', function () { placeBus(true); });
    $$('.daybox').forEach(function (b) { b.addEventListener('click', function () { showStation(+b.dataset.day); }); });
    renderMap();
    placeBus(true);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var gained = ST.claimRewards();
    if (gained) { S = ST.readS(); TR = ST.readTR(); }

    /* 오늘 숙제 완료 → 도착 보너스 티켓 1장 (하루에 한 번) */
    if (inMonth && todayDay >= 1 && todayState.k === 'done') {
      var key = ST.dkey(dayOf(todayDay));
      var rec = HW.days[key] || {};
      if (!rec.busAward) {
        rec.busAward = new Date().toISOString();
        HW.days[key] = rec; ST.writeHW(HW);
        var got = ST.addTickets(1, 'arrival');
        TR = ST.readTR();
        setTimeout(function () {
          toast(got.passes ? '🎉 도착 보너스 티켓 +1 · 서울 여행권이 생겼어요!' : '🚌 도착 보너스 티켓 +1장! (모두 ' + got.tickets + ' / 20)');
          refreshTickets();
        }, 2400);
      }
    }
    if (gained) setTimeout(function () { toast('🎟️ 단원 완료 보너스 티켓 +' + gained + '장을 받았어요!'); refreshTickets(); }, 1200);

    renderAll();
    var tabs = $$('.tab');
    tabs.forEach(function (b) {
      b.addEventListener('click', function () {
        tabs.forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        $('#unitsMath').style.display = b.dataset.subj === 'math' ? '' : 'none';
        $('#unitsEng').style.display = b.dataset.subj === 'eng' ? '' : 'none';
      });
    });
    var rt = null;
    if (LK.locked && window.BUSLOCK.watch) window.BUSLOCK.watch(function () { location.reload(); });
    window.addEventListener('resize', function () {
      if (LK.locked) return;
      clearTimeout(rt);
      rt = setTimeout(function () { renderMap(); placeBus(false); }, 220);
    });
  });
})();

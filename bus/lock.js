/* Every Studytime · 숙제 완료 전 잠금
   ─ 오늘의 숙제(수학 3 + 영어 2 = 5문제)를 마치기 전에는
     버스 지도(오늘 역 이동·정류장 설명)와 오늘의 버스 회사(우진산전 같은 실제 버스 사진·설명)를 잠가 둡니다.
   ─ 숙제를 마치는 순간 잠금이 풀리고, 아무것도 새로고침하지 않아도 바로 열립니다.
   ─ 기록 출처는 학습 화면과 같은 localStorage(jiyong.hw.v3 / jiyong.study.v1)입니다. */
(function () {
  var HWKEY = 'jiyong.hw.v3', SKEY = 'jiyong.study.v1';

  function rd(k, def) {
    try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v || def; } catch (e) { return def; }
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function todayKey() { return 'd' + todayStr().replace(/-/g, ''); }

  /* 오늘 숙제 상태 — 학습 화면의 syncHomework()와 같은 규칙 */
  function status() {
    var h = rd(HWKEY, {}), rec = (h.days || {})[todayKey()] || null;
    var total = (rec && rec.total) || 5;
    var n = (rec && typeof rec.n === 'number') ? rec.n : 0;
    var done = !!(rec && (rec.done === true || (rec.total && rec.n >= rec.total)));
    if (!rec) {                       /* 숙제 팝업을 아직 안 열었어도 오늘 푼 수로 진행률을 보여 줍니다 */
      var s = rd(SKEY, {}), L = (s.log || {})[todayStr()] || {};
      n = Math.min(total, (L.solved || []).length);
      done = n >= total;
    }
    var pct = Math.max(0, Math.min(100, Math.round(n / total * 100)));
    return { locked: !done, n: n, total: total, pct: pct, rec: rec };
  }

  function bar(pct, color) {
    return '<div class="lkbar"><i style="width:' + pct + '%;' + (color ? 'background:' + color : '') + '"></i></div>';
  }

  /* 잠금 카드 — kind: 'map' | 'company' | 'bus' */
  function gateHtml(kind) {
    var s = status();
    var title = kind === 'company' ? '오늘의 버스 회사' : (kind === 'bus' ? '오늘의 버스 상식' : '12월 버스 지도');
    var line1, line2, emoji;
    if (kind === 'map') {
      emoji = '🚌';
      line1 = '오늘 숙제를 끝내면 버스가 <b>다음 역으로 출발</b>해요!';
      line2 = '도착한 역의 설명과 지도가 함께 열려요.';
    } else if (kind === 'company') {
      emoji = '🏭';
      line1 = '오늘 숙제를 끝내면 <b>오늘의 버스 회사</b> 사진과 설명이 열려요!';
      line2 = '우진산전 같은 회사의 실제 버스 사진을 볼 수 있어요.';
    } else {
      emoji = '📖';
      line1 = '오늘 숙제를 끝내면 <b>오늘의 버스 상식</b>이 열려요!';
      line2 = '버스가 어떻게 달리는지 하나씩 알아 봐요.';
    }
    return '<div class="lkgate">' +
      '<div class="lkic">🔒</div>' +
      '<div class="lkt">' + emoji + ' ' + title + '</div>' +
      '<p class="lk1">' + line1 + '</p>' +
      '<p class="lk2">' + line2 + '</p>' +
      '<div class="lkprog"><span>오늘 푼 문제</span><b>' + s.n + ' / ' + s.total + '</b></div>' +
      bar(s.pct) +
      '<a class="lkbtn" href="../index.html?today=1">📅 오늘 숙제 하러 가기</a>' +
      '<div class="lknote">숙제를 마치면 이 화면이 바로 열려요.</div>' +
      '</div>';
  }

  /* 잠겨 있는 동안 보여 줄 한 줄 (히어로용) */
  function heroLine() {
    var s = status();
    return '<div class="lkgate slim"><div class="lkic">🔒</div>' +
      '<div class="lkt">오늘 숙제를 끝내면 버스가 출발해요!</div>' +
      '<p class="lk1">지금 <b>' + s.n + ' / ' + s.total + '</b> 문제를 풀었어요.</p>' + bar(s.pct) + '</div>';
  }

  /* 잠금이 풀리면 다시 그리도록 — 학습 화면으로 돌아왔을 때·다른 탭에서 완료했을 때 모두 반영 */
  function watch(onUnlock) {
    var was = status().locked;
    function tick() {
      var now = status().locked;
      if (was && !now) { was = false; if (typeof onUnlock === 'function') onUnlock(); }
      else if (!was && now) { was = true; if (typeof onUnlock === 'function') onUnlock(); }
    }
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    setInterval(tick, 4000);
  }

  window.BUSLOCK = { status: status, gateHtml: gateHtml, heroLine: heroLine, watch: watch, todayStr: todayStr };
})();

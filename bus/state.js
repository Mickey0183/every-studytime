/* Every Studytime · 버스 지도/회사 페이지가 쓰는 저장소 연결
   ─ 새 로그인·새 계정 없이, 학습 화면(index.html)이 이미 쓰는 localStorage 기록을 그대로 읽습니다.
   ─ jiyong.study.v1 : 푼 문제(done) · 첫 시도 정답(first) · 티켓 지급 표시(rew)
   ─ jiyong.trip.v1  : 버스 티켓(tickets) · 서울 여행권(passes) · 글쓰기 권한(credits)
   ─ jiyong.hw.v3    : 날짜별 오늘의 숙제 기록(days['dYYYYMMDD'].done) */
(function () {
  var SKEY = 'jiyong.study.v1', TRKEY = 'jiyong.trip.v1', HWKEY = 'jiyong.hw.v3';

  function rd(k, def) {
    try { var d = JSON.parse(localStorage.getItem(k) || 'null'); return d || def; } catch (e) { return def; }
  }
  function wr(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  function readS() {
    var s = rd(SKEY, {});
    s.done = s.done || {}; s.first = s.first || {}; s.log = s.log || {};
    s.rew = s.rew || {}; s.rew.sets = s.rew.sets || {}; s.rew.units = s.rew.units || {};
    return s;
  }
  function readTR() {
    var t = rd(TRKEY, {});
    t.tickets = t.tickets || 0; t.passes = t.passes || []; t.posts = t.posts || []; t.credits = t.credits || 0;
    return t;
  }
  function readHW() {
    var h = rd(HWKEY, {});
    h.days = h.days || {}; h.dismiss = h.dismiss || {};
    return h;
  }

  function dstr(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function dkey(d) { // 숙제 기록 키: d20261208
    return 'd' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  }
  function parseDay(s) { // '2026-12-08' → Date (로컬 자정)
    var p = s.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }

  /* 티켓 적립 — index.html의 addTickets와 같은 규칙(20장마다 서울 여행권 1장)
     silent=true 이면 축하 오버레이를 띄우지 않음 (첫 로드의 기존 기록 정리용) */
  function addTickets(n, why, silent) {
    if (!(n > 0)) return { added: 0, passes: 0, tickets: 0 };
    var S = readS(), TR = readTR();
    TR.tickets += n;
    var tk = dstr(new Date());
    var L = S.log[tk] || (S.log[tk] = { solved: [], units: {}, tickets: 0 });
    L.tickets = (L.tickets || 0) + n;
    var made = 0;
    while (TR.tickets >= 20) {
      TR.tickets -= 20; made++;
      TR.passes.push({ id: 'pass' + Date.now() + Math.random().toString(36).slice(2, 6), place: '', status: 'unused', createdAt: new Date().toISOString() });
    }
    wr(SKEY, S); wr(TRKEY, TR);
    if (!silent) {
      /* 🎟️ 버스 지도에서 새 티켓이 발행된 순간 축하 (index.html 과 같은 ticket-celebration.js) */
      try {
        if (window.TicketCelebration) {
          var reason = why === 'arrival' ? '오늘의 숙제 완료! 도착 보너스' : (why === 'unit' ? '단원 완료 보너스' : (why || '첫 시도 정답'));
          window.TicketCelebration.award({ count: n, reasons: [reason], total: TR.tickets, gainedPasses: made });
        }
      } catch (e) {}
    }
    return { added: n, passes: made, tickets: TR.tickets, why: why || '' };
  }

  /* 단원 진도 — 첫 시도 정답 수 / 세트·단원 티켓 지급 여부 */
  function unitRows(S) {
    var units = window.BUS_UNITS || [];
    return units.map(function (u) {
      var first = 0, done = 0, setsTotal = Math.floor(u.n / 3), setsGot = 0;
      for (var s = 0; s < setsTotal; s++) if (S.rew.sets[u.id + '#' + s]) setsGot++;
      // 문제 id는 규칙적이지 않으므로 지급 표시는 세트 키로만 확인하고, 진행 수는 done/first로 센다
      var ids = Object.keys(S.done).filter(function (id) { return id.indexOf(u.id + '-') === 0; });
      done = ids.length;
      first = ids.filter(function (id) { return S.first[id]; }).length;
      var unitGot = !!S.rew.units[u.id];
      return { u: u, done: done, first: first, n: u.n, setsTotal: setsTotal, setsGot: setsGot, unitGot: unitGot };
    });
  }

  /* 아직 지급 표시가 없는 완료 세트/단원을 찾아 티켓을 지급 (index.html의 syncRewards와 같은 규칙) */
  function claimRewards() {
    var S = readS(), gained = 0;
    (window.BUS_UNITS || []).forEach(function (u) {
      // 문제 id는 '단원id-번호'라서 3문제 묶음(세트)을 그대로 되짚을 수 있다
      var firstN = {};
      Object.keys(S.done).forEach(function (id) {
        if (!S.first[id]) return;
        var m = id.match(new RegExp('^' + u.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '-(\\d+)$'));
        if (m) firstN[+m[1]] = true;
      });
      var sets = Math.floor(u.n / 3), allFirst = true, i;
      for (i = 1; i <= u.n; i++) if (!firstN[i]) { allFirst = false; break; }
      for (var s = 0; s < sets; s++) {
        var chunkOk = true;
        for (var k = 1; k <= 3; k++) if (!firstN[s * 3 + k]) chunkOk = false;
        var key = u.id + '#' + s;
        if (chunkOk && !S.rew.sets[key]) { S.rew.sets[key] = true; gained++; }
      }
      if (allFirst && !S.rew.units[u.id]) { S.rew.units[u.id] = true; gained++; }
    });
    if (gained) { wr(SKEY, S); addTickets(gained, 'unit', true); }   /* 첫 로드 정리 지급 → 축하 없음 */
    return gained;
  }

  /* 날짜별 숙제 상태: done / part / miss / future / none(사이트 이전 기록 없음) */
  var APP_START = '2026-12-05'; // 학습 사이트를 처음 만든 날 — 이보다 앞선 날은 기록이 있을 수 없어요
  function dayState(dayStr, hw, todayStr) {
    var rec = hw.days['d' + dayStr.replace(/-/g, '')] || null;
    if (rec && rec.total && rec.n >= rec.total) return { k: 'done', rec: rec };
    if (dayStr > todayStr) return { k: 'future', rec: rec };
    if (rec && rec.n > 0) return { k: 'part', rec: rec };
    if (dayStr === todayStr) return { k: 'open', rec: rec };
    if (dayStr < APP_START) return { k: 'pre', rec: rec };
    return { k: 'miss', rec: rec };
  }

  window.BUSSTATE = {
    SKEY: SKEY, TRKEY: TRKEY, HWKEY: HWKEY,
    readS: readS, readTR: readTR, readHW: readHW, writeS: function (v) { return wr(SKEY, v); },
    writeTR: function (v) { return wr(TRKEY, v); }, writeHW: function (v) { return wr(HWKEY, v); },
    dstr: dstr, dkey: dkey, parseDay: parseDay,
    addTickets: addTickets, unitRows: unitRows, claimRewards: claimRewards, dayState: dayState
  };
})();

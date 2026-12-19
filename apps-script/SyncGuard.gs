/**
 * Every Studytime · 학습 기록 동기화 안전장치 (2026-12-17)
 * - Apps Script 프로젝트의 '새 파일(SyncGuard.gs)'로 추가하고, Code.gs에 아래 3곳만 손봅니다.
 *   (정확한 패치는 apps-script/Code.sync-guard.patch · 절차는 apps-script/PATCH-sync-guard.md)
 * 1) doPost 맨 앞(opic 분기 아래):  if (isUnparsedBody_(eq_)) return out_({ ok:false, code:'UNPARSED', version:VER });
 * 2) st.record = { ... } 바로 위:  const gd = syncSaveGuard_(action, body, rec, summary, st);
 *                                  if (gd.block) return out_({ ok:false, code:gd.code, message:gd.message, version:VER, serverTime:now });
 * 3) saveState_(st) 안:            syncBackupState_(f, next); 를 f.setContent(next); 앞에 한 줄 추가
 *
 * 배경: 2026-12-17 00:29(KST) parseBody_()가 JSON.parse에 실패해 돌려준 {note:'unparsed'}가
 *       그대로 autosync로 처리되어 기존 42문제 기록을 빈 값으로 덮어썼다.
 */

/* parseBody_() 실패 결과인지 — JSON.parse 실패 시 돌려주는 {note:'unparsed'} 하나뿐인 객체 */
function isUnparsedBody_(b) {
  return !!(b && typeof b === 'object' && !Array.isArray(b) && b.note === 'unparsed' && Object.keys(b).length === 1);
}

/* 학습 기록의 '의미 있는 양' — done 문항 수와 solved가 있는 날짜 수 */
function syncCounts_(study) {
  var done = 0, logDays = 0;
  if (study && study.done && typeof study.done === 'object') {
    done = Object.keys(study.done).filter(function (k) { return !!study.done[k]; }).length;
  }
  if (study && study.log && typeof study.log === 'object') {
    logDays = Object.keys(study.log).filter(function (k) {
      var L = study.log[k] || {};
      return (Array.isArray(L.solved) && L.solved.length > 0) ||
             (L.units && typeof L.units === 'object' && Object.keys(L.units).length > 0);
    }).length;
  }
  return { done: done, logDays: logDays };
}

/**
 * 저장 직전 가드.
 * 반환 {block:true, code} → 호출부가 ok:false 로 응답하고 저장하지 않는다.
 * 반환 {block:false, keepOld:true} → submit이 빈/오래된 기록을 보내면 기존 study/reward/hw/opic을 유지.
 */
function syncSaveGuard_(action, body, rec, summary, st) {
  var isSubmit = (action === 'submit');
  var oldRec = (st && st.record && typeof st.record === 'object') ? st.record : null;
  var oldC = syncCounts_(oldRec && oldRec.study);
  var hasOld = !!(oldRec && (oldC.done > 0 || oldC.logDays > 0));

  if (!rec || typeof rec !== 'object' || Array.isArray(rec) ||
      !rec.study || typeof rec.study !== 'object' || Array.isArray(rec.study)) {
    return { block: true, code: 'BAD_RECORD', message: 'record.study가 없어 저장하지 않았습니다.' };
  }
  var newC = syncCounts_(rec.study);
  var hasNew = (newC.done > 0 || newC.logDays > 0);

  if (!isSubmit) {
    /* ① 빈 autosync — 기존 정상 기록을 절대 덮지 않는다 */
    if (!hasNew) {
      return { block: true, code: 'EMPTY_AUTOSYNC', message: '빈 autosync는 기존 기록을 덮어쓰지 않습니다.' };
    }
    /* ② 기록이 줄어드는 autosync — 오래된 기기/복구 실패로 최신 기록이 깎이지 않게 */
    if (hasOld && newC.done < oldC.done) {
      return { block: true, code: 'RECORD_SHRINK', message: '기존(' + oldC.done + '문제)보다 적은 기록(' + newC.done + '문제)은 저장하지 않습니다.' };
    }
    return { block: false };
  }

  /* submit(아빠한테 전송하기) */
  var hasIntent = (Array.isArray(rec.requests) && rec.requests.length > 0) ||
                  !!String(body.note || rec.note || '').trim() || !!(summary && summary.date);
  if (!hasNew && !hasIntent && !hasOld) {
    return { block: true, code: 'EMPTY_SUBMIT', message: '빈 submit은 저장하지 않았습니다.' };
  }
  if (hasOld && (!hasNew || newC.done < oldC.done)) {
    /* 요청·알림은 보내되, 학습 기록은 서버의 정상본을 유지한다 */
    rec.study = oldRec.study;
    rec.reward = oldRec.reward;
    rec.hw = oldRec.hw;
    rec.opic = oldRec.opic;
    rec.mastery = oldRec.mastery;   /* 필수암기 15단계 기록도 서버 정상본 유지 */
    return { block: false, keepOld: true };
  }
  return { block: false };
}

/* 직전 정상 상태 백업 파일(state.backup.json) — 같은 폴더, 최근 3개 회전 보관 */
function syncBackupFile_(stateFile) {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('STATE_BACKUP_FILE_ID');
  if (id) {
    try { var bf = DriveApp.getFileById(id); if (!bf.isTrashed()) return bf; } catch (e) {}
  }
  var folder = null;
  try {
    var ps = stateFile.getParents();
    if (ps && ps.hasNext()) folder = ps.next();
  } catch (e) { folder = null; }
  var out = null;
  if (folder) {
    try {
      var it = folder.getFilesByName('state.backup.json');
      out = it.hasNext() ? it.next() : folder.createFile('state.backup.json', '[]', MimeType.PLAIN_TEXT);
    } catch (e) { out = null; }
  }
  if (!out) {
    try {
      var g = DriveApp.getFilesByName('state.backup.json');
      out = g.hasNext() ? g.next() : DriveApp.createFile('state.backup.json', '[]', MimeType.PLAIN_TEXT);
    } catch (e) { out = null; }
  }
  if (!out) return null;
  try { props.setProperty('STATE_BACKUP_FILE_ID', out.getId()); } catch (e) {}
  return out;
}

/* 저장 전 호출: 지금 파일에 있던 정상 상태를 백업 파일에 남긴다. 실패해도 본 저장은 계속. */
function syncBackupState_(stateFile, nextText) {
  try {
    var oldText = stateFile.getBlob().getDataAsString('UTF-8');
    if (!oldText || oldText === nextText) return;
    var oldObj = null;
    try { oldObj = JSON.parse(oldText); } catch (e) { return; }
    if (!oldObj || typeof oldObj !== 'object' || Array.isArray(oldObj)) return;
    var c = syncCounts_(oldObj.record && oldObj.record.study);
    if (!(c.done > 0 || c.logDays > 0)) return;       /* 정상 기록이 있던 상태만 백업 */
    var bf = syncBackupFile_(stateFile);
    if (!bf) return;
    var arr = [];
    try { arr = JSON.parse(bf.getBlob().getDataAsString('UTF-8') || '[]'); } catch (e) { arr = []; }
    if (!Array.isArray(arr)) arr = [];
    arr.unshift({ backedUpAt: nowIso_(), state: oldObj });
    if (arr.length > 3) arr = arr.slice(0, 3);
    bf.setContent(JSON.stringify(arr));
  } catch (e) { /* 백업 실패가 본 저장을 막지 않게 */ }
}

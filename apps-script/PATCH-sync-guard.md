# Apps Script(`Every Studytime Sync`) 동기화 덮어쓰기 방지 패치 (v1.1.2)

> **아직 라이브에 반영하지 않았습니다.** 이 문서와 `SyncGuard.gs`·`Code.sync-guard.patch`는 승인 후 적용할 패치입니다.
> 라이브 `state.json`에 테스트 POST를 보내지 않고, 로컬 모의 실행으로만 검증했습니다.

## 왜 필요한가 (2026-12-17 00:29 KST 사고)

- `parseBody_(e)`는 본문 `JSON.parse`가 실패하면 `{ note: 'unparsed' }`를 돌려줍니다.
- `doPost`는 그것을 `action = body.action || body.type || 'autosync'` → `autosync`로 처리하고,
  `rec = body.record || {}` → `study: {}`, `reward: {}`, `hw: null`, `opic: null`인 `record`로 저장했습니다.
- 그 결과 12/16 08:04 정상본(누적 42문제)이 00:29에 두 번 빈 값으로 덮였습니다(별도 핸드오프에서 12/16 08:04 버전으로 복구 완료).

## 패치 내용 (3곳 + 새 파일 1개 + 버전)

새 파일 **`SyncGuard.gs`** 를 추가하고 `Code.gs`를 아래 3곳만 고칩니다. 전체 diff는 `Code.sync-guard.patch` 참고.

1. `doPost(e)` 맨 앞 — `opic` 분기 바로 아래에 한 줄:
   ```js
   if (isUnparsedBody_(eq_)) return out_({ ok: false, code: 'UNPARSED', message: 'JSON 본문을 읽지 못해 저장하지 않았습니다.', version: VER });
   ```
   → 파싱 실패 본문은 **아무것도 저장하지 않고** `ok:false`를 돌려줍니다.
2. `st.record = { ... }` 바로 위에 두 줄:
   ```js
   const gd = syncSaveGuard_(action, body, rec, summary, st);
   if (gd.block) return out_({ ok: false, code: gd.code, message: gd.message, version: VER, serverTime: now });
   ```
   `syncSaveGuard_`의 규칙:
   - **autosync인데 `record.study`가 없음** → `BAD_RECORD` 차단
   - **autosync인데 solved가 0이고 solved가 있는 날도 0** (`EMPTY_AUTOSYNC`) → 차단. 기존 정상 기록은 그대로.
   - **autosync인데 문항 수가 기존보다 줄어듦** (`RECORD_SHRINK`, 예: 오래된 기기·부분 복구) → 차단. 기존 기록 유지.
   - **submit인데 빈/오래된 기록** → 요청·알림은 저장하되 `study`/`reward`/`hw`/`opic`은 서버의 기존 정상본을 유지(빈 기록으로 덮지 않음).
   - `note === 'unparsed'` 객체는 1번에서 이미 걸러집니다(이중 방어로 `syncSaveGuard_`의 `BAD_RECORD`도 적용).
3. `saveState_(st)`:
   ```js
   function saveState_(st) {
     const f = stateFile_();
     const next = JSON.stringify(st);
     syncBackupState_(f, next);   // ← 추가: 저장 직전 정상 상태를 state.backup.json 에 백업
     f.setContent(next);
   }
   ```
   - 같은 폴더에 `state.backup.json`을 만들고, **정상 기록이 있던 직전 상태 3개를 회전 보관**합니다(`[{backedUpAt, state}, …]`).
   - `reset`으로 `{}`를 저장할 때도 직전 정상본이 백업됩니다.
   - 백업 파일 ID는 스크립트 속성 `STATE_BACKUP_FILE_ID`에 저장됩니다(자동 생성).
4. `const VER = '1.1.1';` → `'1.1.2'` (응답의 version으로 반영 확인 가능).

## 적용 순서 (승인 후)

1. Apps Script 편집기(`Every Studytime Sync`) → **파일 추가 → 스크립트** → 이름 `SyncGuard` → `SyncGuard.gs` 내용 붙여넣기 → 저장.
2. `Code.gs`에서 위 1~4번 수정 (또는 `Code.sync-guard.patch`를 그대로 적용; 현재 배포본 v1.1.1 기준으로 만든 패치입니다).
3. **배포 → 배포 관리 → 수정 → 새 버전** (URL 변경 없음).
4. 확인(쓰기 없는 GET만): `…/exec?action=opic_practice_status` 응답은 그대로, `POST {action:'ping'}` 응답의 `version`이 `1.1.2`인지 확인. **`autosync`/`submit` 테스트 POST는 라이브 `state.json`에 보내지 마세요.**
5. 반영 후 정상 기록이 있는 `state.json`에서 `state.backup.json`이 같은 폴더에 생기는지 확인.

## 로컬 검증 요약

`Code.patched.gs` + `SyncGuard.gs`를 Playwright 페이지에서 Apps Script 서비스(`ContentService`·`LockService`·`PropertiesService`·`DriveApp`·`Utilities`)를 가짜로 꽂아 실행:

| 시나리오 | 결과 |
|---|---|
| 본문이 깨진 JSON | `ok:false, code:'UNPARSED'`, `record` 변경 없음, `requestLog`에도 안 남음 |
| `{note:'unparsed'}` 그대로 POST | `UNPARSED`, 저장 안 됨 |
| solved 0인 `autosync` | `EMPTY_AUTOSYNC`, 기존 42문제 기록 유지 |
| 기존 42 → 26으로 줄어든 `autosync` | `RECORD_SHRINK`, 기존 42문제 유지 |
| 정상 `autosync`(42+1) | `ok:true, saved:true`, `record` 갱신, `state.backup.json`에 직전 상태 백업 |
| 빈 기록 `submit`(요청만 있음) | `ok:true`, 알림 저장, `study/reward/hw/opic`은 서버 기존본 유지 |
| 정상 `submit` | `ok:true`, `unread` 생성, 기록 갱신, 직전 상태 백업 |
| `ack` 등 기존 액션 | 기존과 동일 |

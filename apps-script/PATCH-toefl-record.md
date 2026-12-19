# TOEFL Junior 기록(`record.toefl`) 서버 저장 패치 — 선택 사항

지용이 화면은 TOEFL Junior 기초를 채점할 때마다 `record.toefl` 요약을 함께 보냅니다.

```json
"toefl": {
  "v": 1,
  "updatedAt": "2026-12-19T12:30:00.000Z",
  "best": { "listening": {"correct":5,"total":6,"pct":83,"at":"…"}, "mini": {"…":"…"} },
  "attempts": [ { "id":"tj-…", "at":"…", "mode":"part|mini", "partId":"listening|language|reading|null",
                  "correct":5, "total":6, "pct":83, "byPart":{"…":"…"} } ]
}
```

- 답안 전문·문제 원문은 보내지 않습니다. 최근 8회의 점수 요약과 영역별 최고 점수만 동기화합니다.
- 앱은 `jiyong.toefl.v1`(최근 20회, 답안 포함)에 먼저 저장하고, `syncPayload()`의 `record.toefl`로 요약을 보냅니다.
- 받아올 때는 `hydrateFromServerIfEmpty()`가 `r.toefl`을 `toeflMergeRemote()`로 합칩니다(OPIc 기록과 같은 방식).

## 지금 서버(Code.gs)에는 `toefl` 저장 줄이 없습니다

현재 배포된 Apps Script `Code.gs`의 `st.record = { … }`는 `study · reward · hw · opic`만 골라 저장하므로,
**그대로 두면 `record.toefl`은 요청에 실려 오지만 서버 `state.json`에는 남지 않습니다**(오류는 없고 화면·로컬 기록은 정상 동작).
서버에도 남기려면 Apps Script를 한 번 고쳐 주세요 — 사용자 승인 후 배포.

### 1) Code.gs — `st.record = { … }`에 한 줄 추가

```diff
        study: sanitize_(rec.study || {}, 400000),
        reward: sanitize_(rec.reward || {}, 200000),
        hw: sanitize_(rec.hw || null, 200000),
-        opic: sanitize_(rec.opic || null, 50000)
+        opic: sanitize_(rec.opic || null, 50000),
+        toefl: sanitize_(rec.toefl || null, 50000)
      };
```

### 2) (권장) SyncGuard.gs — 오래된 기기의 submit에서 기존 toefl 기록 유지

```diff
    rec.study = oldRec.study;
    rec.reward = oldRec.reward;
    rec.hw = oldRec.hw;
    rec.opic = oldRec.opic;
+    rec.toefl = oldRec.toefl;
    return { block: false, keepOld: true };
```

### 확인

- 저장 후 `GET <SYNC_URL>` 응답의 `record.toefl`에 `attempts`·`best`가 보이면 성공입니다.
- 배포 전에도 화면은 100% 동작하고, `아빠한테 전송하기`·`autosync` 모두 `record.toefl`을 함께 보냅니다.

# 👩‍🏫 AI 외국인 영어 선생님 AI 백엔드 켜기 — Apps Script 배포 안내

> **상태: ✅ 2026-12-19 배포 완료 (버전 7)** — `EnglishTutor.gs` 추가 + `Code.gs` 라우팅(`english_tutor` · `english_tutor_status`) 연결 후 새 버전으로 배포했습니다. `?action=english_tutor_status` 응답에서 `aiReady: true`(Gemini `gemini-3.5-flash-lite`)를 확인했습니다. 기존 `state.json` 동기화·아빠 가이드·`opic_grade`·`opic_practice`는 **건드리지 않았습니다.**

영어 선생님 수업 화면(`tutor-teacher.js`)은 Apps Script가 없어도 **📱 기본 튜터**(내장 스마트 튜터 엔진)로 10개 주제 · 4단계 수업이 100% 동작합니다.
이 문서는 매 턴마다 Gemini가 선생님처럼 반응하고 마지막에 수업 리포트를 써 주는 **🤖 AI 라이브**를 켜는 방법입니다.

준비된 파일: [`EnglishTutor.gs`](./EnglishTutor.gs) (이 폴더)

---

## 0. 무엇이 추가되나요?

| 요청 | 하는 일 |
|---|---|
| `GET ?action=english_tutor_status` | 프론트가 AI 사용 가능 여부를 확인 (`tutor:true`, `aiReady:true`) |
| `POST {action:'english_tutor', task:'reply', ...}` | Kevin의 대답에 칭찬 · 부드러운 교정 1개 · 다음 꼬리질문을 JSON으로 응답 |
| `POST {action:'english_tutor', task:'report', ...}` | 수업 완료 리포트(한국어 요약 · 잘한 점 · 교정 포인트)를 JSON으로 응답 |

- 기존 스크립트 속성 `GEMINI_API_KEY` · `GEMINI_MODEL`을 그대로 씁니다 (없으면 `gemini-2.5-flash`).
- `out_`, `nowIso_` 는 기존 `Code.gs`의 공용 도우미를 그대로 씁니다 (`OpicPractice.gs`와 같은 방식).
- `state.json` 을 읽거나 쓰지 않습니다. 잠금을 잡기 전에 처리됩니다.

---

## 1. 편집기 열기

https://script.google.com/home/projects/12tWKuAm_S5QQ-0fhArraMWz5jv2sg-IxgIQwf90tGXkSz3nscPZBWW69/edit

(계정: kpkh830@gmail.com · 프로젝트 이름 `Every Studytime Sync`)

## 2. 파일 추가

1. 왼쪽 **파일** 옆 **＋** → **스크립트** → 이름 `EnglishTutor`
2. 이 폴더의 `EnglishTutor.gs` 내용을 **그대로 복사해서 붙여넣기** → 저장(💾)

## 3. `Code.gs` 에 한 줄씩 두 군데 추가

### 3-1. `doPost` 안 — `opic_practice` 분기 **바로 아래**에 추가

```js
  const eq_ = parseBody_(e);
  if (eq_ && eq_.action === 'opic_grade') return opicGrade_(eq_);
  if (eq_ && eq_.action === 'opic_practice') return opicPractice_(eq_);
  if (eq_ && eq_.action === 'english_tutor') return englishTutor_(eq_);   // ← 새로 추가
```

> `opic_grade` / `opic_practice` 분기와 같은 자리(잠금을 잡기 전)여야 합니다.
> 그래야 `state.json` 을 건드리지 않습니다.

### 3-2. `doGet` 함수 맨 위에 추가

```js
function doGet(e) {
  var __opc = (e && e.parameter) || {};
  if (String(__opc.action || '') === 'opic_practice_status') return opicPracticeStatus_();
  var __ett = (e && e.parameter) || {};                                               // ← 새로 추가
  if (String(__ett.action || '') === 'english_tutor_status') return englishTutorStatus_();   // ← 새로 추가
  ...
```

## 4. 배포 (웹 앱)

1. 오른쪽 위 **배포** → **배포 관리**
2. 지금 배포(버전 6) 오른쪽 **✏️ 수정** → **버전: 새 버전** → **배포**
3. 실행 계정: **나** / 액세스 권한: **모든 사용자** (지금과 같게 유지)
4. URL 은 **바뀌지 않습니다** (`AKfycby4S39xihie...`)

> Gemini 호출은 `UrlFetchApp` 입니다. 이 프로젝트는 `opic_grade`·`opic_practice`에서 이미 같은 도메인(`generativelanguage.googleapis.com`)을 쓰고 있어 별도 승인이 필요 없습니다. 혹시 승인 창이 뜨면 **허용**을 눌러 주세요.

## 5. 잘 됐는지 확인

브라우저 주소창에 아래를 열어 보세요(로그인 없이 열립니다).

```
https://script.google.com/macros/s/AKfycby4S39xihie3qSirIaV5VlGViPQc5DsJlbgJfjvt-dgQ8djCGwVp5Vt-ozlGvPSzV80Hg/exec?action=english_tutor_status
```

이렇게 나오면 성공입니다.

```json
{"ok":true,"tutor":true,"version":"1.0.0","app":"every-studytime","aiReady":true,"engine":"Gemini ..."}
```

## 6. 화면에서 확인

학생 화면 → 상단 **👩‍🏫 선생님** 탭 → 주제 선택 → 수업 시작.
화면 위쪽 배지가 **`🤖 AI 라이브`** 로 바뀌면 끝입니다. (배포 전에는 `📱 기본 튜터`)

- 배포 전·네트워크 오류·AI 응답 실패 시에도 수업은 **기본 튜터**로 끊기지 않고 이어집니다.
- 리포트에는 `📱 기본 튜터 리포트` / `🤖 AI 선생님 리포트` 배지가 붙습니다.
- 이미 열려 있는 화면은 **새로고침**하면 자동으로 AI 라이브가 켜집니다(별도 코드 수정 없음).

## 비용·한도

- `GEMINI_MODEL` 스크립트 속성에 이미 설정된 모델(예: `gemini-3.5-flash-lite`)을 그대로 씁니다.
- 요청 한 번은 짧은 텍스트(JSON 수백 바이트~수 KB)라 무료 한도 안에서 가볍게 동작합니다.
- 수업 한 번에 reply 호출 6회(워밍업 1 + 토픽톡 5) + report 1회입니다.
- AI가 2번 연달아 실패하면 화면이 자동으로 `📱 기본 튜터`로 내려가 수업을 계속합니다.

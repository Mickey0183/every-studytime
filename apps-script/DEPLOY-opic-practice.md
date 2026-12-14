# OPIc 「연습하기」 AI 분석 켜기 — Apps Script 배포 안내 (v6)

> **✅ 적용 완료 (2026-12-14 23:03 KST)** — `OpicPractice.gs` 추가 + `Code.gs` 라우팅 2줄 + **버전 6** 배포까지 끝났습니다.
> 확인: `…/exec?action=opic_practice_status` → `{"ok":true,"practice":true,"version":"1.0.0","aiReady":true,"engine":"Gemini gemini-3.5-flash-lite"}`
> 아래는 같은 작업을 나중에 다시 해야 할 때를 위한 절차입니다.

연습하기 화면은 **녹음한 오디오를 AI가 발음 그대로 받아쓰기** 때문에 서버(Gemini) 한 조각이 필요합니다.
이 문서는 이미 배포된 `Every Studytime Sync` 프로젝트에 **새 action 두 개만** 더하는 방법입니다.
기존 자동 동기화(`state.json`)·아빠 가이드·모의고사 채점(`opic_grade`)은 **건드리지 않습니다.**

준비된 파일: [`OpicPractice.gs`](./OpicPractice.gs) (이 폴더)

---

## 1. 편집기 열기

https://script.google.com/home/projects/12tWKuAm_S5QQ-0fhArraMWz5jv2sg-IxgIQwf90tGXkSz3nscPZBWW69/edit

(계정: kpkh830@gmail.com · 프로젝트 이름 `Every Studytime Sync`)

## 2. 파일 추가

1. 왼쪽 **파일** 옆 **＋** → **스크립트** → 이름 `OpicPractice`
2. 이 폴더의 `OpicPractice.gs` 내용을 **그대로 복사해서 붙여넣기** → 저장(💾)

## 3. `Code.gs` 에 한 줄씩 두 군데 추가

### 3-1. `doPost` 안 — 이미 있는 이 두 줄 **바로 아래**에 추가

```js
  const eq_ = parseBody_(e);
  if (eq_ && eq_.action === 'opic_grade') return opicGrade_(eq_);
  if (eq_ && eq_.action === 'opic_practice') return opicPractice_(eq_);   // ← 새로 추가
```

> 이 두 줄은 `opic_grade` 분기 바로 앞(잠금을 잡기 전)에 있어야 합니다.
> 새 줄도 잠금을 잡기 전에 처리되므로 `state.json` 을 건드리지 않습니다.

### 3-2. `doGet` 함수 첫 줄에 추가

`doGet` 안의 **맨 첫 줄들**에 아래 두 줄을 넣으세요(기존 `const p = ...` 선언은 그대로 두고 위에 붙이면 됩니다).

```js
function doGet(e) {
  var __opc = (e && e.parameter) || {};                                          // ← 새로 추가
  if (String(__opc.action || '') === 'opic_practice_status') return opicPracticeStatus_();   // ← 새로 추가
  ...
```

## 4. 배포 (웹 앱)

1. 오른쪽 위 **배포** → **배포 관리**
2. 지금 배포(버전 6) 오른쪽 **✏️ 수정** → **버전: 새 버전** → **배포**
3. 실행 계정: **나** / 액세스 권한: **모든 사용자** (지금과 같게 유지)
4. URL 은 **바뀌지 않습니다** (`AKfycby4S39xihie...`)

## 5. 잘 됐는지 확인

브라우저 주소창에 아래를 열어 보세요(로그인 없이 열립니다).

```
https://script.google.com/macros/s/AKfycby4S39xihie3qSirIaV5VlGViPQc5DsJlbgJfjvt-dgQ8djCGwVp5Vt-ozlGvPSzV80Hg/exec?action=opic_practice_status
```

이렇게 나오면 성공입니다.

```json
{"ok":true,"practice":true,"version":"1.0.0","aiReady":true,"engine":"Gemini ..."}
```

## 6. 화면에서 확인

OPIc AL → **연습하기** → 질문 고르기 → 🎤 답변 녹음 → **🔍 분석하기**
결과에 `🤖 AI 분석` 배지가 뜨고, `원본 — 들리는 그대로` / `수정본` / `오류 목록` / `질문 요구사항 점검` 이 나오면 끝입니다.

---

## 배포 전에는 어떻게 보이나요?

연습하기 화면은 배포 전에도 그대로 쓸 수 있습니다(질문 고르기·녹음·타이머·보조 전사·반복·기록).
다만 분석은 `📱 기기 간이 점검` 으로 표시되고, **발음 그대로 전사·요구사항 자동 점검은 꺼져 있습니다.**
프론트가 `?action=opic_practice_status` 로 서버를 확인해서, 배포가 끝나면 **새로고침만 하면 자동으로 AI 분석이 켜집니다.**
(별도 코드 수정 필요 없음)

## 비용·한도

- Gemini 무료 한도(`GEMINI_MODEL=gemini-3.5-flash-lite` 또는 `gemini-2.5-flash`) 안에서 동작합니다.
- 오디오는 90초 기준 300~500KB(base64)로, 요청 한도(20MB)에 여유가 큽니다.
- 오디오를 읽지 못하는 모델이면 **전사문만으로 자동 재시도**하고, 그때는 결과에 `발음 그대로` 대신 보조 전사가 원본이 됩니다.

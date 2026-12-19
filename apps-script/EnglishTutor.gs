/**
 * Every Studytime · 👩‍🏫 AI 외국인 영어 선생님 서버 조각 — v1.0.0 (2026-12-19)
 * ───────────────────────────────────────────────────────────────
 * 10살 Kevin(초4)의 1:1 화상 영어 스피킹 수업(tutor-teacher.js)이
 * 매 턴마다 원어민 선생님처럼 반응하고 마지막에 수업 리포트를 써 줄 수 있도록
 * Apps Script 에 이 조각을 더합니다. (기존 GEMINI_API_KEY · GEMINI_MODEL 사용)
 *
 *   POST { action:'english_tutor', task:'reply', step:'warmup'|'talk',
 *          teacherName, topicTitle, topicKo, keywords[],
 *          question, questionKo, answer, turn, turnTotal, isLastTurn,
 *          nextQuestion, nextQuestionKo, history[{role,text}] }
 *     → { ok:true, ai:true, task:'reply', praise, praiseKo, reaction, reactionKo,
 *         tip:{from,to,why}|null, nextQ, nextQKo, closing, closingKo,
 *         model, engine, serverTime }
 *
 *   POST { action:'english_tutor', task:'report', teacherName, topicTitle, topicKo,
 *          expressions[], questions[], answers[], tips[], totalWords, turns }
 *     → { ok:true, ai:true, task:'report', summary, good[], tips[],
 *         model, engine, serverTime }
 *
 *   GET  ?action=english_tutor_status
 *     → { ok:true, tutor:true, version, app:'every-studytime', aiReady, engine, serverTime }
 *
 * ⚠️ 이 파일은 기존 기능을 하나도 바꾸지 않습니다.
 *    doPost(동기화·state.json)·opic_grade·opic_practice 는 그대로이고,
 *    새 action 두 개만 더합니다. state.json 을 읽거나 쓰지 않습니다.
 *    배포 순서는 apps-script/DEPLOY-english-tutor.md 를 보세요.
 *    (doPost: `if (eq_ && eq_.action === 'english_tutor') return englishTutor_(eq_);`
 *     doGet : `var __ett=(e&&e.parameter)||{}; if (String(__ett.action||'')==='english_tutor_status') return englishTutorStatus_();`)
 *
 *    ※ out_, nowIso_ 는 기존 Code.gs 의 공용 도우미입니다. (OpicPractice.gs 와 같은 방식)
 */

var ETT_VERSION = '1.0.0';
var ETT_MODEL_DEFAULT = 'gemini-2.5-flash';

/* ── GET ?action=english_tutor_status — 프론트가 "이 서버가 영어 선생님을 아는지" 확인용 ── */
function englishTutorStatus_() {
  var ai = ettKey_();
  return out_({
    ok: true, tutor: true, version: ETT_VERSION, app: 'every-studytime',
    aiReady: !!ai, engine: ai ? ai.label : null, serverTime: nowIso_()
  });
}

/* ── POST action=english_tutor ── */
function englishTutor_(body) {
  body = body || {};
  var task = String(body.task || 'reply');
  if (task === 'report') return ettReport_(body);
  return ettReply_(body);
}

function ettKey_() {
  var p = PropertiesService.getScriptProperties();
  var g = String(p.getProperty('GEMINI_API_KEY') || '').trim();
  var gm = String(p.getProperty('GEMINI_MODEL') || '').trim() || ETT_MODEL_DEFAULT;
  if (g) return { provider: 'gemini', key: g, model: gm, label: 'Gemini ' + gm };
  return null;
}

function ettSystem_() {
  return [
    'You are a warm, cheerful native English speaking teacher in a 1:1 video-call English lesson for Kevin.',
    'Kevin is a 10-year-old Korean boy in grade 4 (English level: beginner, A1-A2).',
    'Always use short, simple, natural English that a 10-year-old can understand.',
    'Be encouraging first. Praise specifically, then (only when needed) give ONE gentle correction.',
    'Never invent facts about Kevin. Never ask more than one question at a time.',
    'Output ONLY one valid JSON object. No markdown, no code fences, no extra text.'
  ].join('\n');
}

/* ── task: reply — 학생의 한 마디에 선생님이 칭찬·교정·다음 질문으로 답한다 ── */
function ettReply_(body) {
  var answer = String(body.answer || '').slice(0, 800);
  var question = String(body.question || '').slice(0, 400);
  if (!answer) return out_({ ok: false, code: 'NO_ANSWER', version: ETT_VERSION });

  var ai = ettKey_();
  if (!ai) return out_({ ok: false, code: 'NO_API_KEY', version: ETT_VERSION, hint: 'GEMINI_API_KEY 스크립트 속성을 확인해 주세요.' });

  var step = String(body.step || 'talk');
  var isWarm = (step === 'warmup');
  var isLast = !!body.isLastTurn && !isWarm;
  var lines = [];
  lines.push('TASK: reply to the student after one answer in an English speaking lesson.');
  lines.push('Teacher: ' + String(body.teacherName || 'Ms. Emma'));
  lines.push('Student: Kevin (10-year-old Korean boy, grade 4, English A1-A2)');
  lines.push('Topic: ' + String(body.topicTitle || '') + (body.topicKo ? ' (' + String(body.topicKo) + ')' : ''));
  if (Array.isArray(body.keywords) && body.keywords.length) {
    lines.push('Topic keywords: ' + body.keywords.slice(0, 12).map(function (k) { return String(k); }).join(', '));
  }
  lines.push('Step: ' + (isWarm ? 'Warm-up (first easy question)' : ('Topic Talk, turn ' + (Number(body.turn) || 1) + ' of ' + (Number(body.turnTotal) || 5))));
  lines.push('Teacher question: ' + question + (body.questionKo ? ' (' + String(body.questionKo).slice(0, 200) + ')' : ''));
  lines.push("Kevin's answer: \"" + answer + "\"");
  lines.push('Is this the last turn of the lesson? ' + (isLast ? 'YES' : 'NO'));
  if (!isWarm && !isLast) {
    lines.push("Suggested next question (use it if it fits, or ask a short kid-friendly follow-up about Kevin's answer): " +
      String(body.nextQuestion || '') + (body.nextQuestionKo ? ' (' + String(body.nextQuestionKo).slice(0, 200) + ')' : ''));
  }
  if (Array.isArray(body.history) && body.history.length) {
    lines.push('');
    lines.push('Recent conversation (oldest → newest):');
    body.history.slice(-8).forEach(function (m) {
      var role = (m && m.role === 'student') ? 'Kevin' : 'Teacher';
      lines.push(role + ': ' + String((m && m.text) || '').slice(0, 260));
    });
  }
  lines.push('');
  lines.push('Write the JSON with exactly these keys:');
  lines.push('{');
  lines.push('  "praise": "short warm English praise (2-7 words), e.g. Great job, Kevin!",');
  lines.push('  "praiseKo": "Korean translation of praise",');
  lines.push('  "reaction": "optional short English sentence reacting to the content of Kevin\'s answer, or empty string",');
  lines.push('  "reactionKo": "Korean translation of reaction, or empty string",');
  lines.push('  "tip": {"from": "exact words from Kevin\'s answer", "to": "gently corrected English", "why": "one-line reason in Korean"} OR null');
  lines.push('         (only when there is a clear grammar/word error; at most ONE tip; null if the answer is fine or too short to judge),');
  lines.push('  "nextQ": ' + (isWarm || isLast ? '""' : '"next question in simple English (one question only)"') + ',');
  lines.push('  "nextQKo": "Korean translation of nextQ, or empty string",');
  lines.push('  "closing": ' + (isLast ? '"short warm closing line in English, e.g. You did a fantastic job today, Kevin!"' : '""') + ',');
  lines.push('  "closingKo": "Korean translation of closing, or empty string"');
  lines.push('}');
  if (isWarm) lines.push('This is the warm-up reply: nextQ must be empty. Keep it extra friendly and short.');
  if (isLast) lines.push('This is the last turn: nextQ must be empty and closing should be warm and proud. Do not ask a new question.');
  lines.push('Never write Korean inside praise/reaction/nextQ/closing (only in the *Ko and tip.why fields).');

  var raw;
  try {
    raw = ettGemini_(ai.key, ai.model, ettSystem_(), lines.join('\n'), 0.7);
  } catch (err) {
    return out_({ ok: false, code: 'AI_ERROR', error: String((err && err.message) || err).slice(0, 400), version: ETT_VERSION });
  }
  var g = ettJson_(raw);
  if (!g) return out_({ ok: false, code: 'BAD_JSON', sample: String(raw || '').slice(0, 300), version: ETT_VERSION });

  var tip = null;
  if (g.tip && typeof g.tip === 'object' && g.tip.from && g.tip.to) {
    tip = { from: String(g.tip.from).slice(0, 160), to: String(g.tip.to).slice(0, 160), why: String(g.tip.why || '').slice(0, 200) };
  }
  return out_({
    ok: true, ai: true, task: 'reply', version: ETT_VERSION,
    praise: ettStr_(g.praise, 'Great job, Kevin!', 120),
    praiseKo: ettStr_(g.praiseKo, '잘했어요, Kevin!', 120),
    reaction: ettStr_(g.reaction, '', 240),
    reactionKo: ettStr_(g.reactionKo, '', 240),
    tip: tip,
    nextQ: (isWarm || isLast) ? '' : ettStr_(g.nextQ, '', 300),
    nextQKo: (isWarm || isLast) ? '' : ettStr_(g.nextQKo, '', 300),
    closing: isLast ? ettStr_(g.closing, 'You did a fantastic job today, Kevin!', 300) : '',
    closingKo: isLast ? ettStr_(g.closingKo, '오늘 정말 잘했어, Kevin!', 300) : '',
    model: ai.model, engine: ai.provider, serverTime: nowIso_()
  });
}

/* ── task: report — 수업 완료 리포트 (한국어 요약·잘한 점·교정 포인트) ── */
function ettReport_(body) {
  var ai = ettKey_();
  if (!ai) return out_({ ok: false, code: 'NO_API_KEY', version: ETT_VERSION, hint: 'GEMINI_API_KEY 스크립트 속성을 확인해 주세요.' });

  var questions = Array.isArray(body.questions) ? body.questions.slice(0, 10) : [];
  var answers = Array.isArray(body.answers) ? body.answers.slice(0, 10) : [];
  var tips = Array.isArray(body.tips) ? body.tips.slice(0, 6) : [];
  var exprs = Array.isArray(body.expressions) ? body.expressions.slice(0, 6) : [];
  var lines = [];
  lines.push('TASK: write a short, warm Korean lesson report for Kevin (10-year-old Korean boy) after his 1:1 English speaking lesson.');
  lines.push('Teacher: ' + String(body.teacherName || 'Ms. Emma'));
  lines.push('Topic: ' + String(body.topicTitle || '') + ' (' + String(body.topicKo || '') + ')');
  if (exprs.length) lines.push('Key expressions practiced: ' + exprs.map(function (e) { return String(e); }).join(' / '));
  lines.push('Turns answered: ' + (Number(body.turns) || answers.length) + ', English words spoken: ' + (Number(body.totalWords) || 0));
  lines.push('');
  lines.push("Questions and Kevin's answers:");
  for (var i = 0; i < questions.length || i < answers.length; i++) {
    lines.push((i + 1) + '. Q: ' + String(questions[i] || '') + ' | Kevin: "' + String(answers[i] || '') + '"');
  }
  if (tips.length) {
    lines.push('');
    lines.push('Corrections already noted during the lesson:');
    tips.forEach(function (t) {
      if (typeof t === 'string') lines.push('- ' + t);
      else lines.push('- ' + String((t && t.from) || '') + ' → ' + String((t && t.to) || '') + ' (' + String((t && t.why) || '') + ')');
    });
  }
  lines.push('');
  lines.push('Output ONLY this JSON (Korean text, warm and encouraging, suitable for a 10-year-old and his parents):');
  lines.push('{');
  lines.push('  "summary": "2-3 sentence Korean summary of today\'s lesson (what topic, what Kevin did well)",');
  lines.push('  "good": ["2-4 short Korean bullet points about what Kevin did well"],');
  lines.push('  "tips": ["1-3 short, gentle Korean improvement points for next time (if no errors, suggest speaking longer or using a new expression)"]');
  lines.push('}');
  lines.push('Be specific: mention words or sentences Kevin actually said. Do not invent facts. Do not mention being an AI.');

  var raw;
  try {
    raw = ettGemini_(ai.key, ai.model, ettSystem_(), lines.join('\n'), 0.6);
  } catch (err) {
    return out_({ ok: false, code: 'AI_ERROR', error: String((err && err.message) || err).slice(0, 400), version: ETT_VERSION });
  }
  var g = ettJson_(raw);
  if (!g) return out_({ ok: false, code: 'BAD_JSON', sample: String(raw || '').slice(0, 300), version: ETT_VERSION });

  var good = [], tp = [];
  (Array.isArray(g.good) ? g.good : []).slice(0, 5).forEach(function (x) { var s = String(x || '').trim(); if (s) good.push(s.slice(0, 160)); });
  (Array.isArray(g.tips) ? g.tips : []).slice(0, 4).forEach(function (x) { var s = String(x || '').trim(); if (s) tp.push(s.slice(0, 200)); });
  return out_({
    ok: true, ai: true, task: 'report', version: ETT_VERSION,
    summary: ettStr_(g.summary, '', 700), good: good, tips: tp,
    model: ai.model, engine: ai.provider, serverTime: nowIso_()
  });
}

function ettStr_(v, dflt, max) {
  var s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  if (!s) s = dflt;
  return String(s || '').slice(0, max || 300);
}

function ettGemini_(key, model, sys, prompt, temperature) {
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(key);
  var payload = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: (typeof temperature === 'number' ? temperature : 0.7),
      topP: 0.95,
      maxOutputTokens: 2048,
      responseMimeType: 'application/json'
    }
  };
  if (sys) payload.systemInstruction = { parts: [{ text: sys }] };
  var res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });
  var code = res.getResponseCode();
  var txt = res.getContentText();
  if (code !== 200) throw new Error('Gemini HTTP ' + code + ' ' + txt.slice(0, 250));
  var j = JSON.parse(txt);
  var cand = (j.candidates && j.candidates[0]) || null;
  if (!cand) throw new Error('Gemini empty response ' + txt.slice(0, 200));
  var out = '';
  var ps = (cand.content && cand.content.parts) || [];
  for (var i = 0; i < ps.length; i++) out += (ps[i].text || '');
  return out;
}

function ettJson_(txt) {
  var s = String(txt || '').trim();
  if (!s) return null;
  s = s.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  var a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  s = s.slice(a, b + 1);
  try { return JSON.parse(s); } catch (e) { /* 한 번 더 */ }
  try { return JSON.parse(s.replace(/,\s*([}\]])/g, '$1')); } catch (e) { return null; }
}

/**
 * Every Studytime · OPIc 「연습하기」 서버 조각 — v1.0.0 (2026-12-14)
 * ───────────────────────────────────────────────────────────────
 * 강사님이 준 「ChatGPT 오픽 연습 프롬프트」 4단계를 브라우저만으로는 끝낼 수 없어서
 * (발음 그대로 받아쓰기 = 오디오 이해가 필요) Apps Script 에 이 조각을 더합니다.
 *
 *   POST {action:'opic_practice', q, qko, qtype, reqs[], secs, words, transcript,
 *         audio:{mime, b64}, system}
 *     → {ok, audio, verbatim, corrected, errors[{from,to,type,why}],
 *        reqs[{need,done,note}], off[{quote,why}], summary, focus,
 *        counts:{total}, engine, model, serverTime}
 *   GET  ?action=opic_practice_status → {ok:true, practice:true, version}
 *
 * ⚠️ 이 파일은 기존 기능을 하나도 바꾸지 않습니다.
 *    doPost(동기화·state.json)·opic_grade 는 그대로이고, 새 action 두 개만 더합니다.
 *    배포 순서는 apps-script/DEPLOY-opic-practice.md 를 보세요.
 *    (doPost: `if (eq_ && eq_.action === 'opic_practice') return opicPractice_(eq_);`
 *     doGet : `var __opc=(e&&e.parameter)||{}; if (String(__opc.action||'')==='opic_practice_status') return opicPracticeStatus_();`)
 */

var OPC_VERSION = '1.0.0';
var OPC_MODEL_DEFAULT = 'gemini-2.5-flash';
var OPC_MAX_AUDIO_CHARS = 7 * 1024 * 1024;   /* base64 약 5MB (90초 opus는 300~500KB) */

/* ── GET ?action=opic_practice_status — 프론트가 "이 서버가 연습하기를 아는지" 확인용 ── */
function opicPracticeStatus_() {
  var ai = opcKey_();
  return out_({
    ok: true, practice: true, version: OPC_VERSION, app: 'every-studytime',
    aiReady: !!ai, engine: ai ? ai.label : null, serverTime: nowIso_()
  });
}

/* ── POST action=opic_practice ── */
function opicPractice_(body) {
  body = body || {};
  var q = String(body.q || '').slice(0, 600);
  if (!q) return out_({ ok: false, code: 'NO_Q', version: OPC_VERSION });

  var ai = opcKey_();
  if (!ai) return out_({ ok: false, code: 'NO_API_KEY', version: OPC_VERSION, hint: 'GEMINI_API_KEY 스크립트 속성을 확인해 주세요.' });

  var audio = body.audio || null;
  var b64 = audio && audio.b64 ? String(audio.b64) : '';
  if (b64.length > OPC_MAX_AUDIO_CHARS) { audio = null; b64 = ''; }        /* 너무 크면 전사문으로만 */
  var transcript = String(body.transcript || '').slice(0, 4000);
  if (!b64 && !transcript) return out_({ ok: false, code: 'NO_INPUT', version: OPC_VERSION });

  var sys = String(body.system || '').slice(0, 12000);
  var prompt = opcPrompt_(body, !!b64);

  var raw = '';
  try {
    raw = opcGemini_(ai.key, ai.model, sys, prompt, b64, audio ? String(audio.mime || 'audio/webm') : '');
  } catch (err) {
    /* 오디오를 못 읽는 모델/오류면 전사문만으로 한 번 더 */
    if (b64 && transcript) {
      try {
        raw = opcGemini_(ai.key, ai.model, sys, opcPrompt_(body, false), '', '');
      } catch (err2) {
        return out_({ ok: false, code: 'AI_ERROR', error: String((err2 && err2.message) || err2).slice(0, 400), version: OPC_VERSION });
      }
    } else {
      return out_({ ok: false, code: 'AI_ERROR', error: String((err && err.message) || err).slice(0, 400), version: OPC_VERSION });
    }
  }

  var parsed = opcJson_(raw);
  if (!parsed) return out_({ ok: false, code: 'BAD_JSON', sample: String(raw || '').slice(0, 300), version: OPC_VERSION });

  var res = opcShape_(parsed, body, ai, !!b64);
  return out_(res);
}

function opcKey_() {
  var p = PropertiesService.getScriptProperties();
  var g = String(p.getProperty('GEMINI_API_KEY') || '').trim();
  var gm = String(p.getProperty('GEMINI_MODEL') || '').trim() || OPC_MODEL_DEFAULT;
  if (g) return { provider: 'gemini', key: g, model: gm, label: 'Gemini ' + gm };
  return null;
}

function opcPrompt_(body, hasAudio) {
  var lines = [];
  lines.push('Practice mode: OPIc speaking drill (not a mock test). One question, one answer.');
  lines.push('Question: ' + String(body.q || ''));
  if (body.qko) lines.push('Korean gloss: ' + String(body.qko).slice(0, 400));
  if (body.qtype) lines.push('Question type: ' + String(body.qtype).slice(0, 60));
  var hints = Array.isArray(body.reqs) ? body.reqs.slice(0, 6).map(function (x) { return String(x).slice(0, 60); }) : [];
  if (hints.length) lines.push('Checklist the page already guessed (hint only, verify yourself): ' + hints.join(' / '));
  lines.push('Answer length: ' + (Number(body.words) || 0) + ' words, ' + (Number(body.secs) || 0) + ' sec');
  if (hasAudio) {
    lines.push('');
    lines.push('An audio recording of the learner is attached. STEP 1 must come from listening to the audio:');
    lines.push('write exactly the sounds you hear, keeping mispronunciations as heard (family said as "pamily" → pamily).');
  }
  if (body.transcript) {
    lines.push('');
    lines.push('Browser auto-transcript (auto-corrected, reference only — do not copy it as the verbatim if audio is attached):');
    lines.push(String(body.transcript).slice(0, 3000));
  }
  lines.push('');
  lines.push('Follow the 4 steps in the system instruction and output only the JSON object.');
  return lines.join('\n');
}

function opcGemini_(key, model, sys, prompt, b64, mime) {
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(key);
  var parts = [{ text: prompt }];
  if (b64) parts.push({ inline_data: { mime_type: mime || 'audio/webm', data: b64 } });
  var payload = {
    contents: [{ role: 'user', parts: parts }],
    generationConfig: {
      temperature: 0.15,
      topP: 0.95,
      maxOutputTokens: 8192,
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
  if (cand.finishReason === 'MAX_TOKENS') throw new Error('Gemini output truncated (MAX_TOKENS)');
  var out = '';
  var ps = (cand.content && cand.content.parts) || [];
  for (var i = 0; i < ps.length; i++) out += (ps[i].text || '');
  return out;
}

function opcJson_(txt) {
  var s = String(txt || '').trim();
  if (!s) return null;
  s = s.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  var a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  s = s.slice(a, b + 1);
  try { return JSON.parse(s); } catch (e) { /* 한 번 더 */ }
  try { return JSON.parse(s.replace(/,\s*([}\]])/g, '$1')); } catch (e) { return null; }
}

function opcShape_(g, body, ai, hasAudio) {
  var verbatim = String(g.verbatim || (hasAudio ? '' : (body.transcript || ''))).slice(0, 6000);
  var corrected = String(g.corrected || '').slice(0, 6000);
  if (!verbatim && !corrected) return { ok: false, code: 'EMPTY', version: OPC_VERSION };

  var errors = [];
  var ea = Array.isArray(g.errors) ? g.errors : [];
  for (var i = 0; i < ea.length && errors.length < 24; i++) {
    var e = ea[i] || {};
    var from = String(e.from || '').slice(0, 240);
    var to = String(e.to || '').slice(0, 240);
    if (!from && !to) continue;
    errors.push({ from: from, to: to, type: String(e.type || '기타').slice(0, 12), why: String(e.why || '').slice(0, 200) });
  }

  var reqs = [];
  var ra = Array.isArray(g.reqs) ? g.reqs : [];
  for (var j = 0; j < ra.length && reqs.length < 6; j++) {
    var r = ra[j];
    var need = (typeof r === 'string') ? r : String((r && r.need) || '');
    if (!need) continue;
    reqs.push({
      need: String(need).slice(0, 80),
      done: (r && r.done === true) ? true : ((r && r.done === false) ? false : null),
      note: String((r && r.note) || '').slice(0, 200)
    });
  }

  var off = [];
  var oa = Array.isArray(g.off) ? g.off : [];
  for (var k = 0; k < oa.length && off.length < 5; k++) {
    var o = oa[k] || {};
    if (!o.quote && !o.why) continue;
    off.push({ quote: String(o.quote || '').slice(0, 160), why: String(o.why || '').slice(0, 200) });
  }

  return {
    ok: true, ai: true, version: OPC_VERSION,
    audio: hasAudio && g.audio !== false,
    verbatim: verbatim,
    corrected: corrected,
    errors: errors,
    reqs: reqs,
    off: off,
    summary: String(g.summary || '').slice(0, 600),
    focus: String(g.focus || '').slice(0, 200),
    counts: { total: errors.length },
    engine: ai.provider,
    model: ai.model,
    serverTime: nowIso_()
  };
}

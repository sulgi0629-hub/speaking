function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    if (!verifyToken(body.token)) {
      return jsonResponse({ error: '인증 실패: 유효하지 않은 보안 토큰입니다.' });
    }
    if (body.action === 'analyzePronunciation') {
      return jsonResponse(analyzePronunciationWithGemini(body));
    }
    return jsonResponse({ error: '지원하지 않는 POST 액션입니다.' });
  } catch (err) {
    return jsonResponse({ error: err.message || String(err) });
  }
}

function verifyToken(reqToken) {
  const saved = PropertiesService.getScriptProperties().getProperty('API_TOKEN');
  if (!saved) return true;
  return String(reqToken || '').trim() === String(saved).trim();
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function analyzePronunciationWithGemini(body) {
  const apiKey = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!apiKey) return { error: '스크립트 속성에 GEMINI_API_KEY가 없습니다.' };

  const target = String(body.target || '').trim();
  const audioBase64 = String(body.audioBase64 || '').trim();
  const mimeType = String(body.mimeType || 'audio/webm').split(';')[0];

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey.trim()}`;
  const prompt = `너는 한국인 영어 학습자를 지도하는 원어민 발음 코치야.
첨부된 오디오는 사용자가 "${target}"을(를) 따라 읽은 녹음이야.
음소(f/p, v/b, r/l, th 등), 강세, 억양, 연음을 분석해서 반드시 JSON으로만 응답해줘.
{"score": 0~100 정수, "spoken": "들린 영어 문장", "missedWords": ["부정확한 단어"], "feedback": "핵심 교정 팁 2문장", "voiceSummary": "TTS용 1문장 코칭"}`;

  const res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true,
    payload: JSON.stringify({
      contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType, data: audioBase64 } }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.2 }
    })
  });

  if (res.getResponseCode() !== 200) return { error: `Gemini API 오류 (HTTP ${res.getResponseCode()})` };
  const text = JSON.parse(res.getContentText()).candidates?.[0]?.content?.parts?.[0]?.text;
  return text ? JSON.parse(text) : { error: '응답 파싱 실패' };
}

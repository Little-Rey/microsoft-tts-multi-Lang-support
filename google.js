import {
  str,
  num,
  clamp,
  cleanText,
  splitText,
  resolveLang,
  pickVoice,
  requestAudio,
  joinAudio,
  b64ToBytes,
  fail,
} from "./core.js";

function googleFormatName(enc) {
  const e = String(enc).toUpperCase();
  if (e === "LINEAR16") return "wav";
  if (e === "OGG_OPUS") return "opus";
  return "mp3";
}

// Google 的语言码与通用 BCP-47 不完全一致（阿拉伯语是 ar-XA，粤语是 yue-HK）
const GOOGLE_LANGCODE = {
  "zh-CN": "cmn-CN",
  "zh-TW": "cmn-TW",
  "zh-HK": "yue-HK",
  "ar-SA": "ar-XA",
  "ar-Arab": "ar-XA",
  "ar-EG": "ar-XA",
  "cmn-Hans": "cmn-CN",
  "cmn-Hant": "cmn-TW",
};

function googleLangCode(lang) {
  return GOOGLE_LANGCODE[lang] || lang;
}

export async function ttsGoogle(text, language, options) {
  const cfg = options.config || {};
  const manggo = options.manggo;
  const key = str(cfg.apiKey);
  if (!key) throw fail(manggo, "secretKey", "请先填写 Google API 密钥");

  const input = cleanText(text);
  if (!input) throw fail(manggo, "param", "没有需要朗读的文本");

  const lang = resolveLang(cfg.language, language, input);
  const langCode = googleLangCode(lang);
  const voice = pickVoice("google", lang, cfg.voice, true);
  if (!voice) {
    throw fail(
      manggo,
      "unsupportedLanguage",
      `Google 没有「${lang}」的默认音色，请在设置里填写发音人（如 cmn-CN-Wavenet-A）`
    );
  }

  const enc = str(cfg.audioEncoding) || "MP3";
  const format = googleFormatName(enc);
  const audioConfig = {
    audioEncoding: enc,
    // 官方 AudioConfig：speakingRate [0.25, 2.0]、pitch [-20.0, 20.0]
    speakingRate: clamp(num(cfg.speakingRate, 1), 0.25, 2),
    pitch: clamp(num(cfg.pitch, 0), -20, 20),
  };
  const url = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(key)}`;

  const parts = [];
  // input.text 单次上限 5000 字节，留出余量
  for (const chunk of splitText(input, 4500)) {
    parts.push(await googleChunk(options, url, chunk, { langCode, voice, audioConfig }));
  }

  return { bytes: joinAudio(parts, format, manggo, "Google 语音"), format };
}

// 音色名不一定存在（各语区档位不同），只在服务端明确说"音色无效"时退回只给语言码
async function googleChunk(options, url, chunk, { langCode, voice, audioConfig }) {
  const manggo = options.manggo;
  const variants = [{ languageCode: langCode, name: voice }, { languageCode: langCode }];
  let lastError = null;

  for (const hint of variants) {
    try {
      const bytes = await requestAudio(options, {
        url,
        label: "Google 语音",
        timeoutMs: 20000,
        attempts: 2,
        init: {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ input: { text: chunk }, voice: hint, audioConfig }),
        },
      });
      let json = null;
      try {
        json = JSON.parse(new TextDecoder().decode(bytes));
      } catch (_) {
        json = null;
      }
      const b64 = json && json.audioContent;
      if (!b64) throw fail(manggo, "api", "Google 未返回音频，请检查音色名与语言是否匹配");
      return b64ToBytes(b64);
    } catch (e) {
      lastError = e;
      if (e && e.type === "unsupportedLanguage") continue;
      throw e;
    }
  }
  throw lastError || fail(manggo, "api", "Google 语音合成失败");
}

export async function validateGoogle(options) {
  const cfg = options.config || {};
  const manggo = options.manggo;
  const key = str(cfg.apiKey);
  if (!key) throw fail(manggo, "secretKey", "请先填写 Google API 密钥");

  const bytes = await requestAudio(options, {
    url: `https://texttospeech.googleapis.com/v1/voices?key=${encodeURIComponent(key)}`,
    label: "Google 语音",
    timeoutMs: 15000,
    attempts: 2,
    init: { method: "GET" },
  });

  let json = null;
  try {
    json = JSON.parse(new TextDecoder().decode(bytes));
  } catch (_) {
    json = null;
  }
  if (!json || !Array.isArray(json.voices)) throw fail(manggo, "api", "Google 返回的音色列表格式异常");

  const lang = resolveLang(cfg.language, "zh-CN", "");
  const code = googleLangCode(lang).toLowerCase();
  const hit = json.voices.filter((v) =>
    Array.isArray(v.languageCodes)
      ? v.languageCodes.some((c) => String(c).toLowerCase() === code)
      : false
  );
  return {
    result: true,
    message:
      `连接正常：可用音色 ${json.voices.length} 个` +
      (hit.length ? `，${code} 有 ${hit.length} 个` : `，但没有 ${code} 的音色，请改选语言`),
  };
}

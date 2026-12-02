function net(options) {
  const u = options && options.utils;
  if (u && typeof u.fetch === "function") return u.fetch.bind(u);
  return fetch;
}

function fail(manggo, type, message, extra) {
  const opts = {};
  if (extra && extra.link) opts.troubleshootingLink = extra.link;
  if (extra && extra.addition) opts.addition = extra.addition;
  if (manggo && typeof manggo.ServiceError === "function") {
    return new manggo.ServiceError(type, message, opts);
  }
  return new Error(message);
}

function num(v, dflt) {
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? n : dflt;
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function str(v) {
  return v === null || v === undefined ? "" : String(v).trim();
}

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Manggo 用的是 zh-Hans / zh-Hant 这类 BCP-47 变体，语音服务要的是 zh-CN / zh-TW
const LANG_BASE = {
  zh: "zh-CN", en: "en-US", ja: "ja-JP", ko: "ko-KR", de: "de-DE", fr: "fr-FR",
  es: "es-ES", it: "it-IT", pt: "pt-BR", ru: "ru-RU", uk: "uk-UA", vi: "vi-VN",
  id: "id-ID", ms: "ms-MY", th: "th-TH", tr: "tr-TR", ar: "ar-SA", hi: "hi-IN",
  nl: "nl-NL", pl: "pl-PL", sv: "sv-SE", cs: "cs-CZ", da: "da-DK", fi: "fi-FI",
  nb: "nb-NO", el: "el-GR", he: "he-IL", hu: "hu-HU", ro: "ro-RO", sk: "sk-SK",
  bg: "bg-BG", hr: "hr-HR", ca: "ca-ES", fil: "fil-PH", sw: "sw-KE", af: "af-ZA",
};

const LANG_EXACT = {
  "zh-hans": "zh-CN", "zh-cn": "zh-CN", "zh-sg": "zh-CN", "cmn-hans": "zh-CN",
  "zh-hant": "zh-TW", "zh-tw": "zh-TW",
  "zh-hk": "zh-HK", "zh-mo": "zh-HK",
  "pt-pt": "pt-PT", "pt-br": "pt-BR",
  "en-gb": "en-GB", "en-us": "en-US", "en-au": "en-AU", "en-ca": "en-CA",
  "en-in": "en-IN", "en-nz": "en-NZ", "en-ie": "en-IE", "en-za": "en-ZA",
  "es-mx": "es-MX", "es-us": "es-US", "fr-ca": "fr-CA", "de-at": "de-AT",
  "de-ch": "de-CH", "ar-eg": "ar-EG", "fil-ph": "fil-PH",
};

function canonicalLang(raw) {
  const s = str(raw).toLowerCase().replace(/_/g, "-");
  if (!s || s === "auto" || s === "automatic" || s === "default") return "";
  if (LANG_EXACT[s]) return LANG_EXACT[s];
  const parts = s.split("-");
  const base = parts[0];
  if (parts.length === 1) return LANG_BASE[base] || "";
  const out = [base];
  for (let i = 1; i < parts.length; i++) {
    const p = parts[i];
    if (/^\d{3}$/.test(p)) out.push(p);
    else if (p.length === 2) out.push(p.toUpperCase());
    else if (p.length === 4) out.push(p.charAt(0).toUpperCase() + p.slice(1));
    else out.push(p);
  }
  const code = out.join("-");
  return LANG_EXACT[code.toLowerCase()] || code;
}

function guessLang(text) {
  const s = String(text || "");
  if (/[\u3040-\u30ff]/.test(s)) return "ja-JP";
  if (/[\uac00-\ud7af]/.test(s)) return "ko-KR";
  if (/[\u4e00-\u9fff]/.test(s)) return "zh-CN";
  if (/[\u0400-\u04ff]/.test(s)) return "ru-RU";
  if (/[\u0e00-\u0e7f]/.test(s)) return "th-TH";
  if (/[\u0600-\u06ff]/.test(s)) return "ar-SA";
  if (/[\u0590-\u05ff]/.test(s)) return "he-IL";
  // 拉丁字母语系靠虚词区分，避免印尼语/葡语被当成英语念
  if (countMatches(s, /\b(yang|dan|dengan|untuk|tidak|ini|itu|dari|akan|sudah|bisa|apa|kabar|selamat|terima|kasih|saya|kami|mereka|adalah|pada|juga|atau|karena|kalau|banyak|sangat)\b/gi) >= 2) {
    return "id-ID";
  }
  if (countMatches(s, /\b(não|que|para|com|uma|dos|das|por|mais|como|você|está|são|tem|foi|isso|aqui|obrigado)\b/gi) >= 2) {
    return "pt-BR";
  }
  return "en-US";
}

function countMatches(s, re) {
  const m = s.match(re);
  return m ? m.length : 0;
}

// 优先级：配置显式选择 > Manggo 传入 > 文本推测；配置里选了就不再猜
function resolveLang(cfgLang, passedLang, text) {
  return canonicalLang(cfgLang) || canonicalLang(passedLang) || guessLang(text);
}

function b64ToBytes(b64) {
  const s = String(b64 || "").replace(/\s+/g, "");
  if (!s) return new Uint8Array(0);
  if (typeof Buffer !== "undefined" && typeof Buffer.from === "function") {
    const buf = Buffer.from(s, "base64");
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const out = [];
  let buffer = 0, bits = 0;
  for (const ch of s) {
    if (ch === "=") break;
    const idx = chars.indexOf(ch);
    if (idx < 0) continue;
    buffer = (buffer << 6) | idx;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((buffer >> bits) & 0xff);
    }
  }
  return new Uint8Array(out);
}

// Google 单次 input.text 上限 5000 字节，Azure 的 SSML 也有限制，切到安全值并优先在句末断开
const MAX_CHUNK_BYTES = 3500;

function utf8Width(ch) {
  const cp = ch.codePointAt(0) || 0;
  if (cp <= 0x7f) return 1;
  if (cp <= 0x7ff) return 2;
  if (cp <= 0xffff) return 3;
  return 4;
}

// 控制字符、孤立代理项和非字符会让 SSML / JSON 请求直接被拒，先清掉
function cleanText(input) {
  const s = String(input ?? "");
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const next = s.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        out += s[i] + s[i + 1];
        i++;
      }
      continue;
    }
    if (c >= 0xdc00 && c <= 0xdfff) continue;
    if (c === 0xfffe || c === 0xffff) continue;
    if (c < 0x20 && c !== 0x09 && c !== 0x0a && c !== 0x0d) {
      out += " ";
      continue;
    }
    out += s[i];
  }
  return out.replace(/[ \t]{2,}/g, " ").trim();
}

function splitText(text, maxBytes) {
  const limit = maxBytes || MAX_CHUNK_BYTES;
  const parts = [];
  let buf = "";
  let size = 0;
  let cut = 0;
  let cutSize = 0;

  for (const ch of text) {
    const width = utf8Width(ch);
    if (size + width > limit && buf) {
      const at = cut || buf.length;
      const head = buf.slice(0, at);
      if (head.trim()) parts.push(head);
      buf = buf.slice(at);
      size -= cut ? cutSize : size;
      cut = 0;
      cutSize = 0;
    }
    buf += ch;
    size += width;
    if (size >= limit / 2 && /[\s.!?。！？；;，,、\n]/.test(ch)) {
      cut = buf.length;
      cutSize = size;
    }
  }
  if (buf.trim()) parts.push(buf);
  return parts;
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

function deadlineSignal(external, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  let listener = null;
  if (external && typeof external.addEventListener === "function") {
    if (external.aborted) ctrl.abort();
    else {
      listener = () => ctrl.abort();
      external.addEventListener("abort", listener, { once: true });
    }
  }
  return {
    signal: ctrl.signal,
    release() {
      clearTimeout(timer);
      if (listener && typeof external.removeEventListener === "function") {
        external.removeEventListener("abort", listener);
      }
    },
  };
}

function errorMessage(e) {
  return e && e.message ? String(e.message) : String(e);
}

async function readErrorBody(res) {
  let raw = "";
  try {
    raw = await res.text();
  } catch (_) {
    raw = "";
  }
  let message = String(raw || "").slice(0, 300);
  let code = "";
  try {
    const json = JSON.parse(raw);
    const err = (json && (json.error || json.Error)) || null;
    if (err) {
      code = String(err.code || err.Code || err.status || "");
      message = String(err.message || err.Message || message);
    }
  } catch (_) {}
  return { code, message: message.trim() };
}

function apiError(manggo, res, label, body) {
  const { code, message } = body;
  const detail = message ? `：${message}` : "";
  if (res.status === 401 || res.status === 403) {
    return fail(manggo, "secretKey", `${label} 鉴权失败（HTTP ${res.status}），请检查密钥${detail}`);
  }
  if (res.status === 429) {
    return fail(manggo, "api", `${label} 请求过于频繁或配额已用尽（HTTP 429），请稍后再试${detail}`);
  }
  const hint = `${code} ${message}`.toLowerCase();
  if (
    /unsupported|invalid|not ?found|does not exist/.test(hint) &&
    /voice|language|locale|name|code/.test(hint)
  ) {
    return fail(manggo, "unsupportedLanguage", `${label} 不支持该语言或音色，请在设置里换一个${detail}`);
  }
  if (res.status >= 500) {
    return fail(manggo, "network", `${label} 服务暂时不可用（HTTP ${res.status}），请稍后重试${detail}`);
  }
  return fail(manggo, "api", `${label} 返回 HTTP ${res.status}${detail}`);
}

function retryAfterMs(res, fallback) {
  try {
    const raw = res.headers && res.headers.get ? res.headers.get("retry-after") : "";
    const secs = parseInt(String(raw || ""), 10);
    if (Number.isFinite(secs) && secs >= 0) return Math.min(secs * 1000, 2000);
  } catch (_) {}
  return fallback;
}

// 统一处理超时、取消、重试与错误映射，只返回成功的响应体
async function requestAudio(options, { url, init, label, timeoutMs, attempts }) {
  const manggo = options.manggo;
  const tries = attempts || 3;
  let lastError = null;

  for (let attempt = 0; attempt < tries; attempt++) {
    const gate = deadlineSignal(options.signal, timeoutMs || 20000);
    let res;
    try {
      res = await net(options)(url, { ...init, signal: gate.signal });
    } catch (e) {
      gate.release();
      if (options.signal && options.signal.aborted) {
        throw fail(manggo, "network", `${label} 请求已取消`);
      }
      lastError = fail(manggo, "network", `${label} 连接失败：${errorMessage(e)}`);
      if (attempt < tries - 1) {
        await delay(300 * (attempt + 1));
        continue;
      }
      throw lastError;
    }

    try {
      if (res.ok) return new Uint8Array(await res.arrayBuffer());
      const body = await readErrorBody(res);
      lastError = apiError(manggo, res, label, body);
      if (res.status === 429 && attempt < tries - 1) {
        await delay(retryAfterMs(res, 800));
        continue;
      }
      if (res.status >= 500 && attempt < tries - 1) {
        await delay(300 * (attempt + 1));
        continue;
      }
      throw lastError;
    } finally {
      gate.release();
    }
  }
  throw lastError || fail(manggo, "api", `${label} 合成失败`);
}

function concatBytes(parts) {
  const total = parts.reduce((n, b) => n + b.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const b of parts) {
    out.set(b, at);
    at += b.length;
  }
  return out;
}

// 每个 WAV 片段都带 RIFF 头，合并时保留第一份 fmt、拼接全部 data
function wavBytes(parts) {
  let fmt = null;
  const data = [];
  for (const part of parts) {
    if (part.length < 12) throw new Error("片段过短");
    if (String.fromCharCode(part[0], part[1], part[2], part[3]) !== "RIFF") {
      throw new Error("不是 RIFF 数据");
    }
    const view = new DataView(part.buffer, part.byteOffset, part.byteLength);
    let off = 12;
    while (off + 8 <= part.length) {
      const id = String.fromCharCode(part[off], part[off + 1], part[off + 2], part[off + 3]);
      const size = view.getUint32(off + 4, true);
      const start = off + 8;
      const end = Math.min(start + size, part.length);
      if (id === "fmt " && !fmt) fmt = part.slice(start, end);
      if (id === "data") data.push(part.slice(start, end));
      off = start + size + (size % 2);
    }
  }
  if (!fmt || !data.length) throw new Error("WAV 结构不完整");
  const dataLength = data.reduce((n, b) => n + b.length, 0);
  const pad = fmt.length % 2;
  const total = 12 + 8 + fmt.length + pad + 8 + dataLength;
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);
  const tag = (name, at) => {
    for (let i = 0; i < 4; i++) out[at + i] = name.charCodeAt(i);
  };
  tag("RIFF", 0);
  view.setUint32(4, total - 8, true);
  tag("WAVE", 8);
  tag("fmt ", 12);
  view.setUint32(16, fmt.length, true);
  out.set(fmt, 20);
  let at = 20 + fmt.length + pad;
  tag("data", at);
  view.setUint32(at + 4, dataLength, true);
  at += 8;
  for (const chunk of data) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

function joinAudio(parts, format, manggo, label) {
  if (parts.length <= 1) return parts[0] || new Uint8Array(0);
  if (format === "mp3") return concatBytes(parts);
  if (format === "wav") {
    try {
      return wavBytes(parts);
    } catch (e) {
      throw fail(manggo, "api", `${label} 的分片音频无法合并（${errorMessage(e)}），请把输出格式改为 MP3`);
    }
  }
  throw fail(manggo, "api", `文本较长需要分片，${String(format).toUpperCase()} 格式无法拼接，请把输出格式改为 MP3`);
}

const VOICES = {
  azure: {
    "zh-CN": "zh-CN-XiaoxiaoNeural",
    "zh-TW": "zh-TW-HsiaoChenNeural",
    "en-US": "en-US-JennyNeural",
    "en-GB": "en-GB-SoniaNeural",
    "ja-JP": "ja-JP-NanamiNeural",
    "ko-KR": "ko-KR-SunHiNeural",
    "id-ID": "id-ID-GadisNeural",
    "fr-FR": "fr-FR-DeniseNeural",
    "de-DE": "de-DE-KatjaNeural",
    "es-ES": "es-ES-ElviraNeural",
    "ru-RU": "ru-RU-SvetlanaNeural",
    "pt-BR": "pt-BR-FranciscaNeural",
    "it-IT": "it-IT-ElsaNeural",
    "vi-VN": "vi-VN-HoaiMyNeural",
    "th-TH": "th-TH-PremwadeeNeural",
    "tr-TR": "tr-TR-EmelNeural",
    "ar-SA": "ar-SA-ZariyahNeural",
    "hi-IN": "hi-IN-SwaraNeural",
  },
  google: {
    "zh-CN": "cmn-CN-Wavenet-A",
    "zh-TW": "cmn-TW-Wavenet-A",
    "zh-HK": "yue-HK-Standard-A",
    "en-US": "en-US-Wavenet-F",
    "en-GB": "en-GB-Wavenet-A",
    "ja-JP": "ja-JP-Wavenet-B",
    "ko-KR": "ko-KR-Wavenet-A",
    "id-ID": "id-ID-Wavenet-A",
    "fr-FR": "fr-FR-Wavenet-F",
    "de-DE": "de-DE-Wavenet-G",
    "es-ES": "es-ES-Wavenet-E",
    "ru-RU": "ru-RU-Wavenet-A",
    "pt-BR": "pt-BR-Wavenet-A",
    "it-IT": "it-IT-Wavenet-E",
    "vi-VN": "vi-VN-Wavenet-A",
    "th-TH": "th-TH-Neural2-C",
    "tr-TR": "tr-TR-Wavenet-A",
    "ar-SA": "ar-XA-Wavenet-A",
    "hi-IN": "hi-IN-Wavenet-A",
  },

};

// lang 需已归一化；strict 时不退回英语，返回 "" 交由调用方报错
function pickVoice(kind, lang, configured, strict) {
  const explicit = str(configured);
  if (explicit) return explicit;
  const table = VOICES[kind] || {};
  if (table[lang]) return table[lang];
  const base = String(lang || "").split("-")[0];
  for (const key of Object.keys(table)) {
    if (key.split("-")[0] === base) return table[key];
  }
  if (strict) return "";
  return table["en-US"] || "en-US-JennyNeural";
}
export {
  net,
  fail,
  num,
  clamp,
  str,
  esc,
  canonicalLang,
  guessLang,
  resolveLang,
  b64ToBytes,
  cleanText,
  splitText,
  MAX_CHUNK_BYTES,
  delay,
  errorMessage,
  requestAudio,
  concatBytes,
  wavBytes,
  joinAudio,
  VOICES,
  pickVoice,
};

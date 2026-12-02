import { tts as edgeTts } from "./edge-main.js";
import { resolveVoice } from "./edge-voices.js";
import { EDGE_MAJOR_VERSION, TRUSTED_CLIENT_TOKEN } from "./edge-gec.js";
import { str, num, clamp, requestAudio, fail, errorMessage } from "./core.js";

// 三合一沿用「语速 = 倍率」的旧配置，独立版用 ±50% 百分比，这里换算
function edgeSettings(cfg) {
  return {
    autoLanguage: str(cfg.language),
    voice: str(cfg.voice),
    rate: Math.round((clamp(num(cfg.rate, 1), 0.5, 2) - 1) * 100),
    pitch: Math.round(clamp(num(cfg.pitch, 0), -50, 50)),
    volume: Math.round(clamp(num(cfg.volume, 0), -50, 50)),
    outputFormat: str(cfg.outputFormat),
  };
}

export async function ttsEdge(text, language, options) {
  const manggo = options.manggo;
  try {
    return await edgeTts(text, language, {
      config: edgeSettings(options.config || {}),
      signal: options.signal,
    });
  } catch (e) {
    const message = errorMessage(e);
    const type = /不支持语言|没有音色|请输入要朗读|没有需要朗读/.test(message)
      ? "unsupportedLanguage"
      : /没有返回音频|无法识别|大小限制/.test(message)
        ? "api"
        : "network";
    throw fail(manggo, type, message);
  }
}

export async function validateEdge(options) {
  const cfg = options.config || {};
  const manggo = options.manggo;
  const ua =
    `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) ` +
    `Chrome/${EDGE_MAJOR_VERSION}.0.0.0 Safari/537.36 Edg/${EDGE_MAJOR_VERSION}.0.0.0`;

  const bytes = await requestAudio(options, {
    url:
      "https://speech.platform.bing.com/consumer/speech/synthesize/readaloud/voices/list" +
      `?trustedclienttoken=${TRUSTED_CLIENT_TOKEN}`,
    label: "Edge 语音",
    timeoutMs: 15000,
    attempts: 2,
    init: { method: "GET", headers: { "User-Agent": ua, Accept: "*/*" } },
  });

  let list = null;
  try {
    list = JSON.parse(new TextDecoder().decode(bytes));
  } catch (_) {
    list = null;
  }
  if (!Array.isArray(list)) throw fail(manggo, "api", "Edge 返回的音色列表格式异常");

  const tag = str(cfg.language);
  let locale = "zh-CN";
  try {
    locale = resolveVoice(!tag || tag === "auto" ? "zh-Hans" : tag, "连接测试").locale;
  } catch (e) {
    throw fail(manggo, "unsupportedLanguage", errorMessage(e));
  }

  const hit = list.filter((v) => String(v.Locale || "").toLowerCase() === locale.toLowerCase());
  return {
    result: true,
    message:
      `连接正常：可用音色 ${list.length} 个` +
      (hit.length ? `，${locale} 有 ${hit.length} 个` : `，但没有 ${locale} 的音色，请改选语言`),
  };
}

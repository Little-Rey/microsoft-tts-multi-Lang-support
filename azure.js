import {
  str,
  num,
  clamp,
  esc,
  cleanText,
  splitText,
  MAX_CHUNK_BYTES,
  resolveLang,
  pickVoice,
  requestAudio,
  joinAudio,
  fail,
} from "./core.js";

function azureFormatName(fmt) {
  const f = String(fmt).toLowerCase();
  if (f.includes("mp3")) return "mp3";
  if (f.startsWith("riff") || f.includes("wav")) return "wav";
  if (f.includes("opus") || f.includes("ogg")) return "opus";
  if (f.includes("raw")) return "pcm";
  return "mp3";
}

function azureSsml(text, lang, voice, rate, style) {
  const pct = Math.round((clamp(rate, 0.5, 2) - 1) * 100);
  const rateAttr = (pct >= 0 ? "+" : "") + pct + "%";
  const inner = `<prosody rate="${rateAttr}">${esc(text)}</prosody>`;
  const styled = style
    ? `<mstts:express-as style="${esc(style)}">${inner}</mstts:express-as>`
    : inner;
  return (
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" ` +
    `xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="${esc(lang)}">` +
    `<voice name="${esc(voice)}">${styled}</voice></speak>`
  );
}

export async function ttsAzure(text, language, options) {
  const cfg = options.config || {};
  const manggo = options.manggo;
  const key = str(cfg.apiKey);
  const region = str(cfg.region) || "eastasia";
  if (!key) throw fail(manggo, "secretKey", "请先填写 Azure 订阅密钥");
  if (!/^[a-z0-9-]+$/i.test(region)) {
    throw fail(manggo, "param", `Azure 区域格式不对（${region}），应形如 eastasia、westeurope`);
  }

  const input = cleanText(text);
  if (!input) throw fail(manggo, "param", "没有需要朗读的文本");

  const lang = resolveLang(cfg.language, language, input);
  const voice = pickVoice("azure", lang, cfg.voice, true);
  if (!voice) {
    throw fail(
      manggo,
      "unsupportedLanguage",
      `Azure 没有「${lang}」的默认音色，请在设置里填写发音人（如 zh-CN-XiaoxiaoNeural）`
    );
  }

  const rate = num(cfg.rate, 1);
  const fmt = str(cfg.outputFormat) || "audio-24khz-48kbitrate-mono-mp3";
  const format = azureFormatName(fmt);
  const style = str(cfg.style);
  const endpoint = `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;

  const parts = [];
  for (const chunk of splitText(input, MAX_CHUNK_BYTES)) {
    const bytes = await requestAudio(options, {
      url: endpoint,
      label: "Azure 语音",
      timeoutMs: 20000,
      init: {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": key,
          "Content-Type": "application/ssml+xml",
          "X-Microsoft-OutputFormat": fmt,
          "User-Agent": "ManggoCloudTTS/2.0",
        },
        body: azureSsml(chunk, lang, voice, rate, style),
      },
    });
    if (bytes.length < 64) {
      throw fail(manggo, "api", `Azure 返回了空音频，请检查音色（${voice}）与语言（${lang}）是否匹配`);
    }
    parts.push(bytes);
  }

  return { bytes: joinAudio(parts, format, manggo, "Azure 语音"), format };
}

export async function validateAzure(options) {
  const cfg = options.config || {};
  const manggo = options.manggo;
  const key = str(cfg.apiKey);
  const region = str(cfg.region) || "eastasia";
  if (!key) throw fail(manggo, "secretKey", "请先填写 Azure 订阅密钥");
  if (!/^[a-z0-9-]+$/i.test(region)) {
    throw fail(manggo, "param", `Azure 区域格式不对（${region}），应形如 eastasia、westeurope`);
  }

  const bytes = await requestAudio(options, {
    url: `https://${region}.tts.speech.microsoft.com/cognitiveservices/voices/list`,
    label: "Azure 语音",
    timeoutMs: 15000,
    attempts: 2,
    init: { method: "GET", headers: { "Ocp-Apim-Subscription-Key": key } },
  });

  let list = null;
  try {
    list = JSON.parse(new TextDecoder().decode(bytes));
  } catch (_) {
    list = null;
  }
  if (!Array.isArray(list)) throw fail(manggo, "api", "Azure 返回的音色列表格式异常");

  const lang = resolveLang(cfg.language, "zh-CN", "");
  const hit = list.filter((v) => String(v.Locale || "").toLowerCase() === lang.toLowerCase());
  return {
    result: true,
    message:
      `连接正常：${region} 区域可用音色 ${list.length} 个` +
      (hit.length ? `，${lang} 有 ${hit.length} 个` : `，但没有 ${lang} 的音色，请改选语言`),
  };
}

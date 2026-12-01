/**
 * Edge 语区与发音人解析
 *
 * 语区表取自 Edge 朗读接口的在线音色列表（318 个音色 / 142 个语区）。
 * Manggo 的语言标识（zh-Hans、en、pt-BR 等）统一归一成 Edge 语区；
 * 旧版本按语言保存的发音人字段仍会被读取，升级不会丢用户选择。
 */

// 语区与默认音色。任何一条都可用 config.voice 覆盖。
const VOICES = {
  "af-ZA": "af-ZA-AdriNeural",
  "am-ET": "am-ET-AmehaNeural",
  "ar-AE": "ar-AE-FatimaNeural",
  "ar-BH": "ar-BH-AliNeural",
  "ar-DZ": "ar-DZ-AminaNeural",
  "ar-EG": "ar-EG-SalmaNeural",
  "ar-IQ": "ar-IQ-BasselNeural",
  "ar-JO": "ar-JO-SanaNeural",
  "ar-KW": "ar-KW-FahedNeural",
  "ar-LB": "ar-LB-LaylaNeural",
  "ar-LY": "ar-LY-ImanNeural",
  "ar-MA": "ar-MA-JamalNeural",
  "ar-OM": "ar-OM-AbdullahNeural",
  "ar-QA": "ar-QA-AmalNeural",
  "ar-SA": "ar-SA-ZariyahNeural",
  "ar-SY": "ar-SY-AmanyNeural",
  "ar-TN": "ar-TN-HediNeural",
  "ar-YE": "ar-YE-MaryamNeural",
  "az-AZ": "az-AZ-BabekNeural",
  "bg-BG": "bg-BG-BorislavNeural",
  "bn-BD": "bn-BD-NabanitaNeural",
  "bn-IN": "bn-IN-BashkarNeural",
  "bs-BA": "bs-BA-VesnaNeural",
  "ca-ES": "ca-ES-EnricNeural",
  "cs-CZ": "cs-CZ-AntoninNeural",
  "cy-GB": "cy-GB-AledNeural",
  "da-DK": "da-DK-ChristelNeural",
  "de-AT": "de-AT-IngridNeural",
  "de-CH": "de-CH-JanNeural",
  "de-DE": "de-DE-TanjaNeural",
  "el-GR": "el-GR-AthinaNeural",
  "en-AU": "en-AU-NatashaNeural",
  "en-CA": "en-CA-ClaraNeural",
  "en-GB": "en-GB-SoniaNeural",
  "en-HK": "en-HK-YanNeural",
  "en-IE": "en-IE-ConnorNeural",
  "en-IN": "en-IN-NeerjaExpressiveNeural",
  "en-KE": "en-KE-AsiliaNeural",
  "en-NG": "en-NG-AbeoNeural",
  "en-NZ": "en-NZ-MitchellNeural",
  "en-PH": "en-PH-JamesNeural",
  "en-SG": "en-SG-LunaNeural",
  "en-TZ": "en-TZ-ElimuNeural",
  "en-US": "en-US-JennyNeural",
  "en-ZA": "en-ZA-LeahNeural",
  "es-AR": "es-AR-ElenaNeural",
  "es-BO": "es-BO-MarceloNeural",
  "es-CL": "es-CL-CatalinaNeural",
  "es-CO": "es-CO-GonzaloNeural",
  "es-CR": "es-CR-JuanNeural",
  "es-CU": "es-CU-BelkysNeural",
  "es-DO": "es-DO-EmilioNeural",
  "es-EC": "es-EC-AndreaNeural",
  "es-ES": "es-ES-ElviraNeural",
  "es-GQ": "es-GQ-JavierNeural",
  "es-GT": "es-GT-AndresNeural",
  "es-HN": "es-HN-CarlosNeural",
  "es-MX": "es-MX-DaliaNeural",
  "es-NI": "es-NI-FedericoNeural",
  "es-PA": "es-PA-MargaritaNeural",
  "es-PE": "es-PE-AlexNeural",
  "es-PR": "es-PR-KarinaNeural",
  "es-PY": "es-PY-MarioNeural",
  "es-SV": "es-SV-LorenaNeural",
  "es-US": "es-US-AlonsoNeural",
  "es-UY": "es-UY-MateoNeural",
  "es-VE": "es-VE-PaolaNeural",
  "et-EE": "et-EE-AnuNeural",
  "fa-IR": "fa-IR-DilaraNeural",
  "fi-FI": "fi-FI-HarriNeural",
  "fil-PH": "fil-PH-AngeloNeural",
  "fr-BE": "fr-BE-CharlineNeural",
  "fr-CA": "fr-CA-ThierryNeural",
  "fr-CH": "fr-CH-ArianeNeural",
  "fr-FR": "fr-FR-DeniseNeural",
  "ga-IE": "ga-IE-ColmNeural",
  "gl-ES": "gl-ES-RoiNeural",
  "gu-IN": "gu-IN-DhwaniNeural",
  "he-IL": "he-IL-AvriNeural",
  "hi-IN": "hi-IN-SwaraNeural",
  "hr-HR": "hr-HR-GabrijelaNeural",
  "hu-HU": "hu-HU-NoemiNeural",
  "id-ID": "id-ID-GadisNeural",
  "is-IS": "is-IS-GudrunNeural",
  "it-IT": "it-IT-ElsaNeural",
  "iu-Cans-CA": "iu-Cans-CA-SiqiniqNeural",
  "iu-Latn-CA": "iu-Latn-CA-SiqiniqNeural",
  "ja-JP": "ja-JP-NanamiNeural",
  "jv-ID": "jv-ID-DimasNeural",
  "ka-GE": "ka-GE-EkaNeural",
  "kk-KZ": "kk-KZ-AigulNeural",
  "km-KH": "km-KH-PisethNeural",
  "kn-IN": "kn-IN-GaganNeural",
  "ko-KR": "ko-KR-SunHiNeural",
  "lo-LA": "lo-LA-ChanthavongNeural",
  "lt-LT": "lt-LT-LeonasNeural",
  "lv-LV": "lv-LV-EveritaNeural",
  "mk-MK": "mk-MK-AleksandarNeural",
  "ml-IN": "ml-IN-MidhunNeural",
  "mn-MN": "mn-MN-BataaNeural",
  "mr-IN": "mr-IN-AarohiNeural",
  "ms-MY": "ms-MY-OsmanNeural",
  "mt-MT": "mt-MT-GraceNeural",
  "my-MM": "my-MM-NilarNeural",
  "nb-NO": "nb-NO-FinnNeural",
  "ne-NP": "ne-NP-HemkalaNeural",
  "nl-BE": "nl-BE-ArnaudNeural",
  "nl-NL": "nl-NL-ColetteNeural",
  "pl-PL": "pl-PL-MarekNeural",
  "ps-AF": "ps-AF-GulNawazNeural",
  "pt-BR": "pt-BR-FranciscaNeural",
  "pt-PT": "pt-PT-RaquelNeural",
  "ro-RO": "ro-RO-AlinaNeural",
  "ru-RU": "ru-RU-SvetlanaNeural",
  "si-LK": "si-LK-SameeraNeural",
  "sk-SK": "sk-SK-LukasNeural",
  "sl-SI": "sl-SI-PetraNeural",
  "so-SO": "so-SO-MuuseNeural",
  "sq-AL": "sq-AL-AnilaNeural",
  "sr-RS": "sr-RS-NicholasNeural",
  "su-ID": "su-ID-JajangNeural",
  "sv-SE": "sv-SE-MattiasNeural",
  "sw-KE": "sw-KE-RafikiNeural",
  "sw-TZ": "sw-TZ-DaudiNeural",
  "ta-IN": "ta-IN-PallaviNeural",
  "ta-LK": "ta-LK-KumarNeural",
  "ta-MY": "ta-MY-KaniNeural",
  "ta-SG": "ta-SG-AnbuNeural",
  "te-IN": "te-IN-MohanNeural",
  "th-TH": "th-TH-PremwadeeNeural",
  "tr-TR": "tr-TR-EmelNeural",
  "uk-UA": "uk-UA-PolinaNeural",
  "ur-IN": "ur-IN-GulNeural",
  "ur-PK": "ur-PK-AsadNeural",
  "uz-UZ": "uz-UZ-MadinaNeural",
  "vi-VN": "vi-VN-HoaiMyNeural",
  "zh-CN": "zh-CN-XiaoxiaoNeural",
  "zh-CN-liaoning": "zh-CN-liaoning-XiaobeiNeural",
  "zh-CN-shaanxi": "zh-CN-shaanxi-XiaoniNeural",
  "zh-HK": "zh-HK-HiuGaaiNeural",
  "zh-TW": "zh-TW-HsiaoChenNeural",
  "zu-ZA": "zu-ZA-ThandoNeural",
};

// 裸语种与脚本标签落到具体语区（顺序：先精确语区，再裸语种，最后别名）
const BASE_ALIAS = {
  "af": "af-ZA",
  "ar": "ar-SA",
  "bg": "bg-BG",
  "ca": "ca-ES",
  "cs": "cs-CZ",
  "da": "da-DK",
  "de": "de-DE",
  "el": "el-GR",
  "en": "en-US",
  "es": "es-ES",
  "fi": "fi-FI",
  "fil": "fil-PH",
  "fr": "fr-FR",
  "he": "he-IL",
  "hi": "hi-IN",
  "hr": "hr-HR",
  "hu": "hu-HU",
  "id": "id-ID",
  "it": "it-IT",
  "ja": "ja-JP",
  "ko": "ko-KR",
  "ms": "ms-MY",
  "nb": "nb-NO",
  "nl": "nl-NL",
  "pl": "pl-PL",
  "pt": "pt-BR",
  "ro": "ro-RO",
  "ru": "ru-RU",
  "sk": "sk-SK",
  "sv": "sv-SE",
  "sw": "sw-KE",
  "th": "th-TH",
  "tr": "tr-TR",
  "uk": "uk-UA",
  "vi": "vi-VN",
  "zh": "zh-CN",
};

const EXTRA_ALIAS = {
  "ar-arab": "ar-SA",
  "cmn-hans": "zh-CN",
  "cmn-hant": "zh-TW",
  "en-il": "en-GB",
  "en-my": "en-SG",
  "es-br": "es-ES",
  "it-ch": "it-IT",
  "mn-cyrl": "mn-MN",
  "sr-cyrl": "sr-RS",
  "yue-hant": "zh-HK",
  "zh-hans": "zh-CN",
  "zh-hant": "zh-TW",
};

// 旧版本为 14 个语言各留了一个发音人字段，保留读取以兼容已有配置
const LEGACY_VOICE_KEYS = {
  "de-DE": "voiceDeDE",
  "en-US": "voiceEnUS",
  "es-ES": "voiceEsES",
  "fr-FR": "voiceFrFR",
  "it-IT": "voiceItIT",
  "ja-JP": "voiceJaJP",
  "ko-KR": "voiceKoKR",
  "pt-BR": "voicePtBR",
  "pt-PT": "voicePtPT",
  "ru-RU": "voiceRuRU",
  "uk-UA": "voiceUkUA",
  "vi-VN": "voiceViVN",
  "zh-CN": "voiceZhCN",
  "zh-TW": "voiceZhTW",
};

const LOCALES = new Map();

for (const locale of Object.keys(VOICES)) {
  LOCALES.set(locale.toLowerCase(), locale);
}

for (const [alias, locale] of Object.entries({ ...BASE_ALIAS, ...EXTRA_ALIAS })) {
  LOCALES.set(alias, locale);
}

function normalizeTag(tag) {
  return String(tag ?? "").trim().replaceAll("_", "-").toLowerCase();
}

function countMatches(text, pattern) {
  const found = text.match(pattern);
  return found ? found.length : 0;
}

// 仅在调用方没有给出语言时使用；同一书写系统的语言仍需靠 autoLanguage 指定
function detectLocale(text) {
  const s = String(text ?? "");
  if (/[\u3040-\u30ff]/.test(s)) return "ja-JP";
  if (/[\uac00-\ud7af]/.test(s)) return "ko-KR";
  if (/[\u4e00-\u9fff]/.test(s)) return "zh-CN";
  if (/[\u0400-\u04ff]/.test(s)) return /[іїєґ]/i.test(s) ? "uk-UA" : "ru-RU";
  if (/[\u0370-\u03ff]/.test(s)) return "el-GR";
  if (/[\u0e00-\u0e7f]/.test(s)) return "th-TH";
  if (/[\u0590-\u05ff]/.test(s)) return "he-IL";
  if (/[\u0600-\u06ff]/.test(s)) return "ar-SA";
  if (countMatches(s, /\b(yang|dan|dengan|untuk|tidak|ini|itu|dari|akan|sudah|bisa|apa|kabar|selamat|terima|kasih|saya|kami|mereka|adalah|pada|juga|atau|karena|kalau|banyak|sangat)\b/gi) >= 2) {
    return "id-ID";
  }
  if (countMatches(s, /\b(não|que|para|com|uma|dos|das|por|mais|como|você|está|são|tem|foi|isso|aqui|obrigado)\b/gi) >= 2) {
    return "pt-BR";
  }
  return "en-US";
}

function resolveLocale(language, text, autoLanguage) {
  const tag = normalizeTag(language);
  if (!tag || tag === "auto") {
    const configured = typeof autoLanguage === "string" ? LOCALES.get(normalizeTag(autoLanguage)) : "";
    return configured || detectLocale(text);
  }

  const locale = LOCALES.get(tag);
  if (!locale) {
    throw new Error(`Microsoft TTS 不支持语言「${language}」（可用 ${Object.keys(VOICES).length} 个语区）。`);
  }
  return locale;
}

function bareName(locale, full) {
  return full.startsWith(`${locale}-`) ? full.slice(locale.length + 1) : full;
}

const NEURAL_NAME = /^[A-Za-z][A-Za-z0-9]*Neural$/;

function savedName(config, locale) {
  const custom = config.voice;
  if (typeof custom === "string" && custom.trim()) {
    const bare = bareName(locale, custom.trim());
    if (NEURAL_NAME.test(bare)) return bare;
  }

  const legacyKey = LEGACY_VOICE_KEYS[locale];
  const saved = legacyKey ? config[legacyKey] : "";
  if (typeof saved === "string" && saved.startsWith(`${locale}-`)) {
    const bare = saved.slice(locale.length + 1);
    if (NEURAL_NAME.test(bare)) return bare;
  }
  return "";
}

export function resolveVoice(language, text, config = {}) {
  const locale = resolveLocale(language, text, config.autoLanguage);
  const fallback = bareName(locale, VOICES[locale]);
  return { locale, name: savedName(config, locale) || fallback };
}

export { VOICES, LOCALES };

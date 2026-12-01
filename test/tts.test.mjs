import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { tts } from "../main.js";
import { resolveVoice, VOICES } from "../voices.js";

const readJSON = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const manifest = readJSON("../manggo.plugin.json");
const speech = manifest.services.find(({ kind }) => kind === "speech");
const autoLanguage = speech.config.find(({ key }) => key === "autoLanguage");

test("every Edge locale has a default voice and a manifest entry", () => {
  const locales = Object.keys(VOICES);
  assert.equal(locales.length, 142);

  for (const [locale, full] of Object.entries(VOICES)) {
    assert.ok(full.startsWith(`${locale}-`), `${locale} 的音色不属于该语区：${full}`);
    assert.deepEqual(resolveVoice(locale, "test"), {
      locale,
      name: full.slice(locale.length + 1),
    });
  }

  const declared = Object.entries(speech.language)
    .filter(([key]) => key !== "auto")
    .map(([, value]) => value);
  assert.equal(declared.length + 1, autoLanguage.options.length);
  for (const tag of declared) {
    const { locale } = resolveVoice(tag, "test");
    assert.ok(VOICES[locale], `${tag} 归一后没有对应语区`);
  }
  assert.deepEqual(
    autoLanguage.options.map(({ value }) => value).sort(),
    Object.values(speech.language).sort(),
  );
});

test("normalizes Manggo language tags, bare languages and script subtags", () => {
  for (const [tag, locale] of [
    ["zh-Hans", "zh-CN"],
    ["zh_Hant", "zh-TW"],
    ["cmn-Hans", "zh-CN"],
    ["yue-Hant", "zh-HK"],
    ["zh-HK", "zh-HK"],
    ["en", "en-US"],
    ["en-GB", "en-GB"],
    ["en-MY", "en-SG"],
    ["en-IL", "en-GB"],
    ["pt", "pt-BR"],
    ["pt-PT", "pt-PT"],
    ["es-BR", "es-ES"],
    ["it-CH", "it-IT"],
    ["ar", "ar-SA"],
    ["ar-Arab", "ar-SA"],
    ["sr-Cyrl", "sr-RS"],
    ["fil", "fil-PH"],
    ["sw", "sw-KE"],
    ["ID", "id-ID"],
  ]) {
    assert.equal(resolveVoice(tag, "test").locale, locale, tag);
  }

  for (const tag of ["as-IN", "xx-YY", "constructor", "__proto__"]) {
    assert.throws(() => resolveVoice(tag, "test"), /不支持语言/, tag);
  }
});

test("keeps the previous defaults and saved per-language voice preferences", () => {
  for (const [tag, key, fallback, saved] of [
    ["zh-Hans", "voiceZhCN", "XiaoxiaoNeural", "zh-CN-YunxiNeural"],
    ["zh-Hant", "voiceZhTW", "HsiaoChenNeural", "zh-TW-YunJheNeural"],
    ["en", "voiceEnUS", "JennyNeural", "en-US-AriaNeural"],
    ["ja", "voiceJaJP", "NanamiNeural", "ja-JP-KeitaNeural"],
    ["ko", "voiceKoKR", "SunHiNeural", "ko-KR-InJoonNeural"],
    ["pt-BR", "voicePtBR", "FranciscaNeural", "pt-BR-ThalitaNeural"],
  ]) {
    assert.equal(resolveVoice(tag, "test").name, fallback, tag);
    const { locale, name } = resolveVoice(tag, "test", { [key]: saved });
    assert.equal(`${locale}-${name}`, saved, key);
    assert.equal(resolveVoice(tag, "test", { [key]: "de-DE-TanjaNeural" }).name, fallback, key);
  }
});

test("config.voice overrides the default and rejects mismatched voices", () => {
  assert.equal(resolveVoice("zh-Hans", "test", { voice: "zh-CN-YunxiNeural" }).name, "YunxiNeural");
  assert.equal(resolveVoice("zh-Hans", "test", { voice: "YunxiNeural" }).name, "YunxiNeural");
  assert.equal(resolveVoice("zh-Hans", "test", { voice: "de-DE-TanjaNeural" }).name, "XiaoxiaoNeural");
  assert.equal(resolveVoice("zh-Hans", "test", { voice: "   " }).name, "XiaoxiaoNeural");
});

test("chooses a default for untagged text without overriding a supplied locale", () => {
  for (const [text, locale] of [
    ["Hello", "en-US"],
    ["欢迎", "zh-CN"],
    ["こんにちは", "ja-JP"],
    ["안녕하세요", "ko-KR"],
    ["Привет", "ru-RU"],
    ["Вітаю", "uk-UA"],
    ["Γειά σου", "el-GR"],
    ["สวัสดี", "th-TH"],
    ["مرحبا", "ar-SA"],
    ["שלום", "he-IL"],
    ["Selamat pagi, apa kabar?", "id-ID"],
    ["Olá, obrigado por isso", "pt-BR"],
  ]) {
    assert.equal(resolveVoice("auto", text).locale, locale, text);
    assert.equal(resolveVoice(undefined, text).locale, locale, text);
  }
  assert.equal(resolveVoice("", "Bonjour", { autoLanguage: "fr-FR" }).locale, "fr-FR");
  assert.equal(resolveVoice("pt_PT", "Olá", { autoLanguage: "pt-BR" }).locale, "pt-PT");
  assert.equal(resolveVoice("pt", "Olá").locale, "pt-BR");
  assert.equal(resolveVoice("auto", "x", { autoLanguage: "auto" }).locale, "en-US");
});

test("sends the resolved Edge locale and voice in SSML and returns audio", async (t) => {
  const messages = [];
  const WebSocket = globalThis.WebSocket;
  t.after(() => { globalThis.WebSocket = WebSocket; });
  globalThis.WebSocket = class {
    constructor() { queueMicrotask(() => this.onopen()); }
    send(message) {
      messages.push(message);
      if (!message.includes("Path:ssml")) return;
      queueMicrotask(() => {
        const headers = new TextEncoder().encode("Content-Type:audio/mpeg\r\nPath:audio\r\n");
        const frame = new Uint8Array(headers.length + 3);
        frame[1] = headers.length;
        frame.set(headers, 2);
        frame[frame.length - 1] = 255;
        this.onmessage({ data: frame.buffer });
        this.onmessage({ data: "Path:turn.end\r\n\r\n" });
      });
    }
    close() {}
  };

  const audio = await tts("Bonjour & bienvenue", "fr", { config: { voice: "fr-FR-HenriNeural" } });
  assert.deepEqual(audio, { format: "mp3", bytes: new Uint8Array([255]) });
  assert.match(messages[1], /xml:lang="fr-FR"/);
  assert.match(messages[1], /Microsoft Server Speech Text to Speech Voice \(fr-FR, HenriNeural\)/);
  assert.match(messages[1], /Bonjour &amp; bienvenue/);

  const indonesian = await tts("Selamat pagi", "id-ID", { config: {} });
  assert.deepEqual(indonesian, { format: "mp3", bytes: new Uint8Array([255]) });
  assert.match(messages.at(-1), /Microsoft Server Speech Text to Speech Voice \(id-ID, GadisNeural\)/);
});

test("native update feed references releases of this plugin", () => {
  const feed = readJSON("../updates.json");
  assert.equal(manifest.updateUrl, `${manifest.homepage}/releases/latest/download/updates.json`);
  assert.equal(feed.id, manifest.id);
  assert.ok(feed.versions.length);
  const versions = new Set();
  for (const release of feed.versions) {
    assert.match(release.version, /^\d+\.\d+(?:\.\d+)?$/);
    assert.ok(!versions.has(release.version), `duplicate release ${release.version}`);
    versions.add(release.version);
    assert.equal(release.url, `${manifest.homepage}/releases/download/v${release.version}/manggo-plugin-microsoft-tts.mplugin`);
    assert.match(release.sha256, /^[0-9a-f]{64}$/);
  }
});

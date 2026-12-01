# Microsoft TTS

Microsoft TTS 是 Manggo 的语音插件，通过 Microsoft Edge「大声朗读」在线合成语音。添加服务后即可使用默认设置，无需 API Key。

本分支基于 [Pylogmon/manggo-plugin-microsoft-tts](https://github.com/Pylogmon/manggo-plugin-microsoft-tts)，把语言支持从 14 项扩展到 Edge 的全部 **142 个语区**。

## 安装

需要 Manggo 1.3.10 及以上版本。使用插件需要 Manggo Pro。

1. 从 [GitHub Releases](https://github.com/OWNER/manggo-plugin-microsoft-tts/releases) 下载 `manggo-plugin-microsoft-tts.mplugin`，在 Manggo 的「插件管理」中安装。
2. 到「语音服务」添加 **Microsoft TTS**。保留默认设置即可试听。
3. 要让 Manggo 默认用它朗读，把 **Microsoft TTS** 拖到语音服务列表最前面。

## 语言和发音人

- 语言下拉共 **82 项**，与 Manggo 语言目录对齐，覆盖 Edge 的 142 个语区。除简体/繁体中文、英语、日语、韩语、德语、法语、西班牙语、意大利语、葡萄牙语、俄语、乌克兰语、越南语外，还包括印尼语、泰语、希腊语、希伯来语、阿拉伯语各语区、印地语、南非荷兰语等。
- 语言标记会被归一：`zh-Hans` → `zh-CN`、`pt` → `pt-BR`、`ar-Arab` → `ar-SA`、`sr-Cyrl` → `sr-RS`，裸语种按常用地区落位（`en` → `en-US`、`es` → `es-ES`）。
- 发音人用**一个**「发音人」字段指定，留空则按语言自动选择该语区的默认音色。可填完整名（`zh-CN-YunxiNeural`）或只填音色（`YunxiNeural`）；与当前语言不匹配时会被忽略，回退到默认音色。
- 从上游版本升级时会沿用原有发音人选择：旧配置里按语言保存的 `voiceZhCN` 等字段仍会被读取。
- Manggo 没有传入语言时（例如用划词快捷键朗读），插件按文字粗略判断，不能可靠区分共享同一书写系统的语言。可在「未指定语言时使用」中选定语言；这不会覆盖 Manggo 已传入的语言。
- 语速、音量可调 ±50%，音调可调 ±50 Hz。MP3 可选 24 kHz / 48 kbps、24 kHz / 96 kbps、48 kHz / 192 kbps。

## 与上游的差异

- 语言：14 项 → 82 项（对应 142 个语区），并补齐了多语种文本检测。
- 发音人：14 个按语言独立的字段 → 1 个文本框。按语言各配一个下拉时，扩到 80 多个语区会让设置页出现近百个配置项。
- 传输层沿用上游实现：双端点自动回退、长文本分片、取消支持、音量与音质选项。

## 发布前

`manggo.plugin.json` 的 `homepage`、`updateUrl` 和 `updates.json` 里的 `OWNER` 需要替换成实际仓库地址，`updates.json` 的 `sha256` 需与发布包一致。

## 参考

- [Manggo 原生插件开发指南](https://github.com/Pylogmon/manggo-plugin)
- [edge-tts 语音列表用法](https://github.com/rany2/edge-tts#usage)
- [Edge 大声朗读连接协议更新](https://github.com/rany2/edge-tts/pull/492)
- [Edge 大声朗读地址迁移记录](https://github.com/readest/readest/pull/6722)

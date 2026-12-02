# Manggo 云端语音

给 [Manggo](https://github.com/Pylogmon) 用的语音合成插件，一次提供三个在线语音服务：

| 服务 | 是否需要密钥 | 语言范围 | 说明 |
|---|---|---|---|
| **Edge 在线语音** | 不需要 | 142 个语区 | 走 Edge「大声朗读」通道，开箱即用 |
| **微软 Azure 语音** | 需要订阅密钥 | 取决于订阅区域 | 支持情感风格、多种输出格式 |
| **Google Cloud 语音** | 需要 API 密钥 | 取决于启用的音色 | 支持语速、音调调整 |

三者可以同时安装、随时切换，也可以只启用其中一个。

## 安装

需要 Manggo 1.3.10 及以上版本，以及 Manggo Pro。

1. 从 [Releases](../../releases) 下载 `manggo-cloud-tts.mplugin`
2. 在 Manggo 的「插件管理」中选择该文件安装
3. 到「语音服务」添加需要的服务，保留默认设置即可试听

## 配置说明

### Edge 在线语音

无需任何密钥，装好即可用。

- **语言**：默认「自动」，会跟随 Manggo 传入的语言；未传入时按文字内容粗略判断
- **音质**：24 kHz / 48 kbps 适合日常，48 kHz / 192 kbps 体积更大
- **语速、音调、音量**：均为百分比，0 表示原值

如果某天提示连接失败而网络正常，通常是 Edge 客户端版本更新导致凭证变化，插件会尝试自动同步，一般无需手动处理。

### 微软 Azure 语音

在 Azure 门户创建「语音服务」资源后，从「密钥和终结点」页取得：

- **订阅密钥**：KEY 1 或 KEY 2
- **区域**：资源的区域代码，如 `eastasia`、`eastus`、`japaneast`

免费层（F0）每月有额度，超出后需要改为标准层。

**情感风格**只对部分音色生效，例如 `zh-CN-XiaoxiaoNeural` 支持 cheerful、sad、newscast 等。填了风格但音色不支持时，服务端会忽略。

### Google Cloud 语音

在 Google Cloud 控制台启用「Cloud Text-to-Speech API」后创建 API 密钥。

- **语速**：官方允许 0.25 ~ 2.0，超出会被服务端拒绝
- **音调**：单位半音，范围 -20 ~ 20
- **输出格式**：MP3 可直接播放；LINEAR16 是 WAV；文本较长时只有 MP3 支持自动拼接

> 注意：API 密钥认证不是 Google 官方文档主推的方式（官方示例使用服务账号 OAuth2），但接口本身接受 `?key=` 参数。

## 长文本处理

三个服务都会自动处理长文本：

- 按 UTF-8 字节数分片，优先在句末断开
- MP3 直接拼接；WAV 会重写 RIFF 头后合并
- 单段上限：Azure / Edge 3500 字节，Google 4500 字节（官方硬限 5000）

遇到 429 会按 `Retry-After` 等待后重试，5xx 退避重试，4xx 不重试。

## 源码结构

```
main.js          入口，聚合三个服务的导出
core.js          公共层：语言归一、文本分片、HTTP 重试、音频拼接、默认音色
azure.js         Azure 服务
google.js        Google 服务
edge.js          Edge 服务
edge-main.js     Edge 传输层（双端点回退、分片、取消）
edge-voices.js   142 语区表
edge-gec.js      Sec-MS-GEC v2 计算
```

构建：`sh package.sh`，产物输出到 `dist/`。需要 `zip`、`bsdtar` 或 Windows 自带的 `tar.exe`。

## 已知限制

- **Edge 通道未公开文档化**，微软调整接口时需要跟进。凭证已做上游自动同步，多数情况下可自愈
- **Azure 与 Google 需要自备密钥**，插件本身不提供额度
- Azure 的情感风格、Google 的音色可用性都取决于账号所在区域与已开通的服务

## 致谢

Edge 部分的传输层、语区表与 GEC 算法来自 [Pylogmon/manggo-plugin-microsoft-tts](https://github.com/Pylogmon/manggo-plugin-microsoft-tts)，本插件在此基础上扩展了语言覆盖与多服务支持。

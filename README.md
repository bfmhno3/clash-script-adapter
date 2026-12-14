# Clash Script Adapter

把 Clash/Mihomo 订阅配置转换成可直接粘贴到 Clash Verge Rev 的全局扩展脚本。四个预设共用一套模块；构建时把 preset 的 `features` 读取替换为字面量，再由 esbuild 打包、Terser 删除未启用分支。

<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="一份订阅配置生成 lite、default、full 和 ai 四个全局扩展脚本">
</p>

[![Latest release](https://img.shields.io/github/v/release/bfmhno3/clash-script-adapter)](https://github.com/bfmhno3/clash-script-adapter/releases)

`npm test` 运行测试套件，`npm run build` 生成 20 份 `dist/*.min.js`（四个预设，每个预设一份通用版加四个平台版）。

- 产物：`lite` / `default` / `full` / `ai`，各有通用版和 Windows / macOS / Linux / Android 平台版，19-25 KB，gzip 7-9 KB
- 运行环境：Clash Verge Rev 的全局扩展脚本（`boa_engine`）和 FlClash 的脚本（QuickJS），不使用网络或文件 API；测试在 boa 与 QuickJS 中执行构建产物
- 输入：订阅配置对象；输出：改写后的配置对象

<p align="center">
  <img src="./assets/readme/section-quickstart.svg" width="100%" alt="Section 01: download one preset, paste it into Clash Verge Rev">
</p>

## 快速开始

直接使用发布产物：

```bash
curl -L -o lite.android.min.js https://github.com/bfmhno3/clash-script-adapter/releases/latest/download/lite.android.min.js
```

| 文件 | 用途 |
|---|---|
| `<preset>.min.js` | 通用版，不区分平台（`routing-mark` 与全部进程规则都会写入） |
| `<preset>.windows.min.js` | Windows 桌面客户端 |
| `<preset>.macos.min.js` | macOS 桌面客户端 |
| `<preset>.linux.min.js` | Linux 桌面客户端（启用 `auto-redirect`、`gso`） |
| `<preset>.android.min.js` | FlClash 等 Android 客户端 |

Release 资产可能落后于源码；需要本文档描述的最新 flag / NTP 行为时，从源码构建。

1. 把 `lite` 替换为需要的预设：`default`、`full` 或 `ai`；按设备选择平台后缀。
2. 打开 Clash Verge Rev 的全局扩展脚本（或 FlClash 的脚本），粘贴 `*.min.js` 全文，保存并重新应用配置。
3. 在代理组中选择节点。未命中规则的流量默认进入 `♻️ Auto Select`；`ai` 在 `🔒 Fixed Exit` 中选择唯一出口。

所有预设都会输出 `tun` 配置：`lite` 与 `default` 默认关闭 `tun.enable`，`full` 与 `ai` 默认开启；在客户端界面切换即可。`lite` 不含 Sniffer 和 NTP。首次使用建议从 `default` 开始。

### 从源码构建

开发环境由 Nix flake 提供（Node.js 24、boa、quickjs-ng）：

```bash
nix develop        # 或 direnv allow
npm ci
npm run build
```

构建脚本遍历 `src/presets/*.js`，读取对应的 `src/features/<preset>.js`，替换 features 读取后，对通用版和每个平台目标各打包一次（`define` 注入 `__TARGET_PLATFORM__`），输出到 `dist/`。任一预设构建失败时进程以非零状态退出。

### 验证

```bash
npm test
npm run check
```

`npm test` 运行测试套件，其中 `test/build.test.mjs` 会构建全部 20 个产物，并在 Node `vm`、boa（Verge 的引擎）和 QuickJS（FlClash 的引擎）中执行，检查代理组引用、规则目标和规则集是否一致；boa 或 qjs 不在 PATH 时跳过对应测试，在 `nix develop` 内不会跳过。`npm run check` 额外构建全部预设。

<p align="center">
  <img src="./assets/readme/section-presets.svg" width="100%" alt="Section 02: choose a preset by device and egress constraints">
</p>

## 方案对比

| 预设 | 地区组 | TUN | Sniffer | NTP | 代理组 | 规则条数 | 产物 (min / gzip) | 适用场景 |
|---|---|---:|---:|---:|---:|---:|---|---|
| `lite` | 3 (HK, US, JP) | 默认关 | - | - | 17 | 33 | ~20 KB / 7.5 KB | 手机、路由器等低资源客户端 |
| `default` | 6 (HK, US, JP, SG, TW, KR) | 默认关 | yes | yes | 35 | 57 | ~24 KB / 8.9 KB | 桌面客户端、通用场景 |
| `full` | 16 | 默认开 | yes | yes | 39 | 61 | ~25 KB / 9.0 KB | 透明代理、全量规则 |
| `ai` | 无 | 默认开 | yes | yes | 3 | 30 | ~19 KB / 7.2 KB | 固定单一出口 IP |

代理组与规则条数以 HK、US、JP、SG、TW、KR 各一个节点实测；`full` 的代理组数量随可用地区节点裁剪，没有真实节点的地区组会被移除。产物大小为当前源码通用版的本地构建实测。

## 为什么用这个

- **改动集中在一处。** 地区正则、规则顺序、节点清洗、DNS 和平台参数都在 `src/modules/`；改一次，四个预设都受影响。手写多份全局脚本时，这些逻辑需要逐份同步。
- **一套源码，四个产物。** `src/presets/*.js` 只负责编排，`src/features/*.js` 决定生成哪些地区组、代理组和规则。构建时把 preset 的 `features` 读取替换为字面量，Terser 删除未启用的规则和组；源码仍保留统一模块，测试可以直接切换 flags。
- **输出是单文件脚本。** 不需要额外服务或运行时依赖；粘贴到客户端即可，脚本本身不发起网络请求。
- **预设对应不同约束。** `lite` 面向手机和低资源设备，`default` 面向桌面，`full` 打开 TUN 和全部地区，`ai` 用固定出口避免自动测速造成的 IP 跳变。
- **节点清洗内置，平台在构建时确定。** 每个预设都会剔除信息节点、非法节点和重名节点；TUN 等平台参数由产物文件名对应的平台决定，运行时不做平台猜测。
- **代价。** 这是生成器，不是 GUI；修改预设后需要用 Node.js 重新构建。少量共享常量仍会留在产物中。

不适合以下场景：

- 只需要一份静态 YAML，不需要脚本生成。
- 客户端不支持全局扩展脚本。
- 需要清洗 `proxy-providers` 中的节点。远端 provider 的内容在脚本运行时不可读，清洗只作用于 `config.proxies`。

<p align="center">
  <img src="./assets/readme/section-mechanism.svg" width="100%" alt="Section 03: clean nodes, build lean DNS, and adapt platform settings">
</p>

## 它做了什么

### 节点清洗

所有预设都会在地区分类前处理 `config.proxies`：

- 名称命中 `剩余流量`、`到期`、`官网`、`客服`、`公告`、`traffic`、`expire` 等信息节点关键字。
- `name`、`type`、`server`、`port` 缺失或非法，包括 `0.0.0.0`、`127.0.0.1`、`localhost`、示例域名、非 1-65535 端口。
- 节点名重复时保留第一个。

清洗就地改写 `config.proxies`，随后重新生成代理组。`default`、`full`、`ai` 会输出 `proxies-cleaned` 统计日志，不包含节点名。

### DNS

默认使用 lean fake-ip 模式：

- `nameserver` 只保留阿里和腾讯 DoH，`proxy-server-nameserver` 使用同一组服务器。
- 代理域名立即返回 fake IP，交给远端解析；直连域名走国内 DoH。
- 不配置 `fallback`、`fallback-filter`、`nameserver-policy`、`direct-nameserver`，`respect-rules` 为 `false`。
- `cache-algorithm` 为 `arc`；IPv4 fake-ip 为 `198.18.0.1/16`，IPv6 fake-ip 为 `2001:db8:9876::1/64`。
- `fake-ip-filter` 只保留 LAN、NTP、连通性检测和直连服务。加入代理域名会重新引入本地解析。

需要旧的完全隔离方案时，把对应 `src/features/<preset>.js` 顶部的 `DNS_STRICT` 改为 `true`：

```js
export const DNS_STRICT = true;
```

strict 模式恢复 `fallback`、`fallback-filter`、`nameserver-policy`、`direct-nameserver` 和 `respect-rules: true`。

### NTP

`default`、`full`、`ai` 写入以下的 `ntp` 配置，`lite` 会删除该字段：

| 字段 | 值 |
|---|---|
| `enable` | `true` |
| `server` | `time.cloudflare.com` |
| `port` | `123` |
| `interval` | `30` |
| `dialer-proxy` | `DIRECT` |
| `write-to-system` | `false` |

`interval` 的单位是分钟。NTP 只给内核协议提供时钟偏移，`write-to-system: false` 不修改系统时间。

### 跨平台参数

Clash Verge Rev（boa）和 FlClash（QuickJS）都没有 `navigator`，FlClash 也不传订阅名，运行时无法可靠判断平台。因此平台在构建时通过 esbuild `define` 写入产物：使用对应平台后缀的文件即可；通用版的平台为 `unknown`。

| 配置项 | Windows | macOS | Linux | Android |
|---|:---:|:---:|:---:|:---:|
| `auto-redirect` | - | - | yes | - |
| `gso` / `gso-max-size` | - | - | yes | - |
| `include-android-user` | - | - | - | yes |
| `routing-mark` | - | - | yes | - |
| `find-process-mode` | strict | strict | strict | off |
| `disable-keep-alive` | yes | yes | yes | yes |
| `strict-route` | no | no | no | no |

`auto-redirect` 只在 Linux 写入：无 root 的 Android 会因 `root permission is required for auto redirect` 启动失败。`strict-route` 在所有平台都是 `false`，否则会阻断局域网和 overlay 对端对本机的访问。平台为 `unknown`（通用版）时，`routing-mark` 也会写入。

### P2P / overlay 网络兼容

TUN 的 `route-exclude-address` 排除 `10.0.0.0/8`、`100.64.0.0/10`（Tailscale）、`169.254.0.0/16`、`172.16.0.0/12`、`192.168.0.0/16`、`fc00::/7`、`fe80::/10`，这些流量不进入 TUN。`fake-ip-range6`（`2001:db8:9876::1/64`）在这些范围之外。

所有预设（`p2pDirect`）还在 `MATCH` 之前加入：

- `PROCESS-NAME` 规则，把 `tailscaled` 与 `zerotier-one` 进程的流量直连（Windows 为 `tailscaled.exe`、`zerotier-one_x64.exe`；通用版包含全部名称）。
- `AND,((NETWORK,UDP),(DST-PORT,41641/9993)),DIRECT`，让 Tailscale 与 ZeroTier 的 UDP 端口直连；进程名无法匹配时（例如 macOS App Store 版 Tailscale）由它兜底。

Android 不生成进程规则：Android 同一时间只允许一个 VPN，FlClash 与 Tailscale 无法同时运行。

### 客户端接管的配置项

客户端在脚本运行之后会覆盖下列字段，脚本不再写入 `secret`、`authentication`、`skip-auth-prefixes` 与 `external-controller-cors`。

| 客户端 | 脚本写入后被覆盖或丢弃的字段 |
|---|---|
| Clash Verge Rev | `secret`、`external-controller*`、`external-controller-cors`、端口、`mode`、`allow-lan`、`log-level`、`ipv6`、`unified-delay`、`tun.enable`，以及在界面中保存过的 tun 项（`stack`、`device`、`auto-route`、`route-exclude-address`、`auto-redirect`、`auto-detect-interface`、`dns-hijack`、`dns-mode`、`strict-route`、`mtu`） |
| FlClash | `secret`、`external-controller*`、`log-level`、`keep-alive-*`、`disable-keep-alive`、`routing-mark`、端口、`allow-lan`、`authentication`、`skip-auth-prefixes`、`find-process-mode`、`mode`、`geo-auto-update`、`geo-update-interval`、规则集 `path`；`tun` 中的 `enable`、`device`、`stack`、`auto-route`、`dns-hijack`、`auto-detect-interface` |

Verge 会丢弃脚本对上表字段的写入并记录警告，保存过的 tun 项以界面设置为准。FlClash 对 `tun` 只强制覆盖上表列出的六个键，其余键（例如 `strict-route`、`route-exclude-address`）保留脚本值。

### 代理组

地区组和 `♻️ Auto Select` 使用 `url-test`；`🚀 Manual Select`、`🎯 Direct`、AI、流媒体和特殊服务组使用 `select`。

`🤖 AI Services` 与 `🎶 TikTok` 的首选项依次为 US、SG、JP、TW；HK 仍可在列表中手动选择。`📹 YouTube` 的首选项依次为 HK、JP、SG、TW，因为 Clash 客户端会把 select 组的第一项作为初始选择。

`default` 与 `full` 额外生成 `🛑 Ad Block` 选择组，默认选中 `REJECT`，可切换为 `DIRECT`；`GEOSITE,category-ads-all` 指向它。`lite` 与 `ai` 不含该组。

`ai` 预设只生成五个 `select` 组：

| 组 | 内容 | 用途 |
|---|---|---|
| `🔒 Fixed Exit` | 全部原始节点，按 US、SG、JP、TW、其余排列 | `MATCH` 与 AI 规则；用户在此选定唯一出口 |
| `🇨🇳 AI-CN` | `DIRECT` + `Fixed Exit` + 全部原始节点 | 默认直连，可手动切换 |
| `🚀 GitHub` | `Fixed Exit` + `DIRECT` + 全部原始节点 | 默认跟随固定出口，可单独切换 |
| `Ⓜ️ Microsoft Services` | `DIRECT` + `Fixed Exit` + 全部原始节点 | 默认直连，可手动切换 |
| `🍎 Apple Services` | `DIRECT` + `Fixed Exit` + 全部原始节点 | 默认直连，可手动切换 |

`ai` 不生成 `♻️ Auto Select`、`🚀 Manual Select`、地区 `url-test` 组、`🐟 Final` 和 `🎯 Direct`，因此不存在自动测速导致的出口 IP 跳变。没有真实节点时，`🔒 Fixed Exit` 退化为 `['DIRECT']`。`ai` 默认同时开启 TUN 与 IPv6。

### 规则

| 类别 | 规则 | 目标 |
|---|---|---|
| 广告 | `GEOSITE(category-ads-all)`（`default` / `full`） | `Ad Block` |
| 基础 | `GEOSITE(private)`、`RULE-SET(private_IP)`、`Project_Direct_Domain` | 直连 |
| 自定义 | `RULE-SET(Custom_*)` | `Custom_Direct` 直连，`Custom_Proxy` 走代理 |
| Google 中国域名 | `GEOSITE(google-cn)` | 走代理，`ai` 预设走固定出口 |
| YouTube QUIC | `AND(UDP, 443, GEOSITE(youtube))`（`lite` / `default` / `full`） | `REJECT` |
| 流媒体 | `GEOSITE(youtube/netflix/disney/hbo/spotify/...)` | 对应流媒体组 |
| AI | `GEOSITE(openai/google-gemini/category-ai-!cn)` | `AI Services` |
| 国内 AI | `GEOSITE(category-ai-cn)`、`Project_AI_CN_Domain` | `AI-CN` 默认直连，可跟随 `AI Services` 或单选地区、自动选择、手动选择及节点；`ai` 预设可跟随固定出口或单选节点 |
| 社交 | `GEOSITE(category-communication/social-media/github/googlefcm/category-ecommerce/...)` | 对应服务组；`category-ecommerce@cn` 和同时命中 `category-ecommerce` 与 `cn` 的域名直连 |
| 国内游戏和下载 | `category-games@cn`、`category-games-cn`、Steam CDN、`category-game-platforms-download` | 所有预设直连 |
| 海外游戏 | `GEOSITE(steam/category-games)`（`default` / `full`） | 先匹配 `Steam`，再匹配 `Gaming` |
| 特殊 | `GEOSITE(talkatone/onedrive/category-pt/paypal)` | 对应服务组，排在社交规则之前，OneDrive 先于 `microsoft` |
| P2P | `PROCESS-NAME(tailscaled/zerotier-one)`、UDP 41641/9993 | `DIRECT` |
| 非标准端口 | `NOT(DST-PORT 80/443/8080/8443)` | `Non-Standard Ports`（默认 `DIRECT`） |
| 兜底 | `GEOSITE(cn)`、`RULE-SET(cn-ip)`、`MATCH` | `Direct` / `Final`（`ai` 为内置 `DIRECT` / `Fixed Exit`） |

YouTube 的 QUIC 被拒绝后会回退到 TCP/TLS，在 UDP 缺失或被限速的机场上更稳定。

私网规则之后优先匹配 P2P 守护进程，UDP 端口只在服务规则之后兜底。普通预设中，已启用的流媒体、AI、特殊服务、游戏及 GitHub、测速、FCM、TikTok 优先于 Custom 和 `google-cn`，再匹配厂商和泛类。

`ai` 的规则顺序为：基础直连和项目规则、AI 规则、GitHub、Custom 和 `google-cn`、Apple/Microsoft、P2P 端口、国内直连、`MATCH`。

## 配置与日志

每个预设的静态配置在 `src/features/<preset>.js`：地区列表、代理组开关、规则开关、`tun`、`sniffer`、`ntp`、`DNS_STRICT`、`LOGGING_ENABLED`、`LOGGING_LEVEL`。`tun` 为 `false` 时仍会输出 `tun` 块，但 `enable` 为 `false`；关闭 `sniffer` 或 `ntp` 时，会删除输入订阅中的同名字段。

日志默认策略：

| Preset | Enabled | Level |
|---|:---:|---|
| `lite` | no | `silent` |
| `default` | yes | `info` |
| `full` | yes | `info` |
| `ai` | yes | `info` |

等级为 `trace`、`debug`、`info`、`warn`、`error`，`silent` 和 `off` 关闭输出。格式示例：

```text
2026-01-02T03:04:05.006Z WARN clash-script-adapter.preset.default empty-proxies-fallback platform=linux proxyCount=0
```

日志只记录平台、数量和功能摘要，不输出节点名、`secret` 或完整配置。

## 仓库结构

```text
src/
+-- presets/      入口：组合模块与 features
+-- features/     编译开关：地区、代理组、规则、DNS、日志
+-- modules/      可复用构建器：平台、清洗、地区、代理组、规则、DNS、网络、日志
test/             与模块和预设对应的测试
dist/             构建产物（gitignored）
flake.nix         Nix devShell（Node.js 24、boa、quickjs-ng）
build.js          features 常量替换 + 平台 define + esbuild bundle + Terser minify
```

## 参考项目

- [Aethersailor/Custom_OpenClash_Rules](https://github.com/Aethersailor/Custom_OpenClash_Rules) - 规则集来源
- [mihomo wiki](https://wiki.metacubex.one/) - 官方配置文档
- [Clash Verge Rev](https://github.com/clash-verge-rev/clash-verge-rev) - 客户端

## 许可证

MIT，见 [LICENSE](LICENSE)。

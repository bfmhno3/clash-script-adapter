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
3. 在代理组中选择出口。普通预设 (`lite`、`default`、`full`) 的兜底组 `Final` 默认选 `Auto Select`；使用 `ai` 时，在 `Fixed Exit` 中手动选定节点。

首次使用建议从 `default` 开始，其他需求见[设计目标](#设计目标)。所有预设都会输出 `tun` 配置，可在客户端界面切换。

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

### 设计目标

- `lite`：优先保障基础分流，适合只需基本功能或资源有限的设备。保留手选、自动测速、港美日三个地区组和流媒体，精简独立服务组。TUN 默认关闭，不含 Sniffer 和 NTP，不是固定出口模式。
- `default`：适合日常使用。优先满足常用服务的地区要求，再选低延迟节点。无地区要求的代理服务用全局测速，有地区偏好的先选有节点的地区，再在区内测速。提供六个核心地区组，TUN 默认关闭。
- `full`：与 `default` 的出口优先级相同，扩大覆盖范围，不加快测速。最多提供 16 个地区及特殊节点组，裁剪空组，另有 Talkatone、OneDrive、PayPal 和 PT Sites 独立开关。适合需要更多地区或服务开关的用户，TUN 默认开启。
- `ai`：优先保障 AI 服务持续可用和会话稳定，不追求最低延迟。海外 AI 和兜底流量走手选的 `Fixed Exit`，国内 AI 由 `AI-CN` 默认直连。不生成自动测速组，不因测速主动换节点，也不自动故障切换。节点失效需手动切换，没有真实节点时回退内置 `DIRECT`。固定的是所选节点，不能保证公网 IP 不变、服务解锁或连接永不中断。

### 功能对比

| 预设 | 地区组 | TUN | Sniffer | NTP | 代理组 | 规则条数 | 产物 (min / gzip) | 适用场景 |
|---|---|---:|---:|---:|---:|---:|---|---|
| `lite` | 3 (HK, US, JP) | 默认关 | - | - | 17 | 33 | ~19.1 KB / 7.1 KB | 基础分流、资源有限的设备 |
| `default` | 6 (HK, US, JP, SG, TW, KR) | 默认关 | yes | yes | 35 | 61 | ~23.9 KB / 8.7 KB | 日常分流，兼顾服务可用性和低延迟 |
| `full` | 最多 16 | 默认开 | yes | yes | 39 | 65 | ~24.4 KB / 8.9 KB | 更多地区和独立服务开关 |
| `ai` | 无 | 默认开 | yes | yes | 5 | 34 | ~19.6 KB / 7.4 KB | 固定所选节点，优先 AI 会话稳定 |

代理组与规则条数以通用版在 HK、US、JP、SG、TW、KR 各有一个节点时实测。`full` 会移除没有真实节点的地区组，组数随订阅变化。产物大小为本地构建的通用版实测值 (1 KB = 1000 字节)。

## 为什么用这个

- **改动集中在一处。** 地区正则、规则顺序、节点清洗、DNS 和平台参数都在 `src/modules/`；改一次，四个预设都受影响。手写多份全局脚本时，这些逻辑需要逐份同步。
- **一套源码，四个产物。** `src/presets/*.js` 只负责编排，`src/features/*.js` 决定生成哪些地区组、代理组和规则。构建时把 preset 的 `features` 读取替换为字面量，Terser 删除未启用的规则和组；源码仍保留统一模块，测试可以直接切换 flags。
- **输出是单文件脚本。** 不需要额外服务或运行时依赖；粘贴到客户端即可，脚本本身不发起网络请求。
- **预设对应不同约束。** `lite` 保障基础功能，`default` 和 `full` 在满足服务要求的前提下优先低延迟，`ai` 固定所选节点以减少会话中途换出口。详见[设计目标](#设计目标)。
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

普通预设先列出 `Manual Select` 和常用服务，再列全局开关与兜底组。所有 `url-test` 测速组排在末尾，先是 `Auto Select`，再是地区组。展示顺序不决定规则优先级。

下表列出普通预设中已启用的 `select` 组的初始选择。客户端可能沿用已保存的选择；要应用新默认值，请手动改选。

| 选择组 | 初始出口或地区优先级 |
|---|---|
| YouTube、Emby、Gaming、Steam | `Auto Select` 全局测速；游戏也可手选 `Direct` |
| Manual Select、Google Services、GitHub、Instant Messaging、Social Media、Global Media、E-Commerce、Final | 各自选 `Auto Select`，切换 `Manual Select` 不会同步切换其他组 |
| AI Services、TikTok | US、SG、JP、TW，最后是 `Manual Select` |
| Netflix、DisneyPlus、Spotify | HK、SG、TW，最后是 `Manual Select` |
| HBO、PrimeVideo、Talkatone | US，否则 `Manual Select` |
| Bahamut | TW，否则 `Manual Select`；可手选 `Direct` |
| Apple Services、AppleTV+、Microsoft Services、OneDrive、PayPal、PT Sites、Speedtest、Non-Standard Ports | `Direct`；Non-Standard Ports 也可选 `Final` |
| Direct、AI-CN | 内置 `DIRECT`；AI-CN 也可跟随 `AI Services` |
| Ad Block | 默认 `REJECT`，可改选 `DIRECT`，仅 `default` 和 `full` 提供 |

地区优先级指按顺序选择首个已生成且有真实节点的地区组，再在区内测速，不是跨地区比速。没有符合条件的偏好地区时跟随 `Manual Select`。例如 `lite` 不生成台湾组，即使订阅含台湾节点，Bahamut 也默认跟随 `Manual Select`。没有任何真实节点时，`Auto Select` 回退到内置 `DIRECT`。

`Auto Select` 测试全部节点，地区组只测试本区节点。两者每 300 秒探测一次 `https://cp.cloudflare.com/generate_204`，容差为 50 毫秒。结果只反映到探测地址的延迟，不能验证服务解锁，区内切换节点也可能改变出口 IP。

`ai` 预设只生成五个 `select` 组：

| 组 | 内容 | 用途 |
|---|---|---|
| `🔒 Fixed Exit` | 全部原始节点，按 US、SG、JP、TW、其余排列 | `MATCH` 与 AI 规则；用户在此选定唯一出口 |
| `🇨🇳 AI-CN` | `DIRECT` + `Fixed Exit` + 全部原始节点 | 默认直连，可手动切换 |
| `GitHub` | `Fixed Exit` + `DIRECT` + 全部原始节点 | 默认跟随固定出口，可单独切换 |
| `Ⓜ️ Microsoft Services` | `DIRECT` + `Fixed Exit` + 全部原始节点 | 默认直连，可手动切换 |
| `🍎 Apple Services` | `DIRECT` + `Fixed Exit` + 全部原始节点 | 默认直连，可手动切换 |

`ai` 不生成 `url-test` 组，也没有 `Auto Select`、`Manual Select`、`Final` 和 `Direct`。不自动换节点并不意味着节点永不失效；失效时需在 `Fixed Exit` 手动改选。没有真实节点时，`Fixed Exit` 只有内置 `DIRECT`。`ai` 默认同时开启 TUN 与 IPv6。

### 规则

`Project_Direct_Domain` 和 `Project_AI_CN_Domain` 每小时从 GitHub Raw 更新，客户端需能访问 `raw.githubusercontent.com`。第三方规则集每 8 小时更新一次，与 GeoIP、GeoSite 和策略组图标一样通过 `cdn.jsdelivr.net` 下载。

| 类别 | 规则 | 目标 |
|---|---|---|
| 广告 | `GEOSITE(category-ads-all)`（`default` / `full`） | `Ad Block` |
| 基础 | `GEOSITE(private)`、`RULE-SET(private_IP)`、`Project_Direct_Domain` | 直连 |
| 自定义 | `RULE-SET(Custom_*)` | `Custom_Direct` 直连，`Custom_Proxy` 走代理 |
| Google 服务 | `GEOSITE(google-cn)`、`GEOSITE(googlefcm)`、`GEOSITE(google)`、`RULE-SET(google-ip)` | `default` / `full` 共用 `Google Services`，FCM 不再单独选节点；`lite` / `ai` 的 `google-cn` 分别走 `Manual Select` / `Fixed Exit`，均无独立 FCM 规则 |
| YouTube QUIC | `AND(UDP, 443, GEOSITE(youtube))`（`lite` / `default` / `full`） | `REJECT` |
| 流媒体 | `GEOSITE(youtube/netflix/disney/hbo/spotify/...)` | 对应流媒体组 |
| 海外 AI | `GEOSITE(openai/google-gemini/category-ai-!cn)` | `default` / `full` 走 `AI Services`，`ai` 走 `Fixed Exit`，`lite` 无专用 AI 规则 |
| 国内 AI | `GEOSITE(category-ai-cn)`、`Project_AI_CN_Domain` | `AI-CN` 默认直连，可跟随 `AI Services` 或单选地区、自动选择、手动选择及节点；`ai` 预设可跟随固定出口或单选节点 |
| 社交 | `GEOSITE(category-communication/social-media/github/category-ecommerce/...)` | 对应服务组；`category-ecommerce@cn` 和同时命中 `category-ecommerce` 与 `cn` 的域名直连 |
| 国内游戏和下载 | `category-games@cn`、`category-games-cn`、Steam CDN、`category-game-platforms-download` | 所有预设直连 |
| 海外游戏 | `GEOSITE(steam/category-games)`（`default` / `full`） | 先匹配 `Steam`，再匹配 `Gaming` |
| 特殊 | `GEOSITE(talkatone/onedrive/category-pt/paypal)` | 对应服务组，排在社交规则之前，OneDrive 先于 `microsoft` |
| P2P | `PROCESS-NAME(tailscaled/zerotier-one)`、UDP 41641/9993 | `DIRECT` |
| 非标准端口 | `NOT(DST-PORT 80/443/8080/8443)` | `Non-Standard Ports`（默认 `DIRECT`） |
| 兜底 | `GEOSITE(cn)`、`RULE-SET(cn-ip)`、`MATCH` | `Direct` / `Final`（`ai` 为内置 `DIRECT` / `Fixed Exit`） |

YouTube 的 QUIC 被拒绝后会回退到 TCP/TLS，在 UDP 缺失或被限速的机场上更稳定。

私网规则之后优先匹配 P2P 守护进程，UDP 端口只在服务规则之后兜底。普通预设中，已启用的流媒体、AI、特殊服务、游戏及 GitHub、测速、FCM、TikTok 优先于 Custom。YouTube 和 Gemini 启用时各有专用匹配。四条 Custom 规则之后才匹配 `google-cn`，再匹配厂商、Google 泛类和国内直连。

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

/**
 * Build the TUN transparent proxy config with platform-specific parameters.
 * @param {'windows'|'macos'|'linux'|'android'|'unknown'} platform
 * @param {boolean} enable Default enable state of the TUN device.
 */
export function buildTunConfig(platform, enable, logger = null) {
  const config = {
    enable,
    stack: 'mixed',                // TCP 用 system 栈，UDP 用 gvisor 栈（兼容性最佳）
    'auto-route': true,            // 自动设置全局路由
    'auto-detect-interface': true, // 自动选择出口接口
    'dns-hijack': ['any:53', 'tcp://any:53'],  // 劫持所有 DNS 请求
    mtu: 9000,
    // strict-route would block inbound access from LAN and overlay peers.
    'strict-route': false,
    'udp-timeout': 300,            // UDP NAT 过期时间（秒）
    'endpoint-independent-nat': false,
    'route-address': [             // 路由全量 IPv4/IPv6 流量进 TUN
      '0.0.0.0/1', '128.0.0.0/1', '::/1', '8000::/1',
    ],
    // Keep private, CGNAT (Tailscale), and link-local ranges off the TUN.
    // DNS fake-ip-range6 must stay outside these ranges.
    'route-exclude-address': [
      '10.0.0.0/8', '100.64.0.0/10', '169.254.0.0/16', '172.16.0.0/12',
      '192.168.0.0/16', 'fc00::/7', 'fe80::/10',
    ],
  };

  // Linux only: redirect TCP through iptables/nftables. Android without root
  // fails with "root permission is required for auto redirect".
  if (platform === 'linux') {
    config['auto-redirect'] = true;
  }

  // Linux only: 通用分段卸载优化（提升大包性能）
  if (platform === 'linux') {
    config['gso'] = true;
    config['gso-max-size'] = 65536;
  }

  // Android: 包含两个用户空间（主用户 + 工作配置文件）
  if (platform === 'android') {
    config['include-android-user'] = ['0', '10'];
  }

  if (logger) {
    logger.info('tun-built', {
      androidUserCount: config['include-android-user'] ? config['include-android-user'].length : 0,
      enable,
      autoRedirect: config['auto-redirect'] === true,
      gso: config['gso'] === true,
      platform,
      routeAddressCount: config['route-address'].length,
      routeExcludeAddressCount: config['route-exclude-address'].length,
      strictRoute: config['strict-route'],
    });
  }

  return config;
}

/**
 * 构建流量嗅探配置。
 * 通过 HTTP/TLS/QUIC 协议识别真实域名，提升仅 IP 访问场景的分流命中率。
 */
export function buildSnifferConfig(logger = null) {
  const config = {
    enable: true,
    'force-dns-mapping': true,       // 对 Redir-Host 类型流量强制嗅探
    'parse-pure-ip': true,           // 对无域名的流量强制嗅探
    'override-destination': true,    // 用嗅探结果覆盖目标地址
    sniff: {
      HTTP: {
        ports: [80, '8080-8880'],
        'override-destination': true,
      },
      TLS: {
        ports: [443, 8443],
      },
      QUIC: {
        ports: [443],
      },
    },
    // 强制嗅探的域名（这些服务可能仅通过 IP 连接）
    'force-domain': [
      '+.netflix.com','+.amazonaws.com','+.media.dssott.com','+.v2ex.com',
    ],
    // 跳过嗅探的域名（IoT 设备、Apple Push 等不需要嗅探）
    'skip-domain': [
      'Mijia Cloud',
      'dlg.io.mi.com',
      '+.oray.com',
      '+.sunlogin.net',
      '+.push.apple.com',
    ],
  };

  if (logger) {
    logger.info('sniffer-built', {
      forceDomainCount: config['force-domain'].length,
      forceDnsMapping: config['force-dns-mapping'],
      parsePureIp: config['parse-pure-ip'],
      skipDomainCount: config['skip-domain'].length,
      sniffProtocolCount: Object.keys(config.sniff).length,
    });
  }

  return config;
}

/**
 * Build the embedded NTP client config.
 * The core uses the offset for protocols that are sensitive to clock skew.
 */
export function buildNtpConfig(logger = null) {
  const config = {
    enable: true,
    server: 'time.cloudflare.com',
    port: 123,
    interval: 30,
    'write-to-system': false,
    'dialer-proxy': 'DIRECT',
  };

  if (logger) {
    logger.info('ntp-built', {
      enable: config.enable,
      interval: config.interval,
      server: config.server,
      writeToSystem: config['write-to-system'],
    });
  }

  return config;
}

/**
 * Apply the network feature flags to the config.
 * Disabled features are removed so an incoming subscription cannot re-enable them.
 */
export function applyNetworkFeatures(config, features, platform, logger = null) {
  config.tun = buildTunConfig(platform, features?.tun === true, logger);

  if (features?.sniffer) {
    config.sniffer = buildSnifferConfig(logger);
  } else {
    delete config.sniffer;
  }

  if (features?.ntp) {
    config.ntp = buildNtpConfig(logger);
  } else {
    delete config.ntp;
  }

  return config;
}

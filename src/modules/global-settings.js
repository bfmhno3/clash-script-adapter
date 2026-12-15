/**
 * 构建全局基础配置，根据平台适配部分参数。
 * @param {'windows'|'macos'|'linux'|'android'|'unknown'} platform
 */
export function buildGlobalSettings(platform, logger = null) {
  const config = {
    mode: 'rule',                    // 规则匹配模式（非 global/direct）
    'keep-alive-interval': 15,
    'keep-alive-idle': 60,
    'disable-keep-alive': true,
    'find-process-mode': platform === 'android' ? 'off' : 'strict',
    profile: {
      'store-selected': true,     // 缓存策略组选择，下次启动沿用
      'store-fake-ip': true,      // 缓存 fake-ip 映射，域名重连时复用
    },
    'unified-delay': true,        // 统一延迟计算（消除握手差异）
    'tcp-concurrent': true,       // TCP 并发连接（多 IP 时用最快的）
    ipv6: true,                   // Enable IPv6 so AAAA-derived connections are usable
    'geodata-mode': true,         // 使用 dat 格式 geoip（非 mmdb）
    'geodata-loader': 'standard', // 标准加载器（非 memconservative）
    'geo-auto-update': true,
    'geo-update-interval': 24,
    'geox-url': {
      geoip: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geoip.dat',
      geosite: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geosite.dat',
    },
    'global-ua': 'clash.meta',
    'etag-support': true,
  };

  // routing-mark 仅在 Linux 下有意义（配合 iptables/nftables 策略路由）
  if (platform === 'linux' || platform === 'unknown') {
    config['routing-mark'] = 6666;
  }

  if (logger) {
    logger.info('global-settings-built', {
      findProcessMode: config['find-process-mode'],
      geoAutoUpdate: config['geo-auto-update'],
      ipv6: config.ipv6,
      platform,
      routingMark: Object.prototype.hasOwnProperty.call(config, 'routing-mark'),
      tcpConcurrent: config['tcp-concurrent'],
      unifiedDelay: config['unified-delay'],
    });
  }

  return config;
}

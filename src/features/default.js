export const LOGGING_ENABLED = true;
export const LOGGING_LEVEL = 'info';
// true: full fallback isolation; false: lean fake-ip DNS.
export const DNS_STRICT = false;

/**
 * 默认方案 features 配置
 * 适用场景：通用桌面/路由器，6 个核心地区，无 TUN 透明代理
 */
export const features = {
  tun: false,       // 不包含 TUN 配置（需客户端自行配置或不需要透明代理）
  sniffer: true,    // 包含嗅探器，提升仅 IP 访问场景的分流命中率
  ntp: true,        // 包含 NTP 配置，防止时间偏差导致 TLS 握手失败
  dns: {
    strict: DNS_STRICT,
  },
  logging: {
    enabled: LOGGING_ENABLED,
    level: LOGGING_LEVEL,
  },

  // 地区选择：仅核心 6 区
  regions: {
    core: ['hk', 'us', 'jp', 'sg', 'tw', 'kr'],
    extended: [],   // 不包含扩展地区（CA, GB, FR, DE, NL, TR, RU）
    special: [],    // 不包含特殊分组（other, home, low）
  },

  outbounds: {
    pruneEmptyRegions: false,  // Drop regional groups that have no real node
  },

  routing: {
    youtubeQuicBlock: true,  // Reject YouTube QUIC so it falls back to TCP
  },
};

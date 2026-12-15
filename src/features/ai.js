export const LOGGING_ENABLED = true;
export const LOGGING_LEVEL = 'info';
// true: full fallback isolation; false: lean fake-ip DNS.
export const DNS_STRICT = false;

/**
 * AI 方案 features 配置
 * 适用场景：AI 订阅服务，国内直连，其余流量固定单节点出口
 */
export const features = {
  tun: true,        // TUN covers apps that ignore the system proxy.
  sniffer: true,    // Domain sniffing restores hostnames for fake-ip traffic.
  ntp: true,
  dns: {
    strict: DNS_STRICT,
  },
  logging: {
    enabled: LOGGING_ENABLED,
    level: LOGGING_LEVEL,
  },

  // No regional groups: the fixed exit selector ignores regions.
  regions: {
    core: [],
    extended: [],
    special: [],
  },

  outbounds: {
    pruneEmptyRegions: false,  // Drop regional groups that have no real node
  },

  routing: {
    youtubeQuicBlock: false,  // Reject YouTube QUIC so it falls back to TCP
  },
};

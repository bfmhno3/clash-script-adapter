import { GROUP } from './outbounds/names.js';

// ====== Basic rules (always included) ======
function buildBasicRules(features, processRules, directTarget) {
  return [
    'GEOSITE,private,' + directTarget,
    'RULE-SET,private_IP,' + directTarget + ',no-resolve',
    ...processRules,
    'RULE-SET,Project_Direct_Domain,' + directTarget,
    ...(features.rules.stableEgress || features.rules.ai ?
      ['RULE-SET,Project_AI_CN_Domain,' + GROUP.AI_CN] : []),
    ...(!features.rules.stableEgress && features.rules.adBlock ?
      ['GEOSITE,category-ads-all,' + GROUP.ADBLOCK] : []),
    'GEOSITE,category-games@cn,' + directTarget,
    'GEOSITE,category-games-cn,' + directTarget,
    'RULE-SET,Steam_CDN_Domain,' + directTarget,
    'RULE-SET,Steam_CDN_IP,' + directTarget + ',no-resolve',
    'GEOSITE,category-game-platforms-download,' + directTarget,
    'GEOSITE,category-public-tracker,' + directTarget,
  ];
}

function buildCustomRules(proxyTarget, directTarget, googleCnTarget) {
  return [
    'RULE-SET,Custom_Direct_Domain,' + directTarget,
    'RULE-SET,Custom_Direct_IP,' + directTarget + ',no-resolve',
    'RULE-SET,Custom_Proxy_Domain,' + proxyTarget,
    'RULE-SET,Custom_Proxy_IP,' + proxyTarget + ',no-resolve',
    'GEOSITE,google-cn,' + googleCnTarget,
  ];
}

const YOUTUBE_QUIC_REJECT_RULE =
  'AND,((NETWORK,UDP),(DST-PORT,443),(GEOSITE,youtube)),REJECT';

// ====== Streaming rules ======
const STREAMING_RULES = [
  'GEOSITE,youtube,' + GROUP.YOUTUBE,
  'GEOSITE,apple-tvplus,' + GROUP.APPLETV,
  'GEOSITE,netflix,' + GROUP.NETFLIX,
  'GEOSITE,disney,' + GROUP.DISNEY,
  'GEOSITE,hbo,' + GROUP.HBO,
  'GEOSITE,primevideo,' + GROUP.PRIMEVIDEO,
  'GEOSITE,category-emby,' + GROUP.EMBY,
  'GEOSITE,spotify,' + GROUP.SPOTIFY,
  'GEOSITE,bahamut,' + GROUP.BAHAMUT,
];

// ====== AI service rules ======
function buildAiRules(proxyTarget) {
  return [
    'GEOSITE,openai,' + proxyTarget,
    'GEOSITE,google-gemini,' + proxyTarget,
    'GEOSITE,category-ai-cn,' + GROUP.AI_CN,
    'AND,((GEOSITE,category-ai-!cn),(GEOSITE,cn)),' + GROUP.AI_CN,
    'GEOSITE,category-ai-!cn,' + proxyTarget,
  ];
}

// ====== Social, communication, and common service rules ======
const SOCIAL_SERVICE_RULES = [
  'GEOSITE,github,' + GROUP.GITHUB,
  'GEOSITE,category-speedtest,' + GROUP.SPEEDTEST,
  'GEOSITE,googlefcm,' + GROUP.GOOGLE,
  'GEOSITE,tiktok,' + GROUP.TIKTOK,
];

const SOCIAL_RULES = [
  'GEOSITE,category-communication,' + GROUP.IM,
  'GEOSITE,category-social-media-!cn,' + GROUP.SOCIAL,
  'GEOSITE,apple,' + GROUP.APPLE,
  'GEOSITE,microsoft,' + GROUP.MICROSOFT,
  'GEOSITE,google,' + GROUP.GOOGLE,
  'GEOSITE,category-ecommerce@cn,' + GROUP.DIRECT,
  'AND,((GEOSITE,category-ecommerce),(GEOSITE,cn)),' + GROUP.DIRECT,
  'GEOSITE,category-ecommerce,' + GROUP.ECOMMERCE,
  'GEOSITE,category-entertainment,' + GROUP.MEDIA,
  'GEOSITE,gfw,' + GROUP.MANUAL,
  'RULE-SET,telegram,' + GROUP.IM + ',no-resolve',
  'RULE-SET,twitter,' + GROUP.SOCIAL + ',no-resolve',
  'RULE-SET,facebook,' + GROUP.SOCIAL + ',no-resolve',
  'RULE-SET,google-ip,' + GROUP.GOOGLE + ',no-resolve',
  'RULE-SET,netflix-ip,' + GROUP.NETFLIX + ',no-resolve',
];

// ====== Gaming rules ======
const GAMING_RULES = [
  'GEOSITE,steam,' + GROUP.STEAM,
  'GEOSITE,category-games,' + GROUP.GAMING,
];

// ====== Special service rules ======
const SPECIAL_RULES = [
  'GEOSITE,talkatone,' + GROUP.TALKATONE,
  'GEOSITE,onedrive,' + GROUP.ONEDRIVE,
  'GEOSITE,category-pt,' + GROUP.PT,
  'GEOSITE,paypal,' + GROUP.PAYPAL,
];

// ====== P2P and overlay network rules ======
// Daemon processes of overlay networks must reach peers directly. Android
// gets no process rules: it allows one active VPN, so the clients cannot
// run next to Tailscale there.
const P2P_PROCESS_NAMES = {
  windows: ['tailscaled.exe', 'zerotier-one_x64.exe'],
  macos: ['tailscaled', 'zerotier-one'],
  linux: ['tailscaled', 'zerotier-one'],
  android: [],
  unknown: ['tailscaled', 'tailscaled.exe', 'zerotier-one', 'zerotier-one_x64.exe'],
};

// Traffic on other ports (BT, games, P2P) stays off the airport by default.
const NON_STANDARD_PORT_RULE =
  'NOT,((DST-PORT,80/443/8080/8443)),' + GROUP.NON_STD;

// ====== Tail rules (always included) ======
// China-direct rules plus MATCH; MATCH must stay last.
const TAIL_RULES = [
  'GEOSITE,cn,' + GROUP.DIRECT,
  'RULE-SET,cn-ip,' + GROUP.DIRECT + ',no-resolve',
  'MATCH,' + GROUP.CATCH_ALL,
];

// ====== Stable egress rules (AI preset) ======
// AI targets come before Apple/Microsoft so those GEOSITE rules cannot
// capture AI hostnames; everything unmatched still exits the fixed node.
// Direct targets use the builtin DIRECT outbound: the fixed-egress config
// ships no dedicated Direct selector, so no rule can be switched away from it.
function buildStableRules(features, processRules, udpRules) {
  return [
    ...buildBasicRules(features, processRules, 'DIRECT'),
    ...buildAiRules(GROUP.STABLE),
    'GEOSITE,apple-intelligence,' + GROUP.STABLE,
    'DOMAIN-SUFFIX,openai.azure.com,' + GROUP.STABLE,
    'DOMAIN-SUFFIX,cognitiveservices.azure.com,' + GROUP.STABLE,
    'GEOSITE,github,' + GROUP.GITHUB,
    ...buildCustomRules(GROUP.STABLE, 'DIRECT', GROUP.STABLE),
    'GEOSITE,apple,' + GROUP.APPLE,
    'GEOSITE,microsoft,' + GROUP.MICROSOFT,
    ...udpRules,
    'GEOSITE,cn,DIRECT',
    'RULE-SET,cn-ip,DIRECT,no-resolve',
    'MATCH,' + GROUP.STABLE,
  ];
}

/**
 * Build route rules from feature switches.
 * @param {Object} features Feature switches.
 * @param {string} [platform] Platform included in logging context.
 * @returns {string[]} Rules in Clash format.
 */
export function buildRules(features, platform, logger = null) {
  // Daemons take priority, but other services can share their UDP ports.
  const processRules = features.rules.p2pDirect ?
    (P2P_PROCESS_NAMES[platform] || []).map(name => 'PROCESS-NAME,' + name + ',DIRECT') : [];
  const udpRules = features.rules.p2pDirect ?
    ['AND,((NETWORK,UDP),(DST-PORT,41641/9993)),DIRECT'] : [];

  if (features.rules.stableEgress) {
    const rules = buildStableRules(features, processRules, udpRules);
    if (logger) {
      logger.info('rules-built', {
        mode: 'stable',
        p2pDirect: features.rules.p2pDirect === true,
        p2pRuleCount: processRules.length + udpRules.length,
        platform,
        ruleCount: rules.length,
        stableEgress: true,
      });
    }
    return rules;
  }

  const rules = [
    ...buildBasicRules(features, processRules, GROUP.DIRECT),
    // Rejecting QUIC makes YouTube fall back to TCP/TLS, which stays stable
    // on airports with missing or throttled UDP.
    ...(features.rules.streaming && features.rules.youtubeQuicBlock ?
      [YOUTUBE_QUIC_REJECT_RULE] : []),
    ...(features.rules.streaming ? STREAMING_RULES : []),
    ...(features.rules.ai ? buildAiRules(GROUP.AI) : []),
    // Special rules precede social so OneDrive wins over the microsoft GEOSITE.
    ...(features.rules.special ? SPECIAL_RULES : []),
    ...(features.rules.gaming ? GAMING_RULES : []),
    ...(features.rules.social ? SOCIAL_SERVICE_RULES : []),
    ...buildCustomRules(
      GROUP.MANUAL,
      GROUP.DIRECT,
      features.rules.social ? GROUP.GOOGLE : GROUP.MANUAL
    ),
    ...(features.rules.social ? SOCIAL_RULES : []),
    ...udpRules,
    NON_STANDARD_PORT_RULE,
    ...TAIL_RULES,
  ];

  if (logger) {
    logger.info('rules-built', {
      adBlock: features.rules.adBlock === true,
      ai: features.rules.ai,
      gaming: features.rules.gaming,
      p2pDirect: features.rules.p2pDirect === true,
      p2pRuleCount: processRules.length + udpRules.length,
      platform,
      ruleCount: rules.length,
      social: features.rules.social,
      special: features.rules.special,
      streaming: features.rules.streaming,
      youtubeQuicBlock: features.rules.youtubeQuicBlock === true,
    });
  }

  return rules;
}

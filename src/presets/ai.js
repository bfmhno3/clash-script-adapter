/**
 * AI 方案入口（国内直连 + 固定单节点出口，含 TUN + Sniffer）
 * 构建产物：ai.min.js
 */
import { LOGGING_ENABLED, features } from '../features/ai.js';
import { createLogger } from '../modules/logger.js';
import { fixedOutbounds } from '../modules/outbounds/fixed.js';
import { generateConfig } from '../modules/pipeline.js';
import { privateNetwork } from '../modules/services/private-network.js';
import { tailscale } from '../modules/services/tailscale.js';
import { zerotier } from '../modules/services/zerotier.js';
import { projectDirect } from '../modules/services/project-direct.js';
import { gamesCn } from '../modules/services/games-cn.js';
import { steamCdn } from '../modules/services/steam-cdn.js';
import { gameDownloads } from '../modules/services/game-downloads.js';
import { nvidiaDownload } from '../modules/services/nvidia-download.js';
import { publicTrackers } from '../modules/services/public-trackers.js';
import { openai } from '../modules/services/openai.js';
import { gemini } from '../modules/services/gemini.js';
import { aiCn } from '../modules/services/ai-cn.js';
import { aiGlobal } from '../modules/services/ai-global.js';
import { appleIntelligence } from '../modules/services/apple-intelligence.js';
import { azureOpenai } from '../modules/services/azure-openai.js';
import { github } from '../modules/services/github.js';
import { customDirect } from '../modules/services/custom-direct.js';
import { customProxy } from '../modules/services/custom-proxy.js';
import { googleCn } from '../modules/services/google-cn.js';
import { apple } from '../modules/services/apple.js';
import { microsoft } from '../modules/services/microsoft.js';
import { china } from '../modules/services/china.js';
import { match } from '../modules/services/match.js';

const PROFILE = {
  name: 'ai',
  outbounds: fixedOutbounds,
  services: [
    privateNetwork,
    tailscale,
    zerotier,
    projectDirect,
    gamesCn,
    steamCdn,
    gameDownloads,
    nvidiaDownload,
    publicTrackers,
    openai,
    gemini,
    aiCn,
    aiGlobal,
    appleIntelligence,
    azureOpenai,
    github,
    customDirect,
    customProxy,
    googleCn,
    apple,
    microsoft,
    china,
    match,
  ],
};

function main(config, profilename, rulesetPath) {
  const logger = LOGGING_ENABLED ?
    createLogger('preset.ai', features.logging) :
    null;
  return generateConfig(config, rulesetPath, PROFILE, features, logger);
}

export { PROFILE, main };

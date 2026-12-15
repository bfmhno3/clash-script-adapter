/**
 * 轻量方案入口（3 精简地区，无 TUN，无 Sniffer）
 * 构建产物：clash_verge_rev_lite.min.js
 */
import { LOGGING_ENABLED, features } from '../features/lite.js';
import { createLogger } from '../modules/logger.js';
import { balancedOutbounds } from '../modules/outbounds/balanced.js';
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
import { youtube } from '../modules/services/youtube.js';
import { appleTv } from '../modules/services/apple-tv.js';
import { netflix } from '../modules/services/netflix.js';
import { disney } from '../modules/services/disney.js';
import { hbo } from '../modules/services/hbo.js';
import { primeVideo } from '../modules/services/prime-video.js';
import { emby } from '../modules/services/emby.js';
import { spotify } from '../modules/services/spotify.js';
import { bahamut } from '../modules/services/bahamut.js';
import { customDirect } from '../modules/services/custom-direct.js';
import { customProxy } from '../modules/services/custom-proxy.js';
import { googleCn } from '../modules/services/google-cn.js';
import { nonStandardPorts } from '../modules/services/non-standard-ports.js';
import { china } from '../modules/services/china.js';
import { match } from '../modules/services/match.js';

const PROFILE = {
  name: 'lite',
  outbounds: balancedOutbounds,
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
    youtube,
    appleTv,
    netflix,
    disney,
    hbo,
    primeVideo,
    emby,
    spotify,
    bahamut,
    customDirect,
    customProxy,
    googleCn,
    nonStandardPorts,
    china,
    match,
  ],
};

function main(config, profilename, rulesetPath) {
  const logger = LOGGING_ENABLED ?
    createLogger('preset.lite', features.logging) :
    null;
  return generateConfig(config, rulesetPath, PROFILE, features, logger);
}

export { PROFILE, main };

/**
 * 完整方案入口（16 地区，含 TUN + Sniffer）
 * 构建产物：clash_verge_rev_full.min.js
 */
import { LOGGING_ENABLED, features } from '../features/full.js';
import { createLogger } from '../modules/logger.js';
import { balancedOutbounds } from '../modules/outbounds/balanced.js';
import { generateConfig } from '../modules/pipeline.js';
import { privateNetwork } from '../modules/services/private-network.js';
import { tailscale } from '../modules/services/tailscale.js';
import { zerotier } from '../modules/services/zerotier.js';
import { projectDirect } from '../modules/services/project-direct.js';
import { ads } from '../modules/services/ads.js';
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
import { openai } from '../modules/services/openai.js';
import { gemini } from '../modules/services/gemini.js';
import { aiCn } from '../modules/services/ai-cn.js';
import { aiGlobal } from '../modules/services/ai-global.js';
import { talkatone } from '../modules/services/talkatone.js';
import { onedrive } from '../modules/services/onedrive.js';
import { ptSites } from '../modules/services/pt-sites.js';
import { paypal } from '../modules/services/paypal.js';
import { steam } from '../modules/services/steam.js';
import { games } from '../modules/services/games.js';
import { github } from '../modules/services/github.js';
import { speedtest } from '../modules/services/speedtest.js';
import { customDirect } from '../modules/services/custom-direct.js';
import { customProxy } from '../modules/services/custom-proxy.js';
import { googleCn } from '../modules/services/google-cn.js';
import { communication } from '../modules/services/communication.js';
import { telegram } from '../modules/services/telegram.js';
import { socialMedia } from '../modules/services/social-media.js';
import { twitter } from '../modules/services/twitter.js';
import { facebook } from '../modules/services/facebook.js';
import { apple } from '../modules/services/apple.js';
import { microsoft } from '../modules/services/microsoft.js';
import { nvidia } from '../modules/services/nvidia.js';
import { google } from '../modules/services/google.js';
import { tiktok } from '../modules/services/tiktok.js';
import { ecommerce } from '../modules/services/ecommerce.js';
import { entertainment } from '../modules/services/entertainment.js';
import { gfw } from '../modules/services/gfw.js';
import { nonStandardPorts } from '../modules/services/non-standard-ports.js';
import { china } from '../modules/services/china.js';
import { match } from '../modules/services/match.js';

const PROFILE = {
  name: 'full',
  outbounds: balancedOutbounds,
  services: [
    privateNetwork,
    tailscale,
    zerotier,
    projectDirect,
    ads,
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
    openai,
    gemini,
    aiCn,
    aiGlobal,
    talkatone,
    onedrive,
    ptSites,
    paypal,
    steam,
    games,
    github,
    speedtest,
    customDirect,
    customProxy,
    googleCn,
    communication,
    telegram,
    socialMedia,
    twitter,
    facebook,
    apple,
    microsoft,
    nvidia,
    google,
    tiktok,
    ecommerce,
    entertainment,
    gfw,
    nonStandardPorts,
    china,
    match,
  ],
};

function main(config, profilename, rulesetPath) {
  const logger = LOGGING_ENABLED ?
    createLogger('preset.full', features.logging) :
    null;
  return generateConfig(config, rulesetPath, PROFILE, features, logger);
}

export { PROFILE, main };

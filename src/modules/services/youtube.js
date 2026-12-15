import { geosite, rule } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { YOUTUBE } from '../outbounds/selectors.js';

export const youtube = {
  id: 'youtube',
  rules(features) {
    return [
      // Rejecting QUIC makes YouTube fall back to TCP/TLS, which stays stable
      // on airports with missing or throttled UDP.
      ...(features.routing.youtubeQuicBlock ?
        [rule(
          STAGE.SERVICE,
          'AND,((NETWORK,UDP),(DST-PORT,443),(GEOSITE,youtube))',
          'REJECT'
        )] : []),
      geosite(STAGE.SERVICE, 'youtube', YOUTUBE),
    ];
  },
};

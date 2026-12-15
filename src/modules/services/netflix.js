import { ipRuleSet } from '../routing/providers.js';
import { geosite, ruleSet } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { NETFLIX } from '../outbounds/selectors.js';

const NETFLIX_IP = ipRuleSet('netflix-ip',
  'https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/netflix.mrs');

export const netflix = {
  id: 'netflix',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'netflix', NETFLIX),
      ruleSet(STAGE.IP, NETFLIX_IP, NETFLIX),
    ];
  },
};

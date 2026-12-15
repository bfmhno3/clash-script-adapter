import { ipRuleSet } from '../routing/providers.js';
import { geosite, ruleSet } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { GOOGLE } from '../outbounds/selectors.js';

const GOOGLE_IP = ipRuleSet('google-ip',
  'https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/google.mrs');

export const google = {
  id: 'google',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'googlefcm', GOOGLE),
      geosite(STAGE.BROAD, 'google', GOOGLE),
      ruleSet(STAGE.IP, GOOGLE_IP, GOOGLE),
    ];
  },
};

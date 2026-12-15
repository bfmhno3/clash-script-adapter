import { ipRuleSet } from '../routing/providers.js';
import { ruleSet } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { SOCIAL } from '../outbounds/selectors.js';

const FACEBOOK_IP = ipRuleSet('facebook',
  'https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/facebook.mrs');

export const facebook = {
  id: 'facebook',
  rules() {
    return [
      ruleSet(STAGE.IP, FACEBOOK_IP, SOCIAL),
    ];
  },
};

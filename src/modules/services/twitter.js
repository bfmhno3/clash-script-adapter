import { ipRuleSet } from '../routing/providers.js';
import { ruleSet } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { SOCIAL } from '../outbounds/selectors.js';

const TWITTER_IP = ipRuleSet('twitter',
  'https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/twitter.mrs');

export const twitter = {
  id: 'twitter',
  rules() {
    return [
      ruleSet(STAGE.IP, TWITTER_IP, SOCIAL),
    ];
  },
};

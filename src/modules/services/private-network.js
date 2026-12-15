import { ipRuleSet } from '../routing/providers.js';
import { geosite, ROLE, ruleSet } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';

const PRIVATE_IP = ipRuleSet('private_IP',
  'https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/private.mrs');

export const privateNetwork = {
  id: 'private-network',
  rules() {
    return [
      geosite(STAGE.PRIVATE, 'private', ROLE.DIRECT),
      ruleSet(STAGE.PRIVATE, PRIVATE_IP, ROLE.DIRECT),
    ];
  },
};

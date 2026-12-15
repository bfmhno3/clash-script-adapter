import { ipRuleSet } from '../routing/providers.js';
import { geosite, ROLE, ruleSet } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';

const CN_IP = ipRuleSet('cn-ip',
  'https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/cn.mrs');

export const china = {
  id: 'china',
  rules() {
    return [
      geosite(STAGE.FINAL, 'cn', ROLE.DIRECT),
      ruleSet(STAGE.FINAL, CN_IP, ROLE.DIRECT),
    ];
  },
};

import { ipRuleSet } from '../routing/providers.js';
import { ruleSet } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { IM } from '../outbounds/selectors.js';

const TELEGRAM_IP = ipRuleSet('telegram',
  'https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/telegram.mrs');

export const telegram = {
  id: 'telegram',
  rules() {
    return [
      ruleSet(STAGE.IP, TELEGRAM_IP, IM),
    ];
  },
};

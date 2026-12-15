import { domainRuleSet, ipRuleSet } from '../routing/providers.js';
import { ROLE, ruleSet } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';

const CUSTOM_DIRECT_DOMAIN = domainRuleSet('Custom_Direct_Domain',
  'https://raw.githubusercontent.com/Aethersailor/Custom_OpenClash_Rules/main/rule/Custom_Direct_Domain.mrs');
const CUSTOM_DIRECT_IP = ipRuleSet('Custom_Direct_IP',
  'https://raw.githubusercontent.com/Aethersailor/Custom_OpenClash_Rules/main/rule/Custom_Direct_IP.mrs');

export const customDirect = {
  id: 'custom-direct',
  rules() {
    return [
      ruleSet(STAGE.CUSTOM, CUSTOM_DIRECT_DOMAIN, ROLE.DIRECT),
      ruleSet(STAGE.CUSTOM, CUSTOM_DIRECT_IP, ROLE.DIRECT),
    ];
  },
};

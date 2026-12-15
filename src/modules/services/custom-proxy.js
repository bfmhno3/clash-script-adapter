import { domainRuleSet, ipRuleSet } from '../routing/providers.js';
import { ROLE, ruleSet } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';

const CUSTOM_PROXY_DOMAIN = domainRuleSet('Custom_Proxy_Domain',
  'https://raw.githubusercontent.com/Aethersailor/Custom_OpenClash_Rules/main/rule/Custom_Proxy_Domain.mrs');
const CUSTOM_PROXY_IP = ipRuleSet('Custom_Proxy_IP',
  'https://raw.githubusercontent.com/Aethersailor/Custom_OpenClash_Rules/main/rule/Custom_Proxy_IP.mrs');

export const customProxy = {
  id: 'custom-proxy',
  rules() {
    return [
      ruleSet(STAGE.CUSTOM, CUSTOM_PROXY_DOMAIN, ROLE.PROXY),
      ruleSet(STAGE.CUSTOM, CUSTOM_PROXY_IP, ROLE.PROXY),
    ];
  },
};

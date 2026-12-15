import { domainRuleSet, ipRuleSet } from '../routing/providers.js';
import { ROLE, ruleSet } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';

const STEAM_CDN_DOMAIN = domainRuleSet('Steam_CDN_Domain',
  'https://raw.githubusercontent.com/Aethersailor/Custom_OpenClash_Rules/main/rule/Steam_CDN_Domain.mrs');
const STEAM_CDN_IP = ipRuleSet('Steam_CDN_IP',
  'https://raw.githubusercontent.com/Aethersailor/Custom_OpenClash_Rules/main/rule/Steam_CDN_IP.mrs');

export const steamCdn = {
  id: 'steam-cdn',
  rules() {
    return [
      ruleSet(STAGE.DOMESTIC, STEAM_CDN_DOMAIN, ROLE.DIRECT),
      ruleSet(STAGE.DOMESTIC, STEAM_CDN_IP, ROLE.DIRECT),
    ];
  },
};

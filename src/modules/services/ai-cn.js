import { domainRuleSet } from '../routing/providers.js';
import { geosite, rule, ruleSet } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { AI_CN } from '../outbounds/selectors.js';

const PROJECT_AI_CN_DOMAIN = domainRuleSet('Project_AI_CN_Domain',
  'https://raw.githubusercontent.com/bfmhno3/clash-script-adapter/main/rules/ai-cn.list');

export const aiCn = {
  id: 'ai-cn',
  rules() {
    return [
      ruleSet(STAGE.PROJECT, PROJECT_AI_CN_DOMAIN, AI_CN),
      geosite(STAGE.SERVICE, 'category-ai-cn', AI_CN),
      rule(STAGE.SERVICE, 'AND,((GEOSITE,category-ai-!cn),(GEOSITE,cn))', AI_CN),
    ];
  },
};

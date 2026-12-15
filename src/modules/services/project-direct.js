import { domainRuleSet } from '../routing/providers.js';
import { ROLE, ruleSet } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';

const PROJECT_DIRECT_DOMAIN = domainRuleSet('Project_Direct_Domain',
  'https://raw.githubusercontent.com/bfmhno3/clash-script-adapter/main/rules/direct.list');

export const projectDirect = {
  id: 'project-direct',
  rules() {
    return [
      ruleSet(STAGE.PROJECT, PROJECT_DIRECT_DOMAIN, ROLE.DIRECT),
    ];
  },
};

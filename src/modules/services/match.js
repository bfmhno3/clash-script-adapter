import { ROLE, rule } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';

export const match = {
  id: 'match',
  rules() {
    return [
      rule(STAGE.FINAL, 'MATCH', ROLE.FINAL),
    ];
  },
};

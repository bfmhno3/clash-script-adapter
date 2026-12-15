import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { AI } from '../outbounds/selectors.js';

export const aiGlobal = {
  id: 'ai-global',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'category-ai-!cn', AI),
    ];
  },
};

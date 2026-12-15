import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { AI } from '../outbounds/selectors.js';

export const appleIntelligence = {
  id: 'apple-intelligence',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'apple-intelligence', AI),
    ];
  },
};

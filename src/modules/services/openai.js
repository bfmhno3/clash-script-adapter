import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { AI } from '../outbounds/selectors.js';

export const openai = {
  id: 'openai',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'openai', AI),
    ];
  },
};

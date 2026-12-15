import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { AI } from '../outbounds/selectors.js';

export const gemini = {
  id: 'gemini',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'google-gemini', AI),
    ];
  },
};

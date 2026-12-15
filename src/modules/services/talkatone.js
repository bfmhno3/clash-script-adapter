import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { TALKATONE } from '../outbounds/selectors.js';

export const talkatone = {
  id: 'talkatone',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'talkatone', TALKATONE),
    ];
  },
};

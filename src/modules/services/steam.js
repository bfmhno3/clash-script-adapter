import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { STEAM } from '../outbounds/selectors.js';

export const steam = {
  id: 'steam',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'steam', STEAM),
    ];
  },
};

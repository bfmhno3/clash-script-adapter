import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { APPLE } from '../outbounds/selectors.js';

export const apple = {
  id: 'apple',
  rules() {
    return [
      geosite(STAGE.BROAD, 'apple', APPLE),
    ];
  },
};

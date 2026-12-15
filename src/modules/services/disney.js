import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { DISNEY } from '../outbounds/selectors.js';

export const disney = {
  id: 'disney',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'disney', DISNEY),
    ];
  },
};

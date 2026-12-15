import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { HBO } from '../outbounds/selectors.js';

export const hbo = {
  id: 'hbo',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'hbo', HBO),
    ];
  },
};

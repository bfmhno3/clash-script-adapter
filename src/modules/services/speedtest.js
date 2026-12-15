import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { SPEEDTEST } from '../outbounds/selectors.js';

export const speedtest = {
  id: 'speedtest',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'category-speedtest', SPEEDTEST),
    ];
  },
};

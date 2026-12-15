import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { MICROSOFT } from '../outbounds/selectors.js';

export const microsoft = {
  id: 'microsoft',
  rules() {
    return [
      geosite(STAGE.BROAD, 'microsoft', MICROSOFT),
    ];
  },
};

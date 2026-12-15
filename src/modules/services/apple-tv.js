import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { APPLETV } from '../outbounds/selectors.js';

export const appleTv = {
  id: 'apple-tv',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'apple-tvplus', APPLETV),
    ];
  },
};

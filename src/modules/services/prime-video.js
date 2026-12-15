import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { PRIMEVIDEO } from '../outbounds/selectors.js';

export const primeVideo = {
  id: 'prime-video',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'primevideo', PRIMEVIDEO),
    ];
  },
};

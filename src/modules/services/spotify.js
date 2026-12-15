import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { SPOTIFY } from '../outbounds/selectors.js';

export const spotify = {
  id: 'spotify',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'spotify', SPOTIFY),
    ];
  },
};

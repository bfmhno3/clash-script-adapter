import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { TIKTOK } from '../outbounds/selectors.js';

export const tiktok = {
  id: 'tiktok',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'tiktok', TIKTOK),
    ];
  },
};

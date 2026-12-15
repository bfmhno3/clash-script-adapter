import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { ADBLOCK } from '../outbounds/selectors.js';

export const ads = {
  id: 'ads',
  rules() {
    return [
      geosite(STAGE.BLOCK, 'category-ads-all', ADBLOCK),
    ];
  },
};

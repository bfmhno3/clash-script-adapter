import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { MEDIA } from '../outbounds/selectors.js';

export const entertainment = {
  id: 'entertainment',
  rules() {
    return [
      geosite(STAGE.BROAD, 'category-entertainment', MEDIA),
    ];
  },
};

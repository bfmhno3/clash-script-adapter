import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { IM } from '../outbounds/selectors.js';

export const communication = {
  id: 'communication',
  rules() {
    return [
      geosite(STAGE.BROAD, 'category-communication', IM),
    ];
  },
};

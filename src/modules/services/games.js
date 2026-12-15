import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { GAMING } from '../outbounds/selectors.js';

export const games = {
  id: 'games',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'category-games', GAMING),
    ];
  },
};

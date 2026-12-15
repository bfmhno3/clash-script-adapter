import { geosite, ROLE } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';

export const gamesCn = {
  id: 'games-cn',
  rules() {
    return [
      geosite(STAGE.DOMESTIC, 'category-games@cn', ROLE.DIRECT),
      geosite(STAGE.DOMESTIC, 'category-games-cn', ROLE.DIRECT),
    ];
  },
};

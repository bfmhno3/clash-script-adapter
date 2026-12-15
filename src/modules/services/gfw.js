import { geosite, ROLE } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';

export const gfw = {
  id: 'gfw',
  rules() {
    return [
      geosite(STAGE.BROAD, 'gfw', ROLE.PROXY),
    ];
  },
};

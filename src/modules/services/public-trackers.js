import { geosite, ROLE } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';

export const publicTrackers = {
  id: 'public-trackers',
  rules() {
    return [
      geosite(STAGE.DOMESTIC, 'category-public-tracker', ROLE.DIRECT),
    ];
  },
};

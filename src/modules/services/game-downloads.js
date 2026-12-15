import { geosite, ROLE } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';

export const gameDownloads = {
  id: 'game-downloads',
  rules() {
    return [
      geosite(STAGE.DOMESTIC, 'category-game-platforms-download', ROLE.DIRECT),
    ];
  },
};

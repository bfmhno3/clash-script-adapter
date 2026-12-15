import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { SOCIAL } from '../outbounds/selectors.js';

export const socialMedia = {
  id: 'social-media',
  rules() {
    return [
      geosite(STAGE.BROAD, 'category-social-media-!cn', SOCIAL),
    ];
  },
};

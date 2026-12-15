import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { PT } from '../outbounds/selectors.js';

export const ptSites = {
  id: 'pt-sites',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'category-pt', PT),
    ];
  },
};

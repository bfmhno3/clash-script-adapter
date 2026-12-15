import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { EMBY } from '../outbounds/selectors.js';

export const emby = {
  id: 'emby',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'category-emby', EMBY),
    ];
  },
};

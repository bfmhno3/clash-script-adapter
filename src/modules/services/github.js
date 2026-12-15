import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { GITHUB } from '../outbounds/selectors.js';

export const github = {
  id: 'github',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'github', GITHUB),
    ];
  },
};

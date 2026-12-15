import { geosite, ROLE, rule } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { NVIDIA } from '../outbounds/selectors.js';

export const nvidia = {
  id: 'nvidia',
  rules() {
    return [
      geosite(STAGE.BROAD, 'nvidia@cn', ROLE.DIRECT),
      rule(STAGE.BROAD, 'AND,((GEOSITE,nvidia),(GEOSITE,cn))', ROLE.DIRECT),
      geosite(STAGE.BROAD, 'nvidia', NVIDIA),
    ];
  },
};

import { geosite, ROLE, rule } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { ECOMMERCE } from '../outbounds/selectors.js';

export const ecommerce = {
  id: 'ecommerce',
  rules() {
    return [
      geosite(STAGE.BROAD, 'category-ecommerce@cn', ROLE.DIRECT),
      rule(STAGE.BROAD, 'AND,((GEOSITE,category-ecommerce),(GEOSITE,cn))', ROLE.DIRECT),
      geosite(STAGE.BROAD, 'category-ecommerce', ECOMMERCE),
    ];
  },
};

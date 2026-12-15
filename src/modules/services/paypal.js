import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { PAYPAL } from '../outbounds/selectors.js';

export const paypal = {
  id: 'paypal',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'paypal', PAYPAL),
    ];
  },
};

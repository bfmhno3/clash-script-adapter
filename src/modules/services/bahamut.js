import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { BAHAMUT } from '../outbounds/selectors.js';

export const bahamut = {
  id: 'bahamut',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'bahamut', BAHAMUT),
    ];
  },
};

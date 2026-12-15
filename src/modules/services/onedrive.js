import { geosite } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { ONEDRIVE } from '../outbounds/selectors.js';

export const onedrive = {
  id: 'onedrive',
  rules() {
    return [
      geosite(STAGE.SERVICE, 'onedrive', ONEDRIVE),
    ];
  },
};

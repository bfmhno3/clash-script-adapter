import { geosite, weak } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { GOOGLE } from '../outbounds/selectors.js';

export const googleCn = {
  id: 'google-cn',
  rules() {
    return [
      geosite(STAGE.CUSTOM, 'google-cn', weak(GOOGLE)),
    ];
  },
};

import { rule } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { NON_STD } from '../outbounds/selectors.js';

export const nonStandardPorts = {
  id: 'non-standard-ports',
  rules() {
    return [
      // Traffic on other ports (BT, games, P2P) stays off the airport by
      // default.
      rule(STAGE.PORT, 'NOT,((DST-PORT,80/443/8080/8443))', NON_STD),
    ];
  },
};

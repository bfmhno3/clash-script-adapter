import { ROLE, rule } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';

export const nvidiaDownload = {
  id: 'nvidia-download',
  rules() {
    return [
      // Drivers, NVIDIA App installers and CUDA packages are served from a
      // CDN that is reachable from mainland China.
      rule(STAGE.DOMESTIC, 'DOMAIN-SUFFIX,download.nvidia.com', ROLE.DIRECT),
    ];
  },
};

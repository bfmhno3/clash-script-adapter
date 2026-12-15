import { rule } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';
import { AI } from '../outbounds/selectors.js';

export const azureOpenai = {
  id: 'azure-openai',
  rules() {
    return [
      rule(STAGE.SERVICE, 'DOMAIN-SUFFIX,openai.azure.com', AI),
      rule(STAGE.SERVICE, 'DOMAIN-SUFFIX,cognitiveservices.azure.com', AI),
    ];
  },
};

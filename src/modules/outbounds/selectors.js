import { GROUP } from './names.js';
import {
  ASIA_STREAMING_REGIONS,
  GLOBAL_REGIONS,
  US_REGIONS,
  autoFirst,
  autoWithDirectLast,
  directFirst,
  directThenAuto,
  fixedDirectFirst,
  fixedProxyFirst,
  preferRegions,
  testedRegions,
  testedRegionsWithDirect,
} from './choices.js';

// Each selector is {name, balanced, fixed?}. Without a fixed choice function
// the selector collapses into the Fixed Exit group in fixed mode.
export const AI = {
  name: GROUP.AI,
  balanced: preferRegions(GLOBAL_REGIONS),
};

export const AI_CN = {
  name: GROUP.AI_CN,
  balanced: ctx => [
    'DIRECT', ctx.ref(AI), ...preferRegions(GLOBAL_REGIONS)(ctx),
  ],
  fixed: fixedDirectFirst,
};

export const GOOGLE = {
  name: GROUP.GOOGLE,
  balanced: autoFirst,
};

export const IM = {
  name: GROUP.IM,
  balanced: autoFirst,
};

export const SOCIAL = {
  name: GROUP.SOCIAL,
  balanced: autoFirst,
};

export const MEDIA = {
  name: GROUP.MEDIA,
  balanced: autoFirst,
};

export const ECOMMERCE = {
  name: GROUP.ECOMMERCE,
  balanced: autoFirst,
};

export const GITHUB = {
  name: GROUP.GITHUB,
  balanced: autoWithDirectLast,
  fixed: fixedProxyFirst,
};

export const TIKTOK = {
  name: GROUP.TIKTOK,
  balanced: preferRegions(GLOBAL_REGIONS),
};

export const TALKATONE = {
  name: GROUP.TALKATONE,
  balanced: preferRegions(US_REGIONS),
};

export const HBO = {
  name: GROUP.HBO,
  balanced: preferRegions(US_REGIONS),
};

export const PRIMEVIDEO = {
  name: GROUP.PRIMEVIDEO,
  balanced: preferRegions(US_REGIONS),
};

export const NETFLIX = {
  name: GROUP.NETFLIX,
  balanced: preferRegions(ASIA_STREAMING_REGIONS),
};

export const DISNEY = {
  name: GROUP.DISNEY,
  balanced: preferRegions(ASIA_STREAMING_REGIONS),
};

export const SPOTIFY = {
  name: GROUP.SPOTIFY,
  balanced: preferRegions(ASIA_STREAMING_REGIONS),
};

export const YOUTUBE = {
  name: GROUP.YOUTUBE,
  balanced: testedRegions,
};

export const EMBY = {
  name: GROUP.EMBY,
  balanced: testedRegions,
};

export const APPLETV = {
  name: GROUP.APPLETV,
  balanced: directFirst,
};

export const ONEDRIVE = {
  name: GROUP.ONEDRIVE,
  balanced: directFirst,
};

export const PAYPAL = {
  name: GROUP.PAYPAL,
  balanced: directFirst,
};

export const PT = {
  name: GROUP.PT,
  balanced: directFirst,
};

export const SPEEDTEST = {
  name: GROUP.SPEEDTEST,
  balanced: directFirst,
};

export const APPLE = {
  name: GROUP.APPLE,
  balanced: directThenAuto,
  fixed: fixedDirectFirst,
};

export const MICROSOFT = {
  name: GROUP.MICROSOFT,
  balanced: directThenAuto,
  fixed: fixedDirectFirst,
};

export const NVIDIA = {
  name: GROUP.NVIDIA,
  balanced: autoWithDirectLast,
};

export const BAHAMUT = {
  name: GROUP.BAHAMUT,
  balanced: ctx => (
    ctx.region('tw') ? [ctx.region('tw'), ctx.direct, ctx.proxy] : [ctx.proxy, ctx.direct]
  ),
};

export const GAMING = {
  name: GROUP.GAMING,
  balanced: testedRegionsWithDirect,
};

export const STEAM = {
  name: GROUP.STEAM,
  balanced: testedRegionsWithDirect,
};

export const ADBLOCK = {
  name: GROUP.ADBLOCK,
  balanced: () => ['REJECT', 'DIRECT'],
};

export const NON_STD = {
  name: GROUP.NON_STD,
  balanced: ctx => [ctx.direct, ctx.final],
};

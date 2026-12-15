// Ordered member lists shared by selectors. Templates take a balanced
// context unless their name starts with "fixed".
export const GLOBAL_REGIONS = ['us', 'sg', 'jp', 'tw'];
export const ASIA_STREAMING_REGIONS = ['hk', 'sg', 'tw'];
export const US_REGIONS = ['us'];

export const autoFirst = ctx => [
  ctx.auto, ctx.proxy, ...ctx.regions, ...ctx.nodes,
];
export const directFirst = ctx => [
  ctx.direct, ctx.proxy, ctx.auto, ...ctx.regions, ...ctx.nodes,
];
export const directThenAuto = ctx => [
  ctx.direct, ctx.auto, ctx.proxy, ...ctx.regions, ...ctx.nodes,
];
export const autoWithDirectLast = ctx => [
  ctx.auto, ctx.proxy, ...ctx.regions, ...ctx.nodes, ctx.direct,
];
export const testedRegions = ctx => [
  ctx.auto, ctx.proxy, ...ctx.available, ...ctx.nodes,
];
export const testedRegionsWithDirect = ctx => [
  ctx.auto, ctx.direct, ctx.proxy, ...ctx.available, ...ctx.nodes,
];
export const preferRegions = codes => ctx => [
  ...ctx.prefer(codes), ctx.proxy, ctx.auto, ...ctx.available, ...ctx.nodes,
];
export const fixedDirectFirst = ctx => ['DIRECT', ctx.proxy, ...ctx.nodes];
export const fixedProxyFirst = ctx => [ctx.proxy, 'DIRECT', ...ctx.nodes];

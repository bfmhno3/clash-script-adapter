export const PLATFORM_TARGETS = ['windows', 'macos', 'linux', 'android'];

/**
 * Return the platform baked in at build time; source runs (tests) read the
 * same global, and generic builds resolve to 'unknown'.
 * @param {Object|null} logger Logger instance.
 * @returns {'windows'|'macos'|'linux'|'android'|'unknown'}
 */
export function getTargetPlatform(logger = null) {
  const platform = typeof __TARGET_PLATFORM__ === 'string' ?
    __TARGET_PLATFORM__ :
    'unknown';
  if (logger) logger.debug('platform-selected', { platform, source: 'build' });
  return platform;
}

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { PLATFORM_TARGETS, getTargetPlatform } from '../src/modules/platform.js';

describe('getTargetPlatform', () => {
  it('returns unknown when no build-time platform is defined', () => {
    delete globalThis.__TARGET_PLATFORM__;
    assert.equal(getTargetPlatform(), 'unknown');
  });

  it('returns the build-time platform and logs its source', () => {
    const calls = [];
    const logger = { debug: (event, context) => calls.push({ event, context }) };
    globalThis.__TARGET_PLATFORM__ = 'android';

    try {
      assert.equal(getTargetPlatform(logger), 'android');
    } finally {
      delete globalThis.__TARGET_PLATFORM__;
    }

    assert.deepEqual(calls, [{
      event: 'platform-selected',
      context: { platform: 'android', source: 'build' },
    }]);
  });

  it('lists the four platform build targets', () => {
    assert.deepEqual(PLATFORM_TARGETS, ['windows', 'macos', 'linux', 'android']);
  });
});

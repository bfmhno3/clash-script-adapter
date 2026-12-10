import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { main as fullMain } from '../src/presets/full.js';
import { main as defaultMain } from '../src/presets/default.js';
import { main as liteMain } from '../src/presets/lite.js';
import { main as aiMain } from '../src/presets/ai.js';
import { PLATFORM_TARGETS } from '../src/modules/platform.js';
import { buildIntegrityFixture, collectConfigProblems } from './helpers/config-integrity.mjs';

const PRESETS = { lite: liteMain, default: defaultMain, full: fullMain, ai: aiMain };

function runPreset(main, platform, input) {
  const originalConsole = globalThis.console;
  globalThis.console = { log() {}, warn() {}, error() {} };
  globalThis.__TARGET_PLATFORM__ = platform;

  try {
    return main(input, 'Profile');
  } finally {
    delete globalThis.__TARGET_PLATFORM__;
    globalThis.console = originalConsole;
  }
}

describe('config integrity from source', () => {
  for (const [preset, main] of Object.entries(PRESETS)) {
    for (const platform of ['unknown', ...PLATFORM_TARGETS]) {
      it(`${preset}/${platform} with proxies`, () => {
        const config = runPreset(main, platform, buildIntegrityFixture());
        assert.deepEqual(collectConfigProblems(config), []);
      });

      it(`${preset}/${platform} without proxies`, () => {
        const config = runPreset(main, platform, { proxies: [] });
        assert.deepEqual(collectConfigProblems(config), []);
      });
    }
  }
});

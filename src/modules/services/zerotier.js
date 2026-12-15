import { rule } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';

// The daemon must reach peers directly. Android gets no process rules: it
// allows one active VPN, so the client cannot run next to ZeroTier there.
const PROCESS_NAMES = {
  windows: ['zerotier-one_x64.exe'],
  macos: ['zerotier-one'],
  linux: ['zerotier-one'],
  android: [],
  unknown: ['zerotier-one', 'zerotier-one_x64.exe'],
};

export const zerotier = {
  id: 'zerotier',
  rules(features, platform) {
    return [
      ...(PROCESS_NAMES[platform] || []).map(name => (
        rule(STAGE.DAEMON, 'PROCESS-NAME,' + name, 'DIRECT')
      )),
      // Other services can share the port, so this stays behind them.
      rule(STAGE.PORT, 'AND,((NETWORK,UDP),(DST-PORT,9993))', 'DIRECT'),
    ];
  },
};

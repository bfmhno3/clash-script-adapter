import { rule } from '../routing/rule.js';
import { STAGE } from '../routing/stages.js';

// The daemon must reach peers directly. Android gets no process rules: it
// allows one active VPN, so the client cannot run next to Tailscale there.
const PROCESS_NAMES = {
  windows: ['tailscaled.exe'],
  macos: ['tailscaled'],
  linux: ['tailscaled'],
  android: [],
  unknown: ['tailscaled', 'tailscaled.exe'],
};

export const tailscale = {
  id: 'tailscale',
  rules(features, platform) {
    return [
      ...(PROCESS_NAMES[platform] || []).map(name => (
        rule(STAGE.DAEMON, 'PROCESS-NAME,' + name, 'DIRECT')
      )),
      // Other services can share the port, so this stays behind them.
      rule(STAGE.PORT, 'AND,((NETWORK,UDP),(DST-PORT,41641))', 'DIRECT'),
    ];
  },
};

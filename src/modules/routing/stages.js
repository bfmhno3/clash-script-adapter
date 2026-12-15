// Rule stages. Final rule order is stage-major, then service order.
export const STAGE = {
  PRIVATE: 10,   // LAN and private addresses
  DAEMON: 20,    // overlay-network daemon processes
  PROJECT: 30,   // this repository's own domain lists
  BLOCK: 40,     // ad blocking
  DOMESTIC: 50,  // domestic game, CDN and tracker traffic kept direct
  SERVICE: 60,   // dedicated service lists
  CUSTOM: 70,    // Aethersailor custom lists and google-cn
  BROAD: 80,     // vendor-wide and category-wide domain lists, gfw
  IP: 90,        // IP rule-sets (no-resolve)
  PORT: 100,     // port-based exceptions
  FINAL: 110,    // China direct and MATCH
};

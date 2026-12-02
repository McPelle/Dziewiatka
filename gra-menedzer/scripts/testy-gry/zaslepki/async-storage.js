// Zaślepka AsyncStorage (pamięć procesu) dla testów headless.
const m = new Map();
const AsyncStorage = {
  getItem: async (k) => (m.has(k) ? m.get(k) : null),
  setItem: async (k, v) => { m.set(k, String(v)); },
  removeItem: async (k) => { m.delete(k); },
  clear: async () => { m.clear(); },
};
module.exports = AsyncStorage; module.exports.default = AsyncStorage; module.exports.__esModule = true;

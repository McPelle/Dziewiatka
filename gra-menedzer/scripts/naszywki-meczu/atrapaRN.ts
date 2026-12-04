// Atrapa react-native dla CLI: moduły UI (naszywkiObraz → LogoLigi → styl) importują RN tylko dla stylów — tester liczy obrazy naszywek.
import Module from "node:module";
const M = Module as unknown as { _load: (r: string, ...a: unknown[]) => unknown };
const lad = M._load;
const RN = new Proxy({ StyleSheet: { create: <T>(x: T) => x, flatten: (x: unknown) => x, hairlineWidth: 1 }, Platform: { OS: "web", select: (o: Record<string, unknown>) => o.web ?? o.default }, Dimensions: { get: () => ({ width: 390, height: 844, scale: 2, fontScale: 1 }), addEventListener: () => ({ remove() {} }) }, PixelRatio: { get: () => 2 } } as Record<string, unknown>,
  { get: (o, k: string) => (k in o ? o[k] : () => null) });
M._load = function (r: string, ...a: unknown[]) { if (r === "react-native" || r === "react-native-svg") return RN; if (/\.(png|jpe?g|webp|gif|svg|glb|ttf|mp3|wav)$/i.test(r)) return `zasob:${r.split("/").slice(-2).join("/")}`; return lad.call(this, r, ...a); };

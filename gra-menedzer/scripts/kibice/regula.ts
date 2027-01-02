// OD58a: kiedy zgoda, kosa albo flaga jest potwierdzona — wspólna reguła dla licz.ts i pewne.ts.
// Potwierdzone = dwa zgodne, niezależne serwisy albo wpis oznaczony `oficjalna: true` (strona klubu lub grupy). Dwie karty jednego serwisu to jedno źródło; pojedynczy artykuł też.
export interface Dowod { url?: string; zrodlo?: string; oficjalna?: boolean }
export const serwis = (x = ""): string => { try { return new URL(x).hostname.replace(/^www\./, ""); } catch { return ""; } };
export const potwierdzone = (l: readonly Dowod[]): boolean => l.some((x) => x.oficjalna && serwis(x.url ?? x.zrodlo)) || new Set(l.map((x) => serwis(x.url ?? x.zrodlo)).filter(Boolean)).size >= 2;

// Wspólne narzędzia generatora ubioru (hasz, kolory).
export const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const rgb = (h: string) => { const x = h.replace("#", ""); const f = x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6); const n = parseInt(f, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const jasnosc = (h: string) => { const [r, g, b] = rgb(h); return (r * 0.2126 + g * 0.7152 + b * 0.0722) / 255; };
export const roznica = (a: string, b: string) => { const x = rgb(a), y = rgb(b); return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]); };
/** 2.2.0 MODEL: temperatura w hali podczas meczu (°C) — ubiór zawodników, rezerwowych i sędziów futsalu. */
export const TEMP_HALI = 18;

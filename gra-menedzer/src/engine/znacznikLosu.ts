// Znacznik pozycji strumienia losowań na początku każdego meczu ligowego kolejki (engine/sezon.ts) — dla testów parytetu
// „krok w krok” (scripts/parytet-trybow/krokWKrok.ts): różnica stanów kariery zawodnika i menedżera jest różnicą losu
// tylko wtedy, gdy mecze kolejki zaczęły się przy innych pozycjach strumienia. W grze bez słuchacza — nic nie robi.
export const znacznikiLosu: { przyMeczu?: (dom: string, gosc: string) => void } = {};
export function znacznikMeczu(dom: string, gosc: string): void { znacznikiLosu.przyMeczu?.(dom, gosc); }

// Wulgarne przyśpiewki (decyzja gracza 29.12): gwiazdki, zakazane treści, dobór (derby/kosa/zgoda), wyłącznik, głos.
//   npx tsx scripts/kibice/wulgarne.ts
const pam = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => pam.get(k) ?? null, setItem: (k: string, v: string) => { pam.set(k, v); }, removeItem: (k: string) => { pam.delete(k); } };
import { PRZYSPIEWKI_WULGARNE as W } from "../../src/data/przyspiewkiWulgarne";
import { powodOdrzucenia, maWulgaryzm } from "../../src/engine/generatorKibicow/tekst";
import { realnaPrzyspiewka } from "../../src/engine/generatorKibicow/doping";
import { ustawWulgarnePrzyspiewki } from "../../src/engine/generatorKibicow/ustawieniaPrzyspiewek";
import { Los } from "../../src/engine/generatorKibicow/los";
import { doGlosu } from "../../src/engine/przyspiewki";
let zle = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) zle++; };
const wsz = Object.entries(W).flatMap(([k, l]) => l.map((p) => ({ k, ...p })));
const zbior = new Set(wsz.map((p) => p.tekst));
ok(wsz.every((p) => !/kurw|chuj|pierd|jeb|pizd|dup[aęą]/i.test(p.tekst)), `${wsz.length} przyśpiewek: przekleństwa tylko z gwiazdkami`);
const reszta = (t: string) => t.split(/\s+/).filter((x) => !maWulgaryzm(x)).join(" ");
const zak = wsz.filter((p) => powodOdrzucenia(reszta(p.tekst)));
ok(!zak.length, `bez rasizmu, gróźb, narkotyków, alkoholu, polityki i religii ${zak.map((p) => p.tekst).join(" | ")}`);
ok(wsz.every((p) => !/\*/.test(doGlosu(p.tekst))), "głos: przekleństwo pominięte");
const licz = (o: { derby: boolean; kosa?: boolean; zgoda: boolean }) => { let n = 0, r = 0, w = 0; for (const p of wsz) for (let i = 0; i < 300; i++) { const t = realnaPrzyspiewka(new Los(`${p.k}:${i}`), { nazwa: p.k } as any, { nazwa: p.rywal ?? "Inny Klub" } as any, { wynik: 0, min: 10, ...o }); n++; if (t && zbior.has(t)) { w++; if (wsz.some((x) => x.k === p.k && x.tekst === t && x.typ === "rywal")) r++; } } return { proc: (100 * w) / n, r }; };
const derby = licz({ derby: true, zgoda: false }), kosa = licz({ derby: false, kosa: true, zgoda: false }), zwykly = licz({ derby: false, zgoda: false }), zgoda = licz({ derby: true, zgoda: true });
console.log({ derby, kosa, zwykly, zgoda });
ok(derby.proc > 15 && kosa.proc > 15, "derby i kosa: słychać je często"); ok(zwykly.proc < 5 && zwykly.r === 0, "zwykły mecz: rzadko i nigdy na rywala"); ok(zgoda.proc === 0, "mecz zgody: nigdy");
ustawWulgarnePrzyspiewki(false); ok(licz({ derby: true, zgoda: false }).proc === 0, "wyłącznik: 0 wulgarnych");
console.log(zle ? `✗ błędów: ${zle}` : "OK — wulgarne przyśpiewki"); process.exit(zle ? 1 : 0);

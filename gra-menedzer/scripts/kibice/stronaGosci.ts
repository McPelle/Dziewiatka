// Sektor gości po stronie z danych stadionu (stronaSektoraGosci): goście i pas buforowy za właściwą bramką, młyn za drugą; dźwięk z tej samej strony. npx tsx scripts/kibice/stronaGosci.ts
import "../testy-gry/srodowisko"; import { rozlozWidownie } from "../../src/ui/three/rozlozWidownie"; import { stronaSektoraGosci } from "../../src/data/ksztaltyStadionow"; import { ukladStadionu } from "../../src/ui/dzwiek/przestrzen/geometria";
let zle = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) zle++; };
const DL = 105, SZ = 68, tr = (klucz: string, x: number) => { const dolne: number[] = []; for (let r = 0; r < 14; r++) for (let z = -32; z <= 32; z += 0.5) dolne.push(x + Math.sign(x) * r * 0.8, 1 + r * 0.4, z); return { klucz, dolne, gorne: [] as number[] }; };
const los = () => { let q = 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
for (const strona of [1, -1] as const) {
  const zr = [tr("W", -60), tr("E", 60)] as never[], w = rozlozWidownie(zr, 1500, 1500, DL, SZ, los(), { mlyn: 400, goscie: 200, bufor: 5.5, strona }), gosc = w[strona > 0 ? 1 : 0].dol, mlyn = w[strona > 0 ? 0 : 1].dol, z = (l: number[], a: number, b: number) => l.filter((i) => { const q = -32 + (i % 129) * 0.5; return q >= a && q < b; }).length;
  ok(z(gosc, -32, -26) > 60 && z(mlyn, -8, 8) > 250, `strona ${strona > 0 ? "E" : "W"}: goście w narożniku ${z(gosc, -32, -26)}, środek młyna za drugą bramką ${z(mlyn, -8, 8)}`);
}
ok(stronaSektoraGosci("Raków Częstochowa") === "W" && stronaSektoraGosci("Lech Poznań") === "E", "Raków: sektor gości W; klub bez źródła: E");
for (const m of ["zaBramkaL", "zaBramkaP"] as const) { const u = ukladStadionu({ klucz: "x", pojemnosc: 20000, poziom: 1, gosci: 900, mlynZa: m }); ok(Math.sign(u.mlyn[0]) === (m === "zaBramkaL" ? -1 : 1) && Math.sign(u.gosci![0]) === -Math.sign(u.mlyn[0]), `dźwięk: młyn ${m}, goście po drugiej stronie`); }
console.log(`${zle} błędów`); process.exit(zle ? 1 : 0);

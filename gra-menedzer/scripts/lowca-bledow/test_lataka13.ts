// Test łatki 1.3 (naprawy): (1) bramkarze kontrastują z obiema drużynami i ze sobą (dobierzStroje, PZPN IX/140 § 13 ust. 3)
// we wszystkich parach lig kilku ścieżek; (2) własny klub z najniższej klasy przy „Dalej” nie schodzi pod kreskę w 75 dni.
//   npx tsx scripts/lowca-bledow/test_lataka13.ts [--sciezek 3] [--kluby 114,191,20]
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { SCIEZKI } from "../../src/data/sciezki";
import { stworzWlasnyKlub, ligaOtwarta } from "../../src/engine/wlasnyKlub";
import { dobierzStroje, zlewaSieBr } from "../../src/ui/strojeDane";
import { celZarzaduKrotko } from "../../src/engine/generatorRozmow/silnik";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
let bledy = 0;
// (1) bramkarze
const N = Number(arg("--sciezek", "3")); let par = 0, zle = 0;
for (const sc of SCIEZKI.filter((_, i) => i % Math.max(1, Math.floor(SCIEZKI.length / N)) === 0).slice(0, N)) {
  const s = nowaGra("T", sc);
  for (const l of s.ligi) for (const a of l.kluby) for (const b of l.kluby) {
    if (a === b) continue;
    const st = dobierzStroje(s.kluby[a], s.kluby[b], "dom"); par++;
    const pola = [st.dom.pole, st.gosc.pole];
    if ([st.dom.br, st.gosc.br].some((br) => pola.some((p) => zlewaSieBr(br, p))) || zlewaSieBr(st.dom.br, st.gosc.br)) { zle++; if (zle <= 5) console.log("  ✗ bramkarz:", s.kluby[a].nazwa, "–", s.kluby[b].nazwa); }
  }
}
console.log(`${zle ? "✗" : "✓"} bramkarze: ${par} par, kolizji ${zle}`); bledy += zle;
// (2) budżet nowego klubu
for (const i of arg("--kluby", "114,191,20").split(",").map(Number)) {
  const sc = SCIEZKI[i]; if (!sc) continue;
  const s = nowaGra("T", sc); const liga = s.ligi[s.ligi.length - 1];
  const id = stworzWlasnyKlub(s, { nazwa: `Nowy Klub ${i}`, skrot: "NK", miasto: `Nowa Wieś ${i}`, rokZalozenia: 2026, barwy: ["#c8102e", "#ffffff"], stadion: "", pojemnosc: 300, wlasciciel: "stowarzyszenie", budzet: "sredni", zastepujeId: liga.kluby[0], dolacz: ligaOtwarta(liga.nazwa), murawa: "sztuczna", oswietlenie: false });
  rozpocznijKariere(s, id);
  const k = s.kluby[s.mojKlub]; let min = k.kasa;
  for (let d = 0; d < 75 && !s.koniecSezonu; d++) { dalejDzien(s); min = Math.min(min, k.kasa); }
  const ok = min >= 0; if (!ok) bledy++;
  console.log(`${ok ? "✓" : "✗"} nowy klub (${liga.nazwa}): po 75 dniach ${Math.round(k.kasa)} zł, minimum ${Math.round(min)} zł`);
  if (!ok || process.argv.includes("--ksiega")) { const su = (s as unknown as { ksiega?: { kluby: Record<string, { start: number; sumy: Record<string, [number, number]> }> } }).ksiega?.kluby?.[k.id];
    console.log("    start", su?.start, Object.entries(su?.sumy ?? {}).map(([a, [p, w]]) => `${a}:+${Math.round(p)}/-${Math.round(w)}`).join(" "));
    console.log("    ", s.wiadomosci.filter((w) => /zł/.test(w.tekst)).slice(0, 14).map((w) => w.tekst.slice(0, 110)).join("\n     ")); }
}
// (3) cel zarządu w rozmowie
const cele: [string, string][] = [["Miejsce w pierwszej ósemce", "w pierwszej ósemce"], ["Europejskie puchary", "w strefie pucharowej"], ["Awans", "w strefie awansu"], ["Utrzymanie", "nad kreską"], ["Górna połowa tabeli", "w górnej połowie"]];
for (const [c, ocz] of cele) if (celZarzaduKrotko(c) !== ocz) { bledy++; console.log(`✗ celZarzaduKrotko(${c}) = ${celZarzaduKrotko(c)}`); }
console.log(bledy ? `✗ błędów: ${bledy}` : "✓ łatka 1.3: wszystko w porządku");
process.exit(bledy ? 1 : 0);

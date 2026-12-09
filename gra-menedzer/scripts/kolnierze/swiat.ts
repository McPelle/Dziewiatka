// Wszystkie drużyny świata gry z kompletami (wejście generatora kołnierzy) — w kolejności kanonicznej (rozwiązania kolizji).
// Kluby polskie (Ekstraklasa → klasa C, rezerwy), juniorzy (U-19/U-17/U-15 każdego klubu), kluby UEFA (prawdziwe stroje),
// reprezentacje: Polska (KOMPLETY_2026, 8 kategorii) i wszystkie kraje z danych × 8 kategorii (komplety z pola + bramkarskie).
import { kity, type Kit } from "../../src/ui/strojeDane";
import { klubyEuropejskie } from "../../src/data/kluby-europejskie";
import { zarejestrujStrojeEuro } from "../../src/engine/klubyEuropejskieRealne/gosc";
import { klubyKanonicznie, druzynaKlubu, druzynaKadry } from "../../src/engine/generatorKolnierzy/rejestr";
import { KATEGORIE_Z, kompletyZ, reprezentacjaZ, krajeZ } from "../../src/engine/reprezentacjeZagraniczne";
import { KOMPLETY_2026 } from "../../src/engine/generatorReprezentacji";
import { wskazowkaZOpisu } from "../../src/engine/generatorKolnierzy/kadry";
import { bramkarzeZ } from "../../src/ui/reprezentacje/strojeReprezentacji";
import type { DruzynaKolnierza, KompletWe } from "../../src/engine/generatorKolnierzy";

export interface DruzynaSwiata { d: DruzynaKolnierza; opis: string; szczebel: string; we: KompletWe[]; /** kody z gry (ścieżka UI) */ kody: string[]; nazwy: string[] }

const SZCZ = ["", "Ekstraklasa", "1. Liga", "2. Liga", "3. Liga", "IV liga", "V liga / okręgówka", "klasa okręgowa / A", "klasa A / B", "klasa B / C", "klasa C"];
const we = (x: Kit): KompletWe => ({ rola: x.rola === "br" || !x.rola ? "br" : x.rola, baza: x.baza, dodatek: x.dodatek, wskazowka: x.kolnierzDane });

export async function wszystkieDruzyny(o: { juniorzy?: boolean; kadry?: boolean } = {}): Promise<DruzynaSwiata[]> {
  const out: DruzynaSwiata[] = [];
  for (const ke of klubyEuropejskie()) zarejestrujStrojeEuro(ke.nazwa, (ke as { stroje?: Parameters<typeof zarejestrujStrojeEuro>[1] }).stroje);
  for (const k of klubyKanonicznie()) {
    if (k.kategoria && o.juniorzy === false) continue;
    const kk = kity({ nazwa: k.nazwa }, k.kategoria), all = [...kk.pole, ...kk.bramkarz];
    out.push({ d: druzynaKlubu(k.nazwa, k.kategoria), opis: k.kategoria ? `${k.nazwa} ${k.kategoria.replace("U", "U-")}` : k.nazwa, szczebel: k.euro ? "klub UEFA" : k.kategoria ? "juniorzy" : SZCZ[k.poziom] ?? `poziom ${k.poziom}`,
      we: all.map(we), kody: all.map((x) => x.kolnierz ?? ""), nazwy: all.map((x) => x.nazwa) });
  }
  if (o.kadry === false) return out;
  // Polska — KOMPLETY_2026 dla każdej kategorii (jak strojeKadryMecz)
  for (const kat of KATEGORIE_Z) {
    const { kolnierzeKadry } = await import("../../src/engine/generatorKolnierzy/kadry");
    const kody = kolnierzeKadry("Polska", kat, KOMPLETY_2026);
    out.push({ d: druzynaKadry("Polska", kat), opis: `Polska ${kat}`, szczebel: "reprezentacja",
      we: KOMPLETY_2026.map((k) => ({ rola: k.bramkarz ? "br" : k.rola === "domowy" ? "dom" : k.rola === "wyjazdowy" ? "wyj" : "trzeci", baza: k.baza, dodatek: k.dodatek, wskazowka: wskazowkaZOpisu(k.kolnierz) })),
      kody, nazwy: KOMPLETY_2026.map((k) => k.nazwa) });
  }
  for (const kraj of await krajeZ()) {
    if (kraj === "Polska") continue;
    const r = await reprezentacjaZ(kraj); if (!r) continue;
    for (const kat of KATEGORIE_Z) {
      const pole = kompletyZ(r, kat); if (!pole.length) continue;
      const br = bramkarzeZ(kraj, pole, kat), all = [...pole, ...br];
      const ROLA = ["dom", "wyj", "trzeci"] as const;
      out.push({ d: druzynaKadry(kraj, kat), opis: `${kraj} ${kat}`, szczebel: "reprezentacja",
        we: [...pole.map((k, i) => ({ rola: k.rolaK ?? ROLA[Math.min(i, 2)], baza: k.baza, dodatek: k.dodatek, wskazowka: k.kolnierzDane })), ...br.map((k) => ({ rola: "br" as const, baza: k.baza, dodatek: k.dodatek }))],
        kody: all.map((x) => x.kolnierz ?? ""), nazwy: all.map((x) => x.nazwa) });
    }
  }
  return out;
}

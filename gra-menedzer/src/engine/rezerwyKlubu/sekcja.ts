// Trener rezerw: drużyna „II” to sekcja klubu macierzystego, nie samodzielny klub.
//  • budżet: przydział klubu-matki (generatorFinansow → planGracza: dotacja 0, partnerzy 0, „dopłata” = przydział),
//    klub-matka płaci go co kolejkę ze swojej kasy; nadwyżka kasy rezerw na starcie wraca do klubu-matki;
//  • bez własnych sponsorów, „Budżetu Gminy”, reklam i sklepu kibica (sezon.ts → blokadaSlotu/nowiSponsorzy,
//    generatorSponsorow/haki, sklepKibica → sklepKibicaAktywny);
//  • cel: bez awansu do ligi pierwszego zespołu (matka.ts → swiat.celSezonu, celeZarzadu);
//  • smaczek: po dobrym sezonie prezes klubu-matki proponuje prowadzenie pierwszego zespołu (realnie: częsta ścieżka
//    trenerów rezerw w Polsce — awans z drugiej drużyny po zwolnieniu szkoleniowca pierwszej).
import { planGracza } from "../generatorFinansow";
import { kolejekKlubu } from "../generatorFinansow/budzet";
import { wplac } from "../ksiegaFinansow/ksiega";
import { szansa } from "../losuj";
import { klubMatki } from "./matka";
import { stanRezerw } from "./minuty";
import type { StanGry } from "../types";

const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;
const wiad = (s: StanGry, tekst: string) => { s.wiadomosci?.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst } as StanGry["wiadomosci"][number]); };

/** Hak przed każdą kolejką (sezon.ts → zagrajKolejke): rozliczenie sekcji rezerw prowadzonej przez gracza. */
export function kolejkaSekcji(s: StanGry): void {
  const k = s.kluby[s.mojKlub]; const m = klubMatki(s, k);
  if (!k || !m) return;
  const st = stanRezerw(s);
  if (!st.sekcja || st.sekcja.sezon !== s.sezon || st.sekcja.klubMatki !== m.id) {
    const plan = planGracza(s);
    const pierwszy = !st.sekcja || st.sekcja.klubMatki !== m.id;
    st.sekcja = { sezon: s.sezon, przydzial: plan.doplata, klubMatki: m.id };
    if (pierwszy) {
      // stary zapis / start kariery: własne umowy sponsorskie i nadwyżka kasy rezerw przechodzą do klubu-matki
      if (s.sponsorzy?.length) { wiad(s, `🤝 Umowy sponsorskie drużyny rezerw przejmuje ${m.nazwa} — firmy wspierają klub jako całość.`); s.sponsorzy = []; }
      const zapas = Math.max(0, k.kasa - Math.round(plan.doplata * 0.25));
      if (zapas > 0) { wplac(s, k.id, -zapas, "wlasciciel"); m.kasa += zapas; wiad(s, `🏦 Konto rezerw rozliczone z klubem macierzystym: ${zl(zapas)} wraca do kasy ${m.nazwa}. Na bieżące wydatki sekcja ma ${zl(k.kasa)}.`); }
    }
    // smaczek: po udanym sezonie (zaufanie zarządu ≥ 72) prezes klubu-matki proponuje pierwszy zespół
    if (!pierwszy && s.kolejka <= 1 && (s.zarzad ?? 0) >= 72 && m.id !== s.mojKlub && szansa(0.3)) {
      st.ofertaPierwszej = s.sezon;
      wiad(s, `📞 Prezes ${m.nazwa} zaprasza na rozmowę: chce, żebyś poprowadził pierwszy zespół. Decyzja w zakładce Skład → Rezerwy.`);
    }
  }
  // umowa, która mimo to trafiła na listę (wydarzenie, sondaż, stary moduł) — przechodzi do klubu macierzystego
  if (s.sponsorzy?.length) { wiad(s, `🤝 ${s.sponsorzy.map((x) => x.nazwa).join(", ")} — umowę podpisuje ${m.nazwa}: firmy wspierają klub jako całość, nie sekcję rezerw.`); s.sponsorzy = []; }
  // przydział płaci klub-matka (co kolejkę, tyle ile sekcja dostaje z planu)
  m.kasa -= Math.round((st.sekcja.przydzial ?? 0) / kolejekKlubu(s, k));
}

// Futsal i piłka plażowa — selektor widoku (UI obu trybów). Zasady bez pól z pochodzeniem.
import type { StanGry } from "../types";
import { czyKarieraZawodnika } from "../smaczkiB/stan";
import { odczytFP, osobaFPOdczyt } from "./stan";
import { tabelaFP } from "./liga";
import { ROZGRYWKI, INNE_ROZGRYWKI, KADRY_FP } from "./rozgrywki";
import { ZASADY_FP, FUTSAL_MLODZIEZ } from "./przepisy";
import { NAZWA_DYSC, NAZWA_KLAUZULI, klauzula, sekcjaFutsalu, sezonDaty, uprawnienie } from "./zgoda";
import { prefHalaPlaza, zapisyZawodnika } from "../kontrakty/zapisy";
import { dataB, maKontrakt } from "../smaczkiB/stan";
import { ocenaDyscypliny } from "./dzien";
import { NAWYKI, LIMIT_SEZON } from "./rozwoj";
import type { Dyscyplina } from "./typy";

export const zasadyFPDoUI = () => ZASADY_FP.map((z) => ({ kod: z.kod, tresc: z.tresc, model: z.pewnosc === "model" }));

export function widokFP(s: StanGry, zid: string) {
  const z = s.zawodnicy[zid]; if (!z) return null;
  const o = osobaFPOdczyt(s, zid); const st = odczytFP(s);
  const dysc = (d: Dyscyplina) => {
    const u = o?.udzial[d]; const L = u ? st?.ligi[u.ligaKey] : undefined;
    const tab = L ? tabelaFP(L) : [];
    const idx = L && u ? L.druzyny.findIndex((x) => x.nazwa === u.druzyna) : -1;
    const nast = L ? L.terminy.map((t, k) => ({ t, k })).find(({ k }) => !L.wyniki[k]) : undefined;
    const para = L && nast ? L.terminarz[nast.k].find(([a, b]) => a === idx || b === idx) : undefined;
    return {
      nazwa: NAZWA_DYSC[d], uprawnienie: uprawnienie(s, z, d), zgoda: o?.zgody[d], udzial: u, ocena: ocenaDyscypliny(z, d), rating: o?.rating[d] ?? 0,
      liga: L ? { nazwa: L.nazwa, sezon: L.sezon, tabela: tab.map((w, i) => ({ ...w, poz: i + 1, moja: w.i === idx })), nastepny: nast && para ? { data: nast.t, rywal: L.druzyny[para[0] === idx ? para[1] : para[0]].nazwa } : undefined, rozegrane: L.wyniki.filter(Boolean).length, kolejek: L.terminarz.length } : undefined,
      nawyki: NAWYKI[d].map((n) => ({ ...n, ma: !!o?.nawyki.includes(n.nazwa), licz: o?.licz[d] ?? 0 })),
    };
  };
  return {
    menedzerDecyduje: !czyKarieraZawodnika(s) && z.klubId === s.mojKlub,
    klauzula: NAZWA_KLAUZULI[klauzula(s, z)], kodKlauzuli: klauzula(s, z), sekcjaFutsalu: sekcjaFutsalu(s, z.klubId),
    futsal: dysc("futsal"), plaza: dysc("plaza"),
    oferty: o?.oferty ?? [], historia: o?.historia ?? [], turnieje: o?.turnieje ?? [], kadry: o?.kadry ?? [],
    boost: o?.boost ?? {}, limitBoost: LIMIT_SEZON,
    wnioski: (st?.wnioski ?? []).filter((w) => w.zid === zid),
    // 2.1.9: zapis pochodzi z umowy (negocjacje / aneks) albo — umowy sprzed 2.1.9 — z zasad klubu; prośba o aneks; jak bardzo zależy zawodnikowi
    zapisZUmowy: !!zapisyZawodnika(z)?.halaPlaza, aneksCzeka: (st?.aneksy ?? []).some((a) => a.zid === zid), aneksWSezonie: o?.aneks === sezonDaty(dataB(s)),
    zalezy: prefHalaPlaza(s, z) >= 0.6, maKontrakt: maKontrakt(z),
    katalog: { mlodziez: FUTSAL_MLODZIEZ, rozgrywki: ROZGRYWKI.map((r) => ({ nazwa: r.nazwa, dysc: NAZWA_DYSC[r.dysc], opis: r.opis })), inne: INNE_ROZGRYWKI, kadry: KADRY_FP },
    zasady: zasadyFPDoUI(),
  };
}
export type WidokFP = NonNullable<ReturnType<typeof widokFP>>;

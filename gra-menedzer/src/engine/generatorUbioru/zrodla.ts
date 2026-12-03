// Źródła zasad ubioru zawodnika (pobrane i przeczytane 3.12.2026). Każda reguła w generatorUbioru wskazuje klucz.
export const ZRODLA_UBIORU = {
  ifab4: {
    tytul: "IFAB — Przepisy gry 2025/26, Przepis 4 (Ubiór zawodników)",
    url: "https://www.theifab.com/laws/latest/the-players-equipment/",
    fragment: "4.1 zawodnicy sprawdzani przed meczem, rezerwowi przed wejściem; 4.2 taśma/materiał na getrach w kolorze części getra, którą zakrywa; opaska kapitana organizatora albo jednokolorowa z „C”; 4.3 koszulka spodnia w głównym kolorze rękawa koszulki albo wzór dokładnie jak rękaw; spodenki spodnie/legginsy w głównym kolorze spodenek albo ich najniższej części — cała drużyna w tym samym kolorze; 4.4 rękawiczki dozwolone, bramkarz może grać w spodniach dresowych; nakrycia głowy czarne albo w kolorze koszulki; 4.5 bez haseł politycznych/religijnych/osobistych; 4.6 zawodnik poprawia ubiór poza boiskiem, wraca za zgodą sędziego po sprawdzeniu",
  },
  ifab7: {
    tytul: "IFAB — Przepisy gry 2025/26, Przepis 7.3 (Doliczony czas: przerwy na napój i schłodzenie)",
    url: "https://www.theifab.com/laws/latest/the-duration-of-the-match/",
    fragment: "przerwy medyczne dopuszczone regulaminem rozgrywek: na napój (≤1 min) i na schłodzenie (90 s – 3 min) — doliczane",
  },
  uefa42: {
    tytul: "UEFA Equipment Regulations 2026 — art. 42.01 (koszulki spodnie, legginsy, skarpety spodnie, taśma, rękawiczki)",
    url: "https://rfef.es/sites/default/files/pdf/circulares/Circ_81_con_anexos_-_Equipment.pdf",
    fragment: "a.iv długi rękaw spodni w głównym kolorze rękawa (rękaw w paski/inny kolor — jeden z kolorów, cała drużyna ten sam); b.iv spodenki spodnie/legginsy w głównym kolorze spodenek lub ich najniższej części, cała drużyna; c.ii WIDOCZNE skarpety spodnie i ochraniacze kostki w kolorze odpowiadającej części getra; d.i taśma na getrach przezroczysta albo w kolorze getra, bez oznaczeń; e rękawiczki zawodników z pola dozwolone (oznaczenia ≤20 cm²)",
  },
  uefa47: {
    tytul: "UEFA Equipment Regulations 2026 — art. 47 (znaczniki na rozgrzewkę)",
    url: "https://rfef.es/sites/default/files/pdf/circulares/Circ_81_con_anexos_-_Equipment.pdf",
    fragment: "znaczniki na rozgrzewce i dla rezerwowych: bez reklam sponsora, jedno oznaczenie producenta ≤20 cm²; zakaz fluorescencyjnej żółci i pomarańczu",
  },
  ifabKomin: {
    tytul: "IFAB — protokół 125. Dorocznego Zgromadzenia (5.03.2011, Celtic Manor): zakaz kominów („snoodów”) od lipca 2011; ta sama decyzja: spodenki spodnie/legginsy w kolorze spodenek",
    url: "https://downloads.theifab.com/downloads/annual-general-meeting-2011-minutes?l=en",
    fragment: "jednogłośnie: noszenie kominów niedozwolone od lipca 2011 (Przepis 4 — bezpieczeństwo); obecny Przepis 4.4: nakrycie głowy nie przymocowane do koszulki, bez mechanizmów wokół szyi. Uwaga: zakaz obowiązuje od 2011, nie 2012",
  },
  fifaChlodzenie: {
    tytul: "FIFA — przerwy na schłodzenie (dotychczas obowiązkowe przy WBGT ≥ 32°C; MŚ 2026: 3 min w 22. minucie każdej połowy niezależnie od pogody) — relacja Reuters/The Star 9.12.2025",
    url: "https://www.thestar.com.my/sport/football/2025/12/09/soccer-world-cup-matches-to-have-mandatory-hydration-breaks-in-each-half",
    fragment: "3-minutowa przerwa na schłodzenie; dotychczasowy próg WBGT 32°C (zalecane 27–32°C)",
  },
} as const;
export type KluczZrodlaUbioru = keyof typeof ZRODLA_UBIORU;
export const zrodloUbioru = (k: KluczZrodlaUbioru) => `${ZRODLA_UBIORU[k].tytul} — ${ZRODLA_UBIORU[k].url}`;

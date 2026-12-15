// WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źródłowe, potem ponowne uruchomienie).
// Rejestr województw dodanych generatorem (bez importów modułów gry — bezpieczny dla cykli). Wpięty w: engine/zpn.ts,
// engine/regiony.ts, engine/kalendarz.ts, engine/regulyZpn.ts, engine/region.ts, engine/ppZpn.ts, engine/zmiany.ts,
// data/nazwyLigOficjalne.ts, ui/NowaGra.tsx, ui/PrzegladLig.tsx (haki opisane w scripts/wojewodztwa/README.md).
export type KodZpnGen = "LOD" | "LUBL" | "MAZ" | "PKR" | "SWK" | "WLKP";
export type RegionZpnGen = "lodzkie" | "lubelskie" | "mazowieckie" | "podkarpackie" | "swietokrzyskie" | "wielkopolskie";
export interface WojGen { woj: string; prefiks: string; etykieta: string; kod: KodZpnGen; region: RegionZpnGen; najnizsza: string; barwy: [string, string]; sasiad?: string; sasiadNazwa?: [string, string]; zawody?: string[]; praca?: string[] }
export const WOJ_GEN: WojGen[] = [
  { woj: "łódzkie", prefiks: "Łódzkie", etykieta: "Łódzkie", kod: "LOD", region: "lodzkie", najnizsza: "klasa B", barwy: ["#c8102e", "#ffd700"] },
  { woj: "lubelskie", prefiks: "Lubelskie", etykieta: "Lubelskie", kod: "LUBL", region: "lubelskie", najnizsza: "klasa B", barwy: ["#d4213d", "#ffffff"], sasiad: "Ukraina" },
  { woj: "mazowieckie", prefiks: "Mazowieckie", etykieta: "Mazowieckie", kod: "MAZ", region: "mazowieckie", najnizsza: "klasa B", barwy: ["#c8102e", "#ffffff"] },
  { woj: "podkarpackie", prefiks: "Podkarpackie", etykieta: "Podkarpackie", kod: "PKR", region: "podkarpackie", najnizsza: "klasa B", barwy: ["#1d5b3a", "#f2c200"], sasiad: "Ukraina", sasiadNazwa: ["Ukrainy", "ukraińskim"], zawody: ["mechanik lotniczy", "pracownik rafinerii", "hutnik szkła", "rolnik"], praca: ["w zakładach lotniczych", "w rafinerii", "w hucie szkła", "w przetwórni mleka", "w fabryce mebli"] },
  { woj: "świętokrzyskie", prefiks: "Świętokrzyskie", etykieta: "Świętokrzyskie", kod: "SWK", region: "swietokrzyskie", najnizsza: "klasa B", barwy: ["#1f5aa6", "#f2c200"], zawody: ["pracownik kamieniołomu", "pracownik cementowni", "sadownik", "rolnik"], praca: ["w kamieniołomie", "w cementowni", "w zakładzie wapienniczym", "w sadzie owocowym", "w odlewni"] },
  { woj: "wielkopolskie", prefiks: "Wielkopolskie", etykieta: "Wielkopolskie", kod: "WLKP", region: "wielkopolskie", najnizsza: "klasa B", barwy: ["#c8102e", "#1b3f8b"] },
];

/** Dane ZPN w formacie engine/zpn.ts (DaneZpn). Źródła regulaminów w komentarzach; braki — w raporcie generatora. */
export const ZPN_GEN = {
  // RR ŁZPN 2026/27 (uchwała XXVI/38/2026): § 25 (młodzieżowcy rocznik 2006+, obywatele polscy: IV liga i okręgowa 2, klasa A 1, klasa B 0), § 15 (1 zawodnik spoza UE na boisku; Ukraińcy nie liczeni), § 32 ust. 1 (7 wymian w IV lidze, okręgowej, A i B); Regulamin PP ŁZPN (zał. 1 do RR) § 4/§ 15 (karne po 90 min, dogrywka tylko w finale), § 17 (7 wymian); Aneks nr 1 § 3 ust. 5 (baraże wicemistrzów okręgówek — dwumecze).
  LOD: { kod: "LOD" as const, region: "lodzkie" as const, woj: "łódzkie", prefiksy: ["Łódzkie"], wzorLigi: /(liga|—) łódzka/i, mian: "Łódzki ZPN", dop: "Łódzkiego ZPN", skrot: "ŁZPN", przymiotnik: "Łódzka", pucharKrotki: "Puchar Polski na szczeblu ŁZPN", okregi: ["Łódź", "Piotrków Trybunalski", "Sieradz", "Skierniewice"], mlodziezowcy: {"IV": 2, "OKR": 2, "A": 1, "B": 0}, mlodziezowiecPolak: true, spozaUE: {"IV": 1, "OKR": 1, "A": 1, "B": 1}, zmiany: {"IV": 7, "OKR": 7, "A": 7, "B": 7}, dogrywkaPuchar: "final", dogrywkaBaraz: true, barazDwumecz: true },
  // LZPN 2026/27: Regulamin seniorskich rozgrywek mistrzowskich LZPN 2026/27 (lzpn.pl/regulaminy), zał. 2: młodzieżowiec (obywatel polski, rocznik 2005 i młodsi) — IV liga 1, okręgowa 1, A 1, B 0; cudzoziemcy spoza UE na boisku — IV, okręgowa, A po 2, B 1; zał. 2A: zmiany — IV liga 7, okręgowa i A 7, B 9; zał. 7 pkt 9 — baraże: remis → od razu karne; Regulamin PP LZPN § 3.7 — do finałów LZPN/Oddziałów karne, od finałów stref do finału wojewódzkiego dogrywka.
  LUBL: { kod: "LUBL" as const, region: "lubelskie" as const, woj: "lubelskie", prefiksy: ["Lubelskie"], wzorLigi: /(liga|—) lubelska/i, mian: "Lubelski ZPN", dop: "Lubelskiego ZPN", skrot: "LZPN Lublin", przymiotnik: "Lubelska", pucharKrotki: "Puchar Polski na szczeblu Lubelskiego ZPN", okregi: ["Lublin", "Biała Podlaska", "Chełm", "Zamość"], mlodziezowcy: {"IV": 1, "OKR": 1, "A": 1, "B": 0}, spozaUE: {"IV": 2, "OKR": 2, "A": 2, "B": 1}, zmiany: {"IV": 7, "OKR": 7, "A": 7, "B": 9}, dogrywkaPuchar: "final", dogrywkaBaraz: false, mlodziezowiecPolak: true, rundyWojewodzkie: ["Półfinał", "Finał"] },
  // Regulamin Rozgrywek Mazowieckiego ZPN 2026/27: § 8 (młodzieżowcy obywatele polscy, rocznik 2006+: IV liga 2, V liga 1, ligi okręgowe 1, klasy A/B 0), § 7 (3 zawodników spoza UE na boisku — uchw. PZPN XI/200), § 21 ust. 8–9 (7 wymian w IV/V lidze, LO, A i B; klasa B Delegatury Płock — zmiany powrotne). Puchar: Regulamin PP na szczeblu MZPN 2026/27 (zał. nr 9 do RR) § 3 — na każdym etapie przy remisie od razu karne, § 8 — 7 wymian, bez obowiązku młodzieżowca.
  MAZ: { kod: "MAZ" as const, region: "mazowieckie" as const, woj: "mazowieckie", prefiksy: ["Mazowieckie"], wzorLigi: /(liga|—) mazowiecka/i, mian: "Mazowiecki ZPN", dop: "Mazowieckiego ZPN", skrot: "MZPN Warszawa", przymiotnik: "Mazowiecka", pucharKrotki: "DONGFENG Mazowiecki Puchar Polski", okregi: ["Warszawa", "Ciechanów", "Ostrołęka", "Płock", "Radom", "Siedlce"], mlodziezowcy: {"IV": 2, "V": 1, "OKR": 1, "A": 0, "B": 0}, mlodziezowiecPolak: true, spozaUE: {"IV": 3, "V": 3, "OKR": 3, "A": 3, "B": 3}, zmiany: {"IV": 7, "V": 7, "OKR": 7, "A": 7, "B": 7}, dogrywkaPuchar: "nigdy", dogrywkaBaraz: false },
  // Regulamin Rozgrywek Podkarpackiego ZPN 2026/27: § 17 (młodzieżowiec — obywatel polski lub szkolony w PZPN, rocznik 2006+: IV liga i okręgowa po 1), § 16 (spoza UE: IV liga 3, niższe 2), wymiany seniorów — 8 zawodników; baraże o IV ligę — mecze, dogrywka i karne. Dogrywka w pucharze — regulamin PP nie analizowany (przyjęto: finał). Puchar: etap podokręgów — remis → od razu karne; półfinały i finał wojewódzki — dogrywka i karne (Regulamin WPP 2026/27, pkt 4.2–4.3).
  PKR: { kod: "PKR" as const, region: "podkarpackie" as const, woj: "podkarpackie", prefiksy: ["Podkarpackie"], wzorLigi: /(liga|—) podkarpacka/i, mian: "Podkarpacki ZPN", dop: "Podkarpackiego ZPN", skrot: "PZPN Rzeszów", przymiotnik: "Podkarpacka", pucharKrotki: "Puchar Polski na szczeblu Podkarpackiego ZPN", okregi: ["Rzeszów", "Dębica", "Jarosław", "Krosno", "Stalowa Wola"], mlodziezowcy: {"IV": 1, "OKR": 1, "A": 0, "B": 0}, spozaUE: {"IV": 3, "OKR": 2, "A": 2, "B": 2}, zmiany: {"IV": 8, "OKR": 8, "A": 8, "B": 8}, dogrywkaPuchar: "od18", dogrywkaBaraz: true, rundyWojewodzkie: ["Półfinał", "Finał"] },
  // Regulamin Rozgrywek IV liga i niższe ŚZPN 2026/27 (https://szpnkielce.pl/wp-content/uploads/2026/07/Regulamin-Rozgrywek-IV-liga-i-nizsze-sezon-2026-2027.pdf): § 8 ust. 1 (młodzieżowcy przez cały mecz: IV liga 2, okręgowa 2, klasa A 1, klasa B brak; rocznik 2006+), § 7 ust. 3 (na boisku tylko 1 zawodnik spoza UE, nie dotyczy obywateli Ukrainy), § 10 ust. 16a (wymiana 7 zawodników, w przerwie i ≤ 5 przerwach w grze). Puchar: Regulamin PP ŚZPN 2026/27 art. 2 (obowiązkowo III/IV liga i okręgowa), § 7 (do półfinałów od razu karne, finał — dogrywka), 7 zmian; baraże — dogrywka i karne.
  SWK: { kod: "SWK" as const, region: "swietokrzyskie" as const, woj: "świętokrzyskie", prefiksy: ["Świętokrzyskie"], wzorLigi: /(liga|—) świętokrzyska/i, mian: "Świętokrzyski ZPN", dop: "Świętokrzyskiego ZPN", skrot: "ŚZPN", przymiotnik: "Świętokrzyska", pucharKrotki: "Puchar Polski na szczeblu ŚZPN", okregi: ["Kielce", "Sandomierz"], mlodziezowcy: {"IV": 2, "OKR": 2, "A": 1, "B": 0}, spozaUE: {"IV": 1, "OKR": 1, "A": 1, "B": 1}, zmiany: {"IV": 7, "OKR": 7, "A": 7, "B": 7}, dogrywkaPuchar: "final", dogrywkaBaraz: true },
  // WZPN 2026/27: Regulamin rozgrywek seniorów IV ligi, klas niższych i młodzieżowych WZPN 2026/27 (uchw. VIII/93/2026, zm. 08/2026): §10 — 1 młodzieżowiec (rocznik 2006 i młodsi, obywatel polski lub szkolony w PZPN) przez cały mecz w IV i Piątej lidze, w okręgowej, A i B bez obowiązku; §9 — dowolna liczba cudzoziemców spoza UE (amatorzy z legalnym pobytem); §28 ust. 8 — wymiana 9 zawodników (IV liga–klasa B), klasa C oldbojów — zmiany powrotne; zał. 1 pkt VII.11 — baraże: remis w dwumeczu → od razu karne; Regulamin PP WZPN II.5–6 — karne, dogrywka tylko w finale wojewódzkim.
  WLKP: { kod: "WLKP" as const, region: "wielkopolskie" as const, woj: "wielkopolskie", prefiksy: ["Wielkopolskie"], wzorLigi: /(liga|—) wielkopolska/i, mian: "Wielkopolski ZPN", dop: "Wielkopolskiego ZPN", skrot: "WZPN", przymiotnik: "Wielkopolska", pucharKrotki: "Puchar Polski na szczeblu WZPN", okregi: ["Poznań", "Kalisz", "Konin", "Leszno", "Piła"], mlodziezowcy: {"IV": 1, "V": 1, "OKR": 0, "A": 0, "B": 0}, spozaUE: {"IV": 99, "OKR": 99, "A": 99, "B": 99}, zmiany: {"IV": 9, "OKR": 9, "A": 9, "B": 9}, dogrywkaPuchar: "final", dogrywkaBaraz: false, rundyWojewodzkie: ["1/16 finału", "1/8 finału", "Ćwierćfinał", "Półfinał", "Finał"] },
};

/** Kalendarz szczebli: start jesieni/wiosny z terminarzy regiowyniki.pl 2026/27 (mediana startów grup szczebla); urlopy/przygotowania — typowy rytm szczebla. */
export const KAL_GEN: { re: RegExp; k: { startJesien: [number, number]; startWiosna: [number, number]; urlopLato: number; urlopZima: number; przygLato: number; przygZima: number } }[] = [
  { re: /iv liga łódzka/i, k: { startJesien: [8, 8], startWiosna: [3, 7], urlopLato: 28, urlopZima: 64, przygLato: 30, przygZima: 52 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /okręgowa — łódzka/i, k: { startJesien: [8, 14], startWiosna: [3, 7], urlopLato: 30, urlopZima: 66, przygLato: 30, przygZima: 50 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa a — łódzka/i, k: { startJesien: [8, 22], startWiosna: [3, 21], urlopLato: 35, urlopZima: 74, przygLato: 28, przygZima: 47 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa b — łódzka/i, k: { startJesien: [8, 29], startWiosna: [3, 21], urlopLato: 42, urlopZima: 98, przygLato: 28, przygZima: 42 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /iv liga lubelska/i, k: { startJesien: [8, 7], startWiosna: [3, 7], urlopLato: 28, urlopZima: 64, przygLato: 30, przygZima: 52 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /okręgowa — lubelska/i, k: { startJesien: [8, 14], startWiosna: [3, 7], urlopLato: 30, urlopZima: 66, przygLato: 30, przygZima: 50 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa a — lubelska/i, k: { startJesien: [8, 15], startWiosna: [3, 21], urlopLato: 35, urlopZima: 74, przygLato: 28, przygZima: 47 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa b — lubelska/i, k: { startJesien: [8, 22], startWiosna: [3, 21], urlopLato: 42, urlopZima: 98, przygLato: 28, przygZima: 42 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /iv liga mazowiecka/i, k: { startJesien: [8, 8], startWiosna: [3, 7], urlopLato: 28, urlopZima: 64, przygLato: 30, przygZima: 52 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /v liga — mazowiecka/i, k: { startJesien: [8, 8], startWiosna: [3, 7], urlopLato: 28, urlopZima: 64, przygLato: 30, przygZima: 52 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /okręgowa — mazowiecka/i, k: { startJesien: [8, 8], startWiosna: [3, 7], urlopLato: 30, urlopZima: 66, przygLato: 30, przygZima: 50 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa a — mazowiecka/i, k: { startJesien: [8, 22], startWiosna: [3, 21], urlopLato: 35, urlopZima: 74, przygLato: 28, przygZima: 47 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa b — mazowiecka/i, k: { startJesien: [8, 22], startWiosna: [3, 21], urlopLato: 42, urlopZima: 98, przygLato: 28, przygZima: 42 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /iv liga podkarpacka/i, k: { startJesien: [8, 7], startWiosna: [3, 7], urlopLato: 28, urlopZima: 64, przygLato: 30, przygZima: 52 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /okręgowa — podkarpacka/i, k: { startJesien: [8, 14], startWiosna: [3, 7], urlopLato: 30, urlopZima: 66, przygLato: 30, przygZima: 50 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa a — podkarpacka/i, k: { startJesien: [8, 15], startWiosna: [3, 21], urlopLato: 35, urlopZima: 74, przygLato: 28, przygZima: 47 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa b — podkarpacka/i, k: { startJesien: [8, 16], startWiosna: [3, 21], urlopLato: 42, urlopZima: 98, przygLato: 28, przygZima: 42 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /iv liga świętokrzyska/i, k: { startJesien: [8, 8], startWiosna: [3, 7], urlopLato: 28, urlopZima: 64, przygLato: 30, przygZima: 52 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /okręgowa — świętokrzyska/i, k: { startJesien: [8, 15], startWiosna: [3, 7], urlopLato: 30, urlopZima: 66, przygLato: 30, przygZima: 50 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa a — świętokrzyska/i, k: { startJesien: [8, 22], startWiosna: [3, 21], urlopLato: 35, urlopZima: 74, przygLato: 28, przygZima: 47 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa b — świętokrzyska/i, k: { startJesien: [8, 23], startWiosna: [3, 21], urlopLato: 42, urlopZima: 98, przygLato: 28, przygZima: 42 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /iv liga wielkopolska/i, k: { startJesien: [8, 8], startWiosna: [3, 7], urlopLato: 28, urlopZima: 64, przygLato: 30, przygZima: 52 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /v liga — wielkopolska/i, k: { startJesien: [8, 8], startWiosna: [3, 7], urlopLato: 28, urlopZima: 64, przygLato: 30, przygZima: 52 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /okręgowa — wielkopolska/i, k: { startJesien: [8, 8], startWiosna: [3, 7], urlopLato: 30, urlopZima: 66, przygLato: 30, przygZima: 50 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa a — wielkopolska/i, k: { startJesien: [8, 15], startWiosna: [3, 21], urlopLato: 35, urlopZima: 74, przygLato: 28, przygZima: 47 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa b — wielkopolska/i, k: { startJesien: [8, 21], startWiosna: [3, 21], urlopLato: 42, urlopZima: 98, przygLato: 28, przygZima: 42 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
];

type Baraz = { od: number; do: number; format: "mecz" | "dwumecz" | "turniej"; dogrywka: boolean; uczestnikow: number; awansuje: number; vsWyzsza?: "przedostatni" | "pierwszySpadkowy" | "ostatniUtrzymany" | [number, number] };
type Regula = { awans: number; spadekMin: number; opis: string; baraz?: Baraz; uzupelnienie?: "utrzymanie"; zmniejszaAwansWyzej?: boolean };
/** Regulaminy awansów/spadków (klucz `KOD:górna>dolna`, jak w engine/regulyZpn.ts). */
export const REGULY_GEN: Record<string, { domyslna: Regula; podokregi?: [RegExp, Regula][] }> = {
  "LOD:IV>OKR": { domyslna: {"awans": 1, "spadekMin": 4, "opis": "Mistrzowie 4 grup okręgówki awansują do IV ligi; wicemistrzowie grają baraż (dwa etapy dwumeczów, pary losowane) — z IV ligi spadają 15.–18. (Aneks nr 1 ŁZPN § 3–4).", "baraz": {"od": 2, "do": 2, "format": "dwumecz", "dogrywka": true, "uczestnikow": 4, "awansuje": 1}} },
  "LOD:OKR>A": { domyslna: {"awans": 1, "spadekMin": 3, "opis": "Mistrzowie 8 grup klasy A awansują; z okręgówki spadają 14.–16.; gdy okręgówki liczyłyby < 64 drużyn — baraże wicemistrzów klasy A (Aneks nr 1 § 3 ust. 6–7, § 4; zasady baraży ustala WGiE ŁZPN — w grze przyjęto dwumecze 8 wicemistrzów o 4 miejsca, co domyka bilans 4×16).", "baraz": {"od": 2, "do": 2, "format": "dwumecz", "dogrywka": true, "uczestnikow": 8, "awansuje": 4}} },
  "LOD:A>B": { domyslna: {"awans": 1, "spadekMin": 2, "opis": "Mistrzowie 12 grup klasy B awansują; z klasy A spadają 2 ostatnie drużyny (Aneks nr 1 § 3 ust. 8, § 4 ust. 3)."} },
  "LUBL:IV>OKR": { domyslna: {"awans": 1, "spadekMin": 4, "opis": "Mistrzowie 4 klas okręgowych (Lublin, Biała Podlaska, Chełm, Zamość) awansują; 4 wicemistrzów gra po losowaniu dwustopniowy baraż (półfinał, finał; remis → karne) o 1 miejsce; z Macron 4. Ligi spadają 13.–16. — gdy wicemistrz awansuje do 3. ligi, utrzymuje się najwyżej sklasyfikowany spadkowicz; więcej przy spadkach lubelskich klubów z 3. ligi (liga 2027/28 — 16 drużyn) (zał. 7 LZPN 2026/27, pkt 2).", "baraz": {"od": 2, "do": 2, "format": "turniej", "dogrywka": false, "uczestnikow": 4, "awansuje": 1}, "zmniejszaAwansWyzej": true} },
  "LUBL:OKR>A": { domyslna: {"awans": 1, "spadekMin": 0, "opis": "Lublin: mistrzowie 3 grup klasy A awansują (przy awansie wicemistrza okręgówki do IV ligi także najlepszy wicemistrz A); okręgowa Lublin (14 drużyn) bez spadków poza spadkami z IV ligi (zał. 7 LZPN 2026/27)."}, podokregi: [[/Biała Podlaska/, {"awans": 2, "spadekMin": 1, "opis": "Biała Podlaska: 1.–2. klasy A awansują; 3. gra baraż z 15. drużyną okręgówki (remis → karne); z okręgówki spada 16. (+ spadki z IV ligi).", "baraz": {"od": 3, "do": 3, "format": "mecz", "dogrywka": false, "uczestnikow": 2, "awansuje": 1, "vsWyzsza": "przedostatni"}}], [/Chełm/, {"awans": 2, "spadekMin": 2, "opis": "Chełm: 1.–2. klasy A awansują; z okręgówki spadają 13.–14. (+ spadki z IV ligi)."}], [/Zamość/, {"awans": 3, "spadekMin": 2, "opis": "Zamość: 1.–3. klasy A awansują; z okręgówki spadają 15.–16. (+ spadki z IV ligi)."}]] },
  "LUBL:A>B": { domyslna: {"awans": 1, "spadekMin": 2, "opis": "Lublin: mistrzowie 4 grup klasy B + 3 najlepszych wicemistrzów awansują; z klasy A spadają 13.–14. każdej grupy (zał. 7 LZPN 2026/27)."}, podokregi: [[/Biała Podlaska/, {"awans": 1, "spadekMin": 2, "opis": "Biała Podlaska: mistrzowie 2 grup klasy B awansują; z klasy A spadają 14.–15."}], [/Chełm/, {"awans": 2, "spadekMin": 2, "opis": "Chełm: 1.–2. klasy B awansują; z klasy A spadają 11.–12."}], [/Zamość/, {"awans": 2, "spadekMin": 3, "opis": "Zamość: 1.–2. obu grup klasy B awansują; z klasy A spadają 12.–14."}]] },
  "MAZ:IV>V": { domyslna: {"awans": 2, "spadekMin": 1, "opis": "Miejsca 1.–2. obu grup V ligi awansują do IV ligi (4 drużyny); z IV ligi spada co najmniej ostatni — tyle, by IV liga 2027/28 liczyła 18 (zasady MZPN po sezonie 2026/27)."} },
  "MAZ:V>OKR": { domyslna: {"awans": 1, "spadekMin": 1, "opis": "Mistrzowie 6 lig okręgowych awansują + zwycięzcy 3 baraży wicemistrzów LO (V liga 2027/28 — 32 drużyny).", "baraz": {"od": 2, "do": 2, "format": "dwumecz", "dogrywka": false, "uczestnikow": 6, "awansuje": 3}} },
  "MAZ:OKR>A": { domyslna: {"awans": 2, "spadekMin": 1, "opis": "Z każdej grupy klasy A awansują 2 najwyżej sklasyfikowane drużyny; z LO spada tyle, by grupa liczyła 16 (Płock 14)."} },
  "MAZ:A>B": { domyslna: {"awans": 2, "spadekMin": 1, "opis": "Z klasy B awansują 2 najlepsze drużyny; w grupach warszawskich tylko mistrzowie + baraż wicemistrzów o 4 miejsca."}, podokregi: [[/Warszawa/, {"awans": 1, "spadekMin": 1, "opis": "Klasa B grup warszawskich: mistrzowie awansują, wicemistrzowie grają baraże o 4 miejsca w klasie A.", "baraz": {"od": 2, "do": 2, "format": "dwumecz", "dogrywka": false, "uczestnikow": 8, "awansuje": 4}}]] },
  "PKR:IV>OKR": { domyslna: {"awans": 1, "spadekMin": 5, "opis": "Mistrzowie 5 okręgówek (podokręgów) awansują + zwycięzca baraży 4 najlepszych wicemistrzów (półfinały 1–4, 2–3 i finał, jeden mecz, dogrywka i karne); z IV ligi spadają 14.–18. i tyle więcej, ile drużyn podkarpackich spadnie z III ligi (Regulamin Podkarpackiego ZPN 2026/27, § 27 ust. 6 pkt 2–3; zał. 15).", "baraz": {"od": 2, "do": 2, "format": "turniej", "dogrywka": true, "uczestnikow": 4, "awansuje": 1}} },
  "PKR:OKR>A": { domyslna: {"awans": 1, "spadekMin": 3, "opis": "Mistrzowie grup klasy A awansują do okręgówki swojego podokręgu (Krosno: 1 z grupy; Rzeszów: 1.–2.); z okręgówki spadają 14.–16. (Rzeszów: uchwała podokręgu pkt 6; liczba może wzrosnąć przy spadkach z IV ligi)."}, podokregi: [[/Rzeszów/, {"awans": 2, "spadekMin": 3, "opis": "Podokręg Rzeszów: z klas A I–III awansują 1.–2. (A III → okręgowa Stalowa Wola); z okręgówki spadają 14.–16. (uchwała Podokręgu Rzeszów 2026/27, pkt 6, 12–14)."}], [/Dębica/, {"awans": 2, "spadekMin": 4, "opis": "Podokręg Dębica: mistrz i wicemistrz klasy A awansują; z okręgówki spadają 13.–16. i tyle drużyn, ile spadnie z IV ligi z terenu podokręgu; wolne miejsca zajmują najwyżej sklasyfikowani spadkowicze (aneks Podokręgu Dębica 2026/27, uchwała 2/8/2026, § 2 pkt 7–8, 12).", "uzupelnienie": "utrzymanie"}]] },
  "PKR:A>B": { domyslna: {"awans": 1, "spadekMin": 2, "opis": "Mistrzowie grup klasy B awansują (Krosno: po 1 z grupy + baraż przy nierównych grupach; Dębica: mistrzowie B1, B2 + baraż)."}, podokregi: [[/Rzeszów/, {"awans": 2, "spadekMin": 2, "opis": "Podokręg Rzeszów: z B I–IV awansują 1.–2., z B V–VII — 1.–5. (nowa grupa A IV); z A I–II spadają 13.–14. (uchwała Podokręgu Rzeszów, pkt 12–19)."}], [/Dębica/, {"awans": 1, "spadekMin": 1, "opis": "Podokręg Dębica: mistrzowie klas B1 i B2 awansują, wicemistrzowie grają dwumecz o awans (gospodarzem pierwszego meczu drużyna z lepszą średnią punktów na mecz); z klasy A spada 14. i tyle drużyn, ile spadnie z okręgówki z terenu podokręgu; wolne miejsca — utrzymanie najwyżej sklasyfikowanych spadkowiczów (aneks Podokręgu Dębica 2026/27, § 2 pkt 9–11).", "baraz": {"od": 2, "do": 2, "format": "dwumecz", "dogrywka": true, "uczestnikow": 2, "awansuje": 1}, "uzupelnienie": "utrzymanie"}], [/Jarosław/, {"awans": 3, "spadekMin": 1, "opis": "Podokręg Jarosław: z każdej z 4 grup klasy B (Jarosław, Przemyśl, Przeworsk, Lubaczów) awansują 1.–3. (luki w klasie A uzupełnia 4. drużyna grupy B); z klasy A spada 14. i tyle drużyn, ile spadnie z okręgówki do danej grupy (wg powiatu) (Regulamin awansów i spadków Podokręgu Jarosław 2026/27, I pkt 5–7)."}]] },
  "SWK:IV>OKR": { domyslna: {"awans": 1, "spadekMin": 3, "opis": "Mistrz Klasy Okręgowej awansuje bezpośrednio do IV ligi; drużyny z miejsc 2.–5. okręgówki grają dwuetapowe baraże o 1 miejsce (uchwała 76/VII/2026 Zarządu ŚZPN). Z IV ligi spadają 16.–18. (3 drużyny; liga po sezonie liczy 16), liczba może wzrosnąć przy spadkach z III ligi gr. 4 (Regulamin ŚZPN 2026/27 § 20 ust. 1b, 2a).", "baraz": {"od": 2, "do": 5, "format": "turniej", "dogrywka": true, "uczestnikow": 4, "awansuje": 1}} },
  "SWK:OKR>A": { domyslna: {"awans": 1, "spadekMin": 4, "opis": "Mistrzowie 3 grup klasy A awansują do okręgówki; wicemistrzowie grup grają baraże o awans (uchwała Zarządu ŚZPN). Z okręgówki spadają 13.–16. (4 drużyny), liczba może wzrosnąć przy spadkach z III ligi gr. 4 (Regulamin ŚZPN 2026/27 § 20 ust. 1c, 2b).", "baraz": {"od": 2, "do": 2, "format": "turniej", "dogrywka": true, "uczestnikow": 4, "awansuje": 1}} },
  "SWK:A>B": { domyslna: {"awans": 2, "spadekMin": 1, "opis": "Z każdej grupy klasy B awansują 1. i 2. drużyna do klasy A swojej grupy; z klasy A gr. I (Kielce I) i gr. II (Kielce II) spada 12. drużyna (gr. II: „12. i 13.” — grupa liczy 12), z gr. III (Sandomierz) 12. i 13.; z klasy B brak spadków (Regulamin ŚZPN 2026/27 § 20 ust. 1d, 2c–2f)."}, podokregi: [[/Sandomierz/, {"awans": 2, "spadekMin": 2, "opis": "Klasa A gr. III (Sandomierz): spadają 12. i 13. drużyna; z klasy B awansują 1. i 2. (Regulamin ŚZPN 2026/27 § 20 ust. 1d, 2e)."}]] },
  "WLKP:IV>V": { domyslna: {"awans": 1, "spadekMin": 1, "opis": "Mistrzowie 3 grup Piątej ligi awansują; wicemistrzowie i najniżej sklasyfikowany nie spadający zespół IV ligi grają dwustopniowy baraż (półfinał i finał, gospodarzem czwartoligowiec lub lepszy bilans) o 1 miejsce; z IV ligi spadają 17.–18. — o 1 mniej, gdy wicemistrz wygra baraż o 3. ligę, i o 1 więcej za każdego wielkopolskiego spadkowicza z 3. ligi (zał. 1 WZPN 2026/27, I.3–4).", "baraz": {"od": 2, "do": 2, "format": "turniej", "dogrywka": false, "uczestnikow": 4, "awansuje": 1, "vsWyzsza": "ostatniUtrzymany"}} },
  "WLKP:V>OKR": { domyslna: {"awans": 1, "spadekMin": 3, "opis": "Mistrzowie 6 grup okręgówki awansują; 6 wicemistrzów gra dwumecze (losowanie par, remis → karne) o 3 miejsca; z Piątej ligi spadają 14.–16. (+ dodatkowe spadki z IV ligi) (zał. 1 WZPN 2026/27, II–III).", "baraz": {"od": 2, "do": 2, "format": "dwumecz", "dogrywka": false, "uczestnikow": 6, "awansuje": 3}} },
  "WLKP:OKR>A": { domyslna: {"awans": 2, "spadekMin": 3, "opis": "Z każdej z 9 grup klasy A awansują 1. i 2. drużyna; z okręgówki spadają 14.–16. i najsłabsze 13. drużyny wg tabeli pomocniczej (zał. 1 WZPN 2026/27, III–IV)."} },
  "WLKP:A>B": { domyslna: {"awans": 2, "spadekMin": 3, "opis": "Z klasy B awansują 1. i 2. drużyna każdej grupy; z klasy A spadają 12.–14. (+ dodatkowe spadki z okręgówki) (zał. 1 WZPN 2026/27, IV–V)."} },
};

/** Oficjalne nazwy rozgrywek (sponsor tytularny, numeracja grup) — wg komunikatów ZPN wskazanych w konfiguracji. */
export const NAZWY_GEN: Record<string, string> = {
  "IV liga łódzka": "IV Liga (ŁZPN)",
  "Klasa okręgowa — łódzka (Łódź)": "Klasa okręgowa \"Decathlon\" Grupa 1 (Łódź)",
  "Klasa okręgowa — łódzka (Piotrków Trybunalski)": "Klasa okręgowa \"Decathlon\" Grupa 2 (Piotrków Trybunalski)",
  "Klasa okręgowa — łódzka (Sieradz)": "Klasa okręgowa \"Decathlon\" Grupa 3 (Sieradz)",
  "Klasa okręgowa — łódzka (Skierniewice)": "Klasa okręgowa \"Decathlon\" Grupa 4 (Skierniewice)",
  "Klasa A — łódzka (gr. I)": "Klasa A \"Decathlon\" Grupa 1 (ŁZPN)",
  "Klasa A — łódzka (gr. II)": "Klasa A \"Decathlon\" Grupa 2 (ŁZPN)",
  "Klasa A — łódzka (gr. III)": "Klasa A \"Decathlon\" Grupa 3 (ŁZPN)",
  "Klasa A — łódzka (gr. IV)": "Klasa A \"Decathlon\" Grupa 4 (ŁZPN)",
  "Klasa A — łódzka (gr. V)": "Klasa A \"Decathlon\" Grupa 5 (ŁZPN)",
  "Klasa A — łódzka (gr. VI)": "Klasa A \"Decathlon\" Grupa 6 (ŁZPN)",
  "Klasa A — łódzka (gr. VII)": "Klasa A \"Decathlon\" Grupa 7 (ŁZPN)",
  "Klasa A — łódzka (gr. VIII)": "Klasa A \"Decathlon\" Grupa 8 (ŁZPN)",
  "Klasa B — łódzka (gr. I)": "Klasa B Grupa 1 (ŁZPN)",
  "Klasa B — łódzka (gr. II)": "Klasa B Grupa 2 (ŁZPN)",
  "Klasa B — łódzka (gr. III)": "Klasa B Grupa 3 (ŁZPN)",
  "Klasa B — łódzka (gr. IV)": "Klasa B Grupa 4 (ŁZPN)",
  "Klasa B — łódzka (gr. V)": "Klasa B Grupa 5 (ŁZPN)",
  "Klasa B — łódzka (gr. VI)": "Klasa B Grupa 6 (ŁZPN)",
  "Klasa B — łódzka (gr. VII)": "Klasa B Grupa 7 (ŁZPN)",
  "Klasa B — łódzka (gr. VIII)": "Klasa B Grupa 8 (ŁZPN)",
  "Klasa B — łódzka (gr. IX)": "Klasa B Grupa 9 (ŁZPN)",
  "Klasa B — łódzka (gr. X)": "Klasa B Grupa 10 (ŁZPN)",
  "Klasa B — łódzka (gr. XI)": "Klasa B Grupa 11 (ŁZPN)",
  "Klasa B — łódzka (gr. XII)": "Klasa B Grupa 12 (ŁZPN)",
  "IV liga lubelska": "Macron 4. Liga",
  "Klasa okręgowa — lubelska (Biała Podlaska)": "Klasa okręgowa Biała Podlaska",
  "Klasa okręgowa — lubelska (Chełm)": "Klasa okręgowa Chełm",
  "Klasa okręgowa — lubelska (Lublin)": "Klasa okręgowa Lublin",
  "Klasa okręgowa — lubelska (Zamość)": "Klasa okręgowa Zamość",
  "Klasa A — lubelska (Biała Podlaska)": "Klasa A Biała Podlaska",
  "Klasa A — lubelska (Chełm)": "Klasa A Chełm",
  "Klasa A — lubelska (Lublin I)": "Klasa A Lublin, grupa 1",
  "Klasa A — lubelska (Lublin II)": "Klasa A Lublin, grupa 2",
  "Klasa A — lubelska (Lublin III)": "Klasa A Lublin, grupa 3",
  "Klasa A — lubelska (Zamość)": "Klasa A Zamość",
  "Klasa B — lubelska (Biała Podlaska I)": "Klasa B Biała Podlaska, grupa 1",
  "Klasa B — lubelska (Biała Podlaska II)": "Klasa B Biała Podlaska, grupa 2",
  "Klasa B — lubelska (Chełm)": "Klasa B Chełm",
  "Klasa B — lubelska (Lublin I)": "Klasa B Lublin, grupa 1",
  "Klasa B — lubelska (Lublin II)": "Klasa B Lublin, grupa 2",
  "Klasa B — lubelska (Lublin III)": "Klasa B Lublin, grupa 3",
  "Klasa B — lubelska (Lublin IV)": "Klasa B Lublin, grupa 4",
  "Klasa B — lubelska (Zamość I)": "Klasa B Zamość, grupa 1",
  "Klasa B — lubelska (Zamość II)": "Klasa B Zamość, grupa 2",
  "IV liga mazowiecka": "Decathlon IV Liga Mazowiecka",
  "V liga — mazowiecka (gr. I)": "Decathlon V Liga Mazowiecka, gr. 1",
  "V liga — mazowiecka (gr. II)": "Decathlon V Liga Mazowiecka, gr. 2",
  "Klasa okręgowa — mazowiecka (Ciechanów-Ostrołęka)": "Keeza Liga Okręgowa (Ciechanów-Ostrołęka)",
  "Klasa okręgowa — mazowiecka (Płock)": "Keeza Liga Okręgowa (Płock)",
  "Klasa okręgowa — mazowiecka (Radom)": "Keeza Liga Okręgowa (Radom)",
  "Klasa okręgowa — mazowiecka (Siedlce)": "Keeza Liga Okręgowa (Siedlce)",
  "Klasa okręgowa — mazowiecka (Warszawa I)": "Keeza Liga Okręgowa (Warszawa I)",
  "Klasa okręgowa — mazowiecka (Warszawa II)": "Keeza Liga Okręgowa (Warszawa II)",
  "Klasa A — mazowiecka (Ciechanów-Ostrołęka)": "Keeza Klasa A (Ciechanów-Ostrołęka)",
  "Klasa A — mazowiecka (Płock)": "Keeza Klasa A (Płock)",
  "Klasa A — mazowiecka (Radom I)": "Keeza Klasa A (Radom I)",
  "Klasa A — mazowiecka (Radom II)": "Keeza Klasa A (Radom II)",
  "Klasa A — mazowiecka (Siedlce)": "Keeza Klasa A (Siedlce)",
  "Klasa A — mazowiecka (Warszawa I)": "Keeza Klasa A (Warszawa I)",
  "Klasa A — mazowiecka (Warszawa II)": "Keeza Klasa A (Warszawa II)",
  "Klasa A — mazowiecka (Warszawa III)": "Keeza Klasa A (Warszawa III)",
  "Klasa A — mazowiecka (Warszawa IV)": "Keeza Klasa A (Warszawa IV)",
  "Klasa B — mazowiecka (Ciechanów)": "Keeza Klasa B (Ciechanów)",
  "Klasa B — mazowiecka (Ostrołęka)": "Keeza Klasa B (Ostrołęka)",
  "Klasa B — mazowiecka (Płock)": "Keeza Klasa B (Płock)",
  "Klasa B — mazowiecka (Radom I)": "Keeza Klasa B (Radom I)",
  "Klasa B — mazowiecka (Radom II)": "Keeza Klasa B (Radom II)",
  "Klasa B — mazowiecka (Siedlce I)": "Keeza Klasa B (Siedlce I)",
  "Klasa B — mazowiecka (Siedlce II)": "Keeza Klasa B (Siedlce II)",
  "Klasa B — mazowiecka (Warszawa I)": "Keeza Klasa B (Warszawa I)",
  "Klasa B — mazowiecka (Warszawa II)": "Keeza Klasa B (Warszawa II)",
  "Klasa B — mazowiecka (Warszawa III)": "Keeza Klasa B (Warszawa III)",
  "Klasa B — mazowiecka (Warszawa IV)": "Keeza Klasa B (Warszawa IV)",
  "Klasa B — mazowiecka (Warszawa V)": "Keeza Klasa B (Warszawa V)",
  "Klasa B — mazowiecka (Warszawa VI)": "Keeza Klasa B (Warszawa VI)",
  "Klasa B — mazowiecka (Warszawa VII)": "Keeza Klasa B (Warszawa VII)",
  "Klasa B — mazowiecka (Warszawa VIII)": "Keeza Klasa B (Warszawa VIII)",
  "IV liga podkarpacka": "IV liga podkarpacka",
  "Klasa okręgowa — podkarpacka (Dębica)": "Klasa Okręgowa — Podokręg Dębica",
  "Klasa okręgowa — podkarpacka (Jarosław)": "Klasa Okręgowa — Podokręg Jarosław",
  "Klasa okręgowa — podkarpacka (Krosno)": "Klasa Okręgowa — Podokręg Krosno",
  "Klasa okręgowa — podkarpacka (Rzeszów)": "Klasa Okręgowa — Podokręg Rzeszów",
  "Klasa okręgowa — podkarpacka (Stalowa Wola)": "Klasa Okręgowa — Podokręg Stalowa Wola",
  "Klasa A — podkarpacka (Dębica)": "Klasa A — Podokręg Dębica",
  "Klasa A — podkarpacka (Jarosław I)": "Klasa A Grupa 1 — Podokręg Jarosław",
  "Klasa A — podkarpacka (Jarosław II (Przemyśl))": "Klasa A Grupa 2 — Podokręg Jarosław",
  "Klasa A — podkarpacka (Jarosław III (Przeworsk))": "Klasa A Grupa 3 — Podokręg Jarosław",
  "Klasa A — podkarpacka (Jarosław IV (Lubaczów))": "Klasa A Grupa 4 — Podokręg Jarosław",
  "Klasa A — podkarpacka (Krosno I)": "Klasa A Grupa 1 — Podokręg Krosno",
  "Klasa A — podkarpacka (Krosno II)": "Klasa A Grupa 2 — Podokręg Krosno",
  "Klasa A — podkarpacka (Krosno III)": "Klasa A Grupa 3 — Podokręg Krosno",
  "Klasa A — podkarpacka (Rzeszów I)": "Klasa A Grupa 1 — Podokręg Rzeszów",
  "Klasa A — podkarpacka (Rzeszów II (Łańcut))": "Klasa A Grupa 2 — Podokręg Rzeszów",
  "Klasa A — podkarpacka (Rzeszów III (Mielec))": "Klasa A Grupa 3 — Podokręg Rzeszów",
  "Klasa A — podkarpacka (Stalowa Wola I)": "Klasa A Grupa 1 — Podokręg Stalowa Wola",
  "Klasa A — podkarpacka (Stalowa Wola II)": "Klasa A Grupa 2 — Podokręg Stalowa Wola",
  "Klasa B — podkarpacka (Dębica I)": "Klasa B Grupa 1 — Podokręg Dębica",
  "Klasa B — podkarpacka (Dębica II)": "Klasa B Grupa 2 — Podokręg Dębica",
  "Klasa B — podkarpacka (Jarosław I)": "Klasa B Grupa 1 — Podokręg Jarosław",
  "Klasa B — podkarpacka (Krosno I)": "Klasa B Grupa 1 — Podokręg Krosno",
  "Klasa B — podkarpacka (Krosno II)": "Klasa B Grupa 2 — Podokręg Krosno",
  "Klasa B — podkarpacka (Krosno III)": "Klasa B Grupa 3 — Podokręg Krosno",
  "Klasa B — podkarpacka (Krosno IV)": "Klasa B Grupa 4 — Podokręg Krosno",
  "Klasa B — podkarpacka (Krosno V)": "Klasa B Grupa 5 — Podokręg Krosno",
  "Klasa B — podkarpacka (Jarosław II (Przemyśl))": "Klasa B Grupa 2 — Podokręg Jarosław",
  "Klasa B — podkarpacka (Jarosław III (Przeworsk))": "Klasa B Grupa 3 — Podokręg Jarosław",
  "Klasa B — podkarpacka (Jarosław IV (Lubaczów))": "Klasa B Grupa 4 — Podokręg Jarosław",
  "Klasa B — podkarpacka (Rzeszów I)": "Klasa B Grupa 1 — Podokręg Rzeszów",
  "Klasa B — podkarpacka (Rzeszów II (Strzyżów))": "Klasa B Grupa 2 — Podokręg Rzeszów",
  "Klasa B — podkarpacka (Rzeszów III (Łańcut))": "Klasa B Grupa 3 — Podokręg Rzeszów",
  "Klasa B — podkarpacka (Rzeszów IV (Łańcut))": "Klasa B Grupa 4 — Podokręg Rzeszów",
  "Klasa B — podkarpacka (Rzeszów V (Mielec))": "Klasa B Grupa 5 — Podokręg Rzeszów",
  "Klasa B — podkarpacka (Rzeszów VI (Mielec))": "Klasa B Grupa 6 — Podokręg Rzeszów",
  "Klasa B — podkarpacka (Rzeszów VII (Kolbuszowa))": "Klasa B Grupa 7 — Podokręg Rzeszów",
  "Klasa B — podkarpacka (Stalowa Wola I)": "Klasa B Grupa 1 — Podokręg Stalowa Wola",
  "Klasa B — podkarpacka (Stalowa Wola II)": "Klasa B Grupa 2 — Podokręg Stalowa Wola",
  "Klasa B — podkarpacka (Stalowa Wola III)": "Klasa B Grupa 3 — Podokręg Stalowa Wola",
  "IV liga świętokrzyska": "KEEZA 4 Liga Świętokrzyska",
  "Klasa okręgowa — świętokrzyska": "Świętokrzyska KEEZA Klasa Okręgowa",
  "Klasa A — świętokrzyska (Kielce I)": "Świętokrzyska KEEZA Klasa A, Grupa 1 (Kielce I)",
  "Klasa A — świętokrzyska (Kielce II)": "Świętokrzyska KEEZA Klasa A, Grupa 2 (Kielce II)",
  "Klasa A — świętokrzyska (Sandomierz)": "Świętokrzyska KEEZA Klasa A, Grupa 3 (Sandomierz)",
  "Klasa B — świętokrzyska (Kielce I)": "Świętokrzyska KEEZA Klasa B (Kielce I)",
  "Klasa B — świętokrzyska (Kielce II)": "Świętokrzyska KEEZA Klasa B (Kielce II)",
  "Klasa B — świętokrzyska (Sandomierz)": "Świętokrzyska KEEZA Klasa B (Sandomierz)",
  "IV liga wielkopolska": "MetaLaser IV Liga",
  "V liga — wielkopolska (gr. I)": "REDBOX V Liga, grupa 1",
  "V liga — wielkopolska (gr. II)": "REDBOX V Liga, grupa 2",
  "V liga — wielkopolska (gr. III)": "REDBOX V Liga, grupa 3",
  "Klasa okręgowa — wielkopolska (gr. I)": "REDBOX Klasa Okręgowa, grupa 1",
  "Klasa okręgowa — wielkopolska (gr. II)": "REDBOX Klasa Okręgowa, grupa 2",
  "Klasa okręgowa — wielkopolska (gr. III)": "REDBOX Klasa Okręgowa, grupa 3",
  "Klasa okręgowa — wielkopolska (gr. IV)": "REDBOX Klasa Okręgowa, grupa 4",
  "Klasa okręgowa — wielkopolska (gr. V)": "REDBOX Klasa Okręgowa, grupa 5",
  "Klasa okręgowa — wielkopolska (gr. VI)": "REDBOX Klasa Okręgowa, grupa 6",
  "Klasa A — wielkopolska (gr. I)": "PROTON A Klasa, grupa 1",
  "Klasa A — wielkopolska (gr. II)": "PROTON A Klasa, grupa 2",
  "Klasa A — wielkopolska (gr. III)": "PROTON A Klasa, grupa 3",
  "Klasa A — wielkopolska (gr. IV)": "PROTON A Klasa, grupa 4",
  "Klasa A — wielkopolska (gr. V)": "PROTON A Klasa, grupa 5",
  "Klasa A — wielkopolska (gr. VI)": "PROTON A Klasa, grupa 6",
  "Klasa A — wielkopolska (gr. VII)": "PROTON A Klasa, grupa 7",
  "Klasa A — wielkopolska (gr. VIII)": "PROTON A Klasa, grupa 8",
  "Klasa A — wielkopolska (gr. IX)": "PROTON A Klasa, grupa 9",
  "Klasa B — wielkopolska (gr. I)": "PROTON B Klasa, grupa 1",
  "Klasa B — wielkopolska (gr. II)": "PROTON B Klasa, grupa 2",
  "Klasa B — wielkopolska (gr. III)": "PROTON B Klasa, grupa 3",
  "Klasa B — wielkopolska (gr. IV)": "PROTON B Klasa, grupa 4",
  "Klasa B — wielkopolska (gr. V)": "PROTON B Klasa, grupa 5",
  "Klasa B — wielkopolska (gr. VI)": "PROTON B Klasa, grupa 6",
  "Klasa B — wielkopolska (gr. VII)": "PROTON B Klasa, grupa 7",
  "Klasa B — wielkopolska (gr. VIII)": "PROTON B Klasa, grupa 8",
  "Klasa B — wielkopolska (gr. IX)": "PROTON B Klasa, grupa 9",
  "Klasa B — wielkopolska (gr. X)": "PROTON B Klasa, grupa 10",
  "Klasa B — wielkopolska (gr. XI)": "PROTON B Klasa, grupa 11",
  "Klasa B — wielkopolska (gr. XII)": "PROTON B Klasa, grupa 12",
  "Klasa B — wielkopolska (gr. XIII)": "PROTON B Klasa, grupa 13",
  "Klasa B — wielkopolska (gr. XIV)": "PROTON B Klasa, grupa 14",
};

export const MEDIA_GEN: Record<string, { gazeta: string; tv: string; radio: string; portal: string }> = {
  LOD: {"gazeta": "Łódzka Szpula", "tv": "Telewizja Fabryczna", "radio": "Radio Bawełna", "portal": "szpulagol.pl"},
  LUBL: {"gazeta": "Lubelski Zwiastun", "tv": "Telewizja Nadbystrzycka", "radio": "Radio Koziołek", "portal": "zwiastunsportu.pl"},
  MAZ: {"gazeta": "Mazowiecki Obserwator Boisk", "tv": "Telewizja Syrenka", "radio": "Radio Wiślana Fala", "portal": "syrenkagol.pl"},
  PKR: {"gazeta": "Karpacki Posłaniec", "tv": "Telewizja Bieszczadzka", "radio": "Radio Połonina", "portal": "karpackigol.pl"},
  SWK: {"gazeta": "Gazeta spod Łysicy", "tv": "Telewizja Łysogórska", "radio": "Radio Kadzielnia", "portal": "lysicagol.pl"},
  WLKP: {"gazeta": "Gazeta Bamberska", "tv": "Telewizja Warciańska", "radio": "Radio Pyra", "portal": "pyragol.pl"},
};
export const BRANZE_GEN: Record<string, string[]> = {
  LOD: ["zakład włókienniczy", "kopalnia węgla brunatnego", "elektrownia", "przetwórnia owoców", "producent AGD", "firma logistyczna"],
  LUBL: ["cukrownia", "przetwórnia owoców", "gospodarstwo rolne", "zakład zbożowy", "producent maszyn rolniczych", "firma transportowa"],
  MAZ: ["sad jabłoniowy", "firma logistyczna", "rafineria", "producent mebli", "mleczarnia", "firma budowlana"],
  PKR: ["zakład lotniczy", "huta szkła", "rafineria", "przetwórnia mleka", "producent mebli", "firma transportowa"],
  SWK: ["kamieniołom", "cementownia", "zakład wapienniczy", "sad owocowy", "uzdrowisko", "odlewnia"],
  WLKP: ["zakład mięsny", "producent okien", "firma logistyczna", "gospodarstwo rolne", "fabryka mebli", "browar"],
};
export const PP_GEN: Record<string, any> = {
  LOD: {"obow": ["III", "IV", "OKR"], "dobr": ["A", "B"], "nz": true, "etapI": "podokreg", "kwotaInne": 2, "warstwy": [["NZ", "B"], ["A"], ["OKR"], ["IV", "III"]], "rundyII": ["Ćwierćfinał", "Półfinał", "Finał"], "dogI": false, "dogIIod": 2, "nazwaEtapuI": "eliminacje w okręgach ŁZPN (Łódź, Piotrków Trybunalski, Sieradz, Skierniewice)", "zmiany": 7, "zrodlo": "Regulamin PP ŁZPN 2026/27 (zał. nr 1 do uchwały XXVI/38/2026): obowiązkowo III i IV liga oraz okręgowa, A i B po deklaracji, drużyny szkolne/niezrzeszone (§3, §10); remis → karne, w finale dogrywka 2×15 (§4, §15); 7 wymian (§17). Struktura rund (eliminacje okręgowe I–III runda, 1/8, 1/4, 1/2 → etap wojewódzki) wg terminarzy regiowyniki.pl 2026/27; liczba drużyn z okręgu do etapu wojewódzkiego (2) — przyjęta z terminarza (okręgi kończą na półfinałach)."},
  LUBL: {"obow": ["III", "IV", "OKR"], "dobr": ["A", "B"], "nz": true, "etapI": "podokreg", "kwotaInne": 1, "warstwy": [["NZ", "B", "A", "OKR"], ["IV"], ["III"]], "rundyII": ["Półfinał", "Finał"], "dogI": false, "dogIIod": 0, "nazwaEtapuI": "etap LZPN (10 powiatów) i Oddziałów (Biała Podlaska, Chełm, Zamość)", "zmiany": 7, "zrodlo": "Regulamin PP LZPN 2026/27 (uchw. 4/XI/07/2026) §1–3: I runda — okręgowe i zgłoszone niższe klasy/niezrzeszeni, II — zwycięzcy, III — + IV liga, IV — + 3. liga; zwycięzcy LZPN (10 powiatów) i 3 Oddziałów → półfinały i finał wojewódzki (gospodarz — drużyna niższej klasy); karne, od finałów stref dogrywka; 7 zmian."},
  MAZ: {"obow": ["III", "IV", "V"], "dobr": ["OKR", "A", "B"], "nz": true, "etapI": "podokreg", "kwotaInne": 1, "warstwy": [["NZ", "B"], ["A"], ["OKR"], ["V"], ["IV"]], "wejscieII": ["III"], "rundyII": ["1/8 finału", "Ćwierćfinał", "Półfinał", "Finał"], "dogI": false, "dogIIod": 99, "nazwaEtapuI": "DONGFENG Okręgowy Puchar Polski (Warszawa i delegatury Ciechanów-Ostrołęka, Płock, Radom, Siedlce)", "zmiany": 7, "zrodlo": "Regulamin rozgrywek o Puchar Polski na szczeblu MZPN 2026/27 (zał. nr 9 do RR MZPN, 25.06.2026): obowiązkowo III, IV i V liga, reszta i niezrzeszeni dobrowolnie; etap I w delegaturach i Warszawie (do 16.11.2026; IV liga wchodzi w V rundzie — mzpn.pl 12.09.2026), etap II: III liga + 5 zwycięzców etapów okręgowych; zawsze od razu karne (§3), 7 wymian (§8); niższa klasa gospodarzem (§10). Komunikat mzpn.pl z 11.11.2026 wymienia także IV ligę w etapie wojewódzkim — przyjęto regulamin."},
  PKR: {"obow": ["III", "IV"], "dobr": ["OKR", "A", "B"], "nz": true, "etapI": "podokreg", "kwotaInne": 1, "warstwy": [["NZ", "B"], ["A"], ["OKR"], ["IV", "III"]], "rundyII": ["Półfinał", "Finał"], "dogI": false, "dogIIod": 0, "nazwaEtapuI": "etap podokręgów (Jarosław, Krosno, Rzeszów-Dębica, Stalowa Wola)", "zmiany": 8, "zrodlo": "Regulamin rozgrywek o Wojewódzki Puchar Polski 2026/27 (Regulamin Rozgrywek Podkarpackiego ZPN, s. 79–81): obowiązkowo III i IV liga (pkt 3.1), etap I w podokręgach — remis → karne (4.2), etap wojewódzki — dogrywka i karne (4.3), 8 zmian (5.3), gospodarz niższa klasa (5.2)"},
  SWK: {"obow": ["III", "IV", "OKR"], "dobr": ["A", "B"], "nz": true, "etapI": "woj", "rozmiarII": 16, "warstwy": [["NZ", "B"], ["A"], ["OKR"], ["IV", "III"]], "rundyII": ["1/8 finału", "Ćwierćfinał", "Półfinał", "Finał"], "dogI": false, "dogIIod": 3, "nazwaEtapuI": "rundy I–IV (drabinka wojewódzka)", "zmiany": 7, "zrodlo": "Regulamin PP na szczeblu ŚZPN 2026/27 (https://szpnkielce.pl/wp-content/uploads/2026/08/Regulamin-Rozgrywek-Pucharu-Polski-na-szczeblu-SZPN-sezon-2026-2027.pdf, skan — odczyt OCR): art. 2 ust. 1 (obowiązkowo III i IV liga oraz okręgowa), ust. 9 (bez obowiązku młodzieżowca), § 7 (do półfinałów remis → od razu karne, finał — dogrywka 2×15 i karne), wymiana 7 zawodników; rundy I–IV wg terminarza regiowyniki.pl 2026/27"},
  WLKP: {"obow": ["III", "IV", "V", "OKR"], "dobr": ["A", "B", "C"], "nz": true, "etapI": "podokreg", "kwotaInne": 1, "wejscieII": ["IV", "III"], "warstwy": [["NZ", "C", "B"], ["A"], ["OKR"], ["V"]], "rundyII": ["1/16 finału", "1/8 finału", "Ćwierćfinał", "Półfinał", "Finał"], "dogI": false, "dogIIod": 4, "nazwaEtapuI": "etap strefowy (strefy: poznańska, kaliska, konińska, leszczyńska, pilska)", "zmiany": 9, "zrodlo": "Regulamin PP na szczeblu WZPN 2026/27 (II–IV): etap strefowy jesienią (od klasy B i niezrzeszonych do Piątej ligi; finały strefowe 11 listopada), etap wojewódzki wiosną od 1/16 (zwycięzcy 5 stref + IV liga + 3. liga, gospodarz — drużyna niższej ligi); remis → karne, w finale dogrywka; 9 zmian bez powrotów; wielkopolskizpn.pl — losowanie 1/16 (30.11.2026)."},
};
export const ZMIANY_GEN: Record<string, any> = {
  LOD: {"IV": 7, "OKR": 7, "A": 7, "B": 7, "zrodlo": "RR ŁZPN 2026/27 § 32 ust. 1 — siedem wymian bez prawa powrotu"},
  LUBL: {"IV": 7, "OKR": 7, "A": 7, "B": 9, "zrodlo": "LZPN 2026/27 — Regulamin seniorskich rozgrywek, zał. 2A pkt 13 (IV liga 7, okręgowa i A 7, B 9)"},
  MAZ: {"IV": 7, "V": 7, "OKR": 7, "A": 7, "B": 7, "zrodlo": "Regulamin Rozgrywek Mazowieckiego ZPN 2026/27, § 21 ust. 8–9 (klasa B Płock — zmiany powrotne)"},
  PKR: {"IV": 8, "OKR": 8, "A": 8, "B": 8, "zrodlo": "Regulamin Rozgrywek Podkarpackiego ZPN 2026/27 — 8 wymian w rozgrywkach seniorów"},
  SWK: {"IV": 7, "OKR": 7, "A": 7, "B": 7, "zrodlo": "Regulamin Rozgrywek ŚZPN 2026/27 § 10 ust. 16a — wymiana 7 zawodników (IV liga, okręgowa, klasy A i B)"},
  WLKP: {"IV": 9, "V": 9, "OKR": 9, "A": 9, "B": 9, "C": "P", "zrodlo": "WZPN 2026/27 — Regulamin rozgrywek seniorów § 28 ust. 8 (9 zawodników; klasa C oldbojów — zmiany powrotne)"},
};
export const ZMIANY_PUCHAR_GEN: Record<string, any> = {
  LOD: {"limit": 7, "dogr": 0, "zrodlo": "Regulamin PP ŁZPN 2026/27 § 17 — 7 wymian"},
  LUBL: {"limit": 7, "dogr": 0, "zrodlo": "Regulamin PP LZPN 2026/27, § 3.8–3.9 (7 zmian, bez powrotów)"},
  MAZ: {"limit": 7, "dogr": 0, "zrodlo": "Regulamin PP MZPN 2026/27 § 8 — 7 wymian bez powrotów"},
  PKR: {"limit": 8, "dogr": 0, "zrodlo": "Regulamin WPP Podkarpackiego ZPN 2026/27, pkt 5.3"},
  SWK: {"limit": 7, "dogr": 0, "zrodlo": "Regulamin PP na szczeblu ŚZPN 2026/27 — wymiana 7 zawodników"},
  WLKP: {"limit": 9, "dogr": 0, "zrodlo": "Regulamin PP WZPN 2026/27, IV.4 (9 zmian, bez powrotów)"},
};
export const GWARA_GEN: Record<string, string[]> = {
  LOD: ["„Łódzkie gra na trzy zmiany, jak dawniej w przędzalni!”", "„Ale żeście pograli, aż miło!”"],
  LUBL: ["„Ot, nasze chłopaki pokazali!”", "„Lubelskie gra do końca!”"],
  MAZ: ["„Mazowsze gra do ostatniego gwizdka!”", "„Ale się działo, panie, jak za dawnych lat!”"],
  PKR: ["„Ale żeście dziś zagrali, ino patrzeć i się cieszyć!”", "„Chłopaki, ino tak dalej — Podkarpacie gra do końca!”"],
  SWK: ["„Twardzi jak świętokrzyski kamień!”", "„Ale żeście dziś dali radę, chłopy!”"],
  WLKP: ["„Tej, wiara, ale fest pograli!”", "„Pyry górą, tej!”"],
};

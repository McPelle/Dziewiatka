// Lista 2 urealnień — partia 1: statut i uchwały PZPN o zawodnikach + regulaminy rozgrywek.
// Wołane co tydzień z sezon.ts (zagrajKolejke, przed s.kolejka++). r = indeks właśnie rozegranej kolejki (0-based).
import { los, losInt, szansa, wybierz, zl, odm } from "./losuj";
import { wpisKarieryOtwarty, naliczSezonDoKariery, tabelaLigi, przejscieDoKlubu, progCeluMiejsca } from "./swiat";
import { wojKlubu } from "./regiony";
import { zapiszTransfer } from "./rejestrTransferow";
import { zpnGracza } from "./zpn";
import { narzKlubu, dopKlubu, zKlubem, imieINazwisko } from "./odmiana";
import { RELACJE_KIBICOW } from "../data/relacjeKibicow";
import { typLigi } from "./regulyZpn";
import { IMIONA } from "../data/nazwy";
import type { StanGry, Zawodnik } from "./types";
import { dateKolejki, kalendarzSzczebla, polowaLigi, kolejekJesieni } from "./kalendarz";

import { WOJ_GEN } from "../data/wojewodztwaGen";
import { czKlubu } from "./audyt2026/rodzaj";
import { dotacjaInwestycyjna, ksieguj } from "./ksiegaFinansow/ksiega";
import { dopLigi as dopLigiTekst } from "./generatorAwansowSpadkow/tekst";
type Pamiec = { dlugTyg?: number; solid?: number; ubezp?: number; godziny?: number; minPlaca?: number };
const pam = (s: StanGry): Pamiec => ((s as unknown as { _lista2?: Pamiec })._lista2 ??= {});

/** Minimalne wynagrodzenie za pracę w 2026 r. (brutto/mies.) — dolna granica umowy zawodowej. */
export const PLACA_MINIMALNA_2026 = 4806;

const typMojej = (s: StanGry) => { const l = s.ligi.find((x) => x.kluby.includes(s.mojKlub)); return l ? typLigi(l.nazwa) : null; };

export function tydzienListy2(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam(s); const z = zpnGracza(s); const pol = polowaLigi(s, undefined, n);
  const kadra: Zawodnik[] = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const typ = typMojej(s);

  // #2 Minimalne wynagrodzenie: umowa zawodowa nie może być niższa niż płaca minimalna (przeliczona na kolejkę).
  if (r === 0 && p.minPlaca !== s.sezon && k.poziom <= 2) { // (II liga: część zawodników na kontraktach cywilnoprawnych — bez progu)
    p.minPlaca = s.sezon;
    const minKol = Math.round((PLACA_MINIMALNA_2026 * 12) / Math.max(1, n)); // roczna płaca minimalna rozłożona na kolejki sezonu
    const zanizeni = kadra.filter((x) => x.kontraktTyp === "zawodowy" && x.pensja < minKol);
    for (const x of zanizeni) x.pensja = minKol;
    if (zanizeni.length) out.push(`📄 Umowy zawodowe: ${zanizeni.length} ${zanizeni.length === 1 ? "kontrakt podniesiono" : "kontraktów podniesiono"} do płacy minimalnej (${zl(PLACA_MINIMALNA_2026)} brutto/mies. ≈ ${zl(minKol)}/kolejkę) — wymóg umowy zawodowej.`);
  }

  // #4 Art. 14bis RSTP FIFA: zaległości ponad 2 miesiące = „uzasadniona przyczyna” rozwiązania umowy przez zawodnika.
  if (k.kasa < 0) p.dlugTyg = (p.dlugTyg ?? 0) + 1; else p.dlugTyg = 0;
  if ((p.dlugTyg ?? 0) === 5) out.push(`⚠️ Zaległości płacowe trwają już ponad miesiąc. Zawodnicy z umowami zawodowymi mogą po 2 miesiącach rozwiązać kontrakty z winy klubu.`);
  if ((p.dlugTyg ?? 0) >= 9 && szansa(0.35) && kadra.length > 16) {
    const zaw = kadra.filter((x) => x.kontraktTyp === "zawodowy" && !x.macierzysty).sort((a, b) => b.pensja - a.pensja);
    const x = zaw[0];
    if (x) {
      { const o = wpisKarieryOtwarty(x); if (o) { naliczSezonDoKariery(x); o.do = s.sezon; } }
      k.zawodnicy = k.zawodnicy.filter((id) => id !== x.id);
      zapiszTransfer(s, x, k.nazwa, undefined, "rozwiazanie");
      x.klubId = null; x.kontraktDo = s.sezon; s.wolni.push(x.id);
      s.taktyka.sklad = s.taktyka.sklad.filter((id) => id !== x.id);
      if (s.kapitan === x.id) s.kapitan = null;
      k.renoma = Math.max(0, k.renoma - 0.02);
      p.dlugTyg = 5;
      out.push(`📜 ${imieINazwisko(x)} rozwiązał umowę z winy klubu (zaległości ponad 2 miesiące) i odchodzi jako wolny zawodnik. Izba ds. Rozwiązywania Sporów PZPN może dodatkowo zasądzić zaległe pensje.`);
    }
  }

  // #16 Badania zawodników do 23 lat w poradni medycyny sportowej. Audyt 2026: rozporządzenie MZ (Dz.U. 2020 poz. 812,
  // tekst jedn. rozp. z 22.07.2016) — badania okresowe co 12 miesięcy (co 6 mies. tylko część badań do 16. r.ż.), orzekanie
  // dla zawodników do 23 lat finansuje NFZ. Wcześniej: „co 6 miesięcy” i opłata z kasy klubu (dublowała Extranet — extranet.ts).
  if (r === 1 && k.poziom <= 6) {
    const mlodzi = kadra.filter((x) => x.wiek <= 23).length;
    if (mlodzi) out.push(`🩺 Badania okresowe: ${odm(mlodzi, "zawodnik", "zawodników", "zawodników")} do 23 lat w poradni medycyny sportowej (raz w roku, w ramach NFZ — bez kosztów dla klubu).`);
  }

  // #25 Ubezpieczenie zawodników zawodowych (wymóg licencyjny szczebla centralnego).
  if (r === 0 && k.poziom <= 3 && p.ubezp !== s.sezon) {
    p.ubezp = s.sezon;
    const zaw = kadra.filter((x) => x.kontraktTyp === "zawodowy").length;
    if (zaw) { const kw = zaw * (k.poziom === 1 ? 2400 : k.poziom === 2 ? 1500 : 900); k.kasa -= kw; out.push(`🛡 Polisa od następstw kontuzji dla ${zaw} zawodników z umowami zawodowymi (wymóg licencyjny): ${zl(kw)} za sezon.`); }
  }

  // #9/#10 Mechanizm solidarnościowy i ekwiwalent za wyszkolenie FIFA: wychowanek przechodzi za granicą — wpływa część kwoty.
  if (k.poziom >= 3 && p.solid !== s.sezon && r > 3 && szansa(0.006 + k.renoma * 0.01)) {
    p.solid = s.sezon;
    const kraj = wybierz(["Niemiec", "Holandii", "Belgii", "Austrii", "Czech", "Danii", "Szwecji", "Szwajcarii"]);
    // R009: wkład solidarnościowy FIFA (RSTP, zał. 5): 5% kwoty transferu międzynarodowego dzielone na kluby szkolące —
    // 0,25% za każdy sezon między 12. a 15. urodzinami i 0,5% za każdy sezon między 16. a 23. urodzinami.
    const odW = losInt(12, 16), doW = Math.min(23, odW + losInt(1, 5)); // sezony w waszej akademii (wiek)
    let proc = 0; for (let w = odW; w < doW; w++) proc += w <= 15 ? 0.25 : 0.5;
    const oplata = Math.round(los(300_000, 6_000_000) / 10_000) * 10_000; // kwota transferu za granicą (euro przeliczone na zł)
    const kwota = Math.round(oplata * proc / 100 / 100) * 100;
    const kto = `${wybierz(IMIONA)} ${wybierz(["Nowak", "Kowalczyk", "Wiśniewski", "Mazur", "Krawczyk", "Zając", "Pawlak", "Sikora"])}`;
    k.kasa += kwota; ksieguj(s, k.id, kwota, "transfery"); // wpływ transferowy (księga finansów)
    out.push(`🌍 ${kto}, który trenował w waszej akademii od ${odW}. do ${doW}. roku życia, przeszedł między klubami z ${kraj} za ${zl(oplata)}. Wkład solidarnościowy FIFA: ${odm(doW - odW, "sezon", "sezony", "sezonów")} szkolenia = ${proc.toLocaleString("pl")}% kwoty (0,25% za sezon w wieku 12–15, 0,5% w wieku 16–23) — na konto wpływa ${zl(kwota)}.`);
  }

  // #29 Dwie ostatnie kolejki rozgrywane w tym samym dniu i o tej samej godzinie (uczciwość rywalizacji).
  if (r === n - 3) out.push(`🕓 ${z.skrot}: ostatnie dwie kolejki ${typ === "OKR" || typ === "A" || typ === "B" || typ === "C" ? "w grupie" : "w lidze"} zostaną rozegrane jednego dnia, o tej samej godzinie we wszystkich meczach.`);

  // #33 Godziny meczów: Wydział Gier wyznacza okna czasowe; gospodarz podaje termin w Extranecie.
  if (r === 0 && p.godziny !== s.sezon) {
    p.godziny = s.sezon;
    const okno = k.poziom <= 3 ? "wg ustaleń z nadawcą TV (piątek–poniedziałek)" : typ === "IV" ? "sobota 11:00–17:00 albo niedziela 11:00–16:00" : "sobota lub niedziela, 11:00–17:00 (jesienią i zimą wcześniej, gdy brak oświetlenia)";
    out.push(`🗓 Wydział Gier ${z.skrot} zatwierdził terminarz: mecze ${okno}. Zmiana terminu tylko za zgodą rywala i Wydziału Gier.`);
  }

  // #35/#36 Protokół elektroniczny: skład wpisuje się w Extranecie przed meczem; spóźnienie = kara regulaminowa.
  if (k.poziom >= 4 && r > 0 && szansa(0.025)) {
    const kw = k.poziom >= 7 ? losInt(1, 2) * 50 : losInt(2, 4) * 50;
    k.kasa -= kw;
    out.push(`🖥 Kierownik drużyny wpisał skład do protokołu w Extranecie po terminie — Wydział Gier ${z.skrot} nałożył karę ${zl(kw)}.`);
  }
  return out;
}

// ——— Partia 2: boisko, kibice i bezpieczeństwo, finanse i formalności (lista 2: 60–116) ———
type Pamiec2 = { gps?: number; testy?: number; krs?: number; naming?: { firma: string; kwota: number; sezon: number }; barter?: number; zawMies?: number[] };
const pam2 = (s: StanGry): Pamiec2 => ((s as unknown as { _lista2b?: Pamiec2 })._lista2b ??= {});
const FIRMY_NAMING = ["Arena", "Park", "Stadion Miejski"];

export function tydzienListy2b(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam2(s); const z = zpnGracza(s); const pol = polowaLigi(s, undefined, n);
  const kadra: Zawodnik[] = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const liga = s.ligi.find((l) => l.kluby.includes(k.id));
  const wynik = liga?.wyniki[r]?.find((w) => w.dom === k.id || w.gosc === k.id);
  const uSiebie = !!wynik && wynik.dom === k.id;
  const zima = r === pol || r === pol + 1 || r === pol - 1; // przełom rund (listopad / marzec)
  const lato = r <= 1 || r >= n - 2;

  // #60 Śnieg: działacze i zawodnicy odśnieżają boisko przed meczem (niższe ligi, naturalna murawa).
  if (uSiebie && zima && k.poziom >= 5 && k.murawa !== "sztuczna" && k.murawa !== "podgrzewana" && szansa(0.3)) {
    for (const x of kadra) x.kondycja = Math.max(0, x.kondycja - 2);
    out.push(`❄️ Rano spadł śnieg — działacze, rodzice i zawodnicy z łopatami odśnieżali boisko przed meczem. Sędzia po oględzinach dopuścił murawę do gry.`);
  }
  // #61 Upał: przerwa na nawodnienie (cooling break) z decyzji sędziego.
  if (wynik && lato && szansa(0.22)) out.push(`🌡 Upał powyżej 30°C — sędzia zarządził przerwy na nawodnienie w ok. 30. i 75. minucie.`);
  // #73 Obserwator sędziów (od IV ligi w górę) ocenia arbitra — wpis do rankingu Kolegium Sędziów.
  //     Przeniesione do generatorSedziow/obserwacje.ts + oceny.ts (audyt 9.12, poz. 26) — obecność obserwatora wg szczebla, bez dubla komunikatu.
  // #84 Testy motoryczne przed sezonem (wymóg licencyjny klubów centralnych).
  if (r === 0 && k.poziom <= 3 && p.testy !== s.sezon) { p.testy = s.sezon; const kw = kadra.length * 180; k.kasa -= kw; out.push(`🏃 Testy motoryczne kadry przed sezonem (wymóg licencyjny): ${zl(kw)}. Wyniki trafiły do sztabu przygotowania fizycznego.`); }
  // #85 GPS i analiza obciążeń od II ligi w górę — mniej urazów mięśniowych, ale abonament kosztuje.
  if (r === 0 && k.poziom <= 3 && p.gps !== s.sezon) { p.gps = s.sezon; const kw = k.poziom === 1 ? 60000 : k.poziom === 2 ? 30000 : 15000; k.kasa -= kw; out.push(`📡 Kamizelki GPS i system analizy obciążeń na sezon: ${zl(kw)} — sztab dostaje dane o dystansie, sprintach i obciążeniu każdego zawodnika.`); }
  if (k.poziom <= 3 && p.gps === s.sezon) for (const x of kadra) if (x.kontuzja > 1 && szansa(0.05)) x.kontuzja -= 1;

  // #94 Inicjatywy charytatywne kibiców (krwiodawstwo, zbiórki) — budują wizerunek klubu.
  if (r === pol - 3 && szansa(0.6)) { s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 2); out.push(wybierz([`🩸 Kibice zorganizowali akcję krwiodawstwa pod stadionem — zebrano kilkanaście litrów krwi. Klub dziękuje na profilu.`, `🎁 Kibice zebrali paczki dla dzieci z domu dziecka — zawodnicy pojechali z nimi na Mikołajki.`])); }
  // #100 Zawodnik miesiąca w głosowaniu kibiców (co 4 kolejki).
  if (r > 0 && r % 4 === 3) {
    const kand = kadra.filter((x) => (x.ocenaMeczu ?? 0) > 0).sort((a, b) => (b.ocenaMeczu ?? 0) + b.forma * 0.3 - (a.ocenaMeczu ?? 0) - a.forma * 0.3);
    const x = kand[0];
    if (x) { x.morale = Math.min(100, x.morale + 6); out.push(`🗳 Kibice wybrali zawodnika miesiąca w głosowaniu na profilu klubu: ${imieINazwisko(x)} (${x.poz}). Statuetka przed najbliższym meczem u siebie.`); }
  }
  // #102 Wejściówki dla dzieci z akademii — przyszli kibice.
  if (r === 2 && (k.akademia ?? 0) >= 1) { s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 1); out.push(`🎟 Dzieci z akademii z rodzicami wchodzą na mecze ligowe za darmo — na trybunach coraz więcej rodzin.`); }

  // #106 Sprawozdanie finansowe do KRS i urzędu skarbowego (do 30 czerwca) — obsługa biura rachunkowego.
  if (r === n - 1 && p.krs !== s.sezon) { p.krs = s.sezon; const kw = k.poziom <= 3 ? 12000 : k.poziom <= 5 ? 3000 : 900; k.kasa -= kw; out.push(`📚 Sprawozdanie finansowe za rok obrotowy złożone w KRS i urzędzie skarbowym (termin: 30 czerwca) — biuro rachunkowe: ${zl(kw)}.`); }
  // #113 Sponsor barterowy: sprzęt i stroje zamiast gotówki (niższe ligi).
  if (r === 1 && k.poziom >= 5 && p.barter !== s.sezon && !s.sponsoring /* generatorSponsorow: barter w umowach */ && szansa(0.35)) { p.barter = s.sezon; const kw = losInt(4, 12) * 500; k.kasa += kw; out.push(`🎽 Lokalna hurtownia sportowa przekazała komplety strojów, piłki i siatki w zamian za logo na rękawku (barter) — klub oszczędza ok. ${zl(kw)}.`); }
  // #115 Prawa do nazwy stadionu (naming rights) od II ligi w górę.
  if (r === 3 && k.poziom <= 3 && (!p.naming || p.naming.sezon < s.sezon - 2) && !s.sponsoring /* generatorSponsorow: naming = slot „stadionowy” */ && szansa(0.25)) {
    const firma = `${wybierz(["Grupa", "Bank", "Energia", "Hurtownia", "Logistyka", "Okna"])} ${k.miasto}`;
    const kwota = Math.round((k.poziom === 1 ? los(800, 2500) : k.poziom === 2 ? los(250, 700) : los(80, 220)) * 1000 / 1000) * 1000;
    p.naming = { firma, kwota, sezon: s.sezon }; k.kasa += kwota;
    out.push(`🏟 Umowa na nazwę stadionu: przez 3 sezony obiekt nazywa się „${firma} ${wybierz(FIRMY_NAMING)}” — ${zl(kwota)} za pierwszy sezon (kolejne raty przy starcie sezonu).`);
  } else if (r === 0 && p.naming && p.naming.sezon < s.sezon && p.naming.sezon >= s.sezon - 2) { k.kasa += p.naming.kwota; out.push(`🏟 Rata za nazwę stadionu od „${p.naming.firma}”: ${zl(p.naming.kwota)}.`); }
  return out;
}

// ——— Partia 3: finanse i formalności (lista 2: 117–135) ———
type Pamiec3 = { sprzet?: number; oc?: number; gala?: number; mecz?: number; licFin?: number; komornik?: number; bo?: { sezon: number; kwota: number }; sedz?: number };
const pam3 = (s: StanGry): Pamiec3 => ((s as unknown as { _lista2c?: Pamiec3 })._lista2c ??= {});
const DUZE_KLUBY = ["Lech Poznań", "Legia Warszawa", "Raków Częstochowa", "Jagiellonia Białystok", "Pogoń Szczecin", "Górnik Zabrze", "Wisła Kraków", "Śląsk Wrocław"];

export function tydzienListy2c(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam3(s); const z = zpnGracza(s); const pol = polowaLigi(s, undefined, n);
  const kadra: Zawodnik[] = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const liga = s.ligi.find((l) => l.kluby.includes(k.id));
  const wynik = liga?.wyniki[r]?.find((w) => w.dom === k.id || w.gosc === k.id);
  const dlug = -k.kasa;

  // #129 Sprzęt sportowy co sezon: piłki, stroje, znaczniki, siatki — koszt rośnie ze szczeblem.
  if (r === 0 && p.sprzet !== s.sezon) { p.sprzet = s.sezon; const kw = [0, 90000, 45000, 22000, 9000, 5000, 3200, 2200, 1500, 1100][Math.min(9, k.poziom)] ?? 1100; k.kasa -= kw; ksieguj(s, k.id, -kw, "obiekt"); out.push(`⚽ Sprzęt na sezon (piłki meczowe i treningowe, komplety strojów, siatki, apteczka): ${zl(kw)}.`); }
  // #135 Ubezpieczenie OC organizatora imprezy (wymóg przy zgłoszeniu meczów).
  if (r === 0 && p.oc !== s.sezon) { p.oc = s.sezon; const kw = Math.max(300, Math.round(k.pojemnosc * (k.poziom <= 3 ? 1.2 : 0.6) / 10) * 10); k.kasa -= kw; ksieguj(s, k.id, -kw, "administracja"); out.push(`📑 Polisa OC organizatora imprez sportowych na sezon (stadion na ${odm(k.pojemnosc, "miejsce", "miejsca", "miejsc")}): ${zl(kw)}.`); }
  // #130 Ryczałty sędziowskie na szczeblu centralnym rozlicza PZPN (w rozgrywkach wojewódzkich — gospodarz).
  if (r === 0 && k.poziom <= 3 && p.sedz !== s.sezon) { p.sedz = s.sezon; out.push(`🧑‍⚖️ Na szczeblu centralnym ryczałty i delegacje sędziów rozlicza PZPN — klub nie płaci ekwiwalentu za mecz u siebie.`); }
  // #124 Sparing z dużym klubem w okresie przygotowawczym: wpływy z biletów i promocja.
  if ((r === 0 || r === pol) && k.poziom >= 4 && k.poziom <= 6 && p.mecz !== s.sezon && szansa(0.15)) {
    p.mecz = s.sezon; const rywal = wybierz(DUZE_KLUBY.filter((x) => x !== k.nazwa)); const kw = Math.round(los(3000, k.poziom === 4 ? 20000 : 9000) / 100) * 100; k.kasa += kw; ksieguj(s, k.id, kw, "bilety");
    s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 2);
    out.push(`🤝 Sparing ${zKlubem(rywal)} w ramach obozu przygotowawczego rywala — komplet na trybunach, wpływy z biletów i bufetu: ${zl(kw)}.`);
  }
  // #128 Zwrot kosztów dojazdu zawodnikom-amatorom (mecze wyjazdowe i treningi).
  if (wynik && wynik.gosc === k.id && k.poziom >= 6) { const kw = Math.min(kadra.length, 16) * (k.poziom >= 8 ? 15 : 25); k.kasa -= kw; ksieguj(s, k.id, -kw, "wyjazdy"); if (r % 6 === 2) out.push(`⛽ Zwrot kosztów dojazdu dla zawodników (wyjazd, auta prywatne): ${zl(kw)} — w klasach amatorskich to zamiast pensji.`); }
  // #117 Licencja / zgłoszenie: zaświadczenia o niezaleganiu z ZUS i US (szczebel centralny i IV liga).
  if (r === pol && k.poziom <= 4 && p.licFin !== s.sezon) {
    p.licFin = s.sezon;
    if (k.kasa < 0) { s.zarzad = Math.max(0, s.zarzad - 4); out.push(`🏛 Procedura licencyjna: brak zaświadczeń o niezaleganiu z ZUS i US (zadłużenie ${zl(dlug)}). Licencja na kolejny sezon tylko z nadzorem finansowym — trzeba spłacić zaległości.`); }
    else out.push(`🏛 Procedura licencyjna: zaświadczenia o niezaleganiu z ZUS i US złożone — kryteria finansowe licencji spełnione.`);
  }
  // #118 Komornik na koncie przy długach: koszty egzekucji (raz w sezonie).
  if (dlug > Math.max(15000, (k.poziom <= 3 ? 400000 : k.poziom <= 5 ? 60000 : 15000)) && p.komornik !== s.sezon && szansa(0.25)) {
    p.komornik = s.sezon; const kw = Math.round(dlug * 0.05 / 100) * 100; k.kasa -= kw; ksieguj(s, k.id, -kw, "kary"); s.zarzad = Math.max(0, s.zarzad - 5);
    out.push(`⚖️ Komornik zajął rachunek klubu na wniosek wierzyciela (zadłużenie ${zl(dlug)}). Koszty egzekucji: ${zl(kw)}. Pensje i faktury idą teraz przez komornika.`);
  }
  // #123 Budżet obywatelski gminy: projekt „Nowa szatnia/oświetlenie boiska” — głosowanie mieszkańców.
  if (r === pol - 2 && k.poziom >= 5 && (!p.bo || p.bo.sezon < s.sezon - 1) && szansa(0.4)) { p.bo = { sezon: s.sezon, kwota: 0 }; out.push(`🗳 Klub zgłosił do budżetu obywatelskiego gminy projekt „Modernizacja szatni i oświetlenia boiska”. Głosowanie mieszkańców po przerwie zimowej.`); }
  if (r === pol + 2 && p.bo?.sezon === s.sezon && !p.bo.kwota) {
    const wygral = szansa(0.15 + (s.zaufanieKibicow ?? 60) / 400);
    if (wygral) { const kw = Math.round(los(15000, 45000) / 1000) * 1000; p.bo.kwota = kw; dotacjaInwestycyjna(s, k.id, kw); out.push(`🎉 Projekt klubu wygrał w budżecie obywatelskim — gmina wydaje ${zl(kw)} na modernizację szatni i oświetlenia boiska (prace zlecone przez urząd, pieniądze nie przechodzą przez kasę klubu).`); }
    else { p.bo.kwota = -1; out.push(`🗳 Projekt klubu w budżecie obywatelskim przegrał minimalnie z placem zabaw. Za rok kolejna próba.`); }
  }
  // #134 Gala sponsorów na koniec sezonu — podziękowania, przedłużenie umów.
  if (r === n - 1 && p.gala !== s.sezon && k.poziom <= 6) { p.gala = s.sezon; const kw = k.poziom <= 3 ? 25000 : 2500; k.kasa -= kw; ksieguj(s, k.id, -kw, "sponsorzy"); s.zarzad = Math.min(100, s.zarzad + 2); out.push(`🥂 Gala sponsorów na zakończenie sezonu (${zl(kw)}) — partnerzy dostali podziękowania i zdjęcie z drużyną; łatwiej o przedłużenie umów.`); }
  // #133 Nieuregulowane opłaty związkowe: ostrzeżenie Wydziału Gier przed zawieszeniem.
  if (r === pol + 1 && k.kasa < -5000 && k.poziom >= 4) out.push(`📮 Wydział Gier ${z.skrot}: wezwanie do uregulowania opłat związkowych w 14 dni — inaczej drużyna może zostać zawieszona w rozgrywkach.`);
  return out;
}

// ——— Partia 4: kadra i rozwój (lista 2: 136–160) ———
type Pamiec4 = { bracia?: number; ojciec?: number; seria?: number; konflikt?: number; dieta?: number; zima?: number; przyg?: number };
const pam4 = (s: StanGry): Pamiec4 => ((s as unknown as { _lista2d?: Pamiec4 })._lista2d ??= {});

export function tydzienListy2d(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam4(s); const pol = polowaLigi(s, undefined, n);
  const kadra: Zawodnik[] = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const typ = typMojej(s); const amator = k.poziom >= 6;

  // #145/#146 Bracia albo ojciec i syn w jednej drużynie (to samo nazwisko, Polacy).
  if (r === 1 && p.bracia !== s.sezon) {
    p.bracia = s.sezon;
    const wg = new Map<string, Zawodnik[]>();
    for (const x of kadra) if (!x.kraj) wg.set(x.nazwisko, [...(wg.get(x.nazwisko) ?? []), x]);
    for (const [, l] of wg) {
      if (l.length < 2) continue;
      const [a, b] = l.sort((x, y) => y.wiek - x.wiek);
      for (const x of l) x.morale = Math.min(100, x.morale + 3);
      if (a.wiek - b.wiek >= 18 && (typ === "B" || typ === "C" || typ === "A")) out.push(`👨‍👦 ${a.imie} i ${b.imie} ${a.nazwisko} — ojciec (${a.wiek} l.) i syn (${b.wiek} l.) w jednej drużynie. W szatni żarty, na boisku ojciec ustawia syna.`);
      else if (a.wiek - b.wiek <= 8) out.push(`👬 W kadrze grają ${a.imie} i ${b.imie} ${a.nazwisko} — rodzinna więź, rozumieją się bez słów.`);
      break;
    }
  }
  // #142 Zmęczenie psychiczne po serii porażek.
  if ((k.seria ?? 0) <= -4 && p.seria !== s.kolejka - ((k.seria ?? 0) + 4)) {
    p.seria = s.kolejka - ((k.seria ?? 0) + 4);
    for (const x of kadra) x.morale = Math.max(0, x.morale - 3);
    out.push(`😞 Seria ${-(k.seria ?? 0)} porażek ciąży drużynie — zawodnicy grają spięci, brakuje pewności w prostych zagraniach. Przydałaby się rozmowa z zespołem.`);
  }
  // #143 Konflikt w szatni między liderami.
  if (r > 2 && p.konflikt !== s.sezon && szansa(0.012)) {
    const lid = kadra.filter((x) => x.wiek >= 26).sort((a, b) => b.umiej - a.umiej).slice(0, 4);
    if (lid.length >= 2) { p.konflikt = s.sezon; const [a, b] = tasujDwa(lid); a.morale = Math.max(0, a.morale - 8); b.morale = Math.max(0, b.morale - 8);
      out.push(`💢 Konflikt w szatni: ${imieINazwisko(a)} i ${imieINazwisko(b)} pokłócili się po treningu o rolę w drużynie. Atmosfera siada — warto porozmawiać z oboma.`); }
  }
  // #139 Kontuzje przeciążeniowe w okresie przygotowawczym (pierwsza kolejka po przerwie).
  if ((r === 0 || r === pol) && p.przyg !== s.kolejka && szansa(0.5)) {
    p.przyg = s.kolejka; const x = wybierz(kadra.filter((y) => y.kontuzja === 0));
    if (x) { x.kontuzja = losInt(1, 2); out.push(`🦵 ${imieINazwisko(x)} naciągnął mięsień dwugłowy po mocnym okresie przygotowawczym — pauza ${x.kontuzja} ${x.kontuzja === 1 ? "kolejka" : "kolejki"}.`); }
  }
  // #159 Nadwaga po przerwie zimowej u amatorów.
  if (r === pol && amator && p.zima !== s.sezon) {
    p.zima = s.sezon; const ciezcy = kadra.filter(() => szansa(0.25));
    for (const x of ciezcy) { x.kondycja = Math.max(0, x.kondycja - 8); x.forma = Math.max(-5, x.forma - 1); }
    if (ciezcy.length) out.push(`🍖 Po świętach i przerwie zimowej ${ciezcy.length} zawodników wróciło z kilkoma kilogramami za dużo — kondycja i forma spadły.`);
  }
  // #160 Dietetyk i plan żywieniowy od II ligi.
  if (k.poziom <= 3) {
    if (r === 0 && p.dieta !== s.sezon) { p.dieta = s.sezon; const kw = k.poziom === 1 ? 40000 : 18000; k.kasa -= kw; out.push(`🥗 Dietetyk sportowy i plany żywieniowe na sezon: ${zl(kw)} — szybsza regeneracja między meczami.`); }
    if (p.dieta === s.sezon) for (const x of kadra) x.kondycja = Math.min(100, x.kondycja + 1);
  }
  return out;
}
function tasujDwa<T>(l: T[]): [T, T] { const a = Math.floor(Math.random() * l.length); let b = Math.floor(Math.random() * (l.length - 1)); if (b >= a) b++; return [l[a], l[b]]; }

/** #148/#179 Nieobecności zawodowe przed kolejką: dyżury policjantów i strażaków, sesja studentów AZS. */
export function nieobecnosciListy2(s: StanGry, n: number): void {
  const k = s.kluby[s.mojKlub]; if (!k || k.poziom < 6) return;
  const r = s.kolejka; const pol = polowaLigi(s, undefined, n);
  const wolni = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && !s.niedostepni[x.id] && x.wiek >= 22);
  if (wolni.length > 14 && szansa(0.05)) s.niedostepni[wybierz(wolni).id] = wybierz(["dyżur w komendzie policji", "służba w straży pożarnej (dyżur 24 h)", "zmiana w szpitalu — ratownik medyczny"]);
  if (/^AZS\b/.test(k.nazwa) && (r === pol + 1 || r === n - 2)) { const st = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && x.wiek <= 25 && !s.niedostepni[x.id]); for (const x of st.slice(0, 2)) s.niedostepni[x.id] = "sesja egzaminacyjna na uczelni"; }
}

// ——— Partia 5: region i 10 województw (lista 2: 176–190) ———
type Pamiec5 = { swieto?: number; zaklad?: number; mniejszosc?: number };
const pam5 = (s: StanGry): Pamiec5 => ((s as unknown as { _lista2e?: Pamiec5 })._lista2e ??= {});

export function tydzienListy2e(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam5(s); const z = zpnGracza(s); const pol = polowaLigi(s, undefined, n);
  const kadra: Zawodnik[] = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const liga = s.ligi.find((l) => l.kluby.includes(k.id));
  const wynik = liga?.wyniki[r]?.find((w) => w.dom === k.id || w.gosc === k.id);
  const uSiebie = !!wynik && wynik.dom === k.id;

  // #184 Regionalne święta: Barbórka (Śląsk), Kaziuki (Podlasie), Jarmark Dominikański (Pomorze), Dni Morza (Zach.-Pom.).
  const SWIETA: Partial<Record<string, [number, string]>> = {
    SLA: [pol - 1, `⛏ Barbórka — górnicza orkiestra przed meczem, kibice w mundurach galowych. Krupnioki i żur w bufecie schodzą na pniu.`],
    POD: [pol + 1, `🧺 Kaziuki — jarmark z palmami wileńskimi i sękaczem w mieście. Część kibiców przyszła na mecz prosto z jarmarku.`],
    POM: [1, `🎪 Jarmark Dominikański — tłum turystów w regionie, a na meczu kilku gości z koszulkami z Gdańska.`],
    ZZPN: [n - 2, `⚓ Dni Morza — festyn w mieście, mecz wpisany w program imprezy; bufet ma rekordowy utarg.`],
    MZPN: [pol - 2, `🎄 Jarmark bożonarodzeniowy na Rynku — drużyna rozdawała kibicom kalendarze klubowe na nowy rok.`],
    DOL: [3, `🍷 Winobranie w regionie — lokalna winnica dorzuciła nagrody dla zawodnika meczu.`],
    OPO: [2, `🎶 Festiwal w Opolu — w mieście tłoczno, na trybunach kilku kibiców z całej Polski.`],
    LUB: [3, `🍇 Winobranie w Zielonej Górze — korowód Bachusa w mieście; mecz na tle festynu.`],
    KP: [n - 3, `🥖 Święto chleba i dożynki w gminie — drużyna wystąpiła w korowodzie dożynkowym.`],
    WM: [n - 1, `⛵ Sezon żeglarski na Mazurach — w mieście tłum turystów, część zajrzała na mecz.`],
  };
  const sw = SWIETA[z.kod];
  if (sw && r === sw[0] && p.swieto !== s.sezon && uSiebie) { p.swieto = s.sezon; k.kasa += Math.round(los(400, 2500) / 50) * 50; out.push(sw[1]); }

  // #186 Wybrzeże: silny wiatr od morza — długie podania lecą w aut, gra po ziemi.
  if (wynik && (z.kod === "POM" || z.kod === "ZZPN") && szansa(0.1)) out.push(`🌬 Silny wiatr od morza — długie piłki uciekały za linię, drużyny grały krótko po ziemi.`);
  // #185 Góry: wcześniejsza zima na Podhalu i w Sudetach.
  if (wynik && (r === pol - 1 || r === pol) && (z.kod === "MZPN" || z.kod === "DOL") && szansa(0.25)) out.push(`🏔 W górach już zima — rano przymrozek, twarda murawa i oddech jak para. Kibice w czapkach i szalikach.`);
  // #188 Daleki wyjazd w dużym województwie: zmęczenie po podróży.
  if (wynik && !uSiebie && (z.kod === "WM" || z.kod === "POD" || z.kod === "ZZPN") && k.poziom >= 4 && szansa(0.3)) {
    for (const x of kadra) x.kondycja = Math.max(0, x.kondycja - 2);
    out.push(`🚌 Trzy godziny autokarem w jedną stronę przez pół województwa — zawodnicy wysiedli zesztywniali.`);
  }
  // #177 Kluby zakładowe (górnicze, hutnicze, kolejowe) — wsparcie dawnego zakładu.
  if (r === 0 && p.zaklad !== s.sezon && /^(Górnik|Hutnik|Kolejarz|Stal|Włókniarz|Energetyk|Chemik)\b/.test(k.nazwa)) {
    p.zaklad = s.sezon; const kw = Math.round((k.poziom <= 3 ? los(40, 120) : los(3, 15)) * 1000);
    k.kasa += kw; out.push(`🏭 Tradycje zakładowe: firma, która wyrosła z dawnego zakładu patronackiego, dorzuca klubowi ${zl(kw)} — „bo to nasz klub od pokoleń”.`);
  }
  // #180/#181 Mniejszości narodowe: Opolszczyzna (niemiecka), Sejneńszczyzna (litewska) — dwujęzyczne tablice.
  if (r === 2 && p.mniejszosc !== s.sezon && (z.kod === "OPO" || z.kod === "POD") && szansa(0.5)) {
    p.mniejszosc = s.sezon;
    out.push(z.kod === "OPO" ? `🪧 Na wyjeździe dwujęzyczne tablice z nazwą miejscowości (polska i niemiecka) — na Opolszczyźnie to codzienność gmin z mniejszością niemiecką.` : `🪧 Mecz w okolicach Sejn — dwujęzyczne tablice (polska i litewska nazwa), w bufecie kibice rozmawiają po litewsku.`);
  }
  return out;
}

// ——— Partia 6: sztab i trener (lista 2: 161–175) ———
type Pamiec6 = { doszk?: number; fizjo?: number; psych?: number; cert?: number; konfl?: number; selek?: number };
const pam6 = (s: StanGry): Pamiec6 => ((s as unknown as { _lista2f?: Pamiec6 })._lista2f ??= {});
const GWIAZDKI = ["brązowa", "srebrna", "złota", "platynowa"];

export function tydzienListy2f(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam6(s); const z = zpnGracza(s); const pol = polowaLigi(s, undefined, n);
  const kadra: Zawodnik[] = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const lic = s.trenerLicencja;

  // #163/#164 Ważność licencji trenerskiej: obowiązkowe doszkolenie (konferencja szkoleniowa ZPN/PZPN) co sezon.
  if (r === pol - 1 && lic && p.doszk !== s.sezon) {
    p.doszk = s.sezon; const kw = lic === "PRO" ? 1500 : lic === "A" ? 600 : 300; k.kasa -= kw;
    out.push(`🎓 Konferencja doszkoleniowa trenerów ${lic === "PRO" || lic === "A" ? "PZPN" : z.skrot} (punkty do przedłużenia licencji UEFA ${lic}): ${zl(kw)}. Bez doszkolenia licencja traci ważność.`);
  }
  // #166 Fizjoterapeuta z prawem wykonywania zawodu — wymóg licencyjny szczebla centralnego.
  if (r === 1 && k.poziom <= 3 && !k.sztab?.fizjo && p.fizjo !== s.sezon) { p.fizjo = s.sezon; s.zarzad = Math.max(0, s.zarzad - 2); out.push(`🩹 Komisja licencyjna: brak fizjoterapeuty z prawem wykonywania zawodu w sztabie — wymóg licencyjny. Zatrudnij fizjoterapeutę (Sztab).`); }
  // #167 Psycholog sportowy w klubach centralnych — łagodzi skutki serii porażek.
  if (k.poziom <= 2) {
    if (r === 0 && p.psych !== s.sezon) { p.psych = s.sezon; const kw = k.poziom === 1 ? 30000 : 15000; k.kasa -= kw; out.push(`🧠 Psycholog sportowy na sezon (konsultacje indywidualne i drużynowe): ${zl(kw)}.`); }
    if (p.psych === s.sezon && (k.seria ?? 0) <= -2) for (const x of kadra) x.morale = Math.min(100, x.morale + 1);
  }
  // #169 Certyfikacja szkółek PZPN (gwiazdki) — wg poziomu akademii; od złotej dofinansowanie PZPN.
  if (r === 2 && (k.akademia ?? 0) >= 2 && p.cert !== s.sezon) {
    p.cert = s.sezon; const g = Math.min(3, Math.max(0, (k.akademia ?? 2) - 2));
    const dot = g >= 2 ? (g === 3 ? 60000 : 25000) : 0; k.kasa += dot;
    out.push(`⭐ Certyfikacja PZPN dla szkółek: akademia otrzymała ${GWIAZDKI[g]} gwiazdkę${dot ? ` — dofinansowanie programu szkolenia ${zl(dot)}` : ""}.`);
  }
  // #172 Konflikt trenera z asystentem — asystent odchodzi (rzadko).
  if (r > 3 && k.sztab?.asystent && p.konfl !== s.sezon && (k.seria ?? 0) <= -3 && szansa(0.15)) {
    p.konfl = s.sezon; const a = k.sztab.asystent; delete k.sztab.asystent;
    out.push(`🚪 Po serii porażek doszło do spięcia na odprawie — asystent ${imieINazwisko(a)} złożył rezygnację. Etat asystenta jest wolny (Sztab).`);
  }
  // #175 Trener-selekcjoner kadry wojewódzkiej (dodatkowa rola dla trenera z licencją UEFA A lub wyższą).
  if (r === 4 && (lic === "A" || lic === "PRO") && k.poziom >= 4 && p.selek !== s.sezon && szansa(0.2)) {
    p.selek = s.sezon; s.zarzad = Math.min(100, s.zarzad + 2); k.kasa += 2000;
    out.push(`🏅 ${z.skrot} powierzył Ci prowadzenie kadry wojewódzkiej U-15 na turniejach Pucharu Kadr (dodatkowa rola, ryczałt ${zl(2000)}). Zarząd dumny, a Ty masz wgląd w najlepsze talenty regionu.`);
  }
  return out;
}

// ——— Partia 7: kariera i interfejs (lista 2: 191–193) ———
type Pamiec7 = { kasaStart?: number; sezonStart?: number; polowa?: number; raport?: number };
const pam7 = (s: StanGry): Pamiec7 => ((s as unknown as { _lista2g?: Pamiec7 })._lista2g ??= {});

/** #191/R044 Okna FIFA: czy PRZED kolejką `r` (0-based) wypada przerwa reprezentacyjna — wg dat terminarza Ekstraklasy
 *  (kalendarz FIFA 2026–2030: wrzesień/październik, listopad, marzec). Zwraca nazwę okna albo null. */
export function oknoFifa(r: number, n: number, sezon = 2026): string | null {
  const kal = kalendarzSzczebla("Ekstraklasa", 1);
  if (r <= 0 || r >= n || r === kolejekJesieni(sezon, n, kal)) return null;
  const a = dateKolejki(sezon, n, r - 1, kal), b = dateKolejki(sezon, n, r, kal);
  if (b.getTime() - a.getTime() <= 8 * 86400000) return null;
  const m = b.getMonth();
  return m === 9 ? "wrzesień/październik" : m === 10 || m === 11 ? "listopad" : m === 2 || m === 3 ? "marzec" : "przerwa reprezentacyjna";
}

export function tydzienListy2g(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam7(s); const pol = polowaLigi(s, undefined, n);
  const liga = s.ligi.find((l) => l.kluby.includes(k.id)); if (!liga) return out;
  if (p.sezonStart !== s.sezon) { p.sezonStart = s.sezon; p.kasaStart = k.kasa; }
  const tab = tabelaLigi(s, liga); const poz = tab.findIndex((w) => w.klubId === k.id) + 1; const w = tab[poz - 1];
  const cel = s.cel ?? "Utrzymanie";
  const ocena = () => {
    const strefa = Math.max(1, tab.length - 3);
    if (/Awans|puchary/i.test(cel)) return poz <= 2 ? 2 : poz <= 4 ? 1 : poz <= tab.length / 2 ? 0 : -1;
    if (/Górna/i.test(cel)) return poz <= 3 ? 2 : poz <= tab.length / 2 ? 1 : poz < strefa ? 0 : -1;
    const px = progCeluMiejsca(cel); // najniższa klasa: „Miejsce w pierwszej ósemce”
    if (px) return poz <= pol ? 2 : poz <= px ? 1 : poz <= px + 2 ? 0 : -1;
    return poz <= tab.length / 2 ? 2 : poz < strefa ? 1 : poz === strefa ? 0 : -1;
  };

  // #191 Okna FIFA: przerwa reprezentacyjna w ligach centralnych (Ekstraklasa, I liga); niżej gra się normalnie.
  const okno = oknoFifa(r + 1, n, s.sezon);
  if (okno && k.poziom === 1) // R044: przerwa w terminarzu Ekstraklasy (daty kolejek z oknami FIFA) out.push(`🌍 Przed nami okno FIFA (${okno}) — przerwa reprezentacyjna w ${k.poziom === 1 ? "Ekstraklasie" : "I lidze"}. Powołani zawodnicy jadą na zgrupowania kadr; klub ma obowiązek ich zwolnić.`);

  // #193 Ocena pracy trenera przez zarząd po rundzie jesiennej.
  if (r === pol - 1 && p.polowa !== s.sezon && w) {
    p.polowa = s.sezon; const o = ocena();
    s.zarzad = Math.max(0, Math.min(100, s.zarzad + [-6, -2, 3, 6][o + 1]));
    const werdykt = ["jest daleko od celu — zarząd oczekuje szybkiej poprawy wiosną, inaczej rozważy zmianę trenera", "jest poniżej oczekiwań — wiosną potrzeba więcej punktów", "jest zgodny z planem — zarząd jest zadowolony", "przerasta oczekiwania — zarząd jest zachwycony"][o + 1];
    out.push(`🏛 Ocena półroczna zarządu: po rundzie jesiennej ${poz}. miejsce (${w.pkt} pkt, ${w.w}-${w.r}-${w.p}). Cel sezonu: „${cel}” — wynik ${werdykt}.`);
  }

  // #192 Raport sezonu dla zarządu: wynik sportowy, finanse, akademia, kibice.
  if (r === n - 1 && p.raport !== s.sezon && w) {
    // audyt r8: raport zgodny z rozliczeniem celu po sezonie (sezon.ts): „Górna połowa” poza połową = niezrealizowany (było „na granicy”),
    // w najniższej klasie nie ma spadku — utrzymanie zawsze zrealizowane (było „niezrealizowany” i chwilę później „✅ zrealizowany”)
    p.raport = s.sezon;
    const najnizsza = k.poziom >= s.ligi.length;
    const o = /puchary/i.test(cel) ? (poz <= 4 ? 2 : -1) : /Awans/i.test(cel) ? (poz === 1 ? 2 : poz <= 2 ? 0 : -1)
      : /Górna/i.test(cel) ? (poz <= 3 ? 2 : poz <= Math.ceil(tab.length / 2) ? 1 : -1)
      : najnizsza ? 2 : ocena();
    const bilans = k.kasa - (p.kasaStart ?? k.kasa);
    const mlodzi = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && x.wiek <= 21).length;
    out.push(`📊 Raport sezonu dla zarządu: ${poz}. miejsce — ${liga.nazwa} (${w.pkt} pkt, bramki ${w.bz}:${w.bs}). Cel „${cel}”: ${o >= 1 ? "zrealizowany" : o === 0 ? "na granicy" : "niezrealizowany"}. Finanse: ${bilans >= 0 ? "+" : "−"}${zl(Math.abs(bilans))} w sezonie, stan konta ${k.kasa < 0 ? "−" + zl(-k.kasa) : zl(k.kasa)}. W kadrze ${odm(mlodzi, "zawodnik", "zawodników", "zawodników")} do 21 lat. Zaufanie kibiców: ${Math.round(s.zaufanieKibicow ?? 60)}/100.`);
  }
  return out;
}

// ——— Partia 8: kibice (lista 2: 92–105) — bez przypisywania incydentów konkretnym grupom ———
type Pamiec8 = { zgoda?: number; turniej?: number; jubileusz?: number; karnetUlga?: number; dymisja?: number; strefa?: number };
const pam8 = (s: StanGry): Pamiec8 => ((s as unknown as { _lista2h?: Pamiec8 })._lista2h ??= {});

export function tydzienListy2h(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam8(s); const pol = polowaLigi(s, undefined, n);
  const liga = s.ligi.find((l) => l.kluby.includes(k.id));
  const wynik = liga?.wyniki[r]?.find((w) => w.dom === k.id || w.gosc === k.id);
  const uSiebie = !!wynik && wynik.dom === k.id;
  const rywal = wynik ? s.kluby[uSiebie ? wynik.gosc : wynik.dom] : undefined;

  // #97/#103 Zgoda kibicowska (potwierdzona w źródłach): przyjaciele przyjeżdżają na mecz u siebie, wspólny doping.
  const zgody = RELACJE_KIBICOW.filter((x) => (x.typ === "zgoda" || x.typ === "uklad") && (x.a === k.nazwa || x.b === k.nazwa));
  if (uSiebie && zgody.length && p.zgoda !== s.sezon && r > 2 && szansa(0.15)) {
    p.zgoda = s.sezon; const z = wybierz(zgody); const przyj = z.a === k.nazwa ? z.b : z.a;
    s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 1);
    out.push(`🤝 Na mecz przyjechała grupa kibiców ${dopKlubu(przyj)} (zgoda kibicowska) — wspólny doping i wymiana szalików w przerwie.`);
  }
  // #93 Strefa kibica przy wyjazdowych derbach: telebim przy stadionie / w klubowej świetlicy.
  if (wynik && !uSiebie && rywal && rywal.miasto !== k.miasto && jestDerbyLok(s, k.id, rywal.id) && p.strefa !== s.kolejka) {
    p.strefa = s.kolejka; out.push(`📺 Na wyjazdowe derby ${zKlubem(rywal.nazwa)} nie wszyscy dostali bilety — klub zorganizował strefę kibica z telebimem przy swoim stadionie.`);
  }
  // #92 Kibice z zakazem stadionowym oglądający mecz zza płotu (koloryt, bez wskazywania osób ani grup).
  if (uSiebie && (k.sankcje?.zakazyStadionowe ?? 0) > 0 && szansa(0.2)) out.push(`👀 Za płotem przy ulicy stało kilku kibiców z zakazami stadionowymi — oglądali mecz przez siatkę, zgodnie z przepisami poza terenem imprezy.`);
  // #98 Zimowy turniej kibiców (liga ekip, hala) — integracja środowiska.
  if (r === pol && p.turniej !== s.sezon && k.poziom <= 6 && szansa(0.5)) { p.turniej = s.sezon; s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 1); out.push(`🏟 Zimowy turniej kibiców w hali — kibice w barwach klubu grają mecze z ekipami z regionu; drużyna wręczała puchary.`); }
  // #99 Jubileusz klubu (okrągła rocznica założenia) — spotkanie dawnych zawodników i kibiców-seniorów.
  if (r === 3 && k.zalozony && (s.sezon - k.zalozony) % 25 === 0 && p.jubileusz !== s.sezon) { p.jubileusz = s.sezon; const lat = s.sezon - k.zalozony; k.kasa += 3000; s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 3); out.push(`🎂 ${lat}-lecie klubu (zał. ${k.zalozony}) — przed meczem spotkanie byłych zawodników i najstarszych kibiców, okolicznościowe szaliki rozeszły się w godzinę.`); }
  // #101 Karnety ze zniżką dla członków stowarzyszenia kibiców.
  if (r === 0 && p.karnetUlga !== s.sezon && (s.karnety ?? 0) > 0) { p.karnetUlga = s.sezon; out.push(`🎫 Członkowie stowarzyszenia kibiców kupili karnety ze zniżką 20% — więcej karnetów, pewniejsza frekwencja.`); s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 1); }
  // #105 Konflikt kibiców z zarządem po fatalnej serii („Zarząd do dymisji”) — presja na prezesa, nie na drużynę.
  if (uSiebie && (k.seria ?? 0) <= -5 && p.dymisja !== s.sezon) { p.dymisja = s.sezon; s.zarzad = Math.max(0, s.zarzad - 3); s.zaufanieKibicow = Math.max(0, (s.zaufanieKibicow ?? 60) - 3); out.push(`📢 Po kolejnej porażce na trybunie pojawił się transparent „Zarząd do dymisji” — kibice żądają spotkania z prezesem.`); }
  return out;
}
function jestDerbyLok(s: StanGry, a: string, b: string): boolean { const ka = s.kluby[a], kb = s.kluby[b]; return !!ka && !!kb && (RELACJE_KIBICOW.some((x) => x.typ === "kosa" && ((x.a === ka.nazwa && x.b === kb.nazwa) || (x.b === ka.nazwa && x.a === kb.nazwa)))); }

// ——— Partia 9: rozgrywki, boisko, kadra (lista 2: 13, 23, 64, 74, 81, 144, 147) ———
type Pamiec9 = { wycof?: { id: string; sezon: number; od: number; jesien: boolean }; spiker?: number; sparing?: number };
const pam9 = (s: StanGry): Pamiec9 => ((s as unknown as { _lista2i?: Pamiec9 })._lista2i ??= {});
const SASIAD: Partial<Record<string, [string, string]>> = {
  ...Object.fromEntries(WOJ_GEN.filter((w) => w.sasiadNazwa).map((w) => [w.kod, w.sasiadNazwa as [string, string]])), // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
  DOL: ["Czech", "czeskim"], OPO: ["Czech", "czeskim"], SLA: ["Czech", "czeskim"], MZPN: ["Słowacji", "słowackim"],
  LUB: ["Niemiec", "niemieckim"], ZZPN: ["Niemiec", "niemieckim"], POD: ["Litwy", "litewskim"], // WM: granica z obwodem królewieckim — sparingi z klubami rosyjskimi zawieszone (UEFA/FIFA od 2022)
};

/** Przed kolejką: #13 wypożyczony nie gra przeciw klubowi macierzystemu (standardowa klauzula umowy wypożyczenia). */
export function przedKolejkaListy2(s: StanGry): void {
  const k = s.kluby[s.mojKlub]; if (!k) return;
  const liga = s.ligi.find((l) => l.kluby.includes(k.id)); if (!liga) return;
  const para = liga.terminarz[s.kolejka]?.find(([a, b]) => a === k.id || b === k.id); if (!para) return;
  const rywal = para[0] === k.id ? para[1] : para[0];
  for (const id of k.zawodnicy) { const z = s.zawodnicy[id]; if (z?.macierzysty === rywal && !s.niedostepni[id]) s.niedostepni[id] = "wypożyczony — umowa zakazuje gry przeciw klubowi macierzystemu"; }
  // #144 student z innego miasta (trenuje tylko w weekendy) i #147 urlop tacierzyński — klasy amatorskie
  if (k.poziom >= 6) {
    const kand = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && !s.niedostepni[x.id]);
    if (szansa(0.03)) { const x = kand.find((y) => y.wiek >= 19 && y.wiek <= 24); if (x) s.niedostepni[x.id] = "kolokwium na uczelni w innym mieście"; }
    if (szansa(0.01)) { const x = kand.find((y) => y.wiek >= 26); if (x) s.niedostepni[x.id] = "urlop tacierzyński — urodził mu się syn"; }
  }
}

export function tydzienListy2i(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam9(s); const z = zpnGracza(s); const pol = polowaLigi(s, undefined, n);
  const liga = s.ligi.find((l) => l.kluby.includes(k.id)); if (!liga) return out;
  const wynik = liga.wyniki[r]?.find((w) => w.dom === k.id || w.gosc === k.id);
  const uSiebie = !!wynik && wynik.dom === k.id;
  const typ = typMojej(s);

  // #23 Wycofanie drużyny w trakcie sezonu (klasy A–C): wg regulaminów ZPN — w rundzie jesiennej wyniki są anulowane,
  // w rundzie wiosennej pozostałe mecze weryfikuje się jako walkowery 3:0 dla rywali.
  if (!p.wycof || p.wycof.sezon !== s.sezon) {
    if ((typ === "A" || typ === "B" || typ === "C") && (r === pol - 2 || r === pol + 3) && szansa(0.06)) {
      const kand = liga.kluby.filter((id) => id !== k.id && !s.kluby[id]?.rezerwaDla);
      const id = kand.length ? wybierz(kand) : undefined;
      if (id) {
        const jesien = r < pol; p.wycof = { id, sezon: s.sezon, od: r + 1, jesien };
        if (jesien) for (const kol of liga.wyniki) for (const w of kol) if (w.dom === id || w.gosc === id) { w.gd = 0; w.gg = 0; w.walkower = true; w.anulowany = true; }
        out.push(`📉 ${s.kluby[id].nazwa} ${czKlubu(s.kluby[id].nazwa, "wycofał", "wycofali")} się z rozgrywek (brak składu i pieniędzy). Wydział Gier ${z.skrot}: ${jesien ? "w rundzie jesiennej — wyniki z udziałem drużyny zostają anulowane, a drużyna spada w tabeli na ostatnie miejsce" : "w rundzie wiosennej — pozostałe mecze zostaną zweryfikowane jako walkowery 3:0 dla rywali"}.`);
      }
    }
  }
  if (p.wycof?.sezon === s.sezon && r >= p.wycof.od) {
    const id = p.wycof.id;
    for (const w of liga.wyniki[r] ?? []) if (w.dom === id || w.gosc === id) {
      if (p.wycof.jesien) { w.gd = 0; w.gg = 0; w.anulowany = true; }
      else { w.gd = w.dom === id ? 0 : 3; w.gg = w.dom === id ? 3 : 0; }
      w.walkower = true;
    }
  }

  // #64 Spiker i oprawa muzyczna na stadionie (od IV ligi w górę).
  if (r === 0 && k.poziom <= 5 && p.spiker !== s.sezon) { p.spiker = s.sezon; const kw = k.poziom <= 3 ? 12000 : 2500; k.kasa -= kw; out.push(`🎙 Spiker i nagłośnienie na sezon (zapowiedzi składów, muzyka po golach, hymn klubu): ${zl(kw)}.`); }
  // #74 Delegat meczowy — przeniesiony do przepisyPzpn/delegat.ts (audyt 9.12, poz. 6 i 13): szczebel centralny — delegat PZPN
  // na każdym meczu, koszty pokrywa PZPN; ZPN — delegat na meczu podwyższonego ryzyka, koszt po stronie gospodarza.
  // #81 Sparing z klubem zza granicy w okresie przygotowawczym (województwa przygraniczne).
  const sas = SASIAD[z.kod];
  if (sas && r === pol - 1 && p.sparing !== s.sezon && k.poziom >= 3 && k.poziom <= 7 && szansa(0.35)) { p.sparing = s.sezon; out.push(`🌐 W przerwie zimowej zaplanowano sparing z klubem z ${sas[0]} (po ${sas[1].replace(/im$/, "iej")} stronie granicy) — wymiana doświadczeń i inny styl gry.`); }
  return out;
}

// ——— Partia 10: finanse po sezonie i licencje (lista 2: 116, 126, 198) ———
type Pamiec10 = { poSez?: number; lic?: number[] };
const pam10 = (s: StanGry): Pamiec10 => ((s as unknown as { _lista2j?: Pamiec10 })._lista2j ??= {});

export function tydzienListy2j(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam10(s); const pol = polowaLigi(s, undefined, n);
  const kadra: Zawodnik[] = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const ost = s.historia?.[s.historia.length - 1];
  if (r === 0 && p.poSez !== s.sezon && ost && ost.sezon === s.sezon - 1) {
    p.poSez = s.sezon;
    // #116 Kara umowna / obniżka kwoty sponsorskiej po spadku (klauzula ligowa w umowie sponsorskiej).
    if (ost.wynik === "spadek" && !s.sponsoring) { const kw = Math.round((k.poziom <= 3 ? 150000 : k.poziom <= 5 ? 15000 : 2500) / 100) * 100; k.kasa -= kw; out.push(`📉 Klauzula ligowa w umowie sponsorskiej: po spadku sponsor główny obniża kwotę na sezon o ${zl(kw)}.`); }
    // #126 Premie za awans zapisane w kontraktach — wypłata po sezonie (zawodowcy i półprofesjonaliści).
    if (ost.wynik === "awans" || ost.wynik === "mistrz") {
      const upr = kadra.filter((x) => x.kontraktTyp !== "amator" && !x.zapisy); // 2.1.9: umowy z zapisami — premia za awans wg zapisu (kontrakty/zapisy.ts)
      const kw = upr.reduce((a, x) => a + Math.round(x.pensja * 3), 0);
      if (kw > 0) { k.kasa -= kw; for (const x of upr) x.morale = Math.min(100, x.morale + 4); out.push(`💰 Premie za awans zapisane w kontraktach (${upr.length} zawodników, równowartość 3 pensji): ${zl(kw)}.`); }
      else if (kadra.length) { const kw2 = Math.min(kadra.length, 20) * 150; k.kasa -= kw2; out.push(`🍺 Amatorzy nie mają premii w umowach — zarząd ufundował wyjazd integracyjny za awans (${zl(kw2)}).`); }
    }
  }
  // #198 Kalendarz licencyjny / zgłoszeniowy (szczebel centralny: licencja PZPN; niżej: zgłoszenie do rozgrywek ZPN).
  const terminy: [number, string][] = k.poziom <= 4
    ? [[pol + 1, "termin złożenia wniosku licencyjnego (Podręcznik Licencyjny PZPN) — dokumenty prawne, finansowe, infrastrukturalne i kadrowe"], [n - 4, "decyzje Komisji ds. Licencji Klubowych I instancji — ewentualne odwołanie w ciągu 7 dni"], [n - 1, "przegląd stadionu przed nowym sezonem (kryteria infrastrukturalne)"]]
    : [[n - 3, "zgłoszenie drużyny do rozgrywek na nowy sezon (Extranet) i opłata wpisowego"], [n - 1, "aktualne badania lekarskie zawodników na nowy sezon"]];
  for (const [rr, txt] of terminy) if (r === rr - 1 && !(p.lic ?? []).includes(s.sezon * 100 + rr)) { (p.lic ??= []).push(s.sezon * 100 + rr); out.push(`📅 Przypomnienie: za tydzień ${txt}.`); }
  return out;
}

// ——— Partia 11: kadra, boisko, infrastruktura, region (lista 2: 7, 52, 58, 78, 109–111, 150, 162, 168, 178, 187) ———
type Pamiec11 = { zaw?: { id: string; do: number }; zawSez?: number; hala?: number; orlik?: number; niedz?: number; dzierz?: number; dot?: number; orzecz?: number; gk?: number; mot?: number; lzs?: number; mazury?: number };
const pam11 = (s: StanGry): Pamiec11 => ((s as unknown as { _lista2k?: Pamiec11 })._lista2k ??= {});

/** Przed kolejką: #7 zawodnik zawieszony przez klub (regulamin wewnętrzny) nie gra. */
export function przedKolejkaListy2b(s: StanGry): void {
  const p = pam11(s);
  if (p.zaw && p.zaw.do > s.kolejka && s.zawodnicy[p.zaw.id]?.klubId === s.mojKlub) s.niedostepni[p.zaw.id] = "zawieszony przez klub (regulamin wewnętrzny drużyny)";
}

export function tydzienListy2k(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam11(s); const z = zpnGracza(s); const pol = polowaLigi(s, undefined, n);
  const kadra: Zawodnik[] = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const liga = s.ligi.find((l) => l.kluby.includes(k.id));
  const wynik = liga?.wyniki[r]?.find((w) => w.dom === k.id || w.gosc === k.id);
  const uSiebie = !!wynik && wynik.dom === k.id;
  const typ = typMojej(s);

  // #7 Zawieszenie zawodnika przez klub (niestawiennictwo, alkohol) — odwołanie przysługuje do Izby ds. Rozwiązywania Sporów.
  if (p.zawSez !== s.sezon && r > 2 && szansa(0.01)) {
    const x = kadra.filter((y) => y.morale < 35 && y.wiek >= 20).sort((a, b) => a.morale - b.morale)[0];
    if (x) { p.zawSez = s.sezon; const ile = losInt(1, 2); p.zaw = { id: x.id, do: s.kolejka + 1 + ile };
      out.push(`🚫 ${imieINazwisko(x)} nie stawił się na dwóch treningach bez usprawiedliwienia — zarząd zawiesił go w prawach zawodnika na ${ile} ${ile === 1 ? "mecz" : "mecze"}${x.kontraktTyp === "zawodowy" ? " (zawodnik może odwołać się do Izby ds. Rozwiązywania Sporów PZPN)" : ""}.`); }
  }
  // #150 Orzeczenie o niezdolności do gry — koniec kariery po ciężkim urazie (starszy zawodnik).
  if (p.orzecz !== s.sezon) {
    const x = kadra.find((y) => y.wiek >= 32 && y.kontuzja >= 12);
    if (x && szansa(0.3)) { p.orzecz = s.sezon; x.kontuzja = 99; (x as { koniecKariery?: boolean }).koniecKariery = true;
      out.push(`🩺 Lekarz orzecznik wydał ${imieINazwisko(x)} orzeczenie o niezdolności do gry po ciężkim urazie — zawodnik (${x.wiek} l.) kończy karierę po sezonie. Klub zaprosi go na pożegnanie przed meczem.`); }
  }
  // #52 Halowe turnieje juniorów ZPN zimą.
  if (r === pol && (k.akademia ?? 0) >= 1 && p.hala !== s.sezon) { p.hala = s.sezon; out.push(`🏐 Juniorzy grają w halowych turniejach ${z.skrot} podczas przerwy zimowej — ${wybierz(["awans do finału wojewódzkiego", "3. miejsce w turnieju", "porażka w półfinale po karnych"])}.`); }
  // #58 Zima: mecz ligowy przeniesiony na boisko ze sztuczną nawierzchnią (orlik/sztuczne boisko) za zgodą Wydziału Gier.
  if (uSiebie && (r === pol || r === pol + 1) && k.poziom >= 5 && k.murawa === "naturalna" && p.orlik !== s.sezon && szansa(0.4)) { p.orlik = s.sezon; out.push(`🧊 Murawa zamarznięta — za zgodą Wydziału Gier ${z.skrot} mecz przeniesiono na boisko ze sztuczną nawierzchnią obok stadionu.`); }
  // #78 Mecze w niedzielę o 11:00 w klasach B/C (kolizja z mszą i obiadem — mniej widzów).
  if (uSiebie && (typ === "B" || typ === "C") && p.niedz !== s.sezon && r > 1 && szansa(0.2)) { p.niedz = s.sezon; out.push(`⛪ Mecz w niedzielę o 11:00 — część kibiców poszła na sumę, przyszli głównie najwierniejsi.`); }
  // #109 Dzierżawa stadionu od gminy za symboliczną kwotę (kluby niższych lig zwykle nie są właścicielami obiektów).
  if (r === 0 && k.poziom >= 5 && p.dzierz !== s.sezon) { p.dzierz = s.sezon; out.push(`🏛 Gmina przedłużyła umowę użyczenia stadionu za symboliczną opłatę — w zamian klub dba o murawę i udostępnia boisko szkołom.`); }
  // #110/#111 Dofinansowanie infrastruktury: program ministerialny („Sportowa Polska”) albo LGD (fundusze unijne) — wkład własny gminy.
  if (r === pol + 2 && k.poziom >= 4 && p.dot !== s.sezon && szansa(0.2)) {
    p.dot = s.sezon; const kw = Math.round(los(20000, 80000) / 1000) * 1000; dotacjaInwestycyjna(s, k.id, kw); // dotacja celowa: wydana na obiekt, nie na bieżące koszty (równowaga gracz–AI)
    out.push(`🏗 ${k.poziom >= 7 ? "Lokalna Grupa Działania (fundusze unijne)" : "Program „Sportowa Polska”"} przyznał dofinansowanie modernizacji obiektu — ${zl(kw)} idzie na prace przy stadionie (reszta to wkład własny gminy); dotacja celowa, rozliczana fakturami.`);
  }
  // #162 Trener bramkarzy z licencją UEFA GK — wymóg licencyjny I ligi i Ekstraklasy.
  if (r === 1 && k.poziom <= 2 && !k.sztab?.bramkarzy && p.gk !== s.sezon) { p.gk = s.sezon; s.zarzad = Math.max(0, s.zarzad - 2); out.push(`🧤 Komisja licencyjna: brak trenera bramkarzy z licencją UEFA GK w sztabie — wymóg licencyjny ${k.poziom === 1 ? "Ekstraklasy" : "I ligi"}. Zatrudnij go w zakładce Sztab.`); }
  // #168 Trener przygotowania motorycznego z certyfikatem (kluby centralne).
  if (r === 1 && k.poziom <= 2 && !k.sztab?.kondycja && p.mot !== s.sezon) { p.mot = s.sezon; out.push(`🏋 Brak trenera przygotowania motorycznego w sztabie — kluby centralne zatrudniają certyfikowanych specjalistów (zakładka Sztab).`); }
  // #178 Zrzeszenie LZS: kluby ludowe grają w turniejach i pucharach LZS.
  if (r === pol - 1 && /\bLZS\b|Ludowy/.test(k.nazwa) && p.lzs !== s.sezon) { p.lzs = s.sezon; k.kasa += 800; out.push(`🌾 Zrzeszenie LZS zaprosiło drużynę na powiatowy turniej klubów ludowych — puchar, dyplom i ${zl(800)} dofinansowania na sprzęt.`); }
  // #187 Mazury: sezonowa frekwencja w małych miejscowościach (turyści latem).
  if (uSiebie && z.kod === "WM" && (r <= 1 || r >= n - 2) && p.mazury !== s.kolejka && szansa(0.4)) { p.mazury = s.kolejka; k.kasa += 300; out.push(`⛵ Na trybunach sporo turystów spędzających wakacje na Mazurach — bufet i sklepik zarobiły więcej niż zwykle.`); }
  return out;
}

// ——— Partia 12: kariera trenera i klubu (lista 2: 55, 119, 174) ———
type Pamiec12 = { zagr?: number; degr?: number; upadl?: number };
const pam12 = (s: StanGry): Pamiec12 => ((s as unknown as { _lista2l?: Pamiec12 })._lista2l ??= {});
const ZAGR_KLUBY = ["klub z czeskiej Fortuna Ligi", "klub ze słowackiej Niké Ligi", "klub z 2. Bundesligi", "klub z litewskiej A Lygi", "klub z cypryjskiej ekstraklasy"];

export function tydzienListy2m(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam12(s); const pol = polowaLigi(s, undefined, n);
  // #174 Zainteresowanie z zagranicy: trener z licencją UEFA Pro i sukcesami na szczeblu centralnym.
  const dorobek = (s.trenerKariera ?? []).reduce((a, w) => a + w.tytuly + w.awanse, 0);
  if (r === n - 2 && k.poziom <= 2 && s.trenerLicencja === "PRO" && dorobek >= 2 && p.zagr !== s.sezon && szansa(0.3)) {
    p.zagr = s.sezon; out.push(`🌍 Media: ${wybierz(ZAGR_KLUBY)} pyta o Twoją dostępność po sezonie. Agent twierdzi, że to poważna rozmowa — na razie skupiasz się na lidze (oferty z zagranicy nie są jeszcze obsługiwane w grze).`);
  }
  // #55 Dobrowolna degradacja: przy dużym długu w niższych ligach zarząd rozważa zgłoszenie drużyny do niższej klasy.
  if (r === n - 3 && k.poziom >= 5 && k.kasa < -Math.max(20000, k.zawodnicy.length * 2000) && p.degr !== s.sezon) {
    p.degr = s.sezon; out.push(`📉 Zarząd rozważa wycofanie drużyny z obecnej klasy i zgłoszenie jej do niższej (dobrowolna degradacja wg regulaminu ZPN) — długi przekraczają możliwości klubu. Spłać zaległości do końca sezonu, a sprawa ucichnie.`);
  }
  // #119 Groźba upadłości: długotrwałe, głębokie zadłużenie.
  if (r === pol && k.kasa < -Math.max(150000, k.zawodnicy.length * 10000) && p.upadl !== s.sezon) {
    p.upadl = s.sezon; s.zarzad = Math.max(0, s.zarzad - 6);
    out.push(`⚖️ Wierzyciele złożyli wniosek o ogłoszenie upadłości klubu. W polskich realiach kończy się to często założeniem nowego klubu-spadkobiercy od najniższej klasy — trzeba pilnie poprawić finanse (sprzedaż zawodników, sponsorzy, cięcie pensji).`);
  }
  return out;
}

// ——— Partia 13: boisko i dzień meczu (lista 2: 30, 40, 63, 76) ———
type Pamiec13 = { zast?: number; bilety?: number; pomoc?: number };
const pam13 = (s: StanGry): Pamiec13 => ((s as unknown as { _lista2n?: Pamiec13 })._lista2n ??= {});

export function tydzienListy2n(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam13(s); const z = zpnGracza(s);
  const liga = s.ligi.find((l) => l.kluby.includes(k.id));
  const wynik = liga?.wyniki[r]?.find((w) => w.dom === k.id || w.gosc === k.id);
  const uSiebie = !!wynik && wynik.dom === k.id;
  const rywal = wynik ? s.kluby[uSiebie ? wynik.gosc : wynik.dom] : undefined;
  // #30 Zmiana gospodarza / boisko zastępcze w czasie przebudowy stadionu (za zgodą Wydziału Gier)
  const budStad = (s.budowy ?? []).find((b) => b.cel.rodzaj === "stadion" && b.cel.wariant === 2);
  if (uSiebie && budStad && p.zast !== s.sezon) { p.zast = s.sezon; out.push(`🏗 Na czas budowy nowej trybuny Wydział Gier ${z.skrot} zgodził się na rozgrywanie meczów domowych na boisku zastępczym — mniej miejsc, ale bez walkowerów.`); }
  // #63 Kibice gości wpuszczeni bez biletów (brak sprzedaży imiennej) — kara dla organizatora
  if (uSiebie && k.poziom <= 4 && rywal && rywal.renoma > 0.5 && p.bilety !== s.sezon && szansa(0.04)) { p.bilety = s.sezon; const kw = k.poziom <= 2 ? 15000 : 4000; k.kasa -= kw; out.push(`🎫 Komisja Dyscyplinarna: część kibiców ${dopKlubu(rywal.nazwa)} weszła na stadion bez imiennych biletów — kara dla organizatora ${zl(kw)}.`); }
  // #76 Pierwsza pomoc dla zawodnika gości — fair play gospodarza
  if (uSiebie && rywal && p.pomoc !== s.kolejka && szansa(0.03)) { p.pomoc = s.kolejka; out.push(`🚑 Ratownicy medyczni gospodarza szybko pomogli kontuzjowanemu zawodnikowi ${dopKlubu(rywal.nazwa)} — klub gości podziękował w mediach społecznościowych.`); }
  return out;
}

// ——— Partia 14: dzień meczu, ustawa o imprezach masowych, podatki, kadra (lista 2: 59, 77, 86–89, 108, 140, 141, 151) ———
type Pamiec14 = { imprez?: number; podatek?: number; murawa?: number; sedzia?: number; pozeg?: number; grypa?: number; kwar?: number };
const pam14 = (s: StanGry): Pamiec14 => ((s as unknown as { _lista2o?: Pamiec14 })._lista2o ??= {});

export function tydzienListy2o(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam14(s); const z = zpnGracza(s); const pol = polowaLigi(s, undefined, n);
  const liga = s.ligi.find((l) => l.kluby.includes(k.id));
  const wynik = liga?.wyniki[r]?.find((w) => w.dom === k.id || w.gosc === k.id);
  const uSiebie = !!wynik && wynik.dom === k.id;
  // #86–#89 Ustawa o bezpieczeństwie imprez masowych: powyżej 1000 miejsc na stadionie mecz jest imprezą masową —
  // zgoda wójta/burmistrza (#87), służba informacyjna i porządkowa wg liczby widzów (#88), monitoring z rejestracją (#89).
  if (uSiebie && r <= 1 && p.imprez !== s.sezon) {
    p.imprez = s.sezon;
    if (k.pojemnosc > 1000) {
      const sluzby = Math.max(10, Math.ceil((k.pojemnosc * 0.6) / 300) * 10); // rozporządzenie do ustawy: min. 10 członków służby porządkowej na każde 300 osób (prognoza ~60% pojemności)
      const koszt = Math.round(sluzby * (k.poziom <= 2 ? 250 : 120));
      k.kasa -= koszt;
      out.push(`🛡 Impreza masowa (pojemność: ${odm(k.pojemnosc, "miejsce", "miejsca", "miejsc")}, powyżej 1000): ${k.miasto ? `burmistrz/wójt (${k.miasto})` : "gmina"} wydał zgodę na sezon po opinii policji i straży pożarnej. Wymagany monitoring z rejestracją wizerunku i ${odm(Math.round(sluzby), "osoba", "osoby", "osób")} służby informacyjnej i porządkowej — koszt ok. ${zl(koszt)} na pierwszy mecz.`);
    } else out.push(`🏟 Stadion do 1000 miejsc — mecze nie są imprezą masową w rozumieniu ustawy; wystarczą porządkowi z klubu i zgłoszenie meczu w ${z.skrot}.`);
  }
  // #108 Podatek od nieruchomości za obiekt sportowy (gdy jest własnością klubu; obiekty gminne — umowa użyczenia)
  if (r === 2 && p.podatek !== s.sezon && k.poziom <= 4) {
    p.podatek = s.sezon; const kw = Math.round(k.pojemnosc * (k.poziom <= 2 ? 4 : 2));
    k.kasa -= kw; out.push(`🧾 Podatek od nieruchomości za obiekty klubowe (budynki i budowle stadionu) — ${zl(kw)} za rok. Część gmin zwalnia kluby z podatku uchwałą rady; Twoja w tym roku tego nie zrobiła.`);
  }
  // #59 Kontrola stanu boiska przez sędziego zimą — mecz może być przełożony (decyzja sędziego przed meczem)
  if (k.poziom >= 4 && (r === pol || r === pol + 1) && p.murawa !== s.sezon && szansa(0.25)) {
    p.murawa = s.sezon; out.push(`❄️ Sędzia przed meczem obszedł boisko, sprawdził odbicie piłki i linie pod śniegiem. Uznał, że murawa nadaje się do gry — ale jeszcze kilka cm śniegu i spotkanie zostałoby przełożone przez Wydział Gier.`);
  }
  // #77 Spóźniony przyjazd sędziego — późniejszy początek meczu (regulamin: czekamy, potem zastępstwo z listy)
  if (k.poziom >= 6 && p.sedzia !== s.sezon && szansa(0.025)) {
    p.sedzia = s.sezon; out.push(`⏰ Sędzia utknął w korku i dotarł 25 minut po czasie. Zgodnie z regulaminem ${z.skrot} mecz zaczął się z opóźnieniem — kapitanowie podpisali adnotację w protokole.`);
  }
  // #151 Pożegnalny mecz legendy klubu — weteran z wieloma meczami kończy karierę
  if (r === n - 1 && p.pozeg !== s.sezon) {
    const leg = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && x.wiek >= 35 && (x.meczeKariera ?? 0) >= 250).sort((a, b) => (b.meczeKariera ?? 0) - (a.meczeKariera ?? 0))[0];
    if (leg) {
      p.pozeg = s.sezon; const wp = Math.round(k.pojemnosc * 0.6 * (k.poziom <= 3 ? 30 : 10));
      k.kasa += wp; s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 2);
      out.push(`👏 ${imieINazwisko(leg)} (${odm(leg.meczeKariera ?? 0, "mecz", "mecze", "meczów")} w karierze) zapowiada koniec kariery. Klub organizuje mecz pożegnalny z dawnymi kolegami — wpływy z biletów ${zl(wp)}, kibice przygotowali sektorówkę.`);
    }
  }
  return out;
}

/** Przed kolejką: #140 grypa sezonowa zimą (kilku zawodników), #141 rzadka kwarantanna (choroba zakaźna w szatni). */
export function nieobecnosciListy2o(s: StanGry, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam14(s); const r = s.kolejka; const pol = polowaLigi(s, undefined, n);
  const zdrowi = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && !s.niedostepni[x.id] && x.kontuzja === 0);
  if ((r === pol || r === pol + 1 || r === pol + 2) && p.grypa !== s.sezon && zdrowi.length > 16 && szansa(0.3)) {
    p.grypa = s.sezon; const ile = losInt(2, 4);
    const chorzy = [...zdrowi].sort(() => Math.random() - 0.5).slice(0, ile);
    for (const x of chorzy) { s.niedostepni[x.id] = "grypa sezonowa (gorączka)"; x.kondycja = Math.max(50, x.kondycja - 10); }
    out.push(`🤒 Grypa w szatni: ${chorzy.map((x) => `${x.imie ? `${x.imie[0]}. ` : ""}${x.nazwisko}`).join(", ")} — z gorączką, nie zagrają w tej kolejce. Lekarz zaleca szczepienia przed kolejnym sezonem.`);
  } else if (p.kwar !== s.sezon && zdrowi.length > 18 && szansa(0.004)) {
    p.kwar = s.sezon; const chorzy = [...zdrowi].sort(() => Math.random() - 0.5).slice(0, 3);
    for (const x of chorzy) s.niedostepni[x.id] = "izolacja (choroba zakaźna)";
    out.push(`🦠 Sanepid: trzech zawodników z dodatnim wynikiem testu na chorobę zakaźną — izolacja domowa, nie zagrają w tej kolejce.`);
  }
  void los; void wybierz; void IMIONA;
  return out;
}

// ——— Partia 15: kontrakty (lista 2: 3, 5, 6) ———
type Pamiec15 = { zerw?: number };
const pam15 = (s: StanGry): Pamiec15 => ((s as unknown as { _lista2p?: Pamiec15 })._lista2p ??= {});

/** #5/#6 Zerwanie umowy przez zawodnika bez uzasadnionej przyczyny (art. 17 RSTP FIFA; w kraju — Izba ds. Rozwiązywania
 *  Sporów Sportowych PZPN): odszkodowanie dla klubu, a w okresie ochronnym (3 lata do 28. r.ż., potem 2) także kara sportowa. */
export function tydzienListy2p(s: StanGry, r: number, n: number, oknoOtwarte: boolean): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k || !oknoOtwarte) return out;
  const p = pam15(s); if (p.zerw === s.sezon) return out;
  const kandydat = k.zawodnicy.map((id) => s.zawodnicy[id]).find((x) => x && x.kontraktTyp === "zawodowy" && x.prosiOTransfer && x.morale < 15 && !x.macierzysty && x.kontraktDo > s.sezon);
  if (!kandydat || k.zawodnicy.length <= 16 || !szansa(0.06)) return out;
  p.zerw = s.sezon;
  const z = kandydat;
  const od = z.kontraktOd ?? z.kontraktDo - 3;
  const wiekPrzyPodpisie = z.wiek - (s.sezon - od);
  const ochrona = wiekPrzyPodpisie < 28 ? 3 : 2;
  const wOchronie = s.sezon - od < ochrona;
  const pozostalo = Math.max(1, z.kontraktDo - s.sezon) * n * z.pensja;
  const odszk = Math.round(pozostalo * (wOchronie ? 0.9 : 0.6) / 1000) * 1000;
  k.zawodnicy = k.zawodnicy.filter((id) => id !== z.id);
  s.taktyka.sklad = s.taktyka.sklad.filter((id) => id !== z.id);
  z.klubId = null; z.kontraktDo = s.sezon; z.prosiOTransfer = false; z.opcjaKlubu = undefined;
  s.wolni.push(z.id); k.kasa += odszk;
  if (wOchronie) z.zawieszenie = Math.max(z.zawieszenie, Math.round(n * 0.35)); // ok. 4 miesiące zakazu gry
  zapiszTransfer(s, z, k.nazwa, undefined, "rozwiazanie");
  out.push(`⚖️ ${imieINazwisko(z)} jednostronnie rozwiązał kontrakt bez uzasadnionej przyczyny. Izba ds. Rozwiązywania Sporów Sportowych PZPN zasądziła odszkodowanie dla klubu: ${zl(odszk)} (pozostała wartość umowy).${wOchronie ? ` Zerwanie w okresie ochronnym (${ochrona} lata od podpisania) — dodatkowo kara sportowa: ok. 4 miesiące zakazu gry.` : " Okres ochronny już minął — bez kary sportowej."}`);
  void r;
  return out;
}

// ——— Partia 16: trybuny, region, prasa (lista 2: 90, 91, 95, 96, 149, 182, 190) ———
// Zdarzenia kibicowskie są anonimowe — nigdy nie przypisujemy ich konkretnym grupom kibiców.
type Pamiec16 = { zakaz?: number; oprawa?: number; transp?: number; futsal?: number; uzdr?: number; prasa?: number };
const pam16 = (s: StanGry): Pamiec16 => ((s as unknown as { _lista2q?: Pamiec16 })._lista2q ??= {});
const UZDROWISKA = ["Ciechocinek", "Inowrocław", "Kołobrzeg", "Połczyn-Zdrój", "Krynica-Zdrój", "Rabka-Zdrój", "Szczawnica", "Muszyna", "Polanica-Zdrój", "Kudowa-Zdrój", "Szczawno-Zdrój", "Świeradów-Zdrój", "Lądek-Zdrój", "Duszniki-Zdrój", "Ustroń", "Goczałkowice-Zdrój", "Supraśl", "Augustów", "Gołdap", "Głuchołazy", "Sopot", "Kamień Pomorski", "Świnoujście", "Iwonicz-Zdrój", "Busko-Zdrój", "Nałęczów"];

export function tydzienListy2q(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam16(s); const z = zpnGracza(s); const pol = polowaLigi(s, undefined, n);
  const liga = s.ligi.find((l) => l.kluby.includes(k.id));
  const wynik = liga?.wyniki[r]?.find((w) => w.dom === k.id || w.gosc === k.id);
  const uSiebie = !!wynik && wynik.dom === k.id;
  // #91/#90 Pirotechnika zidentyfikowana z monitoringu → zakaz klubowy; sąd może orzec zakaz stadionowy
  if (uSiebie && k.poziom <= 4 && k.pojemnosc > 1000 && p.zakaz !== s.sezon && szansa(0.05)) {
    p.zakaz = s.sezon; const kw = k.poziom <= 2 ? 20000 : 5000; k.kasa -= kw;
    out.push(`🚫 Po odpaleniu rac monitoring pozwolił zidentyfikować dwie osoby. Klub nałożył zakazy klubowe (wstęp na stadion wstrzymany), a sprawę przekazano policji — sąd może orzec zakaz stadionowy. Kara od Komisji Ligi dla klubu: ${zl(kw)}.`);
  }
  // #95 Oprawa choreograficzna zgłoszona i zatwierdzona przez organizatora (kierownik ds. bezpieczeństwa)
  if (uSiebie && k.poziom <= 5 && r === 1 && p.oprawa !== s.sezon) {
    p.oprawa = s.sezon; s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 1);
    out.push(`🎨 Kibice zgłosili oprawę na inaugurację sezonu. Kierownik ds. bezpieczeństwa zatwierdził projekt (materiały niepalne, bez elementów zakazanych regulaminem imprezy) — sektorówka w barwach klubu przykryła trybunę.`);
  }
  // #96 Transparent niezgodny z regulaminem imprezy (obraźliwy) — kara dla organizatora
  if (uSiebie && k.poziom <= 4 && p.transp !== s.sezon && szansa(0.03)) {
    p.transp = s.sezon; const kw = k.poziom <= 2 ? 10000 : 3000; k.kasa -= kw;
    out.push(`🏳️ Delegat odnotował w sprawozdaniu transparent obraźliwy wobec drużyny gości, niezgodny z regulaminem imprezy. Służby nie usunęły go na czas — kara dla organizatora ${zl(kw)}.`);
  }
  // #149 Zawodnik grający także w futsalu — kolizja terminów (zimą, niższe ligi)
  if (k.poziom >= 4 && (r === pol - 1 || r === pol) && p.futsal !== s.sezon && szansa(0.3)) {
    const x = k.zawodnicy.map((id) => s.zawodnicy[id]).find((q) => q && q.wiek <= 28 && q.poz !== "BR" && !s.niedostepni[q.id]);
    if (x) { p.futsal = s.sezon; out.push(`🥅 ${imieINazwisko(x)} gra zimą także w lidze futsalu (${z.skrot}). Terminy się nakładają — w przyszłym tygodniu może wybrać halę zamiast treningu. Zawodnik może być uprawniony w obu dyscyplinach (osobne karty w Extranecie).`); }
  }
  // #182 Klub z miasta uzdrowiskowego — latem kuracjusze na trybunach
  if (uSiebie && UZDROWISKA.includes(k.miasto) && r <= 2 && p.uzdr !== s.sezon) {
    p.uzdr = s.sezon; const ekstra = Math.round(Math.min(800, k.pojemnosc * 0.1)); k.kasa += ekstra * 8;
    out.push(`♨️ Sezon w uzdrowisku — na trybunach kilkuset kuracjuszy i turystów (ok. ${ekstra} osób więcej niż zwykle, dodatkowe wpływy z biletów).`);
  }
  // #190 Lokalny tygodnik powiatowy relacjonuje mecze klas A–C
  if (k.poziom >= 6 && wynik && p.prasa !== s.kolejka && szansa(0.15)) {
    p.prasa = s.kolejka; const moje = uSiebie ? wynik.gd : wynik.gg; const ich = uSiebie ? wynik.gg : wynik.gd;
    const ryw = s.kluby[uSiebie ? wynik.gosc : wynik.dom];
    out.push(`📰 Tygodnik powiatowy: „${moje > ich ? `Pewne zwycięstwo ${dopKlubu(k.nazwa)}` : moje === ich ? `Podział punktów w meczu ${zKlubem(ryw?.nazwa ?? "rywalem")}` : `Porażka ${dopKlubu(k.nazwa)} — trener zapowiada zmiany`}” — relacja z wynikiem ${moje}:${ich}, składami i zdjęciem z trybun.`);
  }
  return out;
}

// ——— Partia 17: status OPP i 1,5% podatku (lista 2: 107) ———
// Ustawa o działalności pożytku publicznego: OPP może otrzymywać 1,5% podatku dochodowego (PIT) wskazane przez podatników;
// środki przekazuje urząd skarbowy latem (lipiec–sierpień); OPP ma obowiązek publikować roczne sprawozdanie (do 15 lipca).
type Pamiec17 = { opp?: number; spraw?: number };
const pam17 = (s: StanGry): Pamiec17 => ((s as unknown as { _lista2r?: Pamiec17 })._lista2r ??= {});
function maOpp(s: StanGry): boolean {
  const k = s.kluby[s.mojKlub]; if (!k || k.poziom <= 2) return false; // kluby szczebla centralnego — zwykle spółki akcyjne
  let h = 0; for (const c of k.nazwa) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 100 < 22; // część klubów-stowarzyszeń ma status OPP
}
export function tydzienListy2r(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k || !maOpp(s)) return out;
  const p = pam17(s);
  if (r === 0 && p.opp !== s.sezon) {
    p.opp = s.sezon;
    const kw = Math.round((k.pojemnosc * (k.poziom <= 4 ? 4 : 2.5) + losInt(500, 3000)) / 100) * 100;
    k.kasa += kw;
    out.push(`💚 Urząd skarbowy przelał środki z 1,5% podatku przekazanego przez kibiców i mieszkańców w zeznaniach PIT — ${zl(kw)} dla klubu (status organizacji pożytku publicznego).`);
  }
  if (r === polowaLigi(s, undefined, n) + 2 && p.spraw !== s.sezon) {
    p.spraw = s.sezon;
    out.push(`📑 Klub jako OPP musi do 15 lipca opublikować roczne sprawozdanie merytoryczne i finansowe — zarząd przygotowuje dokumenty, żeby nie stracić prawa do 1,5% podatku. Warto przypomnieć kibicom o numerze KRS klubu przy rozliczeniu PIT.`);
  }
  return out;
}

// ——— Partia 18: właściciele, boiska, sztab (lista 2: 70, 121, 122, 171) ———
type Pamiec18 = { inw?: number; akcje?: number; boisko?: number; asyst?: number };
const pam18 = (s: StanGry): Pamiec18 => ((s as unknown as { _lista2s?: Pamiec18 })._lista2s ??= {});
const BOISKA = ["wąskie boisko (ok. 60 m szerokości) — mało miejsca na skrzydłach", "boisko ze spadkiem w stronę jednej z bramek", "nierówna murawa przy linii bocznej", "krótkie boisko (ok. 95 m) — dużo dośrodkowań w pole karne"];

export function tydzienListy2s(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam18(s); const pol = polowaLigi(s, undefined, n);
  // #121 Inwestor z zagranicy kupuje udziały w spółce — wymaga ujawnienia struktury właścicielskiej w procesie licencyjnym PZPN
  if ((k.wlasciciel === "spolka" || k.wlasciciel === "inwestor") && k.poziom <= 3 && r === pol && p.inw !== s.sezon && szansa(0.08)) {
    p.inw = s.sezon; const kw = Math.round(k.poziom === 1 ? losInt(8, 20) * 1e6 : k.poziom === 2 ? losInt(2, 6) * 1e6 : losInt(4, 12) * 1e5);
    k.kasa += kw; ksieguj(s, k.id, kw, "wlasciciel"); // księga (1.4.2): kapitał od akcjonariuszy — wcześniej „Pozostałe”
    s.zarzad = Math.min(100, s.zarzad + 4); s.zaufanieKibicow = Math.max(0, (s.zaufanieKibicow ?? 60) - 3);
    out.push(`🌍 Zagraniczny fundusz obejmuje mniejszościowy pakiet akcji klubu za ${zl(kw)}. Zmiana struktury właścicielskiej musi zostać zgłoszona w procesie licencyjnym PZPN (weryfikacja źródła finansowania). Kibice podchodzą do inwestora z rezerwą.`);
  }
  // #122 Akcjonariat kibicowski — emisja akcji dla kibiców (spółka akcyjna)
  if (k.wlasciciel === "spolka" && r === 2 && p.akcje !== s.sezon && szansa(0.12)) {
    p.akcje = s.sezon; const kw = Math.round((k.pojemnosc * losInt(8, 25)) / 1000) * 1000;
    k.kasa += kw; ksieguj(s, k.id, kw, "wlasciciel"); // księga (1.4.2): kapitał od akcjonariuszy — wcześniej „Pozostałe”
    s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 6);
    out.push(`📈 Emisja akcji dla kibiców zakończona — ${zl(kw)} z zapisów. Stowarzyszenie kibiców ma teraz swojego przedstawiciela na walnym zgromadzeniu akcjonariuszy.`);
  }
  // #70 Nietypowe boisko rywala w niższych ligach (wymiary w granicach przepisów, ale „trudny teren”)
  const liga = s.ligi.find((l) => l.kluby.includes(k.id)); const nast = liga?.terminarz[r + 1]?.find(([d, g]) => d === k.id || g === k.id);
  if (k.poziom >= 6 && nast && nast[1] === k.id && p.boisko !== s.kolejka) {
    const gosp = s.kluby[nast[0]]; let h = 0; for (const c of gosp?.nazwa ?? "") h = (h * 31 + c.charCodeAt(0)) >>> 0;
    if (gosp && h % 5 === 0) { p.boisko = s.kolejka; out.push(`🏟 Przed wyjazdem do ${dopKlubu(gosp.nazwa)}: ${BOISKA[h % BOISKA.length]}. Gospodarze znają ten teren na pamięć — warto ustawić taktykę pod warunki.`); }
  }
  // #171 Asystent trenera wciąż gra — występuje w drużynie rezerw (realia niższych lig)
  if (k.poziom >= 4 && k.rezerwaId && r === 1 && p.asyst !== s.sezon && szansa(0.3)) {
    p.asyst = s.sezon; out.push(`🧑‍🏫 Asystent trenera ma ważną kartę zawodnika i w tym sezonie dalej występuje w drużynie rezerw — w szatni rezerw jest „trenerem na boisku”.`);
  }
  void pol;
  return out;
}

// ——— Partia 19: szkolenie młodzieży (lista 2: 161) ———
/** #161 Centralna Liga Juniorów: drużyny prowadzą trenerzy z licencją UEFA Elite Youth A (wymóg PZPN dla CLJ). */
export function tydzienListy2t(_s: StanGry, _r: number): string[] {
  return []; // #161: licencje trenerów akademii (CLJ, Ekstraklasa) — pełna obsługa w lista2Reszta/index.ts (tydzienAkademii)
}

// ——— Partia 20: reprezentacje (lista 2: 8) ———
/** #8 Podwójne obywatelstwo i wybór federacji — pełna obsługa w lista2Reszta (obywatelstwo.ts, index.ts: federacjeSezonu). */
export function tydzienListy2u(_s: StanGry, _r: number, _n: number): string[] {
  return [];
}

// ——— Partia 21: przepisy gry i zmiany organizacyjne klubów (lista: 22, 38) ———
/** #38 Zachowanie rezerwowych (Przepisy Gry IFAB, Przepis 12.3): zawodnik rezerwowy lub wymieniony, który popełni przewinienie
 *  karane napomnieniem — niesportowe zachowanie, niewłaściwe postępowanie słowem lub gestem (krytyka decyzji), opóźnianie
 *  wznowienia gry albo wejście na pole gry bez zgody sędziego — otrzymuje żółtą kartkę (napomnienie liczy się zawodnikowi
 *  jak każde inne). Rzadkie zdarzenie: rezerwowy w trakcie rozgrzewki lub na ławce. Zwraca kandydata, minutę i opis
 *  do relacji albo null; kartkę (licznik, karę, pauzę) nalicza zagrajMecz tak samo jak przy zawodniku z boiska. */
export function kartkaRezerwowego(rezerwowi: Zawodnik[], sedziaSur: number, emo: number): { z: Zawodnik; min: number; opis: string } | null {
  if (!rezerwowi.length || !szansa(0.006 * sedziaSur * emo)) return null;
  const z = rezerwowi[Math.floor(Math.random() * rezerwowi.length)];
  const opis = wybierz([
    "rezerwowy — niesportowe zachowanie podczas rozgrzewki",
    "rezerwowy — krytykował decyzje sędziego ze strefy rozgrzewki",
    "rezerwowy — opóźniał wznowienie gry, przetrzymując piłkę przy linii",
    "rezerwowy — wbiegł na pole gry bez zgody sędziego, by świętować gola",
    "rezerwowy — rozgrzewał się poza wyznaczoną strefą mimo upomnienia",
    "rezerwowy — rozgrzewał się dalej po wykorzystaniu limitu zmian",
  ]);
  return { z, min: losInt(30, 88), opis };
}

/** #22 Fuzja klubów (uchwała Zarządu PZPN o członkostwie — postanowienia o łączeniu klubów): połączyć mogą się kluby z siedzibą
 *  na terenie tego samego wojewódzkiego ZPN, na podstawie uchwał obu klubów i za zgodą zarządu związku. Przy klubach z różnych
 *  klas połączony klub gra w jednej z nich (tu: w wyższej), miejsce drugiego klubu przepada i uzupełnia się je jak po wycofaniu
 *  (uchwała PZPN XII/183 — kolejna drużyna z tabeli ligi niżej). Zawodnicy łączących się klubów stają się zawodnikami nowego
 *  klubu, a ten przejmuje zobowiązania obu. Rzadkie zdarzenie między sezonami, tylko kluby AI w niższych ligach.
 *  Wybiera parę: A — klub wyższej ligi (zostaje w lidze), B — klub ligi niżej z tego samego województwa (najchętniej z tej samej
 *  miejscowości, inaczej słabszy klub z dolnej połowy tabeli). */
export function wybierzFuzje(s: StanGry, gorna: string[], dolna: string[], wykluczeni: Set<string>): { a: string; b: string } | null {
  if (!szansa(0.02)) return null;
  const ok = (id: string) => { const k = s.kluby[id]; return !!k && id !== s.mojKlub && !wykluczeni.has(id) && !k.rezerwaDla && !k.rezerwaId && !k.wycofany && !k.wlasny; };
  const kandA = gorna.filter(ok); if (!kandA.length) return null;
  const kandB = dolna.filter(ok);
  for (const a of [...kandA].sort(() => Math.random() - 0.5)) {
    const ka = s.kluby[a], woj = wojKlubu(ka);
    const wMiescie = kandB.find((b) => s.kluby[b].miasto === ka.miasto);
    if (wMiescie) return { a, b: wMiescie };
    if (!woj) continue;
    const slabsi = kandB.slice(Math.floor(dolna.length / 2)).filter((b) => wojKlubu(s.kluby[b]) === woj);
    if (slabsi.length) return { a, b: wybierz(slabsi) };
  }
  return null;
}
/** #22 Skutki fuzji: kadra B przechodzi do A (do 30 zawodników w kadrze; dla pozostałych klub udziela zgody na odejście —
 *  wolna karta), A przejmuje finanse i zobowiązania B, B kończy byt (nie reaktywuje się). Zwraca komunikat do wiadomości. */
export function polaczKluby(s: StanGry, aId: string, bId: string, ligaA: string, ligaB: string): string {
  const a = s.kluby[aId], b = s.kluby[bId];
  const kadraB = b.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((x, y) => y.umiej - x.umiej);
  let przeszlo = 0, wolni = 0;
  for (const z of kadraB) {
    b.zawodnicy = b.zawodnicy.filter((x) => x !== z.id);
    if (a.zawodnicy.length < 30) {
      z.klubId = a.id; a.zawodnicy.push(z.id); przejscieDoKlubu(s, z, a.nazwa); zapiszTransfer(s, z, b.nazwa, a.nazwa, "transfer"); przeszlo++;
    } else { z.klubId = null; z.kontraktDo = s.sezon; if (!s.wolni.includes(z.id)) s.wolni.push(z.id); wolni++; }
  }
  a.kasa += b.kasa; // nowy klub przejmuje środki i zobowiązania obu
  a.renoma = Math.min(1, Math.max(a.renoma, b.renoma) + 0.02);
  b.kasa = 0;
  b.wycofany = { sezon: s.sezon, powrot: s.sezon + 1000 }; // klub przestał istnieć — bez reaktywacji
  b.polaczonyZ = a.id;
  return `🤝 Fuzja klubów: ${b.nazwa} (${ligaB}) i ${a.nazwa} (${ligaA}) są już jednym klubem — uchwały walnych zebrań obu klubów, zgoda zarządu wojewódzkiego ZPN. Połączony klub zachowuje nazwę ${a.nazwa} i miejsce w wyższej klasie (${ligaA}); miejsce ${dopKlubu(b.nazwa)} w niższej klasie (${ligaB}) przepada. Do połączonego klubu przeszło ${przeszlo} zawodników${wolni ? `, ${wolni} dostało zgodę na odejście (wolna karta)` : ""}.`;
}

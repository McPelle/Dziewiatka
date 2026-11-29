// Lista 2 urealnień — partia 1: statut i uchwały PZPN o zawodnikach + regulaminy rozgrywek.
// Wołane co tydzień z sezon.ts (zagrajKolejke, przed s.kolejka++). r = indeks właśnie rozegranej kolejki (0-based).
import { los, losInt, szansa, wybierz, zl } from "./losuj";
import { wpisKarieryOtwarty, naliczSezonDoKariery } from "./swiat";
import { zapiszTransfer } from "./rejestrTransferow";
import { zpnGracza } from "./zpn";
import { typLigi } from "./regulyZpn";
import { IMIONA } from "../data/nazwy";
import type { StanGry, Zawodnik } from "./types";

type Pamiec = { dlugTyg?: number; solid?: number; ubezp?: number; godziny?: number; minPlaca?: number };
const pam = (s: StanGry): Pamiec => ((s as unknown as { _lista2?: Pamiec })._lista2 ??= {});

/** Minimalne wynagrodzenie za pracę w 2026 r. (brutto/mies.) — dolna granica umowy zawodowej. */
export const PLACA_MINIMALNA_2026 = 4806;

const typMojej = (s: StanGry) => { const l = s.ligi.find((x) => x.kluby.includes(s.mojKlub)); return l ? typLigi(l.nazwa) : null; };

export function tydzienListy2(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k) return out;
  const p = pam(s); const z = zpnGracza(s); const pol = Math.ceil(n / 2);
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
  if ((p.dlugTyg ?? 0) === 5) out.push(`⚠️ Zaległości płacowe trwają już ponad miesiąc. Zawodnicy z umowami zawodowymi mogą po 2 miesiącach rozwiązać kontrakty z winy klubu (art. 14bis RSTP FIFA).`);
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
      out.push(`📜 ${x.imie} ${x.nazwisko} rozwiązał umowę z winy klubu (zaległości ponad 2 miesiące, art. 14bis RSTP FIFA) i odchodzi jako wolny zawodnik. Izba ds. Rozwiązywania Sporów PZPN może dodatkowo zasądzić zaległe pensje.`);
    }
  }

  // #16 Badania zawodników do 23 lat w poradni medycyny sportowej co 6 miesięcy (orzeczenie o zdolności do gry).
  if ((r === 1 || r === pol + 1) && k.poziom <= 6) {
    const mlodzi = kadra.filter((x) => x.wiek <= 23).length;
    if (mlodzi) { const kw = mlodzi * (k.poziom <= 3 ? 250 : 120); k.kasa -= kw; out.push(`🩺 Badania okresowe ${mlodzi} zawodników do 23 lat w poradni medycyny sportowej (co 6 miesięcy): ${zl(kw)}.`); }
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
    const kwota = Math.round(los(4000, 45000) / 100) * 100;
    const kto = `${wybierz(IMIONA)} ${wybierz(["Nowak", "Kowalczyk", "Wiśniewski", "Mazur", "Krawczyk", "Zając", "Pawlak", "Sikora"])}`;
    k.kasa += kwota;
    out.push(`🌍 ${kto}, który grał w waszej akademii jako nastolatek, przeszedł między klubami z ${kraj}. Z mechanizmu solidarnościowego FIFA (5% kwoty, podział za lata 12–23) na konto wpływa ${zl(kwota)}.`);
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
  const p = pam2(s); const z = zpnGracza(s); const pol = Math.ceil(n / 2);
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
  if (wynik && k.poziom <= 5 && szansa(0.08)) out.push(`📝 Na meczu był obserwator Kolegium Sędziów ${z.skrot} — ocena arbitra trafi do rankingu przed rundą ${r < pol ? "wiosenną" : "jesienną"}.`);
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
    if (x) { x.morale = Math.min(100, x.morale + 6); out.push(`🗳 Kibice wybrali zawodnika miesiąca w głosowaniu na profilu klubu: ${x.imie} ${x.nazwisko} (${x.poz}). Statuetka przed najbliższym meczem u siebie.`); }
  }
  // #102 Wejściówki dla dzieci z akademii — przyszli kibice.
  if (r === 2 && (k.akademia ?? 0) >= 1) { s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 1); out.push(`🎟 Dzieci z akademii z rodzicami wchodzą na mecze ligowe za darmo — na trybunach coraz więcej rodzin.`); }

  // #106 Sprawozdanie finansowe do KRS i urzędu skarbowego (do 30 czerwca) — obsługa biura rachunkowego.
  if (r === n - 1 && p.krs !== s.sezon) { p.krs = s.sezon; const kw = k.poziom <= 3 ? 12000 : k.poziom <= 5 ? 3000 : 900; k.kasa -= kw; out.push(`📚 Sprawozdanie finansowe za rok obrotowy złożone w KRS i urzędzie skarbowym (termin: 30 czerwca) — biuro rachunkowe: ${zl(kw)}.`); }
  // #113 Sponsor barterowy: sprzęt i stroje zamiast gotówki (niższe ligi).
  if (r === 1 && k.poziom >= 5 && p.barter !== s.sezon && szansa(0.35)) { p.barter = s.sezon; const kw = losInt(4, 12) * 500; k.kasa += kw; out.push(`🎽 Lokalna hurtownia sportowa przekazała komplety strojów, piłki i siatki w zamian za logo na rękawku (barter) — klub oszczędza ok. ${zl(kw)}.`); }
  // #115 Prawa do nazwy stadionu (naming rights) od II ligi w górę.
  if (r === 3 && k.poziom <= 3 && (!p.naming || p.naming.sezon < s.sezon - 2) && szansa(0.25)) {
    const firma = `${wybierz(["Grupa", "Bank", "Energia", "Hurtownia", "Logistyka", "Okna"])} ${k.miasto}`;
    const kwota = Math.round((k.poziom === 1 ? los(800, 2500) : k.poziom === 2 ? los(250, 700) : los(80, 220)) * 1000 / 1000) * 1000;
    p.naming = { firma, kwota, sezon: s.sezon }; k.kasa += kwota;
    out.push(`🏟 Umowa na nazwę stadionu: przez 3 sezony obiekt nazywa się „${firma} ${wybierz(FIRMY_NAMING)}” — ${zl(kwota)} za pierwszy sezon (kolejne raty przy starcie sezonu).`);
  } else if (r === 0 && p.naming && p.naming.sezon < s.sezon && p.naming.sezon >= s.sezon - 2) { k.kasa += p.naming.kwota; out.push(`🏟 Rata za nazwę stadionu od „${p.naming.firma}”: ${zl(p.naming.kwota)}.`); }
  return out;
}

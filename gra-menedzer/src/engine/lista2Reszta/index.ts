// Lista urealnień 2 — reszta (punkty 8, 15, 22, 127, 161; 38 i 42 — mecz na żywo w naZywo.ts).
// Jeden tygodniowy hak (tydzienL2R, wołany z sezon.ts), decyzje gracza (ekran „Sprawy związkowe”), fuzja gracza po sezonie
// oraz rozliczenie umów „za mecz”. Stan w s.lista2Reszta (opcjonalny — stare zapisy dostają go przy pierwszym użyciu).
//
// Źródła (tylko tu i w danych — nie w UI):
//  #8   FIFA RGAS art. 5–9; uchwała PZPN V/65 (art. 2 pkt 16–17) — szczegóły w obywatelstwo.ts.
//  #15  uchwały PZPN VI/77, VI/78; regulaminy Podkarpackiego, Kujawsko-Pomorskiego i Wielkopolskiego ZPN — mlodziezowiec.ts.
//  #22  uchwała Zarządu PZPN XII/194 w sprawie członkostwa (tekst jednolity po zm. X/147 z 15.10.2024), par. 18 ust. 3–6
//       (zbycie/połączenie sekcji: nabywca następcą prawnym, odpowiedzialność solidarna za zobowiązania, ogłoszenie i 30 dni
//       na zgłoszenie roszczeń, zgoda Zarządu PZPN — ligi centralne, zarządu wojewódzkiego ZPN — niższe klasy) i par. 19
//       (uchwała walnego zebrania); uzupełnienie zwolnionego miejsca — uchwała PZPN XII/183 (jak po wycofaniu).
//  #127 uchwała PZPN VIII/124 w sprawie statusu zawodników (zm. 47/2020): § 7 — amator dostaje wyłącznie zwrot faktycznie
//       poniesionych kosztów; § 8 ust. 1 i § 10 ust. 1 — każde świadczenie ponad to (także stawka za mecz) oznacza status
//       zawodnika zawodowego i wymaga pisemnej umowy; § 9 — deklaracja gry amatora (do III ligi włącznie bez zmian).
//  #161 Podręcznik licencyjny PZPN dla klubów Ekstraklasy 2026/27 (kryteria P.10 — koordynator szkolenia z licencją UEFA Elite
//       Youth A, P.11 — trenerzy drużyn młodzieżowych: U-17–U-19 i rezerwy UEFA Elite Youth A lub UEFA A, U-15 UEFA Youth B
//       lub A, U-10–U-13 UEFA C); Regulamin Centralnej Ligi Juniorów (uchwała PZPN III/46 z 24.03.2017, art. 14) —
//       trener z licencją na każdym meczu; kary: 1. mecz 1500 zł, 2. mecz 3000 zł, 3. i kolejne — walkower 0:3.
import { losInt, szansa, wybierz, zl } from "../losuj";
import { wojKlubu } from "../regiony";
import { dopKlubu, dopOsoby, narzKlubu, zKlubem, imieINazwisko } from "../odmiana";
import { nowaTozsamosc } from "../osobyGenerowane/osoby";
import { polaczKluby } from "../realia5";
import { zpnSciezki } from "../zpn";
import { drugiKrajPolaka, krajDiaspory, maObywatelstwoPolskie, przeszkodaZmianyFederacji } from "./obywatelstwo";
import { szkolonyWPzpn, ZPN_MLODZIEZOWIEC_SZKOLONY } from "./mlodziezowiec";
import type { AkademiaL2R, DecyzjaL2R, LicencjaTrenera, OpcjaL2R, RolaAkademii, StanL2R, TrenerAkademii } from "./typy";
import type { StanGry, Zawodnik } from "../types";
import { hakDecyzji, nowaDecyzja as decyzjaOsoby } from "../smaczki/decyzje";
import { osobaS } from "../smaczki/dzien";
import { wiescK } from "../kontrakty/stan";

export type { StanL2R, DecyzjaL2R } from "./typy";

/** Stan modułu (tworzony leniwie — migracja starych zapisów). */
export function stanL2R(s: StanGry): StanL2R {
  const st = (s.lista2Reszta ??= { wersja: 1, decyzje: [], licznik: 0, historia: [] });
  st.decyzje ??= []; st.historia ??= []; st.licznik ??= 0;
  return st;
}
const tydzGry = (s: StanGry, r = s.kolejka) => s.sezon * 100 + r;
const pelne = (z: Zawodnik) => imieINazwisko(z); // Audyt 2026 r6: pseudonimy bez podwójnej spacji
const DOPISEK = " Decyzja: Więcej → Sprawy związkowe.";

function zapiszHistorie(st: StanL2R, sezon: number, tekst: string) { st.historia.unshift({ sezon, tekst }); st.historia.length = Math.min(st.historia.length, 60); }

function nowaDecyzja(s: StanGry, d: Omit<DecyzjaL2R, "id">): DecyzjaL2R {
  const st = stanL2R(s);
  const dec: DecyzjaL2R = { ...d, id: `l2r${s.sezon}_${++st.licznik}` };
  st.decyzje.push(dec);
  return dec;
}

// ————————————————————————————————————————— #8 federacje —————————————————————————————————————————

const zagralAPolska = (z: Zawodnik) => (z.kadry ?? []).some((k) => k.druzyna === "Polska" && k.mecze > 0) || (z.kadraStat?.kraj === "Polska" && z.kadraStat.mecze > 0);
const katSelekcjonera = (s: StanGry) => s.reprezentacjePZPN?.gracz?.kat;
const pasujeDoKat = (z: Zawodnik, kat: string) => kat === "A" || z.wiek <= Number(kat.slice(1));
/** Kraj drugiej federacji zawodnika z polskim obywatelstwem (albo undefined). */
const drugaFederacja = (z: Zawodnik) => drugiKrajPolaka(z);

/** Szansa wyboru Polski (0–1): siła drugiej federacji, gra w polskiej lidze, ewentualny wpływ trenera/selekcjonera. */
function szansaPolski(s: StanGry, z: Zawodnik, kraj: string, wplyw: number): number {
  const sila = krajDiaspory(kraj)?.sila ?? 0.7;
  const wPolsce = z.klubId && s.kluby[z.klubId] ? 0.12 : 0;
  const urodzonyPolak = !z.kraj || z.kraj === "Polska" ? 0.08 : -0.08;
  return Math.max(0.05, Math.min(0.95, 0.5 - (sila - 0.75) * 0.9 + wPolsce + urodzonyPolak + wplyw));
}

/** Wybór federacji po powołaniu do pierwszej reprezentacji drugiego kraju. Zwraca tekst rozstrzygnięcia. */
function rozstrzygnijFederacje(s: StanGry, z: Zawodnik, kraj: string, wplyw: number, wybor?: "pl" | "obca"): string {
  if (z.federacja) return `${pelne(z)} już wcześniej związał się z federacją (${z.federacja}).`;
  if (wybor ? wybor === "pl" : szansa(szansaPolski(s, z, kraj, wplyw))) {
    z.federacja = "Polska";
    return `🇵🇱 ${pelne(z)} wybrał reprezentację Polski i odmówił federacji ${krajDiaspory(kraj)?.dop ?? kraj}. PZPN może go powoływać do wszystkich kadr.`;
  }
  z.federacja = kraj;
  const k = (z.kadraObca ??= { kraj, mlodziezowe: 0, meczeA: 0, meczeAPo21: 0, turniejFinalowy: false });
  k.kraj = kraj; k.meczeA += 1; if (z.wiek > 21) k.meczeAPo21 += 1; k.ostatniASezon = s.sezon;
  return `🛂 ${pelne(z)} zadebiutował w pierwszej reprezentacji ${krajDiaspory(kraj)?.dop ?? kraj} — od teraz nie może grać dla Polski. Zmiana federacji byłaby możliwa tylko raz: po maks. 3 meczach w pierwszej reprezentacji rozegranych przed 21. urodzinami, bez turnieju finałowego i po 3 latach przerwy.`;
}

function federacjeSezonu(s: StanGry, out: string[]) {
  const st = stanL2R(s);
  if (st.federacjeSezon === s.sezon) return;
  st.federacjeSezon = s.sezon;
  const moj = s.kluby[s.mojKlub];
  const kat = katSelekcjonera(s);
  const nieZdecydowani: Zawodnik[] = [];
  for (const z of Object.values(s.zawodnicy)) {
    if (!z || z.realny || !z.klubId || z.wiek < 16 || z.wiek > 27) continue;
    const kraj = drugaFederacja(z); if (!kraj) continue;
    const mojZaw = z.klubId === s.mojKlub;
    // związani z obcą federacją: kolejne mecze w pierwszej reprezentacji (zamykają drogę do zmiany)
    if (z.federacja && z.federacja !== "Polska") {
      const k = z.kadraObca;
      if (k && z.umiej >= 58 + (krajDiaspory(z.federacja)?.sila ?? 0.7) * 16 && szansa(0.5)) {
        const ile = losInt(1, 4); k.meczeA += ile; if (z.wiek > 21) k.meczeAPo21 += ile; k.ostatniASezon = s.sezon;
        if (szansa(0.08)) k.turniejFinalowy = true;
      }
      continue;
    }
    if (z.federacja === "Polska") continue;
    nieZdecydowani.push(z);
    const sila = krajDiaspory(kraj)?.sila ?? 0.7;
    // kadry młodzieżowe drugiego kraju — nie wiążą (wolno potem wybrać Polskę)
    if (z.wiek <= 21 && (z.potencjal ?? z.umiej) >= 56 + sila * 18 && szansa(0.3)) {
      const k = (z.kadraObca ??= { kraj, mlodziezowe: 0, meczeA: 0, meczeAPo21: 0, turniejFinalowy: false });
      const ile = losInt(1, 3); k.kraj = kraj; k.mlodziezowe += ile;
      if (mojZaw) out.push(`🛂 ${pelne(z)} (obywatelstwo polskie i ${krajDiaspory(kraj)?.przym ?? kraj}) zagrał ${ile} ${ile === 1 ? "mecz" : "mecze"} w młodzieżowej kadrze ${krajDiaspory(kraj)?.dop ?? kraj}. Występy w kadrach młodzieżowych nie zamykają mu drogi do reprezentacji Polski — wiąże dopiero oficjalny mecz pierwszej reprezentacji.`);
    }
    // pierwsza reprezentacja drugiego kraju — wybór wiążący
    if (z.wiek >= 19 && z.umiej >= 60 + sila * 16 && szansa(0.35)) {
      const selekcjoner = kat === "A" || (kat && pasujeDoKat(z, kat));
      if (postacKariery(s, z)) { decyzjaFederacjiZawodnika(s, z, kraj); continue; } // 2.1.21 (P100): wybór należy do zawodnika (RGAS art. 5–9)
      if (mojZaw || selekcjoner) {
        const opcje: OpcjaL2R[] = mojZaw
          ? [{ id: "polska", etykieta: "Namawiaj na Polskę", opis: "rozmowa z zawodnikiem i rodziną — większa szansa, że wybierze Polskę" },
             { id: "neutralnie", etykieta: "Zostaw decyzję jemu", opis: "bez nacisku — wybierze sam" },
             { id: "obca", etykieta: `Doradź kadrę ${krajDiaspory(kraj)?.dop ?? kraj}`, opis: "gra w silniejszej reprezentacji to większa wartość rynkowa" }]
          : [{ id: "zabiegaj", etykieta: "Zabiegaj o niego", opis: "osobista rozmowa selekcjonera i miejsce w kadrze" },
             { id: "czekaj", etykieta: "Nie naciskaj", opis: "decyzja należy do zawodnika" }];
        nowaDecyzja(s, {
          kod: "federacja", tytul: `Wybór federacji: ${pelne(z)}`,
          tekst: `Federacja ${krajDiaspory(kraj)?.dop ?? kraj} chce powołać ${dopOsoby(z)} (${z.wiek} l., ${s.kluby[z.klubId]?.nazwa ?? "bez klubu"}) do pierwszej reprezentacji. Zawodnik ma obywatelstwo polskie i ${krajDiaspory(kraj)?.przym ?? kraj}. Debiut w oficjalnym meczu pierwszej reprezentacji wiąże go z tą federacją — zmiana byłaby potem możliwa tylko raz i na ostrych warunkach.`,
          opcje, domyslna: mojZaw ? "neutralnie" : "czekaj", termin: tydzGry(s) + 2, dane: { zid: z.id, kraj, rola: mojZaw ? "klub" : "selekcjoner" },
        });
        out.push(`🛂 ${pelne(z)} stoi przed wyborem reprezentacji (Polska czy ${kraj}).${DOPISEK}`);
      } else rozstrzygnijFederacje(s, z, kraj, 0);
    }
  }
  // selekcjoner: przegląd zawodników z podwójnym obywatelstwem, których PZPN może powołać
  if (kat) {
    const kand = nieZdecydowani.filter((z) => !z.federacja && pasujeDoKat(z, kat)).sort((a, b) => b.umiej - a.umiej).slice(0, 4);
    if (kand.length) out.push(`🛂 Zawodnicy z podwójnym obywatelstwem, których możesz powołać (jeszcze nie wybrali federacji): ${kand.map((z) => `${pelne(z)} (${drugaFederacja(z)}, ${s.kluby[z.klubId!]?.nazwa ?? "—"})`).join(", ")}. Powołanie do kadr młodzieżowych ich nie wiąże — dopiero oficjalny mecz pierwszej reprezentacji.`);
  }
  // trener klubu: informacja o zawodnikach z podwójnym obywatelstwem w kadrze (raz na sezon)
  const moi = moj.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && !z.realny && !!drugaFederacja(z) && !z.federacja && z.wiek <= 23);
  if (moi.length && szansa(0.6)) out.push(`🛂 W kadrze masz ${moi.length === 1 ? "zawodnika" : "zawodników"} z podwójnym obywatelstwem: ${moi.map((z) => `${pelne(z)} (polskie i ${krajDiaspory(drugaFederacja(z))?.przym ?? drugaFederacja(z)})`).join(", ")}. Mogą grać dla Polski albo dla drugiego kraju — o wyborze przesądzi pierwszy oficjalny mecz pierwszej reprezentacji. PZPN może ich powoływać.`);
}

// ——— 2.1.21 (P100): postać kariery zawodnika sama wybiera federację (RGAS FIFA art. 5–9) — decyzja w jej sprawach
// osobistych (smaczki/decyzje: gracz wybiera; bez wyboru do terminu — AI postaci). Pozostali zawodnicy jak dotąd
// (szansa wg siły drugiej federacji i wpływu klubu/selekcjonera). Te same przepisy art. 9 dla wszystkich.
const postacKariery = (s: StanGry, z: Zawodnik) => s.karieraZawodnika?.zawodnikId === z.id;
export function decyzjaFederacjiZawodnika(s: StanGry, z: Zawodnik, kraj: string) {
  const dop = krajDiaspory(kraj)?.dop ?? kraj;
  decyzjaOsoby(s, z, osobaS(s, z), { kod: "prywatne", rodzaj: "federacjaWybor", tytul: "Wybór reprezentacji", dni: 7, opcje: [
    { kod: "pl", tekst: "Wybieram reprezentację Polski", skutki: {} },
    { kod: "obca", tekst: `Wybieram reprezentację ${dop}`, skutki: {} },
  ], opis: `Federacja ${dop} chce Cię powołać do pierwszej reprezentacji. Debiut w oficjalnym meczu pierwszej reprezentacji wiąże z federacją — zmiana później tylko raz i tylko na warunkach FIFA.` });
}
hakDecyzji("federacjaWybor", (s, z, _o, _d, op) => {
  const kraj = drugaFederacja(z); if (!kraj || z.federacja) return;
  wiescK(s, z.id, "🛂", rozstrzygnijFederacje(s, z, kraj, 0, op.kod === "pl" ? "pl" : "obca").replace(/^\S+\s/u, ""));
});
hakDecyzji("zmianaFederacji", (s, z, _o, _d, op) => {
  if (op.kod !== "wniosek" || z.federacja === "Polska" || z.zmianaFederacji) return;
  wiescK(s, z.id, "🛂", wykonajZmianeFederacji(s, z).replace(/^\S+\s/u, ""));
});

/** Jednorazowa zmiana federacji na Polskę (wniosek PZPN do FIFA). */
function zmianyFederacji(s: StanGry, out: string[]) {
  const kat = katSelekcjonera(s);
  for (const z of Object.values(s.zawodnicy)) {
    if (!z || !z.klubId || !z.federacja || z.federacja === "Polska" || !maObywatelstwoPolskie(z) || z.zmianaFederacji) continue;
    if (z.umiej < 68 || z.wiek > 30) continue;
    const k = z.kadraObca; if (k && k.ostatniASezon != null && s.sezon - k.ostatniASezon < 2) continue; // wciąż gra dla drugiego kraju
    if (!szansa(0.25)) continue;
    const przeszkoda = przeszkodaZmianyFederacji(z, "Polska", s.sezon);
    const mojZaw = z.klubId === s.mojKlub;
    if (kat === "A") {
      if (przeszkoda) { out.push(`🛂 ${pelne(z)} chciałby grać dla Polski, ale zmiana federacji jest niemożliwa: ${przeszkoda}.`); continue; }
      nowaDecyzja(s, {
        kod: "zmianaFederacji", tytul: `Zmiana federacji: ${pelne(z)}`,
        tekst: `${pelne(z)} (${z.wiek} l., ${s.kluby[z.klubId]?.nazwa}) grał dla ${krajDiaspory(z.federacja)?.dop ?? z.federacja}, ale nie ma tam już miejsca i chce reprezentować Polskę. Spełnia warunki jednorazowej zmiany federacji — wniosek składa PZPN, decyduje FIFA.`,
        opcje: [{ id: "wniosek", etykieta: "Złóż wniosek do FIFA" }, { id: "nie", etykieta: "Nie składaj" }], domyslna: "nie", termin: tydzGry(s) + 2, dane: { zid: z.id },
      });
      out.push(`🛂 Selekcjonerze: ${pelne(z)} może zmienić federację na Polskę.${DOPISEK}`);
    } else if (!przeszkoda && postacKariery(s, z)) {
      decyzjaOsoby(s, z, osobaS(s, z), { kod: "prywatne", rodzaj: "zmianaFederacji", tytul: "Gra dla Polski", dni: 7, opcje: [
        { kod: "wniosek", tekst: "Proszę PZPN o wniosek do FIFA — chcę grać dla Polski (zmiana tylko raz)", skutki: {} },
        { kod: "zostaje", tekst: `Zostaję przy reprezentacji ${krajDiaspory(z.federacja)?.dop ?? z.federacja}`, skutki: {} },
      ], opis: `Masz polskie obywatelstwo i spełniasz warunki jednorazowej zmiany federacji (maks. 3 mecze w pierwszej reprezentacji przed 21. urodzinami, bez turnieju finałowego, 3 lata przerwy). Wniosek składa PZPN, decyduje FIFA.` });
    } else if (!przeszkoda && szansa(0.5)) {
      const t = wykonajZmianeFederacji(s, z);
      if (mojZaw) out.push(t);
    } else if (mojZaw && przeszkoda) out.push(`🛂 ${pelne(z)} pytał o grę dla Polski, ale przepisy FIFA na to nie pozwalają: ${przeszkoda}.`);
  }
}
function wykonajZmianeFederacji(s: StanGry, z: Zawodnik): string {
  const przeszkoda = przeszkodaZmianyFederacji(z, "Polska", s.sezon);
  if (przeszkoda) return `❌ FIFA odrzuciła wniosek o zmianę federacji ${dopOsoby(z)}: ${przeszkoda}.`;
  z.zmianaFederacji = { z: z.federacja ?? "?", na: "Polska", sezon: s.sezon };
  z.federacja = "Polska";
  return `✅ FIFA zgodziła się na zmianę federacji: ${pelne(z)} może grać dla Polski (zmiana jednorazowa — już nie wróci do poprzedniej reprezentacji).`;
}

/** Wiązanie z Polską po oficjalnym meczu pierwszej reprezentacji (co tydzień, tylko zawodnicy z drugim obywatelstwem). */
function wiazaniePolska(s: StanGry, out: string[]) {
  const kat = katSelekcjonera(s);
  for (const id of s.kluby[s.mojKlub]?.zawodnicy ?? []) {
    const z = s.zawodnicy[id];
    if (!z || z.federacja || !drugaFederacja(z) || !zagralAPolska(z)) continue;
    z.federacja = "Polska";
    out.push(`🇵🇱 ${pelne(z)} zagrał w oficjalnym meczu reprezentacji Polski — jest już na stałe związany z PZPN (drugie obywatelstwo nie daje mu prawa gry dla innego kraju).`);
  }
  if (kat) for (const z of Object.values(s.zawodnicy)) if (z && !z.federacja && !z.realny && z.klubId !== s.mojKlub && zagralAPolska(z) && drugaFederacja(z)) z.federacja = "Polska";
}

// ————————————————————————————————————————— #15 szkolony w PZPN —————————————————————————————————————————

/** Przeliczenie statusu „szkolony w klubach PZPN” cudzoziemców (raz na sezon). */
export function przeliczSzkolonych(s: StanGry): number {
  const st = stanL2R(s);
  st.szkolonySezon = s.sezon;
  const polskie = new Set(Object.values(s.kluby).map((k) => k.nazwa));
  let ile = 0;
  for (const z of Object.values(s.zawodnicy)) {
    if (!z || maObywatelstwoPolskie(z) || z.wiek > 23) { if (z?.szkolonyPZPN) z.szkolonyPZPN = undefined; continue; }
    const rokUr = z.dataUr ? Number(z.dataUr.slice(-4)) || s.sezon - z.wiek : s.sezon - z.wiek;
    const ok = szkolonyWPzpn(z.kariera ?? [], (n) => polskie.has(n), rokUr, s.sezon);
    z.szkolonyPZPN = ok || undefined; if (ok) ile++;
  }
  return ile;
}
/** Opis przepisu o młodzieżowcu dla ligi gracza (ekran „Sprawy związkowe”). */
export function opisMlodziezowca(s: StanGry): string {
  const k = s.kluby[s.mojKlub]; const p = k?.poziom ?? 9;
  const rocznik = s.sezon - 20;
  if (p === 1) return `Ekstraklasa: nie ma obowiązku gry młodzieżowcem — program nagradza kluby za minuty zawodników z obywatelstwem polskim (rocznik ${rocznik} i młodsi).`;
  if (p <= 4) return `${p === 2 ? "1. Liga: 1 młodzieżowiec" : `${p === 3 ? "2. Liga" : "3. Liga"}: 2 młodzieżowców`} przez cały mecz. Młodzieżowiec = obywatel polski (także z drugim obywatelstwem), rocznik ${rocznik} i młodsi. Cudzoziemiec wyszkolony w Polsce się nie liczy. Gdy kontuzji dozna młodzieżowiec-bramkarz, można go zmienić na bramkarza starszego — wymóg zmniejsza się o jednego.`;
  const zp = zpnSciezki(s.sciezka);
  if (ZPN_MLODZIEZOWIEC_SZKOLONY.has(zp.kod)) return `${zp.mian}: młodzieżowcem jest zawodnik z rocznika ${rocznik} i młodszy z obywatelstwem polskim albo cudzoziemiec szkolony w klubach PZPN (co najmniej 3 sezony między 15. a 21. rokiem życia).`;
  return zp.mlodziezowiecPolak ? `${zp.mian}: młodzieżowcem jest zawodnik z rocznika ${rocznik} i młodszy z obywatelstwem polskim.` : `${zp.mian}: młodzieżowcem jest zawodnik z rocznika ${rocznik} i młodszy (bez wymogu obywatelstwa).`;
}

// ————————————————————————————————————————— #22 fuzja klubu gracza —————————————————————————————————————————

const dlugTyg = (s: StanGry) => (s as unknown as { _lista2?: { dlugTyg?: number } })._lista2?.dlugTyg ?? 0;

function partnerFuzji(s: StanGry): string | null {
  const moj = s.kluby[s.mojKlub]; const woj = wojKlubu(moj);
  const ok = (id: string) => { const k = s.kluby[id]; return !!k && id !== s.mojKlub && !k.rezerwaDla && !k.rezerwaId && !k.wycofany && !k.wlasny && !k.pozaLiga && !k.pozaPiramida && (!woj || wojKlubu(k) === woj); };
  // liga niżej (najchętniej), ewentualnie ta sama; liga partnera nie może być najniższą w grze (miejsce musi dać się uzupełnić)
  for (const j of [moj.poziom, moj.poziom - 1]) {
    if (j < 0 || j >= s.ligi.length - 1) continue;
    const kand = (s.ligi[j]?.kluby ?? []).filter(ok);
    if (!kand.length) continue;
    const wMiescie = kand.filter((id) => s.kluby[id].miasto === moj.miasto);
    return wMiescie.length ? wybierz(wMiescie) : wybierz(kand);
  }
  return null;
}

function propozycjaFuzji(s: StanGry, r: number, n: number, out: string[]) {
  const st = stanL2R(s); const moj = s.kluby[s.mojKlub];
  if (!moj || moj.poziom < 5 || moj.rezerwaDla || st.fuzjaGracza?.sezon === s.sezon) return;
  if (r < Math.ceil(n * 0.4) || r > n - 3 || (st.fuzjaProp != null && s.sezon - st.fuzjaProp < 2)) return;
  if (st.decyzje.some((d) => d.kod === "fuzja")) return;
  const kryzys = moj.kasa < 0 && dlugTyg(s) >= 4;
  if (!kryzys || !szansa(0.25)) return;
  const b = partnerFuzji(s); if (!b) return;
  st.fuzjaProp = s.sezon;
  const kb = s.kluby[b];
  const wklad = Math.max(5000, Math.round(Math.min(-moj.kasa * 0.6, 60000) / 500) * 500);
  nowaDecyzja(s, {
    kod: "fuzja", tytul: `Fuzja ${zKlubem(kb.nazwa)}?`,
    tekst: `Klub ma zaległości od ${dlugTyg(s)} tygodni. Działacze ${dopKlubu(kb.nazwa)} (${s.ligi[kb.poziom - 1]?.nazwa ?? ""}) proponują połączenie klubów po sezonie: ${moj.nazwa} zachowa nazwę, herb i miejsce w lidze, przejmie zawodników i majątek partnera — ale też jego zobowiązania. Partner i gmina od razu dołożą ok. ${zl(wklad)} na spłatę zaległości. Potrzebne są uchwały walnych zebrań obu klubów i zgoda związku; wierzyciele mają 30 dni na zgłoszenie roszczeń. Miejsce ${dopKlubu(kb.nazwa)} w jego lidze przepadnie.`,
    opcje: [{ id: "tak", etykieta: "Zgoda na fuzję", opis: `+${zl(wklad)} teraz, połączenie po sezonie` }, { id: "nie", etykieta: "Odrzuć", opis: "klub radzi sobie sam" }],
    domyslna: "nie", termin: tydzGry(s, r) + 3, dane: { b, wklad },
  });
  out.push(`🤝 Propozycja fuzji ${zKlubem(kb.nazwa)}.${DOPISEK}`);
}

/** Wykonanie fuzji zatwierdzonej przez gracza (wołane z sezon.ts przed przejściem awansów/spadków). Ustawia fuzjeB jak przy
 *  fuzji AI (klub B zwalnia miejsce, uzupełniane kolejną drużyną z ligi niżej). Zwraca komunikat albo null. */
export function wykonajFuzjeGracza(s: StanGry, fuzjeB: Map<string, string>): string | null {
  const st = s.lista2Reszta; const f = st?.fuzjaGracza;
  if (!st || !f || f.sezon !== s.sezon) return null;
  st.fuzjaGracza = undefined;
  const a = s.kluby[f.a], b = s.kluby[f.b];
  const jB = s.ligi.findIndex((l) => l.kluby.includes(f.b));
  if (!a || !b || f.a !== s.mojKlub || b.wycofany || jB < 0 || jB >= s.ligi.length - 1) {
    const t = `🤝 Fuzja z ${b ? narzKlubu(b.nazwa) : "partnerem"} nie doszła do skutku (zmieniła się sytuacja klubów).`;
    zapiszHistorie(st, s.sezon, t); return t;
  }
  const jA = s.ligi.findIndex((l) => l.kluby.includes(f.a));
  fuzjeB.set(f.b, f.a);
  const t = polaczKluby(s, f.a, f.b, s.ligi[jA]?.nazwa ?? "", s.ligi[jB].nazwa);
  zapiszHistorie(st, s.sezon, t);
  return t;
}

// ————————————————————————————————————————— #127 umowy „za mecz” —————————————————————————————————————————

export { UDZIAL_ROLI, umowaZaMeczDostepna, ustawUmoweZaMecz } from "./zaMecz";

function rozliczZaMecz(s: StanGry) {
  const st = stanL2R(s); const moj = s.kluby[s.mojKlub]; if (!moj) return;
  if (!st.zaMecz || st.zaMecz.sezon !== s.sezon) st.zaMecz = { sezon: s.sezon, wyplacono: 0, wystepy: 0 };
  for (const id of moj.zawodnicy) {
    const z = s.zawodnicy[id]; if (!z?.umowaZaMecz) continue;
    let licz = z.zaMeczLicz ?? z.mecze; if (z.mecze < licz) licz = 0; // nowy sezon — licznik meczów wyzerowany
    const wyst = Math.max(0, z.mecze - licz);
    if (wyst) { const kw = wyst * z.umowaZaMecz; moj.kasa -= kw; st.zaMecz.wyplacono += kw; st.zaMecz.wystepy += wyst; }
    z.zaMeczLicz = z.mecze;
  }
}

// ————————————————————————————————————————— #161 licencje trenerów akademii —————————————————————————————————————————

export const RANGA_LICENCJI: Record<LicencjaTrenera, number> = { "Grassroots C": 0, "UEFA C": 1, "UEFA B": 2, "UEFA Youth B": 3, "UEFA A": 4, "UEFA Elite Youth A": 5, "UEFA PRO": 6 };
/** Wymagane licencje wg roli (podręcznik licencyjny Ekstraklasy P.10–P.11; CLJ — U-15–U-19). */
export function licencjaSpelnia(rola: RolaAkademii, l: LicencjaTrenera): boolean {
  const r = RANGA_LICENCJI[l];
  if (rola === "koordynator") return l === "UEFA Elite Youth A" || l === "UEFA PRO";
  if (rola === "U19" || rola === "U17") return r >= 4; // UEFA Elite Youth A albo UEFA A (i wyżej)
  if (rola === "U15") return r >= 3; // UEFA Youth B albo A
  return r >= 1; // U-13, U-10: UEFA C
}
export const WYMOG_ROLI: Record<RolaAkademii, string> = { koordynator: "UEFA Elite Youth A", U19: "UEFA Elite Youth A lub UEFA A", U17: "UEFA Elite Youth A lub UEFA A", U15: "UEFA Youth B lub UEFA A", U13: "UEFA C", U10: "UEFA C" };
const NAZWA_ROLI: Record<RolaAkademii, string> = { koordynator: "koordynator szkolenia", U19: "trener U-19", U17: "trener U-17", U15: "trener U-15", U13: "trener U-13", U10: "trener U-10" };
const KURS: Record<RolaAkademii, { licencja: LicencjaTrenera; koszt: number; tyg: number }> = {
  koordynator: { licencja: "UEFA Elite Youth A", koszt: 16000, tyg: 14 }, U19: { licencja: "UEFA Elite Youth A", koszt: 16000, tyg: 14 }, U17: { licencja: "UEFA Elite Youth A", koszt: 16000, tyg: 14 },
  U15: { licencja: "UEFA Youth B", koszt: 7000, tyg: 10 }, U13: { licencja: "UEFA C", koszt: 2500, tyg: 6 }, U10: { licencja: "UEFA C", koszt: 2500, tyg: 6 },
};
const PENSJA_LIC: Record<LicencjaTrenera, number> = { "Grassroots C": 2500, "UEFA C": 3200, "UEFA B": 4200, "UEFA Youth B": 4800, "UEFA A": 6500, "UEFA Elite Youth A": 7500, "UEFA PRO": 11000 };

const wCLJ = (s: StanGry) => { const k = s.kluby[s.mojKlub]; return !!k && (k.juniorPoziom ?? k.poziom) <= 2; };
const akademiaObjeta = (s: StanGry) => { const k = s.kluby[s.mojKlub]; return !!k && !k.rezerwaDla && (k.poziom === 1 || wCLJ(s)); };
function roleWymagane(s: StanGry): RolaAkademii[] {
  const k = s.kluby[s.mojKlub];
  const r: RolaAkademii[] = ["U19", "U17", "U15"];
  if (k.poziom === 1) r.unshift("koordynator"), r.push("U13", "U10");
  return r;
}
function nowyTrener(s: StanGry, ak: AkademiaL2R, rola: RolaAkademii, licencja: LicencjaTrenera): TrenerAkademii {
  const klub = s.kluby[s.mojKlub];
  const wiek = losInt(29, 58);
  const t = nowaTozsamosc(s, klub, `akademiaL2R:${klub.id}:${++ak.licznik}`, { wiek, rola: "trener" });
  return { id: `ta${klub.id}_${ak.licznik}`, imie: t.imie, nazwisko: t.nazwisko, dna: t.dna, rola, licencja, wiek, pensja: PENSJA_LIC[licencja] };
}
function utworzAkademie(s: StanGry): AkademiaL2R {
  const ak: AkademiaL2R = { klubId: s.mojKlub, trenerzy: [], naruszenia: 0, licznik: 0 };
  for (const rola of roleWymagane(s)) {
    const wymog: LicencjaTrenera = rola === "koordynator" ? "UEFA Elite Youth A" : rola === "U19" || rola === "U17" ? (szansa(0.6) ? "UEFA Elite Youth A" : "UEFA A") : rola === "U15" ? (szansa(0.5) ? "UEFA Youth B" : "UEFA A") : "UEFA C";
    const brak: LicencjaTrenera = rola === "U15" ? "UEFA B" : rola === "U13" || rola === "U10" ? "Grassroots C" : "UEFA B";
    ak.trenerzy.push(nowyTrener(s, ak, rola, szansa(0.82) ? wymog : brak));
  }
  return ak;
}
/** Akademia klubu gracza (tworzona przy pierwszym użyciu, gdy klub podlega wymogom). */
export function akademiaL2R(s: StanGry): AkademiaL2R | undefined {
  if (!akademiaObjeta(s)) return undefined;
  const st = stanL2R(s);
  if (!st.akademia || st.akademia.klubId !== s.mojKlub) st.akademia = utworzAkademie(s);
  for (const rola of roleWymagane(s)) if (!st.akademia.trenerzy.some((t) => t.rola === rola)) st.akademia.trenerzy.push(nowyTrener(s, st.akademia, rola, rola === "U13" || rola === "U10" ? "UEFA C" : "UEFA A"));
  return st.akademia;
}
export const brakiLicencji = (ak: AkademiaL2R) => ak.trenerzy.filter((t) => !licencjaSpelnia(t.rola, t.licencja));

/** Łatka 1.19: czy o tym trenerze klub jeszcze decyduje (decyzja z terminem w toku). */
const decyzjaOczekuje = (st: StanL2R, t: TrenerAkademii) => st.decyzje.some((d) => d.kod === "licencjaAkademii" && String(d.dane.tid) === t.id);
/** Łatka 1.19: koordynator szkolenia z licencją spełniającą wymóg drużyny (może być wpisany do protokołu meczu CLJ). */
export function zastepcaWProtokole(ak: AkademiaL2R, t: TrenerAkademii): TrenerAkademii | undefined {
  return ak.trenerzy.find((o) => o.id !== t.id && o.rola === "koordynator" && licencjaSpelnia(t.rola, o.licencja));
}
/** Łatka 1.19: walkower 0:3 w ostatnim rozegranym meczu drużyny juniorów klubu gracza w CLJ (U-19 / U-17). Zwraca opis albo null. */
export function walkowerCLJ(s: StanGry, rola: RolaAkademii): string | null {
  if (rola !== "U19" && rola !== "U17") return null; // CLJ U-15 nie jest rozgrywana w grze
  const liga = s.juniorRozgrywki?.ligi.find((l) => l.kat === rola && l.kluby.includes(s.mojKlub)); if (!liga) return null;
  for (let i = liga.wyniki.length - 1; i >= 0; i--) {
    const w = (liga.wyniki[i] ?? []).find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub); if (!w) continue;
    const dom = w.dom === s.mojKlub; const przed = `${w.gd}:${w.gg}`;
    w.gd = dom ? 0 : 3; w.gg = dom ? 3 : 0;
    const ryw = s.kluby[dom ? w.gosc : w.dom]?.nazwa ?? "rywal";
    return `${i + 1}. kolejka, z ${ryw}: na boisku ${przed}, w tabeli ${dom ? "0:3" : "3:0"}`;
  }
  return null;
}

function tydzienAkademii(s: StanGry, r: number, n: number, out: string[]) {
  const st = stanL2R(s);
  const ak = akademiaL2R(s);
  if (!ak) { if (st.akademia && st.akademia.klubId === s.mojKlub && r === 0) st.akademia = undefined; return; }
  const moj = s.kluby[s.mojKlub]; const tydz = tydzGry(s, r);
  if (r === 0 && ak.sezonKontroli !== s.sezon) { ak.naruszenia = 0; ak.sezonKontroli = s.sezon; }
  for (const t of ak.trenerzy) if (t.kurs && t.kurs.doTyg <= tydz) {
    t.licencja = t.kurs.licencja; t.pensja = Math.max(t.pensja, PENSJA_LIC[t.licencja]); t.kurs = undefined;
    out.push(`🎓 ${imieINazwisko(t)} (${NAZWA_ROLI[t.rola]}) ukończył kurs i ma licencję ${t.licencja}.`);
  }
  const braki = brakiLicencji(ak);
  if (r === 0 && wCLJ(s)) out.push(braki.length
    ? `🎓 Juniorzy grają w Centralnej Lidze Juniorów, a PZPN wymaga na każdym meczu trenera z odpowiednią licencją (U-17 i U-19: UEFA Elite Youth A lub UEFA A). Brakuje uprawnień: ${braki.map((t) => `${NAZWA_ROLI[t.rola]} ${imieINazwisko(t)} (${t.licencja})`).join(", ")}.`
    : `🎓 Juniorzy grają w Centralnej Lidze Juniorów — trenerzy U-15, U-17 i U-19 mają wymagane licencje (U-17 i U-19: UEFA Elite Youth A lub UEFA A).`);
  if (!braki.length) return;
  // decyzja (jedna naraz)
  if (!st.decyzje.some((d) => d.kod === "licencjaAkademii")) {
    const t = braki.find((x) => !x.kurs);
    if (t && (t.zwloka ?? 0) >= 1) { // łowca N30: zamiast tej samej decyzji co 2 tygodnie — jedna eskalacja: dyrektor akademii zapisuje trenera na kurs (licencja klubu zagrożona)
      const k = KURS[t.rola]; s.kluby[s.mojKlub].kasa -= k.koszt; t.kurs = { licencja: k.licencja, doTyg: tydz + k.tyg };
      out.push(`⚠ Akademia: ${imieINazwisko(t)} (${NAZWA_ROLI[t.rola]}) wciąż bez wymaganej licencji ${WYMOG_ROLI[t.rola]} — dyrektor akademii, w trosce o licencję klubu, zapisał go na kurs ${k.licencja} (${zl(k.koszt)}, ok. ${k.tyg} tyg.). Do końca kursu na meczach CLJ grozi kara finansowa.`);
    } else if (t) {
      const kurs = KURS[t.rola];
      nowaDecyzja(s, {
        kod: "licencjaAkademii", tytul: `Licencja: ${NAZWA_ROLI[t.rola]}`,
        tekst: `${imieINazwisko(t)} (${NAZWA_ROLI[t.rola]}) ma licencję ${t.licencja}, a wymagana jest ${WYMOG_ROLI[t.rola]}. ${t.rola === "U19" || t.rola === "U17" || t.rola === "U15" ? "W Centralnej Lidze Juniorów za mecz bez uprawnionego trenera grozi kara: najpierw 1500 zł, potem 3000 zł, a od trzeciego razu walkower." : "Brak wymaganych licencji obniża ocenę w procesie licencyjnym klubu."}`,
        opcje: [
          { id: "kurs", etykieta: `Wyślij na kurs (${zl(kurs.koszt)})`, opis: `licencja ${kurs.licencja} za ok. ${kurs.tyg} tyg. — do tego czasu brak trwa` },
          { id: "zatrudnij", etykieta: "Zatrudnij trenera z licencją", opis: `odprawa i wyższa pensja — od razu zgodnie z wymogami` },
          { id: "nic", etykieta: "Na razie nic", opis: "ryzyko kar" },
        ],
        domyslna: "nic", termin: tydz + 2, dane: { tid: t.id },
      });
      out.push(`🎓 Trener akademii bez wymaganej licencji (${NAZWA_ROLI[t.rola]}).${DOPISEK}`);
    }
  }
  // kontrola na meczu CLJ (delegat sprawdza protokół)
  // Łatka 1.19 (pkt 20, łowca N14): (1) trener, o którym klub właśnie decyduje (decyzja z terminem), nie jest jeszcze
  // karany — kara dopiero po terminie decyzji; (2) jeśli w akademii jest koordynator z licencją spełniającą wymóg tej
  // drużyny, dyrektor wpisuje go do protokołu (regulamin wymaga trenera z licencją na meczu, nie konkretnej osoby);
  // (3) walkower naprawdę trafia do tabeli CLJ (wynik ostatniego meczu drużyny 0:3), a nie tylko do wiadomości.
  const bezCLJ = braki.filter((t) => t.rola === "U19" || t.rola === "U17" || t.rola === "U15");
  if (wCLJ(s) && bezCLJ.length && r >= 1 && r < n && szansa(0.45)) {
    const t = bezCLJ.find((x) => !decyzjaOczekuje(st, x) && !zastepcaWProtokole(ak, x));
    const zast = bezCLJ.find((x) => !decyzjaOczekuje(st, x) && zastepcaWProtokole(ak, x));
    if (!t && zast && ak.zastepstwoSezon !== s.sezon) {
      ak.zastepstwoSezon = s.sezon; const z = zastepcaWProtokole(ak, zast)!;
      out.push(`🎓 Mecze CLJ (${zast.rola.replace("U", "U-")}): do protokołu wpisany jest ${NAZWA_ROLI[z.rola]} ${imieINazwisko(z)} (${z.licencja}) — wymóg licencji spełniony, dopóki ${imieINazwisko(zast)} nie ma uprawnień.`);
    }
    if (t) {
      ak.naruszenia++;
      const kara = ak.naruszenia === 1 ? 1500 : ak.naruszenia === 2 ? 3000 : 0;
      if (kara) moj.kasa -= kara;
      const wo = kara ? null : walkowerCLJ(s, t.rola);
      const tekst = kara
        ? `⚖️ Mecz CLJ (${t.rola.replace("U", "U-")}) bez trenera z wymaganą licencją — Wydział Gier nałożył karę ${zl(kara)}.${ak.naruszenia === 2 ? " Kolejne naruszenie oznacza walkower." : ""}`
        : `⚖️ Kolejny mecz CLJ (${t.rola.replace("U", "U-")}) bez trenera z wymaganą licencją — mecz zweryfikowany jako walkower 0:3 na niekorzyść ${dopKlubu(moj.nazwa)}${wo ? ` (${wo})` : ""}.`;
      out.push(tekst); zapiszHistorie(st, s.sezon, tekst);
    }
  }
  // Ekstraklasa: ocena w procesie licencyjnym na kolejny sezon
  if (moj.poziom === 1 && r === Math.ceil(n * 0.75)) {
    const inne = braki.filter((t) => t.rola === "koordynator" || t.rola === "U13" || t.rola === "U10");
    if (inne.length) { const tekst = `📋 Komisja ds. Licencji Klubowych: w akademii brakuje wymaganych licencji (${inne.map((t) => NAZWA_ROLI[t.rola]).join(", ")}). Klub dostał licencję z nadzorem — braki trzeba uzupełnić przed nowym sezonem.`; out.push(tekst); zapiszHistorie(st, s.sezon, tekst); }
  }
}

// ————————————————————————————————————————— decyzje —————————————————————————————————————————

/** Decyzja gracza (albo domyślna po terminie). Zwraca komunikat rozstrzygnięcia. */
export function podejmijDecyzjeL2R(s: StanGry, id: string, opcja: string): string {
  const st = stanL2R(s);
  const d = st.decyzje.find((x) => x.id === id); if (!d) return "Ta sprawa jest już zamknięta.";
  st.decyzje = st.decyzje.filter((x) => x.id !== id);
  let t = "";
  if (d.kod === "federacja") {
    const z = s.zawodnicy[String(d.dane.zid)]; const kraj = String(d.dane.kraj);
    if (!z) t = "Zawodnik zniknął z rozgrywek — sprawa nieaktualna.";
    else {
      const wplyw = opcja === "polska" ? 0.2 : opcja === "obca" ? -0.25 : opcja === "zabiegaj" ? 0.22 : 0;
      t = rozstrzygnijFederacje(s, z, kraj, wplyw);
    }
  } else if (d.kod === "zmianaFederacji") {
    const z = s.zawodnicy[String(d.dane.zid)];
    t = !z ? "Zawodnik zniknął z rozgrywek — sprawa nieaktualna." : opcja === "wniosek" ? wykonajZmianeFederacji(s, z) : `PZPN nie złożył wniosku o zmianę federacji ${dopOsoby(z)}.`;
  } else if (d.kod === "fuzja") {
    const b = String(d.dane.b), wklad = Number(d.dane.wklad) || 0; const kb = s.kluby[b];
    if (opcja === "tak" && kb && !kb.wycofany) {
      s.kluby[s.mojKlub].kasa += wklad;
      st.fuzjaGracza = { a: s.mojKlub, b, sezon: s.sezon };
      t = `🤝 Walne zebrania obu klubów przegłosowały fuzję ${zKlubem(kb.nazwa)}. Wpłynęło ${zl(wklad)} na spłatę zaległości; połączenie nastąpi po sezonie (związek zatwierdził, wierzyciele zgłaszają roszczenia w ciągu 30 dni).`;
    } else t = `Odrzucono fuzję z ${kb ? narzKlubu(kb.nazwa) : "partnerem"}.`;
  } else if (d.kod === "licencjaAkademii") {
    const ak = st.akademia; const tr = ak?.trenerzy.find((x) => x.id === String(d.dane.tid));
    const moj = s.kluby[s.mojKlub];
    if (!ak || !tr) t = "Sprawa nieaktualna.";
    else if (opcja === "kurs") { const k = KURS[tr.rola]; moj.kasa -= k.koszt; tr.kurs = { licencja: k.licencja, doTyg: tydzGry(s) + k.tyg }; t = `🎓 ${imieINazwisko(tr)} zaczyna kurs ${k.licencja} (${zl(k.koszt)}, ok. ${k.tyg} tyg.).`; }
    else if (opcja === "zatrudnij") {
      const lic: LicencjaTrenera = tr.rola === "koordynator" ? "UEFA Elite Youth A" : tr.rola === "U19" || tr.rola === "U17" ? "UEFA Elite Youth A" : tr.rola === "U15" ? "UEFA Youth B" : "UEFA C";
      const nowy = nowyTrener(s, ak, tr.rola, lic); const odprawa = Math.round(tr.pensja * 2);
      moj.kasa -= odprawa; ak.trenerzy = ak.trenerzy.map((x) => (x.id === tr.id ? nowy : x));
      t = `🎓 Nowy ${NAZWA_ROLI[tr.rola]}: ${imieINazwisko(nowy)} (${lic}). ${imieINazwisko(tr)} odchodzi (odprawa ${zl(odprawa)}).`;
    } else { tr.zwloka = (tr.zwloka ?? 0) + 1; t = `${imieINazwisko(tr)} pracuje dalej bez wymaganej licencji.`; }
  }
  zapiszHistorie(st, s.sezon, t);
  return t;
}

/** Hak tygodniowy (sezon.ts). `r` — numer kolejki (0 = początek sezonu), `n` — liczba kolejek ligi gracza. */
export function tydzienL2R(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  if (!s.kluby[s.mojKlub]) return out;
  const st = stanL2R(s); const tydz = tydzGry(s, r);
  for (const d of [...st.decyzje]) if (d.termin <= tydz) out.push(`⏱ ${d.tytul} — minął termin, decyzja domyślna: ${podejmijDecyzjeL2R(s, d.id, d.domyslna)}`);
  if (st.szkolonySezon !== s.sezon) przeliczSzkolonych(s);
  wiazaniePolska(s, out);
  if (r === Math.ceil(n / 3)) federacjeSezonu(s, out);
  if (r === Math.ceil((2 * n) / 3)) zmianyFederacji(s, out);
  propozycjaFuzji(s, r, n, out);
  rozliczZaMecz(s);
  tydzienAkademii(s, r, n, out);
  return out;
}

/** Liczba spraw czekających na decyzję (np. znaczek w menu). */
export const sprawyDoDecyzji = (s: StanGry) => s.lista2Reszta?.decyzje.length ?? 0;

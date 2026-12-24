// #18 Trener tymczasowy po zwolnieniu (kluby AI). W polskiej piłce po zwolnieniu drużynę bardzo często prowadzi
// do czasu zatrudnienia następcy asystent, trener rezerw albo drużyny U-19 (w niższych ligach — trener juniorów, kierownik,
// dyrektor sportowy). Realia licencyjne:
//  • licencja klubowa (Ekstraklasa, I liga — Podręcznik Licencyjny PZPN, wzorowany na przepisach licencyjnych UEFA):
//    gdy funkcja pierwszego trenera zwolni się w trakcie sezonu, klub ma maksymalnie 30 dni na zatrudnienie trenera
//    z wymaganą licencją (UEFA Pro) — tymczasowy z niższą licencją prowadzi drużynę w tym okresie bez kary;
//    P112 (2.1.18): poprawione z 60 na 30 dni — Podręcznik licencyjny I ligi 2025/26 i następne, P.21 ust. 2 (60 dni dotyczy
//    pozostałych funkcji personelu; trener pierwszego zespołu — najwyżej 30 dni; zastępuje go jedynie pierwszy asystent);
//  • II–IV liga i ligi ZPN: wydział gier/komisja dopuszcza warunkowo trenera z licencją o stopień niższą (zwykle do końca
//    rundy, często pod warunkiem zapisu na kurs); bez uprawnień — kary finansowe za każdy mecz (taryfikator związku);
//  • po okresie: zarząd zatrudnia następcę z rynku albo — gdy wyniki się poprawiły — „z tymczasowego na stałe”.
// Hak: sezon.ts → trenerzyWTrakcie (zwolnienie AI i tydzień tymczasowych). Osoby: wygenerowane (DNA z trwałego id — dna.ts).
import { zajmijWSwiecie } from "../osobyGenerowane/indeks";
import { obsadzWakat, osobaTreneraZajeta, uwolnijTrenera } from "../../data/trenerzy";
import { IMIONA, NAZWISKA } from "../../data/nazwy";
import { bezImiennika, imiennikRealnej } from "../osobyGenerowane/bariera";
import { wolneImieWSwiecie } from "../osobyGenerowane/unikalnosc";
import { wymaganaLicencja, type Licencja } from "../licencje";
import { TYMCZASOWY_TRENER_DNI, kolejkiZDni } from "../uprawnieniaTrenera"; // P112
import { losInt, szansa, wybierz } from "../losuj";
import type { Klub, StanGry } from "../types";
import { wLidze } from "../audyt2026/ligi"; // odmiana nazwy ligi (miejscownik)
import { RANGA_LIC, stanKaruzeli, wiad, wariant } from "./stan";
import { dopLigi } from "../generatorAwansowSpadkow/tekst"; // dopełniacz nazwy ligi („dla Betclic 1. Ligi”)
import { notujZmianeTrenera } from "../kronikaSwiata/stan"; // punkt 43: kronika żywego świata (1.13) widzi też trenerów tymczasowych
import type { RolaTymczasowego, TrenerTymczasowy, ZgodaLicencyjna } from "./typy";

const ROLA_TXT: Record<RolaTymczasowego, string> = {
  asystent: "dotychczasowy asystent", rezerwy: "trener drugiego zespołu", u19: "trener zespołu U-19", dyrektor: "dyrektor sportowy",
  juniorzy: "trener juniorów", kierownik: "kierownik drużyny z licencją trenerską", bramkarzy: "trener bramkarzy",
};
const LIC: Licencja[] = ["C", "B", "A", "PRO"];
const nizej = (l: Licencja, o = 1): Licencja => LIC[Math.max(0, RANGA_LIC[l] - o)];

/** Punkty i mecze klubu w lidze (bez liczenia całej tabeli). */
export function bilansKlubu(s: StanGry, klubId: string): { pkt: number; m: number } {
  const k = s.kluby[klubId]; const l = k ? s.ligi[k.poziom - 1] : undefined;
  let pkt = 0, m = 0;
  for (const kol of l?.wyniki ?? []) for (const w of kol) {
    if (w.anulowany || (w.dom !== klubId && w.gosc !== klubId)) continue;
    m++; const my = w.dom === klubId ? w.gd : w.gg, oni = w.dom === klubId ? w.gg : w.gd;
    pkt += my > oni ? 3 : my === oni ? 1 : 0;
  }
  return { pkt, m };
}
const ileKolejekLigi = (s: StanGry, k: Klub) => s.ligi[k.poziom - 1]?.terminarz.length || 30;

function rolaDla(k: Klub): RolaTymczasowego {
  if (k.poziom <= 3) return wybierz<RolaTymczasowego>(k.rezerwaId ? ["asystent", "asystent", "rezerwy", "u19"] : ["asystent", "asystent", "u19", "bramkarzy"]);
  if (k.poziom <= 5) return wybierz<RolaTymczasowego>(k.rezerwaId ? ["asystent", "rezerwy", "dyrektor", "juniorzy"] : ["asystent", "asystent", "dyrektor", "juniorzy"]);
  return wybierz<RolaTymczasowego>(["asystent", "juniorzy", "kierownik", "juniorzy"]);
}

/** Status licencyjny tymczasowego. */
function zgodaDla(poziom: number, ma: Licencja, wym: Licencja): ZgodaLicencyjna {
  const roznica = RANGA_LIC[wym] - RANGA_LIC[ma];
  if (roznica <= 0) return "ok";
  if (poziom <= 2) return "60dni";
  return roznica === 1 ? "warunkowa" : "brak";
}
/** Kara związku za mecz bez trenera z uprawnieniami (taryfikator — od Ekstraklasy do klasy B). */
const KARA_MECZ = [25000, 12000, 5000, 2500, 1200, 600, 400, 250, 150];

function noweNazwisko(s: StanGry, klubId: string): { imie: string; nazwisko: string } {
  let o = { imie: "", nazwisko: "" };
  for (let p = 0; p < 30; p++) {
    o = bezImiennika(wybierz(IMIONA), wybierz(NAZWISKA), () => wybierz(IMIONA), () => wybierz(NAZWISKA));
    if (!osobaTreneraZajeta(s, o.imie, o.nazwisko)) return o; // także nie imiennik trenera z rynku (zatrudniony później = dwa kluby)
  }
  // sesja 7 (B4, 2.1.22): pule wyczerpane — wolne imię z szerszych pul gry (jak data/trenerzy.ts), deterministycznie z klucza; nigdy
  // imiennik prawdziwej osoby ani zajęte w świecie (dawniej: losowe imię bez kontroli — po wczytaniu straż zmieniała imię, id i DNA)
  const wolne = (w: { imie: string; nazwisko: string } | null | undefined) => !!w && !imiennikRealnej(w.imie, w.nazwisko) && !osobaTreneraZajeta(s, w.imie, w.nazwisko);
  for (let p = 0; p < 20; p++) { const w = wolneImieWSwiecie(s, `tymczasowy:${klubId}:${s.sezon}:${s.kolejka}${p ? `#${p}` : ""}`, o); if (wolne(w)) return w!; }
  return o; // praktycznie nieosiągalne (szerokie pule wyczerpane) — imię z bariery (bez imiennika prawdziwej osoby)
}

/** Nadaje klubowi trenera tymczasowego (po zwolnieniu albo odejściu trenera). Zwraca rekord. */
export function przydzielTymczasowego(s: StanGry, klub: Klub, poprzednik: string, kolejekMax?: number): TrenerTymczasowy {
  const K = stanKaruzeli(s);
  const wym = wymaganaLicencja(klub.poziom, s.ligi[klub.poziom - 1]?.nazwa, s.sciezka);
  const rola = rolaDla(klub);
  // licencja: asystenci szczebla centralnego zwykle mają UEFA A (czasem Pro), niżej — o stopień poniżej wymogu
  const lic: Licencja = szansa(rola === "asystent" ? 0.3 : 0.15) ? wym : szansa(0.85) ? nizej(wym) : nizej(wym, 2);
  const os = noweNazwisko(s, klub.id);
  const n = ileKolejekLigi(s, klub);
  const ile = kolejekMax ?? (s.kolejka / n > 0.78 ? n - s.kolejka : losInt(1, 6));
  const b = bilansKlubu(s, klub.id);
  const t: TrenerTymczasowy = {
    klubId: klub.id, imie: os.imie, nazwisko: os.nazwisko, wiek: losInt(31, 58), rola, licencja: lic, wymagana: wym, zgoda: zgodaDla(klub.poziom, lic, wym),
    sezon: s.sezon, odKolejki: s.kolejka, doKolejki: Math.min(n, s.kolejka + Math.max(1, ile)), pktStart: b.pkt, mStart: b.m,
    ppgPoprzednika: b.m ? b.pkt / b.m : 1, poprzednik,
  };
  K.tymczasowi[klub.id] = t;
  zajmijWSwiecie(s, t.imie, t.nazwisko); // 2.1.18: indeks świata (osobyGenerowane/indeks)
  klub.trenerImie = t.imie; klub.trenerNazwisko = t.nazwisko; klub.trenerLicencja = lic; klub.trenerWiek = t.wiek;
  klub.trenerOd = s.sezon; klub.trenerReal = false; delete klub.trenerKraj; delete klub.trenerPolski;
  klub.trenerKontraktDo = s.sezon; klub.trenerHistoria = [{ klub: `${klub.nazwa} (${ROLA_TXT[rola]})`, od: s.sezon - losInt(0, 4), do: null }];
  K.zmiany.push({ klubId: klub.id, sezon: s.sezon, kolejka: s.kolejka, kto: `${t.imie} ${t.nazwisko}`, tymczasowy: true, powod: "tymczasowy" });
  if (K.zmiany.length > 400) K.zmiany.splice(0, K.zmiany.length - 400);
  return t;
}

const ZDANIE_TYMCZ = [
  "Do czasu zatrudnienia następcy drużynę poprowadzi {kto} ({rola}).",
  "Zespół tymczasowo przejmuje {kto}, {rola}.",
  "Na ławce, na razie tymczasowo, siada {kto} — {rola}.",
  "Treningi do odwołania prowadzi {kto} ({rola}); zarząd szuka szkoleniowca z licencją UEFA {wym}.",
  "„Strażakiem” na kilka kolejek zostaje {kto}, {rola}.",
];
const ZDANIE_LIC: Record<ZgodaLicencyjna, string[]> = {
  ok: ["Ma wymaganą licencję UEFA {wym}.", "Licencja UEFA {lic} pozwala mu prowadzić drużynę bez ograniczeń."],
  "60dni": ["Ma licencję UEFA {lic}, a liga wymaga UEFA {wym} — klub ma 30 dni na zatrudnienie trenera z pełnymi uprawnieniami.", "Bez UEFA {wym} może prowadzić drużynę najwyżej 30 dni (przepisy licencyjne)."], // P112: P.21 — trener pierwszego zespołu 30 dni (klucz „60dni” zostaje dla starych zapisów)
  warunkowa: ["Związek wydał zgodę warunkową — licencja UEFA {lic} zamiast wymaganej {wym}, do końca rundy.", "Na ławce z licencją UEFA {lic} na mocy zgody warunkowej wydziału gier."],
  brak: ["Nie ma wymaganej licencji UEFA {wym} — klubowi grożą kary za każdy mecz.", "Licencja UEFA {lic} to za mało (wymóg: {wym}) — zarząd liczy się z karami związku."],
};
const wstaw = (t: string, d: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, x) => d[x] ?? "");

/** Zwolnienie trenera klubu AI (hak sezon.ts): 30–50% — okres tymczasowy, inaczej od razu następca. Zwraca tekst wiadomości. */
export function zwolnienieAI(s: StanGry, klub: Klub, rank: number): string {
  const K = stanKaruzeli(s);
  const staryImie = `${klub.trenerImie ?? ""} ${klub.trenerNazwisko ?? ""}`.trim() || "trener";
  const n = ileKolejekLigi(s, klub); const frac = s.kolejka / n;
  uwolnijTrenera(s, klub);
  const pTymcz = 0.3 + (klub.poziom >= 4 ? 0.1 : 0) + (frac > 0.78 ? 0.25 : frac < 0.5 ? 0.05 : 0);
  if (szansa(Math.min(0.6, pTymcz))) {
    const t = przydzielTymczasowego(s, klub, staryImie);
    notujZmianeTrenera(s, klub, staryImie, `${t.imie} ${t.nazwisko}`, "wyniki");
    const d = { kto: `${t.imie} ${t.nazwisko}`, rola: ROLA_TXT[t.rola], wym: t.wymagana, lic: t.licencja };
    return `🔴 ${klub.nazwa} rozstaje się z trenerem (${staryImie}) — ${rank}. miejsce. ${wstaw(wariant(s, "tym.zd", ZDANIE_TYMCZ), d)} ${wstaw(wariant(s, `tym.lic.${t.zgoda}`, ZDANIE_LIC[t.zgoda]), d)}`;
  }
  obsadzWakat(s, klub);
  const nast = `${klub.trenerImie ?? ""} ${klub.trenerNazwisko ?? ""}`.trim();
  notujZmianeTrenera(s, klub, staryImie, nast, "wyniki");
  K.zmiany.push({ klubId: klub.id, sezon: s.sezon, kolejka: s.kolejka, kto: nast, powod: "zwolnienie" });
  return `🔴 ${klub.nazwa} zwalnia trenera (${staryImie}) po słabych wynikach — ${rank}. miejsce. Następca od razu: ${nast} (UEFA ${klub.trenerLicencja ?? "—"}).`;
}

/** Zakończenie okresu tymczasowego: na stałe albo następca. Zwraca tekst. */
function zakonczTymczasowego(s: StanGry, t: TrenerTymczasowy): string {
  const K = stanKaruzeli(s); const k = s.kluby[t.klubId];
  delete K.tymczasowi[t.klubId];
  if (!k || k.id === s.mojKlub) return "";
  const b = bilansKlubu(s, k.id); const m = b.m - t.mStart; const ppg = m > 0 ? (b.pkt - t.pktStart) / m : 0;
  const kto = `${t.imie} ${t.nazwisko}`;
  const dobrze = m >= 2 && (ppg >= 1.8 || (ppg >= 1.4 && ppg > t.ppgPoprzednika + 0.5));
  if (dobrze && t.sezon === s.sezon && szansa(t.zgoda === "brak" ? 0.25 : 0.55)) {
    k.trenerKontraktDo = s.sezon + (k.poziom <= 3 ? 1 : losInt(0, 1));
    K.zmiany.push({ klubId: k.id, sezon: s.sezon, kolejka: s.kolejka, kto, powod: "naStale" });
    const kurs = RANGA_LIC[t.licencja] < RANGA_LIC[t.wymagana] ? ` Zarząd zapisał go na kurs UEFA ${t.wymagana} — do czasu egzaminu prowadzi zespół warunkowo.` : "";
    return `✅ ${k.nazwa}: ${kto} z tymczasowego na stałe — ${(b.pkt - t.pktStart)} pkt w ${m} ${m === 1 ? "meczu" : "meczach"} przekonało zarząd.${kurs}`;
  }
  uwolnijTrenera(s, k);
  obsadzWakat(s, k);
  const nast = `${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""}`.trim();
  notujZmianeTrenera(s, k, kto, nast, "wyniki");
  K.zmiany.push({ klubId: k.id, sezon: s.sezon, kolejka: s.kolejka, kto: nast, powod: "nastepca" });
  return `🆕 ${k.nazwa} ma nowego trenera: ${nast} (UEFA ${k.trenerLicencja ?? "—"}). ${kto} wraca do roli: ${ROLA_TXT[t.rola]}${m > 0 ? ` (bilans tymczasowy: ${b.pkt - t.pktStart} pkt w ${m} ${m === 1 ? "meczu" : "meczach"})` : ""}.`;
}

/** Raz na kolejkę (hak sezon.ts trenerzyWTrakcie): kary licencyjne, 30 dni (P.21), koniec okresu tymczasowego. */
export function tydzienTymczasowych(s: StanGry) {
  const K = stanKaruzeli(s);
  const moj = s.kluby[s.mojKlub];
  for (const t of Object.values(K.tymczasowi)) {
    const k = s.kluby[t.klubId];
    if (!k || k.id === s.mojKlub) { delete K.tymczasowi[t.klubId]; continue; }
    const widac = !!moj && (k.poziom === moj.poziom || k.poziom <= 2);
    const koniecSezonu = t.sezon !== s.sezon;
    // P112: przepisy licencyjne (podręcznik I ligi, P.21): trener pierwszego zespołu przejściowo najwyżej 30 dni (≈ 4 kolejki);
    // brak uprawnień po terminie — kara za mecz (wysokość: model)
    if (!koniecSezonu && t.zgoda === "60dni" && s.kolejka - t.odKolejki >= kolejkiZDni(TYMCZASOWY_TRENER_DNI)) {
      t.zgoda = "brak";
      if (widac) wiad(s, `⚖️ ${k.nazwa}: minęło ${TYMCZASOWY_TRENER_DNI} dni bez trenera z licencją UEFA ${t.wymagana} — Komisja ds. Licencji Klubowych wszczyna postępowanie, a ${t.imie} ${t.nazwisko} nie może już figurować w protokole jako pierwszy trener.`);
    }
    if (!koniecSezonu && t.zgoda === "brak" && s.kolejka > t.odKolejki) {
      const kara = KARA_MECZ[Math.min(8, k.poziom - 1)]; k.kasa -= kara; t.kary = (t.kary ?? 0) + kara;
    }
    if (koniecSezonu || s.kolejka >= t.doKolejki) {
      if (!koniecSezonu && t.czekaNaGracza && s.kolejka < t.doKolejki + 3) continue; // klub czeka na odpowiedź trenera bez pracy
      const tekst = zakonczTymczasowego(s, t);
      if (tekst && widac && !koniecSezonu) wiad(s, tekst + (t.kary ? ` Kary związku za brak uprawnień: ${t.kary.toLocaleString("pl")} zł.` : ""));
    }
  }
  kontrolaLicencjiAI(s); // 2.1.22: pierwsi trenerzy klubów AI bez wymaganej licencji (dane startowe, awans)
}

/** 2.1.22 (sesja 2): ta sama reguła licencyjna dla pierwszych trenerów WSZYSTKICH klubów AI, co dla gracza i trenera
 *  tymczasowego — także dla trenerów z danych startowych (dane osób bez zmian: reguła działa w grze) i po awansie.
 *  • Ekstraklasa i 1. Liga (Podręcznik licencyjny PZPN, P.21 ust. 2): najwyżej 30 dni z trenerem bez UEFA Pro — potem klub
 *    zatrudnia trenera z licencją (obsadzWakat: rynek trenerów, licencja ≥ wymogu);
 *  • niższe ligi: licencja o stopień niższa — zgoda warunkowa wydziału gier do końca rundy (jak `zgodaDla`), potem następca;
 *    więcej niż o stopień — kara za mecz i następca przed kolejnym meczem. Ten sam taryfikator co dla tymczasowych (KARA_MECZ).
 *  Wołane co kolejkę z tydzienTymczasowych (oba tryby kariery — jeden silnik). Zwraca teksty zmian. */
export function kontrolaLicencjiAI(s: StanGry): string[] {
  const K = stanKaruzeli(s); const B = (K.brakLicAI ??= {}); const out: string[] = [];
  const moj = s.kluby[s.mojKlub];
  for (const liga of s.ligi) for (const id of liga.kluby) {
    const k = s.kluby[id];
    if (!k || id === s.mojKlub || K.tymczasowi[id] || !k.trenerLicencja || k.wlasny) { delete B[id]; continue; }
    const wym = wymaganaLicencja(k.poziom, liga.nazwa, s.sciezka);
    if (RANGA_LIC[k.trenerLicencja] >= RANGA_LIC[wym]) { delete B[id]; continue; }
    const z = zgodaDla(k.poziom, k.trenerLicencja, wym);
    let r = B[id];
    if (!r || r.wym !== wym) r = B[id] = { sezon: s.sezon, odKolejki: s.kolejka, wym, zgoda: z };
    const n = ileKolejekLigi(s, k);
    const poTerminie = z === "60dni" ? s.kolejka - r.odKolejki >= kolejkiZDni(TYMCZASOWY_TRENER_DNI)
      : z === "warunkowa" ? r.sezon !== s.sezon || (r.odKolejki < n / 2 ? s.kolejka >= Math.ceil(n / 2) : s.kolejka >= n)
      : s.kolejka > r.odKolejki || r.sezon !== s.sezon;
    if (z === "brak" && s.kolejka > r.odKolejki) { const kara = KARA_MECZ[Math.min(8, k.poziom - 1)]; k.kasa -= kara; r.kary = (r.kary ?? 0) + kara; }
    if (!poTerminie) continue;
    const stary = `${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""}`.trim() || "trener";
    const ma = k.trenerLicencja;
    uwolnijTrenera(s, k); obsadzWakat(s, k);
    const nowy = `${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""}`.trim();
    notujZmianeTrenera(s, k, stary, nowy, "zarzad");
    K.zmiany.push({ klubId: k.id, sezon: s.sezon, kolejka: s.kolejka, kto: nowy, powod: "nastepca" });
    if (K.zmiany.length > 400) K.zmiany.splice(0, K.zmiany.length - 400);
    delete B[id];
    const t = `⚖️ ${k.nazwa}: ${stary} (UEFA ${ma}) nie spełnia wymogu UEFA ${wym === "PRO" ? "Pro" : wym} dla ${dopLigi(liga.nazwa)} — ${z === "60dni" ? `po ${TYMCZASOWY_TRENER_DNI} dniach nowym trenerem zostaje` : z === "warunkowa" ? "po zgodzie warunkowej do końca rundy nowym trenerem zostaje" : "związek nie dopuszcza takiej różnicy, więc nowym trenerem zostaje"} ${nowy} (UEFA ${k.trenerLicencja === "PRO" ? "Pro" : k.trenerLicencja ?? "—"}).${r.kary ? ` Kary: ${r.kary.toLocaleString("pl")} zł.` : ""}`;
    out.push(t);
    if (moj && (k.poziom === moj.poziom || k.poziom <= 2)) wiad(s, t);
  }
  return out;
}

/** Klub gracza zostaje bez trenera (gracz odchodzi): tymczasowy albo od razu następca. Zwraca tekst albo null. */
export function wakatPoGraczu(s: StanGry, klubId: string, powod: string): string | null {
  const k = s.kluby[klubId]; if (!k) return null;
  const K = stanKaruzeli(s);
  if (K.tymczasowi[klubId]?.sezon === s.sezon) return null;
  const n = ileKolejekLigi(s, k);
  const wTrakcie = s.kolejka > 0 && s.kolejka < n && !s.koniecSezonu;
  if (wTrakcie && szansa(0.65)) {
    const t = przydzielTymczasowego(s, k, powod);
    return `${k.nazwa}: drużynę tymczasowo prowadzi ${t.imie} ${t.nazwisko} (${ROLA_TXT[t.rola]}).`;
  }
  obsadzWakat(s, k);
  K.zmiany.push({ klubId: k.id, sezon: s.sezon, kolejka: s.kolejka, kto: `${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""}`.trim(), powod: "nastepca" });
  return `${k.nazwa}: nowym trenerem został ${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""}.`;
}

export const opisRoli = (r: RolaTymczasowego) => ROLA_TXT[r];

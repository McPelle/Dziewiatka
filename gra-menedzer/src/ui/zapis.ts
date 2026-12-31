import { migrujNazwyMarek } from "../engine/migracjaMarek";
import { bezNakladki, nakladkaAktywna, nakladkaPoWczytaniu } from "../engine/generatorPucharowEuropejskich/kalibracjaGosci";
import { wiadomoscAktualizacji, zastosujPaczkiSwiata } from "../engine/aktualizacjaSwiata/rocznik"; // sesja 7: roczna aktualizacja świata
import { nrPamieci, przedCzyszczeniemPamieci, wyczyscPamiecModulow } from "../engine/resetModulow";
import { ustawPrzedDniem } from "../engine/przedDniem"; // B5
import { czasSprzetu, okresPar, pamiecPar, przydzielParySwiata, ustawCzasSprzetu, wczytajPary } from "../engine/generatorKorkow";
import { zaplanuj } from "./magazyn/planer";
import { zarejestrujHistorieSwiata } from "../engine/historiaOsob";
import { migrujNapisy } from "../engine/napisKoszulki";
import { zarejestrujMenedzera } from "../engine/kreatorMenedzera";
import { zarejestrujGlosyZeStanu } from "./glosy/stan";
import { synchronizujSprzet } from "../engine/rozglos/sponsor";
import { stanKlubowUefa, wczytajDaneRynkuUefa } from "../engine/klubyUefa/rynek";
import { migrujPrzepisyPzpn } from "../engine/przepisyPzpn/typy";
import { migrujSklepKibica } from "../engine/sklepKibica";
import { migrujSponsoring } from "../engine/generatorSponsorow";
import { migrujTrening } from "../engine/generatorTreningu/stan";
import { migrujAkademie } from "../engine/akademia";
import { migrujPersonel } from "../engine/generatorSztabu/stan";
import { migrujMurawe } from "../engine/murawa/gra";
import { migrujPensjeMiesieczne } from "../engine/przepisyKadrowe/pensje"; // punkt 43
import { wlaczWiekWgUrodzin } from "../engine/urodziny";
import { naprawHotseat } from "../engine/hotseat";
import { ZMIANY_NAZW_SPONSOROW, wiadomosc } from "../engine/sezon";
import { migrujRynek } from "../engine/generatorRynku";
import { pamiecTransmisji } from "../engine/generatorTransmisji";
import { stanRezysera } from "../engine/generatorWydarzen";
import { stanDyscypliny } from "../engine/generatorDyscypliny";
import { zapewnijKronikeSwiata } from "../engine/generatorSwiata";
import { zapewnijEpoke } from "../engine/generatorEpoki";
import { zapewnijDna } from "../engine/dna";
import { zapewnijLudziSwiata } from "../engine/ludzieSwiata";
import { zapewnijKibiceRelacji } from "../engine/kibiceRelacje/stan";
import { zapewnijTrybuny } from "../engine/trybunyKibicow/stan";
import { migrujKalendarz } from "../engine/kalendarz";
import { kadraSedziow } from "../engine/generatorSedziow/kadra";
import { zapewnijPamiecRozmow } from "../engine/generatorRozmow/pamiec";
import { uregulujKarieryFikcyjne, zapewnijBiografie } from "../engine/generatorKarier";
import { zapewnijTalenty } from "../engine/generatorTalentow";
import { zapewnijUmiejetnosci } from "../engine/umiejetnosci";
import { zapewnijBudowe } from "../engine/budowaGra";
import { migrujTaktyke } from "../engine/taktyka";
import { zasiejRejestr } from "../engine/rejestrTransferow";
import { Platform } from "react-native";
import { aktualizujTypyKontraktow, wartoscKontraktuTrenera } from "../engine/sezon";
import { zarejestrujBarwy } from "../engine/wlasnyKlub";
import { uporzadkujKariery } from "../engine/generatorKarier/sciezka";
import { losujAgenta, maAgenta, nazwaStadionuMiejskiego, odswiezKarieryRealne } from "../engine/swiat";
import { naprawB1 } from "../engine/generatorKarier/naprawaB1";
import { odrealnijImiennikow, odrealnijNizsze } from "../engine/osobyGenerowane";
import type { StanGry } from "../engine/types";
import { migrujEkonomie } from "../engine/generatorFinansow";
import { migrujZycieKlubu } from "../engine/generatorZyciaKlubu";
import { migrujReprezentacje } from "../engine/generatorReprezentacji";
import { migrujNazwyKlubow } from "../data/zmianyNazwKlubow";
import { migrujPoprawkiGracza } from "../engine/poprawkiGracza/migracja";
import { zapewnijPrzynaleznosc } from "../engine/generatorPrzynaleznosci";
import { wczytajPrzynaleznosc } from "../data/przynaleznosc";
import { wczytajDaneLeniwe } from "../engine/daneLeniwe"; // punkt 35: duże dane silnika poza paczką startową
import { wczytajFlagiKibicow } from "../engine/flagiRealne";
import { przygotujUefa } from "../engine/generatorPucharowEuropejskich/most";
import { migrujRynekTr } from "../engine/rynekTransferowy/stan";
import { migrujKadryLim } from "../engine/kadryLimity/zgloszenie";
import { poprawCelDlugo } from "../engine/celeZarzadu";
import { migrujStatystykiLigowe } from "../engine/statystykiLigowe/codzienne";
import { migrujWizerunki, zEksportemWizerunkow } from "./wizerunek";
import { migrujKsiegeFinansow } from "../engine/ksiegaFinansow/migracja";
import { migrujTrudnosc } from "../engine/trudnosc/stan";
import { odmowaJednegoZapisu, oznaczJedenZapis, slotJednegoZapisu } from "./trudnosc/jedenZapis";
import { migrujKarieraZawodnika } from "../engine/karieraZawodnika/migracja";
import { migrujKoniecKariery } from "../engine/koniecKariery/swiat";
import { migrujDyrektorow } from "../engine/dyrektorzy"; // 2.1.20 [sztab][akademia]: stare kariery — sztab i nabór dalej prowadzi gracz
import { dataBiezaca } from "../engine/dzien";
import { CO_ILE, listaAutozapisow, odbudujIndeks, odczytajBezpiecznie, kluczPierscienia, sumaKontrolna, usunBezpiecznie, usunPierscien, wpiszDoPierscienia, zapiszBezpiecznie, type Magazyn, type MetaAutozapisu } from "./zapisOdporny"; // P117

const KLUCZ = "menedzer-zapis-1";
const KLUCZ_KOPII = "menedzer-zapis-1-kopia"; // kopia zapasowa autozapisu (co 10. zapis)
// Łatka 2.0.0 — kariera zawodnika ma OSOBNE klucze (autozapis, kopia, sloty): zapis zawodnika nigdy nie nadpisze kariery menedżera.
const KLUCZ_KZ = "zawodnik-zapis-1";
const KLUCZ_KZ_KOPII = "zawodnik-zapis-1-kopia";
const jestKZ = (s: StanGry | null | undefined) => !!s?.karieraZawodnika;

// ——— Magazyn ———
// Na webie localStorage ma tylko ~5 MB, a zapis kariery waży ok. 2–3 MB → drugi zapis się nie mieścił (błąd „Zapisz grę”).
// Dlatego na webie używamy IndexedDB (setki MB). Na telefonach (natywnie) zostaje AsyncStorage.
import { kolnierzePrzyWczytaniu } from "./zapisKolnierze"; // czas wczytania: kołnierze z zapisu
import { rozpakuj, spakuj, strumienGzip, type WartoscGzip } from "./zapisGzip"; // G2-F: kompresja zapisu
import { tekstWKawalkach, zglosZmianeStanu, zmianyStanu } from "./zapisWKawalkach"; // autozapis w tle bez zacięć
import { dokonczDzien } from "./dzienEtapami"; // 2.1.25: zapis tylko po zakończonym dniu („Dalej” etapami)
import { MAG, WEB, klucze, pobierz, usun, ustawSpakowany, wezOdczytWTle, wstaw } from "./zapisMagazyn"; // magazyn (IndexedDB / AsyncStorage) — 2.1.23 osobny lekki moduł
import { bazaZiarnaMeczow } from "../engine/ziarnoMeczuGracza"; // P43 (sesja 2): ziarno meczów przypięte w stanie gry
const PIERSCIEN = (kz: boolean) => (kz ? "zawodnik" : "menedzer");
const dzienZapisu = (s: StanGry): string | undefined => { try { const d = dataBiezaca(s); return `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`; } catch { return undefined; } };

/** Dane gry w osobnych częściach paczki (przynależność klubów, prawdziwe flagi kibiców, silnik i kadry pucharów europejskich,
 *  prawdziwi zawodnicy klubów UEFA dla rynku transferowego)
 *  — silnik używa ich synchronicznie, więc MUSZĄ być wczytane przed nową grą i przed wczytaniem zapisu (App.tsx czeka na nie
 *  poza menu). Dzięki temu przebieg gry nie zależy od tego, co wcześniej działo się w tej sesji aplikacji. Trzy próby. */
export async function wczytajDaneGry(): Promise<void> {
  for (let i = 0; ; i++) {
    try { await Promise.all([wczytajPrzynaleznosc(), wczytajFlagiKibicow(), przygotujUefa(), wczytajDaneRynkuUefa(), wczytajDaneLeniwe()]); return; }
    catch (e) { if (i >= 2) throw e; await new Promise((r) => setTimeout(r, 400 * (i + 1))); }
  }
}

export async function wczytaj(): Promise<StanGry | null> {
  // fazy wczytania (ms) tylko pod pomiarem: e2e4/czasWczytania.js ustawia globalThis.__dzCzasyWczytania = {}
  const fz = (globalThis as { __dzCzasyWczytania?: Record<string, number> }).__dzCzasyWczytania;
  let t0 = fz ? performance.now() : 0; const faza = (n: string) => { if (fz) { const t = performance.now(); fz[n] = Math.round(t - t0); t0 = t; } };
  // 2.1.23: odczyt i rozpakowanie zapisu równolegle z danymi gry (często już trwa od otwarcia bramy startu — zapisMagazyn)
  // zapas: kopia poprzedniego udanego zapisu (KLUCZ_KOPII) — gdy główny zapis jest uszkodzony albo nie da się go odczytać
  // P117: główny (z kontrolą znacznika) → roboczy (przerwany zapis) → pierścień autozapisów → dawna kopia
  const odczyt = wezOdczytWTle(KLUCZ) ?? odczytajBezpiecznie(MAG, KLUCZ, PIERSCIEN(false), [KLUCZ_KOPII]); odczyt.catch(() => { /* niżej */ });
  await wczytajDaneGry(); // poza try: brak danych to nie „brak zapisu” (nie wolno wtedy proponować nowej kariery)
  faza("dane gry");
  try {
    const o = await odczyt; faza("odczyt i rozpakowanie");
    if (o) { const st = JSON.parse(o.tekst) as StanGry; faza("parse"); const w = poOdzysku(przygotuj(st), o.zrodlo); faza("przygotuj"); return w; }
  } catch { /* uszkodzony */ }
  return null;
}

/** G2-B: wczytano nie główny zapis (uszkodzony albo ucięty) — gracz dostaje wpis w skrzynce, skąd przyszedł stan gry. */
export function opisOdzysku(zrodlo: string): string | null {
  if (zrodlo === "glowny") return null;
  if (zrodlo === "roboczy") return "💾 Ostatni zapis został przerwany (np. zamknięta aplikacja) — wczytano jego kompletną wersję roboczą. Nic nie przepadło.";
  const a = /^auto-(\d+)$/.exec(zrodlo);
  if (a) return `💾 Główny zapis był uszkodzony — wczytano autozapis nr ${a[1]}. Ostatnie dni przed awarią mogą wymagać powtórzenia.`;
  return "💾 Główny zapis był uszkodzony — wczytano kopię zapasową. Ostatnie dni przed awarią mogą wymagać powtórzenia.";
}
export const poOdzysku = (s: StanGry, zrodlo: string): StanGry => { const t = opisOdzysku(zrodlo); if (t) wiadomosc(s, t); return s; };

/** Stare zapisy miały karierę jako listę nazw klubów — zamień na wpisy z sezonami. */
function migrujKariere(s: StanGry) {
  for (const z of Object.values(s.zawodnicy ?? {})) {
    const k = z.kariera as unknown[];
    if (Array.isArray(k) && k.length > 0 && typeof k[0] === "string") {
      z.kariera = (k as string[]).map((klub, i) => ({
        klub,
        od: s.sezon - (k.length - 1 - i),
        do: i === k.length - 1 ? null : s.sezon - (k.length - 1 - i) + 1,
        mecze: 0,
        gole: 0,
      }));
    }
  }
}

/** Stare zapisy nie miały historii ani kontraktu trenera — uzupełnij od bieżącego klubu. */
function migrujTrenera(s: StanGry) {
  const klub = s.mojKlub ? s.kluby?.[s.mojKlub] : undefined;
  if (!s.trenerKariera && klub) {
    s.trenerKariera = [{ klub: klub.nazwa, od: s.sezon, do: null, mecze: 0, w: 0, r: 0, p: 0, bz: 0, bp: 0, awanse: 0, spadki: 0, tytuly: 0 }];
  }
  if (s.trenerKontraktDo == null && klub && !s.zwolniony) {
    s.trenerKontraktDo = s.sezon + 1;
    s.trenerPensja = wartoscKontraktuTrenera(klub.poziom, klub.renoma);
  }
  if (!s.trenerAgent) s.trenerAgent = losujAgenta();
  // Dołóż agentów istniejącym profesjonalistom bez agenta — RAZ na zapis (G2-B: maAgenta losuje dla lig 4+, więc przy każdym
  // wczytaniu przybywało agentów i dwa wczytania tego samego zapisu dawały różne stany)
  if (!s.migracjaAgentow) {
    for (const z of Object.values(s.zawodnicy ?? {})) {
      if (!z.agent && z.klubId && s.kluby?.[z.klubId] && maAgenta(s.kluby[z.klubId].poziom)) z.agent = losujAgenta();
    }
    s.migracjaAgentow = 1;
  }
}

/** Wizytówka zapisu dla menu (dz_meta) — w lekkim ui/zapisMenu.ts (menu bez silnika gry); tu dla dawnego API. */
import { metaMenu, metaMenuZawodnika, type MetaMenu } from "./zapisMenu";
export { metaMenu, metaMenuZawodnika, type MetaMenu };
/** Stan autozapisu (dla wskaźnika w grze i testu stabilności: scripts/stabilnosc). */
export const stanAutozapisu = { ostatniOk: 0, ostatniBlad: "" as string, bledyZRzedu: 0, zapisow: 0 };
let _wToku: Promise<void> | null = null, _nastepny: StanGry | null = null;
/** Autozapis kariery. Zapisy idą po kolei (nowszy czeka na skończenie poprzedniego, pośrednie są pomijane); co 10. zapis
 *  odkłada też kopię zapasową, z której `wczytaj` skorzysta, gdyby główny zapis był uszkodzony. */
/** Sesja 2 (zapis = gra bez przerwy): pamięć modułów, od której zależy dalsza gra, idzie do zapisu. Zegar sprzętu
 *  (generatorKorkow: ostatnia data rejestru butów — zużycie butów, a z nim ryzyko urazu w meczu) — po wczytaniu ten sam. */
export function doZapisu(st: StanGry): StanGry {
  dokonczDzien(); // 2.1.25: dzień liczony etapami — najpierw do końca (w zapisie nigdy pół dnia)
  if (!pamiecKariery(st)) { const k = _sprzet.get(kluczKariery(st)); if (k) st.czasSprzetu = k; bazaZiarnaMeczow(st); return st; } // 2.3.0: w pamięci jest inny świat (szybki mecz) — jego buty nie idą do zapisu kariery
  if (_wlasciciel) _wlasciciel.stan = st;
  try { const c = czasSprzetu(); st.czasSprzetu = { sezon: c.sezon, ...(c.data ? { data: c.data.toISOString() } : {}), ...(pamiecPar() ? { pary: pamiecPar() } : {}), ...okresPar(st as never) }; } catch { /* zapis bez zegara — jak dotąd */ }
  bazaZiarnaMeczow(st); // P43 (sesja 2): ziarno meczów w zapisie i w grze bez przerwy (ta sama wartość)
  return st;
}
/** 2.3.0: czyja jest pamięć modułów (wygląd z kreatora, blizny, strój trenera, umowy na buty, głosy, kluby gracza). */
let _wlasciciel: { klucz: string; nr: number; stan: StanGry } | null = null;
const _sprzet = new Map<string, NonNullable<StanGry["czasSprzetu"]>>(); // buty kariery z chwili, gdy pamięć zajął inny świat
const kluczKariery = (s: StanGry) => `${s.karieraZawodnika ? 1 : 0}|${bazaZiarnaMeczow(s)}`;
const pamiecKariery = (s: StanGry) => !_wlasciciel || (_wlasciciel.nr === nrPamieci() && (_wlasciciel.stan === s || _wlasciciel.klucz === kluczKariery(s)));
const przejmijPamiec = (s: StanGry) => { const klucz = kluczKariery(s); _sprzet.delete(klucz); _wlasciciel = { klucz, nr: nrPamieci(), stan: s }; };
przedCzyszczeniemPamieci(() => {
  if (!_wlasciciel || _wlasciciel.nr !== nrPamieci()) return;
  dokonczPrzygotowanieNowejGry(); const s = doZapisu(_wlasciciel.stan); if (s.czasSprzetu) _sprzet.set(kluczKariery(s), s.czasSprzetu);
});
/** Powrót do kariery po szybkim meczu, wyzwaniach, porzuconej nowej grze albo meczu świata: te same kroki co wczytanie zapisu.
 *  Nic nie robi, gdy pamięć należy do tej kariery. `tylkoZnana`: tylko kariera, której pamięć zajął inny świat (mecz świata bywa też poza karierą). */
export function odtworzPamiecKariery(s: StanGry | null | undefined, tylkoZnana = false): boolean {
  if (!s || pamiecKariery(s)) return false;
  const k = _sprzet.get(kluczKariery(s)); if (!k && tylkoZnana) return false;
  if (k) s.czasSprzetu = k;
  przygotuj(s); return true;
}
/** Pomiar (scripts/testy-gry/e2e4/zapisWTle.js ustawia globalThis.__dzCzasyZapisu = []): początek, koniec, ścieżka zapisu. */
type PomiarZapisu = { od: number; do?: number; sciezka?: string; proby?: number };
const pomiarZapisu = () => (globalThis as { __dzCzasyZapisu?: PomiarZapisu[] }).__dzCzasyZapisu;
const ukryta = () => typeof document !== "undefined" && document.visibilityState === "hidden";
let _wejscie = false, _sumaSprawdzona = false, _bezStrumienia = false;
/** Kliknięcia i klawisze w trakcie zapisu po kawałku = możliwa zmiana stanu (obok planujAutozapis) — kawałki porzucane. */
function podepnijWejscie() {
  if (_wejscie || typeof window === "undefined" || !window.addEventListener) return; _wejscie = true;
  for (const ev of ["pointerup", "click", "keydown", "input", "change"]) window.addEventListener(ev, zglosZmianeStanu, { capture: true, passive: true });
}
/**
 * Tekst zapisu bez zacięć: JSON stanu po kawałku (~8 ms pracy, potem oddanie wątku — zapisWKawalkach.ts), kawałki od razu do
 * workera, który liczy sumę kontrolną i kompresuje; tekst identyczny z JSON.stringify (ten sam format zapisu). Gdy stan
 * zmieni się w trakcie (planujAutozapis, klik) — od nowa; po drugiej zmianie albo gdy strona idzie w tło — jednym kawałkiem,
 * jak dotąd (ostatni stan zawsze trafia do zapisu; w tle przeglądarka dławi zegary, a iOS może zaraz zamrozić kartę).
 */
async function tekstZapisu(st: StanGry, pm?: PomiarZapisu): Promise<{ t: string; w?: string | WartoscGzip; suma?: string }> {
  dokonczDzien(); // 2.1.25: przed nakładką UEFA (bezNakladki niżej) — dzień nie może się liczyć na zdjętej nakładce
  // kalibracja UEFA (2.1.22): mecz z nakładką — zapis jednym kawałkiem, z oryginalnymi umiejętnościami gości (bezNakladki)
  if (nakladkaAktywna(st)) { if (pm) pm.sciezka = "całość"; return { t: bezNakladki(st, () => JSON.stringify(doZapisu(st))) }; }
  for (let proba = 1; proba <= 2 && !ukryta(); proba++) {
    podepnijWejscie();
    const start = zmianyStanu.n, sg = WEB && !_bezStrumienia ? strumienGzip() : null;
    const czesci = await tekstWKawalkach(st, { przed: () => doZapisu(st), naKawalek: sg ? (k) => sg.dopisz(k) : undefined, przerwij: () => zmianyStanu.n !== start || ukryta() });
    if (!czesci) { sg?.porzuc(); continue; }
    // złączenie bez kopiowania: `+=` składa napis-linę (V8 ConsString), a czesci.join("") kopiował 9 MB w jednym zadaniu
    // (~90 ms, CPU ×4). Lina jest zwykłym napisem: przy autozapisie przez worker nikt jej nie czyta (magazyn bierze gotowe gz1),
    // na innych ścieżkach (AsyncStorage, spakuj) przeglądarka spłaszcza ją przy pierwszym odczycie.
    let t = ""; for (const c of czesci) t += c;
    const g = sg ? await sg.zakoncz(t.length) : null;
    if (pm) { pm.sciezka = g ? "kawałki+worker" : "kawałki"; pm.proby = proba; }
    // raz na sesję: suma z workera = suma z wątku (gdyby nie — do końca sesji suma w wątku; znacznik musi się zgadzać)
    if (g && !_sumaSprawdzona) { _sumaSprawdzona = true; if (g.suma !== sumaKontrolna(t)) { _bezStrumienia = true; return { t, w: g.w }; } }
    return g ? { t, w: g.w, suma: g.suma } : { t };
  }
  if (pm) pm.sciezka = "całość";
  return { t: JSON.stringify(doZapisu(st)) };
}
export function zapisz(s: StanGry): Promise<void> {
  dokonczPrzygotowanieNowejGry(); // B5: odroczone przygotowanie nowej kariery przed pierwszym zapisem
  if (_wToku) { _nastepny = s; zglosZmianeStanu(); return _wToku; } // nowszy stan: trwający zapis po kawałku zaczyna od nowa
  const jeden = async (st: StanGry) => {
    const pm: PomiarZapisu | undefined = pomiarZapisu() ? { od: performance.now() } : undefined;
    try {
      const k = st.kluby[st.mojKlub]; const kz = jestKZ(st);
      try { if (k) window.localStorage.setItem(kz ? "dz_meta_kz" : "dz_meta", JSON.stringify({ nazwa: kz ? metaNazwaKZ(st) : k.nazwa, herb: k.herb, liga: st.ligi[k.poziom - 1]?.nazwa ?? "", sezon: st.sezon })); } catch { /* */ }
      const { t, w, suma } = await tekstZapisu(st, pm);
      if (WEB) ustawSpakowany({ tekst: t, w: w ?? (await spakuj(t)) }); // jedna kompresja na zapis (roboczy, główny, kopia, pierścień)
      await zapiszBezpiecznie(MAG, kz ? KLUCZ_KZ : KLUCZ, t, suma); // kariera zawodnika — własny klucz (2.0.0); P117: z potwierdzeniem
      if (!kz) oznaczJedenZapis(st); // trudnosc: Legendarny „jeden zapis” — najdalszy dzień kariery
      if (stanAutozapisu.zapisow++ % CO_ILE === 0) {
        await wstaw(kz ? KLUCZ_KZ_KOPII : KLUCZ_KOPII, t).catch(() => {});
        // P117: rotacja autozapisów (3 miejsca) — brak miejsca w pamięci nie zatrzymuje autozapisu głównego
        await wpiszDoPierscienia(MAG, PIERSCIEN(kz), t, { kiedy: Date.now(), nazwa: kz ? metaNazwaKZ(st) : k?.nazwa ?? "Kariera", liga: k ? st.ligi[k.poziom - 1]?.nazwa ?? "" : "", sezon: st.sezon, dzien: dzienZapisu(st) }).catch(() => {});
      }
      stanAutozapisu.ostatniOk = Date.now(); stanAutozapisu.bledyZRzedu = 0; stanAutozapisu.ostatniBlad = "";
    } catch (e) {
      // autozapis nieudany — gra działa dalej; ręczny zapis zgłosi błąd
      stanAutozapisu.bledyZRzedu++; stanAutozapisu.ostatniBlad = String((e as Error)?.name || e);
      console.warn("Autozapis kariery nieudany:", e);
    } finally {
      ustawSpakowany(null);
      if (pm) { pm.do = performance.now(); pomiarZapisu()?.push(pm); }
    }
  };
  _wToku = (async () => {
    await jeden(s);
    while (_nastepny) { const n = _nastepny; _nastepny = null; await jeden(n); }
  })().finally(() => { _wToku = null; });
  return _wToku;
}

export async function usunZapis() {
  _nastepny = null; if (_wToku) await _wToku.catch(() => {}); // trwający autozapis starej kariery nie może jej wskrzesić
  try { window.localStorage.removeItem("dz_meta"); } catch { /* */ }
  await usunBezpiecznie(MAG, KLUCZ);
  await usun(KLUCZ_KOPII).catch(() => {});
  await usunPierscien(MAG, PIERSCIEN(false)); // P117: autozapisy starej kariery
}

// ——— Wiele zapisów (sloty) — „Zapisz grę” / „Wczytaj grę” ———
const INDEKS = "menedzer-sloty";
const SLOT = (id: string) => "menedzer-slot-" + id;
const INDEKS_KZ = "zawodnik-sloty"; // 2.0.0: sloty kariery zawodnika — osobny indeks i klucze
const SLOT_KZ = (id: string) => "zawodnik-slot-" + id;
function metaNazwaKZ(s: StanGry): string {
  const z = s.karieraZawodnika ? s.zawodnicy?.[s.karieraZawodnika.zawodnikId] : undefined;
  return z ? `${z.imie} ${z.nazwisko} (${s.kluby?.[s.mojKlub]?.nazwa ?? ""})` : "Kariera zawodnika";
}

export type MetaZapisu = { id: string; nazwa: string; liga: string; sezon: number; kiedy: number; trener?: string; rozmiarKB?: number };

export async function listaZapisow(): Promise<MetaZapisu[]> { return listaZ(INDEKS); }
/** 2.0.0: lista slotów kariery zawodnika (osobna od zapisów menedżera). */
export async function listaZapisowZawodnika(): Promise<MetaZapisu[]> { return listaZ(INDEKS_KZ); }
async function listaZ(indeks: string): Promise<MetaZapisu[]> {
  try {
    const t = await pobierz(indeks);
    const arr = t ? (JSON.parse(t) as MetaZapisu[]) : [];
    if (!Array.isArray(arr)) throw new Error("indeks");
    return arr.sort((a, b) => b.kiedy - a.kiedy);
  } catch {
    // P117: uszkodzony indeks slotów — odbudowa z samych zapisów (sloty nie znikają z listy)
    try {
      const kz = indeks === INDEKS_KZ;
      const lista = await odbudujIndeks<MetaZapisu>(MAG, kz ? "zawodnik-slot-" : "menedzer-slot-", (id, tekst) => metaZeStanu(JSON.parse(tekst) as StanGry, id, tekst.length));
      if (lista.length) await wstaw(indeks, JSON.stringify(lista)).catch(() => {});
      return lista;
    } catch { return []; }
  }
}
function metaZeStanu(s: StanGry, id: string, dl: number): MetaZapisu {
  const klub = s.kluby?.[s.mojKlub]; const kz = jestKZ(s);
  return { id, nazwa: kz ? metaNazwaKZ(s) : klub?.nazwa ?? "Kariera", liga: s.ligi?.[(klub?.poziom ?? 1) - 1]?.nazwa ?? "", sezon: s.sezon, kiedy: Number(id) || Date.now(), trener: s.trener, rozmiarKB: Math.round(dl / 1024) };
}

/** Zapisuje bieżący stan do slotu. Bez `id` nadpisuje slot tej kariery (s.slotId), a gdy go nie ma — tworzy nowy.
 *  `nowy: true` wymusza nowy slot. Zwraca metę albo rzuca czytelny błąd. */
export async function zapiszSlot(s: StanGry, opcje: { nowy?: boolean; id?: string } = {}): Promise<MetaZapisu> {
  dokonczDzien(); // 2.1.25: zapis tylko po zakończonym dniu (przed nakładką UEFA w bezNakladki niżej)
  dokonczPrzygotowanieNowejGry();
  const klub = s.kluby?.[s.mojKlub]; const kz = jestKZ(s);
  const id = (kz ? null : slotJednegoZapisu(s)) ?? opcje.id ?? (!opcje.nowy && s.slotId ? s.slotId : String(Date.now())); // „jeden zapis” — zawsze ten sam slot
  s.slotId = id;
  const json = bezNakladki(s, () => JSON.stringify(doZapisu(s))); // kalibracja UEFA: w zapisie oryginalne umiejętności gości
  const meta: MetaZapisu = {
    id,
    nazwa: kz ? metaNazwaKZ(s) : klub?.nazwa ?? "Kariera",
    liga: s.ligi?.[(klub?.poziom ?? 1) - 1]?.nazwa ?? "",
    sezon: s.sezon,
    kiedy: Date.now(),
    trener: s.trener,
    rozmiarKB: Math.round(json.length / 1024),
  };
  try {
    await zapiszBezpiecznie(MAG, kz ? SLOT_KZ(meta.id) : SLOT(meta.id), json); // kariera zawodnika — osobne sloty (2.0.0); P117: z potwierdzeniem
    const lista = (await (kz ? listaZapisowZawodnika() : listaZapisow())).filter((x) => x.id !== meta.id);
    lista.unshift(meta);
    await wstaw(kz ? INDEKS_KZ : INDEKS, JSON.stringify(lista));
  } catch (e) {
    throw new Error(`Nie udało się zapisać gry (${e instanceof Error ? e.message : "brak miejsca w pamięci przeglądarki"}). Spróbuj usunąć stare zapisy albo użyj „Eksportuj do pliku”.`);
  }
  return meta;
}

/** B5 (2.1.22, sesja 2): nowa kariera przechodzi przez te same kroki co wczytanie zapisu (znaczniki jednorazowych migracji,
 *  stany modułów, agenci, przynależność…) — inaczej pierwsze wczytanie zmieniało świat (gra bez przerwy ≠ zapis). Wołane raz,
 *  przy starcie kariery (App.tsx: nowa gra, wyzwanie, kreator zawodnika), przed pierwszym zapisem. */
export function przygotujNowaGre(s: StanGry, kolejka?: KrokiPrzygotowania): StanGry {
  s.naprawaB1 = 1; // nowy świat ma aktualne kariery realne (B1) — sprawdzanie każdego prawdziwego zawodnika zbędne
  s.migracjaMarek = 1; // nowy świat nie ma dawnych nazw marek
  s.biografieZDnia = 1; // biografie nowych osób nadaje pierwszy dzień gry (dzien.ts), jak bez przerwy — przy starcie 0,6 s mniej na SE2
  return przygotuj(s, { nowaGra: true, kolejka }); // bez czyszczenia pamięci modułów: zbudowana razem z tym światem (czyszczenie kazało UI liczyć od nowa m.in. stroje — kilka sekund na słabym telefonie)
}

/** Kroki przygotowania do wykonania później, w kolejności (przygotuj z `kolejka` tylko je zbiera). */
type KrokiPrzygotowania = Array<() => void>;
let _oczekujace: KrokiPrzygotowania | null = null;
/** B5: jak przygotujNowaGre, ale po pierwszym obrazie kariery i w kawałkach (2.1.23: najwyżej ~8 ms pracy na raz, między
 *  kawałkami przeglądarka rysuje i obsługuje dotyk — wcześniej jedno zadanie ok. 0,5 s przy procesorze ×4). Te same kroki
 *  w tej samej kolejności, każdy raz, więc wynik co do bitu jak przygotujNowaGre od razu (tester, sekcja 280). Reszta
 *  kroków wykonuje się od razu najpóźniej przed pierwszym dniem gry (engine/przedDniem) i przed każdym zapisem. */
export function przygotujNowaGrePozniej(s: StanGry, o: { budzetMs?: number; planuj?: (f: () => void) => void } = {}): void {
  dokonczPrzygotowanieNowejGry(); // poprzednia kariera (jeśli jeszcze w kawałkach) najpierw do końca
  const q: KrokiPrzygotowania = []; przygotujNowaGre(s, q);
  _oczekujace = q; ustawPrzedDniem(dokonczPrzygotowanieNowejGry);
  const budzet = o.budzetMs ?? 8, teraz = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  // wolne chwile: requestIdleCallback (przeglądarka woła go, gdy nie rysuje i nie wczytuje ekranu kariery; najpóźniej po 1 s),
  // bez niego (Safari) — co klatkę z odstępem, żeby ekran kariery narysował się pierwszy
  const ric = (globalThis as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
  const planuj = o.planuj ?? (ric ? (f: () => void) => { ric(f, { timeout: 1000 }); } : (f: () => void) => { setTimeout(f, 16); });
  const kawalek = () => {
    if (_oczekujace !== q) return; // dokończone wcześniej (dzień, zapis) albo nowa kariera — nic do zrobienia
    const t0 = teraz();
    do { q.shift()!(); } while (q.length && teraz() - t0 < budzet);
    if (q.length) planuj(kawalek); else { _oczekujace = null; ustawPrzedDniem(null); }
  };
  if (o.planuj) planuj(kawalek);
  else if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => setTimeout(() => planuj(kawalek), 30)); else dokonczPrzygotowanieNowejGry();
}
/** Reszta odroczonego przygotowania — od razu, bez podwójnej pracy (kroki zdejmowane z kolejki). */
export function dokonczPrzygotowanieNowejGry(): void {
  const q = _oczekujace; if (!q) return; _oczekujace = null; ustawPrzedDniem(null);
  while (q.length) q.shift()!();
}
/** Czy przygotowanie nowej kariery jeszcze trwa (testy, pomiar). */
export const przygotowanieNowejGryTrwa = () => !!_oczekujace;

function przygotuj(s: StanGry, o: { nowaGra?: boolean; kolejka?: KrokiPrzygotowania } = {}): StanGry {
  dokonczDzien(); // 2.1.25: dzień poprzedniej kariery liczony etapami kończy się na SWOIM stanie, zanim pamięć modułów zostanie wyczyszczona — nie dopisze się do nowej
  if (!o.nowaGra) wyczyscPamiecModulow(); // łatka 1.14: wczytany zapis nie dziedziczy pamięci modułów poprzedniej gry
  try { const c = s.czasSprzetu; if (c) { ustawCzasSprzetu(c.sezon, c.data ? new Date(c.data) : undefined); wczytajPary(c.pary, c.okres, c.hala, c.dane, s as never, c.druzyny); } } catch { /* stary zapis: zegar sprzętu od pierwszego użycia */ } // zegar sprzętu z zapisu (doZapisu)
  if (o.nowaGra) s.ziarnoMeczow ??= s.trenerSeed ?? `${s.trener ?? ""}|${s.mojKlub}|${s.sezon}`; // P43 (sesja 2): nowa kariera — własna baza ziarna meczów (nie wspólne „”)
  przejmijPamiec(s);
  bazaZiarnaMeczow(s); // P43 (sesja 2): baza ziarna meczów przypięta od razu (nowa gra i wczytanie) — mecz po wczytaniu = mecz bez przerwy
  // SIL-004: każda migracja osobno — błąd jednej (nietypowe pole w starym zapisie) nie może sprawić, że zapis „zniknie”
  // (wcześniej wyjątek → null → „brak zapisu” → nowa gra i autozapis nadpisywał karierę).
  // czasy kroków tylko pod profilem (scripts/stabilnosc/profil-wczytania.ts ustawia globalThis.__dzCzasyMigracji)
  const czasy = (globalThis as { __dzCzasyMigracji?: Record<string, number> }).__dzCzasyMigracji;
  const krok = (nazwa: string, f: () => void) => {
    if (o.kolejka) { const q = o.kolejka; q.push(() => { o.kolejka = undefined; krok(nazwa, f); o.kolejka = q; }); return; } // B5 2.1.23: zbierz na później (ten sam krok, ten sam pomiar)
    const t0 = czasy ? Date.now() : 0;
    const licz = (globalThis as { __dzLicznikKrokow?: Record<string, number> }).__dzLicznikKrokow; if (licz) licz[nazwa] = (licz[nazwa] ?? 0) + 1; // tester (sekcja 280): każdy krok raz
    try { f(); } catch (e) { console.warn(`Migracja zapisu „${nazwa}” nieudana — pomijam.`, e); }
    if (czasy) czasy[nazwa] = (czasy[nazwa] ?? 0) + Date.now() - t0;
  };
  krok("kariera", () => migrujKariere(s));
  krok("trener", () => migrujTrenera(s));
  krok("aktualizacja świata", () => { const r = zastosujPaczkiSwiata(s); const w = wiadomoscAktualizacji(r); if (w) s.wiadomosci?.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: w }); }); // sesja 7 (hak): zaległe paczki zmian prawdziwego świata (engine/aktualizacjaSwiata/rocznik), raz, ze źródłami
  krok("wycofane drużyny", () => { for (const k of Object.values(s.kluby ?? {})) if ((k.karaPunktowa ?? 0) >= 999) { k.karaPunktowa! -= 999; if (!k.karaPunktowa) delete k.karaPunktowa; k.wycofanaZRozgrywek = s.sezon; } }); // 2.1.11: dawne +999 pkt za wycofanie → znacznik
  krok("nazwy lig", () => { for (const l of s.ligi ?? []) l.nazwa = l.nazwa.replace(/^Betclic ([12]) Liga$/, "Betclic $1. Liga"); }); // jednolite nazwy lig centralnych (drzewo awansów PZPN)
  krok("rejestr", () => zasiejRejestr(s)); // historia transferów (stary zapis — ruchy z okna startowego)
  krok("naprawa B1", () => { const r = naprawB1(s); if (r.naprawionych) s.wiadomosci?.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🛠️ Poprawiono historię ${r.naprawionych} prawdziwych zawodników: mecze i gole w karierze klubowej i w reprezentacji nie są już liczone podwójnie.` }); }); // B1 (2.1.20): zapisy z podwojonym dorobkiem po pierwszym wczytaniu (tylko 1. sezon, tylko pewne) — PRZED „kariery realne”, raz na zapis
  krok("kariery realne", () => odswiezKarieryRealne(s)); // prawdziwe historie zawodników (Ekstraklasa → II liga) także w starych zapisach
  krok("osoby generowane", () => { odrealnijNizsze(s, "migracja"); }); // III liga i niżej: osoby z dawnych danych niższych lig (rostery, trenerzy) → generowane; osób z E–II ligi nie rusza (zastępuje dawny krok „trenerzy”); PRZED „dna”
  // imiennicy prawdziwych osób dogenerowani w trakcie gry (juniorzy, wolni, regeneracja kadr AI, sztab, trenerzy — przed barierą
  // w generatorach): inne imię (nazwisko, DNA, statystyki i kariera zostają); cechy twarzy realnych i tak trafiają tylko do osób
  // oznaczonych jako realne (z.realny / trenerReal — ui/three/twarzParametry.cechyRealne). Klubu gracza nie rusza (edytor).
  krok("imiennicy realnych", () => { odrealnijImiennikow(s); });
  krok("spójność karier", () => { uporzadkujKariery(s); }); // generatorKarier/sciezka.ts: bez nakładania etapów, wypożyczenia tylko do innych klubów, rezerwy w ramach klubu, jeden otwarty etap
  krok("barwy", () => zarejestrujBarwy(s));          // barwy klubów stworzonych przez gracza
  krok("ekonomia", () => { migrujEkonomie(s); }); // generatorFinansow: realne pensje i budżety (stare zapisy — przeliczenie pensji, kasy, umów); PRZED „kontrakty”
  krok("kontrakty", () => { if (Object.values(s.zawodnicy ?? {}).some((z) => z && !z.kontraktTyp)) aktualizujTypyKontraktow(s); }); // stare zapisy bez typu umowy; gra bez przerwy wyrównuje typy na przełomie sezonu (sezon.ts) — wczytanie nie robi tego w trakcie sezonu
  krok("umiejetnosci", () => { { const wsz = Object.values(s.zawodnicy ?? {}); zapewnijUmiejetnosci(s, wsz.some((z) => z?.at) ? wsz.filter((z) => z?.at) : wsz, { stabilnie: true }); } }); // osoby bez kodu (urodzone w ostatnim dniu przed zapisem) — jak w grze bez przerwy: następny dzień (dzien.ts), widok wyprowadza je w locie // wczytanie idempotentne: kodowanie bez losowego zaokrąglenia // umiejętności szczegółowe (FM) — stare zapisy: wyprowadzone z atrybutów, OVR bez zmian
  krok("taktyka", () => { migrujTaktyke(s); }); // własne formacje (siatka slotów), nowe instrukcje zespołowe ze starego „stylu ataku”
  krok("nazwy klubów", () => migrujNazwyKlubow(s as any)); // nazwy drużyn jak w tabelach ZPN 2026/27 (słowniki kluczowane nazwą)
  krok("przynależność", () => { zapewnijPrzynaleznosc(s); }); // generatorPrzynaleznosci: stała przynależność klubów (ZPN / podokręg / gmina) — PO „nazwy klubów”
  krok("sponsorzy", () => { for (const sp of (s as any).sponsorzy ?? []) if (sp && ZMIANY_NAZW_SPONSOROW[sp.nazwa]) sp.nazwa = ZMIANY_NAZW_SPONSOROW[sp.nazwa]; }); // nazwy wyraźnie wymyślone
  krok("rezyser", () => { stanRezysera(s); }); // reżyser wydarzeń: stare zapisy dostają pusty stan (napięcie, pamięć, cooldowny)
  krok("transmisja", () => { pamiecTransmisji(s); }); // generatorTransmisji: pamięć fraz komentatorów (stare zapisy — pusta)
  krok("rozmowy", () => { zapewnijPamiecRozmow(s); }); // pamięć rozmów (obietnice, echa, kształty) — stare zapisy dostają pustą pamięć + przeniesione obietnice
  krok("dyscyplina", () => { stanDyscypliny(s); }); // generatorDyscypliny: stare zapisy — pusty stan (komunikaty, orzeczenia, składy orzekające)
  krok("sedziowie", () => { kadraSedziow(s); }); // generator sędziów: kadra kolegium ZPN (stare zapisy — tworzona z ziarna kariery); PRZED „dna”
  krok("kluby UEFA", () => { stanKlubowUefa(s); }); // engine/klubyUefa: prawdziwi zawodnicy LM/LE/LK na rynku (odeszli, propozycje) — stare zapisy: pusty stan
  krok("kalibracja-uefa", () => nakladkaPoWczytaniu(s)); // pozostałość nakładki zdjęta; zapis z meczu UEFA na żywo — nakładka wraca
  krok("kalendarz", () => { const t = migrujKalendarz(s); if (t) s.wiadomosci?.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t }); }); // wersja 2: prawdziwy tydzień kolejki, stałe dni od 2027/28, przełożenia z powodu pucharów UEFA
  krok("wizerunki", () => { migrujWizerunki(s); }); // generator wizerunku: zdjęcia z pliku eksportu → IndexedDB, stare data URI → klucze „wiz:”, rejestr DNA → zdjęcie (2D i 3D)
  krok("kibice — relacje", () => { zapewnijKibiceRelacji(s); });
  krok("kibice — trybuny", () => { zapewnijTrybuny(s); }); // łatka 1.10: hasze opraw, rejestr zdarzeń i kar, sankcje UEFA; dawna wędrująca oprawa → wersja 2 (historia trasy) // łatka 1.9: recydywa kar, transfery do klubów z kosą (stary zapis — czysty stan, uszkodzony — naprawiony)
  krok("ludzie świata", () => { zapewnijLudziSwiata(s); }); // łatka 1.6.7: trwali kibice, stewardzi, policja, dziennikarze, prezesi (stare zapisy — obsadzeni z tożsamości rozmów i życia klubu); PRZED „dna”
  krok("dna", () => { zapewnijDna(s as any); }); krok("historiaOsob", () => { zarejestrujHistorieSwiata(s); }); krok("kreatory112", () => { migrujNapisy(s); zarejestrujMenedzera(s); }); // łatka 1.12: napisy na koszulkach (stare zapisy), wygląd i strój trenera z kreatora menedżera // 2.0.0: wygląd z edytora, stres trenera, ślady urazów → wspólny generator starzenia // każda osoba z unikalnym „DNA wyglądu” (twarz, mimika, postura, chód) // stare zapisy: wyrównaj kontrakty do szczebla klubu (np. amatorzy w IV/III lidze)
  krok("budowa", () => { if (s.budowaWersja == null) zapewnijBudowe(s); }); // wzrost i waga każdej osoby (pierwsza migracja); osoby z ostatniego dnia przed zapisem (zawodnicy, trenerzy, sztaby) — jak w grze bez przerwy: następny dzień (dzien.ts, umiejętności → budowa)
  krok("talenty", () => { if (!s.talenty) zapewnijTalenty(s); }); // tylko pierwsza migracja (gra bez przerwy nie dopisuje kotwic juniorom spoza naboru — wczytanie też nie) // generatorTalentow: juniorzy akademii ze starych zapisów dostają profil i pochodzenie (bez zmian statystyk)
  krok("biografie", () => { if (!s.biografieZDnia && !Object.values(s.zawodnicy ?? {}).some((z) => z?.bio)) zapewnijBiografie(s); }); // pierwsza migracja; nowi z ostatniego dnia — następny dzień (dzien.ts), jak bez przerwy // generatorKarier: biografie zawodników (stare zapisy)
  krok("kariery regionalne", () => { if (!s.karieryRegionalne) { uregulujKarieryFikcyjne(s); s.karieryRegionalne = 1; } }); // raz na zapis (sesja 2): każde wczytanie przepisywało historię — klub, który wypadł z gry (np. na przełomie), stawał się „fikcyjny” i dostawał zamiennik; gra bez przerwy reguluje tylko nowych zawodników (biografie) // generatorKarier: fikcyjne kluby spoza regionu → prawdziwe kluby z regionu
  krok("kronika świata", () => { zapewnijKronikeSwiata(s); });
  krok("rynek", () => { migrujRynek(s); }); // generatorRynku: stan rynku (licytacje, plotki, bonusy) + wymyśleni agenci zamiast prawdziwych // generator świata: ziarno historii klubów + kronika (stare zapisy)
  krok("stadion miejscownik", () => { for (const k of Object.values(s.kluby ?? {})) if (k?.stadion === `Stadion Miejski w ${k.miasto}`) k.stadion = nazwaStadionuMiejskiego(k.miasto) ?? "Stadion Miejski"; }); // scripts/spojnosc: „w Strzyżów” → „w Strzyżowie”
  krok("epoka", () => { zapewnijEpoke(s); }); // generator epoki: sponsorzy lig (nazwy handlowe), barwy klubów założonych w trakcie gry (stare zapisy — pusty stan)
  krok("zycie klubu", () => { migrujZycieKlubu(s); }); // studio życia klubu: stan ludzi, decyzji i pamięci klubu gracza (stare zapisy — pusty stan)
  krok("reprezentacje", () => { migrujReprezentacje(s); });
  krok("poprawki gracza", () => { migrujPoprawkiGracza(s); }); // poprawkiGracza: stan (sieć skautów, zaproszenia na sparingi, księga sponsorów), nazwy sponsorów bez podobieństwa do prawdziwych firm
  krok("umowy sprzętowe", () => { synchronizujSprzet(s); }); // generatorKorkow: umowy sprzętowe zawodników (rozglos) w pamięci modułu — wyczyszczonej wyżej (wyczyscPamiecModulow); gra bez przerwy ma je od końca poprzedniego dnia (rozglosDnia), więc bez tego pierwszy dzień po wczytaniu grał w butach bez umów (inne ryzyko urazu w meczu, 4 kariery 2026-08)
  krok("glosy", () => { zarejestrujGlosyZeStanu(s); }); // generator głosów (ui/glosy): głos trenera gracza (własny/z DNA) i DNA własnej kadry dla mow() // generatorReprezentacji: kadry PZPN, rozgrywki i ranking (stare zapisy — stan od 1 lipca sezonu, dni do dziś po cichu)
  krok("przepisy pzpn", () => { migrujPrzepisyPzpn(s); }); // engine/przepisyPzpn: licencja, mecze przerwane, cennik, reforma PKR (stare zapisy — pusty stan)
  krok("nazwy marek", () => { if (!s.migracjaMarek) { migrujNazwyMarek(s); s.migracjaMarek = 1; } }); // raz na zapis: przejście całego stanu kosztowało 0,3–0,6 s każdego wczytania na SE2 // 1.6.3: dawne nazwy fikcyjnych marek (Pumax → Wichura) — PRZED sponsoringiem
  krok("sponsoring", () => { migrujSponsoring(s); }); // generatorSponsorow: stan (oferty, sprawy, raporty), warunki umów, sponsor techniczny = marka sprzętu
  krok("sklep kibica", () => { migrujSklepKibica(s); }); // sklep kibica: stary sklep klubowy (szalik autorski, statystyki) → pełny fanshop (asortyment, magazyn, kanały)
  krok("trening klubowy", () => { migrujTrening(s); }); // generatorTreningu/stan.ts: plan tygodnia, monitoring obciążeń, plany indywidualne (stare zapisy — tworzony przy pierwszym dniu)
  krok("akademia klubu", () => { migrujAkademie(s); }); // engine/akademia: porządek w umowach i agentach (stare zapisy — stan tworzony przy pierwszym tygodniu)
  krok("sztab i personel", () => { migrujPersonel(s); }); // generatorSztabu: pełny personel klubu gracza (stare zapisy — powstaje leniwie z Klub.sztab i ludzi klubu)
  krok("rynek transferowy gracza", () => { migrujRynekTr(s); }); // rynekTransferowy: propozycje, prawa z umów, klauzule gry, raty (stare zapisy — pusty stan)
  krok("limity kadr", () => { migrujKadryLim(s); }); // kadryLimity: lista zgłoszeń gracza (wycofani) — stare zapisy: pusty stan, limity liczone z kadry
  krok("pensje-miesieczne", () => { migrujPensjeMiesieczne(s); }); // punkt 43 (#19): teksty „zł/kol.” → „zł/mies.” (idempotentne); brakujące pola modułów ocalonych = domyślne (leniwie)
  krok("murawa", () => { migrujMurawe(s); }); // engine/murawa: stary zapis bez murawy działa (stan powstaje w pierwszym dniu), istniejący — uzupełnione pola; rejestr dla 3D
  krok("hot-seat", () => { naprawHotseat(s); }); // engine/hotseat: gra wieloosobowa — menedżerowie bez klubu odpadają, indeksy w zakresie
  krok("urodziny", () => { wlaczWiekWgUrodzin(s); }); // engine/urodziny: wiek sezonowy → wiek w dniu gry (dalej rośnie w dniu urodzin); daty urodzenia bez zmian
  krok("cel zarządu", () => { poprawCelDlugo(s); }); // celeZarzadu: cel długofalowy z innego szczebla (np. „górna połowa Ekstraklasy” po spadku) — liczony od nowa dla obecnej ligi
  krok("statystyki ligowe", () => { migrujStatystykiLigowe(s); }); // engine/statystykiLigowe: dorobek sezonu ligi gracza → agregat (bez minut sprzed aktualizacji)
  krok("księga finansów", () => { migrujKsiegeFinansow(s); }); // engine/ksiegaFinansow: księga kategorii finansów — start z kasy i znanych sum sezonu (sponsorzy, sklep)
  krok("poziom trudności", () => { migrujTrudnosc(s); }); // engine/trudnosc (#1159): dawny „normalny” → „Średni” (też profile hot-seat), stan historii poziomu
  krok("kołnierze świata", () => { kolnierzePrzyWczytaniu(s.kluby); }); // szybka ścieżka z kolnierzSol zapisu (ui/zapisKolnierze); stary zapis — pełne rozstrzygnięcie // ui/kolnierzeSwiata (1.4.2): kluby spoza rejestru — unikalne kołnierze w świecie (stare zapisy bez Klub.kolnierzSol)
  krok("kariera zawodnika", () => { migrujKarieraZawodnika(s); }); // 2.0.0: tryb „kariera zawodnika” (brak pola = menedżer, bez zmian)
  krok("koniec kariery", () => { migrujKoniecKariery(s); });
  krok("dyrektorzy", () => { migrujDyrektorow(s); }); // 2.1.20: zapis bez kadrySam / naborDyrektor = gracz prowadzi sam (bez automatu bez jego decyzji) // 2.0.5: życie po karierze (s.poKarierze) i archiwum emerytur — stare zapisy bez pól działają
  paryButowWTle(s);
  return s;
}
/** 2.3.0: przydział niepowtarzalnych par butów całemu światu w wolnych chwilach (po ~8 ms) — karta zawodnika i mecz mają je potem od ręki. */
function paryButowWTle(s: StanGry): void {
  if (typeof window === "undefined") return; const porcja = (): void => { try { if (!przydzielParySwiata(s as never, "buty", 8) || !przydzielParySwiata(null, "hala", 8)) void zaplanuj(porcja, { nazwa: "pary butów", ciezka: false }); } catch { /* przydział powstanie przy pierwszym użyciu */ } };
  void zaplanuj(porcja, { nazwa: "pary butów", ciezka: false });
}

/** Powód odmowy ostatniego wczytania slotu (tryb „jeden zapis”) albo null. */
let odmowaWczytania: string | null = null;
export const powodOdmowyWczytania = () => odmowaWczytania;
export async function wczytajSlot(id: string): Promise<StanGry | null> {
  odmowaWczytania = null;
  await wczytajDaneGry();
  try {
    const o = await odczytajBezpiecznie(MAG, SLOT(id)); // P117: ucięty slot → kompletny klucz roboczy
    if (!o) return null;
    const s = poOdzysku(przygotuj(JSON.parse(o.tekst) as StanGry), o.zrodlo);
    odmowaWczytania = odmowaJednegoZapisu(s); if (odmowaWczytania) return null; // trudnosc: Legendarny „jeden zapis”
    s.slotId = id;
    return s;
  } catch {
    return null;
  }
}

// ——— 2.0.0: kariera zawodnika — autozapis i sloty pod osobnymi kluczami ———
/** Autozapis kariery zawodnika (null = brak). Zapisuje go `zapisz(s)` (rozpoznaje tryb po s.karieraZawodnika). */
export async function wczytajKarieraZawodnika(): Promise<StanGry | null> {
  await wczytajDaneGry();
  try { const o = await odczytajBezpiecznie(MAG, KLUCZ_KZ, PIERSCIEN(true), [KLUCZ_KZ_KOPII]); if (o) { const s = przygotuj(JSON.parse(o.tekst) as StanGry); if (jestKZ(s)) return poOdzysku(s, o.zrodlo); } } catch { /* uszkodzony */ } // P117
  return null;
}
export async function wczytajSlotZawodnika(id: string): Promise<StanGry | null> {
  await wczytajDaneGry();
  try { const o = await odczytajBezpiecznie(MAG, SLOT_KZ(id)); if (!o) return null; const s = poOdzysku(przygotuj(JSON.parse(o.tekst) as StanGry), o.zrodlo); if (!jestKZ(s)) return null; s.slotId = id; return s; } catch { return null; } // P117
}
export async function usunSlotZawodnika(id: string) {
  try { await usunBezpiecznie(MAG, SLOT_KZ(id)); await wstaw(INDEKS_KZ, JSON.stringify((await listaZapisowZawodnika()).filter((x) => x.id !== id))); } catch { /* nic */ }
}
export async function usunZapisZawodnika() {
  _nastepny = null; if (_wToku) await _wToku.catch(() => {});
  try { window.localStorage.removeItem("dz_meta_kz"); } catch { /* */ }
  await usunBezpiecznie(MAG, KLUCZ_KZ); await usun(KLUCZ_KZ_KOPII).catch(() => {});
  await usunPierscien(MAG, PIERSCIEN(true)); // P117
}

// ——— P117: autozapisy z rotacją (3 ostatnie momenty) i eksport dowolnego zapisu ———
/** Autozapisy kariery (najnowszy pierwszy): menedżera albo zawodnika. */
export async function listaAutozapisowGry(kz: boolean): Promise<MetaAutozapisu[]> { return listaAutozapisow(MAG, PIERSCIEN(kz)); }
/** Wczytuje autozapis z pierścienia (tryb „jeden zapis” — odmowa jak przy slocie). */
export async function wczytajAutozapis(nr: number, kz: boolean): Promise<StanGry | null> {
  odmowaWczytania = null;
  await wczytajDaneGry();
  try {
    const t = await pobierz(kluczPierscienia(PIERSCIEN(kz), nr)); if (!t) return null;
    const s = przygotuj(JSON.parse(t) as StanGry); if (jestKZ(s) !== kz) return null;
    if (!kz) { odmowaWczytania = odmowaJednegoZapisu(s); if (odmowaWczytania) return null; }
    delete s.slotId; return s;
  } catch { return null; }
}
/** Eksport slotu do pliku bez wczytywania gry (lista „Wczytaj grę”). */
export async function eksportujSlot(id: string, kz: boolean): Promise<string | null> {
  const o = await odczytajBezpiecznie(MAG, kz ? SLOT_KZ(id) : SLOT(id));
  if (!o) return "Nie udało się odczytać tego zapisu.";
  return eksportujDoPliku(JSON.parse(o.tekst) as StanGry);
}
/** Przygotowanie (migracje) stanu z tekstu bez magazynu — testy i import. */
export function przygotujZTekstu(t: string): StanGry { return przygotuj(JSON.parse(t) as StanGry); }

export async function usunSlot(id: string) {
  try {
    await usunBezpiecznie(MAG, SLOT(id));
    const lista = (await listaZapisow()).filter((x) => x.id !== id);
    await wstaw(INDEKS, JSON.stringify(lista));
  } catch { /* nic */ }
}

// ——— Eksport / import pliku zapisu (przenoszenie gry między urządzeniami, kopia zapasowa) ———
/** Pobiera plik .json z zapisem (web). */
export function eksportujDoPliku(s: StanGry): string | null {
  if (Platform.OS !== "web") return "Eksport do pliku działa w wersji przeglądarkowej.";
  const klub = s.kluby?.[s.mojKlub];
  const nazwa = `dziewiatka-${(klub?.nazwa ?? "kariera").replace(/[^\p{L}\p{N}]+/gu, "-")}-sezon-${s.sezon}.json`;
  dokonczDzien(); // 2.1.25: eksport tylko po zakończonym dniu
  const tekst = JSON.stringify(zEksportemWizerunkow(s)); // plik zawiera zdjęcia trenera i własnych zawodników (zapis w pamięci — tylko klucze)
  // iPhone/iPad (szczególnie gra dodana do ekranu początkowego) ignoruje „pobierz plik” — tam okno Udostępnij → „Zachowaj w Plikach”
  try {
    const plik = new File([tekst], nazwa, { type: "application/json" });
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
    if (nav.share && nav.canShare?.({ files: [plik] })) {
      nav.share({ files: [plik], title: "Zapis kariery — Dziewiątka" }).catch(() => {});
      return null;
    }
  } catch { /* przeglądarka bez File/share — zwykłe pobieranie niżej */ }
  const url = URL.createObjectURL(new Blob([tekst], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url; a.download = nazwa;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
  return null;
}
/** Wczytuje zapis z tekstu (plik albo wklejony ze schowka). */
export function zapisZTekstu(t: string): StanGry {
  let s: StanGry;
  try { s = JSON.parse(t.trim().replace(/^\uFEFF/, "")) as StanGry; } catch { throw new Error("To nie jest poprawny plik zapisu (plik uszkodzony albo w innym formacie)."); }
  if (!s || !s.kluby || !s.mojKlub || !s.ligi) throw new Error("To nie jest plik zapisu DZIEWIĄTKI.");
  delete s.slotId; // zaimportowany zapis dostanie własny slot przy zapisie
  const w = przygotuj(s);
  const odm = odmowaJednegoZapisu(w); if (odm) throw new Error(odm); // trudnosc: Legendarny „jeden zapis”
  return w;
}
/** Kopiuje zapis do schowka (zapas, gdy plik nie chce się zapisać/otworzyć — np. przeniesienie przez notatkę lub wiadomość). */
export async function kopiujZapisDoSchowka(s: StanGry): Promise<string> {
  if (Platform.OS !== "web" || !navigator.clipboard) return "Schowek niedostępny w tej przeglądarce.";
  dokonczDzien(); await navigator.clipboard.writeText(JSON.stringify(zEksportemWizerunkow(s))); // 2.1.25: tylko pełny dzień
  return "📋 Zapis skopiowany do schowka — wklej go np. do Notatek, a w nowej grze użyj „Wklej zapis ze schowka”.";
}
/** Wczytuje zapis wklejony ze schowka. */
export async function wklejZapisZeSchowka(): Promise<StanGry> {
  if (Platform.OS !== "web" || !navigator.clipboard) throw new Error("Schowek niedostępny w tej przeglądarce.");
  const t = await navigator.clipboard.readText();
  await wczytajDaneGry();
  return zapisZTekstu(t);
}
/** Otwiera wybór pliku i wczytuje zapis (web). Na iPhonie pole musi być w dokumencie i bez zawężania typu (pliki .json z Udostępnij często nie mają rozpoznanego typu). */
export function importujZPliku(): Promise<StanGry> {
  return new Promise((ok, zle) => {
    if (Platform.OS !== "web") { zle(new Error("Import z pliku działa w wersji przeglądarkowej.")); return; }
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = ".json,.txt,application/json,text/plain,application/octet-stream,*/*";
    inp.style.position = "fixed"; inp.style.left = "-1000px"; inp.style.opacity = "0";
    document.body.appendChild(inp);
    const sprzataj = () => setTimeout(() => inp.remove(), 1000);
    inp.onchange = () => {
      const f = inp.files?.[0];
      sprzataj();
      if (!f) { zle(new Error("Nie wybrano pliku.")); return; }
      const czytaj = (f as File & { text?: () => Promise<string> }).text ? f.text() : new Promise<string>((r, e) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result)); fr.onerror = () => e(fr.error); fr.readAsText(f); });
      czytaj.then(async (t) => { await wczytajDaneGry(); ok(zapisZTekstu(t)); }).catch((e) => zle(e instanceof Error ? e : new Error("Nie udało się odczytać pliku.")));
    };
    inp.click();
  });
}

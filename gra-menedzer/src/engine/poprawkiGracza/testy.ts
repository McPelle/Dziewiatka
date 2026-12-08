// Testy zawodników — rozszerzenie engine/testy.ts:
// • zaproszenie na testy zawodnika Z KLUBU (wypatrzonego w sparingu albo przez skauta): prośba do klubu o zgodę,
//   odpowiedź po 1–3 dniach (amator/rezerwowy niższego szczebla — zwykle tak; kluczowy zawodnik, wyższy szczebel — nie);
//   testowany trenuje z drużyną krótko (ok. 2 kolejki), dalej należy do swojego klubu;
// • raport sztabu z testów (trener/asystent, skaut, trener przygotowania, fizjoterapeuta) + werdykt;
// • jednorazowe przedłużenie testów (+2 kolejki);
// • status prawny i ścieżka podpisu wg przepisów PZPN: wolny zawodnik (rejestracja także poza oknem), amator z deklaracją
//   (zgoda klubu, karta zawodnika, ekwiwalent za wyszkolenie młodego), amator bez ważnej deklaracji, zawodnik z kontraktem
//   (transfer w oknie albo umowa wstępna w ostatnich 6 miesiącach). Podpis zawsze przez pełne negocjacje (zlozOferte).
import { SKROT_POZ } from "../../data/pozycje";
import { deklaracjaWazna } from "../generatorRynku/amatorzy";
import { oknoOtwarte } from "../sezon";
import { poziomSztabu } from "../sztab";
import { wartosc } from "../swiat";
import { limitTestow, ileTestowanych, mozeTesty, podpiszZTestow, raportTestu } from "../testy";
import { zlozOferte } from "../transfery";
import type { StanGry, Zawodnik } from "../types";
import { dzienGryP, intR, rngP, stanPoprawek, wiadomoscP, wybierzR } from "./stan";
import { czKlubu } from "../audyt2026/rodzaj";
import { dopKlubu, dopOsoby, imieINazwisko } from "../odmiana";
import { czTer } from "../audyt2026/rodzaj";
import { wycenaTransferowa } from "../rynekTransferowy/wycena";

const nazw = (z: Zawodnik) => imieINazwisko(z);
const zl = (x: number) => `${Math.round(x).toLocaleString("pl-PL")} zł`;

/** Status prawny zawodnika (do testów / podpisu) — krótkie punkty dla UI. */
export function statusPrawny(s: StanGry, z: Zawodnik): { etykieta: string; punkty: string[]; mozna: boolean } {
  const okno = oknoOtwarte(s);
  if (!z.klubId) return { etykieta: "🆓 Wolny zawodnik", mozna: true, punkty: ["Bez przynależności klubowej — można go zarejestrować także poza oknem transferowym.", "Karta zawodnika: zgłoszenie w Extranecie po podpisaniu umowy/deklaracji."] };
  const klub = s.kluby[z.klubId]?.nazwa ?? "klub";
  if (z.kontraktTyp === "amator") {
    if (deklaracjaWazna(s, z)) return { etykieta: `🎽 Amator z deklaracją gry (${klub})`, mozna: okno, punkty: [
      `Przejście wymaga zgody ${klub} (wydanie karty zawodnika)${z.wiek <= 23 ? " — klub może żądać ekwiwalentu za wyszkolenie" : ""}.`,
      okno ? "Okno transferowe otwarte — zmiana barw możliwa od razu po porozumieniu." : "Okno zamknięte — rejestracja w nowym klubie dopiero w najbliższym oknie.",
    ] };
    return { etykieta: `🎽 Amator bez ważnej deklaracji (${klub})`, mozna: true, punkty: ["Deklaracja gry wygasła — może zmienić klub bez zgody poprzedniego (karta do wydania).", okno ? "Okno otwarte." : "Rejestracja w najbliższym oknie (zmiana barw amatora)."] };
  }
  const doKonca = Math.max(0, (z.kontraktDo ?? s.sezon) - s.sezon);
  return { etykieta: `📄 Kontrakt w ${klub} (do ${z.kontraktDo}/${String(((z.kontraktDo ?? s.sezon) + 1) % 100).padStart(2, "0")})`, mozna: okno, punkty: [
    okno ? `Transfer możliwy w otwartym oknie — kwota ok. ${zl(wycenaTransferowa(s, z))}.` : "Okno zamknięte — transfer dopiero w najbliższym oknie.",
    doKonca === 0 ? "Ostatni rok umowy: od rundy wiosennej można podpisać umowę wstępną (bez kwoty odstępnego)." : `Umowa ważna jeszcze ${doKonca} ${doKonca === 1 ? "rok" : "lata"}.`,
  ] };
}

/** Raport sztabu z testów: oceny poszczególnych ról (dokładność wg ich poziomu i liczby obserwacji) + werdykt. */
export function raportSztabuTestu(s: StanGry, z: Zawodnik): { rola: string; ocena: string }[] {
  if (!z.test) return [];
  const obs = z.test.obs; const r = rngP(s, "raportTestu", z.id, Math.floor(obs));
  const k = s.kluby[s.mojKlub]; const naPoz = (x: Zawodnik) => z.pozS ? x.pozS === z.pozS || (x.pozycjeDodatkowe ?? []).includes(z.pozS) : x.poz === z.poz;
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && naPoz(x)).sort((a, b) => b.umiej - a.umiej);
  const miejsce = kadra.filter((x) => x.umiej > z.umiej).length + 1;
  const out: { rola: string; ocena: string }[] = [];
  const asy = poziomSztabu(s, "asystent");
  out.push({ rola: "🧑‍🏫 Trener/asystent", ocena: obs < 1 ? "Za wcześnie — chce go zobaczyć w grze." : `Na treningach ${z.forma >= 1 ? "wyraźnie się wyróżnia" : z.forma <= -1 ? "jeszcze bez rytmu" : "solidny"}; w hierarchii na pozycji ${z.pozS ? SKROT_POZ[z.pozS] : z.poz} byłby ${miejsce}. z ${kadra.length + 1}${asy >= 3 ? `, charakter: ${z.cechy?.length ? z.cechy.slice(0, 2).join(", ") : "spokojny, bez problemów"}` : ""}.` });
  const sk = poziomSztabu(s, "skaut");
  if (sk) { const zapas = z.potencjal - z.umiej; const szum = Math.round((r() - 0.5) * Math.max(0, 12 - sk * 2 - obs)); out.push({ rola: "🔎 Skaut", ocena: z.wiek > 27 ? "Jest tym, kim jest — bez większego zapasu rozwoju." : zapas + szum >= 12 ? "Duży zapas rozwoju — przy regularnej grze może urosnąć." : zapas + szum >= 6 ? "Jeszcze się rozwinie." : "Raczej blisko swojego sufitu." }); }
  const kond = poziomSztabu(s, "kondycja");
  if (kond) out.push({ rola: "🏃 Trener przygotowania", ocena: z.kondycja >= 85 ? "Świetnie przygotowany fizycznie." : z.kondycja >= 70 ? "Przyzwoita wydolność, do podciągnięcia w mikrocyklu." : "Brak rytmu — potrzebuje kilku tygodni pracy." });
  const fiz = poziomSztabu(s, "fizjo");
  if (fiz) out.push({ rola: "🩺 Fizjoterapeuta", ocena: (z.urazy ?? 0) >= 2 || (z as { poKontuzji?: string }).poKontuzji ? `Uwaga na historię urazów${(z as { poKontuzji?: string }).poKontuzji ? ` (${(z as { poKontuzji?: string }).poKontuzji})` : ""} — badania przed podpisem obowiązkowe.` : "Bez przeciwwskazań zdrowotnych." });
  const w = (z.test.werdykt ?? "");
  out.push({ rola: "📋 Werdykt", ocena: obs < 1 ? "Brak decyzji — za mało obserwacji." : miejsce <= 2 && z.test.max - z.test.min <= 5 ? `Polecamy podpisać — ${w || "wzmocni skład"}.` : miejsce <= 4 ? `Do rozważenia jako uzupełnienie kadry (${w || "solidny"}).` : "Nie wzmocni nas teraz — można odesłać." });
  void wybierzR;
  return out;
}

/** Jednorazowe przedłużenie testów o 2 kolejki. */
export function przedluzTesty(s: StanGry, id: string): string | null {
  const z = s.zawodnicy[id]; if (!z?.test) return "Ten zawodnik nie jest na testach.";
  if (z.test.przedluzony) return "Testy można przedłużyć tylko raz.";
  z.test.do = Math.max(z.test.do, s.kolejka) + 2; z.test.przedluzony = true;
  const st = stanPoprawek(s); if (!st.testyPrzedluzone.includes(id)) st.testyPrzedluzone.push(id);
  wiadomoscP(s, `🧪 Testy ${dopOsoby(z)} przedłużone o 2 kolejki${z.test.zKlubu ? ` (za zgodą ${s.kluby[z.test.zKlubu] ? dopKlubu(s.kluby[z.test.zKlubu].nazwa) : "klubu"})` : ""}.`);
  return null;
}

/** Prośba do klubu o zgodę na testy jego zawodnika. */
export function zaprosNaTestyZKlubu(s: StanGry, zId: string): string | null {
  const z = s.zawodnicy[zId]; const moj = s.kluby[s.mojKlub];
  if (!z) return "Brak zawodnika.";
  if (!z.klubId) return null; // wolny — zwykła ścieżka (wezNaTesty)
  if (z.klubId === s.mojKlub) return "To Twój zawodnik.";
  if (!mozeTesty(s)) return "Testy są możliwe w trakcie sezonu i okresu przygotowawczego.";
  if (ileTestowanych(s) + stanPoprawek(s).prosbyTesty.length >= limitTestow(s)) return `Limit testowanych (${limitTestow(s)}) — zakończ inny test.`;
  if ((moj.testowani ?? []).includes(zId)) return "Już jest na testach.";
  const st = stanPoprawek(s);
  if (st.prosbyTesty.some((p) => p.zId === zId)) return "Prośba już wysłana — czekaj na odpowiedź klubu.";
  const r = rngP(s, "prosbaTesty", zId, s.sezon);
  st.prosbyTesty.push({ zId, klubId: z.klubId, dzien: dzienGryP(s) + intR(r, 1, 3), wyslana: dzienGryP(s) });
  wiadomoscP(s, `📨 Prośba do ${s.kluby[z.klubId] ? dopKlubu(s.kluby[z.klubId].nazwa) : "klubu"} o zgodę na testy ${dopOsoby(z)} — odpowiedź w ciągu kilku dni.`);
  return null;
}

/** Codziennie: odpowiedzi klubów na prośby o testy. */
export function dzienProsbTesty(s: StanGry): void {
  const st = stanPoprawek(s); const dzis = dzienGryP(s); const moj = s.kluby[s.mojKlub];
  for (const p of [...st.prosbyTesty]) {
    if (p.dzien > dzis) continue;
    st.prosbyTesty = st.prosbyTesty.filter((x) => x !== p);
    const z = s.zawodnicy[p.zId]; const k = s.kluby[p.klubId];
    if (!z || !k || z.klubId !== p.klubId) continue;
    const r = rngP(s, "zgodaTesty", p.zId, p.wyslana);
    const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej);
    const kluczowy = kadra.findIndex((x) => x.id === z.id) < 11;
    let pz = 0.55 + (k.poziom - moj.poziom) * 0.12 + (z.kontraktTyp === "amator" ? 0.15 : 0) - (kluczowy ? 0.35 : 0) + ((z.kontraktDo ?? 0) <= s.sezon ? 0.1 : 0);
    if (k.poziom < moj.poziom) pz -= 0.25;
    if (r() >= Math.max(0.05, Math.min(0.92, pz))) {
      wiadomoscP(s, `❌ ${k.nazwa} ${czTer(k.nazwa, "nie zgadza", "nie zgadzają")} się na testy ${dopOsoby(z)}: ${wybierzR(r, kluczowy ? ["„To podstawowy zawodnik — nie puścimy go w trakcie sezonu.”", "„Nie ma mowy, jest nam potrzebny co tydzień.”"] : ["„Jeśli go chcecie — złóżcie ofertę.”", "„Nie testujemy naszych zawodników w innych klubach.”", "„Może latem, teraz nie.”"])}`);
      continue;
    }
    if (ileTestowanych(s) >= limitTestow(s)) { wiadomoscP(s, `${k.nazwa} ${czKlubu(k.nazwa, "zgodził", "zgodzili")} się na testy ${dopOsoby(z)}, ale nie masz już wolnego miejsca na testowanych.`); continue; }
    moj.testowani = [...(moj.testowani ?? []), z.id];
    const skaut = poziomSztabu(s, "skaut"); const w = Math.max(0, 8 - skaut);
    z.test = { do: s.kolejka + 2, sezon: s.sezon, obs: 0, min: Math.max(1, Math.round(z.umiej - w)), max: Math.min(99, Math.round(z.umiej + w)), werdykt: "za wcześnie na ocenę", zKlubu: k.id };
    wiadomoscP(s, `✅ ${k.nazwa} ${czTer(k.nazwa, "zgadza", "zgadzają")} się — ${nazw(z)} trenuje z Twoją drużyną na testach przez ok. 2 kolejki (dalej jest zawodnikiem ${dopKlubu(k.nazwa)}).`);
  }
}

/** Po terminie testów zawodnika z klubu — wraca do swojego klubu (gdy nie toczą się negocjacje). */
export function koniecTestowZKlubu(s: StanGry): void {
  const moj = s.kluby[s.mojKlub];
  for (const id of [...(moj.testowani ?? [])]) {
    const z = s.zawodnicy[id]; if (!z?.test?.zKlubu) continue;
    const negocjuje = (s.negocjacje ?? []).some((n) => n.zawodnikId === id && n.etap !== "zakonczona" && n.etap !== "zerwana");
    if (z.klubId === s.mojKlub) { moj.testowani = (moj.testowani ?? []).filter((x) => x !== id); z.test = undefined; continue; } // podpisany
    if (z.klubId !== z.test.zKlubu || (s.kolejka > z.test.do && !negocjuje) || z.test.sezon !== s.sezon) {
      moj.testowani = (moj.testowani ?? []).filter((x) => x !== id);
      wiadomoscP(s, `🧪 ${nazw(z)} kończy testy i wraca do ${s.kluby[z.test.zKlubu] ? dopKlubu(s.kluby[z.test.zKlubu].nazwa) : "swojego klubu"}. ${raportTestu(z)}`);
      z.test = undefined;
    }
  }
}

/** Podpis testowanego wg statusu: wolny → negocjacje z zawodnikiem; z klubu → oferta do klubu (transfer/karta) albo umowa wstępna. */
export function podpiszTestowanego(s: StanGry, id: string): string | null {
  const z = s.zawodnicy[id]; if (!z) return "Brak zawodnika.";
  if (!z.test?.zKlubu || !z.klubId) return podpiszZTestow(s, id);
  if ((z.test.obs ?? 0) < 1) return "Za wcześnie — obejrzyj go przynajmniej na jednym treningu/sparingu.";
  const sp = statusPrawny(s, z);
  const moj = s.kluby[s.mojKlub];
  const pensja = Math.max(0, Math.round((z.pensja || 0) * 1.1 / 10) * 10);
  const kwota = z.kontraktTyp === "amator" ? (z.wiek <= 23 ? Math.round(Math.max(500, wartosc(z) * 0.15) / 100) * 100 : 0) : Math.round(wycenaTransferowa(s, z) / 1000) * 1000; // rynekTransferowy/wycena
  if (!sp.mozna) {
    if (z.kontraktTyp !== "amator" && (z.kontraktDo ?? 0) <= s.sezon) return zlozOferte(s, id, { kwota: 0, pensja: Math.max(pensja, 100), lata: 2 }, { wstepna: true, zrodlo: "testy" });
    return `${sp.etykieta}: ${sp.punkty[sp.punkty.length - 1]}`;
  }
  if (moj.kasa < kwota) return `Brakuje pieniędzy na ${z.kontraktTyp === "amator" ? "ekwiwalent" : "kwotę odstępnego"} (${zl(kwota)}).`;
  return zlozOferte(s, id, { kwota, pensja: Math.max(pensja, 100), lata: 2 }, { zrodlo: "testy" });
}

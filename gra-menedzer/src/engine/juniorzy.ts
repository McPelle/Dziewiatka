// Zespół juniorów (U-21) i akademia „z ulicy". Osobny skład młodzieżowy przy Twoim klubie:
//  - adepci „z ulicy" (bezklubowi, bardzo młodzi) organicznie trafiają do akademii w trakcie sezonu,
//  - juniorzy szybko rozwijają się (gra U-21 + szkolenie), poziom akademii przyspiesza,
//  - możesz promować juniora do pierwszego zespołu; absolwenci (>21 l.) awansują albo odchodzą.
// Juniorzy mają klubId = Twój klub, ale NIE są w k.zawodnicy (dopóki ich nie promujesz) — stąd osobna lista k.juniorzy.
import { szlifStyluAkademii } from "./aiKlubu/stylKlubu";
import { blokadaPowolania, rozpocznijPrzyjecie } from "./przepisyKadrowe/przyjeciaAkademii"; // punkt 43 (#24)
import { mozeGracWSeniorach } from "./mecz";
import { ostatniKlub, zapiszTransfer } from "./rejestrTransferow";
import { blokadaZgloszenia } from "./kadryLimity/zgloszenie";
import { dopKlubu, narzKlubu, imieINazwisko } from "./odmiana";
import { los, losInt, szansa, wybierz } from "./losuj";
import { koniecUmowy, naliczSezonDoKariery, nadajNumerNowemu, KADRA, kontraktTyp, nowyZawodnik, pensjaDla, zakresUmiej } from "./swiat";
import { rozwinAtrybuty } from "./atrybuty";
import type { Klub, StanGry, Zawodnik } from "./types";
import { komunikatOdkrycia, mnoznikRozwojuTalentu, profilujTalent, tydzienTalentow } from "./generatorTalentow";
import { GWIAZDKI_CERT, mnoznikNaboru, mnoznikRozwojuAkademii, poNaborzeAkademii, stanAkademii, tydzienAkademii, type PoziomCertyfikatu } from "./akademia";
import { dataGry } from "./extranet";
import { rezerwyGracza } from "./rezerwyKlubu/gracz"; // 2.1.20 [akademia]: junior do rezerw klubu

export const LIMIT_JUNIOROW = 30; // akademia musi obsadzić dwa zespoły: U-19 i U-17

/** Kwalifikacja wiekowa do kategorii juniorskiej (rocznikowo: U-19 ≤ 19 l., U-17 ≤ 17 l.). */
/** Najstarszy rocznik akademii: po przekroczeniu zawodnik opuszcza juniorów (wspólne dla obu trybów). */
export const WIEK_MAKS_JUNIORA = 19;
export function eligibleJun(z: Zawodnik, kat: "U19" | "U17"): boolean {
  return kat === "U19" ? z.wiek <= 19 : z.wiek <= 17;
}
/** Juniorzy klubu w danej kategorii, posortowani wg OVERALL (do wystawienia w lidze juniorów). */
export function skladJun(s: StanGry, klubId: string, kat: "U19" | "U17"): Zawodnik[] {
  return (s.kluby[klubId]?.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && z.klubId === klubId && eligibleJun(z, kat)).sort((a, b) => b.umiej - a.umiej);
}

/** Poziom akademii 1–5 (lokalnie, bez importu z sezon.ts — unika cyklu). */
function poziomAkad(k: Klub): number {
  return k.akademia ?? Math.max(1, Math.min(5, Math.round(k.renoma * 5) || 1));
}
function wiadomosc(s: StanGry, tekst: string) {
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
}
/** SIL-067: numer wg wspólnej logiki (swiat.ts nadajNumerNowemu — numery zastrzeżone, preferencje pozycji, bez duplikatów). */
function numerWolny(s: StanGry, k: Klub, z: Zawodnik): number {
  nadajNumerNowemu(s, k, z); return z.numer;
}

/** Juniorzy (U-21) Twojej akademii — posortowani wg potencjału. */
export function juniorzy(s: StanGry): Zawodnik[] {
  return (s.kluby[s.mojKlub].juniorzy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.potencjal - a.potencjal);
}
export function czyJunior(s: StanGry, id: string): boolean {
  return (s.kluby[s.mojKlub].juniorzy ?? []).includes(id);
}

/** Generuje surowego, bardzo młodego adepta (bezklubowego) dla akademii klubu. */
function adept(s: StanGry, k: Klub, wiekZadany?: number, wejscie: "start" | "ulica" = "ulica"): Zawodnik {
  const poz = wybierz(KADRA);
  const z = nowyZawodnik(s, Math.min(9, k.poziom + 1), poz, { mlody: true }); // jakość blisko szczebla klubu
  const wiek = wiekZadany ?? (szansa(0.4) ? losInt(14, 16) : losInt(16, 18));
  const roznica = Math.max(0, 17 - wiek);
  if (roznica > 0) rozwinAtrybuty(z, -roznica * 1.5); // młodszy = surowszy (łagodniej)
  z.wiek = wiek;
  const aN = poziomAkad(k) / 5;
  const perelka = szansa(0.05 + aN * 0.1);
  z.potencjal = Math.min(94, Math.max(z.potencjal, Math.round(z.umiej + los(12, 22) + aN * 10 + (perelka ? losInt(6, 16) : 0))));
  z.klubId = k.id;
  z.kontraktTyp = "amator";
  z.pensja = 0;
  z.numer = 0;
  z.kontuzja = 0;
  z.zawieszenie = 0;
  z.kariera = [{ klub: k.nazwa, od: s.sezon, do: null, mecze: 0, gole: 0 }];
  z.wychowanek = k.nazwa; // adept Twojej akademii = wychowanek klubu
  szlifStyluAkademii(s, k, z); // 2.1.22 P40: akademia uczy pod styl klubu (każdy klub)
  profilujTalent(s, z, k, wejscie); // generatorTalentow: chłopiec z rocznika akademii — miejscowość, szkółka, profil rozwoju, perełka
  z.pochodzenie ??= miastoRegionu(s, k); // wychowanek pochodzi z miasta w województwie klubu (B2)
  return z;
}

/** Pula miast z województwa klubu: miasta klubów z regionalnych szczebli (V liga→klasa B) + własne miasto. */
function miastoRegionu(s: StanGry, k: Klub): string {
  if (szansa(0.4)) return k.miasto; // najczęściej z miasta klubu (lokalny chłopak)
  const pula: string[] = [];
  for (const liga of s.ligi) {
    if (liga.poziom < 5) continue; // tylko szczeble regionalne (woj.) — tam są miasta z tego województwa
    for (const id of liga.kluby) { const m = s.kluby[id]?.miasto; if (m) pula.push(m); }
  }
  return pula.length ? wybierz(pula) : k.miasto;
}

/** Co tydzień: szansa, że adept „z ulicy" trafi do akademii (rośnie z poziomem akademii). */
export function naborUlicy(s: StanGry): void {
  const k = s.kluby[s.mojKlub];
  k.juniorzy ??= [];
  tydzienTalentow(s); // generatorTalentow: turnieje roczników, debiuty wychowanków, plotki o perełkach z regionu
  try { tydzienAkademii(s); } catch (e) { console.warn("Akademia — tydzień", e); } // engine/akademia: finanse, agenci, szkoła, rodzice, kadry wojewódzkie, certyfikacja, urazy wzrostowe
  if (k.juniorzy.length >= LIMIT_JUNIOROW) return;
  const aN = poziomAkad(k) / 5;
  if (!szansa((0.04 + aN * 0.08) * mnoznikNaboru(s))) return; // ~5–12%/tydz. zależnie od akademii; UKS-y partnerskie, składka, certyfikat
  const z = adept(s, k);
  if (!poNaborzeAkademii(s, z)) { delete s.zawodnicy[z.id]; return; } // efekt daty urodzenia: drobny, późno urodzony odpada na testach (chyba że akademia ocenia wg wieku biologicznego)
  k.juniorzy.push(z.id);
  wiadomosc(s, komunikatOdkrycia(s, z)); // kanał: turniej, polecenie trenera szkolnego, orlik, UKS…
  try { rozpocznijPrzyjecie(s, z, "nabór"); } catch { /* punkt 43 (#24): zgoda rodziców, badania, karta w Extranecie */ }
}

/** Co tydzień: rozwój juniorów (przyspieszany akademią). 2.0.0: wcześniej 0,26/0,18 na tydzień — juniorzy rośli 12–17 OVR/rok
 *  (15-latek z OVR 40 miał 70 w wieku 17 lat); realnie 15–17 l. ok. 4–8 OVR/rok, 18–19 l. ok. 2–5 (scripts/kariera-zawodnika/test_rozwoj_juniorow.ts). */
export function rozwojJuniorow(s: StanGry): void {
  const k = s.kluby[s.mojKlub];
  const aN = poziomAkad(k) / 5;
  const miesiac = dataGry(s).getMonth() + 1;
  for (const id of k.juniorzy ?? []) {
    const z = s.zawodnicy[id];
    if (!z) continue;
    z.kondycja = 100;
    if (z.kontuzja > 0) z.kontuzja--;
    if (z.umiej < z.potencjal) {
      const mn = (z.wiek <= 17 ? 0.07 : 0.045) * (0.9 + aN * 0.7) * mnoznikRozwojuTalentu(z) * mnoznikRozwojuAkademii(s, z, miesiac); // gra U-21 + szkolenie = szybko; profil talentu (wczesny/późny); akademia: certyfikat, legenda, szkoła, rodzice, dojazdy, urazy wzrostowe, sztab
      rozwinAtrybuty(z, mn * los(0.5, 1.5));
    }
  }
}

/** Promocja juniora do pierwszego zespołu (na Twoje polecenie). */
export function promujJuniora(s: StanGry, id: string): string | null {
  const k = s.kluby[s.mojKlub];
  if (!czyJunior(s, id)) return "To nie jest junior z Twojej akademii.";
  const z = s.zawodnicy[id];
  if (!mozeGracWSeniorach(z)) return "Za młody na grę w seniorach (od 16 lat; od 15 — za zgodą rodziców i lekarza)."; // 2.1.20: jak wypożyczenie i rezerwy
  { const bl = blokadaZgloszenia(s, k.id, z); if (bl) return `⛔ ${bl}`; } // kadryLimity
  { const bl = blokadaPowolania(s, id); if (bl) return `⛔ ${bl}`; } // punkt 43 (#24): junior w trakcie przyjęcia do akademii
  k.juniorzy = (k.juniorzy ?? []).filter((x) => x !== id);
  k.zawodnicy.push(id); zapiszTransfer(s, z, undefined, k.nazwa, "akademia");
  z.kontraktTyp = kontraktTyp(k.poziom); // junior w pierwszym zespole — umowa wg szczebla
  z.kontraktDo = koniecUmowy(s, 3, z.wiek); // SIL-005
  z.pensja = z.kontraktTyp === "amator" ? 0 : Math.round(pensjaDla(z.umiej, k.poziom, s) * 0.6); // 2.0.2: amator bez pensji (deklaracja gry)
  z.numer = numerWolny(s, k, z);
  wiadomosc(s, `⬆ ${imieINazwisko(z)} (${z.wiek} l., ${z.poz}, OVR ${Math.floor(z.umiej)}) zostaje powołany z akademii do pierwszego zespołu.`);
  // Lista 2 #153: pierwszy kontrakt zawodowy wychowanka (szczebel centralny) — wydarzenie medialne
  if (z.kontraktTyp === "zawodowy") { z.wychowanek ??= k.nazwa; wiadomosc(s, `✍️ ${imieINazwisko(z)} podpisał pierwszy profesjonalny kontrakt w karierze — zdjęcie z rodzicami w klubowej koszulce obiegło media społecznościowe.`); }
  return null;
}

/** 2.1.20 [akademia]: rezerwy klubu dla juniora (pierwszy niższy zespół gracza) — brak: undefined. */
export const rezerwyDlaJuniora = (s: StanGry): Klub | undefined => { try { return rezerwyGracza(s); } catch { return undefined; } };

/** 2.1.20 [akademia]: junior z akademii do rezerw klubu (ten sam klub — bez transferu i ekwiwalentu). Gra w seniorach od 16 lat
 *  (od 15 za zgodą rodziców i lekarza), lista zgłoszeń i blokady jak przy awansie do pierwszej drużyny; umowa wg szczebla rezerw
 *  (zawodowa / półzawodowa / amatorska — kontraktTyp), niepełnoletni najwyżej na 3 lata (RSTP FIFA art. 18 ust. 2). */
export function promujJunioraDoRezerw(s: StanGry, id: string): string | null {
  const k = s.kluby[s.mojKlub]; const rez = rezerwyDlaJuniora(s);
  if (!rez) return "Klub nie ma drużyny rezerw.";
  if (!czyJunior(s, id)) return "To nie jest junior z Twojej akademii.";
  const z = s.zawodnicy[id];
  if (!mozeGracWSeniorach(z)) return "Za młody na grę w seniorach (od 16 lat; od 15 — za zgodą rodziców i lekarza).";
  { const bl = blokadaZgloszenia(s, rez.id, z); if (bl) return `⛔ ${bl}`; }
  { const bl = blokadaPowolania(s, id); if (bl) return `⛔ ${bl}`; }
  k.juniorzy = (k.juniorzy ?? []).filter((x) => x !== id);
  rez.zawodnicy.push(id); z.klubId = rez.id; zapiszTransfer(s, z, undefined, rez.nazwa, "akademia");
  z.wychowanek ??= k.nazwa;
  z.kontraktTyp = kontraktTyp(rez.poziom);
  z.kontraktDo = koniecUmowy(s, 2, z.wiek); // 2 lata ≤ 3 (limit dla niepełnoletnich)
  z.pensja = z.kontraktTyp === "amator" ? 0 : Math.round(pensjaDla(z.umiej, rez.poziom, s) * 0.6);
  z.numer = numerWolny(s, rez, z);
  wiadomosc(s, `⬆ ${imieINazwisko(z)} (${z.wiek} l., ${z.poz}, OVR ${Math.floor(z.umiej)}) przechodzi z akademii do rezerw (${rez.nazwa}) — ${z.kontraktTyp === "amator" ? "deklaracja amatorska" : "pierwsza umowa"} do ${z.kontraktDo}.`);
  return null;
}

/** Wypożyczenie juniora do niższej ligi po minuty (rozwój). Wraca po sezonie do akademii, jeśli dalej U-19. */
export function wypozyczJuniora(s: StanGry, id: string): string | null {
  const k = s.kluby[s.mojKlub];
  if (!czyJunior(s, id)) return "To nie jest junior z Twojej akademii.";
  const z = s.zawodnicy[id];
  if (!mozeGracWSeniorach(z)) return "Za młody na wypożyczenie do seniorów (od 16 lat; od 15 — za zgodą rodziców i lekarza).";
  // Klub docelowy: niższy szczebel z miejscem w kadrze.
  // SIL-066: tylko kluby z symulowanych lig (bez rezerw, drużyn spoza lig, klubów spoza piramidy i wycofanych)
  const mozna = Object.values(s.kluby).filter((c) => c.id !== k.id && c.zawodnicy.length < 24 && !c.pozaLiga && !c.pozaPiramida && !c.wycofany && !c.rezerwaDla);
  const cel = mozna.filter((c) => c.poziom > k.poziom).sort((a, b) => a.poziom - b.poziom)[0]
    ?? mozna.sort((a, b) => b.poziom - a.poziom)[0];
  if (!cel) return "Żaden klub nie szuka teraz wypożyczenia juniora.";
  k.juniorzy = (k.juniorzy ?? []).filter((x) => x !== id);
  z.juniorMacierzysty = true;
  z.macierzysty = k.id; z.wypZwolniony = z.wiek <= 21; // limit wypożyczeń: status z dnia zawarcia umowy
  z.wypozyczenieDo = s.sezon;
  z.kontraktTyp = cel.poziom <= 3 ? "polprofesjonalny" : "amator";
  z.pensjaPelna = z.pensja;
  z.pensja = 0; // akademik — klub goszczący nie płaci
  z.doplataMacierzystego = 0;
  z.klubId = cel.id;
  z.numer = numerWolny(s, cel, z);
  cel.zawodnicy.push(z.id); zapiszTransfer(s, z, k.nazwa, cel.nazwa, "wypozyczenie");
  wiadomosc(s, `🧳 ${imieINazwisko(z)} (${z.wiek} l.) wypożyczony z akademii do ${dopKlubu(cel.nazwa)} (${cel.poziom > k.poziom ? "niższa liga" : "inna liga"}) — ogra się w seniorach i wróci silniejszy.`);
  return null;
}

/** Usunięcie juniora z akademii (odchodzi). */
export function zwolnijJuniora(s: StanGry, id: string): void {
  const k = s.kluby[s.mojKlub];
  if (!czyJunior(s, id)) return;
  k.juniorzy = (k.juniorzy ?? []).filter((x) => x !== id);
  delete s.zawodnicy[id];
}

/** Przy nowym sezonie: juniorzy starzeją się i rozwijają; absolwenci (>21 l.) awansują albo odchodzą. */
export function juniorzyNowySezon(s: StanGry): void {
  const k = s.kluby[s.mojKlub];
  for (const id of [...(k.juniorzy ?? [])]) {
    const z = s.zawodnicy[id];
    if (!z) { k.juniorzy = (k.juniorzy ?? []).filter((x) => x !== id); continue; }
    // 2.1.28: występy juniora w seniorach (powołania na mecze) — do historii i licznik od zera, jak u seniorów w nowySezon;
    // dotąd zostawały, więc absolwent zaczynał sezon w pierwszym zespole z meczami z poprzedniego
    naliczSezonDoKariery(z, s.sezon, k.nazwa);
    z.mecze = 0; z.gole = 0; z.asysty = 0; z.czysteKonta = 0; z.meczeJesien = 0; z.meczeRezerwy = 0; z.goleRezerwy = 0; z.kartki = 0;
    if ((z as { _nabor?: number })._nabor === s.sezon) continue; // nabór z tego lata — wiek już aktualny
    if (!s.wiekUr) z.wiek++; // engine/urodziny: po migracji wiek rośnie w dniu urodzin
    rozwinAtrybuty(z, (z.wiek <= 18 ? los(1, 3) : los(0, 1.5)) * mnoznikRozwojuTalentu(z)); // 2.0.0: wcześniej los(2,5)/los(0,2) — razem z tygodniowym rozwojem ponad realne widełki
    if (z.wiek > WIEK_MAKS_JUNIORA) {
      k.juniorzy = (k.juniorzy ?? []).filter((x) => x !== id);
      const prog = zakresUmiej(k.poziom)[0];
      if (z.umiej >= prog - 4 && !blokadaZgloszenia(s, k.id, z)) { // kadryLimity
        k.zawodnicy.push(id); zapiszTransfer(s, z, undefined, k.nazwa, "akademia");
        z.kontraktTyp = kontraktTyp(k.poziom);
        z.kontraktDo = s.sezon + 2;
        z.pensja = Math.round(pensjaDla(z.umiej, k.poziom, s) * 0.7);
        z.numer = numerWolny(s, k, z);
        wiadomosc(s, `🎓 ${imieINazwisko(z)} kończy akademię (${z.wiek} l., OVR ${Math.floor(z.umiej)}) i zostaje w pierwszym zespole.`);
      } else {
        // 2.1.20 [akademia]: klub z rezerwami — absolwent bliski poziomu przechodzi do rezerw (minuty w seniorach) zamiast odchodzić
        const rez = rezerwyDlaJuniora(s);
        if (rez && z.umiej >= zakresUmiej(rez.poziom)[0] - 6 && !blokadaZgloszenia(s, rez.id, z)) {
          rez.zawodnicy.push(id); z.klubId = rez.id; zapiszTransfer(s, z, undefined, rez.nazwa, "akademia");
          z.kontraktTyp = kontraktTyp(rez.poziom); z.kontraktDo = s.sezon + 1;
          z.pensja = z.kontraktTyp === "amator" ? 0 : Math.round(pensjaDla(z.umiej, rez.poziom, s) * 0.6);
          z.numer = numerWolny(s, rez, z);
          wiadomosc(s, `🎓 ${imieINazwisko(z)} kończy akademię (${z.wiek} l., OVR ${Math.floor(z.umiej)}) i przechodzi do rezerw (${rez.nazwa}).`);
          continue;
        }
        wiadomosc(s, `${imieINazwisko(z)} kończy wiek juniora i opuszcza akademię.`);
        delete s.zawodnicy[id];
      }
    }
  }
}

/** Zasila startową akademię U-19/U-17 (na początku kariery) — kilkunastu wychowanków w wieku 14–19. */
export function zasiejAkademie(s: StanGry): void {
  const k = s.kluby[s.mojKlub];
  k.juniorzy ??= [];
  if (k.juniorzy.length > 0) return;
  const ilu = 14 + Math.round(poziomAkad(k) * 1.2);
  for (let i = 0; i < ilu; i++) {
    const z = adept(s, k, losInt(14, 19), "start"); // pełne spektrum wieku akademii
    k.juniorzy.push(z.id);
  }
}

/** 2.1.20 [akademia]: minimum liczebności każdej z dwóch grup juniorskich (U-17 i U-19) — MODEL GRY: skład do rozgrywek
 *  ligi juniorów (11 + rezerwowi), wyższy przy wyższym certyfikacie klubu. Program Certyfikacji PZPN obejmuje drużyny
 *  dziecięce do U-13 (skrzat–młodzik) i nie podaje liczebności grup U-17/U-19 — stąd model, nie przepis. */
export function minimumGrupyJuniorow(cert?: PoziomCertyfikatu): number { return 11 + (GWIAZDKI_CERT[cert ?? "brak"] ?? 0); }

/** 2.1.20 [akademia]: nabór dyrektora akademii na przełomie sezonu — gdy gracz nie prowadzi naboru sam (polityka
 *  `naborDyrektor` ≠ false), akademia uzupełnia grupy U-17 i U-19 do minimum tym samym generatorem adeptów co start akademii
 *  (jak w klubach AI: nabór bez decyzji gracza). Limit akademii bez zmian. */
export function naborDyrektoraAkademii(s: StanGry): number {
  const k = s.kluby[s.mojKlub]; if (!k || s.karieraZawodnika) return 0; // kariera zawodnika: s.mojKlub to klub AI — bez dopisywania mu juniorów
  const st = stanAkademii(s); if (st?.polityka.naborDyrektor !== true) return 0; // 2.1.23: tylko jawne naborDyrektor = true (brak pola / brak stanu = gracz sam)
  k.juniorzy ??= [];
  const min = minimumGrupyJuniorow(st?.cert.poziom);
  const jun = () => k.juniorzy!.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z);
  let u17 = jun().filter((z) => z.wiek <= 17).length, u19 = jun().filter((z) => z.wiek >= 18 && z.wiek <= WIEK_MAKS_JUNIORA).length, dod = 0;
  const dodaj = (wiek: number) => { const z = adept(s, k, wiek, "start"); (z as { _nabor?: number })._nabor = s.sezon; k.juniorzy!.push(z.id); dod++; };
  while (u17 < min && k.juniorzy.length < LIMIT_JUNIOROW) { dodaj(losInt(15, 17)); u17++; }
  while (u19 < min && k.juniorzy.length < LIMIT_JUNIOROW) { dodaj(18); u19++; } // 18 l.: z urodzinami w sezonie (wiekUr) nie przekroczy wieku juniora przed przełomem
  if (dod) wiadomosc(s, `🧑‍🏫 Dyrektor akademii uzupełnił grupy juniorów o ${dod} ${dod === 1 ? "zawodnika" : "zawodników"} — minimum ${min} w U-17 i U-19, żeby obie drużyny mogły grać w lidze juniorów. Nabór możesz prowadzić sam (polityka akademii).`);
  return dod;
}

/** Nabór akademii na starcie sezonu wchodzi do U-21 (zamiast prosto do pierwszego zespołu). */
export function naborAkademiiDoJuniorow(s: StanGry, z: Zawodnik): void {
  const k = s.kluby[s.mojKlub];
  k.juniorzy ??= [];
  z.klubId = k.id;
  z.numer = 0;
  z.wychowanek = k.nazwa; // wychowanek klubu (homegrown)
  k.juniorzy.push(z.id);
}

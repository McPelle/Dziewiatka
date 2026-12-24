// Generator taktyki — TRYBY ASYSTENTA. Każdy tryb to osobny, pełny mechanizm: zmienia ocenę zawodników na ten mecz
// (kogo wystawić), ranking ustawień (jaką formację), mentalność, instrukcje zespołowe i indywidualne, stałe fragmenty,
// plany na wynik i plan zmian — a nie tylko podmienia nazwiska w jedenastce. Pipeline jest wspólny (index.ts:
// planAsystenta), tryb dostarcza do niego korekty na każdym etapie.
//   auto          — „asystent decyduje”: najlepsza drużyna na TEN mecz z myślą o terminarzu (kartki przed hitem,
//                   lekkie oszczędzanie przed bliskim ważniejszym meczem, pogoda, boisko, raport skauta);
//   najmocniejszy — najsilniejsza jedenastka bez kalkulacji (zmęczenie liczy się tylko przy realnym ryzyku urazu);
//   rotacja       — najświeżsi: kondycja, obciążenia (ACWR, wellness), ryzyko urazu, kto grał ostatnio, dni do
//                   następnego meczu; formacja i taktyka pod rotowany skład (zgranie, mniej biegania);
//   mlodziez      — szansa dla młodych (U-21/U-23, potencjał), weterani odpoczywają; przepisy jak zawsze;
//   podRywala     — skład, ustawienie i instrukcje pod słabości rywala (raport skauta, analiza ustawienia);
//   oszczedzanie  — przed ważniejszym meczem (puchar, Europa, hit ligi): kluczowi i zagrożeni pauzą odpoczywają,
//                   mniej intensywna taktyka, wcześniejsze zmiany.
import { zagrozeniPauza } from "../przepisyPzpn/kartki";
import { acwr, stanTreninguOdczyt } from "../generatorTreningu/stan";
import { detale, IDX, type KluczUm } from "../umiejetnosci";
import { opisFormacji } from "./formacje";
import { liczySieJakoMlodziezowiec } from "../swiat";
import type { Nastawienie, StanGry, Zawodnik } from "../types";
import type { AnalizaRywala, PlanAsystenta } from "./typy";
import type { KontekstMeczu } from "./kontekst";

export type TrybAsystenta = "auto" | "najmocniejszy" | "rotacja" | "mlodziez" | "podRywala" | "oszczedzanie";
export const TRYBY_LISTA: TrybAsystenta[] = ["auto", "najmocniejszy", "rotacja", "mlodziez", "podRywala", "oszczedzanie"];
export const TRYBY: Record<TrybAsystenta, { nazwa: string; krotko: string; opis: string }> = {
  auto: { nazwa: "Asystent decyduje", krotko: "Auto", opis: "Najlepsza drużyna na ten mecz z myślą o terminarzu: kartki przed hitem, siły przed bliskim ważniejszym meczem, pogoda, boisko i raport skauta." },
  najmocniejszy: { nazwa: "Najmocniejszy skład", krotko: "Najmocniejszy", opis: "Najsilniejsza jedenastka i ustawienie bez kalkulacji — gramy o pełną pulę, zmęczenie liczy się tylko przy ryzyku urazu." },
  rotacja: { nazwa: "Rotacja", krotko: "Rotacja", opis: "Najświeżsi: kondycja, obciążenia, ryzyko urazu, kto grał ostatnio i ile dni do następnego meczu. Formacja i taktyka pod zmieniony skład." },
  mlodziez: { nazwa: "Szansa dla młodych", krotko: "Młodzież", opis: "Młodzi z potencjałem w jedenastce, weterani odpoczywają; ustawienie i role pod młodych." },
  podRywala: { nazwa: "Pod rywala", krotko: "Pod rywala", opis: "Skład, ustawienie i instrukcje dobrane pod słabości rywala i raport skauta." },
  oszczedzanie: { nazwa: "Oszczędzanie przed ważnym meczem", krotko: "Oszczędzanie", opis: "Kluczowi i zagrożeni pauzą odpoczywają przed pucharem, Europą albo hitem; spokojniejsza taktyka i wcześniejsze zmiany." },
};

const A = (z: Zawodnik, k: KluczUm) => detale(z)[IDX[k]];

export interface KontekstTrybu { tryb: TrybAsystenta; ktx: KontekstMeczu; poprzedniaXI: string[]; rywal?: AnalizaRywala; kluczowi: Set<string>; zagrozeni: Set<string> }

/** Kluczowi zawodnicy kadry (5 najlepszych z pola + najlepszy bramkarz). */
export function kluczowiKadry(s: StanGry, pula: Zawodnik[]): Set<string> {
  const pole = pula.filter((z) => z.poz !== "BR").sort((a, b) => b.umiej - a.umiej || (a.id < b.id ? -1 : 1)).slice(0, 5);
  const br = pula.filter((z) => z.poz === "BR").sort((a, b) => b.umiej - a.umiej)[0];
  return new Set([...pole.map((z) => z.id), ...(br ? [br.id] : [])]);
}
export function zagrozeniPauzaIds(s: StanGry): Set<string> { try { return new Set(zagrozeniPauza(s).map((x) => x.z.id)); } catch { return new Set(); } }

/** Czy mecz jest „przed hitem”: następny mecz tych samych rozgrywek jest wyraźnie ważniejszy. */
export function przedHitem(ktx: KontekstMeczu): boolean {
  const n = ktx.nastepny; return !!n && n.waga >= 0.7 && n.waga >= ktx.waga + 0.15;
}

/** Korekta oceny tygodnia w trybie (mnożnik + powód do raportu). `baza` — ocena z wybor.ts:ocenaTygodnia. */
export function ocenaWTrybie(s: StanGry, z: Zawodnik, baza: number, kt: KontekstTrybu): { ocena: number; powod?: string } {
  const { tryb, ktx } = kt;
  let o = baza; let powod: string | undefined;
  const k = z.kondycja;
  const grał = kt.poprzedniaXI.includes(z.id);
  const obc = z.klubId === s.mojKlub ? stanTreninguOdczyt(s)?.obc?.[z.id] : undefined;
  const acw = obc ? acwr(obc) : 1;
  const ryzykoUrazu = (z.podatnosc ?? 1) * (k < 80 ? 1.25 : 1) * (acw > 1.3 ? 1.2 : 1) * (z.wiek >= 31 ? 1.1 : 1);
  const hit = przedHitem(ktx);
  const zagrozony = kt.zagrozeni.has(z.id);
  const bliskoNast = (ktx.nastepny?.dni ?? 7) <= 4;
  switch (tryb) {
    case "najmocniejszy": {
      // siła bez kalkulacji: zmęczenie tylko przy realnym ryzyku (kondycja < 65)
      o = (z.umiej * (0.9 + 0.1 * Math.min(1, k / 100)) + z.forma * 0.6) * (0.95 + (z.morale ?? 68) / 1360);
      // bramkarz biega najmniej — jego zmęczenie nie odbiera miejsca najlepszemu (łatka 1.5: 80-latek z kondycją 63% siadał
      // na ławce za rezerwowego o 16 pkt słabszego)
      if (k < (z.poz === "BR" ? 45 : 65)) { o *= 0.8; powod = "za mało sił nawet na najmocniejszy skład"; }
      break;
    }
    case "rotacja": {
      const swiez = Math.pow(Math.max(0.3, k / 100), 2.2);
      o = baza * (0.45 + 0.55 * swiez / Math.pow(0.95, 2.2));
      // sesja 6 (2.1.20): rotujemy tylko tych, którzy po meczu nie odzyskali sił (kondycja < 97) — w pełni wypoczęty po meczu nie
      // musi siadać na ławce za równie świeżego (wcześniej ×0,86–0,92 za grę i ×1,04 za niegranie przy kondycji 99–100: średnia
      // świeżość XI rotacji spadała poniżej trybu auto). MODEL.
      // 2.1.23 (sesja 6): kara rośnie ze zmęczeniem (pełna od 87%), a nie skokiem od 96% — przy 95–96% grający siadał za
      // mniej świeżego zmiennika i XI rotacji była minimalnie mniej świeża niż auto (asystent-auto: 172/186). MODEL.
      if (grał && k < 97) { o *= 1 - (bliskoNast ? 0.14 : 0.08) * Math.min(1, (97 - k) / 10); }
      // 2.1.22 (sesja 5, hak): rotacja nie wstawia zawodnika bez sił (kondycja < 65, jak próg trybu „najmocniejszy”) za
      // świeższego — przy wąskiej kadrze (klasa B, 13 zdolnych) mocniejszy, ale zmęczony 17-latek (51%) wypierał grającego
      // (74%) i XI rotacji była mniej świeża niż auto (asystent-auto: 69,6 < 71,6). Bramkarz — próg 45 (biega najmniej). MODEL.
      if (k < (z.poz === "BR" ? 45 : 65)) { o *= 0.75; powod = "za mało sił na grę w rotacji"; }
      if (acw > 1.3) { o *= 0.85; powod = "obciążenia powyżej normy"; }
      if (ryzykoUrazu > 1.35) { o *= 0.9; powod = powod ?? "podwyższone ryzyko urazu"; }
      if (!grał && k >= 90) powod = powod ?? "świeży — dostaje szansę w rotacji";
      else if (grał && k < 85) powod = powod ?? `odpoczywa po meczu (kondycja ${Math.round(k)}%)`;
      break;
    }
    case "mlodziez": {
      // łatka 1.5 (#76): młodzieżowiec wg przepisu PZPN/ZPN tej ligi (rocznik, obywatelstwo, szkolenie w Polsce) i U-21 mają
      // wyraźne pierwszeństwo — dawne ×1,14 przegrywało z kondycją i formą seniorów w co szóstym meczu (auto = młodzież)
      const pz = (z.klubId ? s.kluby[z.klubId]?.poziom : undefined) ?? 1;
      const mlodziezowiec = liczySieJakoMlodziezowiec(z, pz, s.sciezka);
      if (z.wiek <= 21 || mlodziezowiec) { o *= 1.22 + Math.max(0, Math.min(0.1, (z.potencjal - z.umiej) / 200)) + (mlodziezowiec ? 0.04 : 0) + (z.wiek <= 19 ? 0.03 : 0); powod = mlodziezowiec ? "młodzieżowiec z potencjałem — dostaje minuty" : "młody z potencjałem — dostaje minuty"; }
      else if (z.wiek <= 23) o *= 1.07;
      else if (z.wiek >= 30) { o *= 0.9; powod = "doświadczony — odpoczywa, miejsce dla młodych"; }
      break;
    }
    case "oszczedzanie": {
      if (kt.kluczowi.has(z.id) && z.poz !== "BR") { o *= 0.8; powod = `oszczędzany przed meczem: ${ktx.nastepny?.opis ?? "ważniejszy mecz"}`; }
      if (zagrozony) { o *= 0.75; powod = "zagrożony pauzą — chronimy go przed kartką"; }
      if (ryzykoUrazu > 1.3) { o *= 0.85; powod = powod ?? "ryzyko urazu przed ważnym meczem"; }
      if (k < 85) o *= 0.93;
      break;
    }
    case "podRywala": {
      const r = kt.rywal;
      if (r) {
        let b = 0;
        if (r.slabyWPowietrzu && (z.poz === "NAP" || z.poz === "OBR")) b += (A(z, "glow") - z.umiej) / 300;
        if (r.wolniObroncy && (z.poz === "NAP" || z.pozS === "LS" || z.pozS === "PS" || z.pozS === "LP" || z.pozS === "PP")) b += ((A(z, "szyb") + A(z, "przysp")) / 2 - z.umiej) / 250;
        if (r.wysokiPressing && z.poz !== "NAP") b += ((A(z, "opan") + A(z, "podK")) / 2 - z.umiej) / 300;
        if (r.slabyBramkarz && z.poz !== "OBR" && z.poz !== "BR") b += (A(z, "dyst") - z.umiej) / 350;
        o *= 1 + Math.max(-0.06, Math.min(0.08, b));
        if (b > 0.03) powod = "jego atuty pasują na tego rywala";
      }
      break;
    }
    default: break;
  }
  // wspólne dla trybów „z głową” (auto, pod rywala, oszczędzanie, rotacja): kartki przed hitem, bliski ważniejszy mecz
  if (tryb !== "najmocniejszy" && tryb !== "mlodziez") {
    if (zagrozony && hit && ktx.rodzaj === ktx.nastepny?.rodzaj && tryb !== "oszczedzanie") { o *= 0.8; powod = `zagrożony pauzą przed hitem (${ktx.nastepny?.opis}) — lepiej, żeby pauzy nie złapał teraz`; }
    if (tryb === "auto" && bliskoNast && (ktx.nastepny?.waga ?? 0) > ktx.waga + 0.1 && kt.kluczowi.has(z.id) && k < 88) { o *= 0.94; powod = powod ?? "oszczędzany przed bliskim, ważniejszym meczem"; }
  }
  // upał: słabsza wytrzymałość albo weteran już zmęczony — wypoczęty 31-latek z dobrą wytrzymałością gra normalnie
  if (ktx.pogoda?.upal && (A(z, "wytrz") < z.umiej - 6 || (z.wiek >= 31 && k < 90))) o *= tryb === "najmocniejszy" ? 0.99 : 0.97;
  return { ocena: o, powod };
}

/** Korekta wyniku formacji w rankingu (tryb, pogoda, boisko, rywal, rodzaj meczu) + powód. */
export function korektaFormacji(f: string, obecna: string, kt: KontekstTrybu): { delta: number; powod?: string } {
  const st = opisFormacji(f).styl; let d = 0; let powod: string | undefined;
  const { tryb, ktx } = kt; const r = kt.rywal;
  if (tryb === "rotacja" || tryb === "oszczedzanie") { if (f === obecna) { d += 1; powod = "rotowany skład gra w znanym ustawieniu"; } if (st.includes("pressing")) d -= 0.4; if (st.includes("obrona") || st.includes("posiadanie")) d += 0.2; }
  if (tryb === "najmocniejszy" && f === obecna) d -= 0.5; // mniej przywiązania do starego ustawienia — liczy się siła
  if (tryb === "podRywala" && r) {
    if (r.wysokiPressing && (st.includes("dlugie") || st.includes("kontra"))) { d += 0.5; powod = "omija jego wysoki pressing"; }
    if (r.slabyWPowietrzu && st.includes("skrzydla")) { d += 0.5; powod = "dośrodkowania na jego słabą grę w powietrzu"; }
    if (r.slabaStrona && st.includes("skrzydla")) d += 0.3;
    if (r.silaWzgl < -4 && st.includes("obrona")) { d += 0.4; powod = powod ?? "zwarta obrona na mocniejszego rywala"; }
  }
  if (ktx.pogoda?.upal) { if (st.includes("pressing")) d -= 0.5; if (st.includes("posiadanie")) { d += 0.3; powod = powod ?? "w upale piłka ma biegać, nie zawodnicy"; } }
  if (ktx.pogoda?.ciezkie || ktx.murawa.slaba) { if (st.includes("posiadanie")) d -= 0.4; if (st.includes("dlugie") || st.includes("skrzydla")) { d += 0.3; powod = powod ?? "na ciężkim boisku gramy prościej"; } }
  if ((ktx.rodzaj === "uefa" || ktx.rodzaj === "puchar") && !ktx.uSiebie && st.includes("obrona")) { d += 0.3; powod = powod ?? "na wyjeździe w pucharze najpierw nie tracić"; }
  if (ktx.derby && st.includes("obrona")) d += 0.15;
  return { delta: d, powod };
}

/** Korekta mentalności (tryb, rodzaj meczu, raport skauta). */
export function korektaMentalnosci(n: Nastawienie, powod: string, kt: KontekstTrybu): { nastawienie: Nastawienie; powod: string } {
  const sk: Nastawienie[] = ["autobus", "obronne", "zrownowazone", "ofensywne"];
  let i = sk.indexOf(n); let p = powod;
  const rap = kt.ktx.raportSkauta?.join(" ") ?? "";
  if (/W formie \(/.test(rap) && i > 1) { i--; p += "; skaut ostrzega, że rywal jest w formie — o krok ostrożniej"; }
  else if (/Bez formy/.test(rap) && i < 3 && i >= 1) { i++; p += "; skaut widział rywala bez formy — idziemy za ciosem"; }
  if (kt.tryb === "najmocniejszy" && i < 2 && (kt.rywal?.silaWzgl ?? 0) > -8) { i++; p += "; najmocniejszym składem nie chowamy się za podwójną gardą"; }
  if (kt.tryb === "oszczedzanie" && i === 3) { i = 2; p += "; bez szaleństw — najważniejsze, by wszyscy zdrowo dotrwali do następnego meczu"; }
  if (kt.ktx.rodzaj === "uefa" && !kt.ktx.uSiebie && i === 3) { i = 2; p += "; w Europie na wyjeździe najpierw kontrola"; }
  return { nastawienie: sk[Math.max(0, Math.min(3, i))], powod: p };
}

/** Korekty instrukcji zespołowych po trybie, pogodzie i boisku (zwraca nowe powody). */
export function korektaInstrukcji(ins: PlanAsystenta["instrukcje"], kt: KontekstTrybu, srKondycja: number): string[] {
  const p: string[] = []; const { tryb, ktx } = kt;
  if ((tryb === "rotacja" || tryb === "oszczedzanie") && ins.pressing === "wysoki") { ins.pressing = "sredni"; ins.liniaPressingu = "srednia"; p.push("rotowany skład nie wytrzyma 90 minut wysokiego pressingu — naciskamy od środka pola"); }
  if (tryb === "oszczedzanie" && ins.tempo === "szybkie") { ins.tempo = "normalne"; }
  if (tryb === "najmocniejszy" && srKondycja >= 85 && ins.pressing === "sredni" && ins.liniaObrony !== "niska") { ins.pressing = "wysoki"; p.push("najmocniejszy i świeży skład — pressing wysoko od pierwszej minuty"); }
  const pg = ktx.pogoda;
  if (pg?.upal) { if (ins.pressing === "wysoki") ins.pressing = "sredni"; if (ins.tempo === "szybkie") ins.tempo = "normalne"; if (ins.rozegranie !== "dlugie") ins.rozegranie = "krotkie"; p.push(`upał (${pg.temp}°C) — oszczędzamy siły, piłka krąży, przerwy na schłodzenie wykorzystujemy na korekty`); }
  if (pg?.mroz) p.push(`mróz (${pg.temp}°C) — rozgrzewka dłużej, w pierwszych minutach prosto i bez ryzyka przy własnym polu karnym`);
  if ((pg?.ciezkie || ktx.murawa.slaba) && ins.rozegranie !== "dlugie") { ins.rozegranie = "dlugie"; if (ins.wznowienie === "krotko") ins.wznowienie = "dlugo"; p.push(`${pg?.ciezkie ? `${pg.boisko.toLowerCase()} — ` : "nierówna murawa — "}krótkie podania odpadają, gramy prościej i walczymy o drugą piłkę`); }
  else if (pg?.pada && !pg.ciezkie) p.push("pada — śliska piłka: strzały z dystansu i dobitki, bramkarz rywala może nie złapać");
  if (pg && pg.wiatr >= 35) { if (ins.rozegranie === "dlugie") ins.rozegranie = "mieszane"; p.push(`silny wiatr (${pg.wiatr} km/h) — długie piłki są loterią, w pierwszej połowie gramy z wiatrem albo po ziemi`); }
  if (ktx.murawa.sztuczna && !ktx.uSiebie) p.push("sztuczna nawierzchnia rywala — piłka szybciej odskakuje, mniej wślizgów");
  return p;
}

/** Minuty planu zmian w trybie (rotacja i oszczędzanie zmieniają wcześniej). */
export function minutyZmian(tryb: TrybAsystenta, upal: boolean): number[] {
  if (tryb === "oszczedzanie") return [55, 65, 75, 80, 85];
  if (tryb === "rotacja" || upal) return [58, 68, 76, 82, 86];
  if (tryb === "najmocniejszy") return [65, 75, 82, 86, 88];
  return [60, 70, 78, 84, 88];
}

// Szatnia (2.0.1) — rozmowa zawodnika z trenerem z inicjatywy zawodnika: prośba o minuty, zmianę pozycji (przekwalifikowanie)
// albo rolę (opaska, karne, wolne, rożne, rola lidera). Jeden model dla obu trybów:
//  • ocenProsbe — za i przeciw oraz szansa zgody (trener AI w karierze zawodnika; „asystent radzi” u menedżera),
//  • zastosujDecyzjeProsby — skutki decyzji (morale, zaufanie do trenera z.relacja, pewność/presja, obietnica minut z
//    engine/rozmowy.ts rozliczana przez rozliczObietnice, nauka pozycji z engine/trening.ts, opaska z engine/kapitanowie,
//    wykonawca SFG w s.wykonawcy + ustalenie realizowane przy ustalaniu składu),
//  • rozpatrzProsbe — decyzja trenera AI: ocena + losowanie z ziarna (ten sam stan = ten sam wynik).
// Różnica trybów to tylko decydent: w karierze menedżera odpowiada gracz (zastosujDecyzjeProsby), w karierze zawodnika — trener AI.
import { dnaTreneraKlubu } from "../generatorAkcji/trenerAI";
import type { PozycjaSzczegolowa, StanGry, Zawodnik } from "../types";
import { ocenaNaMecz } from "../mecz";
import { dopasowanieDoKategorii, ETYKIETA_POZ, KAT_POZ } from "../../data/pozycje";
import { pozycjeDoNauki, pozycjeZawodnika, ustawNaukePozycji } from "../trening";
import { hierarchiaKapitanow, ocenaKapitanska, rankingKapitanski } from "../kapitanowie";
import { imieINazwisko } from "../odmiana";
import type { DecyzjaProsby, OcenaProsby, ProsbaZawodnika, RodzajSfg, RolaProsby, TonProsby, WynikProsby } from "./typy";
import { dzienGry, kadraKlubu, kolejkaKlucz, los, ogranicz, PL, stanSzatni } from "./stan";
import { dodajImpuls } from "./nastroj";
import { OCENA_SFG, NAZWA_SFG } from "./sfg";
import { wykonawca } from "../sezon";
import { zmienRelacje } from "./relacje";
import { minutyZawodnika } from "./decyzja";
import { charakterOsoby } from "../charakter";
import { rozmowaOProsbe, type FaktyProsby, type LiniaRozmowy } from "../generatorRozmow/szatnia";
import { ocenaRozmowyKontraktowej, skutekRozmowyKontraktowej } from "../kontrakty/rozmowy";

export const NAZWA_TONU: Record<TonProsby, string> = { spokojnie: "Spokojnie, z argumentami", stanowczo: "Stanowczo", ultimatum: "Ultimatum" };
export const NAZWA_ROLI_PROSBY: Record<RolaProsby, string> = { kapitan: "Opaska kapitana", karne: "Wykonawca rzutów karnych", wolne: "Wykonawca rzutów wolnych", rozne: "Wykonawca rzutów rożnych", lider: "Większa rola w drużynie" };
const SFG = new Set<RolaProsby>(["karne", "wolne", "rozne"]);
const POTRZEBA: Record<string, number> = { BR: 3, OBR: 8, POM: 8, NAP: 4 };
const sig = (x: number) => 1 / (1 + Math.exp(-x));
const zaufanie = (z: Zawodnik) => z.relacja ?? 60;

export function nazwaProsby(p: ProsbaZawodnika): string {
  if (p.temat === "transfer") return "Zgoda na transfer";
  if (p.temat === "kontrakt") return "Nowy kontrakt";
  return p.temat === "minuty" ? "Więcej minut" : p.temat === "pozycja" ? `Przekwalifikowanie: ${ETYKIETA_POZ[p.poz].toLowerCase()}` : NAZWA_ROLI_PROSBY[p.rola];
}

/** Ile dni do następnej rozmowy z trenerem (0 = można rozmawiać). Raz w tygodniu — tak samo jak rozmowy menedżera. */
export function dniDoRozmowy(s: StanGry, zid: string): number {
  const ost = s.szatnia?.rozmowy[zid]?.[0];
  return ost ? Math.max(0, 7 - (dzienGry(s) - ost.licznik)) : 0;
}

/** Pozycje, o które warto prosić (najbliższe obecnym — dopasowanie do kategorii). */
export function propozycjePozycji(z: Zawodnik, ile = 4): PozycjaSzczegolowa[] {
  const znane = pozycjeZawodnika(z);
  return pozycjeDoNauki(z).map((p) => ({ p, d: Math.max(0.4, ...znane.map((q) => dopasowanieDoKategorii(q, KAT_POZ[p]))) + (KAT_POZ[p] === z.poz ? 0.2 : 0) }))
    .filter((x) => x.p !== "BR" || z.poz === "BR").sort((a, b) => b.d - a.d || a.p.localeCompare(b.p)).slice(0, ile).map((x) => x.p);
}

/** Osobowość trenera klubu prowadzonego w grze (s.trener — w karierze zawodnika trener AI, u menedżera sam gracz) z jego
 *  stałego charakteru (engine/charakter.ts). Przesuwa gotowość do zgody, reakcję na ton i stosunek do młodych. */
export interface OsobowoscTrenera { opis: string; otwartosc: number; ton: number; mlodzi: number }
export function osobowoscTrenera(s: StanGry): OsobowoscTrenera {
  const t = (s.trener || "trener").trim().split(/\s+/);
  const ch = charakterOsoby({ imie: t[0] ?? "", nazwisko: t.slice(1).join(" "), dna: dnaTreneraKlubu(s, s.mojKlub) }); // DNA trenera klubu (gracz-menedżer albo trener AI w karierze zawodnika)
  let otw = 0, ton = 0, ml = 0;
  const T: Record<string, [number, number, number]> = {
    // [otwartość, reakcja na stanowczy ton/ultimatum, młodzi]
    "surowy": [-0.35, -0.3, 0], "ciepły, ojcowski": [0.35, 0, 0.2], "wybuchowy": [0, -0.4, 0], "porywczy, ale szybko odpuszcza": [0.1, -0.25, 0],
    "pogodny": [0.15, 0, 0], "spokojny": [0, 0.1, 0], "flegmatyczny": [0, 0.15, 0], "zamknięty w sobie": [-0.15, 0, 0],
    "wymagający, trzyma dyscyplinę": [-0.25, -0.2, 0], "elastyczny, dogaduje się z każdym": [0.3, 0.1, 0], "pedagog, dobrze tłumaczy": [0.1, 0, 0.3],
    "motywator": [0.15, 0.15, 0], "tradycjonalista „starej szkoły”": [-0.1, -0.15, -0.2], "świetny kontakt z młodzieżą": [0, 0, 0.3],
    "dba o atmosferę": [0.15, 0, 0], "unika konfliktów": [0.1, 0.4, 0], "uparty — trudno go przekonać": [-0.35, 0, 0],
    "zbyt krytyczny wobec zawodników": [-0.25, 0, 0], "obraża się na krytykę": [0, -0.4, 0], "faworyzuje starszych zawodników": [0, 0, -0.4],
  };
  for (const c of [ch.temperament, ch.styl, ch.mocna, ch.slaba]) { const v = T[c]; if (v) { otw += v[0]; ton += v[1]; ml += v[2]; } }
  return { opis: `${ch.temperament}, ${ch.styl}; ${ch.slaba}`, otwartosc: otw, ton, mlodzi: ml };
}

function maUstalenieSfg(s: StanGry, zid: string, rodzaj: RodzajSfg): boolean {
  return s.szatnia?.ustalenia?.[zid]?.some((u) => u.typ === "sfg" && u.rodzaj === rodzaj && u.doDnia > dzienGry(s)) ?? false;
}

const ogr = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Ocena prośby (czysta): argumenty, szansa zgody, zalecenie. Szansa = uzasadnienie prośby (zasługa) + zaufanie do trenera
 *  + ton (stanowczość pomaga tylko przy mocnych argumentach, ultimatum bez nich mocno szkodzi) + osobowość trenera. */
export function ocenProsbe(s: StanGry, zid: string, p: ProsbaZawodnika, ton: TonProsby = "spokojnie"): OcenaProsby {
  const z = s.zawodnicy[zid]; const arg: string[] = [];
  const rel = zaufanie(z); const kid = z.klubId ?? s.mojKlub;
  if (kid !== s.mojKlub) return { szansa: 0, zalecenie: "odmowa", argumenty: [], blokada: "Rozmowa możliwa tylko z trenerem własnego klubu." };
  const os = osobowoscTrenera(s);
  if (rel >= 72) arg.push("+ trener Ci ufa"); else if (rel < 48) arg.push("− chłodna relacja z trenerem");
  let m = 0, baza = 0;
  let blokada: string | undefined;
  if (p.temat === "minuty") {
    const xi = s.taktyka.sklad.map((id) => s.zawodnicy[id]).filter((y) => y && y.poz === z.poz);
    const najslabszy = [...xi].sort((a, b) => ocenaNaMecz(a) - ocenaNaMecz(b))[0];
    if (z.kontuzja > 0 || z.zawieszenie > 0) blokada = "Najpierw musisz wrócić do gry (uraz albo pauza).";
    else if (z.obietnica?.typ === "minuty") blokada = "Trener już obiecał minuty — czekasz, aż dotrzyma słowa.";
    else if (s.taktyka.sklad.includes(z.id)) blokada = "Grasz w pierwszym składzie — trener nie widzi tematu.";
    const diff = najslabszy ? ocenaNaMecz(z) - ocenaNaMecz(najslabszy) : 2;
    const udz = minutyZawodnika(s, z);
    // podstawowy zawodnik tej samej grupy pozycji wypadł (uraz / pauza) — miejsce w składzie do wzięcia
    const lukaWSkladzie = kadraKlubu(s, kid).some((y) => y.id !== z.id && y.poz === z.poz && (y.kontuzja > 0 || y.zawieszenie > 0) && ocenaNaMecz(y) >= ocenaNaMecz(z) && minutyZawodnika(s, y).udzial >= 50);
    m = ogr((diff + 1) * 0.3, -3, 2) + (diff >= -1 ? 0.4 : 0) + ogr(z.forma, -3, 3) * 0.3 + (udz.meczeDruzyny >= 3 && udz.udzial < 35 && diff >= -2 ? 0.5 : 0) + (lukaWSkladzie ? 0.8 : 0) + (z.wiek <= 21 ? 0.3 + os.mlodzi : 0);
    baza = -0.2;
    if (najslabszy) arg.push(diff >= 0 ? `+ grasz nie gorzej niż ${imieINazwisko(najslabszy)} (ocena ${PL(ocenaNaMecz(z))} wobec ${PL(ocenaNaMecz(najslabszy))})` : `− ${imieINazwisko(najslabszy)} jest wyżej w ocenie trenera (${PL(ocenaNaMecz(najslabszy))} wobec ${PL(ocenaNaMecz(z))})`);
    if (z.forma >= 1) arg.push("+ dobra forma na treningach"); else if (z.forma <= -1) arg.push("− słaba forma");
    if (udz.meczeDruzyny >= 3 && udz.udzial < 35 && diff >= -2) arg.push(`+ grasz mniej, niż pozwala poziom (${udz.udzial}% minut)`);
    if (lukaWSkladzie) arg.push("+ w Twojej formacji wypadł podstawowy zawodnik");
    if (z.wiek <= 21) arg.push(os.mlodzi < -0.2 ? "± młody zawodnik — ale ten trener woli doświadczonych" : "+ młody zawodnik — trener chce go rozwijać");
  } else if (p.temat === "pozycja") {
    if (pozycjeZawodnika(z).includes(p.poz)) blokada = "Już grasz na tej pozycji.";
    else if (z.naukaPozycji) blokada = `Trwa przekwalifikowanie na: ${ETYKIETA_POZ[z.naukaPozycji.poz].toLowerCase()} (${Math.round(z.naukaPozycji.postep)}%).`;
    const kat = KAT_POZ[p.poz];
    const fit = Math.max(0.4, ...pozycjeZawodnika(z).map((q) => dopasowanieDoKategorii(q, kat)));
    const ilu = kadraKlubu(s, kid).filter((y) => y.poz === kat).length;
    const potrzeba = (POTRZEBA[kat] ?? 6) - ilu;
    m = (fit - 0.6) * 3 + ogr(potrzeba, -2, 2) * 0.45 + (z.wiek <= 23 ? 0.3 : 0);
    baza = -0.3;
    arg.push(fit >= 0.85 ? "+ pozycja bliska Twojej" : fit <= 0.5 ? "− zupełnie inna pozycja — długa nauka" : "± pozycja w zasięgu, nauka potrwa");
    if (potrzeba > 0) arg.push("+ drużynie brakuje zawodników na tej pozycji"); else if (potrzeba < -1) arg.push("− na tej pozycji jest tłok");
  } else if (p.temat === "transfer" || p.temat === "kontrakt") {
    // 2.0.2: rozmowa z trenerem i zarządem o przyszłości (kontrakty/ocenaRozmowyKontraktowej — ten sam model w obu trybach)
    const o = ocenaRozmowyKontraktowej(s, z, p.temat);
    m = o.x; baza = 0; arg.push(...o.arg); if (o.blokada) blokada = o.blokada;
  } else if (p.rola === "kapitan") {
    const h = hierarchiaKapitanow(s, kid);
    if (h[0] === zid) blokada = "Już nosisz opaskę kapitana.";
    const mo = ocenaKapitanska(s, z, kid).wynik;
    const kap = h[0] ? ocenaKapitanska(s, s.zawodnicy[h[0]], kid).wynik : mo;
    m = ogr((mo - kap) * 0.1, -3, 1.5) + (z.wiek < 21 ? -1 : 0);
    baza = -0.7;
    arg.push(mo >= kap ? "+ w szatni masz mocną pozycję" : `− ${h[0] ? imieINazwisko(s.zawodnicy[h[0]]) : "obecny kapitan"} ma większy autorytet`);
    if (z.wiek < 21) arg.push("− za młody na opaskę");
    if (ton === "ultimatum") arg.push("− żądanie opaski źle wygląda w szatni");
  } else if (SFG.has(p.rola)) {
    const rodzaj = p.rola as RodzajSfg;
    const ob = wykonawca(s, rodzaj);
    // AUTO wyznacza wykonawcę na bieżący mecz. Ustalenie na 60 dni obowiązuje też podczas pobytu na ławce.
    if (maUstalenieSfg(s, zid, rodzaj)) blokada = `Masz już ustalenie z trenerem: ${NAZWA_SFG[rodzaj].toLowerCase()}.`;
    else if (ob === zid && !s.taktyka.auto) blokada = `Już wykonujesz: ${NAZWA_SFG[rodzaj].toLowerCase()}.`;
    if (z.poz === "BR") blokada = "Bramkarz nie wykonuje stałych fragmentów w tej drużynie.";
    const f = OCENA_SFG[rodzaj]; const diff = f(z) - (ob && s.zawodnicy[ob] ? f(s.zawodnicy[ob]) : 0);
    m = ogr(diff * 0.3, -3, 2);
    baza = -0.3;
    if (ob === zid) arg.push("± jesteś wykonawcą w bieżącym planie meczowym");
    else arg.push(diff >= 0 ? "+ na treningach wykonujesz je lepiej" : `− ${ob ? imieINazwisko(s.zawodnicy[ob]) : "obecny wykonawca"} jest skuteczniejszy (różnica ${PL(Math.abs(diff))})`);
  } else {
    const rk = rankingKapitanski(s, kid).indexOf(zid) + 1;
    m = (z.wiek >= 24 ? 0.6 : z.wiek <= 20 ? -0.8 : 0) + (rk > 0 && rk <= 5 ? 0.7 : rk > 10 || rk === 0 ? -0.7 : 0);
    baza = -0.4;
    arg.push(z.wiek >= 24 ? "+ doświadczenie" : z.wiek <= 20 ? "− trener chce, żebyś najpierw się ograł" : "± jeszcze nie weteran, już nie debiutant");
    arg.push(rk > 0 && rk <= 5 ? "+ masz posłuch w szatni" : "− w szatni są więksi liderzy");
  }
  // ton: stanowczość pomaga, gdy argumenty są mocne; ultimatum bez argumentów mocno szkodzi; trener reaguje na ton po swojemu
  const tonX = ton === "spokojnie" ? 0 : (ton === "stanowczo" ? (m >= 0 ? 0.35 : -0.3) : (m >= 0.5 ? 0.5 : -1.2)) + os.ton * (ton === "ultimatum" ? 2 : 1);
  const x = baza + 0.1 + m + ogr((rel - 60) / 30, -1, 0.8) + tonX + os.otwartosc; // 2.0.1: przesunięcie +0,1 (było −0,5) — bilans na 3 karierach i 3 ziarnach: ~40–50% zgód+obietnic, uzasadnione ~70–80%, nieuzasadnione ≤ 15%
  if (ton !== "spokojnie") arg.push(ton === "ultimatum" ? "± ultimatum: przy mocnych argumentach przyspiesza decyzję, bez nich zamyka drzwi" : "± stanowczy ton: pomaga, gdy masz rację");
  arg.push(`± trener: ${os.opis}`);
  const szansa = blokada ? 0 : Math.round(sig(x) * 100) / 100;
  const zalecenie: DecyzjaProsby = blokada || szansa < 0.5 ? "odmowa" : p.temat === "minuty" ? "obietnica" : "zgoda";
  return { szansa, zalecenie, argumenty: arg, ...(blokada ? { blokada } : {}) };
}

/** Fakty prośby dla generatora rozmów (te same liczby, które waży ocenProsbe). */
export function faktyProsby(s: StanGry, zid: string, p: ProsbaZawodnika, ton: TonProsby): FaktyProsby {
  const z = s.zawodnicy[zid]; const kid = z.klubId ?? s.mojKlub;
  const temat = p.temat === "rola" ? p.rola : p.temat;
  const f: FaktyProsby = { temat, ton, kolejki: 4 };
  if (p.temat === "pozycja") f.pozCel = ETYKIETA_POZ[p.poz];
  const m = minutyZawodnika(s, z); f.minuty = m.minuty; f.udzial = m.udzial; f.mecze = m.mecze; f.meczeDruzyny = m.meczeDruzyny;
  if (p.temat === "minuty") {
    const xi = s.taktyka.sklad.map((id) => s.zawodnicy[id]).filter((y) => y && y.poz === z.poz && y.id !== zid).sort((a, b) => ocenaNaMecz(a) - ocenaNaMecz(b));
    if (xi[0]) { f.rywal = { imie: xi[0].imie, nazwisko: xi[0].nazwisko, ocena: ocenaNaMecz(xi[0]) }; f.mojaOcena = ocenaNaMecz(z); }
    const l = kadraKlubu(s, kid).find((y) => y.id !== zid && y.poz === z.poz && (y.kontuzja > 0 || y.zawieszenie > 0) && minutyZawodnika(s, y).udzial >= 50);
    if (l) f.luka = { imie: l.imie, nazwisko: l.nazwisko };
  }
  if (SFG.has(temat as RolaProsby)) { const ob = wykonawca(s, temat as RodzajSfg); const o = ob ? s.zawodnicy[ob] : undefined; if (ob === zid && s.taktyka.auto) f.przedluzenieSfg = true; else if (o && o.id !== zid) f.wykonawca = { imie: o.imie, nazwisko: o.nazwisko }; }
  const h = hierarchiaKapitanow(s, kid); const kap = h[0] && h[0] !== zid ? s.zawodnicy[h[0]] : undefined; if (kap) f.kapitan = { imie: kap.imie, nazwisko: kap.nazwisko };
  const ost = s.szatnia?.rozmowy[zid]?.[0];
  if (ost) f.poprzednia = { temat: ost.temat, decyzja: ost.decyzja, dni: Math.max(1, dzienGry(s) - ost.licznik) };
  return f;
}

/** Słowa zawodnika przychodzącego z prośbą (podgląd — nic nie zapisuje; ta sama rozmowa, którą potem kończy decyzja). */
export function slowaProsby(s: StanGry, zid: string, p: ProsbaZawodnika, ton: TonProsby = "spokojnie"): LiniaRozmowy[] {
  try { return rozmowaOProsbe(s, zid, faktyProsby(s, zid, p, ton), undefined, { zapisz: false }).linie; } catch { return []; }
}

const ODP: Record<DecyzjaProsby, string[]> = {
  zgoda: ["Dobrze, zasłużyłeś. Pokaż, że miałeś rację.", "Zgoda. Widzę, jak pracujesz — dostajesz szansę.", "Przekonałeś mnie. Teraz dowieź to na boisku."],
  obietnica: ["W najbliższych meczach dostaniesz minuty. Masz moje słowo.", "Dobrze, wejdziesz do gry w najbliższych kolejkach — wykorzystaj to.", "Obiecuję minuty. Reszta zależy od ciebie."],
  odmowa: ["Na razie nie. Pracuj dalej, a wrócimy do tematu.", "Nie teraz. Drużyna potrzebuje czegoś innego.", "Rozumiem cię, ale moja decyzja jest inna."],
};

function zapiszRozmowe(s: StanGry, z: Zawodnik, p: ProsbaZawodnika, d: DecyzjaProsby, tekst: string) {
  const st = stanSzatni(s); const l = (st.rozmowy[z.id] ??= []);
  l.unshift({ licznik: dzienGry(s), sezon: s.sezon, temat: nazwaProsby(p), decyzja: d, tekst });
  if (l.length > 8) l.length = 8;
  z.ostatniaRozmowa = kolejkaKlucz(s); // wspólne z rozmowami menedżera (druga rozmowa w tygodniu waży mniej)
}

/** Skutki decyzji (gracz-menedzer albo trener AI). */
export function zastosujDecyzjeProsby(s: StanGry, zid: string, p: ProsbaZawodnika, ton: TonProsby, decyzja: DecyzjaProsby, odpowiedz?: string): WynikProsby {
  const z = s.zawodnicy[zid]; const skutki: string[] = [];
  const zm = { morale: 0, relacja: 0, pewnosc: 0, presja: 0 };
  const fakty = faktyProsby(s, zid, p, ton); // przed skutkami (stan, o którym rozmawiano)
  let rolaKapitana = 0;
  let d = decyzja;
  if (d !== "odmowa") {
    if (p.temat === "minuty") {
      d = "obietnica";
      z.obietnica = { typ: "minuty", doKolejki: kolejkaKlucz(s) + 4, mecze: z.mecze, kontraktDo: z.kontraktDo };
      skutki.push("Trener obiecał minuty w najbliższych 4 kolejkach (co najmniej 2 występy).");
    } else if (p.temat === "pozycja") {
      const e = ustawNaukePozycji(s, zid, p.poz);
      if (e) { d = "odmowa"; skutki.push(`Sztab nie może teraz prowadzić przekwalifikowania: ${e}`); }
      else skutki.push(`Start przekwalifikowania na pozycję: ${ETYKIETA_POZ[p.poz].toLowerCase()} (postęp co trening, wynik zależy od wieku i bliskości pozycji).`);
    } else if (p.temat === "transfer" || p.temat === "kontrakt") {
      skutki.push(...skutekRozmowyKontraktowej(s, z, p.temat));
    } else if (p.rola === "kapitan") {
      const kid = z.klubId ?? s.mojKlub; const h = hierarchiaKapitanow(s, kid);
      const stary = h[0];
      const mo = ocenaKapitanska(s, z, kid).wynik, kap = stary ? ocenaKapitanska(s, s.zawodnicy[stary], kid).wynik : mo;
      const rola = mo >= kap || !stary ? 0 : h[1] && h[1] !== zid ? 1 : 2; rolaKapitana = rola;
      const nowa = [...h.filter((x) => x !== zid)]; nowa.splice(rola, 0, zid);
      (s.kapitanowie ??= {})[kid] = nowa.slice(0, 3); if (kid === s.mojKlub) s.kapitan = nowa[0] ?? null;
      if (stary && rola === 0) zmienRelacje(s, zid, stary, -8);
      skutki.push(rola === 0 ? "Opaska kapitana — od najbliższego meczu." : `Trener mianuje Cię ${rola === 1 ? "wicekapitanem" : "trzecim kapitanem"} — kapitanem zostaje ${stary ? imieINazwisko(s.zawodnicy[stary]) : "dotychczasowy"}.`);
      zm.presja += 6;
    } else if (SFG.has(p.rola)) {
      const rodzaj = p.rola as RodzajSfg; const stary = wykonawca(s, rodzaj);
      s.wykonawcy = { ...(s.wykonawcy ?? {}), [rodzaj]: zid };
      const st = stanSzatni(s); const l = (st.ustalenia[zid] ??= []).filter((u) => !(u.typ === "sfg" && u.rodzaj === rodzaj));
      l.push({ typ: "sfg", rodzaj, doDnia: dzienGry(s) + 60 }); st.ustalenia[zid] = l;
      if (stary && stary !== zid) zmienRelacje(s, zid, stary, -4);
      skutki.push(`${NAZWA_SFG[rodzaj]}: wykonujesz od najbliższego meczu (ustalenie na ok. 2 miesiące — potem trener oceni skuteczność).`);
      zm.presja += rodzaj === "karne" ? 5 : 2;
    } else {
      skutki.push("Trener widzi Cię wśród liderów drużyny — więcej odpowiedzialności w szatni i na boisku.");
      zm.presja += 5; zm.pewnosc += 3;
    }
  }
  if (d !== "odmowa") { zm.morale += 5; zm.relacja += ton === "ultimatum" ? -3 : 2; zm.pewnosc += 6; zm.presja += 3; }
  else {
    // spokojna prośba nie psuje relacji; stanowcza trochę; ultimatum — mocno (i podnosi presję)
    if (ton === "spokojnie") { zm.morale -= 1; zm.pewnosc -= 2; }
    else if (ton === "stanowczo") { zm.morale -= 3; zm.relacja -= 3; zm.pewnosc -= 4; }
    else { zm.morale -= 6; zm.relacja -= 10; zm.pewnosc -= 6; zm.presja += 5; }
  }
  // kolejna odmowa w krótkim czasie boli mniej (zawodnik się jej spodziewał)
  if (d === "odmowa" && (s.szatnia?.rozmowy[zid] ?? []).some((r) => r.decyzja === "odmowa" && dzienGry(s) - r.licznik <= 30)) { zm.morale = Math.round(zm.morale / 2); zm.pewnosc = Math.round(zm.pewnosc / 2); }
  z.morale = ogranicz(z.morale + zm.morale);
  z.relacja = ogranicz(zaufanie(z) + zm.relacja);
  dodajImpuls(s, z, zm.pewnosc, zm.presja, 21);
  if (d === "odmowa" && ton === "ultimatum" && z.relacja < 30) { skutki.push("Relacja z trenerem w ruinie — zawodnik myśli o zmianie klubu."); }
  skutki.push(`Morale ${zm.morale >= 0 ? "+" : ""}${zm.morale}, zaufanie do trenera ${zm.relacja >= 0 ? "+" : ""}${zm.relacja}.`);
  // cała rozmowa z generatora rozmów (wspólny dla obu trybów, unikalna w zapisie); w razie błędu — krótka odpowiedź
  let rozmowa: LiniaRozmowy[] | undefined;
  try { rozmowa = rozmowaOProsbe(s, zid, { ...fakty, rolaKapitana }, d).linie; } catch { rozmowa = undefined; }
  const r = los("odp", zid, dzienGry(s), p.temat);
  const slowaTrenera = rozmowa?.filter((l) => l.kto === "trener").pop()?.tekst;
  const tekst = odpowiedz ?? slowaTrenera ?? ODP[d][Math.floor(r() * ODP[d].length) % ODP[d].length];
  zapiszRozmowe(s, z, p, d, tekst);
  return { decyzja: d, odpowiedz: tekst, skutki, zmiany: zm, ...(rozmowa ? { rozmowa } : {}) };
}

/** Trener AI rozpatruje prośbę (deterministycznie: ocena + losowanie z ziarna stanu). Zwraca błąd (string) albo wynik. */
export function rozpatrzProsbe(s: StanGry, zid: string, p: ProsbaZawodnika, ton: TonProsby = "spokojnie"): WynikProsby | string {
  const z = s.zawodnicy[zid]; if (!z) return "Brak zawodnika.";
  const dni = dniDoRozmowy(s, zid);
  if (dni > 0) return `Trener rozmawiał z Tobą w tym tygodniu — następna rozmowa za ${dni} ${dni === 1 ? "dzień" : "dni"}.`;
  const o = ocenProsbe(s, zid, p, ton);
  if (o.blokada) return o.blokada;
  const r = los("prosba", zid, s.sezon, dzienGry(s), p.temat, p.temat === "pozycja" ? p.poz : p.temat === "rola" ? p.rola : "")();
  return zastosujDecyzjeProsby(s, zid, p, ton, r < o.szansa ? o.zalecenie === "odmowa" ? (p.temat === "minuty" ? "obietnica" : "zgoda") : o.zalecenie : "odmowa");
}

/** O co zawodnik poprosiłby trenera teraz (selektor; null = nic go nie gryzie albo rozmawiali w tym tygodniu).
 *  W karierze menedżera to prośba do gracza w profilu zawodnika; w karierze zawodnika — podpowiedź tematu rozmowy. */
export function prosbaZawodnika(s: StanGry, zid: string): ProsbaZawodnika | null {
  const z = s.zawodnicy[zid];
  if (!z || z.klubId !== s.mojKlub || !s.kluby[s.mojKlub]?.zawodnicy.includes(zid) || dniDoRozmowy(s, zid) > 0) return null;
  if (z.kontuzja > 0 || z.zawieszenie > 0) return null;
  for (const rodzaj of ["karne", "wolne", "rozne"] as RodzajSfg[]) {
    const ob = wykonawca(s, rodzaj);
    if (z.poz !== "BR" && ob && ob !== zid && s.zawodnicy[ob] && !maUstalenieSfg(s, zid, rodzaj) && OCENA_SFG[rodzaj](z) >= OCENA_SFG[rodzaj](s.zawodnicy[ob]) + 4) return { temat: "rola", rola: rodzaj };
  }
  if (z.prosiOTransfer && !z.wystawiony && z.morale < 45) return { temat: "transfer" }; // 2.0.2
  if (z.kontraktTyp !== "amator" && z.kontraktDo <= s.sezon && s.kolejka >= 8 && z.morale >= 50 && !(s.negocjacje ?? []).some((n) => n.zawodnikId === zid && n.etap !== "zakonczona" && n.etap !== "zerwana")) return { temat: "kontrakt" }; // 2.0.2
  if (!s.taktyka.sklad.includes(zid) && !z.obietnica && z.morale < 60 && ocenaNaMecz(z) >= Math.min(...s.taktyka.sklad.map((id) => s.zawodnicy[id]).filter((y) => y && y.poz === z.poz).map(ocenaNaMecz), 999) - 1) return { temat: "minuty" };
  return null;
}

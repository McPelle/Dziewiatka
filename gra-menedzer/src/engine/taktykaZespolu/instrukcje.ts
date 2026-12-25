// Taktyka zespołu (sesja 6) — P31: nowe instrukcje indywidualne z realnym efektem w silniku (oba silniki: symulacja
// i mecz na żywo, przez hakiMeczu.ts). Ten sam zestaw reguł wybiera instrukcje dla trenera AI i asystenta AUTO
// (`dobierzInstrukcje`), a gracz ustawia je ręcznie w Taktyce → Instrukcje indywidualne. Wartości efektów = model gry
// (README: „Model gry”), dobrane tak, by przeciętna drużyna dostawała ≈ neutralny wynik (kalibracja lig bez zmian).
import { detale, IDX, type KluczUm } from "../umiejetnosci";
import type { Pozycja, Zawodnik } from "../types";

export interface DefInstrukcjiZespolu { kod: string; nazwa: string; opis: string; dla: Pozycja[]; cel?: true }

/** Nowe instrukcje indywidualne (dopisywane do INSTRUKCJE_ZAW w engine/taktyka.ts). */
export const INSTRUKCJE_ZESPOLU: DefInstrukcjiZespolu[] = [
  { kod: "kryjCzlowieka", nazwa: "Kryj indywidualnie rywala", opis: "Cień wskazanego zawodnika rywala przez cały mecz — mniej daje do przodu, częściej fauluje.", dla: ["OBR", "POM"], cel: true },
  { kod: "pressWyzwalacz", nazwa: "Pressing na sygnał", opis: "Doskakuje, gdy rywal poda do tyłu albo źle przyjmie piłkę — mniej biegania niż pressing ciągły.", dla: ["NAP", "POM", "OBR"] },
  { kod: "doNogi", nazwa: "Graj do nogi", opis: "Piłka do nogi partnera zamiast w wolne pole — mniej strat, wolniejszy atak.", dla: ["OBR", "POM", "NAP"] },
  { kod: "zaPlecy", nazwa: "Graj za plecy obrońców", opis: "Podania i wybiegnięcia w przestrzeń za linią obrony — groźne przy szybkich napastnikach i wolnych stoperach rywala.", dla: ["POM", "NAP"] },
  { kod: "trzymajSzerokosc", nazwa: "Trzymaj szerokość", opis: "Zostaje przy linii bocznej, rozciąga obronę rywala — więcej dośrodkowań i rożnych.", dla: ["OBR", "POM", "NAP"] },
  { kod: "wracaj", nazwa: "Wracaj do obrony", opis: "Po stracie piłki biegnie za akcją rywala — kosztem udziału w kontrze.", dla: ["POM", "NAP"] },
  { kod: "wykonujAuty", nazwa: "Wykonuj wrzuty z autu", opis: "Wrzuca z autu; przy planie „długie auty” piłka leci w pole karne (siła rzutu).", dla: ["OBR", "POM"] },
  // P31 (audyt listy 150, „więcej instrukcji indywidualnych”) — dwie brakujące instrukcje
  { kod: "bezPojedynkow", nazwa: "Nie wdawaj się w pojedynki", opis: "Zamiast dryblingu i doskoku 1×1 — podanie i asekuracja: mniej strat i fauli, mniej przebojowości.", dla: ["OBR", "POM", "NAP"] },
  { kod: "brWysoko", nazwa: "Wychodź wysoko z bramki", opis: "Bramkarz gra daleko od linii: przechwytuje prostopadłe i dośrodkowania, ale ryzykuje lob i strzał z dystansu.", dla: ["BR"] },
  { kod: "brNaLinii", nazwa: "Zostań na linii", opis: "Bramkarz nie wychodzi z bramki: mniej ryzyka lobu, za to rywal łatwiej wchodzi za obronę i w pole karne.", dla: ["BR"] },
];
export const KODY_ZESPOLU = new Set(INSTRUKCJE_ZESPOLU.map((d) => d.kod));
/** Instrukcje wykluczające się (UI i asystent AUTO): wyjście bramkarza — wysoko / normalnie (żadna) / na linii;
 *  pojedynki — „nie wdawaj się” kontra „częściej drybluj”; zostań z tyłu kontra podłączaj się. */
export const WYKLUCZA: Record<string, string[]> = {
  brWysoko: ["brNaLinii"], brNaLinii: ["brWysoko"], bezPojedynkow: ["drybluj"], drybluj: ["bezPojedynkow"], zostanZTylu: ["podlaczaj"], podlaczaj: ["zostanZTylu"],
};
/** Dodaje instrukcję `kod` do listy, usuwając wykluczone przez nią. */
export const dodajInstrukcje = (ins: string[], kod: string) => [...ins.filter((x) => x !== kod && !(WYKLUCZA[kod] ?? []).includes(x)), kod];

const A = (z: Zawodnik, k: KluczUm) => detale(z)[IDX[k]];
/** Atut zawodnika względem jego poziomu: −1…1 (umiejętności z klucza ponad / poniżej OVR). */
export const rel = (z: Zawodnik, ks: KluczUm[]) => Math.max(-1, Math.min(1, (ks.reduce((a, k) => a + A(z, k), 0) / ks.length - z.umiej) / 15));
const relZ = (zs: Zawodnik[], ks: KluczUm[]) => (zs.length ? zs.reduce((a, z) => a + rel(z, ks), 0) / zs.length : 0);
const BOK = new Set(["LO", "PO", "LWA", "PWA", "LP", "PP", "LS", "PS"]);

/** Umiejętności bramkarza do wyjść z bramki (gra na przedpolu, sam na sam, przyspieszenie). */
export const WYJSCIA_BR: KluczUm[] = ["przed", "jeden", "przysp"];
/** MODEL (pomiar świata gry, 382 bramkarzy klubów: p10 −0,46, mediana −0,23, p90 −0,02): typowe rel(bramkarz, WYJSCIA_BR). */
export const TYPOWE_WYJSCIA_BR = -0.23;
/** Atut bramkarza w wyjściach z bramki względem typowego bramkarza (dobór „wychodź wysoko” / „zostań na linii”). */
export const wyjsciaWzgledemTypowego = (z: Zawodnik) => rel(z, WYJSCIA_BR) - TYPOWE_WYJSCIA_BR;

/** Groźność zawodnika z pola (do krycia indywidualnego i odprawy). */
export const groznosc = (z: Zawodnik) => A(z, "wyk") * 0.4 + A(z, "dryb") * 0.2 + z.umiej * 0.4;

/** Dobór instrukcji (trener AI i asystent AUTO — te same reguły). `narzedzia` — poziom narzędzi trenera 1–3. */
export function dobierzInstrukcje(xi: Zawodnik[], rywalXi: Zawodnik[], narzedzia: number, opcje: { oszczedzaj?: boolean } = {}): { instr: Record<string, string[]>; kryj: Record<string, string> } {
  const instr: Record<string, string[]> = {}, kryj: Record<string, string> = {};
  if (narzedzia < 2 || !xi.length) return { instr, kryj };
  const dodaj = (id: string, k: string) => { (instr[id] ??= []).push(k); };
  const pole = xi.filter((z) => z.poz !== "BR");
  const obrR = rywalXi.filter((z) => z.poz === "OBR");
  const wolniObroncy = relZ(obrR, ["szyb", "przysp"]) < -0.05;
  const po = (zs: Zawodnik[], f: (z: Zawodnik) => number) => [...zs].sort((a, b) => f(b) - f(a) || (a.id < b.id ? -1 : 1));
  // za plecy: najszybszy napastnik (i ewentualnie drugi), gdy rywal ma wolnych obrońców albo napastnik jest wyraźnie szybki
  for (const z of po(pole.filter((z) => z.poz === "NAP"), (z) => rel(z, ["przysp", "szyb", "bezP"])).slice(0, 2))
    if (rel(z, ["przysp", "szyb", "bezP"]) > (wolniObroncy ? 0.05 : 0.3)) dodaj(z.id, "zaPlecy");
  // do nogi: technicy środka pola
  for (const z of po(pole.filter((z) => z.poz === "POM"), (z) => rel(z, ["podK", "przyj", "tech"])).slice(0, 2))
    if (rel(z, ["podK", "przyj", "tech"]) > 0.25) dodaj(z.id, "doNogi");
  // pressing na sygnał: czytający grę (decyzje, przewidywanie, pracowitość); przy oszczędzaniu sił — nie
  if (!opcje.oszczedzaj) for (const z of po(pole.filter((z) => z.poz !== "OBR"), (z) => rel(z, ["dec", "przew", "prac"])).slice(0, 2))
    if (rel(z, ["dec", "przew", "prac"]) > 0.3) dodaj(z.id, "pressWyzwalacz");
  // szerokość: najlepszy dośrodkowujący na boku
  const bok = po(pole.filter((z) => z.pozS && BOK.has(z.pozS)), (z) => rel(z, ["dosr", "szyb"]))[0];
  if (bok && rel(bok, ["dosr", "szyb"]) > 0.3) dodaj(bok.id, "trzymajSzerokosc");
  // wracaj: pracowity skrzydłowy/pomocnik, który i tak nie jest groźny w kontrze
  const wr = po(pole.filter((z) => z.poz === "POM" && !instr[z.id]?.length), (z) => rel(z, ["prac", "wytrz"]) - rel(z, ["przysp", "dryb"]))[0];
  if (wr && rel(wr, ["prac", "wytrz"]) > 0.35) dodaj(wr.id, "wracaj");
  // auty: zawodnik z najmocniejszym wrzutem (siła, równowaga, dośrodkowanie) z obrony/pomocy
  const au = po(pole.filter((z) => z.poz === "OBR" || z.poz === "POM"), (z) => A(z, "sila") * 0.6 + A(z, "rown") * 0.2 + A(z, "dosr") * 0.2)[0];
  if (au) dodaj(au.id, "wykonujAuty");
  // nie wdawaj się w pojedynki: słaby w pojedynkach (drybling, odbiór, siła), a dobrze podaje / ustawia się — najwyżej dwóch
  const poj = (z: Zawodnik) => rel(z, ["dryb", "odb", "sila"]), asek = (z: Zawodnik) => rel(z, ["podK", "ust", "dec"]);
  for (const z of po(pole.filter((z) => !instr[z.id]?.some((k) => k === "zaPlecy" || k === "pressWyzwalacz")), (z) => asek(z) - poj(z)).slice(0, 2))
    if (poj(z) < -0.25 && asek(z) > 0) dodaj(z.id, "bezPojedynkow");
  // wyjście bramkarza: dobry na przedpolu, w sam na sam i szybki → wysoko; słaby w wyjściach → zostań na linii; inaczej normalnie
  const br = xi.find((z) => z.poz === "BR");
  // względem TYPOWEGO bramkarza: w danych gry wyjścia bramkarzy są zwykle poniżej ich ogólnej oceny (mediana −0,23), więc
  // porównanie z własną oceną dawało prawie samo „na linii”
  if (br) { const w = wyjsciaWzgledemTypowego(br); if (w > 0.18) dodaj(br.id, "brWysoko"); else if (w < -0.18) dodaj(br.id, "brNaLinii"); }
  // krycie indywidualne (pełne narzędzia): gwiazda rywala wyraźnie ponad resztę i dobrze kryjący u nas
  if (narzedzia >= 3 && rywalXi.length) {
    const ryw = rywalXi.filter((z) => z.poz === "NAP" || z.poz === "POM");
    const gw = po(ryw, groznosc)[0], srR = ryw.reduce((a, z) => a + z.umiej, 0) / Math.max(1, ryw.length);
    const kr = po(pole.filter((z) => (z.poz === "OBR" || z.pozS === "DP") && !instr[z.id]?.includes("wykonujAuty") && !instr[z.id]?.includes("bezPojedynkow")), (z) => A(z, "kryc") + A(z, "konc") + A(z, "przysp"))[0];
    if (gw && kr && gw.umiej >= srR + 7 && rel(kr, ["kryc", "konc", "przysp"]) > 0.1) { dodaj(kr.id, "kryjCzlowieka"); kryj[kr.id] = gw.id; }
  }
  return { instr, kryj };
}

/** Efekt instrukcji (sumarycznie na drużynę). `J` — jakość wykonania × zgranie instrukcji. */
export function efektInstrukcji(xi: Zawodnik[], rywalXi: Zawodnik[], instr: Record<string, string[]>, kryj: Record<string, string>, J: number, dlugieAuty: boolean) {
  let atak = 0, przeciek = 0, kartki = 0, zmecz = 0, rozny = 0;
  const waga: Record<string, number> = {}, opis: string[] = [];
  const obrR = rywalXi.filter((z) => z.poz === "OBR");
  const wolniR = Math.max(0, -relZ(obrR, ["szyb", "przysp"]));
  const atakujacyR = rywalXi.filter((z) => z.poz === "NAP" || z.poz === "POM");
  const sumaW = atakujacyR.reduce((a, z) => a + groznosc(z) ** 2, 0) || 1;
  for (const z of xi) {
    const ins = instr[z.id]; if (!ins?.length) continue;
    for (const k of ins) {
      if (k === "zaPlecy") { atak += 0.012 * (0.4 + rel(z, ["przysp", "szyb", "bezP"])) * (1 + 0.6 * wolniR); przeciek += 0.002; }
      else if (k === "doNogi") { atak += 0.006 * rel(z, ["przyj", "tech", "podK"]); przeciek -= 0.004 * (0.5 + rel(z, ["podK", "opan"])); }
      else if (k === "pressWyzwalacz") { atak += 0.008 * (0.5 + rel(z, ["dec", "przew", "prac"])); przeciek += 0.002; zmecz += 0.012; }
      else if (k === "trzymajSzerokosc") { atak += 0.005 * (0.3 + rel(z, ["dosr", "szyb"])); przeciek += 0.002; rozny += 0.02; }
      else if (k === "wracaj") { przeciek -= 0.006 * (0.5 + rel(z, ["prac", "wytrz"])); atak -= 0.004; zmecz += 0.006; }
      // MODEL (brak publicznych danych o wielkości efektu): odpuszczenie pojedynków — mniej strat i fauli, mniej przebojowości;
      // koszt rośnie z atutem w pojedynkach (drybling, odbiór, siła), zysk z podaniem i ustawianiem się
      else if (k === "bezPojedynkow") { const pj = rel(z, ["dryb", "odb", "sila"]), as = rel(z, ["podK", "ust", "dec"]); atak += 0.004 * (as - pj) - 0.003; przeciek += 0.004 * pj - 0.003 * (0.5 + as); kartki -= 0.015; }
      // MODEL: bramkarz wysoko — przechwyty prostopadłych i dośrodkowań (przedpole, sam na sam, szybkość) kontra lob / strzał z dystansu
      // (ustawianie się, decyzje); na linii — odwrotnie: mniej ryzyka lobu, ale za plecami obrony rywal ma więcej miejsca
      else if (k === "brWysoko") przeciek += -0.01 * (0.4 + rel(z, WYJSCIA_BR)) + 0.006 * (0.6 - 0.4 * rel(z, ["ust", "dec"]));
      else if (k === "brNaLinii") przeciek += 0.006 * (0.4 + rel(z, WYJSCIA_BR)) - 0.004 * (0.6 + 0.4 * rel(z, ["ref", "ust"]));
      else if (k === "wykonujAuty" && dlugieAuty) rozny += 0.08 * Math.max(0, rel(z, ["sila", "rown"]));
      else if (k === "kryjCzlowieka") {
        const cel = atakujacyR.find((c) => c.id === kryj[z.id]); if (!cel) continue; // rywal nie gra — brak efektu
        const A3 = (p: Zawodnik, ks: KluczUm[]) => ks.reduce((a, kk) => a + A(p, kk), 0) / ks.length;
        const f = Math.max(-1, Math.min(1, (A3(z, ["kryc", "konc", "przysp"]) - A3(cel, ["dryb", "bezP", "przysp"])) / 20));
        const udz = groznosc(cel) ** 2 / sumaW;
        przeciek -= 0.25 * udz * (0.6 + 0.4 * f); atak -= 0.01; kartki += 0.012;
        waga[cel.id] = Math.max(0.35, 0.6 - 0.15 * f);
        opis.push(f >= 0 ? `${z.nazwisko} wyłącza ${cel.nazwisko} z gry.` : `${cel.nazwisko} urywa się ${z.nazwisko} — krycie przegrywa.`);
      }
    }
  }
  const s = (x: number) => x * J;
  return {
    atak: Math.max(0.92, Math.min(1.08, 1 + s(atak))), przeciek: Math.max(0.92, Math.min(1.08, 1 + s(przeciek))),
    kartki: 1 + kartki, zmeczenie: 1 + zmecz, rozny: 1 + s(rozny), waga, opis,
  };
}

// Generator taktyki — mentalność i instrukcje zespołowe ustalane przez asystenta z profilu własnej jedenastki
// (szybkość obrońców, wytrzymałość i pracowitość, technika, gra w powietrzu, bramkarz grający nogami), rywala
// (siła, ustawienie, pressing), miejsca meczu, murawy i szczebla. Narzędzia zablokowane licencją/sztabem (taktyka.ts:
// WYMAGANY_POZIOM) zostają na ustawieniu neutralnym — asystent nie użyje czegoś, czego drużyna nie przećwiczyła.
import { dostepnaOpcja } from "../taktyka";
import { detale, IDX, type KluczUm } from "../umiejetnosci";
import { profilFormacji } from "./formacje";
import type { Nastawienie, StanGry, Zawodnik } from "../types";
import type { AnalizaRywala, PlanAsystenta } from "./typy";

const A = (z: Zawodnik, k: KluczUm) => detale(z)[IDX[k]];
const sr = (x: number[]) => (x.length ? x.reduce((a, b) => a + b, 0) / x.length : 50);
const rel = (zs: Zawodnik[], ks: KluczUm[], ovr: number) => (zs.length ? (sr(zs.map((z) => sr(ks.map((k) => A(z, k))))) - ovr) / 15 : 0);

/** Mentalność: przewaga sił, miejsce meczu, derby, puchar. Zwraca nastawienie i krótkie uzasadnienie. */
export function mentalnosc(r: AnalizaRywala | undefined): { nastawienie: Nastawienie; powod: string } {
  if (!r) return { nastawienie: "zrownowazone", powod: "bez rozpoznania rywala gramy swoje" };
  const d = r.silaWzgl + (r.uSiebie ? 1.5 : -1);
  if (d >= 4) return { nastawienie: "ofensywne", powod: r.uSiebie ? "jesteśmy faworytem i gramy u siebie — od pierwszej minuty narzucamy warunki" : "jesteśmy wyraźnie silniejsi, nawet na wyjeździe gramy o zwycięstwo" };
  if (d <= -11 && !r.uSiebie) return { nastawienie: "autobus", powod: "rywal jest dużo silniejszy, a gramy na wyjeździe — najpierw zero z tyłu, potem kontra" };
  if (d <= -5) return { nastawienie: "obronne", powod: "rywal jest mocniejszy — zwarty blok i szybkie wyjścia" };
  return { nastawienie: "zrownowazone", powod: r.derby ? `${/ryzyka/i.test(r.derby) ? "to mecz pod specjalnym nadzorem" : "derby to emocje"} — spokój i konsekwencja ważniejsze niż szarża` : "siły są wyrównane — równowaga między atakiem a obroną" };
}

/** Instrukcje zespołowe dla jedenastki w danym ustawieniu. */
export function instrukcjeZespolu(s: StanGry, xi: Zawodnik[], formacja: string, nast: Nastawienie, r: AnalizaRywala | undefined, o: { slup: boolean; murawaSlaba: boolean; poziom: number }): { ins: PlanAsystenta["instrukcje"]; powody: string[] } {
  const ovr = sr(xi.map((z) => z.umiej));
  const obr = xi.filter((z) => z.poz === "OBR"), pom = xi.filter((z) => z.poz === "POM"), nap = xi.filter((z) => z.poz === "NAP");
  const br = xi.find((z) => z.poz === "BR");
  const pf = profilFormacji(formacja);
  const powody: string[] = [];
  const ok = (op: Parameters<typeof dostepnaOpcja>[1]) => dostepnaOpcja(s, op);
  const kond = sr(xi.map((z) => z.kondycja));
  const szybkiObr = rel(obr, ["szyb", "przysp"], ovr), pracowici = rel(xi, ["prac", "wytrz", "agr"], ovr), technika = rel(xi.filter((z) => z.poz !== "BR"), ["podK", "przyj", "tech", "opan"], ovr);
  const szybkiNap = rel([...nap, ...pom], ["przysp", "szyb"], ovr), skrzydla = rel(xi, ["dosr"], ovr);
  const obronny = nast === "autobus" || nast === "obronne";
  // pressing
  let pressing: PlanAsystenta["instrukcje"]["pressing"] = "sredni";
  if (!obronny && pracowici > 0.05 && kond >= 82) { pressing = "wysoki"; powody.push("mamy pracowitych i świeżych zawodników — pressing wysoko"); }
  else if (obronny || kond < 75) { pressing = "niski"; if (kond < 75) powody.push("zespół jest zmęczony po ostatnich meczach — oszczędzamy siły niższym pressingiem"); }
  const liniaPressingu: PlanAsystenta["instrukcje"]["liniaPressingu"] = !ok("liniaPressingu") ? "srednia" : pressing === "wysoki" && !(r?.wysokiPressing && technika < 0) ? "wysoka" : obronny ? "niska" : "srednia";
  // linia obrony i pułapka
  let liniaObrony: PlanAsystenta["instrukcje"]["liniaObrony"] = "normalna";
  if (obronny) liniaObrony = "niska";
  else if (szybkiObr > 0.15 && pressing === "wysoki") { liniaObrony = "wysoka"; powody.push("szybcy obrońcy pozwalają podnieść linię"); }
  else if (szybkiObr < -0.25 && r && !r.wolniObroncy) { liniaObrony = "niska"; powody.push("nasi stoperzy nie wygrają wyścigu — linia niżej, bez przestrzeni za plecami"); }
  const pulapka = ok("pulapka") && liniaObrony !== "niska" && rel(obr, ["konc", "ust", "przew"], ovr) >= 0 && o.poziom <= 6;
  // szerokość, tempo
  const szerokosc: PlanAsystenta["instrukcje"]["szerokosc"] = pf.skrzydla + pf.wahadla >= 2 && (r?.slabyWPowietrzu || skrzydla > 0.1) ? "szeroka" : pf.skrzydla + pf.wahadla === 0 || obronny ? "waska" : "normalna";
  const tempo: PlanAsystenta["instrukcje"]["tempo"] = nast === "ofensywne" && technika > -0.1 && kond >= 80 ? "szybkie" : nast === "autobus" ? "wolne" : "normalne";
  // rozegranie
  let rozegranie: PlanAsystenta["instrukcje"]["rozegranie"] = "mieszane";
  if (o.murawaSlaba) { rozegranie = "dlugie"; powody.push("na nierównej murawie krótkie podania to proszenie się o stratę — gramy prościej"); }
  else if (technika > 0.1 && !obronny) { rozegranie = "krotkie"; powody.push("technika zespołu pozwala grać krótko i cierpliwie"); }
  else if (o.slup && (technika < -0.1 || o.poziom >= 7)) { rozegranie = "dlugie"; powody.push("mamy „słupa” z przodu — długie piłki na jego głowę i walka o zbierane"); }
  else if (szybkiNap > 0.15 && (obronny || r?.wolniObroncy)) rozegranie = "bezposrednie";
  // kanał ataku
  let kanal: PlanAsystenta["instrukcje"]["kanal"] = "mieszany";
  if ((r?.slabaStrona || r?.slabyWPowietrzu) && pf.skrzydla + pf.wahadla + pf.boki >= 2) kanal = "skrzydla";
  else if (pf.srodek >= 4 && pf.skrzydla === 0) kanal = "srodek";
  // kontry i przejście
  const kontry = obronny || (szybkiNap > 0.15 && !!r && r.silaWzgl < 0);
  if (kontry) powody.push(szybkiNap > 0.1 ? "szybcy z przodu — po odbiorze od razu do przodu" : "oddajemy piłkę i czekamy na kontrę");
  const przejscie: PlanAsystenta["instrukcje"]["przejscie"] = !ok("przejscie") ? "mieszane" : kontry ? "kontra" : rozegranie === "krotkie" ? "utrzymanie" : "mieszane";
  // wznowienie bramkarza
  let wznowienie: PlanAsystenta["instrukcje"]["wznowienie"] = "mieszane";
  if (ok("wznowienie") && br) {
    const nogi = (A(br, "nogi") + A(br, "opan")) / 2 - br.umiej, stoperzyPod = rel(obr, ["podK", "przyj"], ovr);
    if (r?.wysokiPressing && (nogi < 0 || stoperzyPod < 0)) { wznowienie = "dlugo"; powody.push("rywal naciska wysoko, a nie mamy pewnych nóg z tyłu — bramkarz wybija długo"); }
    else if (nogi > 3 && stoperzyPod > 0 && rozegranie !== "dlugie") wznowienie = "krotko";
    else if (kontry && A(br, "wyrz") > br.umiej) wznowienie = "szybko";
    else if (o.slup) wznowienie = "dlugo";
  }
  // krycie: w niższych ligach dalej często „każdy swojego”, gdy obrońcy dobrze kryją
  const krycie: PlanAsystenta["instrukcje"]["krycie"] = o.poziom >= 7 && rel(obr, ["kryc", "konc"], ovr) > 0.1 ? "za_czlowiekiem" : "strefowe";
  return { ins: { pressing, liniaPressingu, liniaObrony, pulapka, szerokosc, tempo, rozegranie, kanal, kontry, przejscie, wznowienie, krycie }, powody };
}

/** Plany na wynik (od której minuty): prowadzimy — zamykamy, przegrywamy — ryzykujemy. */
export function planyNaWynik(s: StanGry, nast: Nastawienie, r: AnalizaRywala | undefined): PlanAsystenta["plany"] {
  if (!dostepnaOpcja(s, "plany")) return {};
  const slabsi = (r?.silaWzgl ?? 0) < -4;
  return {
    prowadzimy: { nastawienie: nast === "ofensywne" ? "zrownowazone" : "obronne", odMinuty: slabsi ? 70 : 78, graNaCzas: slabsi },
    przegrywamy: { nastawienie: nast === "autobus" ? "zrownowazone" : "ofensywne", odMinuty: slabsi ? 70 : 60, tempo: "szybkie" },
  };
}

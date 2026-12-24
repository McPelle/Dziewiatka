// Świat reaguje na rozmowy: co kolejkę przecieki z szatni trafiają do prasy, nastrój szatni dryfuje i wpływa
// na morale, sympatia słabnie bez kontaktu, stare echa wygasają. Koledzy z szatni wracają do spraw w rozmowach
// (pamiec.ts → swiezeEcha), a dziennikarze pytają o nie na konferencjach (konferencja.ts).
import type { StanGry } from "../types";
import { dziennikarzeKlubu } from "./konferencja";
import { czy, losZ, wez } from "./los";
import { klubP, nazwiskoP, imieP } from "./odmiana";
import { kolNr, zapewnijPamiecRozmow, type Echo } from "./pamiec";
import { Generator, PamiecFraz } from "./gramatyka";

const TYTULY: Record<string, string[]> = {
  awantura: ["[Gorąco w szatni {klubD}?|Iskrzy w {klubMs}?] [Ostra wymiana zdań trenera {zImN}|Trener i {im} — cisza po burzy?]", "„[Poleciały wióry|Było głośno]” — [nieoficjalnie o kłótni w {klubMs}|kulisy spięcia trenera {zImN}]"],
  transfer: ["[{im} chce odejść z {klubD}?|{im} na wylocie?|Czy {im} spakuje walizki?]", "[Niepokój w {klubMs}:|Plotka tygodnia:] {im} [myśli o zmianie klubu|rozgląda się za nowym klubem]"],
  zlamana: ["{im} rozczarowany: „[Trener nie dotrzymał słowa|Słyszałem obietnice]”", "[Złamana obietnica w {klubMs}?|Zgrzyt na linii trener — {im}]"],
  podwyzka: ["[{klub} sięga do kieszeni|Nowe pieniądze w {klubMs}]: [lepsze warunki dla {imD}|{im} z podwyżką]", "[Podwyżka dla {imD} — reszta szatni patrzy|Czy {im} otworzył puszkę Pandory?]"],
  kapitan: ["[Nowy kapitan {klubD}:|Zmiana warty w {klubMs}:] opaska dla {imD}", "{im} kapitanem. [Trener stawia na charakter|„To naturalny lider”]"],
  grozba: ["[Trener {klubD} stawia sprawę jasno|Twarda ręka w {klubMs}]: {im} pod ścianą?", "[Ultimatum dla {imD}?|Ostatnie ostrzeżenie dla {imD}]"],
  obietnica: ["[{im} dostanie szansę?|Trener dał słowo — {im} czeka na minuty]"],
  pochwala: ["[Laurka dla {imD}|Trener {klubD} zachwycony {imN}]"],
};
const LEADY: Record<string, string[]> = {
  awantura: ["[Według naszych informacji|Jak słyszymy z otoczenia klubu|Nieoficjalnie] [rozmowa była na tyle głośna, że słyszeli ją inni zawodnicy|po spięciu atmosfera w szatni wyraźnie siadła]. Klub [nie komentuje|zapewnia, że sprawa jest wyjaśniona]."],
  default: ["[Według naszych informacji|Jak słyszymy|Z otoczenia klubu dochodzą sygnały, że] [temat wraca w rozmowach kibiców|sprawa może mieć ciąg dalszy|w szatni o niczym innym się nie mówi]."],
};

/** Co kolejkę: przecieki do prasy, dryf nastroju szatni, wygaszanie pamięci. */
export function tydzienRozmow(s: StanGry, wiad: (t: string) => void): void {
  const p = zapewnijPamiecRozmow(s);
  const teraz = kolNr(s);
  const r = losZ(`swiat:${s.mojKlub}:${teraz}:${p.licz}`);
  const klub = s.kluby[s.mojKlub];
  // przecieki
  for (const e of p.e) {
    if (e.pr !== 1 || teraz - e.k < 0) continue;
    if (!czy(r, 0.7)) continue;
    const art = artykul(s, e, r);
    if (art) {
      s.prasa = [art, ...(s.prasa ?? [])].slice(0, 40);
      wiad(`📰 ${art.gazeta}: „${art.tytul}”`);
      e.pr = 2;
      if (e.t === "awantura" || e.t === "zlamana") { p.szatnia = Math.max(0, p.szatnia - 2); s.zarzad = Math.max(0, s.zarzad - 1); }
    }
  }
  // nastrój szatni → morale
  const kad = (klub?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean);
  if (p.szatnia < 40) for (const z of kad) { if (czy(r, 0.35)) z.morale = Math.max(0, z.morale - 1); }
  else if (p.szatnia > 75) for (const z of kad) { if (czy(r, 0.35)) z.morale = Math.min(100, z.morale + 1); }
  if (p.szatnia < 35 && czy(r, 0.25)) wiad("🌡 W szatni gęsta atmosfera — warto porozmawiać z asystentem albo kapitanem.");
  p.szatnia += (60 - p.szatnia) * 0.08;
  // sympatia wraca powoli do neutralnej, echa wygasają
  for (const po of Object.values(p.p)) if (po.s != null) po.s += (55 - po.s) * 0.03;
  p.e = p.e.filter((e) => teraz - e.k <= 8);
}

function artykul(s: StanGry, e: Echo, r: () => number) {
  const zid = e.z.startsWith("z:") ? e.z.slice(2) : "";
  const z = s.zawodnicy[zid];
  const [imie, ...naz] = e.im.split(" ");
  const nazwisko = naz.join(" ");
  const klub = s.kluby[s.mojKlub];
  const os = (pp: "D" | "N") => { const a = imieP(z?.imie ?? imie, pp), b = nazwiskoP(z?.nazwisko ?? nazwisko, pp); return a && b ? `${a} ${b}` : null; };
  const zZ = (x: string | null) => (x ? ((/^(s|z|ś|ż|ź)[^aeiouyąęó]/i.test(x) ? "ze " : "z ") + x) : null);
  const g = new Generator({ r, gram: {}, sloty: { im: e.im, imD: () => os("D"), imN: () => os("N"), zImN: () => zZ(os("N")), klub: klub?.nazwa, klubD: klub ? klubP(klub.nazwa, klub.miasto, "D") : null, klubMs: klub ? klubP(klub.nazwa, klub.miasto, "Ms") : null }, pamiec: new PamiecFraz(40) });
  // pamięć fraz własna dla artykułu (nie globalna pamięć sesji): tytuł w s.prasa nie zależy od tego, co padło w rozmowach od
  // uruchomienia gry — po wczytaniu zapisu (pamięć sesji pusta) ten sam artykuł co w grze bez przerwy
  const tytul = g.jedno(TYTULY[e.t] ?? TYTULY.awantura);
  if (!tytul) return null;
  const lead = g.jedno(LEADY[e.t] ?? LEADY.default) ?? "";
  const dz = dziennikarzeKlubu(s);
  return { sezon: s.sezon, kolejka: s.kolejka, gazeta: dz.length ? wez(r, dz).redakcja : "prasa", tytul, lead, ocena: 0 };
}

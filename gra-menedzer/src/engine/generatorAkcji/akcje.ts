// Budowanie akcji: skąd wzięła się sytuacja strzelecka. Kompozycja z faz (początek → rozwinięcie → ostatnie podanie),
// każda faza ma wiele wariantów zależnych od szczebla (profil), stylu trenera, umiejętności i strefy boiska,
// więc liczba możliwych opisów jest praktycznie nieograniczona, a przy tym spójna z tym, co pokazuje 3D (tor piłki).
import type { Zawodnik } from "../types";
import { detale, IDX, type KluczUm } from "../umiejetnosci";
import { Los } from "./los";
import { bier, formy, type Formy } from "./osoby";
import { profilSzczebla } from "./profil";
import type { StylAkcji } from "./trenerAI";

export type Budowa = "odBramkarza" | "krotkieWymiany" | "skrzydlo" | "dlugaPilka" | "kontra" | "odbiorPressing" | "drybling" | "przerzut" | "prostopadla" | "bladRywala" | "zbieranie" | "wyrzutAutu" | "klepka";
export type Finisz = "dalekie" | "pole" | "samnasam" | "glowka";
export type Strefa = "lewa" | "prawa" | "srodek";
export interface Aktorzy { bramkarz?: Zawodnik; obronca?: Zawodnik; boczny?: Zawodnik; pomocnik?: Zawodnik; skrzydlowy?: Zawodnik; napastnik?: Zawodnik; strzelec?: Zawodnik; asystent?: Zawodnik; rywal?: Zawodnik; rywalBramkarz?: Zawodnik }
export type Rola = keyof Aktorzy;
export interface PunktToru { v: number; y: number; h?: number; kto: Rola }
export interface WejscieAkcji {
  L: Los; poziom: number; finisz: Finisz; aktorzy: Aktorzy;
  styl?: StylAkcji; budowa?: Budowa; pressing?: boolean; dziura?: boolean; minuta?: number;
  /** wykluczone rodzaje (np. silnik na żywo sam opisuje drybling) */
  bez?: Budowa[];
  /** pamięć meczu — użyte szablony (ogranicza powtórki) */
  pamiec?: string[];
  boisko?: "hybrydowe" | "dobre" | "nierowne" | "kartoflisko";
}
export interface OpisAkcji { budowa: Budowa; strefa: Strefa; tekst: string; tor: PunktToru[] }

const um = (z: Zawodnik | undefined, k: KluczUm) => (z ? detale(z)[IDX[k]] : 45);

export const NAZWA_BUDOWY: Record<Budowa, string> = {
  odBramkarza: "rozegranie od bramkarza", krotkieWymiany: "atak pozycyjny", skrzydlo: "akcja skrzydłem", dlugaPilka: "długa piłka",
  kontra: "kontratak", odbiorPressing: "odbiór pressingiem", drybling: "akcja indywidualna", przerzut: "zmiana strony gry",
  prostopadla: "prostopadłe podanie", bladRywala: "błąd rywala", zbieranie: "zebrana druga piłka", wyrzutAutu: "wyrzut z autu", klepka: "gra na jeden kontakt",
};

/** Wagi rodzajów budowania akcji. */
function wagi(w: WejscieAkcji): Record<Budowa, number> {
  const P = profilSzczebla(w.poziom), st = w.styl ?? "normalny", f = w.finisz;
  const dryb = (um(w.aktorzy.strzelec, "dryb") + um(w.aktorzy.asystent, "dryb")) / 2;
  const b: Record<Budowa, number> = {
    odBramkarza: P.odBramkarza * (st === "posiadanie" ? 2.2 : st === "dlugie" ? 0.3 : 1),
    krotkieWymiany: P.technika * 0.8 * (st === "posiadanie" ? 2.2 : 1),
    skrzydlo: 0.6 * (st === "skrzydla" ? 2.6 : 1),
    dlugaPilka: P.dlugie * (st === "dlugie" ? 2.6 : st === "posiadanie" ? 0.4 : 1),
    kontra: 0.35 * (st === "kontra" ? 3 : 1) * (w.dziura ? 3 : 1),
    odbiorPressing: P.pressing * 0.5 * (w.pressing ? 4 : 1),
    drybling: P.technika * 0.45 * Math.max(0.3, (dryb - 35) / 30),
    przerzut: P.technika * 0.3 * (st === "skrzydla" ? 1.6 : 1),
    prostopadla: 0.4 * (0.6 + P.technika),
    bladRywala: (1 - P.technika) * 0.32,
    zbieranie: 0.25 + (1 - P.technika) * 0.3,
    wyrzutAutu: P.wyrzutAutu * 0.4,
    klepka: P.technika * 0.35,
  };
  // zgodność z zakończeniem
  if (f === "glowka") { b.skrzydlo *= 3; b.przerzut *= 1.8; b.wyrzutAutu *= 4; b.dlugaPilka *= 1.2; b.prostopadla = 0; b.klepka = 0; b.drybling *= 0.3; b.zbieranie *= 0.5; }
  else b.wyrzutAutu *= 0.35;
  if (f === "samnasam") { b.prostopadla *= 2.6; b.kontra *= 2; b.dlugaPilka *= 1.5; b.odbiorPressing *= 1.6; b.bladRywala *= 1.8; b.skrzydlo *= 0.3; b.przerzut *= 0.4; }
  if (f === "dalekie") { b.zbieranie *= 2.2; b.krotkieWymiany *= 1.4; b.prostopadla *= 0.3; b.kontra *= 0.6; }
  if (f === "pole") { b.klepka *= 1.5; b.drybling *= 1.3; }
  for (const x of w.bez ?? []) b[x] = 0;
  return b;
}

// ——— słowniki fraz ———
const STREFA_TXT: Record<Strefa, string[]> = {
  lewa: ["lewą stroną", "lewym skrzydłem", "po lewej flance", "lewą stroną boiska"],
  prawa: ["prawą stroną", "prawym skrzydłem", "po prawej flance", "prawą stroną boiska"],
  srodek: ["środkiem", "przez środek pola", "środkiem boiska", "centralnie"],
};
const TEMPO = ["szybko", "błyskawicznie", "bez przyjęcia", "z pierwszej piłki", "w tempo", "dokładnie"];
const NAWIERZCHNIA: Record<string, string[]> = {
  kartoflisko: ["piłka podskakuje na nierównej murawie", "na tym boisku każde przyjęcie to loteria", "piłka odbija się od kępy trawy"],
  nierowne: ["na nierównej murawie piłka lekko podskakuje", "boisko nie pomaga w kombinacjach"],
};

type Ctx = { A: Record<Rola, Formy>; L: Los; strefa: Strefa; w: WejscieAkcji };
type Frag = { id: string; t: (c: Ctx) => string };

const S = (c: Ctx) => c.L.wez(STREFA_TXT[c.strefa]);
const strona = (c: Ctx) => (c.strefa === "lewa" ? "lewej" : c.strefa === "prawa" ? "prawej" : c.L.wez(["lewej", "prawej"]));

const POCZATEK: Record<Budowa, Frag[]> = {
  odBramkarza: [
    { id: "ob1", t: (c) => `${c.A.bramkarz.M} rozgrywa krótko do ${c.A.obronca.D}` },
    { id: "ob2", t: (c) => `cierpliwe wyprowadzenie od bramkarza: ${c.A.bramkarz.M} – ${c.A.obronca.M} – ${c.A.pomocnik.M}` },
    { id: "ob3", t: (c) => `${c.A.bramkarz.M} wychodzi z piłką poza pole karne i zagrywa do ${c.A.pomocnik.D}` },
    { id: "ob4", t: (c) => `stoperzy rozchodzą się szeroko, ${c.A.bramkarz.M} podaje między liniami pressingu do ${c.A.pomocnik.D}` },
    { id: "ob5", t: (c) => `rywal próbuje doskoczyć, ale ${c.A.obronca.M} spokojnie wychodzi spod presji` },
  ],
  krotkieWymiany: [
    { id: "kw1", t: (c) => `długie rozegranie ${S(c)} — kilkanaście podań i rywal biega za piłką` },
    { id: "kw2", t: (c) => `${c.A.pomocnik.M} kręci akcją w środku pola, wymienia piłkę z ${c.A.obronca.N}` },
    { id: "kw3", t: (c) => `atak pozycyjny ${S(c)}: ${c.A.pomocnik.M} szuka luki w ustawionej obronie` },
    { id: "kw4", t: (c) => `piłka krąży od nogi do nogi, aż ${c.A.pomocnik.M} przyspiesza grę` },
  ],
  skrzydlo: [
    { id: "sk1", t: (c) => `${c.A.skrzydlowy.M} dostaje piłkę na ${strona(c)} stronie i rusza na obrońcę` },
    { id: "sk2", t: (c) => `${c.A.boczny.M} podłącza się do ataku ${S(c)} i dobiega do linii końcowej` },
    { id: "sk3", t: (c) => `${c.A.skrzydlowy.M} ogrywa ${bier(c.A.rywal)} przy linii bocznej` },
    { id: "sk4", t: (c) => `akcja ${S(c)}: ${c.A.boczny.M} zagrywa do ${c.A.skrzydlowy.D}, ten przyspiesza wzdłuż linii` },
    { id: "sk5", t: (c) => `${c.A.skrzydlowy.M} z ${c.A.boczny.N} rozgrywają ścianę na ${strona(c)} flance` },
  ],
  dlugaPilka: [
    { id: "dp1", t: (c) => `${c.A.bramkarz.M} wykopuje daleko na połowę rywala, ${c.A.napastnik.M} wygrywa główkę` },
    { id: "dp2", t: (c) => `długa piłka ${c.A.obronca.D} za plecy obrońców` },
    { id: "dp3", t: (c) => `prosto i skutecznie: laga do przodu, ${c.A.napastnik.M} zastawia się plecami` },
    { id: "dp4", t: (c) => `${c.A.obronca.M} bez namysłu posyła piłkę na wysokiego ${c.A.napastnik.D}` },
    { id: "dp5", t: (c) => `wykop od bramki, zgranie głową ${c.A.napastnik.D}` },
  ],
  kontra: [
    { id: "kt1", t: (c) => `kontra! ${c.A.pomocnik.M} przejmuje piłkę i od razu gra do przodu` },
    { id: "kt2", t: (c) => `rywal stracił piłkę pod polem karnym, a ${c.A.skrzydlowy.M} już pędzi ${S(c)}` },
    { id: "kt3", t: (c) => `szybki atak po odbiorze — trzy podania i są pod szesnastką` },
    { id: "kt4", t: (c) => `${c.A.obronca.M} wybija spod własnej bramki, ${c.A.napastnik.M} wygrywa wyścig do piłki` },
    { id: "kt5", t: (c) => `kontratak trzech na dwóch — ${c.A.pomocnik.M} prowadzi piłkę przez pół boiska` },
  ],
  odbiorPressing: [
    { id: "op1", t: (c) => `wysoki pressing przynosi efekt — ${c.A.napastnik.M} przechwytuje piłkę po stracie ${c.A.rywal.D}` },
    { id: "op2", t: (c) => `doskok ${c.A.pomocnik.D} i rywal traci piłkę na własnej połowie` },
    { id: "op3", t: (c) => `${c.A.napastnik.M} naciska na bramkarza, wymusza złe podanie, a ${c.A.pomocnik.M} przechwytuje` },
    { id: "op4", t: (c) => `pułapka pressingowa przy linii bocznej — ${c.A.rywal.M} zamknięty, piłka odebrana` },
  ],
  drybling: [
    { id: "dr1", t: (c) => `${c.A.strzelec.M} bierze grę na siebie: zwód, drugi i mija ${bier(c.A.rywal)}` },
    { id: "dr2", t: (c) => `rajd ${c.A.strzelec.D} ${S(c)} — gubi po drodze dwóch rywali` },
    { id: "dr3", t: (c) => `${c.A.strzelec.M} przekłada piłkę na lepszą nogę i gubi ${bier(c.A.rywal)}` },
    { id: "dr4", t: (c) => `${c.A.strzelec.M} zakręca ${c.A.rywal.N} przy linii pola karnego` },
  ],
  przerzut: [
    { id: "pz1", t: (c) => `${c.A.pomocnik.M} przerzuca grę na ${strona(c) === "lewej" ? "lewą" : "prawą"} stronę, prosto na nogę ${c.A.skrzydlowy.D}` },
    { id: "pz2", t: (c) => `zmiana strony gry długim podaniem ${c.A.obronca.D}` },
    { id: "pz3", t: (c) => `rywal zagęścił jedną flankę, więc ${c.A.pomocnik.M} jednym podaniem otwiera drugą` },
  ],
  prostopadla: [
    { id: "pr1", t: (c) => `${c.A.asystent.M} dostrzega wybieg ${c.A.strzelec.D}` },
    { id: "pr2", t: (c) => `${c.A.pomocnik.M} odwraca się z piłką i podnosi głowę` },
    { id: "pr3", t: (c) => `${c.A.strzelec.M} urywa się z linii spalonego` },
    { id: "pr4", t: (c) => `gra w środku pola, nagle przyspieszenie ${c.A.asystent.D}` },
  ],
  bladRywala: [
    { id: "br1", t: (c) => `${c.A.rywal.M} fatalnie podaje do tyłu` },
    { id: "br2", t: (c) => `nieporozumienie w obronie rywala — ${c.A.rywal.M} i bramkarz zostawiają sobie piłkę` },
    { id: "br3", t: (c) => `${c.A.rywal.M} pośliznął się przy przyjęciu` },
    { id: "br4", t: (c) => `źle wybita piłka przez ${bier(c.A.rywal)} spada pod nogi ${c.A.pomocnik.D}` },
  ],
  zbieranie: [
    { id: "zb1", t: (c) => `walka w środku pola, piłka odbija się od kilku nóg i spada pod nogi ${c.A.pomocnik.D}` },
    { id: "zb2", t: (c) => `obrońcy wybijają dośrodkowanie, ale tylko przed pole karne` },
    { id: "zb3", t: (c) => `zbitka po rzucie z autu — druga piłka dla ${c.A.pomocnik.D}` },
    { id: "zb4", t: (c) => `piłka po główkach w środku pola, pierwszy dopada do niej ${c.A.pomocnik.M}` },
  ],
  wyrzutAutu: [
    { id: "wa1", t: (c) => `długi wyrzut z autu ${c.A.boczny.D} — prosto w pole karne jak z rzutu rożnego` },
    { id: "wa2", t: (c) => `${c.A.boczny.M} wyciera piłkę o koszulkę i wyrzuca ją aż na piąty metr` },
    { id: "wa3", t: (c) => `aut na wysokości szesnastki — ${c.A.boczny.M} rzuca daleko na głowy` },
  ],
  klepka: [
    { id: "kl1", t: (c) => `gra na jeden kontakt: ${c.A.asystent.M} – ${c.A.strzelec.M} – ${c.A.asystent.M}` },
    { id: "kl2", t: (c) => `${c.A.strzelec.M} gra „klepkę” z ${c.A.asystent.N} na skraju pola karnego` },
    { id: "kl3", t: (c) => `trójkąt ${S(c)}: podanie, odegranie, wejście w wolną przestrzeń` },
  ],
};

const SRODEK: Frag[] = [
  { id: "m1", t: (c) => `${c.A.pomocnik.M} ${c.L.wez(TEMPO)} odgrywa` },
  { id: "m2", t: (c) => `piłka wędruje ${S(c)}` },
  { id: "m3", t: (c) => `${c.A.pomocnik.M} wchodzi z piłką między linie` },
  { id: "m4", t: () => "akcja nabiera tempa" },
  { id: "m5", t: (c) => `${c.A.napastnik.M} cofa się po piłkę i zgrywa ją do boku` },
  { id: "m6", t: (c) => `${c.A.skrzydlowy.M} schodzi do środka` },
  { id: "m7", t: (c) => `rywal nie zdążył się przesunąć` },
];

const OSTATNIE: Record<Finisz, Frag[]> = {
  glowka: [
    { id: "g1", t: (c) => `${c.A.asystent.M} dośrodkowuje z ${strona(c)} strony` },
    { id: "g2", t: (c) => `wrzutka ${c.A.asystent.D} na dalszy słupek` },
    { id: "g3", t: (c) => `${c.A.asystent.M} centruje z linii końcowej, piłka kręci się do bramki` },
    { id: "g4", t: (c) => `dośrodkowanie ${c.A.asystent.D} z woleja, mocno w tempo` },
    { id: "g5", t: (c) => `${c.A.asystent.M} podcina piłkę na bliższy słupek` },
  ],
  samnasam: [
    { id: "s1", t: (c) => `${c.A.asystent.M} zagrywa prostopadle za linię obrony` },
    { id: "s2", t: (c) => `podanie ${c.A.asystent.D} między stoperów otwiera drogę do bramki` },
    { id: "s3", t: (c) => `${c.A.asystent.M} przerzuca piłkę nad obrońcami, a ${c.A.strzelec.M} wychodzi sam na sam` },
    { id: "s4", t: (c) => `${c.A.strzelec.M} ucieka obrońcom i zostaje oko w oko z bramkarzem` },
    { id: "s5", t: (c) => `piłka za plecy ${c.A.rywal.D} — i nikt już nie dogoni ${c.A.strzelec.D}` },
  ],
  dalekie: [
    { id: "d1", t: (c) => `${c.A.asystent.M} wycofuje na dwudziesty metr` },
    { id: "d2", t: (c) => `piłka spada przed pole karne, prosto pod nogi ${c.A.strzelec.D}` },
    { id: "d3", t: (c) => `${c.A.strzelec.M} ma przed sobą dużo miejsca i decyduje się uderzyć` },
    { id: "d4", t: (c) => `${c.A.asystent.M} odgrywa klatką piersiową do nadbiegającego ${c.A.strzelec.D}` },
  ],
  pole: [
    { id: "p1", t: (c) => `${c.A.asystent.M} wycofuje piłkę na jedenasty metr` },
    { id: "p2", t: (c) => `płaskie dogranie ${c.A.asystent.D} wzdłuż bramki` },
    { id: "p3", t: (c) => `${c.A.asystent.M} wystawia piłkę w polu karnym` },
    { id: "p4", t: (c) => `piłka odbija się od obrońcy i trafia do ${c.A.strzelec.D}` },
    { id: "p5", t: (c) => `${c.A.asystent.M} zgrywa głową w pole karne` },
    { id: "p6", t: (c) => `${c.A.strzelec.M} wbiega w lukę między obrońcami` },
  ],
};

/** Tor piłki dla budowy (v: postęp akcji 0..100 w kierunku bramki rywala, y: szerokość 0..100). */
function tor(b: Budowa, strefa: Strefa, L: Los): PunktToru[] {
  const yS = strefa === "lewa" ? L.zakres(6, 22) : strefa === "prawa" ? L.zakres(78, 94) : L.zakres(35, 65);
  const yW = (y: number, d = 18) => Math.max(3, Math.min(97, y + L.zakres(-d, d)));
  switch (b) {
    case "odBramkarza": return [{ v: 5.5, y: L.zakres(40, 60), kto: "bramkarz" }, { v: L.zakres(14, 22), y: L.szansa(0.5) ? L.zakres(22, 35) : L.zakres(65, 78), kto: "obronca" }, { v: L.zakres(38, 52), y: yW(yS), kto: "pomocnik" }];
    case "dlugaPilka": return [{ v: L.szansa(0.5) ? 5.5 : L.zakres(18, 28), y: L.zakres(35, 65), kto: L.szansa(0.5) ? "bramkarz" : "obronca" }, { v: L.zakres(60, 72), y: yW(50, 22), h: L.zakres(6, 12), kto: "napastnik" }];
    case "kontra": return [{ v: L.zakres(24, 38), y: yW(50, 25), kto: "pomocnik" }, { v: L.zakres(50, 62), y: yW(yS), kto: "skrzydlowy" }];
    case "odbiorPressing": return [{ v: L.zakres(64, 74), y: yW(yS), kto: "napastnik" }];
    case "skrzydlo": return [{ v: L.zakres(30, 45), y: yW(yS, 8), kto: "boczny" }, { v: L.zakres(58, 70), y: yW(yS, 6), kto: "skrzydlowy" }];
    case "przerzut": return [{ v: L.zakres(40, 52), y: strefa === "lewa" ? L.zakres(70, 90) : L.zakres(10, 30), kto: "pomocnik" }, { v: L.zakres(58, 68), y: yS, h: L.zakres(4, 8), kto: "skrzydlowy" }];
    case "wyrzutAutu": return [{ v: L.zakres(72, 82), y: strefa === "prawa" ? 99.5 : 0.5, kto: "boczny" }];
    case "zbieranie": return [{ v: L.zakres(45, 55), y: yW(50, 20), h: L.zakres(2, 5), kto: "pomocnik" }, { v: L.zakres(62, 70), y: yW(50, 15), kto: "pomocnik" }];
    case "bladRywala": return [{ v: L.zakres(70, 80), y: yW(50, 20), kto: "pomocnik" }];
    case "drybling": return [{ v: L.zakres(45, 55), y: yW(yS), kto: "strzelec" }, { v: L.zakres(62, 72), y: yW(yS, 10), kto: "strzelec" }];
    default: return [{ v: L.zakres(24, 34), y: yW(50, 25), kto: "obronca" }, { v: L.zakres(42, 56), y: yW(yS), kto: "pomocnik" }, { v: L.zakres(58, 68), y: yW(yS, 12), kto: "asystent" }];
  }
}

/** Pierwszy zawodnik (forma M), od którego zaczyna się zdanie — żeby dwa zdania z rzędu nie miały tego samego podmiotu. */
const podmiot = (t: string, A: Record<Rola, Formy>) => Object.values(A).map((f) => f.M).filter((m) => t.startsWith(m)).sort((a, b) => b.length - a.length)[0];
function wybierzFrag(c: Ctx, pula: Frag[], poprzedni?: string): { f: Frag; t: string } {
  const pam = c.w.pamiec;
  const wolne = pam ? pula.filter((f) => !pam.includes(f.id)) : pula;
  let f = c.L.wez(wolne.length ? wolne : pula), t = f.t(c);
  const pp = poprzedni ? podmiot(poprzedni, c.A) : undefined;
  const zly = (x: string) => { const p = podmiot(x, c.A); return !!poprzedni && ((!!pp && x.startsWith(pp)) || (!!p && poprzedni.includes(p))); };
  for (let i = 0; i < 6 && zly(t); i++) { f = c.L.wez(pula); t = f.t(c); }
  if (pam) { pam.push(f.id); if (pam.length > 24) pam.shift(); }
  return { f, t };
}

/** Gdy brak konkretnego zawodnika — opis roli w trzech przypadkach. */
const ROLA_DOM: Record<Rola, Formy> = {
  bramkarz: { M: "bramkarz", D: "bramkarza", N: "bramkarzem" }, obronca: { M: "obrońca", D: "obrońcy", N: "obrońcą", B: "obrońcę" },
  boczny: { M: "boczny obrońca", D: "bocznego obrońcy", N: "bocznym obrońcą" }, pomocnik: { M: "pomocnik", D: "pomocnika", N: "pomocnikiem" },
  skrzydlowy: { M: "skrzydłowy", D: "skrzydłowego", N: "skrzydłowym" }, napastnik: { M: "napastnik", D: "napastnika", N: "napastnikiem" },
  strzelec: { M: "napastnik", D: "napastnika", N: "napastnikiem" }, asystent: { M: "partner", D: "partnera", N: "partnerem" },
  rywal: { M: "obrońca rywali", D: "obrońcy rywali", N: "obrońcą rywali", B: "obrońcę rywali" }, rywalBramkarz: { M: "bramkarz rywali", D: "bramkarza rywali", N: "bramkarzem rywali" },
};

/** Wymyśla budowę akcji prowadzącej do sytuacji (strzału/gola). Deterministyczne z losownika. */
export function budujAkcje(w: WejscieAkcji): OpisAkcji {
  const L = w.L;
  const wg = wagi(w);
  const rodzaje = Object.keys(wg) as Budowa[];
  const budowa = w.budowa ?? L.wazone(rodzaje, (b) => wg[b]);
  const strefa: Strefa = L.wazone(["lewa", "prawa", "srodek"] as Strefa[], (s) => (s === "srodek" ? (budowa === "skrzydlo" || budowa === "wyrzutAutu" ? 0 : 1.2) : 1));
  const A = {} as Record<Rola, Formy>;
  for (const r of Object.keys(ROLA_DOM) as Rola[]) { const z = w.aktorzy[r]; A[r] = z ? formy(z) : ROLA_DOM[r]; }
  // zastępstwa — brak skrzydłowego? wtedy pomocnik; brak asystenta — pomocnik
  if (!w.aktorzy.skrzydlowy) A.skrzydlowy = A.pomocnik;
  if (!w.aktorzy.boczny) A.boczny = A.obronca;
  if (!w.aktorzy.asystent) A.asystent = A.pomocnik;
  const c: Ctx = { A, L, strefa, w };
  const cz: string[] = [];
  cz.push(wybierzFrag(c, POCZATEK[budowa]).t);
  const nawierz = NAWIERZCHNIA[w.boisko ?? profilSzczebla(w.poziom).boisko];
  if (nawierz && L.szansa(0.12)) cz.push(L.wez(nawierz));
  else if (budowa !== "prostopadla" && budowa !== "klepka" && budowa !== "wyrzutAutu" && L.szansa(0.4)) cz.push(wybierzFrag(c, SRODEK, cz[cz.length - 1]).t);
  if (!(budowa === "prostopadla" && w.finisz === "samnasam" && L.szansa(0.3)) && !(budowa === "klepka")) cz.push(wybierzFrag(c, OSTATNIE[w.finisz], cz[cz.length - 1]).t);
  // budowa ciała (engine/budowa.ts): „wieża” wygrywa główkę, mały technik zaskakuje wyskokiem — z umiarem
  { const wz = w.finisz === "glowka" ? w.aktorzy.strzelec?.wzrost : undefined;
    if (wz && (wz >= 189 || wz <= 173) && L.szansa(0.3)) cz.push(wz >= 189 ? `${A.strzelec.M} (${wz} cm) wygrywa główkę z obrońcą` : `${A.strzelec.M}, choć ma ${wz} cm, wyskakuje najwyżej w polu karnym`); }
  // złożenie zdania: różne łączniki (bez powtórzenia tego samego łącznika)
  let tekst = cz[0]; const uzyte: string[] = [];
  for (let i = 1; i < cz.length; i++) { const l = L.wez([", ", " — ", ", a potem ", "; ", ", a "].filter((x) => !uzyte.includes(x) && !(x.startsWith(", a") && (cz[i].includes(", a ") || uzyte.some((u) => u.startsWith(", a")))))); uzyte.push(l); tekst += l + cz[i]; }
  tekst = tekst.replace(/\s+/g, " ").replace(/!,/g, "!").trim();
  tekst = tekst[0].toUpperCase() + tekst.slice(1) + (/[.!?]$/.test(tekst) ? "" : ".");
  // nie powtarzaj tego samego nazwiska trzy razy pod rząd („X – X – X”) — gdy brak aktorów, podmiany ról już tego pilnują
  return { budowa, strefa, tekst, tor: tor(budowa, strefa, L) };
}

/** Dobór aktorów akcji z listy zawodników na boisku (bez Math.random — deterministycznie). */
export function aktorzyZDruzyny(zs: Zawodnik[], L: Los, staly: Partial<Aktorzy> = {}): Aktorzy {
  const wyklucz = new Set([staly.strzelec?.id, staly.asystent?.id].filter(Boolean) as string[]);
  const wez = (f: (z: Zawodnik) => boolean, w: (z: Zawodnik) => number = () => 1) => { const p = zs.filter((z) => f(z) && !wyklucz.has(z.id)); return p.length ? L.wazone(p, w) : undefined; };
  const bramkarz = zs.find((z) => z.poz === "BR");
  const obronca = wez((z) => z.poz === "OBR" && /SO|S/.test(z.pozS ?? "SO"), (z) => 1 + um(z, "podK") / 50) ?? wez((z) => z.poz === "OBR");
  const boczny = wez((z) => ["LO", "PO", "LWA", "PWA"].includes(z.pozS ?? "")) ?? obronca;
  const pomocnik = wez((z) => z.poz === "POM" && !["LP", "PP"].includes(z.pozS ?? ""), (z) => 1 + um(z, "wizja") / 40) ?? wez((z) => z.poz === "POM");
  const skrzydlowy = wez((z) => ["LP", "PP", "LS", "PS"].includes(z.pozS ?? ""), (z) => 1 + um(z, "szyb") / 40) ?? pomocnik;
  const napastnik = wez((z) => z.poz === "NAP") ?? staly.strzelec;
  return { bramkarz, obronca, boczny, pomocnik, skrzydlowy, napastnik, ...staly };
}

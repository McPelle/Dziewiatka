// Generator starzenia — twarz i włosy: deterministycznie z DNA (geny starzenia) i wieku w dniu gry.
// Wynik zasila twarzParametry.ts (portrety 2D/3D, modele w scenach 3D: mecz, ławka, szatnia, konferencje, prezentacja,
// zdjęcie drużyny, ceremonie) — jedno źródło prawdy, więc ta sama osoba starzeje się spójnie na każdym ekranie.
// Wszystkie wielkości są monotoniczne względem wieku (siwizna, łysienie, zmarszczki, opadanie) i ciągłe (bez skoków).
import { genyStarzenia, wersjaGenow, type GenyStarzenia, type KontekstGenow } from "./geny";

export interface KontekstStarzenia extends KontekstGenow {
  /** karnacja 0 (jasna) … 1 (bardzo ciemna) — melanina chroni przed fotostarzeniem */ ciemna?: number;
  /** rola: piłkarze, trenerzy, sędziowie i kibice więcej na słońcu niż prezesi i dziennikarze */ rola?: string;
  /** intensywność mimiki 0.5..1.3 (profil DNA) — mocniej gestykulujący mają głębsze bruzdy czoła */ mimika?: number;
  /** 2.0.0: skumulowany stres zawodowy 0..1 (historia.ts: zwolnienia, serie porażek) — wcześniejsze siwienie, starsza skóra */ stres?: number;
}

export interface ZmarszczkiRegiony { czolo: number; kurze: number; bruzdy: number; lwia: number; usta: number; szyja: number }

export interface StarzenieTwarzy {
  wiek: number;
  geny: GenyStarzenia;
  /** „wiek skóry” (palenie, słońce, karnacja, geny) */ wiekSkory: number;
  /** dojrzałość rysów 0 (dziecko) … 1 (dorosły) */ dojrzalosc: number;
  /** siwizna widoczna (po farbowaniu) 0..1 — skronie najpierw (shader) */ siwizna: number;
  siwiznaZarostu: number; siwiznaBrwi: number;
  /** stopień w skali Hamiltona–Norwooda 1..7 (ciągły) */ norwood: number;
  zakola: number; linia: number; lysina: number; gestosc: number;
  /** zdolność do zarostu 0 (brak) … 1 (pełna broda) */ zarost: number;
  zmarszczki: ZmarszczkiRegiony;
  /** zgodne ze starym polem ParametryTwarzy.zmarszczki 0..1.4 */ zmarszczkiOgolne: number;
  wory: number; plamy: number; opadanie: number; ustaCienkie: number; nosUszy: number;
  skora: { desaturacja: number; zolkniecie: number; rumien: number };
  /** przybieranie na wadze z wiekiem (geny „tycie”, koniec kariery, rola) 0..1 — pełniejsze policzki, podbródek, szyja */ tusza: number;
  /** przyrosty wag morfów głowy (MakeHuman) związane z wiekiem */ morfy: Record<string, number>;
  /** 2.0.0: okulary poza boiskiem z genu wzroku: 0 brak, 1 do czytania, 2 korekcyjne */ okulary: 0 | 1 | 2;
  /** 2.0.0: wzór siwienia (gen): 0 skronie, 1 pasmo, 2 sól i pieprz */ wzorSiwienia: 0 | 1 | 2;
  /** 2.0.0: utrata jędrności skóry 0..1 (opadanie konturu żuchwy, szyja) */ jedrnosc: number;
}

const klamra = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const ss = (a: number, b: number, x: number) => { const t = klamra((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const AKTYWNI = new Set(["zawodnik", "bramkarz", "junior", "sedzia"]);
const BIURO = new Set(["prezes", "dziennikarz", "inna", "kibic"]);
const SLONECZNE = new Set(["zawodnik", "bramkarz", "junior", "trener", "sedzia", "kibic", "steward", "policjant", "robotnik"]);

/** Stopień Norwooda w danym wieku (mężczyźni; kobiety = 1). Monotoniczny. */
export function norwoodWWieku(g: GenyStarzenia, wiek: number, plec: "M" | "K" = "M"): number {
  if (plec === "K") return 1;
  const dojrzala = 1 + 0.55 * ss(16, 28, wiek) * (g.norwoodMaks > 1.3 ? 1 : 0.6); // „dojrzała linia włosów” — u prawie wszystkich
  const t = klamra((wiek - g.startLysienia) / g.czasLysienia, 0, 1);
  return Math.max(dojrzala, 1 + (g.norwoodMaks - 1) * (1 - Math.pow(1 - t, 1.6))); // najszybciej na początku (20.–30. r.ż.)
}

/** Siwizna włosów na głowie (przed farbowaniem) w danym wieku. */
function siwiznaSurowa(g: GenyStarzenia, wiek: number, przes = 0, tempo = 1, maks = g.siwMaks): number {
  const t = klamra((wiek - g.startSiwienia - przes) / (g.czasSiwienia * tempo), 0, 1);
  return maks * Math.pow(t, 1.3);
}

/** Linia włosów z (ciągłego) stopnia Norwooda: zakola (II–III), cofnięcie czoła (IV–VII), łysina na czubku (III vertex…VII). */
export function wlosyZNorwooda(norwood: number, odCzubka: boolean): { zakola: number; linia: number; lysina: number } {
  return {
    zakola: klamra((norwood - 1.3) / 2.2, 0, 1),
    linia: klamra((norwood - 2.5) / 4.5, 0, 1) * 0.22,
    lysina: odCzubka ? klamra((norwood - 3) / 4, 0, 1) * 0.9 : klamra((norwood - 4.4) / 2.6, 0, 1) * 0.86,
  };
}

/** Wygląd wybrany przez gracza (zdjęcie, edytor): włosy bez starzenia z DNA (od0 = null) albo starzenie względne od punktu zerowego
 *  (od0 = profil w wieku wgrania zdjęcia): przyrost siwizny i łysienia tylko od tamtej chwili. Skóra starzeje się normalnie. */
export function starzenieOdWygladu(S: StarzenieTwarzy, od0: StarzenieTwarzy | null): StarzenieTwarzy {
  const d = (a: number, b: number | undefined) => (b == null ? 0 : Math.max(0, a - b));
  const norwood = od0 ? 1 + d(S.norwood, od0.norwood) : 1;
  return { ...S, siwizna: d(S.siwizna, od0?.siwizna), siwiznaZarostu: d(S.siwiznaZarostu, od0?.siwiznaZarostu), siwiznaBrwi: d(S.siwiznaBrwi, od0?.siwiznaBrwi),
    norwood, ...wlosyZNorwooda(norwood, S.geny.odCzubka), gestosc: od0 ? Math.min(1, 1 - d(od0.gestosc, S.gestosc)) : 1 };
}

const pamiec = new Map<string, StarzenieTwarzy>();

/** Pełny profil starzenia twarzy osoby w danym wieku (wiek może być ułamkowy — wynik ciągły). Pamięć podręczna per osoba i wiek. */
export function starzenieTwarzy(dna: number, wiek: number, k: KontekstStarzenia = {}): StarzenieTwarzy {
  const stres = klamra(k.stres ?? 0, 0, 1);
  const klucz = `${dna >>> 0}|${wiek}|${k.plec ?? ""}|${k.pochodzenie ?? ""}|${(k.ciemna ?? 0).toFixed(2)}|${k.rola ?? ""}|${(k.mimika ?? 1).toFixed(2)}|${stres.toFixed(2)}|${wersjaGenow()}`;
  const z = pamiec.get(klucz); if (z) return z;
  const g = genyStarzenia(dna, k);
  const K = k.plec === "K";
  const ciemna = klamra(k.ciemna ?? (k.pochodzenie === "afryka" ? 0.85 : 0), 0, 1);
  const slonce = klamra(g.slonce + (SLONECZNE.has(k.rola ?? "") ? 0.2 : -0.1), 0, 1);
  // wiek skóry: palenie (+do ~9 lat), słońce (±4), melanina (−do 8), Azja (−3), geny zmarszczek (rozciągają skalę)
  const pal = g.palenie * klamra((wiek - 22) / 20, 0, 1) * 9;
  const sl = (slonce - 0.4) * klamra((wiek - 25) / 25, 0, 1) * 7;
  const mel = ciemna * klamra((wiek - 25) / 20, 0, 1) * 8 + (k.pochodzenie === "azja" ? klamra((wiek - 25) / 20, 0, 1) * 3 : 0);
  // 2.0.0: stres (praca pod presją) postarza skórę do ~4 lat; czynny sportowiec starzeje się nieco wolniej (sen, dieta, ruch) — do −1,5 roku
  const st = stres * g.stres;
  const sport = AKTYWNI.has(k.rola ?? "") ? ss(24, 34, wiek) * 1.5 : 0;
  const ws0 = wiek + pal + sl - mel + st * 4 * klamra((wiek - 25) / 15, 0, 1) - sport; // ciągłe i rosnące
  const wiekSkory = ws0 <= 25 ? ws0 : 25 + (ws0 - 25) * g.zmarszczki;
  const dojrzalosc = ss(11 + g.dojrzewanie, 23 + g.dojrzewanie, wiek);
  // ——— włosy ———
  const przesStres = -st * 5; // stres: siwienie zaczyna się wcześniej (do ~5 lat)
  const surowa = siwiznaSurowa(g, wiek, przesStres);
  const farba = g.farbuje ? 0.12 + 0.88 * ss(g.koniecFarbowania - 5, g.koniecFarbowania + 5, wiek) : 1;
  const siwizna = surowa * farba;
  const siwiznaZarostu = K ? 0 : siwiznaSurowa(g, wiek, -g.brodaWczesniej + przesStres, 0.85, Math.min(1, g.siwMaks + 0.08));
  const siwiznaBrwi = siwiznaSurowa(g, wiek, g.brwiPozniej, 1.3, 0.75) * (g.farbuje ? 0.6 + 0.4 * farba : 1);
  const norwood = norwoodWWieku(g, wiek, K ? "K" : "M");
  const { zakola, linia, lysina } = wlosyZNorwooda(norwood, g.odCzubka);
  const gestosc = klamra(1 - klamra((norwood - 2) / 5, 0, 1) * 0.3 - g.przerzedzenie * ss(35, 78, wiek) * (K ? 0.7 : 0.5), 0.4, 1);
  const zarost = K ? 0 : ss(g.startZarostu - 1.5, g.startZarostu + 5, wiek);
  // ——— skóra ———
  const mim = klamra(k.mimika ?? 1, 0.5, 1.4);
  const zm: ZmarszczkiRegiony = {
    czolo: ss(24, 62, wiekSkory) * (0.7 + 0.3 * mim),
    kurze: ss(28, 64, wiekSkory) * (0.75 + 0.25 * slonce),
    bruzdy: ss(22, 68, wiekSkory),
    lwia: ss(32, 70, wiekSkory) * (0.6 + 0.4 * mim),
    usta: ss(45, 80, wiekSkory) * (0.4 + g.palenie * 1.2) * (K ? 1.1 : 0.8),
    szyja: ss(42, 78, wiek),
  };
  const zmarszczkiOgolne = klamra((zm.czolo * 0.3 + zm.kurze * 0.3 + zm.bruzdy * 0.25 + zm.szyja * 0.15) * 1.35, 0, 1.4);
  const opadanie = ss(38, 84, wiek) * g.opadanie;
  const wory = klamra(ss(28, 74, wiekSkory) * (0.55 + 0.35 * g.opadanie), 0, 1);
  const plamy = ss(45, 80, wiekSkory) * (0.35 + 0.65 * slonce) * (1 - ciemna * 0.75);
  const ustaCienkie = ss(35, 82, wiekSkory) * 0.85;
  const nosUszy = ss(30, 88, wiek);
  const skora = { desaturacja: ss(55, 88, wiek) * 0.14, zolkniecie: g.palenie * ss(30, 62, wiek) * 0.6, rumien: (1 - ciemna) * ss(40, 72, wiekSkory) * 0.3 };
  // ——— tusza z wiekiem ———
  // byli piłkarze i ludzie „zza biurka” przybierają po 30.–35. r.ż. (mniej ruchu, ta sama dieta), czynni sportowcy prawie wcale;
  // po ok. 72 r.ż. masa zwykle spada (sarkopenia). Ten sam gen co przyrost BMI ciała (cialo.ts), więc twarz i sylwetka są zgodne.
  const sportowa = AKTYWNI.has(k.rola ?? "");
  const tusza = klamra(g.tycie * (sportowa ? ss(30, 40, wiek) * 0.22 : ss(26, 58, wiek) * (BIURO.has(k.rola ?? "") ? 1.1 : 0.85)) * (K ? 0.65 : 1)
    * (1 - ss(72, 88, wiek) * 0.35), 0, 1);
  // ——— morfy (przyrosty) ———
  const dz = 1 - dojrzalosc;
  const wB = 0.55 * wiek + 0.45 * wiekSkory;
  const morfy: Record<string, number> = {
    stary: klamra((wB - 30) / 42, 0, 1) * 0.95,
    mlody: dz * 0.7,
    szczeka: -dz * 0.3, broda_wysun: -dz * 0.18, nos_dl: -dz * 0.22 + nosUszy * 0.2, nos_garb: -dz * 0.15,
    pol_zapad: opadanie * 0.3, e_smutek: opadanie * 0.13, oczy_powieka: opadanie * 0.3, brwi_wys: -opadanie * 0.12,
    usta_gorna: -ustaCienkie * 0.42, usta_dolna: -ustaCienkie * 0.3,
    uszy_wiel: nosUszy * 0.28, nos_czubek: -nosUszy * 0.16,
    oczy_wory: wory * 0.5,
    tusza: tusza * 0.38, waga: tusza * 0.22, policzki: tusza * 0.18, szyja: tusza * 0.3, broda_szer: tusza * 0.08, kosci_pol: -dz * 0.15 - tusza * 0.1,
  };
  // ——— 2.0.0: wzrok, jędrność ———
  const okulary: 0 | 1 | 2 = g.okularyOd > 0 && wiek >= g.okularyOd ? g.okularyTyp : 0;
  const jedrnosc = ss(40, 85, wiekSkory) * (0.7 + 0.3 * g.opadanie);
  morfy.szczeka -= jedrnosc * 0.12; morfy.broda_szer += jedrnosc * 0.05;
  const w: StarzenieTwarzy = { wiek, geny: g, wiekSkory, dojrzalosc, siwizna, siwiznaZarostu, siwiznaBrwi, norwood, zakola, linia, lysina, gestosc, zarost,
    zmarszczki: zm, zmarszczkiOgolne, wory, plamy, opadanie, ustaCienkie, nosUszy, skora, tusza, morfy, okulary, wzorSiwienia: g.wzorSiwienia, jedrnosc };
  if (pamiec.size > 4000) pamiec.clear();
  pamiec.set(klucz, w);
  return w;
}

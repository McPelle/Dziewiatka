// BANDY W TRANSMISJI (czysta logika) — co widać na bandach wzdłuż linii z kamery głównej, wg szczebla, obiektu i rozgrywek:
//   • rodzaj nośnika: LED (Ekstraklasa, 1. i 2. Liga; 3. Liga na większych obiektach albo z telebimem/LED; niżej tylko z LED
//     w obiektach klubu), bandy statyczne (3./4. Liga, V liga), banery z plandeki na barierce/płocie (okręgówka — kilka do
//     kilkunastu, klasa A — kilka, klasa B — 1–3, klasa C — najwyżej jeden, i to tylko od sponsora z umową); decyduje
//     SZCZEBEL ligi (szczebelLigi), nie numer poziomu — w części województw poziomy się przesuwają,
//   • treść: WYŁĄCZNIE aktywne umowy sponsorów klubu (planReklamStadionu → generatorReklamStroju); brak sponsora → plansze
//     własne klubu (karnety, sklep kibica, akademia) i ligi; na niższych szczeblach klasyczne „Tu może być Twoja reklama”,
//   • stadion „czysty” (UEFA od fazy ligowej, STS PP od 1/4, Superpuchar, mecze kadr): tylko plansze rozgrywek w ich barwach
//     (oprawaRozgrywek) i apele fair play — zero reklam klubu,
//   • część rotacji LED należy do ligi (Ekstraklasa S.A./PZPN: czas LED i tablica centralna — generatorReklamStroju.ledLigi).
// Na bandach nie piszemy nazw sponsorów tytularnych rozgrywek (prawdziwe firmy) — sama nazwa rozgrywek.
// Plansze (nie-marki) kodujemy w napisie `¤P|tło|akcent|TEKST|podpis` — rysuje je zasoby/planszeBand.ts (canvas, bez logo).
import type { Klub, StanGry } from "../types";
import type { MeczOpis } from "../generatorNaszywek/typy";
import { rozgrywkiMeczu } from "../generatorNaszywek/rozgrywki";
import { szczebelLigi, NAZWA_SZCZEBLA, type Szczebel } from "../obsadaSedziowska";
import { tozsamoscLigi, tozsamoscPucharuPolski, tozsamoscSuperpucharu, tozsamoscUefa, type TozsamoscRozgrywek } from "../realizmMeczu/oprawaRozgrywek";
import { tozsamoscReprezentacji } from "../realizmMeczu/oprawaRozgrywek/reprezentacje";
import { planReklamStadionu, type RodzajBand } from "./index";
import { barwyKlubu } from "../../data/barwy";
import { nazwaWyswietlana } from "../../data/aliasyNazwKlubow"; // napis na bandzie: nazwa wyświetlana (plan band nie trafia do zapisu)
import { umowyKlubu } from "../generatorReklamStroju/sponsorzyKlubu";

export interface PlanszaBandy { tekst: string; pod?: string; tlo: string; akcent: string; rodzaj: "klub" | "liga" | "rozgrywki" | "apel" | "wolne" }
export interface PlanBandTV {
  rodzaj: RodzajBand;
  /** LED animowane (rotacja) — szczebel centralny / obiekt z systemem LED */ led: boolean;
  /** kolejność na bandach / w rotacji LED: marki z umów (napis) albo zakodowane plansze */ lista: string[];
  /** ile marek z aktywnych umów klubu */ sponsorow: number;
  /** banery na barierce (niższe ligi): limit sztuk */ maxBanerow: number;
  czysty: boolean;
  szczebel: Szczebel;
  /** opis do UI/testera (bez źródeł) */ opis: string;
}

export const PREFIKS_PLANSZY = "¤P|";
export const kodujPlansze = (p: PlanszaBandy): string => `${PREFIKS_PLANSZY}${p.tlo}|${p.akcent}|${p.tekst.replace(/\|/g, "/")}|${(p.pod ?? "").replace(/\|/g, "/")}|${p.rodzaj}`;
export function odkodujPlansze(t: string): PlanszaBandy | null {
  if (!t.startsWith(PREFIKS_PLANSZY)) return null;
  const [tlo, akcent, tekst, pod, rodzaj] = t.slice(PREFIKS_PLANSZY.length).split("|");
  return { tlo, akcent, tekst, pod: pod || undefined, rodzaj: (rodzaj as PlanszaBandy["rodzaj"]) || "klub" };
}

const CENTR: Szczebel[] = ["ekstraklasa", "1liga", "2liga", "3liga"];
/** Nazwa rozgrywek na bandę — bez sponsora tytularnego (prawdziwej firmy). */
function nazwaNaBande(t: TozsamoscRozgrywek, sz: Szczebel): string {
  if (t.rodzaj === "uefa") return t.nazwa.replace(/\s*UEFA$/, "").toUpperCase();
  if (t.rodzaj === "pucharPolski") return "PUCHAR POLSKI";
  if (t.rodzaj === "superpuchar") return "SUPERPUCHAR POLSKI";
  if (t.rodzaj === "reprezentacja") return t.krotka;
  return sz === "ekstraklasa" ? "EKSTRAKLASA" : sz === "1liga" ? "1. LIGA" : sz === "2liga" ? "2. LIGA" : sz === "3liga" ? "3. LIGA" : NAZWA_SZCZEBLA[sz].toUpperCase();
}

function tozsamoscRozgrywekMeczu(s: Pick<StanGry, "ligi" | "kluby" | "sezon">, klub: Klub, mecz: MeczOpis): TozsamoscRozgrywek | null {
  try {
    const r = rozgrywkiMeczu(s, mecz, klub.id);
    if (r.rodzaj === "uefa") return tozsamoscUefa(r.uefa ?? "LM", r.fazaUefa ?? "ligowa");
    if (r.rodzaj === "pucharPolski") return tozsamoscPucharuPolski(/fina[łl]/i.test(r.nazwa) && !/1\/|ćwierć|pół/i.test(r.nazwa) ? "final" : /pół|1\/2/i.test(r.nazwa) ? "1/2" : r.cwiercfinalPlus ? "1/4" : "1/16");
    if (r.rodzaj === "superpuchar") return tozsamoscSuperpucharu();
    if (r.rodzaj === "reprezentacja") return tozsamoscReprezentacji(r, null);
    return tozsamoscLigi(r.nazwaLigi ?? "", r.poziom);
  } catch { return null; }
}

/** Rodzaj band wg szczebla i obiektu (realia polskich stadionów). */
export function rodzajBandSzczebla(sz: Szczebel, klub: Pick<Klub, "pojemnosc" | "obiekty">): RodzajBand {
  const led = (klub.obiekty?.telebim ?? 0) > 0;
  if (sz === "ekstraklasa" || sz === "1liga" || sz === "2liga") return "LED";
  if (sz === "3liga") return led || klub.pojemnosc >= 4000 ? "LED" : "statyczne";
  if (sz === "4liga" || sz === "5liga") return led ? "LED" : "statyczne";
  // okręgówka: boiska gminne/OSiR z barierką lub płotem — kilka banerów z plandeki od lokalnych firm, nie pełny pierścień band
  // (łatka 1.5); obiekt z telebimem/LED zostaje przy LED
  if (sz === "okregowa") return led ? "LED" : "banery";
  return "banery";
}

/** Plan band widocznych w transmisji meczu na stadionie `klub` (mecz null = ligowy). */
export function planBandTV(s: (Pick<StanGry, "ligi" | "kluby" | "sezon" | "mojKlub"> & { sponsorzy?: StanGry["sponsorzy"] }) | null, klub: Klub, mecz: MeczOpis = null): PlanBandTV {
  const nazwaL = s?.ligi?.find((l) => l.kluby?.includes(klub.id))?.nazwa ?? s?.ligi?.[klub.poziom - 1]?.nazwa ?? "";
  const sz = szczebelLigi(nazwaL, klub.poziom);
  const plan = planReklamStadionu(s, klub, mecz);
  const toz = s && s.kluby?.[klub.id] ? tozsamoscRozgrywekMeczu(s, klub, mecz) : null;
  const ligi = s && s.kluby?.[klub.id] ? tozsamoscRozgrywekMeczu(s, klub, null) : null;
  const sezon = s?.sezon ?? 2026, skrot = (klub.skrot || klub.nazwa.slice(0, 3)).toUpperCase();
  const pal = (t: TozsamoscRozgrywek | null) => ({ tlo: t?.paleta.tlo ?? "#16233a", akcent: t?.paleta.akcent ?? "#f2c230" });
  const czysty = !!plan.czysty;
  if (czysty) {
    // stadion organizatora: rozgrywki w ich barwach na wszystkich bandach (LED tam, gdzie obiekt pozwala — puchary grane są
    // na stadionach z oświetleniem i LED; niżej plansze drukowane), apele fair play
    const p = pal(toz), nazwa = toz ? nazwaNaBande(toz, sz) : "MECZ RANGI CENTRALNEJ";
    const znak = toz?.znak && toz.znak !== nazwa ? toz.znak : toz?.rodzaj === "reprezentacja" ? "MECZ REPREZENTACJI" : undefined;
    const lista = [
      kodujPlansze({ tekst: nazwa, pod: znak, ...p, rodzaj: "rozgrywki" }),
      kodujPlansze({ tekst: "FAIR PLAY", pod: nazwa, tlo: p.akcent, akcent: p.tlo, rodzaj: "apel" }),
      kodujPlansze({ tekst: nazwa, ...p, rodzaj: "rozgrywki" }),
      kodujPlansze({ tekst: "SZACUNEK DLA RYWALA", pod: "RESPEKTUJ DECYZJE SĘDZIEGO", ...p, rodzaj: "apel" }),
      kodujPlansze({ tekst: nazwa, pod: znak, ...p, rodzaj: "rozgrywki" }),
      kodujPlansze({ tekst: "PIŁKA DLA WSZYSTKICH", pod: nazwa, tlo: p.akcent, akcent: p.tlo, rodzaj: "apel" }),
    ];
    // UEFA: obwodowy system LED wymagany w każdym meczu z „czystym stadionem” (Regulamin LM 2026/27 art. 74.01; LE 2026/27
    // art. 73.01 — README.md); brak własnego — dostarcza UEFA (LM art. 74.03), więc w grze zawsze LED
    const rodz = rodzajBandSzczebla(sz, klub), led = rodz === "LED" || sz === "4liga" && klub.pojemnosc >= 3000 || toz?.rodzaj === "uefa";
    return { rodzaj: led ? "LED" : rodz === "banery" ? "banery" : "statyczne", led, lista, sponsorow: 0, maxBanerow: rodz === "banery" ? 4 : 0, czysty, szczebel: sz, opis: `stadion „czysty”: ${plan.czysty}` };
  }
  const rodz = rodzajBandSzczebla(sz, klub), led = rodz === "LED";
  // marki: umowy z nośnikiem band + pozostałe aktywne umowy klubu (sponsor koszulki ma zwykle i bandę/baner na płocie)
  let umowy: string[] = []; try { umowy = umowyKlubu(s, klub).map((u) => u.nazwa); } catch { umowy = []; }
  const marki = [...new Set([...plan.bandy.lista, ...umowy])].slice(0, led ? 6 : 10);
  const pk = (klub as Klub & { barwyWlasne?: [string, string] }).barwyWlasne ?? barwyKlubu(klub.nazwa);
  const kl = { tlo: pk[0] ?? "#1d2a44", akcent: pk[1] ?? "#ffffff" };
  const pl = pal(ligi);
  const wlasne: string[] = [
    kodujPlansze({ tekst: `KARNETY ${sezon}/${String((sezon + 1) % 100).padStart(2, "0")}`, pod: nazwaWyswietlana(klub.nazwa).toUpperCase(), ...kl, rodzaj: "klub" }),
    kodujPlansze({ tekst: CENTR.includes(sz) ? "SKLEP KIBICA" : "ZAPRASZAMY NA MECZE", pod: skrot, tlo: kl.akcent, akcent: kl.tlo, rodzaj: "klub" }),
    kodujPlansze({ tekst: CENTR.includes(sz) ? "AKADEMIA" : "NABÓR DO DRUŻYN MŁODZIEŻOWYCH", pod: CENTR.includes(sz) ? nazwaWyswietlana(klub.nazwa).toUpperCase() : klub.miasto?.toUpperCase(), ...kl, rodzaj: "klub" }),
  ];
  const liga = kodujPlansze({ tekst: ligi ? nazwaNaBande(ligi, sz) : NAZWA_SZCZEBLA[sz].toUpperCase(), pod: ligi?.znak, ...pl, rodzaj: "liga" });
  const wolne = kodujPlansze({ tekst: "TU MOŻE BYĆ TWOJA REKLAMA", pod: `${skrot} · SEKRETARIAT KLUBU`, tlo: "#f4f2ea", akcent: "#1b1f24", rodzaj: "wolne" });
  let lista: string[];
  if (led) {
    // rotacja LED (≤ 8 plansz — pas 512 px na planszę mieści się w 4096 px tekstury telefonu): marki, co 3. slot liga
    lista = []; const m = [...marki]; let i = 0;
    while (lista.length < 8 && (m.length || lista.length < 4)) { if (i % 3 === 2 && !lista.includes(liga)) lista.push(liga); else if (m.length) lista.push(m.shift()!); else lista.push(wlasne[lista.length % wlasne.length]); i++; }
    if (!lista.includes(liga) && plan.ledLigi) lista[Math.min(lista.length - 1, 2)] = liga;
  } else if (rodz === "statyczne") {
    // drukowane bandy: każda marka z umowy osobno, puste miejsca — plansze klubu i „Twoja reklama” (szczebel regionalny)
    lista = [...marki, ...wlasne.slice(0, marki.length ? 1 : 3), ...(CENTR.includes(sz) ? [liga] : [wolne])];
  } else {
    // plandeki na barierce: okręgówka do 8, klasa A kilka, B 1–3, C najwyżej jedna (tylko sponsor z umową)
    const max = sz === "okregowa" ? 8 : sz === "A" ? 6 : sz === "B" ? 3 : 1;
    lista = sz === "C" ? marki.slice(0, 1) : [...marki.slice(0, max), ...(marki.length < max ? (sz === "okregowa" ? [wlasne[1], wlasne[2], wolne] : [wlasne[1], wolne].slice(0, sz === "B" ? 1 : 2)) : [])].slice(0, max);
    return { rodzaj: rodz, led: false, lista, sponsorow: Math.min(marki.length, max), maxBanerow: max, czysty, szczebel: sz, opis: `${NAZWA_SZCZEBLA[sz]}: banery z plandeki na barierce (${lista.length})` };
  }
  return { rodzaj: rodz, led, lista, sponsorow: marki.length, maxBanerow: 0, czysty, szczebel: sz, opis: `${NAZWA_SZCZEBLA[sz]}: ${led ? "bandy LED z rotacją" : "bandy drukowane"} (${marki.length} marek z umów)` };
}

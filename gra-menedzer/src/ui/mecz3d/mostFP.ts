// Most silnik hali / plaży ↔ nowy mecz 3D (ten sam rdzeń i scena co 11 × 11 — jeden pipeline). Źródłem minut jest silnik sesji 3
// (engine/futsalPlaza/minutaFP: sekwencja zagrań, przyrost strzałów / fauli / goli, czerwone kartki, faule akumulowane, okres),
// tu tylko zamiana na wejście odgrywacza. Kształt minuty opisany strukturalnie (bez importu modułów sesji 3 — źródło podaje
// wywołujący: scena hali albo laboratorium), więc wynik meczu 3D = wynik ligi hali (JEDEN ORGANIZM).
// Osłabienie po czerwonej kartce (Przepisy Gry w Futsal FIFA 2025/26, Przepis 3): zawodnik rezerwowy może wejść po 2 pełnych
// minutach gry albo wcześniej, gdy drużyna w przewadze strzeli gola. Plaża: to samo (MODEL — rozstrzyga sesja 3 / przepisy plaży).
import type { PunktAkcji } from "../../engine/meczNaZywo";
import type { PozycjaSzczegolowa } from "../../engine/types";
import type { ProfilCiala } from "./rdzen/ciala";
import { systemHaliAuto } from "../../engine/aiZawodnika3d/hala";
import { Odgrywacz, type OpcjeOdgrywacza, type SkladOdgrywacza, type WejscieMinuty } from "./rdzen/odgrywacz";

/** Minuta silnika hali / plaży — kształt zgodny z MinutaFP sesji 3 (engine/futsalPlaza/minutaFP). */
export interface MinutaFPWejscie {
  sek: readonly PunktAkcji[];
  delta: { strz: [number, number]; faule: [number, number]; gole: [number, number] };
  kartki: readonly { kto: 0 | 1; typ: "czerwona"; id: string }[];
  fauleAkum: [number, number];
  okres: number;
  /** 2.2.0: drużyna gra lotnym bramkarzem w tej minucie (futsal — engine/futsalPlaza/asystentFP.lotnyAuto) */ lotny?: readonly [boolean, boolean];
  /** 2.1.27 (sesja 3, nagrania MŚ): technika strzału gola tej minuty z relacji (strzelec → przewrotka / wolej) — tylko obraz (klip studia) */
  technika?: Readonly<Record<string, "przewrotka" | "wolej">>;
}

/** Źródło meczu hali / plaży: składy z protokołu (bramkarz pierwszy) i minuty silnika. */
export interface ZrodloFP {
  /** klucz meczu (ziarno odgrywacza) — np. `${liga}|${kolejka}|${a}|${b}` */ klucz: string;
  dyscyplina: "futsal" | "plaza";
  /** długość meczu w minutach (futsal 40, plaża 36) */ dlugosc: number;
  /** 5 na boisku każdej drużyny (bramkarz pierwszy) */ sklady: [string[], string[]];
  /** rezerwowi (wejście po czerwonej kartce) — gdy brak, rezerwowy dostaje stały identyfikator z klucza */ lawka?: [string[], string[]];
  /** 2.2.0: rezerwowy z pola, który wchodzi jako lotny bramkarz drużyny; brak → drużyna gra swoim bramkarzem */ lotnyBramkarz?: (sd: 0 | 1) => string | undefined;
  /** profil ciała zawodnika (atrybuty hali); brak → profil przeciętny (MODEL) */ profil?: (id: string, sd: 0 | 1) => ProfilCiala | undefined;
  minuta: (min: number) => MinutaFPWejscie;
  /** 2.2.0: kto jest na boisku po zmianach minuty (ławka chowa grających) */ poZmianach?: (naBoisku: ReadonlySet<string>) => void;
  /** 2.1.24 (sesja 3, dopisane): AI zawodnika z zewnątrz dla odgrywacza hali (rdzeń: opcja `ai`) — np. ustawienie przy rzucie z 10 m
   *  (DFKSAF, Przepis 13) z engine/aiZawodnika3d/hala; brak = AI rdzenia jak dotąd */ ai?: import("./rdzen/hakAI").AiZewnetrzne;
  /** 2.2.0 (sesja 3, H25): AI zespołu sędziowskiego ze źródła (futsal: engine/aiSedziow3d/hala z obsadą meczu — gesty time-outu
   *  i odliczania 4 s); ma pierwszeństwo przed AI podanym przez scenę. Sędziowie tylko patrzą i sygnalizują — wynik bez zmian. */
  aiSedziow?: (m: import("../../engine/aiSedziow3d").MigawkaSedziow) => import("../../engine/aiSedziow3d").DecyzjeSedziow;
}

/** MODEL: ustawienie 1-2-1 (fixo, dwa skrzydła, pivot) — sloty rdzenia, z których liczy się ustawienie do rozpoczęcia. */
export const SLOTY_FP: readonly PozycjaSzczegolowa[] = ["BR", "SO", "LP", "PP", "NAP"];
/** MODEL: profil przeciętnego zawodnika hali, gdy źródło nie poda atrybutów. */
export const PROFIL_FP: ProfilCiala = { masa: 74, wzrost: 178, szyb: 60, przysp: 64, zwin: 66, sila: 55, rown: 62, wytrz: 66, skocz: 50 };
/** Przepis 3 futsalu: wejście rezerwowego po 2 pełnych minutach gry od czerwonej kartki. */
export const OSLABIENIE_MIN = 2;

export function skladyFP(z: ZrodloFP): SkladOdgrywacza[] {
  const out: SkladOdgrywacza[] = [];
  for (const sd of [0, 1] as const) z.sklady[sd].slice(0, 5).forEach((id, n) =>
    out.push({ id, sd, slot: SLOTY_FP[n], bramkarz: n === 0, profil: z.profil?.(id, sd) ?? PROFIL_FP }));
  return out;
}

/** Stan meczu hali po stronie mostu: kto na boisku, osłabienia po czerwonych, wynik (do zasady „gol drużyny w przewadze”). */
export class MeczFP3D {
  min = 0; okres = 1; gole: [number, number] = [0, 0]; fauleAkum: [number, number] = [0, 0];
  readonly naBoisku = new Set<string>();
  private oslabienia: { sd: 0 | 1; od: number; gD: number }[] = [];
  private rez: [number, number] = [0, 0];
  /** 2.2.0: lotny bramkarz na boisku (zawodnik z pola zamiast bramkarza; FIFA Futsal Laws 2025-26, Law 3 pkt 6 i Law 4) — null: zwykły bramkarz */ readonly lotni: [string | null, string | null] = [null, null];
  /** strona każdego zawodnika (skład i rezerwowi po osłabieniu) */ readonly strona = new Map<string, 0 | 1>();
  /** 2.1.27: technika strzału gola bieżącej minuty (z relacji silnika) */ technika: Readonly<Record<string, "przewrotka" | "wolej">> = {};
  constructor(readonly z: ZrodloFP) { for (const sd of [0, 1] as const) for (const id of z.sklady[sd].slice(0, 5)) { this.naBoisku.add(id); this.strona.set(id, sd); } }
  get koniec() { return this.min >= this.z.dlugosc; }

  /** Kolejna minuta: wejście odgrywacza (sekwencja z silnika, przyrosty, kartki, faule akumulowane, zmiany po osłabieniu). */
  nastepna(): WejscieMinuty {
    const min = this.min, w = this.z.minuta(min); this.min++; this.okres = w.okres; this.fauleAkum = [...w.fauleAkum]; this.technika = w.technika ?? {};
    const nowi: SkladOdgrywacza[] = [];
    // koniec osłabienia: 2 pełne minuty albo gol drużyny w przewadze (rywala osłabionej) od kartki
    for (const os of [...this.oslabienia]) {
      const golRywala = this.gole[1 - os.sd] > os.gD;
      if (min - os.od >= OSLABIENIE_MIN || golRywala) {
        this.oslabienia.splice(this.oslabienia.indexOf(os), 1);
        while (this.z.lawka?.[os.sd]?.[this.rez[os.sd]] && [this.lotni[os.sd], this.z.lotnyBramkarz?.(os.sd)].includes(this.z.lawka[os.sd][this.rez[os.sd]])) this.rez[os.sd]++; // zmiennik zarezerwowany na lotnego bramkarza
        const id = this.z.lawka?.[os.sd]?.[this.rez[os.sd]] ?? `${this.z.klucz}|rez|${os.sd}|${this.rez[os.sd]}`; this.rez[os.sd]++;
        this.naBoisku.add(id); nowi.push({ id, sd: os.sd, slot: "SO", bramkarz: false, profil: this.z.profil?.(id, os.sd) ?? PROFIL_FP });
      }
    }
    for (const k of w.kartki) if (this.naBoisku.delete(k.id)) this.oslabienia.push({ sd: k.kto, od: min + 1, gD: this.gole[1 - k.kto] + w.delta.gole[1 - k.kto] });
    // 2.2.0: lotny bramkarz — zmiana na początku minuty z flagą silnika, powrót bramkarza w pierwszej minucie bez niej (gol wyrównujący,
    // większa strata, koniec akcji). Tylko kto stoi na boisku: sekwencja, gole i statystyki minuty bez zmian. W osłabieniu — bez lotnego (MODEL).
    for (const sd of [0, 1] as const) { const br = this.z.sklady[sd][0], chce = this.z.dyscyplina === "futsal" && !!w.lotny?.[sd] && !this.oslabienia.some((o) => o.sd === sd), jest = this.lotni[sd];
      if (chce && !jest) { const id = this.z.lotnyBramkarz?.(sd); if (id && !this.naBoisku.has(id) && this.naBoisku.has(br)) { this.lotni[sd] = id; this.naBoisku.delete(br); this.naBoisku.add(id); nowi.push({ id, sd, slot: "BR", bramkarz: true, profil: this.z.profil?.(id, sd) ?? PROFIL_FP }); } }
      else if (!chce && jest) { this.lotni[sd] = null; this.naBoisku.delete(jest); this.naBoisku.add(br); nowi.push({ id: br, sd, slot: "BR", bramkarz: true, profil: this.z.profil?.(br, sd) ?? PROFIL_FP }); } }
    this.gole = [this.gole[0] + w.delta.gole[0], this.gole[1] + w.delta.gole[1]];
    for (const n of nowi) this.strona.set(n.id, n.sd);
    this.z.poZmianach?.(this.naBoisku);
    // silnik hali nie wie o osłabieniu: zagranie wykluczonego przejmuje kolega z boiska tej samej drużyny (deterministycznie)
    const sek = w.sek.map((p, i) => { if (!p.nosnik || this.naBoisku.has(p.nosnik)) return p; const sd = this.strona.get(p.nosnik); if (sd === undefined) return p;
      if (p.nosnik === this.z.sklady[sd][0] && this.lotni[sd]) return { ...p, nosnik: this.lotni[sd]! }; // zagranie bramkarza przejmuje lotny
      const pole = [...this.naBoisku].filter((id) => this.strona.get(id) === sd && id !== this.z.sklady[sd][0] && id !== this.lotni[sd]);
      return pole.length ? { ...p, nosnik: pole[(min + i) % pole.length] } : p; });
    return {
      sek, klucz: `${this.z.klucz}|${min}`, delta: w.delta,
      kartki: w.kartki.map((k) => ({ id: k.id, sd: k.kto === 0 ? "dom" as const : "gosc" as const, typ: k.typ })),
      naBoisku: new Set(this.naBoisku), nowi: nowi.length ? nowi : undefined, fauleAkum: w.fauleAkum,
    };
  }
  /** Zmiana stron (układ wyświetlania): futsal po 1. połowie, plaża po każdej tercji (MODEL: jak w transmisjach). */
  get flip(): 1 | -1 { return this.okres % 2 === 0 ? -1 : 1; }
}

/** Odgrywacz meczu hali / plaży: składy 5 × 5 ze źródła, ziarno z klucza meczu. Wymiary boiska i podłoże — z profilu dyscypliny
 *  (ustawDyscypline przed utworzeniem, jak w scenie). */
export function odgrywaczFP(z: ZrodloFP, o: Partial<OpcjeOdgrywacza> = {}) {
  return new Odgrywacz({ ...o, sklady: skladyFP(z), ziarno: o.ziarno ?? z.klucz, tryb: o.tryb ?? "skrot", dyscyplina: z.dyscyplina, ...(o.ai ?? z.ai ? { ai: o.ai ?? z.ai } : {}), ...(z.aiSedziow ? { aiSedziow: z.aiSedziow } : {}) });
}

/** Mecz hali / plaży dla sceny (MeczGrany3D, prop `hala`): źródło minut silnika sesji 3, nazwy drużyn, numery i nazwiska. */
export interface HalaSceny {
  zrodlo: ZrodloFP; nazwy: [string, string];
  /** 2.2.0: piłka rozgrywek hali / plaży (engine/pilki.pilkaFP) */ pilka?: import("../../engine/pilki").PilkaMeczu;
  /** 2.1.27 (sesja 3, nagrania MŚ): bramkarz po paradzie zostaje na piasku [s] (plaża — z profilu dyscypliny, MODEL); brak = jak 11 × 11 */ lezeniePoParadzie?: number;
  /** numer i nazwisko na koszulce (protokół sesji 3); brak → bez numeru */ zawodnik?: (id: string) => { numer?: number; nazwisko?: string } | undefined;
  /** kapitanowie z protokołu [dom, gość] (Przepis 4: opaska obowiązkowa); brak → pierwszy zawodnik z pola */ kapitanowie?: [string | undefined, string | undefined];
  /** 2.1.20 (sesja 3): nadruki kompletu drużyny (wspólny malarz 11 × 11 — wzorStroju.projektZOpcji/malujProjekt): sponsorzy na miejscach stroju
   *  (rozmiescUmowy), producent, herb (URI obrazka) */ projekt?: (sd: 0 | 1) => { sponsorzy?: import("../sponsorzyStroju").SponsorzyStroju; herb?: string | null; naszywki?: import("../three/wzorStroju").NaszywkiProjektu };
}

/** Stan meczu w kształcie pól MeczLive, których scena używa (strona gracza, połowa → zmiana stron, wynik, minuta, koniec).
 *  Każdy `start()` zaczyna mecz od nowa (nowy MeczFP3D) — budowa sceny od zera = ten sam przebieg z klucza. */
export function meczHali(h: HalaSceny) {
  const [a, b] = h.nazwy, z = h.zrodlo;
  // 2.1.19: system 5×5 przy starcie meczu wybiera asystent AUTO sesji 6 (systemHaliAuto: pivot → 3-1 / 1-2-1, bez pivota → 4-0;
  // FIFA Futsal Coaching Manual 11.3.1) — z profili zawodników z pola (bramkarz = pierwszy w składzie, jak skladyFP)
  const system = (sd: 0 | 1) => systemHaliAuto(z.dyscyplina, z.sklady[sd].slice(1, 5).map((id) => { const p = z.profil?.(id, sd) ?? PROFIL_FP; return { sila: p.sila, wzrost: p.wzrost }; }));
  const m = { dom: { klubId: `fp|${z.klucz}|0`, nazwa: a, naBoisku: [...z.sklady[0]], formacja: system(0), nastawienie: "zrownowazony" },
    gosc: { klubId: `fp|${z.klucz}|1`, nazwa: b, naBoisku: [...z.sklady[1]], formacja: system(1), nastawienie: "zrownowazony" },
    moja: "dom" as const, polowa: 1, min: 0, gd: 0, gg: 0, koniec: false, poziom: 1, zmianyLog: [] as unknown[], kartki: [] as unknown[], przepisy: [] as unknown[] };
  let M = new MeczFP3D(z);
  const sync = () => { m.min = M.min; m.polowa = M.flip === -1 ? 2 : 1; m.gd = M.gole[0]; m.gg = M.gole[1]; m.koniec = M.koniec;
    m.dom.naBoisku = [...M.naBoisku].filter((id) => M.strona.get(id) === 0); m.gosc.naBoisku = [...M.naBoisku].filter((id) => M.strona.get(id) === 1); };
  return {
    m, h, get stan() { return M; },
    start() { M = new MeczFP3D(z); sync(); },
    /** 2.1.27: technika strzału zawodnika `kto` w bieżącej minucie (gol z przewrotki / woleja wg relacji) — klip studia w scenie */
    technikaStrzalu: (kto: string | undefined): "przewrotka" | "wolej" | undefined => (kto ? M.technika[kto] : undefined),
    /** kolejna minuta silnika hali → wejście odgrywacza; pola meczu zsynchronizowane */ nastepna(): WejscieMinuty { const w = M.nastepna(); sync(); return w; },
    /** belka TV hali: zegar okresu odliczany jak w transmisjach (futsal 20:00 → 0:00 w połowie, plaża 12:00 w tercji — Przepis 7 obu
     *  dyscyplin; czysty czas gry, rozdzielczość minuty silnika), koniec meczu */
    belka(): { zegar: string; dolicz?: string } {
      if (M.koniec) return { zegar: "KONIEC" };
      const okr = z.dyscyplina === "futsal" ? 20 : 12, zost = okr - (M.min - (M.okres - 1) * okr);
      return { zegar: `${M.okres}. ${z.dyscyplina === "futsal" ? "POŁ" : "TER"} ${Math.max(0, Math.min(okr, zost))}:00` };
    },
    /** klub w kształcie potrzebnym scenie (nazwa → barwy, skrót, herb z nazwy) */ klub: (sd: 0 | 1) => ({ id: sd === 0 ? m.dom.klubId : m.gosc.klubId, nazwa: sd === 0 ? a : b, poziom: 1 }),
  };
}
export type MeczHali = ReturnType<typeof meczHali>;

/** Zespół sędziowski hali / plaży dla rdzenia (do czasu AI sędziów hali sesji 6, G6-69): Przepisy Gry w Futsal FIFA 2025/26
 *  Przepis 5–6 — sędzia i drugi sędzia przy PRZECIWNYCH liniach bocznych, każdy na wysokości akcji po swojej stronie
 *  (diagonalnie: sędzia z lewej strony akcji, drugi z prawej), trzeci sędzia i mierzący czas przy stoliku; plaża (Beach Law 5–6)
 *  tak samo, trzeci sędzia przy stoliku. MODEL: odstęp od linii 0,6 m, wyprzedzenie akcji 3 m, tempo jak akcja. */
export function aiSedziowFP(dysc: "futsal" | "plaza") {
  return (m: import("../../engine/aiSedziow3d").MigawkaSedziow): import("../../engine/aiSedziow3d").DecyzjeSedziow => {
    const hx = (m.boisko?.dl ?? 40) / 2, hz = (m.boisko?.sz ?? 20) / 2, [bx, , bz] = m.pilka.p, cel = (id: string) => m.sedziowie.find((s) => s.id === id)?.p;
    const linia = (id: "S" | "S2", z: number, dx: number) => {
      const x = Math.max(-hx + 1, Math.min(hx - 1, bx + dx)), p = cel(id) ?? [x, z], d = Math.hypot(x - p[0], z - p[1]);
      return { id, ruch: { cel: [x, z] as [number, number], v: Math.min(6.5, d * 1.4), patrz: [bx, bz] as [number, number], chod: (d > 6 ? "bieg" : d > 1.5 ? "trucht" : "bokiem") as "bieg" | "trucht" | "bokiem" }, zadanie: "linia boczna, na wysokości akcji" };
    };
    const przyStoliku = (id: "T3" | "CZ", x: number) => ({ id, ruch: { cel: [x, hz + 2.1] as [number, number], v: 0, patrz: [bx, bz] as [number, number], chod: "stoi" as const }, zadanie: "stolik sędziego mierzącego czas" });
    const intencje = [linia("S", -(hz + 0.6), -3), linia("S2", hz + 0.6, 3), przyStoliku("T3", -1.2), ...(dysc === "futsal" ? [przyStoliku("CZ", 1.2)] : [])];
    return { intencje: intencje as import("../../engine/aiSedziow3d").DecyzjeSedziow["intencje"] };
  };
}

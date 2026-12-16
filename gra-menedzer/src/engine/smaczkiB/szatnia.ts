// 29 — Relacje w szatni (2.0.6 B), rozbudowa modułu szatnia/ (relacje par, nastrój). Dochodzą: grupy (kliki) liczone
// z relacji, konflikty par (spięcie na treningu → status otwarty → przeprosiny / postawienie się / kara wewnętrzna),
// kasa drużyny z kar (wydatek na Wigilię drużyny i na koniec sezonu). Te same funkcje w obu trybach.
import type { StanGry, Zawodnik } from "../types";
import { relacja, zmienRelacje } from "../szatnia/relacje";
import { kadraKlubu } from "../szatnia/stan";
import { dodajImpuls } from "../szatnia/nastroj";
import { um } from "../umiejetnosci";
import { cl, dataB, decydujeGracz, dzienB, logB, losB, nowyIdB, osobaB, odczytB, pelne, stanB } from "./stan";
import { tekstB } from "./rozmowy";
import { wplacDoKasy } from "./oboz";
import type { KonfliktB, OsobaB } from "./typy";

const POWODY = [
  "ostry wślizg na gierce", "kto bierze rzut wolny", "spóźnienie na zbiórkę", "żarty z nowej fryzury", "miejsce w podstawowym składzie",
  "brak podania przy sytuacji sam na sam", "głośna muzyka w szatni", "krytyka po przegranym meczu", "pretensje o krycie przy stałym fragmencie",
];

/** Grupy w szatni (kliki): zachłanne łączenie par o relacji ≥ 30, lider = najwyższy staż/wiek. Selektor bez zapisu. */
export function grupySzatni(s: StanGry, klubId: string): { nazwa: string; czlonkowie: string[]; lider?: string }[] {
  const kadra = kadraKlubu(s, klubId); const wolni = new Set(kadra.map((z) => z.id)); const grupy: { nazwa: string; czlonkowie: string[]; lider?: string }[] = [];
  const wg = (z: Zawodnik) => -(z.wiek ?? 0);
  for (const a of [...kadra].sort((x, y) => wg(x) - wg(y) || x.id.localeCompare(y.id))) {
    if (!wolni.has(a.id)) continue;
    const czl = [a.id]; for (const b of kadra) if (b.id !== a.id && wolni.has(b.id) && czl.every((c) => relacja(s, c, b.id) >= 30)) czl.push(b.id);
    if (czl.length < 3) continue;
    czl.forEach((c) => wolni.delete(c));
    const lider = s.zawodnicy[a.id];
    const wiekSr = czl.reduce((x, c) => x + (s.zawodnicy[c]?.wiek ?? 0), 0) / czl.length;
    grupy.push({ nazwa: wiekSr >= 29 ? "starszyzna" : wiekSr <= 22 ? "młodzi" : `paczka ${lider?.nazwisko ?? ""}`.trim(), czlonkowie: czl, lider: a.id });
  }
  return grupy;
}

function rozwiaz(s: StanGry, z: Zawodnik, o: OsobaB, k: KonfliktB, jak: "przeprosic" | "postawic") {
  const kol = s.zawodnicy[k.z2];
  if (jak === "przeprosic") {
    zmienRelacje(s, z.id, k.z2, 12); k.status = "zazegnany"; dodajImpuls(s, z, 1, -2, 7);
    logB(s, o, 29, "🤝", tekstB(s, "konflikt_koniec", `kk|${k.id}`, { imie: pelne(z), kolega: kol ? pelne(kol) : "kolega" }), 1);
  } else {
    zmienRelacje(s, z.id, k.z2, -6); k.status = "kara"; k.kara = 200 + (losB(s, "kkara", k.id).int(0, 3)) * 100;
    if (z.klubId) wplacDoKasy(s, z.klubId, k.kara, `kara za konflikt: ${pelne(z)}`);
    dodajImpuls(s, z, 2, 3, 7);
    logB(s, o, 29, "🧾", `Sprawa nie zostaje zamieciona pod dywan — trener wlepia karę ${k.kara} zł do kasy drużyny. Z kolegą (${kol ? pelne(kol) : "?"}) nadal chłodno.`, 2);
  }
}
/** Decyzja gracza w otwartym konflikcie. */
export function odpowiedzNaKonflikt(s: StanGry, zid: string, kid: string, jak: "przeprosic" | "postawic"): string {
  const z = s.zawodnicy[zid]; const o = osobaB(s, zid); const k = o.konflikty.find((x) => x.id === kid && x.status === "otwarty");
  if (!z || !k) return "Ten konflikt jest już zamknięty.";
  rozwiaz(s, z, o, k, jak); return jak === "przeprosic" ? "Podajecie sobie ręce." : "Stawiasz na swoim — kosztem kary.";
}

/** Dzień: konflikty (poniedziałki i czwartki — dni ciężkich treningów), AI rozstrzyga po 3 dniach. */
export function szatniaDnia(s: StanGry, z: Zawodnik, o: OsobaB): void {
  if (!z.klubId) return;
  const d = dzienB(s); const dzT = dataB(s).getDay();
  for (const k of o.konflikty) if (k.status === "otwarty" && d - k.d >= 3 && !decydujeGracz(s, z.id)) {
    const temper = um(z, "temper"), prof = um(z, "prof");
    rozwiaz(s, z, o, k, prof + losB(s, "kai", k.id).int(0, 30) > temper + 25 ? "przeprosic" : "postawic");
  }
  for (const k of o.konflikty) if (k.status === "otwarty" && d - k.d >= 10) rozwiaz(s, z, o, k, "przeprosic");
  if (dzT !== 1 && dzT !== 4) return;
  if (o.konflikty.some((k) => k.status === "otwarty")) return;
  const r = losB(s, "konflikt", z.id, d);
  const kadra = kadraKlubu(s, z.klubId).filter((x) => x.id !== z.id);
  const napiete = kadra.filter((x) => relacja(s, z.id, x.id) <= -20);
  const temper = um(z, "temper");
  const p = 0.01 + napiete.length * 0.015 + Math.max(0, temper - 60) / 2000;
  if (!kadra.length || !r.szansa(Math.min(0.08, p))) return;
  const kol = napiete.length ? r.wybierz(napiete) : r.wybierz(kadra);
  const k: KonfliktB = { id: nowyIdB(s, "kf"), d, z: z.id, z2: kol.id, powod: r.wybierz(POWODY), status: "otwarty" };
  o.konflikty.unshift(k); if (o.konflikty.length > 10) o.konflikty.length = 10;
  zmienRelacje(s, z.id, kol.id, -8); dodajImpuls(s, z, -1, 3, 5);
  logB(s, o, 29, "💢", tekstB(s, "konflikt", `kf|${k.id}`, { imie: pelne(z), kolega: pelne(kol), powod: k.powod }), 2);
}

/** Kasa drużyny: wydatek na Wigilię drużyny (ok. 18–20 grudnia) i na zakończenie sezonu (czerwiec). Raz na klub. */
export function kasaDnia(s: StanGry, klubId: string, osoby: OsobaB[]): void {
  const st = odczytB(s); const k = st?.kasaDruzyny[klubId]; if (!k || k.saldo < 100) return;
  const dt = dataB(s); const m = dt.getMonth() + 1, dd = dt.getDate();
  const cel = m === 12 && dd === 19 ? "Wigilię drużyny w restauracji" : m === 6 && dd === 20 ? "grilla na zakończenie sezonu" : null;
  if (!cel) return;
  const kw = k.saldo; k.saldo = 0; k.wplywy.unshift({ d: dzienB(s), tekst: `wydatek: ${cel}`, kwota: -kw });
  const txt = tekstB(s, "kasa", `kasa|${klubId}|${dzienB(s)}`, { cel, kwota: kw });
  for (const o of osoby) { logB(s, o, 29, "🎄", txt, 1); const z = s.zawodnicy[o.zid]; if (z) z.morale = cl(z.morale + 1, 0, 100); }
  stanB(s);
}

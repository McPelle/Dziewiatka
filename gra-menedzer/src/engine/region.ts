// Życie regionu — każde z 10 województw ma własne, prawdziwe media i instytucje:
//  • dziennik regionalny, telewizja regionalna i rozgłośnia regionalna — nazwy WYMYŚLONE (zasada gry: bez prawdziwych mediów),
//  • telewizja regionalna pokazuje co kolejkę jeden mecz IV ligi / klasy okręgowej regionu (premia za transmisję, wyższa frekwencja),
//  • kadry wojewódzkie ZPN: U-15 (Turniej Kadr Wojewódzkich PZPN) i amatorska reprezentacja regionu (eliminacje
//    krajowe Pucharu Regionów UEFA, co dwa lata) — powołania zawodników z niższych lig,
//  • Program „KLUB" Ministerstwa Sportu i Turystyki (granty dla małych klubów) oraz 1,5% podatku dla stowarzyszeń OPP.
import { polowaLigi } from "./kalendarz";
import { los, losInt, szansa, wybierz, zl } from "./losuj";
import { dopKlubu, narzKlubu, zKlubem, imieINazwisko } from "./odmiana";
import { zpnGracza } from "./zpn";
import { dopMiejscowosci } from "./audyt2026/miejsce";
/** Audyt r9 pkt 10: „z okolic Zalesia” (dopełniacz), a gdy odmiana niepewna — „z okolic miejscowości X”. */
const zOkolic = (m: string) => { const d = dopMiejscowosci(m); return d ? `z okolic ${d}` : `z okolic miejscowości ${m}`; };
import { tabelaLigi } from "./swiat";
import { typLigi } from "./regulyZpn";
import { ksieguj } from "./ksiegaFinansow/ksiega";
import type { StanGry, Zawodnik } from "./types";

import { MEDIA_GEN, BRANZE_GEN } from "../data/wojewodztwaGen";
export interface MediaRegionu { gazeta: string; tv: string; radio: string; portal: string }
/** Media regionalne wg województwa (kod ZPN) — nazwy wymyślone, osadzone w regionie; nie odpowiadają realnym markom. */
export const MEDIA_REGIONU: Record<string, MediaRegionu> = {
  ...MEDIA_GEN, // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
  MZPN: { gazeta: "Goniec Podwawelski", tv: "Telewizja Wawelska", radio: "Radio Krakus", portal: "podwawelskigol.pl" },
  POM: { gazeta: "Bursztynowy Serwis", tv: "Telewizja Nadmorska", radio: "Radio Mewa", portal: "bursztynowygol.pl" },
  ZZPN: { gazeta: "Gryf Sportowy", tv: "Telewizja Gryfia", radio: "Radio Odrzańska Fala", portal: "gryfiagol.pl" },
  KP: { gazeta: "Kujawski Dzwon", tv: "Telewizja Nadbrzeżna", radio: "Radio Piernik", portal: "piernikowygol.pl" },
  WM: { gazeta: "Mazurski Kompas", tv: "Telewizja Pojezierze", radio: "Radio Łyna", portal: "golnamazurach.pl" },
  POD: { gazeta: "Żubr Sportowy", tv: "Telewizja Puszczańska", radio: "Radio Narew", portal: "zubrgol.pl" },
  LUB: { gazeta: "Winiarski Goniec", tv: "Telewizja Nadodrzańska", radio: "Radio Winobranie", portal: "winnicagol.pl" },
  OPO: { gazeta: "Opolska Kronika Boisk", tv: "Telewizja Piastowska", radio: "Radio Malina", portal: "kronikaboisk.pl" },
  DOL: { gazeta: "Dolnośląski Herold", tv: "Telewizja Sudecka", radio: "Radio Krasnal", portal: "heroldsportu.pl" },
  SLA: { gazeta: "Hajer Sportowy", tv: "Telewizja Szychta", radio: "Radio Gruba", portal: "szychtagol.pl" },
};
export function mediaRegionu(s: StanGry): MediaRegionu { return MEDIA_REGIONU[zpnGracza(s).kod] ?? MEDIA_REGIONU.MZPN; }

const wiad = (s: StanGry, t: string) => s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t });
const moj = (s: StanGry) => s.kluby[s.mojKlub];
const kadraMoja = (s: StanGry): Zawodnik[] => moj(s).zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);

/** Premia za transmisję w telewizji regionalnej wg szczebla (zł dla gospodarza). */
const PREMIA_TV_REGION: Record<number, number> = { 5: 3000, 6: 1500 };

/** Wybór meczu kolejki do telewizji regionalnej (IV liga / klasa okręgowa regionu gracza): derby, czołówka, ciekawe pary. */
function wybierzMeczTV(s: StanGry, kolejka: number): { dom: string; gosc: string } | null {
  const k = moj(s);
  if (k.poziom !== 5 && k.poziom !== 6) return null;
  const liga = s.ligi.find((l) => l.kluby.includes(k.id));
  const pary = liga?.terminarz[kolejka];
  if (!pary?.length) return null;
  const tab = new Map(tabelaLigi(s, liga!).map((w, i) => [w.klubId, i] as const));
  const ocena = ([a, b]: [string, string]) => {
    const pa = tab.get(a) ?? 8, pb = tab.get(b) ?? 8;
    const bliskie = s.kluby[a]?.miasto === s.kluby[b]?.miasto ? 6 : 0;
    return 20 - Math.min(pa, pb) - Math.abs(pa - pb) * 0.4 + bliskie + (a === k.id || b === k.id ? 1.5 : 0) + los(0, 4);
  };
  const best = [...pary].filter(([a, b]) => a && b).sort((x, y) => ocena(y) - ocena(x))[0];
  return best ? { dom: best[0], gosc: best[1] } : null;
}

/** Tydzień regionu (po kolejce r z n). Zwraca komunikaty. */
export function tydzienRegionu(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = moj(s);
  const m = mediaRegionu(s);
  const z = zpnGracza(s);
  const pol = polowaLigi(s, undefined, n);
  const regionalny = k.poziom >= 5;

  // 1) Telewizja regionalna: mecz następnej kolejki w telewizji regionalnej.
  const nast = s.kolejka + 1;
  const tv = wybierzMeczTV(s, nast);
  if (tv) {
    s.tvRegion = { sezon: s.sezon, kolejka: nast, dom: tv.dom, gosc: tv.gosc, stacja: m.tv };
    if (tv.dom === k.id || tv.gosc === k.id) {
      const ryw = s.kluby[tv.dom === k.id ? tv.gosc : tv.dom];
      out.push(`📺 ${m.tv} wybrała Wasz mecz ${zKlubem(ryw?.nazwa)} na transmisję kolejki${tv.dom === k.id ? ` — u siebie: premia ${zl(PREMIA_TV_REGION[k.poziom] ?? 0)} i więcej kibiców na trybunach` : " — na wyjeździe, ale cały region będzie oglądał"}.`);
    }
  }

  // 2) Radio regionalne: zapowiedź derbów / meczu na szczycie (tylko gdy dotyczy Ciebie).
  const liga = s.ligi.find((l) => l.kluby.includes(k.id));
  const para = liga?.terminarz[nast]?.find(([a, b]) => a === k.id || b === k.id);
  if (para && regionalny) {
    const ryw = s.kluby[para[0] === k.id ? para[1] : para[0]];
    if (ryw && ryw.miasto === k.miasto && szansa(0.8)) out.push(`📻 ${m.radio} zapowiada derby ${k.miasto}: ${k.nazwa} — ${ryw.nazwa}. Rozmowa z Tobą na antenie w sobotnim magazynie sportowym.`);
  }

  // 3) Kadra wojewódzka U-15 (Turniej Kadr Wojewódzkich PZPN) — wiosną.
  if (r === pol + 2) {
    const jun = (k.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter((x) => x && x.wiek <= 15 && x.potencjal >= 62);
    const pow = jun.sort((a, b) => b.potencjal - a.potencjal).slice(0, k.poziom <= 3 ? 3 : 2).filter(() => szansa(0.6));
    for (const p of pow) { p.potencjal = Math.min(99, p.potencjal + 1); p.morale = Math.min(100, p.morale + 10); }
    if (pow.length) out.push(`🎽 Powołania do kadry ${z.dop} U-15 na Turniej Kadr Wojewódzkich PZPN: ${pow.map((p) => `${imieINazwisko(p)} (${p.wiek} l.)`).join(", ")}. Duma akademii — trenerzy kadry chwalą szkolenie.`);
  }

  // 4) Amatorska reprezentacja regionu — eliminacje krajowe Pucharu Regionów UEFA (co dwa lata, jesienią).
  if (regionalny && s.sezon % 2 === 1 && r === Math.max(2, pol - 4)) {
    const kand = kadraMoja(s).filter((x) => x.kontraktTyp === "amator" || k.poziom >= 6).sort((a, b) => b.umiej - a.umiej);
    const pow = kand.slice(0, k.poziom === 5 ? 2 : 1).filter(() => szansa(0.55));
    for (const p of pow) { p.morale = Math.min(100, p.morale + 8); p.kondycja = Math.max(50, p.kondycja - 8); }
    if (pow.length) out.push(`🇪🇺 Reprezentacja ${z.dop} amatorów (eliminacje krajowe Pucharu Regionów UEFA) powołuje: ${pow.map((p) => `${p.imie} ${p.nazwisko}`).join(", ")}. Wyróżnienie dla klubu — ale zawodnicy wrócą zmęczeni.`);
  }

  // 5) Program „KLUB" (MSiT): wniosek zimą, decyzja wiosną — dla klubów amatorskich i półzawodowych.
  if (k.poziom >= 5 && r === pol - 1) {
    s.programKlub = { sezon: s.sezon, zlozony: true };
    out.push(`🏛 Złożyliście wniosek do Programu „KLUB” Ministerstwa Sportu i Turystyki (wsparcie trenerów i sprzętu w małych klubach). Decyzja po ocenie formalnej — za kilka tygodni.`);
  }
  if (k.poziom >= 5 && r === Math.min(n - 1, pol + 3) && s.programKlub?.sezon === s.sezon && s.programKlub.zlozony) {
    const mlodziez = (k.juniorzy ?? []).length >= 5;
    s.programKlub.zlozony = false;
    if (szansa(mlodziez ? 0.7 : 0.5)) {
      const kw = Math.round((mlodziez ? wybierz([15000, 20000]) : 10000) * (k.poziom <= 5 ? 1 : k.poziom === 6 ? 0.7 : 0.45) / 500) * 500;
      k.kasa += kw; ksieguj(s, k.id, kw, "dotacje"); out.push(`✅ Program „KLUB”: przyznano ${zl(kw)} — na wynagrodzenia trenerów i sprzęt${mlodziez ? " (dodatkowo za szkolenie dzieci i młodzieży)" : ""}.`);
    } else out.push(`❌ Program „KLUB”: wniosek nie zmieścił się na liście rankingowej. Spróbujcie za rok — ministerstwo premiuje kluby z grupami młodzieżowymi.`);
  }

  // 6) 1,5% podatku dla stowarzyszeń z OPP (niższe ligi) — wpływ wiosną.
  if (k.poziom >= 4 && (k.wlasciciel === "stowarzyszenie" || k.wlasciciel === undefined) && r === 1 && (s.historia ?? []).length > 0) { // przelew z urzędów skarbowych w lipcu (za poprzedni rok)
    const kib = s.zaufanieKibicow ?? 60;
    const kw = Math.round((k.poziom <= 5 ? losInt(3000, 9000) : losInt(600, 3500)) * (0.6 + kib / 100) / 100) * 100;
    k.kasa += kw; ksieguj(s, k.id, kw, "dotacje"); out.push(`💚 1,5% podatku: kibice i mieszkańcy przekazali klubowi (OPP) ${zl(kw)}. ${kib >= 70 ? "Rekordowa kampania „Twój podatek zostaje w klubie”." : "Akcja na festynie i w mediach społecznościowych pomogła."}`);
  }

  // 7) Dziennik regionalny: podsumowanie rundy jesiennej (ostatnia kolejka jesieni).
  if (regionalny && r === pol - 1 && liga) {
    const poz = tabelaLigi(s, liga).findIndex((w) => w.klubId === k.id) + 1;
    if (poz > 0) out.push(`📰 ${m.gazeta} podsumowuje jesień (${liga.nazwa}): ${k.nazwa} na ${poz}. miejscu — ${poz <= 2 ? "faworyt do awansu" : poz >= liga.kluby.length - 2 ? "w strefie spadkowej, potrzebne wzmocnienia" : "środek tabeli, wiosna zdecyduje"}.`);
  }
  return out;
}

/** Transmisja w telewizji regionalnej meczu u siebie w tej kolejce: zwraca premię (zł) i mnożnik frekwencji. */
export function transmisjaRegionalna(s: StanGry, domId: string, goscId: string): { premia: number; frek: number; stacja?: string } {
  const t = s.tvRegion;
  if (!t || t.sezon !== s.sezon || t.kolejka !== s.kolejka || t.dom !== domId || t.gosc !== goscId) return { premia: 0, frek: 1 };
  const p = s.kluby[domId]?.poziom ?? 9;
  return { premia: PREMIA_TV_REGION[p] ?? 0, frek: 1.08, stacja: t.stacja };
}

// ——— Realia niższych lig (wołane co kolejkę razem z tydzienRegionu) ———
/** Typowe branże lokalnych sponsorów w regionie (realia gospodarcze województw). */
export const BRANZE_REGIONU: Record<string, string[]> = {
  ...BRANZE_GEN, // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
  MZPN: ["piekarnia", "tartak", "pensjonat z Podhala", "hurtownia budowlana", "firma transportowa"],
  POM: ["przetwórnia ryb", "stocznia remontowa", "port jachtowy", "pensjonat nad morzem", "firma logistyczna"],
  ZZPN: ["port i logistyka", "przetwórnia ryb", "firma budowlana", "hotel nad Bałtykiem", "skład drewna"],
  KP: ["cukrownia", "zakład mięsny", "producent okien", "gospodarstwo sadownicze", "firma transportowa"],
  WM: ["tartak", "mleczarnia", "gospodarstwo agroturystyczne", "stocznia jachtowa", "producent mebli"],
  POD: ["mleczarnia", "tartak", "przetwórnia owoców", "firma transportowa", "producent mebli"],
  LUB: ["firma logistyczna przy granicy", "winnica", "producent mebli", "zakład drzewny", "hurtownia"],
  OPO: ["cementownia", "zakład chemiczny", "producent okien", "firma budowlana", "gospodarstwo rolne"],
  DOL: ["kopalnia miedzi", "kamieniołom", "uzdrowisko", "firma budowlana", "producent szkła"],
  SLA: ["kopalnia", "huta", "zakład energetyczny", "firma transportowa", "producent części samochodowych"],
};

export function realiaNizszychLig(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = moj(s); if (!k) return out;
  const z = zpnGracza(s); const pol = polowaLigi(s, undefined, n);
  const kadra = kadraMoja(s);
  // 1) Start sezonu: badania lekarskie (orzeczenia) i ubezpieczenie NNW zawodników — wymóg zgłoszenia w Extranecie (amatorzy).
  if (r === 1 && k.poziom >= 4) {
    // badania lekarskie rozlicza Extranet (ważność orzeczeń) — tu tylko obowiązkowe ubezpieczenie NNW zawodników
    const koszt = kadra.length * 35;
    k.kasa -= koszt; ksieguj(s, k.id, -koszt, "administracja"); out.push(`🛡 Ubezpieczenie NNW dla ${kadra.length} zawodników na sezon — ${zl(koszt)} (wymóg zgłoszenia do rozgrywek; badania lekarskie — w Extranecie).`);
  }
  // 2) Lokalny sponsor z branży regionu — niższe ligi żyją z miejscowych firm.
  if (r === 2 && k.poziom >= 5 && szansa(0.7)) {
    const br = wybierz(BRANZE_REGIONU[z.kod] ?? BRANZE_REGIONU.MZPN);
    const kw = Math.round((k.poziom <= 5 ? losInt(4000, 12000) : k.poziom <= 6 ? losInt(2000, 6000) : losInt(500, 2500)) / 100) * 100;
    k.kasa += kw; ksieguj(s, k.id, kw, "sponsorzy"); out.push(`🤝 Lokalny sponsor: ${br} ${zOkolic(k.miasto)} wspiera klub kwotą ${zl(kw)} na sezon (baner przy boisku, logo na dresach).`);
  }
  // 3) Ryczałt sędziowski: w klasach A–C gospodarz płaci obsadzie sędziowskiej (ekwiwalent + dojazd) — wg ZPN.
  const liga = s.ligi.find((l) => l.kluby.includes(k.id));
  const para = liga?.terminarz[s.kolejka]?.find(([a, b]) => a === k.id || b === k.id);
  const typ = liga ? typLigi(liga.nazwa) : null;
  if (para && para[0] === k.id && typ) {
    // ekwiwalent sędziowski płaci gospodarz (rozgrywki prowadzone przez ZPN); w klasach B/C często jeden sędzia
    const kw = typ === "IV" ? 900 : typ === "V" || typ === "OKR" ? 600 : typ === "A" ? 360 : 220;
    k.kasa -= kw; ksieguj(s, k.id, -kw, "kosztyMeczowe"); if (r % 6 === 1) out.push(`🧑‍⚖️ Ekwiwalent dla sędziów (${z.skrot}) za mecz u siebie: ${zl(kw)} — w rozgrywkach wojewódzkich płaci gospodarz.`);
  }
  // 4) Zimą: halowy turniej (niższe ligi) — morale, zgranie, czasem nagroda.
  if (r === pol - 1 && k.poziom >= 4) {
    const miejsce = losInt(1, 6);
    for (const x of kadra) { x.zgranie = Math.min(100, (x.zgranie ?? 70) + 2); if (miejsce <= 2) x.morale = Math.min(100, x.morale + 4); }
    const nagroda = miejsce === 1 ? (k.poziom <= 5 ? 3000 : 1000) : 0; k.kasa += nagroda; ksieguj(s, k.id, nagroda, "nagrody");
    out.push(`🏟 Halowy turniej piłkarski w przerwie zimowej (${k.miasto} i okolice): ${miejsce}. miejsce${nagroda ? ` — puchar i ${zl(nagroda)} nagrody` : ""}. Drużyna trzyma rytm meczowy.`);
  }
  return out;
}

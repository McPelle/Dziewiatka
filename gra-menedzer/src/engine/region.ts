// Życie regionu — każde z 10 województw ma własne, prawdziwe media i instytucje:
//  • dziennik regionalny, oddział TVP3 i rozgłośnia regionalna Polskiego Radia (zapowiedzi, plebiscyty, relacje),
//  • TVP3 pokazuje co kolejkę jeden mecz IV ligi / klasy okręgowej regionu (premia za transmisję, wyższa frekwencja),
//  • kadry wojewódzkie ZPN: U-15 (Turniej Kadr Wojewódzkich PZPN) i amatorska reprezentacja regionu (eliminacje
//    krajowe Pucharu Regionów UEFA, co dwa lata) — powołania zawodników z niższych lig,
//  • Program „KLUB" Ministerstwa Sportu i Turystyki (granty dla małych klubów) oraz 1,5% podatku dla stowarzyszeń OPP.
import { los, losInt, szansa, wybierz, zl } from "./losuj";
import { zpnGracza } from "./zpn";
import { tabelaLigi } from "./swiat";
import type { StanGry, Zawodnik } from "./types";

export interface MediaRegionu { gazeta: string; tv: string; radio: string; portal: string }
/** Prawdziwe media regionalne wg województwa (kod ZPN). */
export const MEDIA_REGIONU: Record<string, MediaRegionu> = {
  MZPN: { gazeta: "Gazeta Krakowska", tv: "TVP3 Kraków", radio: "Radio Kraków", portal: "sportowetempo.pl" },
  POM: { gazeta: "Dziennik Bałtycki", tv: "TVP3 Gdańsk", radio: "Radio Gdańsk", portal: "trojmiasto.pl" },
  ZZPN: { gazeta: "Głos Szczeciński", tv: "TVP3 Szczecin", radio: "Radio Szczecin", portal: "wszczecinie.pl" },
  KP: { gazeta: "Gazeta Pomorska", tv: "TVP3 Bydgoszcz", radio: "Polskie Radio PiK", portal: "pomorska.pl" },
  WM: { gazeta: "Gazeta Olsztyńska", tv: "TVP3 Olsztyn", radio: "Radio Olsztyn", portal: "gol24.pl" },
  POD: { gazeta: "Kurier Poranny", tv: "TVP3 Białystok", radio: "Radio Białystok", portal: "poranny.pl" },
  LUB: { gazeta: "Gazeta Lubuska", tv: "TVP3 Gorzów Wielkopolski", radio: "Radio Zachód", portal: "gazetalubuska.pl" },
  OPO: { gazeta: "Nowa Trybuna Opolska", tv: "TVP3 Opole", radio: "Radio Opole", portal: "nto.pl" },
  DOL: { gazeta: "Gazeta Wrocławska", tv: "TVP3 Wrocław", radio: "Radio Wrocław", portal: "gazetawroclawska.pl" },
  SLA: { gazeta: "Dziennik Zachodni", tv: "TVP3 Katowice", radio: "Radio Katowice", portal: "dziennikzachodni.pl" },
};
export function mediaRegionu(s: StanGry): MediaRegionu { return MEDIA_REGIONU[zpnGracza(s).kod] ?? MEDIA_REGIONU.MZPN; }

const wiad = (s: StanGry, t: string) => s.wiadomosci.push({ sezon: s.sezon, kolejka: s.kolejka, tekst: t });
const moj = (s: StanGry) => s.kluby[s.mojKlub];
const kadraMoja = (s: StanGry): Zawodnik[] => moj(s).zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);

/** Premia za transmisję TVP3 wg szczebla (zł dla gospodarza). */
const PREMIA_TVP3: Record<number, number> = { 5: 3000, 6: 1500 };

/** Wybór meczu kolejki do TVP3 (IV liga / klasa okręgowa regionu gracza): derby, czołówka, ciekawe pary. */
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
  const pol = Math.ceil(n / 2);
  const regionalny = k.poziom >= 5;

  // 1) TVP3: mecz następnej kolejki w telewizji regionalnej.
  const nast = s.kolejka + 1;
  const tv = wybierzMeczTV(s, nast);
  if (tv) {
    s.tvRegion = { sezon: s.sezon, kolejka: nast, dom: tv.dom, gosc: tv.gosc, stacja: m.tv };
    if (tv.dom === k.id || tv.gosc === k.id) {
      const ryw = s.kluby[tv.dom === k.id ? tv.gosc : tv.dom];
      out.push(`📺 ${m.tv} wybrała Wasz mecz z ${ryw?.nazwa} na transmisję kolejki${tv.dom === k.id ? ` — u siebie: premia ${zl(PREMIA_TVP3[k.poziom] ?? 0)} i więcej kibiców na trybunach` : " — na wyjeździe, ale cały region będzie oglądał"}.`);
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
    if (pow.length) out.push(`🎽 Powołania do kadry ${z.dop} U-15 na Turniej Kadr Wojewódzkich PZPN: ${pow.map((p) => `${p.imie} ${p.nazwisko} (${p.wiek} l.)`).join(", ")}. Duma akademii — trenerzy kadry chwalą szkolenie.`);
  }

  // 4) Amatorska reprezentacja regionu — eliminacje krajowe Pucharu Regionów UEFA (co dwa lata, jesienią).
  if (regionalny && s.sezon % 2 === 1 && r === Math.max(2, pol - 4)) {
    const kand = kadraMoja(s).filter((x) => x.kontraktTyp === "amator" || k.poziom >= 6).sort((a, b) => b.umiej - a.umiej);
    const pow = kand.slice(0, k.poziom === 5 ? 2 : 1).filter(() => szansa(0.55));
    for (const p of pow) { p.morale = Math.min(100, p.morale + 8); p.kondycja = Math.max(50, p.kondycja - 8); }
    if (pow.length) out.push(`🇪🇺 Reprezentacja ${z.dop} amatorów (eliminacje krajowe Pucharu Regionów UEFA) powołuje: ${pow.map((p) => `${p.imie} ${p.nazwisko}`).join(", ")}. Wyróżnienie dla klubu — ale zawodnicy wrócą zmęczeni.`);
  }

  // 5) Program „KLUB" (MSiT): wniosek zimą, decyzja wiosną — dla klubów amatorskich i półzawodowych.
  if (k.poziom >= 5 && r === pol + 1) {
    s.programKlub = { sezon: s.sezon, zlozony: true };
    out.push(`🏛 Złożyliście wniosek do Programu „KLUB" Ministerstwa Sportu i Turystyki (wsparcie trenerów i sprzętu w małych klubach). Decyzja po ocenie formalnej — za kilka tygodni.`);
  }
  if (k.poziom >= 5 && r === pol + 5 && s.programKlub?.sezon === s.sezon && s.programKlub.zlozony) {
    const mlodziez = (k.juniorzy ?? []).length >= 5;
    s.programKlub.zlozony = false;
    if (szansa(mlodziez ? 0.7 : 0.5)) {
      const kw = mlodziez ? wybierz([15000, 20000]) : 10000;
      k.kasa += kw; out.push(`✅ Program „KLUB": przyznano ${zl(kw)} — na wynagrodzenia trenerów i sprzęt${mlodziez ? " (dodatkowo za szkolenie dzieci i młodzieży)" : ""}.`);
    } else out.push(`❌ Program „KLUB": wniosek nie zmieścił się na liście rankingowej. Spróbujcie za rok — ministerstwo premiuje kluby z grupami młodzieżowymi.`);
  }

  // 6) 1,5% podatku dla stowarzyszeń z OPP (niższe ligi) — wpływ wiosną.
  if (k.poziom >= 4 && (k.wlasciciel === "stowarzyszenie" || k.wlasciciel === undefined) && r === pol + 6) {
    const kib = s.zaufanieKibicow ?? 60;
    const kw = Math.round((k.poziom <= 5 ? losInt(3000, 9000) : losInt(600, 3500)) * (0.6 + kib / 100) / 100) * 100;
    k.kasa += kw; out.push(`💚 1,5% podatku: kibice i mieszkańcy przekazali klubowi (OPP) ${zl(kw)}. ${kib >= 70 ? "Rekordowa kampania „Twój podatek zostaje w klubie”." : "Akcja na festynie i w mediach społecznościowych pomogła."}`);
  }

  // 7) Dziennik regionalny: podsumowanie rundy jesiennej (ostatnia kolejka jesieni).
  if (regionalny && r === pol - 1 && liga) {
    const poz = tabelaLigi(s, liga).findIndex((w) => w.klubId === k.id) + 1;
    if (poz > 0) out.push(`📰 ${m.gazeta} podsumowuje jesień w ${liga.nazwa}: ${k.nazwa} na ${poz}. miejscu — ${poz <= 2 ? "faworyt do awansu" : poz >= liga.kluby.length - 2 ? "w strefie spadkowej, potrzebne wzmocnienia" : "środek tabeli, wiosna zdecyduje"}.`);
  }
  return out;
}

/** Transmisja TVP3 meczu u siebie w tej kolejce: zwraca premię (zł) i mnożnik frekwencji. */
export function transmisjaRegionalna(s: StanGry, domId: string, goscId: string): { premia: number; frek: number; stacja?: string } {
  const t = s.tvRegion;
  if (!t || t.sezon !== s.sezon || t.kolejka !== s.kolejka || t.dom !== domId || t.gosc !== goscId) return { premia: 0, frek: 1 };
  const p = s.kluby[domId]?.poziom ?? 9;
  return { premia: PREMIA_TVP3[p] ?? 0, frek: 1.08, stacja: t.stacja };
}

// Łatka 2.0.3 — mecz z oczu zawodnika w karierze zawodnika. Bez własnej logiki meczu: ten sam MeczLive (meczNaZywo) co
// u menedżera, decyzje w kluczowych momentach rozlicza meczNaZywo/akcjaOczu + silnikSymulacja/decyzje (wspólne z „śledź
// zawodnika” menedżera). Wynik idzie do protokołu tą samą drogą co mecz na żywo menedżera: s.meczLive / s.meczLivePuchar →
// dalejDzien → meczZeScenariusza → statystykiLigowe. Raport dnia (nota, gole, minuty) liczy dalejDzienZawodnika z protokołu —
// jedno źródło prawdy; tu dokładamy tylko podsumowanie decyzji i rozmowy po meczu (generator rozmów).
import { statyZawodnikaWMeczu } from "../statystykiMeczu";
import type { StanGry } from "../types";
import { dzienPucharuDzisWOkresie, dzisiaj } from "../dzien";
import { meczPucharuGracza } from "../puchar";
import { lawkaMeczu, paraMojegoMeczu, rozpocznijMeczNaZywo, sledzZawodnika, type MeczLive, type OpcjeStartu } from "../meczNaZywo";
import type { KatJun, Zawodnik } from "../types";
import { FORMACJE } from "../mecz";
import { ziarnoMeczuNaZywo } from "../ziarnoMeczuGracza";
import { skladJun } from "../juniorzy";
import { meczPucharuJun, xiJun } from "../ligaJuniorow";
import { kadraRywalaJun, usunGosciJun } from "./rywalJun";
import { wywiadPomeczowy, wywiadDlaMediow, rozmowaZFizjo, type FaktyMeczu } from "../generatorRozmow/meczZawodnika";
import type { RaportDnia } from "./typy";
import { kzStan, mojZawodnik } from "./wspolne";
import { dalejDzienZawodnika, zUdzialemNaZywo } from "./dzien";
import { minutyNaZywo } from "../silnikSymulacja/decyzje";
import { meczKadryDnia, przygotujKadreNaZywo, usunKadreNaZywo, zapiszKadreNaZywo, type MeczKadryDnia } from "../generatorReprezentacji/naZywo"; // łatka 1.13: kadra na żywo

export interface MeczDniaZawodnika {
  para: [string, string];
  puchar?: { nazwa: string; dogrywka: boolean; neutralny: boolean; remis?: boolean; bilans?: { d: number; g: number }; oprawa?: ReturnType<typeof meczPucharuGracza> extends infer P ? P extends { oprawa?: infer O } ? O : never : never };
  /** XI — wychodzi w podstawie; lawka — tryb „ostatnie 15 min” (szybkie wejście); poza — nie ma go w kadrze: mecz drużyny
   *  da się i tak obejrzeć na żywo w 3D (z trybun / ławki), bez decyzji zawodnika */
  rola: "XI" | "lawka" | "poza";
  /** rodzaj meczu dnia — to samo wejście co u menedżera (PanelDnia: naZywo / pucharLive / sparingLive) */
  rodzaj: "liga" | "puchar" | "sparing" | "junior" | "kadra";
  /** łatka 1.13: mecz reprezentacji (powołanie zawodnika) — mecz kadry z kalendarza kadr PZPN */
  kadra?: MeczKadryDnia;
  /** mecz juniorów (U-17 / U-19): składy akademii obu klubów — ten sam silnik meczu na żywo i scena 3D co u seniorów */
  opcje?: OpcjeStartu;
  jun?: { kat: KatJun; kolejka: number; /** łatka 1.13: mecz pucharu juniorów (nazwa) */ puchar?: string };
}

/** Jedenastka z kadry juniorów wg formacji (bramkarz, obrona, pomoc, atak; braki uzupełnia najlepszy z reszty). */
function jedenastkaJun(lista: Zawodnik[], formacja = "4-4-2"): string[] {
  const f = FORMACJE[formacja] ?? FORMACJE["4-4-2"]; const wyb: Zawodnik[] = [];
  for (const poz of ["BR", "OBR", "POM", "NAP"] as const) wyb.push(...lista.filter((z) => z.poz === poz && !wyb.includes(z)).slice(0, f[poz] ?? 0));
  for (const z of lista) if (wyb.length < 11 && !wyb.includes(z)) wyb.push(z);
  return wyb.slice(0, 11).map((z) => z.id);
}

/** Mecz juniorów dnia: liga juniorów gra w kolejce seniorów (sezon.ts → juniorKolejka) — para z terminarza ligi kategorii. */
function meczJuniorowDnia(s: StanGry, kat: KatJun, zid: string, tworzRywala = false): MeczDniaZawodnika | null {
  const r = s.kolejka; if (s.meczLiveJun && s.meczLiveJun.sezon === s.sezon && s.meczLiveJun.kolejka === r) return null; // już zagrany na żywo
  // łatka 1.13: w kolejce rundy pucharu juniorów (co 5. kolejka) na żywo gra się mecz pucharu — ta sama droga co liga juniorów
  // (meczNaZywoDnia → przygotujMeczZawodnika → MeczNaZywo → zakonczMeczZawodnika); mecz ligi juniorów tego dnia liczy symulacja
  const pj = meczPucharuJun(s, kat, r);
  const liga = s.juniorRozgrywki?.ligi.find((l) => l.kat === kat && l.kluby.includes(s.mojKlub)); if (!liga && !pj) return null;
  const p = pj ? [pj.dom, pj.gosc] as [string, string] : liga!.terminarz[r]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub); if (!p) return null;
  const rywal = p[0] === s.mojKlub ? p[1] : p[0];
  const moi = xiJun(s, kat).map((z) => z.id), kadraMoja = skladJun(s, s.mojKlub, kat);
  if (moi.length < 11) return null; // akademia bez pełnej jedenastki — mecz liczy symulacja ligi juniorów
  // rywal: jego juniorzy albo (gdy klub AI nie ma zapisanej akademii) kadra meczowa gości — tworzona dopiero przy starcie meczu
  const kadraRywala = kadraRywalaJun(s, rywal, kat, tworzRywala);
  const ichXI = jedenastkaJun(kadraRywala);
  const law = (kadra: Zawodnik[], xi: string[]) => kadra.filter((z) => !xi.includes(z.id)).slice(0, 7).map((z) => z.id);
  const sklad = (id: string) => id === s.mojKlub
    ? { sklad: moi, formacja: "4-4-2", nastawienie: "zrownowazone" as const, lawka: law(kadraMoja, moi) }
    : ichXI.length >= 11 ? { sklad: ichXI, formacja: "4-4-2", nastawienie: "zrownowazone" as const, lawka: law(kadraRywala, ichXI) } : undefined;
  const rola: MeczDniaZawodnika["rola"] = moi.includes(zid) ? "XI" : law(kadraMoja, moi).includes(zid) ? "lawka" : "poza";
  return { para: [p[0], p[1]], rola, rodzaj: "junior", opcje: { dom: sklad(p[0]), gosc: sklad(p[1]) }, jun: { kat, kolejka: r, ...(pj ? { puchar: pj.nazwa } : {}) },
    ...(pj ? { puchar: { nazwa: pj.nazwa, dogrywka: false, neutralny: false } } : {}) }; // puchar juniorów: przy remisie od razu rzuty karne
}

/** Mecz dnia zawodnika do rozegrania na żywo (MeczNaZywo → Mecz3D) — ten sam mecz, który u menedżera otwiera PanelDnia:
 *  liga (naZywo), puchar (pucharLive), sparing w okresie przygotowawczym i w sezonie (sparingLive), a dla juniora — mecz
 *  ligi juniorów jego kategorii. Rola mówi, czy zawodnik gra (XI / ławka), czy ogląda mecz drużyny (poza kadrą). */
export function meczNaZywoDnia(s: StanGry): MeczDniaZawodnika | null {
  const kz = s.karieraZawodnika; if (!kz || kz.koniec || s.koniecSezonu) return null;
  const z = mojZawodnik(s);
  // ta sama ławka co przy starcie meczu na żywo (meczNaZywo.lawkaMeczu)
  const rolaSeniora = (): MeczDniaZawodnika["rola"] => kz.druzyna !== "seniorzy" ? "poza" : s.taktyka.sklad.includes(z.id) ? "XI" : lawkaMeczu(s, s.mojKlub, s.taktyka.sklad).includes(z.id) ? "lawka" : "poza";
  if (s.okres) {
    // 2.1.26: runda pucharu kraju w dniu pucharowym okresu (dzien.ts: dzienPucharuDzisWOkresie) — wejście na żywo jak w dniu pucharowym
    // sezonu; sparing tego dnia i tak ustępuje meczowi o stawkę (dalejDzien: „koliduje z meczem pucharowym”)
    if (kz.druzyna === "seniorzy" && !s.meczLivePuchar && dzienPucharuDzisWOkresie(s)) { const p = meczPucharuGracza(s);
      if (p) return { para: p.para, puchar: { nazwa: p.nazwa, dogrywka: p.dogrywka, neutralny: p.neutralny, oprawa: p.oprawa }, rola: rolaSeniora(), rodzaj: "puchar" }; }
    const o = s.okres; const sp = o.sparingi.find((x) => x.dzien === o.dzien && !x.wynik); if (!sp || s.meczLiveSparing) return null;
    const rk = Object.values(s.kluby).find((x) => x.nazwa === sp.rywal && x.id !== s.mojKlub); if (!rk) return null;
    return { para: [s.mojKlub, rk.id], rola: rolaSeniora(), rodzaj: "sparing", puchar: { nazwa: `Sparing — ${rk.nazwa}`, dogrywka: false, neutralny: false, remis: true } };
  }
  // łatka 1.13: mecz kadry (zawodnik powołany, Polska gra dziś) — wejście na żywo z kalendarza, jak każdy mecz dnia
  const mk = meczKadryDnia(s, z.id);
  if (mk) return { para: mk.plDom ? ["kadra-pl", "kadra-rywal"] : ["kadra-rywal", "kadra-pl"], rola: "XI", rodzaj: "kadra", kadra: mk, puchar: { nazwa: mk.nazwa, dogrywka: false, neutralny: false } };
  const d = dzisiaj(s); if (!d) return null;
  if (kz.druzyna !== "seniorzy") return d.typ === "mecz" ? meczJuniorowDnia(s, kz.druzyna as KatJun, z.id) : null;
  if (d.typ === "zalegly" && d.zalegly) { if (s.meczLive) return null; return { para: [d.zalegly.dom, d.zalegly.gosc], rola: rolaSeniora(), rodzaj: "liga" }; } // 2.1.22: zaległy mecz ligowy
  if (d.typ === "mecz") { if (s.meczLive) return null; const p = paraMojegoMeczu(s); return p ? { para: p, rola: rolaSeniora(), rodzaj: "liga" } : null; }
  if (d.typ === "puchar") { if (s.meczLivePuchar) return null; const p = meczPucharuGracza(s); return p ? { para: p.para, puchar: { nazwa: p.nazwa, dogrywka: p.dogrywka, neutralny: p.neutralny, oprawa: p.oprawa }, rola: rolaSeniora(), rodzaj: "puchar" } : null; }
  if (d.akt?.rodzaj === "sparing" && d.akt.rywalId && s.kluby[d.akt.rywalId] && !s.meczLiveSparing) {
    const para: [string, string] = d.akt.uSiebie !== false ? [s.mojKlub, d.akt.rywalId] : [d.akt.rywalId, s.mojKlub];
    return { para, rola: rolaSeniora(), rodzaj: "sparing", puchar: { nazwa: `Sparing — ${s.kluby[d.akt.rywalId].nazwa}`, dogrywka: false, neutralny: false, remis: true } };
  }
  return null;
}

/** Czy dziś drużyna zawodnika gra mecz (przewijanie „Do meczu” staje w tym dniu — jak doMeczu u menedżera). */
export function dzienMeczuZawodnika(s: StanGry): boolean {
  if (meczNaZywoDnia(s)) return true;
  if (s.koniecSezonu) return false;
  // 2.1.26 (kalendarz zawodnika): runda pucharu kraju seniorów w swoim dniu pucharowym jeszcze w okresie przygotowawczym (np. PP ZPN
  // 12.08) — „Do meczu” staje, jak u menedżera (dzien.ts: dzienPucharuDzisWOkresie). Dotąd okres uznawał za mecz tylko sparing,
  // a runda rozgrywała się po cichu w trakcie przewijania
  if (s.okres) return kzStan(s).druzyna === "seniorzy" && !!dzienPucharuDzisWOkresie(s) && !s.meczLivePuchar;
  const d = dzisiaj(s); if (!d) return false;
  if (d.typ === "europa") return true;
  if (d.typ === "puchar") return !!meczPucharuGracza(s);
  if (d.typ === "zalegly") return kzStan(s).druzyna === "seniorzy";
  return d.typ === "mecz" && (kzStan(s).druzyna === "seniorzy" ? !!paraMojegoMeczu(s) : true);
}

/** „Do meczu” w karierze zawodnika: przewija dni (dzień zawodnika: zajęcia, trener, rynek) i ZATRZYMUJE SIĘ w dniu meczu —
 *  mecz gra się dopiero „Dalej” (symulacja) albo na żywo w 3D, tak jak u menedżera (engine/dzien: doMeczu). */
export function doMeczuZawodnika(s: StanGry, maxDni = 200): { raporty: RaportDnia[]; dzienMeczu: boolean } {
  const raporty: RaportDnia[] = [];
  for (let i = 0; i < maxDni; i++) {
    if (kzStan(s).koniec || dzienMeczuZawodnika(s)) break;
    const r = dalejDzienZawodnika(s); raporty.push(r);
    if (r.mecz || r.typ === "nowySezon" || s.koniecSezonu) break;
  }
  return { raporty, dzienMeczu: dzienMeczuZawodnika(s) };
}

/** Włącz oczy zawodnika w meczu na żywo (wywołuje UI po rozpocznijMeczNaZywo; testy — bezpośrednio). */
export function oczyZawodnika(s: StanGry, m: MeczLive) { sledzZawodnika(m, kzStan(s).zawodnikId, "zawodnik", true); return m; }

/** Start meczu na żywo zawodnika bez UI (testy, symulacja): ten sam start co ekran meczu. */
/** Start meczu dnia (UI „Zagraj mecz” i testy): mecz juniorów dostaje tu kadrę meczową rywala (rywalJun), gdy klub AI
 *  nie ma zapisanej akademii — odczyt meczNaZywoDnia niczego w świecie nie tworzy. */
export function przygotujMeczZawodnika(s: StanGry, md: MeczDniaZawodnika): MeczDniaZawodnika | null {
  if (md.rodzaj === "kadra" && md.kadra) { // łatka 1.13: drużyny meczowe kadr (generatorReprezentacji/naZywo), skład i role — asystent A–Z
    const p = przygotujKadreNaZywo(s, md.kadra); if (!p) return null;
    const zid = kzStan(s).zawodnikId; const ja = md.kadra.plDom ? p.opcje.dom : p.opcje.gosc;
    return { ...md, para: p.para, opcje: p.opcje, puchar: p.puchar, rola: ja?.sklad.includes(zid) ? "XI" : ja?.lawka?.includes(zid) ? "lawka" : "poza" };
  }
  if (md.rodzaj !== "junior" || !md.jun) return md;
  return meczJuniorowDnia(s, md.jun.kat, kzStan(s).zawodnikId, true) ?? md;
}

/** Mecz przerwany (wyjście z ekranu meczu): kadra meczowa gości znika. */
export function anulujMeczZawodnika(s: StanGry) { usunGosciJun(s); usunKadreNaZywo(s); }

export function startMeczuZawodnika(s: StanGry): MeczLive | null {
  const d0 = meczNaZywoDnia(s); if (!d0) return null;
  const d = przygotujMeczZawodnika(s, d0); if (!d) return null;
  // P107 (sesja 2): ziarno meczu ze stanu gry — jak ekran meczu (ui/MeczNaZywo.tsx: ziarnoMeczuNaZywo, P43). Wcześniej start bez UI
  // losował ziarno z rnd() przy starcie, więc ten sam mecz w karierze zawodnika (symulacja dnia, testy) różnił się od kariery menedżera.
  const m = rozpocznijMeczNaZywo(s, d.para[0], d.para[1], d.opcje?.ziarno != null ? d.opcje : { ...d.opcje, ziarno: ziarnoMeczuNaZywo(s, d.para[0], d.para[1]) });
  if (d.rodzaj === "junior" && d.jun) { const lj = s.juniorRozgrywki?.ligi.find((l) => l.kat === d.jun!.kat && l.kluby.includes(s.mojKlub)); // sesja 7: oprawa juniorska
    m.juniorzy = { liga: lj?.nazwa ?? `Liga juniorów ${d.jun.kat}`, poziom: lj?.poziom ?? 6, ...(d.jun.puchar ? { puchar: d.jun.puchar } : {}) }; }
  if (d.puchar) { m.puchar = { nazwa: d.puchar.nazwa, dogrywka: d.puchar.dogrywka, transmisja: d.puchar.oprawa?.transmisja, obiekt: d.puchar.oprawa?.obiekt, ...(d.puchar.remis ? { remis: true } : {}), ...(d.puchar.bilans ? { bilans: d.puchar.bilans } : {}) }; if (d.puchar.neutralny) m.atut = 1; }
  return oczyZawodnika(s, m);
}

/** Wynik meczu juniorów rozegranego na żywo → liga juniorów (ligaJuniorow.juniorKolejka przejmuje wynik i strzelców). */
export function zapiszMeczJunNaZywo(s: StanGry, m: MeczLive, jun: { kat: KatJun; kolejka: number; puchar?: string }) {
  const moj = m.moja === "dom" ? m.dom : m.gosc;
  const nasze = m.gole.filter((g) => g.klubId === s.mojKlub && g.typ !== "samoboj");
  const oceny: Record<string, number> = {}; for (const id of moj.zagrali) if (m.oceny[id] != null) oceny[id] = Math.round(m.oceny[id] * 10) / 10;
  s.meczLiveJun = { kat: jun.kat, sezon: s.sezon, kolejka: jun.kolejka, dom: m.dom.klubId, gosc: m.gosc.klubId, gd: m.gd, gg: m.gg, xi: [...moj.start],
    strzelcy: nasze.map((g) => g.strzelec), asysty: nasze.map((g) => g.asysta).filter((x): x is string => !!x), oceny,
    ...(jun.puchar ? { puchar: jun.puchar, ...(m.karne?.zwyciezca ? { karne: m.karne.zwyciezca } : {}) } : {}) }; // łatka 1.13: puchar juniorów na żywo
}

/** Koniec meczu: przekaż wynik do protokołu (ta sama droga co menedżer) i rozegraj dzień kariery. `rodzaj` — skąd mecz
 *  (wspólny PanelDnia ustawia wynik sam i woła tylko poMeczuNaZywoZawodnika). */
export function zakonczMeczZawodnika(s: StanGry, m: MeczLive, mecz?: Pick<MeczDniaZawodnika, "rodzaj" | "jun" | "kadra">): RaportDnia {
  if (mecz?.rodzaj === "kadra" && mecz.kadra) { zapiszKadreNaZywo(s, mecz.kadra.meczId, m); return poMeczuNaZywoZawodnika(s, m); } // łatka 1.13: wynik do meczu kadry, występ liczy kalendarz kadr
  if (mecz?.rodzaj === "junior" && mecz.jun) zapiszMeczJunNaZywo(s, m, mecz.jun);
  else if (mecz?.rodzaj === "sparing" || (m.puchar && /sparing|towarzysk/i.test(m.puchar.nazwa))) s.meczLiveSparing = m;
  else if (m.puchar) s.meczLivePuchar = m; else s.meczLive = m;
  const r = poMeczuNaZywoZawodnika(s, m);
  usunGosciJun(s);
  return r;
}

/** Po meczu na żywo (wynik już w protokole: s.meczLive / meczLivePuchar / meczLiveSparing / meczLiveUefa / meczLiveJun):
 *  dzień kariery zawodnika, decyzje z oczu zawodnika i rozmowy po meczu. */
export function poMeczuNaZywoZawodnika(s: StanGry, m: MeczLive): RaportDnia {
  const oczy = m.oczy;
  const zid = kzStan(s).zawodnikId;
  const mojD = m.dom.klubId === s.mojKlub, rywalN = s.kluby[mojD ? m.gosc.klubId : m.dom.klubId]?.nazwa;
  const ja = mojD ? m.dom : m.gosc.klubId === s.mojKlub ? m.gosc : null;
  const zagral = !!ja && ja.zagrali.includes(zid);
  const udzial = ja ? { puchar: !!m.puchar, minuty: zagral ? minutyNaZywo(m, zid) : 0, xi: ja.start.includes(zid), gole: m.gole.filter((g) => g.strzelec === zid && g.typ !== "samoboj").length,
    asysty: m.gole.filter((g) => g.asysta === zid).length, kartki: m.kartki.filter((k) => k.id === zid && k.typ === "zolta").length } : null;
  const r = zUdzialemNaZywo(udzial, () => dalejDzienZawodnika(s)); // dwa mecze jednego dnia: liczby meczu na żywo z jego protokołu
  // mecz dnia rozegrany na żywo (dzień ligi bywa też dniem rundy pucharu ZPN — wtedy w raporcie są dwa mecze)
  const tenMecz = (r.mecze ?? (r.mecz ? [r.mecz] : [])).find((x) => x.rywal === rywalN && (x.rozgrywki === "Liga") === !m.puchar) ?? r.mecz;
  if (tenMecz && tenMecz.rola === "pozaKadra" && (m.dom.lawka.includes(zid) || m.gosc.lawka.includes(zid))) tenMecz.rola = "lawka"; // ławka z protokołu meczu
  const mz = tenMecz && tenMecz.rola !== "lawka" && tenMecz.rola !== "pozaKadra" && tenMecz.rola !== "niedostepny" ? tenMecz : undefined;
  if (mz && m.stP?.zaw[zid]) mz.statyZaw = statyZawodnikaWMeczu(m, zid); // 2.1.19: statystyki zawodnika z toru piłki (engine/statystykiMeczu)
  if (oczy && tenMecz) {
    const h = oczy.historia;
    tenMecz.zOczu = { decyzje: h.length, udane: h.filter((x) => x.sukces).length, auto: h.filter((x) => x.auto).length, lista: h.slice(-40).map((x) => ({ min: x.minTxt, rodzaj: x.rodzaj, szansa: x.szansa, sukces: x.sukces, efekt: x.efekt })) };
  }
  if (mz) {
    const z = mojZawodnik(s);
    const [mo, mi] = mz.wynik.split(":").map(Number);
    const rk = Object.values(s.kluby).find((k) => k.nazwa === mz.rywal);
    const f: FaktyMeczu = { z, min: 90, moje: mo, ich: mi, rywal: mz.rywal, rywalMiasto: rk?.miasto, uSiebie: mz.dom, nota: mz.nota, kondycja: z.kondycja, gole: mz.gole, asysty: mz.asysty, minuty: mz.minuty, rola: mz.rola === "zLawki" ? "zLawki" : "XI",
      ziarno: `${z.id}|${mz.sezon}|${mz.kolejka}|${mz.rozgrywki}|${mz.rywal}` };
    try {
      r.wywiad = wywiadPomeczowy(s, f, mz.rezultat);
      if ((mz.nota ?? 0) >= 7.5 || mz.gole > 0) r.media = wywiadDlaMediow(s, f);
      if (mz.minuty >= 60 || z.kondycja < 60) r.fizjo = rozmowaZFizjo(s, f);
    } catch { /* rozmowy opcjonalne — wynik i staty są już w protokole */ }
  }
  return r;
}

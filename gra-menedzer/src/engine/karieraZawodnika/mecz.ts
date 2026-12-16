// Łatka 2.0.3 — mecz z oczu zawodnika w karierze zawodnika. Bez własnej logiki meczu: ten sam MeczLive (meczNaZywo) co
// u menedżera, decyzje w kluczowych momentach rozlicza meczNaZywo/akcjaOczu + silnikSymulacja/decyzje (wspólne z „śledź
// zawodnika” menedżera). Wynik idzie do protokołu tą samą drogą co mecz na żywo menedżera: s.meczLive / s.meczLivePuchar →
// dalejDzien → meczZeScenariusza → statystykiLigowe. Raport dnia (nota, gole, minuty) liczy dalejDzienZawodnika z protokołu —
// jedno źródło prawdy; tu dokładamy tylko podsumowanie decyzji i rozmowy po meczu (generator rozmów).
import type { StanGry } from "../types";
import { dzisiaj } from "../dzien";
import { meczPucharuGracza } from "../puchar";
import { lawkaMeczu, paraMojegoMeczu, rozpocznijMeczNaZywo, sledzZawodnika, type MeczLive } from "../meczNaZywo";
import { wywiadPomeczowy, wywiadDlaMediow, rozmowaZFizjo, type FaktyMeczu } from "../generatorRozmow/meczZawodnika";
import type { RaportDnia } from "./typy";
import { kzStan, mojZawodnik } from "./wspolne";
import { dalejDzienZawodnika } from "./dzien";

export interface MeczDniaZawodnika {
  para: [string, string];
  puchar?: { nazwa: string; dogrywka: boolean; neutralny: boolean; oprawa?: ReturnType<typeof meczPucharuGracza> extends infer P ? P extends { oprawa?: infer O } ? O : never : never };
  /** XI — wychodzi w podstawie; lawka — tryb „ostatnie 15 min” (szybkie wejście); poza — nie ma go w kadrze (mecz bez oczu) */
  rola: "XI" | "lawka" | "poza";
}

/** Czy dziś zawodnik może zagrać mecz na żywo (seniorzy, dzień meczu ligi albo pucharu). */
export function meczNaZywoDnia(s: StanGry): MeczDniaZawodnika | null {
  const kz = s.karieraZawodnika; if (!kz || kz.koniec || s.okres || s.koniecSezonu) return null;
  if (kz.druzyna !== "seniorzy") return null;
  const d = dzisiaj(s); if (!d) return null;
  const z = mojZawodnik(s);
  // ta sama ławka co przy starcie meczu na żywo (meczNaZywo.lawkaMeczu)
  const rola: MeczDniaZawodnika["rola"] = s.taktyka.sklad.includes(z.id) ? "XI" : lawkaMeczu(s, s.mojKlub, s.taktyka.sklad).includes(z.id) ? "lawka" : "poza";
  if (d.typ === "mecz") { if (s.meczLive) return null; const p = paraMojegoMeczu(s); return p ? { para: p, rola } : null; }
  if (d.typ === "puchar") { if (s.meczLivePuchar) return null; const p = meczPucharuGracza(s); return p ? { para: p.para, puchar: { nazwa: p.nazwa, dogrywka: p.dogrywka, neutralny: p.neutralny, oprawa: p.oprawa }, rola } : null; }
  return null;
}

/** Włącz oczy zawodnika w meczu na żywo (wywołuje UI po rozpocznijMeczNaZywo; testy — bezpośrednio). */
export function oczyZawodnika(s: StanGry, m: MeczLive) { sledzZawodnika(m, kzStan(s).zawodnikId, "zawodnik", true); return m; }

/** Start meczu na żywo zawodnika bez UI (testy, symulacja): ten sam start co ekran meczu. */
export function startMeczuZawodnika(s: StanGry): MeczLive | null {
  const d = meczNaZywoDnia(s); if (!d) return null;
  const m = rozpocznijMeczNaZywo(s, d.para[0], d.para[1]);
  if (d.puchar) { m.puchar = { nazwa: d.puchar.nazwa, dogrywka: d.puchar.dogrywka, transmisja: d.puchar.oprawa?.transmisja, obiekt: d.puchar.oprawa?.obiekt }; if (d.puchar.neutralny) m.atut = 1; }
  return oczyZawodnika(s, m);
}

/** Koniec meczu: przekaż wynik do protokołu (ta sama droga co menedżer) i rozegraj dzień kariery. */
export function zakonczMeczZawodnika(s: StanGry, m: MeczLive): RaportDnia {
  if (m.puchar && !/sparing|towarzysk/i.test(m.puchar.nazwa)) s.meczLivePuchar = m; else s.meczLive = m;
  const oczy = m.oczy;
  const zid = kzStan(s).zawodnikId;
  const mojD = m.dom.klubId === s.mojKlub, rywalN = s.kluby[mojD ? m.gosc.klubId : m.dom.klubId]?.nazwa;
  const r = dalejDzienZawodnika(s);
  // mecz dnia rozegrany na żywo (dzień ligi bywa też dniem rundy pucharu ZPN — wtedy w raporcie są dwa mecze)
  const tenMecz = (r.mecze ?? (r.mecz ? [r.mecz] : [])).find((x) => x.rywal === rywalN && (x.rozgrywki === "Liga") === !m.puchar) ?? r.mecz;
  if (tenMecz && tenMecz.rola === "pozaKadra" && (m.dom.lawka.includes(zid) || m.gosc.lawka.includes(zid))) tenMecz.rola = "lawka"; // ławka z protokołu meczu
  const mz = tenMecz && tenMecz.rola !== "lawka" && tenMecz.rola !== "pozaKadra" && tenMecz.rola !== "niedostepny" ? tenMecz : undefined;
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

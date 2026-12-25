// Analiza meczu: heatmapy zawodników (z toru piłki — kto i gdzie był przy piłce), heatmapy drużyn (silnik: m.cieplo),
// mapa strzałów z xG i minutą, przebieg xG w czasie, skróty meczu (najważniejsze akcje z torem piłki do odtworzenia).
// Zapis: ostatnie 12 analiz meczów gracza w stanie gry (pole opcjonalne `analizyMeczow` — stare zapisy go nie mają).
import type { MeczLive, PunktAkcji } from "../meczNaZywo";
import type { StanGry, Wynik } from "../types";
import { analizaStref } from "../statystykiMeczu/strefy";
import type { AnalizaMeczu, KartkaSztabu, MomentSkrotu, StanRealizmu, StrzalAnalizy } from "./typy";

export const SIATKA_ZAW = { kol: 6, wier: 4 };
const MAX_ANALIZ = 12;

/** Hak silnika (po zbudowaniu sekwencji minuty): pozycje zawodników przy piłce → heatmapa 12×8 każdego zawodnika. */
export function ruchZawodnikow(m: MeczLive, sek: PunktAkcji[]) {
  const c = (m.cieploZaw ??= {});
  for (const p of sek) {
    if (!p.nosnik) continue;
    const arr = (c[p.nosnik] ??= Array(96).fill(0));
    const gx = Math.max(0, Math.min(11, Math.floor(p.x / 8.34))), gy = Math.max(0, Math.min(7, Math.floor(p.y / 12.5)));
    arr[gy * 12 + gx] += 3; // liczby całkowite — zapis meczu w trakcie (localStorage) bez ułamków
    // „rozmycie” — zawodnik pracuje też wokół miejsca kontaktu (bez tego heatmapa to kilka kropek)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = gx + dx, y = gy + dy; if (x >= 0 && x < 12 && y >= 0 && y < 8) arr[y * 12 + x] += 1; }
  }
}

/** Hak (koniec minuty): przypisanie minuty i wykonawcy nowym strzałom z m.staty.strzaly. */
export function sledzStrzaly(m: MeczLive, R: StanRealizmu) {
  const n = m.staty.strzaly.length;
  for (let i = R.strzalyMin.length; i < n; i++) {
    const st = m.staty.strzaly[i];
    // wykonawca: ostatni punkt toru przed zdarzeniem strzeleckim, którego nośnik gra w atakującej drużynie
    const zesp = st.strona === "dom" ? m.dom : m.gosc;
    const idx = m.sekwencja.findIndex((p) => p.zdarzenie === "strzal" || p.zdarzenie === "gol" || p.zdarzenie === "obrona" || p.zdarzenie === "slupek" || p.zdarzenie === "karny");
    let kto: string | null = null;
    for (let k = (idx >= 0 ? idx : m.sekwencja.length) - (idx >= 0 && m.sekwencja[idx].zdarzenie === "karny" ? 0 : 1); k >= 0; k--) { const id = m.sekwencja[k]?.nosnik; if (id && zesp.naBoisku.includes(id)) { kto = id; break; } }
    R.strzalyMin.push(minutaAbs(m)); R.strzalyKto.push(kto);
  }
}
const minutaAbs = (m: MeczLive) => m.polowa === 1 ? Math.min(45, m.min) : m.polowa === 3 ? Math.min(105, m.min) : m.min;

/** „90+3'” → 93, „45+2'” → 47 (minuta bezwzględna, jak w m.gole). */
const minAbs = (t: string) => { const [a, b] = t.replace("'", "").split("+"); return (parseInt(a) || 0) + (parseInt(b) || 0); };
/** Skróty meczu: gole, karne, czerwone kartki, słupki, obrony i groźne okazje — z wagą (do sortowania „najważniejsze”). */
export function skrotyMeczu(s: StanGry, m: MeczLive): MomentSkrotu[] {
  const out: MomentSkrotu[] = [];
  const nazwa = (id: string) => s.kluby[id]?.nazwa ?? "";
  for (const k of m.skroty ?? []) {
    const z = k.sek.find((p) => p.zdarzenie === "gol" || p.zdarzenie === "slupek" || p.zdarzenie === "obrona" || p.zdarzenie === "karny");
    const typ: MomentSkrotu["typ"] = k.gol ? "gol" : z?.zdarzenie === "slupek" ? "slupek" : z?.zdarzenie === "obrona" ? "obrona" : z?.zdarzenie === "karny" ? "karny" : "okazja";
    const tytul = typ === "gol" ? "Gol" : typ === "slupek" ? "Obramowanie bramki" : typ === "obrona" ? "Interwencja bramkarza" : typ === "karny" ? "Rzut karny" : "Groźna akcja";
    let tekst = k.tekst.replace(/^\S*\p{Extended_Pictographic}\S*\s*/u, "").replace(/^GO+L!\s*/i, "").replace(/\s*— trybuny szaleją!?$/, "");
    if (/^Groźna akcja$|^Gol!$/.test(tekst)) tekst = typ === "obrona" ? "Strzał na bramkę — bramkarz na posterunku." : typ === "slupek" ? "Piłka odbija się od obramowania bramki." : "Groźnie pod bramką.";
    out.push({ min: k.min, typ, tytul, tekst, waga: typ === "gol" ? 10 : typ === "karny" ? 7 : typ === "slupek" ? 6 : typ === "obrona" ? 5 : 3, sek: k.sek.map((p) => ({ ...p })) });
  }
  // gole bez zapisanego toru (np. z rzutów karnych, po wznowieniu zapisu) — z listy goli
  for (const g of m.gole) {
    const mt = `${g.min}'`;
    if (out.some((o) => o.typ === "gol" && Math.abs(minAbs(o.min) - g.min) <= 1)) continue;
    const karny = g.typ === "karny" ? out.find((o) => o.typ === "karny" && Math.abs(minAbs(o.min) - g.min) <= 1) : undefined;
    if (karny) { karny.typ = "gol"; karny.tytul = "Gol z rzutu karnego"; karny.waga = 10; continue; }
    const z = s.zawodnicy[g.strzelec];
    out.push({ min: mt, typ: "gol", tytul: g.typ === "karny" ? "Gol z rzutu karnego" : g.typ === "samoboj" ? "Gol samobójczy" : "Gol", tekst: `${z ? `${z.imie} ${z.nazwisko}` : "?"} — ${nazwa(g.klubId)}`, waga: 10, strona: g.klubId === m.dom.klubId ? "dom" : "gosc" });
  }
  for (const k of m.kartki.filter((x) => x.typ === "czerwona")) {
    const z = s.zawodnicy[k.id];
    out.push({ min: `${k.min}'`, typ: "czerwona", tytul: "Czerwona kartka", tekst: `${z ? `${z.imie} ${z.nazwisko}` : "?"} (${nazwa(k.klubId)}) — ${k.opis}`, waga: 8, strona: k.klubId === m.dom.klubId ? "dom" : "gosc" });
  }
  for (const c of m.komentarz.filter((x) => x.typ === "var" && /nieuzna|anul|cofa|zmienia decyzj/i.test(x.tekst)).slice(0, 3)) {
    out.push({ min: c.min, typ: "var", tytul: "Interwencja VAR", tekst: c.tekst.replace(/^\S*\p{Extended_Pictographic}\S*\s*/u, ""), waga: 7, strona: c.strona });
  }
  const minN = (t: string) => { const [a, b] = t.replace("'", "").split("+"); return (parseInt(a) || 0) + (parseInt(b) || 0) / 100; };
  return out.sort((a, b) => minN(a.min) - minN(b.min));
}

/** Zmniejszenie heatmapy 12×8 do 6×4 (zapis w stanie gry). */
function zmniejsz(a: number[]): number[] {
  const out = Array(SIATKA_ZAW.kol * SIATKA_ZAW.wier).fill(0);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) out[Math.floor(y / 2) * 6 + Math.floor(x / 2)] += a[y * 12 + x] ?? 0;
  const mx = Math.max(1, ...out); return out.map((v) => Math.round((v / mx) * 99));
}

/** Analiza meczu (z meczu na żywo — w trakcie albo po końcu). */
export function analizaMeczu(s: StanGry, m: MeczLive, nazwa?: string): AnalizaMeczu {
  const R = m.realizm;
  const strzaly: StrzalAnalizy[] = m.staty.strzaly.map((p, i) => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, xg: Math.round(p.xg * 100) / 100, gol: p.gol, strona: p.strona, min: R?.strzalyMin[i] ?? 0, kto: R?.strzalyKto[i] ?? null }));
  const cieploZaw: Record<string, number[]> = {};
  for (const [id, a] of Object.entries(m.cieploZaw ?? {})) if (a.some((v) => v > 0)) cieploZaw[id] = zmniejsz(a);
  const kontakty: Record<string, number> = {};
  for (const id of [...m.dom.zagrali, ...m.gosc.zagrali]) if (m.dotkniecia[id]) kontakty[id] = m.dotkniecia[id];
  const skroty = skrotyMeczu(s, m).map((k) => ({ ...k, sek: k.sek?.slice(0, 14).map((p) => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, ...(p.h ? { h: Math.round(p.h * 10) / 10 } : {}), ...(p.zdarzenie ? { zdarzenie: p.zdarzenie } : {}), ...(p.nosnik ? { nosnik: p.nosnik } : {}) })) }));
  return {
    wersja: 1, sezon: s.sezon, kolejka: s.kolejka, dom: m.dom.klubId, gosc: m.gosc.klubId, gd: m.gd, gg: m.gg, nazwa: nazwa ?? m.puchar?.nazwa,
    cieplo: { dom: [...(m.cieplo?.dom ?? Array(96).fill(0))], gosc: [...(m.cieplo?.gosc ?? Array(96).fill(0))] }, cieploZaw, strzaly,
    xg: [Math.round(m.staty.xg[0] * 100) / 100, Math.round(m.staty.xg[1] * 100) / 100], strefy: analizaStref(m), skroty, kartkiSztabu: R?.kartkiSztabu.length ? [...R.kartkiSztabu] : undefined,
    kontakty, zagrali: { dom: [...m.dom.zagrali], gosc: [...m.gosc.zagrali] }, pogoda: R?.pogoda ? `${R.pogoda.nazwa}${R.pogoda.temp != null ? `, ${R.pogoda.temp}°C` : ""}` : undefined,
  };
}

type ZAnalizami = StanGry & { analizyMeczow?: AnalizaMeczu[] };
/** Zapis analizy zakończonego meczu w stanie gry (ostatnie 12; ten sam mecz — nadpisany). */
export function zapiszAnalize(s: StanGry, m: MeczLive, oprawa?: string) {
  try {
    const a = analizaMeczu(s, m); if (oprawa) a.oprawa = oprawa;
    const x = s as ZAnalizami;
    const lista = (x.analizyMeczow ??= []).filter((b) => !(b.sezon === a.sezon && b.kolejka === a.kolejka && b.dom === a.dom && b.gosc === a.gosc));
    lista.unshift(a); x.analizyMeczow = lista.slice(0, MAX_ANALIZ);
  } catch { /* analiza to dodatek — błąd nie blokuje zapisu wyniku */ }
}

/** Analiza zapisana dla wyniku (Terminarz → relacja). Dopasowanie po parze klubów, wyniku i sezonie. */
export function analizaDlaWyniku(s: StanGry, w: Pick<Wynik, "dom" | "gosc" | "gd" | "gg">): AnalizaMeczu | undefined {
  return (s as ZAnalizami).analizyMeczow?.find((a) => a.dom === w.dom && a.gosc === w.gosc && a.gd === w.gd && a.gg === w.gg && a.sezon === s.sezon);
}

/** Kartki sztabu z obejrzanego meczu (dla generatora dyscypliny): undefined — meczu nie oglądano (los jak dotąd). */
export function kartkiSztabuZMeczu(s: StanGry, w: Pick<Wynik, "dom" | "gosc" | "gd" | "gg">): KartkaSztabu[] | undefined {
  const a = analizaDlaWyniku(s, w); return a ? (a.kartkiSztabu ?? []) : undefined;
}

/** Przebieg xG w czasie: punkty [minuta, xG gospodarzy, xG gości] (narastająco). */
export function przebiegXg(a: Pick<AnalizaMeczu, "strzaly">, koniec = 90): [number, number, number][] {
  const pkt: [number, number, number][] = [[0, 0, 0]]; let d = 0, g = 0;
  for (const st of [...a.strzaly].sort((x, y) => x.min - y.min)) { pkt.push([st.min, d, g]); if (st.strona === "dom") d += st.xg; else g += st.xg; pkt.push([st.min, d, g]); }
  pkt.push([Math.max(koniec, pkt[pkt.length - 1][0]), d, g]);
  return pkt;
}

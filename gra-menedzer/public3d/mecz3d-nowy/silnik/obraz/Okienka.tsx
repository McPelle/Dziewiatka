// Małe okienka w prawym górnym rogu (plan meczu, pkt 16): porównanie dwóch zawodników przed stałym fragmentem i komunikaty taktyczne o rywalu.
// Dane wyłącznie z gry (umiejętności zawodników, styl drużyn w silniku); w powtórce i scence schowane.
import React, { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { TwarzWMeczu } from "./PortretMeczowy";
import type { StanGry } from "../../../../src/engine/types";
import type { Styl, Umiejetnosci } from "../gra/model";
import type { OdgrywaczGra } from "../odgrywaczGra";

interface Porownanie { rodzaj: "para"; tytul: string; a: string; b: string; wiersze: { co: string; a: number; b: number }[] }
interface Komunikat { rodzaj: "taktyka"; tytul: string; tekst: string }
type Okno = (Porownanie | Komunikat) & { do: number };
const sr = (...q: number[]) => Math.round(q.reduce((a, b) => a + b, 0) / q.length);
const OPISY: [keyof Styl, 1 | -1, string][] = [["tempo", 1, "Rywal przyspiesza grę"], ["tempo", -1, "Rywal zwalnia i trzyma piłkę"], ["dlugie", 1, "Rywal gra długimi podaniami"], ["dlugie", -1, "Rywal rozgrywa krótko od tyłu"], ["skrzydla", 1, "Rywal atakuje skrzydłami"], ["skrzydla", -1, "Rywal pcha się środkiem"], ["kontra", 1, "Rywal czeka na kontry"], ["szerokosc", 1, "Rywal rozciąga grę"], ["szerokosc", -1, "Rywal zwęża grę"]];

/** Co pokazać w tej chwili gry (czysta funkcja — do testów). */
export function oknoStalego(od: OdgrywaczGra): Porownanie | null {
  const g = od.g, w = g.wzn; if (g.faza !== "wznowienie" || !w || g.seria) return null; const kto = w.kto, br = g.bramkarz((1 - w.sd) as 0 | 1), u = (z: { u: Umiejetnosci }) => z.u; if (!br) return null;
  if (w.typ === "karny") return { rodzaj: "para", tytul: "RZUT KARNY", a: kto.id, b: br.id, wiersze: [{ co: "karne / refleks", a: u(kto).karne, b: u(br).ref }, { co: "opanowanie / 1 na 1", a: u(kto).opan, b: u(br).jeden }] };
  if (w.typ === "wolny" && w.posredni && w.dg <= 34) return { rodzaj: "para", tytul: "WOLNY POŚREDNI · NAJPIERW PODAJ", a: kto.id, b: br.id, wiersze: [{ co: "podanie / refleks", a: u(kto).podK, b: u(br).ref }] };
  if (w.typ === "wolny" && w.dg <= 28) return { rodzaj: "para", tytul: `WOLNY · ${Math.round(w.dg)} M`, a: kto.id, b: br.id, wiersze: [{ co: "wolne / refleks", a: u(kto).wolne, b: u(br).ref }, { co: "technika / skok", a: u(kto).tech, b: u(br).skocz }] };
  if (w.typ === "rozny") { const at = g.na(w.sd).filter((z) => !z.br && z !== kto), ob = g.na((1 - w.sd) as 0 | 1).filter((z) => !z.br), gl = (z: (typeof at)[0]) => sr(z.u.glow, z.u.skocz) + (z.wzrost - 180) * 0.5, a = at.sort((p, q) => gl(q) - gl(p))[0], b = ob.sort((p, q) => gl(q) - gl(p))[0]; if (!a || !b) return null; return { rodzaj: "para", tytul: "RZUT ROŻNY · GŁOWA", a: a.id, b: b.id, wiersze: [{ co: "gra głową", a: a.u.glow, b: b.u.glow }, { co: "wzrost", a: a.wzrost, b: b.wzrost }] }; }
  return null;
}
/** Zmiana stylu rywala: największa różnica od ostatniego komunikatu. */
export function zmianaStylu(byl: Styl, jest: Styl): string | null { let naj: string | null = null, m = 0.45; for (const [k, zn, t] of OPISY) { const d = ((jest[k] ?? 0) - (byl[k] ?? 0)) * zn; if (d > m) { m = d; naj = t; } } return naj; }

/** Rywal przestawił obronę pod grę gracza (silnik/gra: uczSie) — jedno zdanie na zmianę. */
export function nauczylSie(a: { bok: number; glebiej: number; podwaja: number }, bylo: Set<string>): string | null { for (const [k, v, t] of [["bok", Math.abs(a.bok), "Rywal zagęszcza stronę, którą atakujesz"], ["glebiej", a.glebiej, "Rywal cofa obronę przed prostopadłymi"], ["podwaja", a.podwaja, "Rywal podwaja krycie dryblującego"]] as const) { if (v > 0.38 && !bylo.has(k)) { bylo.add(k); return t; } if (v < 0.15) bylo.delete(k); } return null; }

export function Okienka({ s, moja }: { s: StanGry; moja: 0 | 1 | null }) {
  const [okno, setOkno] = useState<Okno | null>(null), st = useRef({ klucz: "", styl: null as Styl | null, okno: null as Okno | null, spr: 0, nauka: new Set<string>() });
  useEffect(() => { const t = setInterval(() => { const od = (globalThis as unknown as { __boisko?: OdgrywaczGra }).__boisko, q = st.current, teraz = Date.now(), daj = (o: Okno | null) => { q.okno = o; setOkno(o); }; if (!od?.g || od.przerwy.wScence) { if (q.okno) daj(null); return; } if (q.okno && teraz > q.okno.do) daj(null);
    const w = od.g.wzn, kl = w ? `${w.typ}|${w.od}` : ""; if (w && kl !== q.klucz) { q.klucz = kl; const p = oknoStalego(od); if (p) return daj({ ...p, do: teraz + 5200 }); }
    if (moja === null || od.o.m.min < 5) return; const S = od.g.dr[1 - moja].styl; if (!q.styl) { q.styl = { ...S }; return; } if (teraz - q.spr < 20000) return; q.spr = teraz; const ad = (od.g as { adapt?: { bok: number; glebiej: number; podwaja: number } }).adapt, n = q.okno || !ad ? null : nauczylSie(ad, q.nauka); /* hala i plaża: własne silniki, bez uczenia się rywala */ if (n) { daj({ rodzaj: "taktyka", tytul: `${od.o.m.min}' · TAKTYKA`, tekst: n, do: teraz + 5500 }); return; } const z = zmianaStylu(q.styl, S); if (z && !q.okno) { q.styl = { ...S }; daj({ rodzaj: "taktyka", tytul: `${od.o.m.min}' · TAKTYKA`, tekst: z, do: teraz + 5500 }); } }, 250); return () => clearInterval(t); }, [s, moja]);
  if (!okno) return null; const naz = (id: string) => s.zawodnicy[id]?.nazwisko ?? "", ramka = { position: "absolute" as const, right: 10, top: 60, width: 176, backgroundColor: "rgba(9,18,32,0.86)", borderRadius: 5, borderLeftWidth: 2, borderLeftColor: "#f4c430", paddingHorizontal: 8, paddingVertical: 6 }, bialy = { color: "#fff", fontWeight: "700" as const };
  if (okno.rodzaj === "taktyka") return <View pointerEvents="none" style={ramka} testID="okienko-taktyka"><Text style={{ color: "#f4c430", fontSize: 10, fontWeight: "800", letterSpacing: 0.8 }}>{okno.tytul}</Text><Text style={{ ...bialy, fontSize: 12, marginTop: 2 }}>{okno.tekst}</Text></View>;
  return <View pointerEvents="none" style={ramka} testID="okienko-porownanie"><Text style={{ color: "#f4c430", fontSize: 10, fontWeight: "800", letterSpacing: 0.8 }}>{okno.tytul}</Text>
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4 }}>{[okno.a, okno.b].map((id, i) => <View key={id} style={{ flexDirection: i ? "row-reverse" : "row", alignItems: "center", gap: 5, maxWidth: 80 }}>{s.zawodnicy[id] ? <TwarzWMeczu s={s} z={s.zawodnicy[id]} rozmiar={26} /> : null}<Text numberOfLines={1} style={{ ...bialy, fontSize: 10, maxWidth: 50 }}>{naz(id)}</Text></View>)}</View>
    {okno.wiersze.map((q) => { const m = Math.max(q.a, q.b, 1), cm = q.co === "wzrost", w = (v: number) => `${Math.round(cm ? 100 * Math.max(0.1, (v - 160) / 45) : v)}%` as `${number}%`; return <View key={q.co} style={{ marginTop: 4 }}><View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={{ ...bialy, fontSize: 10, opacity: q.a >= m ? 1 : 0.65 }}>{Math.round(q.a)}</Text><Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 10 }}>{q.co}</Text><Text style={{ ...bialy, fontSize: 10, opacity: q.b >= m ? 1 : 0.65 }}>{Math.round(q.b)}</Text></View>
      <View style={{ flexDirection: "row", gap: 3, marginTop: 1 }}><View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "flex-end" }}><View style={{ width: w(q.a), height: 3, borderRadius: 2, backgroundColor: q.a >= q.b ? "#5bd08a" : "#d9a441" }} /></View><View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.18)" }}><View style={{ width: w(q.b), height: 3, borderRadius: 2, backgroundColor: q.b >= q.a ? "#5bd08a" : "#d9a441" }} /></View></View></View>; })}
  </View>;
}

// EKRAN SKŁADÓW (PLAN_MECZ3D pkt 1): dwa boiska obok siebie, na każdym jedenaście kart w ustawieniu, herby, trenerzy i przycisk „Graj”. Stoi tam, gdzie dotąd był
// ciemny ekran „Przygotowuję mecz…”: scena buduje się pod spodem, pasek pokazuje jej prawdziwe etapy, a „Graj” zapala się, gdy stadion stoi. Bez dotknięcia mecz rusza
// sam po 6 s (oglądany mecz nie czeka na nikogo). Dane te same co plansza TV (planszaSkladuTV), twarze z ui/Twarz, herby z ui/Herb. Hala i plaża mają własną planszę.
// To jedyne miejsce ze składami przed meczem: niebieskie plansze składów z sekwencji TV są wtedy pomijane (podlaczenie/laty.mjs), a „Graj” zastępuje napis „Rozpocznij mecz”.
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Herb } from "../../../../src/ui/Herb";
import { TwarzSztabu } from "../../../../src/ui/Twarz";
import { TwarzWMeczu } from "./PortretMeczowy";
import { planszaSkladuTV, type PlanszaSkladuTV } from "../../../../src/engine/realizmMeczu/oprawaTV";
import { oprawaRozgrywek } from "../../../../src/engine/realizmMeczu";
import { dnaTreneraKlubu } from "../../../../src/engine/generatorAkcji/trenerAI";
import type { MeczLive } from "../../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../../src/engine/types";
import { zacznijPrzedmecz } from "../../../../src/ui/mecz3d/przedmecz/flaga";
import { uzyjRamy } from "./rama";
import { zaslonaSkladow } from "./dobudowa";

/** Etapy budowy sceny (MeczGrany3D: `faza`) i jaka część pracy jest za nami — z pomiaru startu na profilu telefonu. */
const ETAPY: Record<string, [number, string]> = { start: [0.03, "Wczytuję mecz"], modele: [0.1, "Zawodnicy wychodzą z szatni"], renderer: [0.12, "Kamery na stanowiska"], stadion: [0.3, "Stadion i trybuny"], postacie: [0.46, "Drużyny w tunelu"], sedziowie: [0.5, "Sędziowie sprawdzają siatki"], ludzie: [0.9, "Ławki, służby i kibice na miejsca"], shadery: [0.98, "Światła na murawę"] };
/** Te same etapy w hali i na plaży. */
const ETAPY_FP: Record<"futsal" | "plaza", Record<string, string>> = { futsal: { stadion: "Hala i trybuny", postacie: "Drużyny na parkiet", sedziowie: "Sędziowie sprawdzają bramki", shadery: "Światła na parkiet" }, plaza: { stadion: "Arena i trybuny", postacie: "Drużyny na piasek", sedziowie: "Sędziowie sprawdzają bramki", shadery: "Ostatnie poprawki piasku" } };
const SAM_PO = 6000;
const KOLEJ = Object.keys(ETAPY);
interface Stan { etap: string; /** ile z następnego etapu już zrobione (0–1): osoby i kroki otoczenia po kolei */ czesc: number; gotowe: boolean; ruszyl: boolean; /** nad ekranem stoją jeszcze plansze TV (zapowiedź, rezerwowi, sędziowie) */ plansze: boolean; /** ekran jest na stronie */ widac: boolean }
let stan: Stan = { etap: "start", czesc: 0, gotowe: false, ruszyl: false, plansze: false, widac: false }; const sluchacze = new Set<() => void>(), ustaw = (z: Partial<Stan>) => { stan = { ...stan, ...z }; for (const f of sluchacze) f(); };
let puszcza: (() => void) | null = null, start: (() => void) | null = null; const chwila = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
export const ekranSkladow = {
  nowy() { puszcza = null; ustaw({ etap: "start", czesc: 0, gotowe: false, ruszyl: false }); },
  /** Sekwencja plansz TV nad ekranem: odliczanie do meczu zaczyna się dopiero po niej. */ plansze(b: boolean) { if (stan.plansze !== b) ustaw({ plansze: b }); },
  etap(n: string) { if (n in ETAPY) ustaw({ etap: n, czesc: 0 }); },
  /** Postęp w środku etapu: `n` z `ile` osób albo kroków. */
  postep(n: number, ile: number) { const c = Math.min(1, n / Math.max(1, ile)); if (Math.abs(c - stan.czesc) > 0.02 || (c === 1 && stan.czesc < 1)) ustaw({ czesc: c }); },
  /** Scena gotowa: czeka na „Graj” albo 6 s od chwili, gdy zeszły plansze TV. */
  async czekaj(anulowano: () => boolean, stoi: () => boolean): Promise<void> {
    while (stoi() && !anulowano()) await chwila(120); /* scena bywa gotowa jeszcze pod przedmeczem */ ustaw({ etap: "shadery", gotowe: true }); while (stan.plansze && !anulowano()) await chwila(120);
    await new Promise<void>((ok) => { const t = setInterval(() => { if (anulowano()) koniec(); }, 250), sam = setTimeout(() => koniec(), SAM_PO), koniec = () => { clearInterval(t); clearTimeout(sam); puszcza = null; ustaw({ ruszyl: true }); if (!anulowano()) start?.(); ok(); }; puszcza = koniec; });
  },
};
export const grajMecz = () => puszcza?.();
zaslonaSkladow(() => stan.widac && !stan.ruszyl);
/** Ile pracy za nami (0–1) i co się teraz dzieje: napis mówi o etapie, który trwa, a nie o skończonym. */
const postepBudowy = (st: Stan, dysc?: "futsal" | "plaza"): [number, string] => { const nast = KOLEJ[Math.min(KOLEJ.length - 1, KOLEJ.indexOf(st.etap) + 1)], [a] = ETAPY[st.etap], [b, opis] = ETAPY[nast]; return [a + (b - a) * st.czesc, (dysc && ETAPY_FP[dysc][nast]) || opis]; };
const uzyjStanu = () => useSyncExternalStore((f) => { sluchacze.add(f); return () => { sluchacze.delete(f); }; }, () => stan, () => stan);
/** Start meczu z przycisku „Graj” zamiast osobnego napisu „Rozpocznij mecz”; `children` — dawny przycisk, gdy ekranu składów nie ma (np. wyłączony przedmecz). */
export function StartZeSkladow({ graj, children }: { graj: () => void; children?: React.ReactNode }) {
  const st = uzyjStanu(), [dlugo, setDlugo] = useState(false), g = useRef(graj); g.current = graj;
  useEffect(() => { const f = () => g.current(); start = f; return () => { if (start === f) start = null; }; }, []);
  useEffect(() => { setDlugo(false); if (st.widac) return; const t = setTimeout(() => setDlugo(true), 1500); return () => clearTimeout(t); }, [st.widac]);
  return !st.widac && dlugo ? <>{children}</> : null;
}
/** Miejsca kart: linie ustawienia w równych kolumnach, w linii równe odstępy — karty nigdy na siebie nie nachodzą. Zwraca rozmiar karty i środki [głębokość, bok]. */
export function rozkladKart(xi: { x: number; y: number }[], w: number, h: number): { kw: number; kh: number; m: [number, number][] } {
  const linie: { i: number; x: number; y: number }[][] = []; for (const z of xi.map((q, i) => ({ i, x: q.x, y: q.y })).sort((a, b) => a.y - b.y || a.x - b.x)) { const l = linie[linie.length - 1]; if (l && z.y - l[0].y <= 9 && !l.some((q) => Math.abs(q.x - z.x) < 8)) l.push(z); else linie.push([z]); }
  const K = linie.length, n = Math.max(...linie.map((l) => l.length)), kh = Math.min(h / n - 5, (w / K - 7) * 1.2, 124), kw = kh / 1.2, m: [number, number][] = [];
  linie.forEach((l, k) => { l.sort((a, b) => a.x - b.x); const X = kw / 2 + 5 + (k / Math.max(1, K - 1)) * (w - kw - 10), sr = l.reduce((s, q) => s + q.y, 0) / l.length, odst = Math.min((h - 4) / l.length, h * 0.36), luz = Math.max(0, w / K - kw - 4) * 0.45;
    l.forEach((q, j) => { m[q.i] = [Math.min(w - kw / 2 - 3, Math.max(kw / 2 + 3, X + Math.min(1, Math.max(-1, (q.y - sr) / 7)) * luz)), h / 2 + (j - (l.length - 1) / 2) * odst + (l.length === 1 ? ((q.x - 50) / 100) * h * 0.5 : 0)]; }); });
  return { kw, kh, m };
}

const jasny = (h: string) => { const n = parseInt(h.replace("#", "").slice(0, 6), 16) || 0; return (((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255 > 0.58; };
const F = "system-ui, -apple-system, 'Segoe UI', sans-serif";
/** Jedno boisko: gospodarze atakują w prawo, goście w lewo; `w`, `h` — piksele pola gry. */
function Boisko({ s, pl, w, h, sd, kolor }: { s: StanGry; pl: PlanszaSkladuTV; w: number; h: number; sd: 0 | 1; kolor: [string, string] }) {
  const { kw, kh, m } = useMemo(() => rozkladKart(pl.xi, w, h), [pl, w, h]), napis = jasny(kolor[0]) ? "#10151d" : "#ffffff";
  return <div style={{ position: "relative", width: w, height: h, borderRadius: 8, overflow: "hidden", background: "repeating-linear-gradient(90deg, #2c7a35 0 12.5%, #2f8439 12.5% 25%)", boxShadow: "inset 0 0 40px rgba(0,0,0,.35)" }}>
    <svg width={w} height={h} viewBox="0 0 105 68" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, transform: sd ? "scaleX(-1)" : undefined }} fill="none" stroke="rgba(255,255,255,.55)" strokeWidth={0.45}><rect x={2} y={2} width={101} height={64} /><path d="M2 14h16v40H2M2 25h5.5v18H2M103 2v64" /><path d="M18 27a9.15 9.15 0 0 1 0 14M103 24.8a9.15 9.15 0 0 0 0 18.4" /></svg>
    {pl.xi.map((z, i) => { const X = sd ? w - m[i][0] : m[i][0], Y = sd ? h - m[i][1] : m[i][1], zw = s.zawodnicy[z.id], dl = z.nazwisko.length, bram = i === 0, fs = Math.max(9, Math.min(kw * 0.18, (kw * 1.5) / Math.max(6, dl))), sc = Math.min(1, (kw - 5) / (dl * fs * 0.72)); // długie nazwisko: litery węższe, nie mniejsze niż 9 px
      return <div key={z.id} style={{ position: "absolute", left: X - kw / 2, top: Y - kh / 2, width: kw, height: kh, borderRadius: 6, overflow: "hidden", background: bram ? "linear-gradient(170deg, #3a4454, #1a222e)" : `linear-gradient(170deg, ${kolor[0]}, color-mix(in srgb, ${kolor[0]} 70%, #0b1422))`, border: "1px solid rgba(255,255,255,.5)", boxShadow: "0 3px 9px rgba(0,0,0,.45)", animation: `karta3d .34s ${0.12 + (z.y / 100) * 0.7 + (i % 4) * 0.04}s both cubic-bezier(.2,.9,.3,1.15)` }}>
        <div style={{ position: "absolute", left: 4, top: 1, zIndex: 1, color: bram ? "#fff" : napis, font: `800 ${kw * 0.27}px ${F}`, textShadow: bram || napis === "#ffffff" ? "0 0 3px rgba(0,0,0,.85), 0 1px 2px rgba(0,0,0,.6)" : "0 0 3px #fff, 0 0 4px #fff, 0 0 5px #fff" /* cyfra na obrazku twarzy zostaje czytelna */ }}>{z.nr || ""}</div>{z.k ? <div style={{ position: "absolute", right: 3, top: 3, width: kw * 0.2, height: kw * 0.2, borderRadius: 2, background: "#f4c430", color: "#111", font: `800 ${kw * 0.15}px/${kw * 0.2}px ${F}`, textAlign: "center" }}>K</div> : null}
        <div style={{ position: "absolute", left: kw * 0.23, top: kh * 0.12, width: kw * 0.72, height: kw * 0.72 }}>{zw ? <TwarzWMeczu s={s} z={zw} rozmiar={Math.round(kw * 0.72)} /> : null}</div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: Math.round(kh * 0.225), background: "rgba(8,16,30,.92)", borderTop: `1.5px solid ${kolor[1]}`, overflow: "hidden" }}><span style={{ position: "absolute", left: "50%", top: "50%", transform: `translate(-50%, -50%) scaleX(${sc.toFixed(3)})`, color: "#fff", font: `800 ${fs.toFixed(1)}px/1 ${F}`, whiteSpace: "nowrap" }}>{z.nazwisko.toLocaleUpperCase("pl-PL")}</span></div>
      </div>; })}
  </div>;
}

const Pasek = ({ ile }: { ile: number }) => <div style={{ height: 5, borderRadius: 3, background: "rgba(255,255,255,.14)", overflow: "hidden" }}><div data-testid="postep-meczu" style={{ width: `${Math.round(ile * 100)}%`, height: "100%", background: "linear-gradient(90deg, #f5be3c, #ffdf8a)", transition: "width .5s ease-out" }} /></div>;
/** Hala i plaża: napis i pasek postępu na kurtynie (plansze składów ma tam transmisja meczu). */
export function PostepObiektu({ dysc }: { dysc?: "futsal" | "plaza" }) {
  const st = uzyjStanu(), [ile, opis] = postepBudowy(st, dysc);
  return <div data-testid="kurtyna-obiektu" style={{ width: "min(320px, 60%)", fontFamily: F, userSelect: "none", textAlign: "center" }}><div style={{ color: "#fff", font: `800 15px ${F}`, letterSpacing: 0.6, marginBottom: 6 }}>Przygotowuję mecz</div><div style={{ font: `700 12px ${F}`, color: "#cfd8e3", marginBottom: 8 }}>{opis}</div><Pasek ile={ile} /></div>;
}

export function EkranSkladow({ s, m, stroje }: { s: StanGry; m: MeczLive; stroje: [[string, string], [string, string]] }) {
  const st = uzyjStanu();
  useEffect(() => { const cisza = zacznijPrzedmecz(); ustaw({ widac: true }); return () => { ustaw({ widac: false }); setTimeout(cisza, 400); }; }, []); // belka wyniku i napisy TV milczą, dopóki stoi ekran składów
  const d = useMemo(() => { try { const op = oprawaRozgrywek(s, m); return { op: op as unknown as { nazwa?: string; etap?: string; kolejka?: string } | null, pl: [planszaSkladuTV(s, m, "dom", op as never), planszaSkladuTV(s, m, "gosc", op as never)] as [PlanszaSkladuTV, PlanszaSkladuTV] }; } catch { return null; } }, [s, m]);
  const [ref, R] = uzyjRamy(), [zostalo, setZostalo] = useState(Math.ceil(SAM_PO / 1000));
  useEffect(() => { if (!st.gotowe || st.plansze) return; const t0 = performance.now(), t = setInterval(() => setZostalo(Math.max(0, Math.ceil((SAM_PO - (performance.now() - t0)) / 1000))), 200); return () => clearInterval(t); }, [st.gotowe, st.plansze]);
  if (!d || d.pl[0].xi.length < 7 || d.pl[1].xi.length < 7) return <div ref={ref} style={{ color: "#cfd8e3", font: `800 14px ${F}`, letterSpacing: 1 }}>Przygotowuję mecz…</div>;
  const W = R.w, H = R.h, pion = H > W, bok = Math.max(12, W * 0.02, R.lewo, R.prawo), naglowek = 46, stopka = 52 + Math.max(0, R.dol - 8), pole: [number, number] = pion ? [W - 2 * bok, (H - naglowek - stopka - 3 * 40 - 20) / 2] : [(W - 2 * bok - 14) / 2, H - naglowek - stopka - 14], [ile, opis] = postepBudowy(st);
  const wiersz = (i: 0 | 1) => { const pl = d.pl[i], kl = s.kluby[pl.klubId]; return <div style={{ display: "flex", alignItems: "center", gap: 9, flexDirection: i && !pion ? "row-reverse" : "row", height: naglowek - 6, width: pole[0], boxSizing: "border-box", paddingLeft: i ? 0 : Math.max(0, 82 - bok) /* przycisk „Mecz” */, color: "#fff", textAlign: i && !pion ? "right" : "left" }}>
    {kl ? <Herb klub={kl} rozmiar={36} /> : null}<div style={{ flex: 1, minWidth: 0 }}><div style={{ font: `800 17px ${F}`, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{pl.nazwa}</div><div style={{ font: `600 11.5px ${F}`, color: "#b9c6d6" }}>Ustawienie {pl.formacja}</div></div>
    <div style={{ display: "flex", alignItems: "center", gap: 7, flexDirection: i && !pion ? "row-reverse" : "row" }}><TwarzSztabu s={s} klubId={pl.klubId} osobaId={`trener-${pl.klubId}`} rola="trener" rozmiar={32} seed={pl.trener} dna={dnaTreneraKlubu(s, pl.klubId)} /><div><div style={{ font: `700 12px ${F}`, whiteSpace: "nowrap" }}>{pl.trener}</div><div style={{ font: `600 10.5px ${F}`, color: "#b9c6d6" }}>Trener</div></div></div></div>; };
  return <div ref={ref} data-testid="ekran-skladow" style={{ position: "absolute", inset: 0, background: "radial-gradient(120% 90% at 50% 0%, #17304a, #0b1622 70%)", padding: `6px ${bok}px 0`, boxSizing: "border-box", fontFamily: F, userSelect: "none" }}>
    <style>{"@keyframes karta3d{from{opacity:0;transform:translateY(14px) scale(.86)}to{opacity:1;transform:none}}@keyframes puls3d{50%{box-shadow:0 0 0 7px rgba(245,190,60,0)}}"}</style>
    <div style={{ display: "flex", flexDirection: pion ? "column" : "row", gap: 14, justifyContent: "center" }}>{([0, 1] as const).map((i) => <div key={i}>{wiersz(i)}<Boisko s={s} pl={d.pl[i]} w={pole[0]} h={pole[1]} sd={pion ? 0 : i} kolor={stroje[i]} /></div>)}</div>
    <div style={{ display: "flex", alignItems: "center", gap: 14, height: stopka - 6, marginTop: 3 }}>
      <div style={{ flex: 1 }}><div style={{ font: `700 12px ${F}`, color: "#cfd8e3", marginBottom: 5 }}>{st.gotowe ? "Stadion gotowy" : opis}</div><Pasek ile={st.gotowe ? 1 : ile} /></div>
      <button data-testid="graj-mecz" disabled={!st.gotowe || st.ruszyl} onClick={grajMecz} onPointerDown={(e) => { e.stopPropagation(); grajMecz(); }} style={{ minWidth: 168, height: 42, borderRadius: 9, border: 0, font: `800 17px ${F}`, letterSpacing: 0.4, color: st.gotowe ? "#171003" : "rgba(255,255,255,.45)", background: st.gotowe ? "linear-gradient(180deg, #ffd766, #eda91f)" : "rgba(255,255,255,.1)", boxShadow: st.gotowe ? "0 0 0 0 rgba(245,190,60,.6)" : "none", animation: st.gotowe && !st.ruszyl ? "puls3d 1.3s infinite" : "none", cursor: st.gotowe ? "pointer" : "default" }}>{st.gotowe ? `Graj (${zostalo})` : "Graj"}</button>
    </div>
  </div>;
}

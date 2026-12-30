// EKRAN SKŁADÓW (PLAN_MECZ3D pkt 1): dwa boiska obok siebie, na każdym jedenaście kart w ustawieniu, herby, trenerzy i przycisk „Graj”. Stoi tam, gdzie dotąd był
// ciemny ekran „Przygotowuję mecz…”: scena buduje się pod spodem, pasek pokazuje jej prawdziwe etapy, a „Graj” zapala się, gdy stadion stoi. Bez dotknięcia mecz rusza
// sam po 6 s (oglądany mecz nie czeka na nikogo). Dane te same co plansza TV (planszaSkladuTV), twarze z ui/Twarz, herby z ui/Herb. Hala i plaża mają własną planszę.
import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Herb } from "../../../../src/ui/Herb";
import { TwarzSztabu, TwarzZawodnika } from "../../../../src/ui/Twarz";
import { planszaSkladuTV, type PlanszaSkladuTV } from "../../../../src/engine/realizmMeczu/oprawaTV";
import { oprawaRozgrywek } from "../../../../src/engine/realizmMeczu";
import { dnaTreneraKlubu } from "../../../../src/engine/generatorAkcji/trenerAI";
import type { MeczLive } from "../../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../../src/engine/types";

/** Etapy budowy sceny (MeczGrany3D: `faza`) i jaka część pracy jest za nami — z pomiaru startu na profilu telefonu. */
const ETAPY: Record<string, [number, string]> = { start: [0.04, "Wczytuję mecz"], modele: [0.18, "Zawodnicy wychodzą z szatni"], renderer: [0.24, "Kamery na stanowiska"], stadion: [0.52, "Stadion i trybuny"], postacie: [0.74, "Drużyny w tunelu"], sedziowie: [0.8, "Sędziowie sprawdzają siatki"], shadery: [0.96, "Światła na murawę"] };
const SAM_PO = 6000;
interface Stan { etap: string; gotowe: boolean; ruszyl: boolean }
let stan: Stan = { etap: "start", gotowe: false, ruszyl: false }; const sluchacze = new Set<() => void>(), ustaw = (z: Partial<Stan>) => { stan = { ...stan, ...z }; for (const f of sluchacze) f(); };
let puszcza: (() => void) | null = null;
export const ekranSkladow = {
  nowy() { puszcza = null; stan = { etap: "start", gotowe: false, ruszyl: false }; for (const f of sluchacze) f(); },
  etap(n: string) { if (n in ETAPY) ustaw({ etap: n }); },
  /** Scena gotowa: czeka na „Graj” albo 6 s. */
  async czekaj(anulowano: () => boolean, stoi: () => boolean): Promise<void> { while (stoi() && !anulowano()) await new Promise((ok) => setTimeout(ok, 120)); /* scena bywa gotowa jeszcze pod planszami przedmeczu */ ustaw({ etap: "shadery", gotowe: true }); await new Promise<void>((ok) => { const t = setInterval(() => { if (anulowano()) koniec(); }, 250), sam = setTimeout(() => koniec(), SAM_PO), koniec = () => { clearInterval(t); clearTimeout(sam); puszcza = null; ustaw({ ruszyl: true }); ok(); }; puszcza = koniec; }); },
};
export const grajMecz = () => puszcza?.();

const jasny = (h: string) => { const n = parseInt(h.replace("#", "").slice(0, 6), 16) || 0; return (((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255 > 0.58; };
const F = "system-ui, -apple-system, 'Segoe UI', sans-serif";
/** Jedno boisko: gospodarze atakują w prawo, goście w lewo; `w`, `h` — piksele pola gry. */
function Boisko({ s, pl, w, h, sd, kolor }: { s: StanGry; pl: PlanszaSkladuTV; w: number; h: number; sd: 0 | 1; kolor: [string, string] }) {
  const linie = [...new Set(pl.xi.map((z) => Math.round(z.y / 12)))].length, kw = Math.min(64, w / (linie + 1.15), h / 4.6), kh = kw * 1.2, napis = jasny(kolor[0]) ? "#10151d" : "#ffffff", ys = pl.xi.map((z) => z.y), yMin = Math.min(...ys), yMax = Math.max(...ys);
  return <div style={{ position: "relative", width: w, height: h, borderRadius: 8, overflow: "hidden", background: "repeating-linear-gradient(90deg, #2c7a35 0 12.5%, #2f8439 12.5% 25%)", boxShadow: "inset 0 0 40px rgba(0,0,0,.35)" }}>
    <svg width={w} height={h} viewBox="0 0 105 68" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, transform: sd ? "scaleX(-1)" : undefined }} fill="none" stroke="rgba(255,255,255,.55)" strokeWidth={0.45}><rect x={2} y={2} width={101} height={64} /><path d="M2 14h16v40H2M2 25h5.5v18H2M103 2v64" /><path d="M18 27a9.15 9.15 0 0 1 0 14M103 24.8a9.15 9.15 0 0 0 0 18.4" /></svg>
    {pl.xi.map((z, i) => { const u = (z.y - yMin) / Math.max(1, yMax - yMin), x = (kw * 0.62 + u * (w - kw * 1.3)) / w, X = (sd ? 1 - x : x) * w, bok = ((sd ? 100 - z.x : z.x) / 100 - 0.5) * 0.98 + 0.5, Y = kh * 0.56 + Math.min(1, Math.max(0, bok)) * (h - kh * 1.12), zw = s.zawodnicy[z.id], dl = z.nazwisko.length, bram = i === 0;
      return <div key={z.id} style={{ position: "absolute", left: X - kw / 2, top: Y - kh / 2, width: kw, height: kh, borderRadius: 6, overflow: "hidden", background: bram ? "linear-gradient(170deg, #3a4454, #1a222e)" : `linear-gradient(170deg, ${kolor[0]}, color-mix(in srgb, ${kolor[0]} 70%, #0b1422))`, border: "1px solid rgba(255,255,255,.5)", boxShadow: "0 3px 9px rgba(0,0,0,.45)", animation: `karta3d .34s ${0.12 + (z.y / 100) * 0.7 + (i % 4) * 0.04}s both cubic-bezier(.2,.9,.3,1.15)` }}>
        <div style={{ position: "absolute", left: 4, top: 1, color: bram ? "#fff" : napis, font: `800 ${kw * 0.27}px ${F}` }}>{z.nr || ""}</div>{z.k ? <div style={{ position: "absolute", right: 3, top: 3, width: kw * 0.2, height: kw * 0.2, borderRadius: 2, background: "#f4c430", color: "#111", font: `800 ${kw * 0.15}px/${kw * 0.2}px ${F}`, textAlign: "center" }}>K</div> : null}
        <div style={{ position: "absolute", left: kw * 0.2, top: kh * 0.12, width: kw * 0.72, height: kw * 0.72 }}>{zw ? <TwarzZawodnika s={s} z={zw} rozmiar={Math.round(kw * 0.72)} /> : null}</div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "1.5px 1px 2.5px", background: "rgba(8,16,30,.92)", borderTop: `1.5px solid ${kolor[1]}`, color: "#fff", font: `800 ${Math.min(kw * 0.175, (kw * 1.55) / Math.max(6, dl))}px ${F}`, textAlign: "center", whiteSpace: "nowrap" }}>{z.nazwisko.toLocaleUpperCase("pl-PL")}</div>
      </div>; })}
  </div>;
}

export function EkranSkladow({ s, m, stroje }: { s: StanGry; m: MeczLive; stroje: [[string, string], [string, string]] }) {
  const st = useSyncExternalStore((f) => { sluchacze.add(f); return () => { sluchacze.delete(f); }; }, () => stan, () => stan);
  const d = useMemo(() => { try { const op = oprawaRozgrywek(s, m); return { op: op as unknown as { nazwa?: string; etap?: string; kolejka?: string } | null, pl: [planszaSkladuTV(s, m, "dom", op as never), planszaSkladuTV(s, m, "gosc", op as never)] as [PlanszaSkladuTV, PlanszaSkladuTV] }; } catch { return null; } }, [s, m]);
  const [roz, setRoz] = useState<[number, number]>(() => [innerWidth, innerHeight]), [zostalo, setZostalo] = useState(Math.ceil(SAM_PO / 1000));
  useEffect(() => { const f = () => setRoz([innerWidth, innerHeight]); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);
  useEffect(() => { if (!st.gotowe) return; const t0 = performance.now(), t = setInterval(() => setZostalo(Math.max(0, Math.ceil((SAM_PO - (performance.now() - t0)) / 1000))), 200); return () => clearInterval(t); }, [st.gotowe]);
  if (!d || d.pl[0].xi.length < 7 || d.pl[1].xi.length < 7) return <div style={{ color: "#cfd8e3", font: `800 14px ${F}`, letterSpacing: 1 }}>Przygotowuję mecz…</div>;
  const [W, H] = roz, pion = H > W, bok = Math.max(12, W * 0.02), naglowek = 46, stopka = 52, pole: [number, number] = pion ? [W - 2 * bok, (H - naglowek - stopka - 3 * 40 - 20) / 2] : [(W - 2 * bok - 14) / 2, H - naglowek - stopka - 14], [ile, opis] = ETAPY[st.etap];
  const wiersz = (i: 0 | 1) => { const pl = d.pl[i], kl = s.kluby[pl.klubId]; return <div style={{ display: "flex", alignItems: "center", gap: 9, flexDirection: i && !pion ? "row-reverse" : "row", height: naglowek - 6, width: pole[0], color: "#fff", textAlign: i && !pion ? "right" : "left" }}>
    {kl ? <Herb klub={kl} rozmiar={36} /> : null}<div style={{ flex: 1, minWidth: 0 }}><div style={{ font: `800 17px ${F}`, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{pl.nazwa}</div><div style={{ font: `600 11.5px ${F}`, color: "#b9c6d6" }}>Ustawienie {pl.formacja}</div></div>
    <div style={{ display: "flex", alignItems: "center", gap: 7, flexDirection: i && !pion ? "row-reverse" : "row" }}><TwarzSztabu s={s} klubId={pl.klubId} osobaId={`trener-${pl.klubId}`} rola="trener" rozmiar={32} seed={pl.trener} dna={dnaTreneraKlubu(s, pl.klubId)} /><div><div style={{ font: `700 12px ${F}`, whiteSpace: "nowrap" }}>{pl.trener}</div><div style={{ font: `600 10.5px ${F}`, color: "#b9c6d6" }}>Trener</div></div></div></div>; };
  return <div data-testid="ekran-skladow" style={{ position: "absolute", inset: 0, background: "radial-gradient(120% 90% at 50% 0%, #17304a, #0b1622 70%)", padding: `6px ${bok}px 0`, boxSizing: "border-box", fontFamily: F, userSelect: "none" }}>
    <style>{"@keyframes karta3d{from{opacity:0;transform:translateY(14px) scale(.86)}to{opacity:1;transform:none}}@keyframes puls3d{50%{box-shadow:0 0 0 7px rgba(245,190,60,0)}}"}</style>
    <div style={{ display: "flex", flexDirection: pion ? "column" : "row", gap: 14, justifyContent: "center" }}>{([0, 1] as const).map((i) => <div key={i}>{wiersz(i)}<Boisko s={s} pl={d.pl[i]} w={pole[0]} h={pole[1]} sd={pion ? 0 : i} kolor={stroje[i]} /></div>)}</div>
    <div style={{ display: "flex", alignItems: "center", gap: 14, height: stopka - 6, marginTop: 3 }}>
      <div style={{ flex: 1 }}><div style={{ font: `700 12px ${F}`, color: "#cfd8e3", marginBottom: 5 }}>{st.gotowe ? "Stadion gotowy" : opis}</div><div style={{ height: 5, borderRadius: 3, background: "rgba(255,255,255,.14)", overflow: "hidden" }}><div data-testid="postep-meczu" style={{ width: `${Math.round((st.gotowe ? 1 : ile) * 100)}%`, height: "100%", background: "linear-gradient(90deg, #f5be3c, #ffdf8a)", transition: "width .5s ease-out" }} /></div></div>
      <button data-testid="graj-mecz" disabled={!st.gotowe || st.ruszyl} onClick={grajMecz} onPointerDown={(e) => { e.stopPropagation(); grajMecz(); }} style={{ minWidth: 168, height: 42, borderRadius: 9, border: 0, font: `800 17px ${F}`, letterSpacing: 0.4, color: st.gotowe ? "#171003" : "rgba(255,255,255,.45)", background: st.gotowe ? "linear-gradient(180deg, #ffd766, #eda91f)" : "rgba(255,255,255,.1)", boxShadow: st.gotowe ? "0 0 0 0 rgba(245,190,60,.6)" : "none", animation: st.gotowe && !st.ruszyl ? "puls3d 1.3s infinite" : "none", cursor: st.gotowe ? "pointer" : "default" }}>{st.gotowe ? `Graj (${zostalo})` : "Graj"}</button>
    </div>
  </div>;
}

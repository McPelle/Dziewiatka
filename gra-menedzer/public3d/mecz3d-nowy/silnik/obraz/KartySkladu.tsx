// KARTY SKŁADU NAD MURAWĄ (PLAN_MECZ3D pkt 6): kamera wysoko nad boiskiem, jedenaście kart unosi się nad trawą w ustawieniu drużyny, a w rogu jest ramka
// trenera. Najpierw gospodarze, potem goście, każda drużyna ok. 4 s; karty wchodzą liniami od bramkarza do ataku. Dotknięcie kończy pokaz.
// Skład, miejsca w ustawieniu, numery i trener z gry (engine/realizmMeczu/oprawaTV.planszaSkladuTV — te same dane co plansza TV), twarze z ui/Twarz.
import React, { useSyncExternalStore } from "react";
import * as THREE from "three";
import { TwarzSztabu } from "../../../../src/ui/Twarz";
import { TwarzWMeczu } from "./PortretMeczowy";
import { planszaSkladuTV, type PlanszaSkladuTV } from "../../../../src/engine/realizmMeczu/oprawaTV";
import { oprawaRozgrywek } from "../../../../src/engine/realizmMeczu";
import { dnaTreneraKlubu } from "../../../../src/engine/generatorAkcji/trenerAI";
import { zacznijPrzedmecz } from "../../../../src/ui/mecz3d/przedmecz/flaga";
import type { MeczLive } from "../../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../../src/engine/types";

const ZJAZD = 2.6, CZAS = 4.4, KROK_WEJSCIA = 0.07, W = 92, H = 118;
interface Pokaz { pl: PlanszaSkladuTV; sd: 0 | 1; baza: string; dodatek: string; karty: (HTMLDivElement | null)[]; cienie: (HTMLDivElement | null)[]; ramka: HTMLDivElement | null; tytul: HTMLDivElement | null }
let pokaz: Pokaz | null = null; const sluchacze = new Set<() => void>(), ustaw = (p: Pokaz | null) => { pokaz = p; for (const f of sluchacze) f(); };
const g = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const jasny = (h: string) => { const c = new THREE.Color(h); return c.r * 0.3 + c.g * 0.6 + c.b * 0.1 > 0.32; };
const POZ: Record<string, string> = { BR: "Bramkarz", OB: "Obrońca", PO: "Pomocnik", NA: "Napastnik" };

export function KartySkladu({ s }: { s: StanGry }) {
  const p = useSyncExternalStore((f) => { sluchacze.add(f); return () => { sluchacze.delete(f); }; }, () => pokaz, () => pokaz); if (!p) return null; const { pl } = p, napis = jasny(p.baza) ? "#111827" : "#ffffff";
  return <div data-testid="karty-skladu" style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden", fontFamily: "system-ui, sans-serif", zIndex: 5 }}>
    {pl.xi.map((z, i) => { const zw = s.zawodnicy[z.id], dl = z.nazwisko.length; return <React.Fragment key={z.id}>
      <div ref={(e) => { p.cienie[i] = e; }} style={{ position: "absolute", left: 0, top: 0, width: W, height: 16, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(0,0,0,.55), rgba(0,0,0,0))", opacity: 0 }} />
      <div ref={(e) => { p.karty[i] = e; }} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, borderRadius: 9, overflow: "hidden", opacity: 0, background: `linear-gradient(165deg, ${p.baza}, color-mix(in srgb, ${p.baza} 62%, #0a1422))`, border: "1.5px solid rgba(255,255,255,.55)", boxShadow: "0 5px 14px rgba(0,0,0,.45)", willChange: "transform" }}>
        <div style={{ position: "absolute", left: 7, top: 3, color: napis, font: "800 23px system-ui, sans-serif", lineHeight: "26px" }}>{z.nr || ""}</div>
        <div style={{ position: "absolute", left: 8, top: 29, color: napis, opacity: 0.85, font: "700 10px system-ui, sans-serif" }}>{z.slot || z.poz}</div>
        {z.k ? <div style={{ position: "absolute", right: 6, top: 6, width: 16, height: 16, borderRadius: 3, background: "#f4c430", color: "#111", font: "800 11px/16px system-ui, sans-serif", textAlign: "center" }}>K</div> : null}
        <div style={{ position: "absolute", left: 22, top: 24, width: 64, height: 64 }}>{zw ? <TwarzWMeczu s={s} z={zw} rozmiar={64} /> : null}</div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "4px 3px 5px", background: "rgba(8,16,30,.92)", borderTop: `2px solid ${p.dodatek}`, color: "#fff", font: `800 ${dl > 13 ? 9 : dl > 10 ? 10.5 : 12.5}px system-ui, sans-serif`, textAlign: "center", whiteSpace: "nowrap" }}>{z.nazwisko.toLocaleUpperCase("pl-PL")}</div>
      </div></React.Fragment>; })}
    <div ref={(e) => { p.tytul = e; }} style={{ position: "absolute", left: "max(18px, env(safe-area-inset-left))", top: 14, padding: "8px 16px 8px 13px", background: "linear-gradient(90deg, rgba(9,18,32,.94), rgba(9,18,32,.6))", borderLeft: `4px solid ${p.dodatek}`, borderRadius: 3, color: "#fff", opacity: 0 }}>
      <div style={{ font: "800 17px system-ui, sans-serif", letterSpacing: ".4px" }}>{pl.nazwa.toLocaleUpperCase("pl-PL")}</div><div style={{ font: "600 12px system-ui, sans-serif", color: "#cfd8e3", marginTop: 1 }}>Pierwsza jedenastka · {pl.formacja}</div></div>
    <div ref={(e) => { p.ramka = e; }} data-testid="ramka-trenera" style={{ position: "absolute", right: "max(16px, env(safe-area-inset-right))", bottom: 26, display: "flex", alignItems: "center", gap: 10, padding: "7px 14px 7px 8px", background: "linear-gradient(90deg, rgba(9,18,32,.94), rgba(9,18,32,.78))", borderRadius: 8, borderBottom: `3px solid ${p.dodatek}`, color: "#fff", opacity: 0 }}>
      <TwarzSztabu s={s} klubId={pl.klubId} osobaId={`trener-${pl.klubId}`} rola="trener" rozmiar={46} seed={pl.trener} dna={dnaTreneraKlubu(s, pl.klubId)} /><div><div style={{ font: "800 14px system-ui, sans-serif" }}>{pl.trener}</div><div style={{ font: "600 11px system-ui, sans-serif", color: "#cfd8e3" }}>Trener · {pl.nazwa}</div></div></div>
    <div style={{ position: "absolute", right: "max(14px, env(safe-area-inset-right))", bottom: 6, font: "600 11px system-ui, sans-serif", color: "rgba(255,255,255,.75)", textShadow: "0 1px 3px #000" }}>Dotknij, aby pominąć</div>
  </div>;
}

export interface OpcjeKart { s: StanGry; m: MeczLive; kamera: THREE.PerspectiveCamera; rysuj: () => void; W: () => number; H: () => number; boisko: { dl: number; sz: number }; stroje: [[string, string], [string, string]]; stoi: () => boolean; anulowano: () => boolean; widac: (b: boolean) => void; /** sama piłka na środku boiska (zjazd kamery) */ pilka?: (b: boolean) => void; klatka?: (t: number, dt: number, cel: [number, number, number]) => void; czasNaKlatke?: () => number | undefined }
/** Pokaz obu jedenastek; obietnica spełnia się po gościach albo po dotknięciu. */
export async function odegrajKarty(o: OpcjeKart): Promise<void> {
  const koniecFlagi = zacznijPrzedmecz(), P = new THREE.Vector3(); let dalej = true, od = performance.now(); const pomin = () => { if (performance.now() - od > 700) dalej = false; }; /* drugie z dwóch szybkich dotknięć (pominięcie tunelu) nie zabiera od razu kart */ window.addEventListener("pointerdown", pomin); o.widac(false);
  try { const op = oprawaRozgrywek(o.s, o.m); for (const sd of [0, 1] as const) { if (!dalej || o.anulowano()) break; const pl = planszaSkladuTV(o.s, o.m, sd ? "gosc" : "dom", op); if (pl.xi.length < 7) continue; await druzyna(pl, sd); } } catch (e) { console.warn("[karty składu]", e); }
  ustaw(null); try { if (dalej && !o.anulowano()) await zjazd(); } catch (e) { console.warn("[zjazd]", e); } window.removeEventListener("pointerdown", pomin); o.widac(true); setTimeout(koniecFlagi, 300);
  /** Zjazd z góry na środek boiska: kamera schodzi po łuku do piłki leżącej na środku i kończy tuż nad trawą; potem pierwszy gwizdek. */
  function zjazd(): Promise<void> {
    o.pilka?.(true); return new Promise((ok) => { let t = 0, ost = performance.now(), n = 0; const krok = () => {
      if (!dalej || o.anulowano()) return ok(); const teraz = performance.now(), ms = teraz - ost; ost = teraz; if (o.stoi()) return void requestAnimationFrame(krok); const dt = o.czasNaKlatke?.() ?? Math.min(0.05, ms / 1000); t += n ? dt : 0; n++;
      const e = g(0, 1, t / ZJAZD), y = Math.exp(Math.log(46) + (Math.log(0.44) - Math.log(46)) * e), r = 1.55 + (y - 0.44) * 0.62, kat = 1.15 - 0.75 * e, c = o.kamera, cel: [number, number, number] = [0, 0.1, 0]; // wysokość maleje wykładniczo: w dole ruch jest wolny i dokładny
      c.position.set(Math.cos(kat) * r, y, Math.sin(kat) * r); c.lookAt(...cel); c.fov = 36 - 5 * e; c.aspect = o.W() / o.H(); c.updateProjectionMatrix(); c.updateMatrixWorld(true); try { o.klatka?.(teraz / 1000, dt, cel); } catch { /* bez życia sceny */ } o.rysuj(); if (t >= ZJAZD + 0.7) return ok(); requestAnimationFrame(krok); }; requestAnimationFrame(krok); });
  }
  function druzyna(pl: PlanszaSkladuTV, sd: 0 | 1): Promise<void> {
    const [baza, dodatek] = o.stroje[sd], q: Pokaz = { pl, sd, baza, dodatek, karty: [], cienie: [], ramka: null, tytul: null }, linie = [...new Set(pl.xi.map((z) => Math.round(z.y / 12)))].sort((a, b) => a - b), kier = sd ? -1 : 1; ustaw(q);
    return new Promise((ok) => { let t = 0, ost = performance.now(), n = 0; const krok = () => {
      if (!dalej || o.anulowano()) return ok(); const teraz = performance.now(), ms = teraz - ost; ost = teraz; if (o.stoi()) return void requestAnimationFrame(krok); const dt = o.czasNaKlatke?.() ?? Math.min(0.05, ms / 1000); t += n ? dt : 0;
      const c = o.kamera, u = t / CZAS, sz = o.W(), wy = o.H(), cel: [number, number, number] = [(u - 0.5) * 5 * kier, 0, 3]; c.position.set((u - 0.5) * 12 * kier, 53 - 3 * u, 65 - 3 * u); c.lookAt(...cel); c.fov = 36; c.aspect = sz / wy; c.updateProjectionMatrix(); c.updateMatrixWorld(true); try { o.klatka?.(teraz / 1000, dt, cel); } catch { /* bez życia sceny */ } o.rysuj(); n++;
      const wyj = 1 - g(CZAS - 0.4, CZAS, t), baz = wy / 430; pl.xi.forEach((z, i) => { const el = q.karty[i], ci = q.cienie[i]; if (!el || !ci) return; const nr = linie.indexOf(Math.round(z.y / 12)), w = g(0, 0.4, t - 0.25 - nr * 0.22 - (i % 5) * KROK_WEJSCIA);
        P.set(((z.y - 48) / 100) * o.boisko.dl * 0.97 * kier, 0, ((z.x - 50) / 100) * o.boisko.sz * 0.86 * kier); const d = P.distanceTo(c.position); P.project(c); const x = (P.x * 0.5 + 0.5) * sz, y = (0.5 - P.y * 0.5) * wy, s = (80 / d) * baz * (0.86 + 0.14 * w), unosi = (13 + 2.5 * Math.sin(t * 2 + i)) * s + (1 - w) * 46 * baz;
        el.style.transform = `translate(${(x - (W * s) / 2).toFixed(1)}px, ${(y - H * s - unosi).toFixed(1)}px) scale(${s.toFixed(3)})`; el.style.transformOrigin = "0 0"; el.style.opacity = String(w * wyj); ci.style.transform = `translate(${(x - (W * s) / 2).toFixed(1)}px, ${(y - 8 * s).toFixed(1)}px) scale(${s.toFixed(3)})`; ci.style.transformOrigin = "0 0"; ci.style.opacity = String(w * wyj * 0.9); });
      for (const [e, od] of [[q.tytul, 0.1], [q.ramka, 1]] as const) if (e) { const w = g(od, od + 0.4, t); e.style.opacity = String(w * wyj); e.style.transform = `translateY(${((1 - w) * 14).toFixed(1)}px)`; }
      if (t >= CZAS) return ok(); requestAnimationFrame(krok); }; requestAnimationFrame(krok); });
  }
}
export const opisPozycji = (p: string) => POZ[p] ?? p;

// Wybór kamery w czasie gry: mały przycisk w prawym górnym rogu otwiera panel z widokami drużyny i kamerą zawodnika. Zmiana działa od razu, a gra w tym czasie biegnie wolno,
// żeby było widać podgląd. Wybór i suwaki zapamiętują się osobno dla 11, hali i plaży oraz osobno dla kamery zawodnika (kameryGry.ts).
import React, { useEffect, useReducer, useRef, useState } from "react";
import { useUkladPoziomy } from "../../../../src/ui/mecz3d/PowlokaPozioma";
import { kameryMeczu } from "./kameryGry";
import { DOMYSLNA, DOMYSLNY_ZAWODNIK, KAMERY, type Dysc } from "./kameryWybor";

const F = "system-ui, -apple-system, 'Segoe UI', sans-serif", ZLOTY = "#f4c430";
/** Suwak 0–20: dotknięcie paska, przeciąganie i przyciski − / + (działa też w widoku obróconym o 90°, bo liczy miejsce w układzie samego paska). */
function Suwak({ nazwa, v, zmien, id }: { nazwa: string; v: number; zmien: (v: number) => void; id: string }) {
  const pas = useRef<HTMLDivElement>(null), trzyma = useRef(false), z = (e: React.PointerEvent) => { const w = pas.current?.clientWidth ?? 1; zmien(Math.round(Math.min(1, Math.max(0, e.nativeEvent.offsetX / w)) * 20)); };
  const guz = (d: number, t: string): React.ReactNode => <button type="button" aria-label={`${nazwa}: ${d > 0 ? "więcej" : "mniej"}`} onClick={() => zmien(Math.min(20, Math.max(0, v + d)))} style={{ width: 36, height: 34, borderRadius: 8, border: "1px solid rgba(255,255,255,.22)", background: "rgba(255,255,255,.07)", color: "#fff", font: `800 18px ${F}`, padding: 0 }}>{t}</button>;
  return <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}><div style={{ width: 84, font: `700 12px ${F}`, color: "#d7e0ea" }}>{nazwa}</div>{guz(-1, "−")}
    <div ref={pas} role="slider" aria-label={nazwa} aria-valuemin={0} aria-valuemax={20} aria-valuenow={v} data-testid={`suwak-${id}`} onPointerDown={(e) => { trzyma.current = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* starsza przeglądarka */ } z(e); }} onPointerMove={(e) => { if (trzyma.current) z(e); }} onPointerUp={() => { trzyma.current = false; }} onPointerCancel={() => { trzyma.current = false; }} style={{ position: "relative", flex: 1, height: 34, touchAction: "none", cursor: "pointer" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 14, height: 6, borderRadius: 3, background: "rgba(255,255,255,.18)", pointerEvents: "none" }} /><div style={{ position: "absolute", left: 0, width: `${v * 5}%`, top: 14, height: 6, borderRadius: 3, background: ZLOTY, pointerEvents: "none" }} /><div style={{ position: "absolute", left: `calc(${v * 5}% - 9px)`, top: 8, width: 18, height: 18, borderRadius: 9, background: "#fff", boxShadow: "0 1px 4px rgba(0,0,0,.5)", pointerEvents: "none" }} /></div>
    {guz(1, "+")}<div style={{ width: 20, font: `800 12px ${F}`, color: "#fff", textAlign: "right" }}>{v}</div></div>;
}
const Ikona = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round"><rect x="2.5" y="7" width="13" height="10.5" rx="2" /><path d="M15.5 11.2 21.5 8v8.5l-6-3.2z" /><circle cx="7" cy="4.6" r="1.7" /><circle cx="12" cy="4.6" r="1.7" /></svg>;

export interface ZawodnikDoWyboru { id: string; nazwisko: string; numer?: number | string }
export function PanelKamer({ dysc, kogo, wybrany, jeden, wybierz }: { dysc: Dysc; /** z kim można grać kamerą zawodnika (menedżer: jedenastka); w karierze zawodnika — nikt do wyboru */ kogo: ZawodnikDoWyboru[]; wybrany?: string; /** gracz prowadzi zawsze tego samego (kariera zawodnika) */ jeden: boolean; /** prowadź tylko tego zawodnika; null — znowu najbliższy piłki */ wybierz: (id: string | null) => void }) {
  const k = kameryMeczu(dysc), [, odswiez] = useReducer((x: number) => x + 1, 0), [otw, setOtw] = useState(false), uk = useUkladPoziomy(), [zakl, setZakl] = useState<"druzyna" | "zawodnik">(k.z.wl ? "zawodnik" : "druzyna");
  useEffect(() => { k.panel = otw; return () => { k.panel = false; }; }, [k, otw]);
  const zmiana = () => { k.zapisz(); odswiez(); }, pos = Math.max(0, kogo.findIndex((q) => q.id === wybrany)), zaw = kogo[pos];
  const wlacz = (tak: boolean) => { k.z = { ...k.z, wl: tak }; if (!jeden) wybierz(tak ? (wybrany ?? zaw?.id ?? null) : null); zmiana(); }, inny = (d: number) => { if (kogo.length) wybierz(kogo[(pos + d + kogo.length) % kogo.length].id); odswiez(); };
  const karta = (c: (typeof KAMERY)[number]) => { const ja = !k.z.wl && k.g.id === c.id; return <button type="button" key={c.id} data-testid={`kamera-${c.id}`} title={c.opis} aria-pressed={ja} onClick={() => { k.g = { ...(c.id === k.g.id ? k.g : { ...DOMYSLNA, id: c.id }) }; if (k.z.wl) wlacz(false); else zmiana(); }} style={{ minHeight: 34, padding: "3px 3px", borderRadius: 8, border: ja ? `2px solid ${ZLOTY}` : "1px solid rgba(255,255,255,.2)", background: ja ? "rgba(244,196,48,.2)" : "rgba(255,255,255,.07)", color: "#fff", font: `700 12px ${F}` }}>{c.nazwa}</button>; };
  const zakladka = (z: "druzyna" | "zawodnik", t: string) => <button type="button" data-testid={`kamery-${z}`} aria-pressed={zakl === z} onClick={() => { setZakl(z); if (z === "zawodnik" && !k.z.wl) wlacz(true); if (z === "druzyna" && k.z.wl) wlacz(false); }} style={{ flex: 1, height: 34, borderRadius: 8, border: 0, background: zakl === z ? ZLOTY : "rgba(255,255,255,.09)", color: zakl === z ? "#171003" : "#fff", font: `800 13px ${F}` }}>{t}</button>;
  const opis = KAMERY.find((c) => c.id === k.g.id)?.opis, gora = Math.max(8, uk.strefy.t + 6), prawo = uk.strefy.r + 10, strzalka = (d: number, t: string) => <button type="button" aria-label={d > 0 ? "następny zawodnik" : "poprzedni zawodnik"} onClick={() => inny(d)} style={{ width: 40, height: 34, borderRadius: 8, border: "1px solid rgba(255,255,255,.22)", background: "rgba(255,255,255,.07)", color: "#fff", font: `800 16px ${F}`, padding: 0 }}>{t}</button>;
  return <>
    <button type="button" data-testid="przycisk-kamery" aria-label="Kamera" aria-expanded={otw} onClick={() => setOtw(!otw)} style={{ position: "absolute", right: prawo, top: gora, width: 40, height: 40, borderRadius: 10, border: `1px solid ${otw ? ZLOTY : "rgba(255,255,255,.35)"}`, background: "rgba(9,18,32,.66)", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, zIndex: 6 }}><Ikona /></button>
    {otw ? <div data-testid="panel-kamer" style={{ position: "absolute", right: prawo, top: gora + 46, width: 392, maxHeight: Math.max(200, (uk.H || 420) - gora - 54), overflowY: "auto", boxSizing: "border-box", padding: 10, borderRadius: 12, background: "rgba(9,18,32,.9)", border: "1px solid rgba(255,255,255,.18)", color: "#fff", zIndex: 6 }}>
      <div style={{ display: "flex", gap: 6 }}>{zakladka("druzyna", "Widok drużyny")}{zakladka("zawodnik", "Kamera zawodnika")}</div>
      {zakl === "druzyna" ? <>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 5, marginTop: 8 }}>{KAMERY.map(karta)}</div>
        <div style={{ font: `500 11.5px/1.3 ${F}`, color: "#b9c6d6", marginTop: 7 }}>{opis}</div>
        <Suwak id="wysokosc" nazwa="Wysokość" v={k.g.wys} zmien={(v) => { k.g = { ...k.g, wys: v }; zmiana(); }} /><Suwak id="zblizenie" nazwa="Zbliżenie" v={k.g.zoom} zmien={(v) => { k.g = { ...k.g, zoom: v }; zmiana(); }} />
      </> : <>
        {jeden || !kogo.length ? null : <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>{strzalka(-1, "◀")}<div data-testid="kamera-kogo" style={{ flex: 1, textAlign: "center", font: `800 14px ${F}` }}>{zaw ? `${zaw.numer ? `${zaw.numer}. ` : ""}${zaw.nazwisko}` : "—"}</div>{strzalka(1, "▶")}</div>}
        <div style={{ font: `500 11.5px/1.3 ${F}`, color: "#b9c6d6", marginTop: 7 }}>{jeden ? "Zza pleców Twojego zawodnika. Gałka działa względem kamery." : "Grasz cały czas tym jednym zawodnikiem, zza jego pleców. Gałka działa względem kamery."}</div>
        <Suwak id="z-wysokosc" nazwa="Wysokość" v={k.z.wys} zmien={(v) => { k.z = { ...k.z, wys: v }; zmiana(); }} /><Suwak id="z-zblizenie" nazwa="Zbliżenie" v={k.z.zoom} zmien={(v) => { k.z = { ...k.z, zoom: v }; zmiana(); }} />
        <Suwak id="z-szybkosc" nazwa="Obrót" v={k.z.szyb} zmien={(v) => { k.z = { ...k.z, szyb: v }; zmiana(); }} /><Suwak id="z-kolysanie" nazwa="Kołysanie" v={k.z.kol} zmien={(v) => { k.z = { ...k.z, kol: v }; zmiana(); }} />
      </>}
      <div style={{ display: "flex", gap: 6, marginTop: 9 }}><button type="button" data-testid="kamery-domyslne" onClick={() => { if (zakl === "zawodnik") k.z = { ...DOMYSLNY_ZAWODNIK, wl: k.z.wl }; else k.g = { ...DOMYSLNA, id: k.g.id }; zmiana(); }} style={{ flex: 1, height: 36, borderRadius: 8, border: "1px solid rgba(255,255,255,.2)", background: "transparent", color: "#d7e0ea", font: `700 12.5px ${F}` }}>Przywróć suwaki</button><button type="button" data-testid="kamery-zamknij" onClick={() => setOtw(false)} style={{ flex: 1, height: 36, borderRadius: 8, border: 0, background: ZLOTY, color: "#171003", font: `800 13.5px ${F}` }}>Gram dalej</button></div>
    </div> : null}
  </>;
}

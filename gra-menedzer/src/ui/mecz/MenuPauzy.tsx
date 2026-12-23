// 2.1.22 (sesja 2): menu pauzy meczu na żywo — układ jak we wzorcu (nagrania Gry B, N5 i N9: zakładki Statystyki / Skład /
// Formacja na dole, duży „Wznów”, w ustawieniach boczne zakładki i suwaki z −/+). Własna grafika i piktogramy, polski tekst.
// Tylko działające elementy: statystyki z protokołu meczu (MeczLive.staty), skład i noty (MeczLive.oceny), formacja przez
// zmienTaktyke (gdy decyduje gracz-menedżer), dźwięk przez istniejące ustawienia (dzwiekMeczu, warstwy, muzyka). Zakładki
// HUD i Sterowanie (minimapa, tor podania, układ przycisków) dojdą z meczem granym (sesja 4) — tu ich nie udajemy.
import { useState } from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import type { StanGry } from "../../engine/types";
import type { MeczLive } from "../../engine/meczNaZywo";
import { zmienTaktyke } from "../../engine/meczNaZywo";
import { FORMACJE } from "../../engine/mecz";
import { Herb } from "../Herb";
import { CZCIONKA, K } from "../styl";
import { glosnoscMeczu, glosnoscTrybun, ustawGlosnoscMeczu, ustawGlosnoscTrybun } from "../dzwiek/dzwiekMeczu";
import { glosnoscWarstwy, ustawGlosnoscWarstwy } from "../dzwiek/przestrzen/ustawienia";
import { glosnosc as glosnoscMuzyki, ustawGlosnosc as ustawGlosnoscMuzyki } from "../muzyka";

const ZIELONY = "#3fd47f", TURKUS = "#38c6c9", SZARY_PASEK = "#7c8aa5";
type Zakl = "staty" | "sklad" | "formacja" | "dzwiek";
const NAZWY: Record<Zakl, string> = { staty: "STATYSTYKI", sklad: "SKŁAD", formacja: "FORMACJA", dzwiek: "DŹWIĘK" };
const T = (t: string, s: object = {}) => ({ color: K.tekst, fontFamily: CZCIONKA, ...s });

function Pasek({ et, l, p, wl, wp }: { et: string; l: string; p: string; wl: number; wp: number }) {
  const suma = Math.max(1e-9, wl + wp);
  return (
    <View style={{ marginVertical: 7 }} accessibilityLabel={`${et}: ${l} – ${p}`}>
      <Text style={T(et, { fontSize: 11, fontWeight: "800", textAlign: "center", letterSpacing: 0.5 })}>{et}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 3 }}>
        <Text style={T("", { width: 54, textAlign: "right", fontWeight: "800" })}>{l}</Text>
        <View style={{ flex: 1, flexDirection: "row", height: 5, gap: 4 }}>
          <View style={{ flex: 1, alignItems: "flex-end", backgroundColor: "rgba(255,255,255,0.08)", borderRadius: 3 }}><View style={{ width: `${(wl / suma) * 100}%`, height: 5, borderRadius: 3, backgroundColor: TURKUS }} /></View>
          <View style={{ flex: 1, backgroundColor: "rgba(255,255,255,0.08)", borderRadius: 3 }}><View style={{ width: `${(wp / suma) * 100}%`, height: 5, borderRadius: 3, backgroundColor: SZARY_PASEK }} /></View>
        </View>
        <Text style={T("", { width: 54, fontWeight: "800" })}>{p}</Text>
      </View>
    </View>
  );
}

function Suwak({ et, v, ustaw }: { et: string; v: number; ustaw: (x: number) => void }) {
  const krok = (d: number) => ustaw(Math.max(0, Math.min(1, Math.round((v + d) * 10) / 10)));
  const Btn = ({ t, d }: { t: string; d: number }) => (
    <Pressable onPress={() => krok(d)} accessibilityRole="button" accessibilityLabel={`${et} ${t === "+" ? "głośniej" : "ciszej"}`} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 8, borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" }}>
      <Text style={T("", { fontSize: 20, fontWeight: "900" })}>{t}</Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginVertical: 5 }}>
      <Text style={T("", { flex: 1, fontSize: 14 })} numberOfLines={1}>{et}</Text>
      <Text style={T("", { width: 34, textAlign: "right", fontWeight: "800" })}>{Math.round(v * 100)}</Text>
      <Btn t="−" d={-0.1} />
      <View style={{ width: 96, height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.12)" }}><View style={{ width: `${v * 100}%`, height: 6, borderRadius: 3, backgroundColor: ZIELONY }} /></View>
      <Btn t="+" d={0.1} />
    </View>
  );
}

/** Podgląd ustawienia (kropki zawodników na mini-boisku) z liczb formacji. */
function MiniBoisko({ f, w = 92, h = 58 }: { f: string; w?: number; h?: number }) {
  const ff = FORMACJE[f]; if (!ff) return null;
  const linie = [ff.OBR, ff.POM, ff.NAP];
  return (
    <View style={{ width: w, height: h, borderRadius: 6, backgroundColor: "rgba(63,212,127,0.18)", borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" }}>
      {linie.map((n, li) => Array.from({ length: n }, (_, i) => (
        <View key={`${li}-${i}`} style={{ position: "absolute", left: ((i + 1) / (n + 1)) * w - 3, top: h - (li + 1) * (h / 4) - 3, width: 6, height: 6, borderRadius: 3, backgroundColor: "#fff" }} />
      )))}
      <View style={{ position: "absolute", left: w / 2 - 3, top: h - 9, width: 6, height: 6, borderRadius: 3, backgroundColor: "#ffd200" }} />
    </View>
  );
}

export function MenuPauzy({ s, m, decyduje, onWznow, odswiez }: { s: StanGry; m: MeczLive; decyduje: boolean; onWznow: () => void; odswiez: () => void }) {
  const { width, height } = useWindowDimensions(); const poziomo = width > height;
  const [zakl, setZakl] = useState<Zakl>("staty");
  const moj = m.moja === "gosc" ? m.gosc : m.dom;
  const [wybrana, setWybrana] = useState(moj.formacja);
  const [, setV] = useState(0); const odsw = () => setV((x) => x + 1);
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId], st_ = m.staty;
  const pos = st_.posD + st_.posN > 0 ? Math.round((st_.posD / (st_.posD + st_.posN)) * 100) : 50;
  const z = (id: string) => s.zawodnicy[id];
  const linie: Record<string, string[]> = { NAP: [], POM: [], OBR: [], BR: [] };
  for (const id of moj.naBoisku) { const p = z(id)?.poz ?? "POM"; (linie[p] ??= []).push(id); }

  const tresc = zakl === "staty" ? (
    <View style={{ flex: 1, paddingHorizontal: 12, width: "100%", maxWidth: 620, alignSelf: "center", justifyContent: "center" }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 8 }}>
        <Text style={T("", { fontWeight: "900", flexShrink: 1, textAlign: "right" })} numberOfLines={1}>{kd?.nazwa}</Text>
        {kd ? <Herb klub={kd} rozmiar={22} /> : null}
        <Text style={T("", { fontSize: 22, fontWeight: "900" })}>{m.gd} - {m.gg}</Text>
        {kg ? <Herb klub={kg} rozmiar={22} /> : null}
        <Text style={T("", { fontWeight: "900", flexShrink: 1 })} numberOfLines={1}>{kg?.nazwa}</Text>
      </View>
      <Pasek et="OCZEKIWANE BRAMKI (xG)" l={st_.xg[0].toFixed(2).replace(".", ",")} p={st_.xg[1].toFixed(2).replace(".", ",")} wl={st_.xg[0]} wp={st_.xg[1]} />
      <Pasek et="STRZAŁY (NA BRAMKĘ)" l={`${st_.strz[0]} (${st_.celne[0]})`} p={`${st_.strz[1]} (${st_.celne[1]})`} wl={st_.strz[0]} wp={st_.strz[1]} />
      <Pasek et="POSIADANIE %" l={`${pos}`} p={`${100 - pos}`} wl={pos} wp={100 - pos} />
      <Pasek et="RZUTY ROŻNE" l={`${st_.rozne[0]}`} p={`${st_.rozne[1]}`} wl={st_.rozne[0]} wp={st_.rozne[1]} />
      <Pasek et="FAULE" l={`${st_.faule[0]}`} p={`${st_.faule[1]}`} wl={st_.faule[0]} wp={st_.faule[1]} />
      <Pasek et="SPALONE" l={`${st_.spalone[0]}`} p={`${st_.spalone[1]}`} wl={st_.spalone[0]} wp={st_.spalone[1]} />
    </View>
  ) : zakl === "sklad" ? (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 8 }}>
    <View style={[{ width: "100%", maxWidth: poziomo ? 560 : 420, flex: 1, maxHeight: poziomo ? undefined : 620, borderRadius: 10, backgroundColor: "#1f6b3a", borderWidth: 2, borderColor: "rgba(255,255,255,0.55)", paddingVertical: 10, justifyContent: "space-around", overflow: "hidden" },
      { backgroundImage: "repeating-linear-gradient(180deg, rgba(255,255,255,0.05) 0 9%, rgba(0,0,0,0.05) 9% 18%)" } as object]}>
      {/* linie boiska: środkowa, koło, pola karne (własny rysunek) */}
      <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: "50%", height: 2, backgroundColor: "rgba(255,255,255,0.45)" }} />
      <View pointerEvents="none" style={{ position: "absolute", left: "50%", top: "50%", width: 90, height: 90, marginLeft: -45, marginTop: -45, borderRadius: 45, borderWidth: 2, borderColor: "rgba(255,255,255,0.45)" }} />
      <View pointerEvents="none" style={{ position: "absolute", left: "22%", right: "22%", top: 0, height: "15%", borderWidth: 2, borderTopWidth: 0, borderColor: "rgba(255,255,255,0.45)" }} />
      <View pointerEvents="none" style={{ position: "absolute", left: "22%", right: "22%", bottom: 0, height: "15%", borderWidth: 2, borderBottomWidth: 0, borderColor: "rgba(255,255,255,0.45)" }} />
      {(["NAP", "POM", "OBR", "BR"] as const).map((l) => (
        <View key={l} style={{ flexDirection: "row", justifyContent: "space-evenly" }}>
          {linie[l].map((id) => { const p = z(id); const o = m.oceny[id]; return (
            <View key={id} style={{ alignItems: "center", width: 72, paddingVertical: 4, borderRadius: 8, backgroundColor: "rgba(10,16,30,0.82)", borderWidth: 1, borderColor: "rgba(255,255,255,0.18)" }}>
              <Text style={T("", { fontSize: 15, fontWeight: "900" })}>{p?.numer ?? ""}</Text>
              <Text style={T("", { fontSize: 10, fontWeight: "800" })} numberOfLines={1}>{(p?.nazwisko ?? "").toUpperCase()}</Text>
              <Text style={T("", { fontSize: 10, color: o != null && o >= 7 ? ZIELONY : K.szary })}>{o != null ? o.toFixed(1).replace(".", ",") : "—"}</Text>
            </View>); })}
        </View>
      ))}
    </View>
      <Text style={T("", { fontSize: 11, color: K.szary, textAlign: "center", marginTop: 6 })}>{moj.formacja} · noty w trakcie meczu</Text>
    </View>
  ) : zakl === "formacja" ? (
    <View style={{ flex: 1, flexDirection: poziomo ? "row" : "column", gap: 10, padding: 10 }}>
      <View style={{ flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 8, alignContent: "flex-start" }}>
        {Object.keys(FORMACJE).map((f) => (
          <Pressable key={f} disabled={!decyduje} onPress={() => setWybrana(f)} accessibilityRole="button" accessibilityState={{ selected: wybrana === f }} style={{ padding: 6, borderRadius: 8, borderWidth: 1.5, borderColor: wybrana === f ? ZIELONY : "rgba(255,255,255,0.18)", backgroundColor: "rgba(10,16,30,0.6)", alignItems: "center", minWidth: 104 }}>
            <MiniBoisko f={f} />
            <Text style={T("", { fontSize: 12, fontWeight: "800", marginTop: 4 })}>{f}</Text>
            {moj.formacja === f ? <Text style={T("", { fontSize: 9, fontWeight: "900", color: "#0a0f1c", backgroundColor: "#fff", paddingHorizontal: 4, borderRadius: 3, marginTop: 2 })}>AKTUALNA</Text> : null}
          </Pressable>
        ))}
      </View>
      {decyduje ? (
        <Pressable disabled={wybrana === moj.formacja} onPress={() => { zmienTaktyke(s, m, { formacja: wybrana }); odswiez(); odsw(); }} accessibilityRole="button" style={{ alignSelf: poziomo ? "flex-end" : "stretch", minHeight: 44, minWidth: 160, alignItems: "center", justifyContent: "center", borderRadius: 8, borderWidth: 1, borderColor: wybrana === moj.formacja ? "rgba(255,255,255,0.2)" : ZIELONY }}>
          <Text style={T("", { fontWeight: "900", color: wybrana === moj.formacja ? K.szary : ZIELONY })}>{wybrana === moj.formacja ? "ZASTOSOWANO" : "ZASTOSUJ"}</Text>
        </Pressable>
      ) : <Text style={T("", { fontSize: 12, color: K.szary })}>Ustawienie zmienia trener drużyny.</Text>}
    </View>
  ) : (
    <View style={{ flex: 1, paddingHorizontal: 14, width: "100%", maxWidth: 560, alignSelf: "center", justifyContent: "center" }}>
      <Text style={T("", { fontSize: 13, fontWeight: "900", letterSpacing: 1, marginBottom: 4 })}>USTAWIENIA DŹWIĘKU</Text>
      <Suwak et="Głośność meczu" v={glosnoscMeczu()} ustaw={(x) => { ustawGlosnoscMeczu(x); odsw(); }} />
      <Suwak et="Efekty boiska" v={glosnoscWarstwy("boisko")} ustaw={(x) => { ustawGlosnoscWarstwy("boisko", x); odsw(); }} />
      <Suwak et="Trybuny" v={glosnoscTrybun()} ustaw={(x) => { ustawGlosnoscTrybun(x); odsw(); }} />
      <Suwak et="Muzyka" v={glosnoscMuzyki()} ustaw={(x) => { ustawGlosnoscMuzyki(x); odsw(); }} />
    </View>
  );

  return (
    <View style={[{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "#070b14", paddingTop: 10, zIndex: 50 }, { backgroundImage: "radial-gradient(120% 70% at 50% 110%, rgba(30,120,70,0.35), rgba(7,11,20,0) 60%), linear-gradient(180deg, #0a1020 0%, #070b14 100%)" } as object]} accessibilityViewIsModal>
      <Text style={T("", { textAlign: "center", fontSize: 12, fontWeight: "900", letterSpacing: 2, color: K.szary })}>PAUZA</Text>
      <View style={{ flex: 1 }}>{tresc}</View>
      <View style={{ flexDirection: "row", alignItems: "stretch", gap: 6, padding: 10, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.1)" }}>
        {(Object.keys(NAZWY) as Zakl[]).map((k) => (
          <Pressable key={k} onPress={() => setZakl(k)} accessibilityRole="tab" accessibilityState={{ selected: zakl === k }} style={{ flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderBottomWidth: 3, borderBottomColor: zakl === k ? "#fff" : "transparent" }}>
            <Text style={T("", { fontSize: 11, fontWeight: "900", color: zakl === k ? "#fff" : K.szary })} numberOfLines={1}>{NAZWY[k]}</Text>
          </Pressable>
        ))}
        <Pressable onPress={onWznow} accessibilityRole="button" style={{ flex: 1.3, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 6, backgroundColor: ZIELONY }}>
          <Text style={T("", { fontSize: 14, fontWeight: "900", color: "#06240f" })}>WZNÓW</Text>
        </Pressable>
      </View>
    </View>
  );
}

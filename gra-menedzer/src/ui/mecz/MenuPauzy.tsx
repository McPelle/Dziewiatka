// 2.1.22 (sesja 2): menu pauzy meczu na żywo — układ jak we wzorcu (nagrania Gry B, N5 i N9: zakładki Statystyki / Skład /
// Formacja na dole, duży „Wznów”, w ustawieniach boczne zakładki i suwaki z −/+). Własna grafika i piktogramy, polski tekst.
// Tylko działające elementy: statystyki z protokołu meczu (MeczLive.staty), skład i noty (MeczLive.oceny), formacja przez
// zmienTaktyke (gdy decyduje gracz-menedżer), dźwięk przez istniejące ustawienia (dzwiekMeczu, warstwy, muzyka). Zakładki
// HUD i Sterowanie (minimapa, tor podania, układ przycisków) dojdą z meczem granym (sesja 4) — tu ich nie udajemy.
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import type { StanGry } from "../../engine/types";
import type { MeczLive } from "../../engine/meczNaZywo";
import { zmienTaktyke } from "../../engine/meczNaZywo";
import { FORMACJE, przydzielSloty } from "../../engine/mecz";
import { SLOT, siatkaFormacji } from "../../engine/taktyka";
import { BoiskoGrafika, BOISKO_PROPORCJA, naObraz, skalaPerspektywy } from "../Boisko";
import { KartaBoisko } from "../BoiskoEdytor";
import { Herb } from "../Herb";
import { dnaZawodnika, portretGotowy, sluchajGotowychPortretow, TwarzZawodnika } from "../Twarz";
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
  // rozstawienie wg slotów formacji (wspólne API: taktyka.ts siatkaFormacji + mecz.ts przydzielSloty — jak ekran „Ustaw skład”)
  // szerokość boiska z wymiarów okna: miejsce między „PAUZA” (u góry) a paskiem zakładek (u dołu) — ok. 150 px
  // pion: boisko mieści się między nagłówkiem (PAUZA + wynik) a zakładkami; poziom (niski ekran): boisko obrócone, jego szerokość = wysokość miejsca nad zakładkami
  const boiskoW = Math.max(0, Math.floor(poziomo ? Math.min(height - 175, (width - 32) * BOISKO_PROPORCJA, 420) : Math.min(width - 32, (height - 220) * BOISKO_PROPORCJA, 420)));
  const sloty = siatkaFormacji(s, moj.formacja), przydzial = przydzielSloty(s, moj.naBoisku, moj.formacja);
  const rozstawienie = przydzial.map((p, i) => ({ id: p.id, poz: p.slot, x: SLOT[sloty[i]]?.x ?? 50, y: SLOT[sloty[i]]?.y ?? 50 }));
  const zakresX = [Math.min(...rozstawienie.map((r) => r.x)), Math.max(...rozstawienie.map((r) => r.x))], zakresY = [Math.min(...rozstawienie.map((r) => r.y)), Math.max(...rozstawienie.map((r) => r.y))];
  // portrety składu: wczytywane od początku meczu (WstepnePortrety w MeczNaZywo); do czasu gotowości — napis, nigdy sylwetki
  const dnaXI = moj.naBoisku.map((id) => z(id)).filter(Boolean).map((zz) => dnaZawodnika(zz!));
  const [, setGot] = useState(0);
  useEffect(() => sluchajGotowychPortretow(() => setGot((x) => x + 1)), []);
  const portretyGotowe = dnaXI.every(portretGotowy);

  const tresc = zakl === "staty" ? (
    <View style={{ paddingHorizontal: 16, width: "100%", maxWidth: poziomo ? 760 : 620, alignSelf: "center" }}>
      <Pasek et="OCZEKIWANE BRAMKI (xG)" l={st_.xg[0].toFixed(2).replace(".", ",")} p={st_.xg[1].toFixed(2).replace(".", ",")} wl={st_.xg[0]} wp={st_.xg[1]} />
      <Pasek et="STRZAŁY (NA BRAMKĘ)" l={`${st_.strz[0]} (${st_.celne[0]})`} p={`${st_.strz[1]} (${st_.celne[1]})`} wl={st_.strz[0]} wp={st_.strz[1]} />
      <Pasek et="POSIADANIE %" l={`${pos}`} p={`${100 - pos}`} wl={pos} wp={100 - pos} />
      <Pasek et="RZUTY ROŻNE" l={`${st_.rozne[0]}`} p={`${st_.rozne[1]}`} wl={st_.rozne[0]} wp={st_.rozne[1]} />
      <Pasek et="FAULE" l={`${st_.faule[0]}`} p={`${st_.faule[1]}`} wl={st_.faule[0]} wp={st_.faule[1]} />
      <Pasek et="SPALONE" l={`${st_.spalone[0]}`} p={`${st_.spalone[1]}`} wl={st_.spalone[0]} wp={st_.spalone[1]} />
    </View>
  ) : zakl === "sklad" ? (
    <View style={{ flex: 1, alignItems: "center", padding: 8 }}>
      {boiskoW > 0 && !portretyGotowe ? <Text style={T("", { color: K.szary, marginTop: 40 })} accessibilityLabel="Wczytuję portrety">Wczytuję portrety…</Text> : null}
      {boiskoW > 0 && portretyGotowe && !poziomo ? (
        <View style={{ width: boiskoW, height: boiskoW / BOISKO_PROPORCJA }}>
          <BoiskoGrafika szer={boiskoW} zaokr={12}>
            {rozstawienie.map(({ id, x, y, poz }) => { const zz = id ? z(id) : undefined; if (!zz) return null; const p = naObraz(x, y); const w = Math.round(Math.max(40, Math.min(58, boiskoW * 0.16)) * skalaPerspektywy(y));
              return (
                <View key={id} style={{ position: "absolute", left: p.x * boiskoW - w / 2, top: p.y * (boiskoW / BOISKO_PROPORCJA) - w * 0.62, width: w, zIndex: Math.round(y) }}>
                  <KartaBoisko s={s} z={zz} slot={poz} etykieta={poz} w={w} ocena={m.oceny[zz.id]} klub={s.kluby[moj.klubId]} wybrany />
                </View>); })}
          </BoiskoGrafika>
        </View>
      ) : null}
      {boiskoW > 0 && portretyGotowe && poziomo ? (
        // poziom (niski ekran): to samo boisko obrócone o 90° — własna bramka po lewej, atak w prawo; karty nieobrócone, nad boiskiem
        <View style={{ width: boiskoW / BOISKO_PROPORCJA, height: boiskoW }}>
          <View style={{ position: "absolute", width: boiskoW, height: boiskoW / BOISKO_PROPORCJA, left: (boiskoW / BOISKO_PROPORCJA - boiskoW) / 2, top: (boiskoW - boiskoW / BOISKO_PROPORCJA) / 2, transform: [{ rotate: "90deg" }] }}>
            <BoiskoGrafika szer={boiskoW} zaokr={12} />
          </View>
          {rozstawienie.map(({ id, x, y, poz }) => { const zz = id ? z(id) : undefined; if (!zz) return null; const p = { x: 0.1 + 0.8 * ((x - zakresX[0]) / Math.max(1, zakresX[1] - zakresX[0])), y: 0.08 + 0.84 * ((y - zakresY[0]) / Math.max(1, zakresY[1] - zakresY[0])) }; const w = Math.round(Math.max(34, Math.min(50, boiskoW * 0.17))); // sloty rozciągnięte na całe boisko (bez perspektywy pionowego obrazu), żeby karty linii się nie nakładały
            return (
              <View key={id} style={{ position: "absolute", left: (1 - p.y) * (boiskoW / BOISKO_PROPORCJA) - w / 2, top: p.x * boiskoW - w * 0.5, width: w }}>
                <KartaBoisko s={s} z={zz} slot={poz} etykieta={poz} w={w} ocena={m.oceny[zz.id]} klub={s.kluby[moj.klubId]} wybrany />
              </View>); })}
        </View>
      ) : null}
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
        <Pressable disabled={wybrana === moj.formacja} onPress={() => { zmienTaktyke(s, m, { formacja: wybrana }); odswiez(); odsw(); }} accessibilityRole="button" style={{ alignSelf: poziomo ? "flex-start" : "stretch", minHeight: 44, minWidth: 160, alignItems: "center", justifyContent: "center", borderRadius: 8, borderWidth: 1, borderColor: wybrana === moj.formacja ? "rgba(255,255,255,0.2)" : ZIELONY }}>
          <Text style={T("", { fontWeight: "900", color: wybrana === moj.formacja ? K.szary : ZIELONY })}>{wybrana === moj.formacja ? "ZASTOSOWANO" : "ZASTOSUJ"}</Text>
        </Pressable>
      ) : <Text style={T("", { fontSize: 12, color: K.szary })}>Ustawienie zmienia trener drużyny.</Text>}
    </View>
  ) : (
    <View style={{ paddingHorizontal: 16, width: "100%", maxWidth: poziomo ? 760 : 620, alignSelf: "center" }}>
      <Text style={T("", { fontSize: 13, fontWeight: "900", letterSpacing: 1, marginBottom: 4 })}>USTAWIENIA DŹWIĘKU</Text>
      <Suwak et="Głośność meczu" v={glosnoscMeczu()} ustaw={(x) => { ustawGlosnoscMeczu(x); odsw(); }} />
      <Suwak et="Efekty boiska" v={glosnoscWarstwy("boisko")} ustaw={(x) => { ustawGlosnoscWarstwy("boisko", x); odsw(); }} />
      <Suwak et="Trybuny" v={glosnoscTrybun()} ustaw={(x) => { ustawGlosnoscTrybun(x); odsw(); }} />
      <Suwak et="Muzyka" v={glosnoscMuzyki()} ustaw={(x) => { ustawGlosnoscMuzyki(x); odsw(); }} />
    </View>
  );

  return (
    // tło: zatrzymany mecz prześwituje przez przyciemnienie i rozmycie (jak we wzorcu); jedna warstwa CSS, bez renderu co klatkę.
    // Bez backdrop-filter (stare przeglądarki) zostaje samo przyciemnienie — mecz widać, menu czytelne.
    <View style={[{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "rgba(5,9,18,0.62)", zIndex: 50 },
      { backdropFilter: "blur(14px) brightness(0.7)", WebkitBackdropFilter: "blur(14px) brightness(0.7)" } as object]}>
      <View style={{ paddingTop: 10, paddingBottom: 10, paddingHorizontal: 12, backgroundColor: "rgba(5,9,18,0.55)", borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.1)" }}>
        <Text style={T("", { textAlign: poziomo ? "left" : "center", fontSize: 12, fontWeight: "900", letterSpacing: 2, color: K.szary, ...(poziomo ? { position: "absolute", left: 16, top: 20 } : {}) })}>PAUZA · {m.min}'</Text>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginTop: poziomo ? 0 : 6, width: "100%", maxWidth: poziomo ? 760 : 620, alignSelf: "center" }} accessibilityLabel={`${kd?.nazwa ?? ""} ${m.gd} – ${m.gg} ${kg?.nazwa ?? ""}`}>
          <Text style={T("", { fontWeight: "900", flex: 1, textAlign: "right" })} numberOfLines={1}>{kd?.nazwa}</Text>
          {kd ? <Herb klub={kd} rozmiar={26} /> : null}
          <Text style={T("", { fontSize: 24, fontWeight: "900", minWidth: 64, textAlign: "center" })}>{m.gd} - {m.gg}</Text>
          {kg ? <Herb klub={kg} rozmiar={26} /> : null}
          <Text style={T("", { fontWeight: "900", flex: 1 })} numberOfLines={1}>{kg?.nazwa}</Text>
        </View>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingTop: 10, paddingBottom: 12 }}>{tresc}</ScrollView>
      <View style={{ flexDirection: "row", alignItems: "stretch", gap: 6, padding: 10, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.1)", backgroundColor: "rgba(5,9,18,0.92)" }}>
        {(Object.keys(NAZWY) as Zakl[]).map((k) => (
          <Pressable key={k} onPress={() => setZakl(k)} accessibilityRole="tab" accessibilityState={{ selected: zakl === k }} style={{ flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderBottomWidth: 3, borderBottomColor: zakl === k ? "#fff" : "transparent" }}>
            <Text style={T("", { fontSize: width < 400 ? 9.5 : 11, fontWeight: "900", color: zakl === k ? "#fff" : K.szary })} numberOfLines={1}>{NAZWY[k]}</Text>
          </Pressable>
        ))}
        <Pressable onPress={onWznow} accessibilityRole="button" style={{ flex: width < 400 ? 1.1 : 1.3, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 6, backgroundColor: ZIELONY }}>
          <Text style={T("", { fontSize: 14, fontWeight: "900", color: "#06240f" })}>WZNÓW</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Ukryte portrety składu (i ławki) montowane od otwarcia meczu — silnik twarzy piecze je w tle (kolejka z budżetem 12 ms),
 *  więc w menu pauzy karty od razu mają twarze. Rozmiar 1 px, niewidoczne, bez dotyku. */
export function WstepnePortrety({ s, ids }: { s: StanGry; ids: string[] }) {
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: 1, height: 1, opacity: 0, overflow: "hidden" }}>
      {ids.map((id) => { const zz = s.zawodnicy[id]; return zz ? <TwarzZawodnika key={id} s={s} z={zz} rozmiar={8} /> : null; })}
    </View>
  );
}

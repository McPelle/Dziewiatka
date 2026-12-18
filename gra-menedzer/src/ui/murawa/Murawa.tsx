// Ekran „Murawa” (Więcej → Klub): murawa jako osobna gałąź klubu. Zakładki:
// • Stan — jakość, oceny sędziów, mapa zużycia (pola bramkowe, środek, linie asystentów), prognoza na 14 dni, budżet;
// • Koszenie — wybór wzoru (pasy, szachownica, kratka, ukos, romby, koła…), liczby pasów, wysokości i herbu w kole
//   środkowym z podglądem 3D (materiał murawy ze stadionu) albo 2D; ten sam wybór widać na stadionie 3D i w meczu;
// • Pielęgnacja — plany nawożenia/nawadniania, trening na płycie, zabiegi teraz i w kalendarzu;
// • Zima — podgrzewanie (tryb, źródło, koszt na dobę), plandeki, lampy, odśnieżanie;
// • Licencja — kryteria PZPN/UEFA szczebla, oceny po meczach, kary, nagroda za murawę;
// • Zaplecze — greenkeeper (umiejętności), ludzie, sprzęt, projekty i przetargi (fikcyjne firmy), imprezy na stadionie;
// • Historia — wykres jakości/wysokości/pokrycia, dziennik zabiegów.
// Logika: engine/murawa (README: scripts/murawa/README.md).
import { useEffect, useState, type JSX } from "react";
import { Alert, Platform, Pressable, ScrollView, Text, View } from "react-native";
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Polyline, Rect, Text as SvgText } from "react-native-svg";
import type { StanGry } from "../../engine/types";
import {
  CHOROBY, HYBRYDY, KOLEJNOSC_SPRZETU, KOLEJNOSC_WZOROW, MIES_M, MIESZANKI, NAWIERZCHNIE, NX, NY, PLAN_NAWADNIANIA, PLAN_NAWOZENIA, NAZWA_PLANU, PROJEKTY, SPRZET,
  WZORY, ZABIEGI, brakDoZabiegu, cenaSprzetu, fmtNrMurawy, kandydaciGreenkeepera, kosztZabiegu, kryteriaMurawy, kupSprzet, oglosPrzetargMurawy,
  poziomSprzetuKoszenia, raportMurawy, ustawKoszenie, ustawPlan, ustawPodgrzewanie, usunZabieg, wybierzOferteMurawy, wykonajTeraz, wymogiSzczebla, zapewnijMurawe,
  zaplanujImpreze, zaplanujZabieg, zarejestrujStanMurawy, zatrudnijGreenkeepera, widokMurawy, ogrzewanieMurawy, inspekcjaUefa, wOkresiePodgrzewania,
  type PoziomPlanu, type RodzajProjektu, type RodzajZabiegu, type StanMurawy, type WzorKoszeniaGry,
} from "../../engine/murawa";
import { K, st } from "../styl";
import { zl } from "../format";
import { PustyStan, Sekcja, SiatkaKafli, WierszDanych } from "../komponenty";
import { imieINazwisko } from "../../engine/odmiana";
import { odm } from "../../engine/losuj";
import { leniwy } from "../leniwe/leniwy";
import { Stadion3DWidok } from "../leniwe/trojwymiar";
import { grafika3D } from "../leniwe/grafika";
import { WyborSiatki } from "../osrodek/WyborSiatki"; // siatki bramkowe (engine/osrodek)
import type { PropsPodgladu } from "./PodgladMurawy3D";
import { komunikat } from "../okna";

const PodgladMurawy3D = leniwy<PropsPodgladu>(() => import("./PodgladMurawy3D").then((m) => m.PodgladMurawy3D), {
  zastepczy: (p) => <View style={{ height: p.wysokoscWidoku ?? 220, borderRadius: 12, backgroundColor: "#0b1a12" }} />,
});

// komunikaty w stylu gry (ui/okna) — bez systemowych okienek
type Zakl = "stan" | "koszenie" | "pielegnacja" | "zima" | "licencja" | "zaplecze" | "historia";
const ZAKLADKI: [Zakl, string][] = [["stan", "Stan"], ["koszenie", "Koszenie"], ["pielegnacja", "Pielęgnacja"], ["zima", "Zima"], ["licencja", "Licencja"], ["zaplecze", "Zaplecze"], ["historia", "Historia"]];

function Chip({ tekst, akt, onPress, wyl }: { tekst: string; akt?: boolean; onPress: () => void; wyl?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[st.chip, akt && st.chipAktywny, { paddingVertical: 5, minHeight: 34, opacity: wyl ? 0.45 : 1 }]}>
      <Text style={{ color: akt ? K.naZlocie : K.tekst, fontSize: 12.5, fontWeight: "800" }}>{tekst}</Text>
    </Pressable>
  );
}
function Maly({ tekst, onPress }: { tekst: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[st.przyciskMaly, { marginLeft: 6 }]}><Text style={st.przyciskMalyTekst}>{tekst}</Text></Pressable>;
}
function Krokomierz({ etyk, wart, jedn, minus, plus }: { etyk: string; wart: string | number; jedn?: string; minus: () => void; plus: () => void }) {
  return (
    <View style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }]}>
      <Text style={{ color: K.szary, fontSize: 13.5, flex: 1 }}>{etyk}</Text>
      <Pressable onPress={minus} style={[st.przyciskMaly, { minWidth: 38, alignItems: "center" }]}><Text style={st.przyciskMalyTekst}>−</Text></Pressable>
      <Text style={{ color: K.tekst, fontWeight: "900", fontSize: 15, minWidth: 64, textAlign: "center" }}>{wart}{jedn ? ` ${jedn}` : ""}</Text>
      <Pressable onPress={plus} style={[st.przyciskMaly, { minWidth: 38, alignItems: "center" }]}><Text style={st.przyciskMalyTekst}>+</Text></Pressable>
    </View>
  );
}
function Pasek({ wart, max = 1, kolor = K.akcent2 }: { wart: number; max?: number; kolor?: string }) {
  return (
    <View style={{ height: 7, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.08)", overflow: "hidden", flex: 1 }}>
      <View style={{ width: `${Math.max(0, Math.min(100, (wart / max) * 100))}%`, height: "100%", backgroundColor: kolor }} />
    </View>
  );
}
const kolorJakosci = (j: number) => (j >= 84 ? K.akcent2 : j >= 66 ? K.zielony : j >= 50 ? K.akcent : K.czerwony);

// ——————————————— rysunki 2D ———————————————
/** Linie boiska (rzut z góry) w układzie: x 0..dl, y 0..sz. */
function LinieBoiska({ dl, sz, sk }: { dl: number; sz: number; sk: number }) {
  const s = (v: number) => v * sk, c = { stroke: "rgba(255,255,255,0.85)", strokeWidth: 1.2, fill: "none" };
  return (
    <G>
      <Rect x={s(0)} y={s(0)} width={s(dl)} height={s(sz)} {...c} />
      <Line x1={s(dl / 2)} y1={0} x2={s(dl / 2)} y2={s(sz)} {...c} />
      <Circle cx={s(dl / 2)} cy={s(sz / 2)} r={s(9.15)} {...c} />
      {[0, 1].map((b) => {
        const x0 = b ? dl - 16.5 : 0, x1 = b ? dl - 5.5 : 0;
        return (
          <G key={b}>
            <Rect x={s(x0)} y={s(sz / 2 - 20.16)} width={s(16.5)} height={s(40.32)} {...c} />
            <Rect x={s(x1)} y={s(sz / 2 - 9.16)} width={s(5.5)} height={s(18.32)} {...c} />
          </G>
        );
      })}
    </G>
  );
}

/** Wzór koszenia z góry (2D): pasy jasne/ciemne, nakładki dla kratki/rombów, herb w kole środkowym. */
function Wzor2D({ wzor, pasy, wysokosc, logo, dl, sz, szer, sztuczna }: { wzor: WzorKoszeniaGry; pasy: number; wysokosc: number; logo: boolean; dl: number; sz: number; szer: number; sztuczna: boolean }) {
  const sk = (szer - 8) / dl, H = sz * sk + 8;
  const kontrast = Math.max(0.05, Math.min(0.22, 0.06 + wysokosc / 260));
  const jas = sztuczna ? "#2f8a3a" : "#4c9a3a", ciem = sztuczna ? "#2a7f35" : `rgba(20,50,10,${kontrast * 2.2})`;
  const w = dl / Math.max(2, pasy);
  const el: JSX.Element[] = [];
  const przez = (n: number, f: (i: number) => JSX.Element | null) => { for (let i = 0; i < n; i++) { const e = f(i); if (e) el.push(e); } };
  if (!sztuczna) {
    if (wzor === "pasy" || wzor === "kratka") przez(Math.ceil(dl / w), (i) => (i % 2 ? <Rect key={`p${i}`} x={i * w * sk} y={0} width={w * sk} height={sz * sk} fill={ciem} /> : null));
    if (wzor === "pasyWzdluz") { const n = Math.max(2, Math.floor(pasy * 0.5)), w2 = sz / n; przez(n, (i) => (i % 2 ? <Rect key={`w${i}`} x={0} y={i * w2 * sk} width={dl * sk} height={w2 * sk} fill={ciem} /> : null)); }
    if (wzor === "kratka") { const n = Math.max(2, Math.floor(pasy * 0.6)), w2 = sz / n; przez(n, (i) => (i % 2 ? <Rect key={`k${i}`} x={0} y={i * w2 * sk} width={dl * sk} height={w2 * sk} fill={ciem} opacity={0.6} /> : null)); }
    if (wzor === "szachownica") { const n = Math.max(2, Math.round(sz / w)), w2 = sz / n; for (let i = 0; i < Math.ceil(dl / w); i++) for (let j = 0; j < n; j++) if ((i + j) % 2) el.push(<Rect key={`s${i}-${j}`} x={i * w * sk} y={j * w2 * sk} width={w * sk} height={w2 * sk} fill={ciem} />); }
    if (wzor === "ukos" || wzor === "romby") {
      const d = w * 1.0, n = Math.ceil((dl + sz) / d) + 2;
      przez(n, (i) => (i % 2 ? <Path key={`u${i}`} d={`M${(i * d - sz) * sk},${sz * sk} L${(i * d) * sk},0 L${(i * d + d) * sk},0 L${(i * d + d - sz) * sk},${sz * sk} Z`} fill={ciem} /> : null));
      if (wzor === "romby") przez(n, (i) => (i % 2 ? <Path key={`r${i}`} d={`M${(i * d - sz) * sk},0 L${(i * d) * sk},${sz * sk} L${(i * d + d) * sk},${sz * sk} L${(i * d + d - sz) * sk},0 Z`} fill={ciem} opacity={0.6} /> : null));
    }
    if (wzor === "kola") { const r0 = w * 0.8, n = Math.ceil(Math.hypot(dl, sz) / 2 / r0); for (let i = n; i >= 1; i--) el.push(<Circle key={`c${i}`} cx={(dl / 2) * sk} cy={(sz / 2) * sk} r={i * r0 * sk} fill={i % 2 ? ciem : jas} />); }
  } else przez(Math.ceil(dl / 4), (i) => (i % 2 ? <Rect key={`z${i}`} x={i * 4 * sk} y={0} width={4 * sk} height={sz * sk} fill={ciem} /> : null));
  let herb: JSX.Element | null = null;
  if (logo && !sztuczna) {
    const pkt: string[] = []; for (let i = 0; i <= 120; i++) { const a = (i / 120) * Math.PI * 2, r = 3.4 + 1.5 * Math.cos(5 * a); pkt.push(`${((dl / 2) + Math.cos(a) * r) * sk},${((sz / 2) + Math.sin(a) * r) * sk}`); }
    herb = <G><Path d={`M${pkt.join(" L")} Z`} fill="#6cc04a" opacity={0.9} /><Circle cx={(dl / 2) * sk} cy={(sz / 2) * sk} r={6.2 * sk} stroke="#6cc04a" strokeWidth={0.7 * sk} fill="none" /></G>;
  }
  return (
    <Svg width={szer} height={H}>
      <Rect x={0} y={0} width={szer} height={H} rx={8} fill="#2e6a26" />
      <G x={4} y={4}>
        <Defs><ClipPath id="boisko"><Rect x={0} y={0} width={dl * sk} height={sz * sk} /></ClipPath></Defs>
        <Rect x={0} y={0} width={dl * sk} height={sz * sk} fill={jas} />
        <G clipPath="url(#boisko)">{el}{herb}</G>
        <LinieBoiska dl={dl} sz={sz} sk={sk} />
      </G>
    </Svg>
  );
}

/** Mapa zużycia 12×8 (pokrycie trawą w strefach). */
function MapaZuzycia({ mapa, dl, sz, szer, sztuczna }: { mapa: number[]; dl: number; sz: number; szer: number; sztuczna: boolean }) {
  const sk = (szer - 8) / dl, H = sz * sk + 8, cw = dl / NX, ch = sz / NY;
  const kol = (v: number) => {
    if (sztuczna) return "#2f8a3a";
    const t = Math.max(0, Math.min(1, (v - 0.45) / 0.5));
    const r = Math.round(150 + (60 - 150) * t), g = Math.round(110 + (150 - 110) * t), b = Math.round(55 + (50 - 55) * t);
    return `rgb(${r},${g},${b})`;
  };
  return (
    <Svg width={szer} height={H}>
      <Rect x={0} y={0} width={szer} height={H} rx={8} fill="#24401f" />
      <G x={4} y={4}>
        {mapa.map((v, k) => <Rect key={k} x={(k % NX) * cw * sk} y={Math.floor(k / NX) * ch * sk} width={cw * sk + 0.5} height={ch * sk + 0.5} fill={kol(v)} />)}
        {!sztuczna ? mapa.map((v, k) => (v < 0.6 ? <SvgText key={`t${k}`} x={((k % NX) + 0.5) * cw * sk} y={(Math.floor(k / NX) + 0.62) * ch * sk} fontSize={9} fill="#fff" textAnchor="middle">{Math.round(v * 100)}</SvgText> : null)) : null}
        <LinieBoiska dl={dl} sz={sz} sk={sk} />
      </G>
    </Svg>
  );
}

/** Wykres historii: jakość, pokrycie, wysokość. */
function WykresHistorii({ st: m, szer }: { st: StanMurawy; szer: number }) {
  const h = m.historia.slice(-122);
  if (h.length < 3) return <PustyStan maly ikona="📈" tytul="Za mało danych" podpowiedz="Wykres pojawi się po kilku tygodniach gry." />;
  const H = 150, x = (i: number) => 26 + (i / (h.length - 1)) * (szer - 34), y = (v: number, max: number) => 8 + (1 - v / max) * (H - 26);
  const linia = (f: (p: (typeof h)[number]) => number, max: number) => h.map((p, i) => `${x(i).toFixed(1)},${y(f(p), max).toFixed(1)}`).join(" ");
  const etyk: JSX.Element[] = []; let mies = -1;
  h.forEach((p, i) => { const d = new Date(p.nr * 86400000); if (d.getUTCMonth() !== mies && d.getUTCDate() <= 4) { mies = d.getUTCMonth(); etyk.push(<SvgText key={i} x={x(i)} y={H - 4} fontSize={9} fill={K.szary} textAnchor="middle">{MIES_M[mies].slice(0, 3)}</SvgText>); } });
  return (
    <View>
      <Svg width={szer} height={H}>
        {[0, 25, 50, 75, 100].map((v) => <G key={v}><Line x1={26} x2={szer - 8} y1={y(v, 100)} y2={y(v, 100)} stroke="rgba(255,255,255,0.07)" /><SvgText x={22} y={y(v, 100) + 3} fontSize={8.5} fill={K.szary} textAnchor="end">{v}</SvgText></G>)}
        <Polyline points={linia((p) => p.z * 100, 100)} stroke="#7fbf5a" strokeWidth={1.6} fill="none" />
        <Polyline points={linia((p) => p.h, 80)} stroke={K.niebieski} strokeWidth={1.4} fill="none" strokeDasharray="4,3" />
        <Polyline points={linia((p) => p.j, 100)} stroke={K.akcent} strokeWidth={2} fill="none" />
        {etyk}
      </Svg>
      <Text style={[st.maly, { fontSize: 11 }]}><Text style={{ color: K.akcent }}>■</Text> jakość (0–100)  <Text style={{ color: "#7fbf5a" }}>■</Text> pokrycie trawą (%)  <Text style={{ color: K.niebieski }}>■</Text> wysokość (0–80 mm)</Text>
    </View>
  );
}

// ——————————————— zakładki ———————————————
function Stan({ s, szer }: { s: StanGry; szer: number }) {
  const m = zapewnijMurawe(s); const r = raportMurawy(s); const k = s.kluby[s.mojKlub];
  const szt = m.nawierzchnia === "sztuczna";
  return (
    <>
      <Sekcja tytul="Stan płyty" ikona="🌱" prawy={<Text style={{ color: kolorJakosci(r.jakosc), fontWeight: "900" }}>{r.jakosc}/100</Text>}>
        <Text style={[st.tekst, { fontWeight: "800" }]}>Murawa {r.slowo}</Text>
        <SiatkaKafli kolumny={3} styl={{ marginTop: 8 }} kafle={[
          { etykieta: "Ocena", wartosc: r.ocenaSr != null ? String(r.ocenaSr).replace(".", ",") : "—", pod: "sędziów, 1–6", kolor: r.ocenaSr != null && r.ocenaSr >= 4.5 ? K.akcent2 : undefined },
          { etykieta: szt ? "Włókna" : "Trawa", wartosc: szt ? `${String(r.wiekLat).replace(".", ",")} l.` : `${r.pokrycie}%`, pod: szt ? "wiek" : `bramki ${r.bramkowe}%` },
          { etykieta: "Wysokość", wartosc: szt ? "—" : `${r.wysokosc} mm`, pod: szt ? "sztuczna" : `cel ${r.cel} mm` },
        ]} />
        <WierszDanych pierwszy etyk="Nawierzchnia" wart={`${NAWIERZCHNIE[m.nawierzchnia].nazwa}${m.hybryda ? ` (${HYBRYDY[m.hybryda].nazwa})` : ""}${m.podgrzewanie.jest ? ", podgrzewana" : ""}`} />
        {!szt ? <WierszDanych etyk="Mieszanka traw" wart={MIESZANKI[m.mieszanka].nazwa} /> : null}
        {m.certyfikat ? <WierszDanych etyk="Certyfikat FIFA" wart={`${m.certyfikat.klasa === "QualityPro" ? "Quality Pro" : "Quality"} do ${fmtNrMurawy(m.certyfikat.doNr)}`} kolor={m.certyfikat.doNr < m.pamiec.ostatniNr ? K.czerwony : undefined} /> : null}
        <WierszDanych etyk="Podłoże" wart={`${m.podloze.piasek >= 0.7 ? "warstwa piaskowa" : m.podloze.piasek >= 0.4 ? "piasek z ziemią" : "rodzimy grunt"}, drenaż ${Math.round(m.podloze.drenaz * 100)}%`} />
        <WierszDanych etyk="Nawadnianie" wart={m.podloze.nawadnianie === "automatyczne" ? "deszczownie automatyczne" : m.podloze.nawadnianie === "waz" ? "wąż i zraszacz" : "brak — tylko deszcz"} />
        <WierszDanych etyk="Wymiary" wart={`${m.wymiary.dl} × ${m.wymiary.sz} m`} />
        <WierszDanych etyk="Wiek płyty" wart={`${Number.isInteger(r.wiekLat) ? odm(r.wiekLat, "rok", "lata", "lat") : `${String(r.wiekLat).replace(".", ",")} roku`}${r.ostatniaWymianaNr ? ` (ostatnia wymiana ${fmtNrMurawy(r.ostatniaWymianaNr)})` : ""}`} />
        {m.choroba ? <WierszDanych etyk="Choroba" wart={`${CHOROBY[m.choroba.rodzaj].nazwa} (${Math.round(m.choroba.nasilenie * 100)}%)`} kolor={K.czerwony} /> : null}
        {m.snieg > 0.5 ? <WierszDanych etyk="Śnieg na płycie" wart={`${Math.round(m.snieg)} cm`} /> : null}
        {m.zamarznieta ? <WierszDanych etyk="Grunt" wart="zamarznięty" kolor={K.niebieski} /> : null}
        {m.kretowiska > 0 ? <WierszDanych etyk="Kretowiska" wart={`${Math.round(m.kretowiska)}`} kolor={K.akcent} /> : null}
        {m.zalanie > 0.2 ? <WierszDanych etyk="Woda na płycie" wart={`${Math.round(m.zalanie * 100)}%`} kolor={K.niebieski} /> : null}
        {!szt ? <View style={{ marginTop: 6, gap: 6 }}>
          {([["Gęstość darni", m.gestosc], ["Wilgotność gleby", m.wilgoc], ["Azot", m.azot], ["Równość", m.rownosc], ["Zieleń", m.kolor], ["Zbicie gleby", m.zbicie]] as [string, number][]).map(([e, v]) => (
            <View key={e} style={[st.wiersz, { gap: 8 }]}><Text style={{ color: K.szary, fontSize: 12.5, width: 118 }}>{e}</Text><Pasek wart={v} kolor={e === "Zbicie gleby" ? (v > 0.5 ? K.czerwony : K.akcent) : undefined} /><Text style={{ color: K.tekst, fontSize: 12, width: 36, textAlign: "right" }}>{Math.round(v * 100)}%</Text></View>
          ))}
        </View> : null}
      </Sekcja>
      <Sekcja tytul="Mapa zużycia" ikona="🗺">
        <MapaZuzycia mapa={m.mapa} dl={m.wymiary.dl} sz={m.wymiary.sz} szer={szer} sztuczna={szt} />
        <Text style={[st.maly, { fontSize: 11.5, marginTop: 6 }]}>{szt ? "Sztuczna trawa nie łysieje — zużywa się równo (wytarte włókna, ubity granulat)." : "Brązowe strefy to wydeptana darń (liczba = % trawy): pola bramkowe, środek boiska i pasy wzdłuż linii, po których biegają sędziowie asystenci."}</Text>
      </Sekcja>
      <Sekcja tytul="Prognoza na 14 dni" ikona="🌤">
        {r.prognoza.length ? r.prognoza.map((p, i) => (
          <View key={p.nr} style={[st.wiersz, { paddingVertical: 4, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia, gap: 8 }]}>
            <Text style={{ color: K.szary, fontSize: 12, width: 82 }}>{fmtNrMurawy(p.nr)}</Text>
            <Text style={{ color: K.tekst, fontSize: 12, width: 54 }}>{p.tGleby.toFixed(0)}°C gl.</Text>
            {!szt ? <Pasek wart={p.wzrost} max={4} kolor="#7fbf5a" /> : <View style={{ flex: 1 }} />}
            <Text style={{ color: K.szary, fontSize: 11.5, width: 50, textAlign: "right" }}>{!szt ? `+${p.wzrost.toFixed(1).replace(".", ",")}` : ""}</Text>
            <Text style={{ color: p.ryzyko ? K.czerwony : K.szary, fontSize: 11.5, width: 92, textAlign: "right" }} numberOfLines={1}>{p.ryzyko ?? (p.podgrzewanie > 0 ? zl(p.podgrzewanie) : "")}</Text>
          </View>
        )) : <Text style={st.maly}>Brak prognozy.</Text>}
        <Text style={[st.maly, { fontSize: 11 }]}>Pasek: przyrost trawy w mm na dobę. Wzrost rusza przy ok. 6°C gleby, najszybszy przy 15–24°C.{k.poziom <= 2 ? " Kwota: koszt podgrzewania tej doby." : ""}</Text>
      </Sekcja>
      <Sekcja tytul="Budżet murawy" ikona="💰">
        <View style={[st.wiersz, { gap: 8, marginBottom: 6 }]}><Pasek wart={r.budzet.wydano} max={Math.max(1, r.budzet.limit)} kolor={r.budzet.wydano > r.budzet.limit ? K.czerwony : K.akcent2} /><Text style={{ color: K.tekst, fontSize: 12.5 }}>{zl(r.budzet.wydano)} / {zl(r.budzet.limit)}</Text></View>
        {Object.entries(r.budzet.pozycje).filter(([kl, v]) => v > 0 && kl !== "podgrzewanie" && kl !== "kary").sort((a, b) => b[1] - a[1]).slice(0, 10).map(([kl, v], i) => <WierszDanych key={kl} pierwszy={i === 0} etyk={ZABIEGI[kl as RodzajZabiegu]?.nazwa ?? NAZWY_POZYCJI[kl] ?? kl} wart={zl(v)} />)}
        <WierszDanych etyk="Podgrzewanie (osobno)" wart={zl(r.budzet.podgrzewanie)} />
        {r.budzet.kary ? <WierszDanych etyk="Kary za boisko" wart={zl(r.budzet.kary)} kolor={K.czerwony} /> : null}
      </Sekcja>
    </>
  );
}
const NAZWY_POZYCJI: Record<string, string> = { pensje: "pensje ludzi", sprzet: "sprzęt", inwestycje: "inwestycje (umowy)", lampy: "prąd do lamp", pielegnacja: "pielęgnacja bieżąca", woda: "woda", kary: "kary", protokol: "protokół podgrzewania" };

function Koszenie({ s, szer, odsw }: { s: StanGry; szer: number; odsw: () => void }) {
  const m = zapewnijMurawe(s); const k = s.kluby[s.mojKlub];
  const [tryb, setTryb] = useState<"3d" | "2d">(grafika3D() ? "3d" : "2d");
  const [stadion, setStadion] = useState(false);
  const szt = m.nawierzchnia === "sztuczna";
  const ps = poziomSprzetuKoszenia(m);
  const zm = (z: Parameters<typeof ustawKoszenie>[1]) => { const b = ustawKoszenie(s, z); if (b) komunikat(b); odsw(); };
  const w = widokMurawy(s, k.id) ?? { zuzycie: 0.2, snieg: 0 };
  const zakres = raportMurawy(s).zakres;
  return (
    <>
      <Sekcja tytul="Podgląd" ikona="👁" prawy={<View style={{ flexDirection: "row", gap: 6 }}><Chip tekst="3D" akt={tryb === "3d"} onPress={() => setTryb("3d")} /><Chip tekst="2D" akt={tryb === "2d"} onPress={() => setTryb("2d")} /></View>}>
        {tryb === "3d"
          ? <PodgladMurawy3D poziom={k.poziom} wzor={m.koszenie.wzor} pasy={m.koszenie.pasy} wysokosc={szt ? 40 : m.koszenie.wysokoscMm} logo={m.koszenie.logo} zuzycie={w.zuzycie} sztuczna={szt} snieg={w.snieg > 3} mokro={false} wymiary={[m.wymiary.dl, m.wymiary.sz]} wysokoscWidoku={Math.round(szer * 0.6)} />
          : <Wzor2D wzor={m.koszenie.wzor} pasy={m.koszenie.pasy} wysokosc={m.koszenie.wysokoscMm} logo={m.koszenie.logo} dl={m.wymiary.dl} sz={m.wymiary.sz} szer={szer} sztuczna={szt} />}
        <Text style={[st.maly, { fontSize: 11.5, marginTop: 6 }]}>{tryb === "3d" ? "Kamera jak w transmisji — pasy zmieniają odcień, gdy patrzysz z drugiej strony (źdźbła pochylone w kierunku jazdy kosiarki). Przeciągnij, żeby obrócić." : "Rzut z góry: jasne pasy kosiarka kładzie „od kamery”, ciemne „do kamery”."}</Text>
        <View style={{ marginTop: 8 }}>
          <Pressable onPress={() => { zarejestrujStanMurawy(s); setStadion((x) => !x); }} style={[st.przyciskDrugi, { marginHorizontal: 0 }]}><Text style={st.przyciskDrugiTekst}>{stadion ? "Schowaj stadion" : "🏟 Zobacz na stadionie 3D"}</Text></Pressable>
        </View>
        {stadion ? <View style={{ marginTop: 8 }}><Stadion3DWidok key={`${m.koszenie.wzor}-${m.koszenie.pasy}-${m.koszenie.wysokoscMm}-${m.koszenie.logo}`} s={s} swiat={s} klub={k} wysokosc={Math.round(szer * 0.7)} /></View> : null}
      </Sekcja>
      <Sekcja tytul="Wzór koszenia" ikona="✂️">
        {szt ? <Text style={st.maly}>Sztucznej trawy się nie kosi. Pasy na sztucznej nawierzchni to rolki włókien w dwóch odcieniach — położone raz na lata.</Text> : (
          <>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {KOLEJNOSC_WZOROW.map((wz) => <Chip key={wz} tekst={WZORY[wz].nazwa} akt={m.koszenie.wzor === wz} wyl={WZORY[wz].minPoziomSprzetu > ps} onPress={() => zm({ wzor: wz })} />)}
            </View>
            <Text style={[st.maly, { marginTop: 6 }]}>{WZORY[m.koszenie.wzor].opis}. Pracochłonność: {"●".repeat(Math.max(1, Math.round(WZORY[m.koszenie.wzor].trudnosc)))}{"○".repeat(Math.max(0, 3 - Math.round(WZORY[m.koszenie.wzor].trudnosc)))}</Text>
            {ps < 2 ? <Text style={[st.maly, { color: K.akcent, marginTop: 4 }]}>Ostre pasy, koła i romby wymagają kosiarki bębnowej z wałkiem (zakładka Zaplecze → Sprzęt).</Text> : null}
            <Krokomierz etyk="Liczba pasów" wart={m.koszenie.pasy} minus={() => zm({ pasy: m.koszenie.pasy - 2 })} plus={() => zm({ pasy: m.koszenie.pasy + 2 })} />
            <Text style={[st.maly, { fontSize: 11.5 }]}>Szerokość pasa: {(m.wymiary.dl / m.koszenie.pasy).toFixed(1).replace(".", ",")} m. Pasy w transmisjach pomagają sędziom VAR rysować linie spalonego.</Text>
          </>
        )}
      </Sekcja>
      {!szt ? (
        <Sekcja tytul="Wysokość i częstotliwość" ikona="📏">
          <Krokomierz etyk="Wysokość koszenia" wart={m.koszenie.wysokoscMm} jedn="mm" minus={() => zm({ wysokoscMm: m.koszenie.wysokoscMm - 1 })} plus={() => zm({ wysokoscMm: m.koszenie.wysokoscMm + 1 })} />
          <Text style={[st.maly, { fontSize: 11.5 }]}>Typowo na tym szczeblu: {zakres[0]}–{zakres[2]} mm (najczęściej {zakres[1]} mm). Niżej = szybsza piłka i ostrzejsze pasy, ale słabsza darń w upale i zimą; wyżej = trawa wolniejsza, ale odporniejsza.</Text>
          <Krokomierz etyk="Koszeń w tygodniu" wart={m.koszenie.naTydzien} minus={() => zm({ naTydzien: m.koszenie.naTydzien - 1 })} plus={() => zm({ naTydzien: m.koszenie.naTydzien + 1 })} />
          <Text style={[st.maly, { fontSize: 11.5 }]}>Zasada jednej trzeciej: jednym koszeniem nie ścina się więcej niż 1/3 źdźbła — przy rzadkim koszeniu trawa przerasta i żółknie po cięciu.</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
            <Chip tekst={m.koszenie.logo ? "🎯 Herb w kole: zawsze" : "🎯 Herb w kole: nie"} akt={m.koszenie.logo} onPress={() => zm({ logo: !m.koszenie.logo })} />
            <Chip tekst={m.plan.logoNaWielkieMecze ? "Herb na wielkie mecze ✓" : "Herb na wielkie mecze"} akt={m.plan.logoNaWielkieMecze} onPress={() => { ustawPlan(s, { logoNaWielkieMecze: !m.plan.logoNaWielkieMecze }); odsw(); }} />
            <Chip tekst={m.plan.polewaniePrzedMeczem ? "🚿 Polewanie przed meczem ✓" : "🚿 Polewanie przed meczem"} akt={m.plan.polewaniePrzedMeczem} onPress={() => { ustawPlan(s, { polewaniePrzedMeczem: !m.plan.polewaniePrzedMeczem }); odsw(); }} />
          </View>
          <Text style={[st.maly, { fontSize: 11.5, marginTop: 6 }]}>Dzień przed meczem greenkeeper kosi płytę we wzór i maluje linie. Polanie przed meczem i w przerwie przyspiesza grę po ziemi.</Text>
        </Sekcja>
      ) : null}
      <WyborSiatki s={s} odsw={odsw} />
    </>
  );
}

const ZABIEGI_LISTA: RodzajZabiegu[] = ["koszenie", "nawozenie", "nawadnianie", "wertykulacja", "aeracja", "piaskowanie", "dosiewka", "walowanie", "oprysk", "malowanieLinii", "zwalczanieKretow", "wymianaBramkowe", "wymianaDarni", "plandeka", "odsniezanie", "doswietlanie", "logo"];
function Pielegnacja({ s, odsw }: { s: StanGry; odsw: () => void }) {
  const m = zapewnijMurawe(s); const k = s.kluby[s.mojKlub];
  const [dzien, setDzien] = useState(1);
  const akcja = (f: () => string | null, ok?: string) => { const b = f(); if (b) komunikat(b); else if (ok) komunikat(ok); odsw(); };
  const plany: PoziomPlanu[] = ["brak", "oszczedne", "standard", "intensywne"];
  const nr0 = m.pamiec.ostatniNr;
  return (
    <>
      <Sekcja tytul="Plan pielęgnacji" ikona="🗓">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Chip tekst={m.plan.auto ? "🤖 Greenkeeper decyduje" : "✋ Decydujesz sam"} akt={m.plan.auto} onPress={() => { ustawPlan(s, { auto: !m.plan.auto }); odsw(); }} />
        </View>
        <Text style={[st.maly, { fontSize: 11.5, marginTop: 4 }]}>{m.plan.auto ? "Greenkeeper sam dosiewa ubytki, wertykuluje, aeruje i walczy z chorobami — w granicach budżetu." : "Zabiegi tylko te, które zlecisz albo zaplanujesz."}</Text>
        <Text style={[st.tekst, { fontWeight: "800", marginTop: 10 }]}>Nawożenie</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>{plany.map((p) => <Chip key={p} tekst={NAZWA_PLANU[p]} akt={m.plan.nawozenie === p} onPress={() => { ustawPlan(s, { nawozenie: p }); odsw(); }} />)}</View>
        <Text style={st.maly}>{PLAN_NAWOZENIA[m.plan.nawozenie].opis}</Text>
        <Text style={[st.tekst, { fontWeight: "800", marginTop: 10 }]}>Nawadnianie</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>{plany.map((p) => <Chip key={p} tekst={NAZWA_PLANU[p]} akt={m.plan.nawadnianie === p} wyl={m.podloze.nawadnianie === "brak" && p !== "brak"} onPress={() => { ustawPlan(s, { nawadnianie: p }); odsw(); }} />)}</View>
        <Text style={st.maly}>{PLAN_NAWADNIANIA[m.plan.nawadnianie].opis}{m.podloze.nawadnianie === "brak" ? " — klub nie ma czym podlewać (projekt: automatyczne nawadnianie)." : ""}</Text>
        <Text style={[st.tekst, { fontWeight: "800", marginTop: 10 }]}>Trening na płycie głównej</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
          {([["glowne", "normalnie"], ["rozruch", "tylko rozruch"], ["zakaz", "zakaz"]] as const).map(([v, e]) => <Chip key={v} tekst={e} akt={m.plan.trening === v} onPress={() => { ustawPlan(s, { trening: v }); odsw(); }} />)}
        </View>
        <Text style={st.maly}>{m.boiskoTreningoweSztuczne || (k.obiekty?.baza ?? 0) >= 1 ? "Klub ma boisko treningowe — płyta główna odpoczywa między meczami." : "Bez boiska treningowego drużyna trenuje na płycie meczowej — to ją niszczy najbardziej (pola karne, środek)."}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
          <Chip tekst={m.plan.oprysk ? "🧴 Oprysk zapobiegawczy ✓" : "🧴 Oprysk zapobiegawczy"} akt={m.plan.oprysk} onPress={() => { ustawPlan(s, { oprysk: !m.plan.oprysk }); odsw(); }} />
        </View>
      </Sekcja>
      <Sekcja tytul="Zabiegi" ikona="🧰" prawy={<Text style={{ color: K.szary, fontSize: 12 }}>termin: {fmtNrMurawy(nr0 + dzien)}</Text>}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>{[1, 2, 3, 5, 7, 14].map((d) => <Chip key={d} tekst={d === 1 ? "jutro" : `za ${d} dni`} akt={dzien === d} onPress={() => setDzien(d)} />)}</View>
        {ZABIEGI_LISTA.map((r, i) => {
          const z = ZABIEGI[r]; const bl = brakDoZabiegu(m, r); const c = kosztZabiegu(m, r, k.poziom);
          return (
            <View key={r} style={{ paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia, opacity: bl ? 0.5 : 1 }}>
              <View style={[st.wiersz, { justifyContent: "space-between" }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[st.tekst, { fontWeight: "800" }]}>{z.ikona} {z.nazwa} <Text style={{ color: K.szary, fontWeight: "400" }}>· {zl(c)}</Text></Text>
                  <Text style={[st.maly, { fontSize: 11.5 }]}>{bl ?? z.opis}</Text>
                </View>
                {!bl ? <><Maly tekst="Teraz" onPress={() => akcja(() => wykonajTeraz(s, r), `${z.nazwa[0].toUpperCase()}${z.nazwa.slice(1)} — zrobione.`)} /><Maly tekst="Plan" onPress={() => akcja(() => zaplanujZabieg(s, r, nr0 + dzien))} /></> : null}
              </View>
            </View>
          );
        })}
      </Sekcja>
      <Sekcja tytul="Kalendarz zabiegów" ikona="📅">
        {m.kalendarz.filter((z) => !z.zrobiony && z.nr > nr0).length === 0 ? <Text style={st.maly}>Nic nie zaplanowano.</Text> : m.kalendarz.filter((z) => !z.zrobiony && z.nr > nr0).slice(0, 20).map((z, i) => (
          <View key={`${z.nr}-${z.rodzaj}`} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 5, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }]}>
            <Text style={st.tekst}>{fmtNrMurawy(z.nr)} — {ZABIEGI[z.rodzaj].ikona} {ZABIEGI[z.rodzaj].nazwa}{z.auto ? " (greenkeeper)" : ""}</Text>
            <Maly tekst="Usuń" onPress={() => { usunZabieg(s, z.nr, z.rodzaj); odsw(); }} />
          </View>
        ))}
      </Sekcja>
    </>
  );
}

function Zima({ s, odsw }: { s: StanGry; odsw: () => void }) {
  const m = zapewnijMurawe(s); const k = s.kluby[s.mojKlub]; const r = raportMurawy(s); const w = wymogiSzczebla(k.poziom);
  const pg = m.podgrzewanie; const okres = wOkresiePodgrzewania(k.poziom, m.pamiec.ostatniNr);
  const tydzien = r.prognoza.slice(0, 7).reduce((a, p) => a + p.podgrzewanie, 0);
  return (
    <>
      <Sekcja tytul="Podgrzewanie murawy" ikona="🌡">
        <WierszDanych pierwszy etyk="Wymóg na tym szczeblu" wart={w.podgrzewanie === "A" ? "obowiązkowe (kryterium A)" : w.podgrzewanie === "C" ? "zalecane" : "brak wymogu"} kolor={w.podgrzewanie === "A" && !pg.jest ? K.czerwony : undefined} />
        {w.okresPodgrzewania ? <WierszDanych etyk="Okres stałego podgrzewania" wart={`${w.okresPodgrzewania[0]} – ${w.okresPodgrzewania[1]}`} /> : null}
        {pg.jest ? (
          <>
            <WierszDanych etyk="Ogrzewanie" wart={ogrzewanieMurawy(m).nazwa} />
            <Text style={[st.maly, { fontSize: 11.5 }]}>{ogrzewanieMurawy(m).opis}.</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
              {([["auto", "automatycznie"], ["stale", "stale włączone"], ["wyl", "wyłączone"]] as const).map(([v, e]) => <Chip key={v} tekst={e} akt={pg.tryb === v} onPress={() => { const b = ustawPodgrzewanie(s, v); if (b) komunikat(b); odsw(); }} />)}
            </View>
            <Text style={[st.maly, { fontSize: 11.5, marginTop: 4 }]}>{pg.tryb === "auto" ? "Sterownik grzeje, gdy gleba schodzi w pobliże zera, i na dwa dni przed meczem." : pg.tryb === "stale" ? "Płyta grzana całą dobę — najdroższe, ale bez ryzyka." : "Instalacja stoi."}{pg.tryb === "wyl" && okres && w.podgrzewanie === "A" ? " UWAGA: wyłączenie w okresie obowiązkowym to kara Komisji Ligi." : ""}</Text>
            <SiatkaKafli kolumny={3} styl={{ marginTop: 8 }} kafle={[
              { etykieta: "Średnio na dobę", wartosc: zl(r.kosztPodgrzewaniaDoba), pod: "prognoza 14 dni" },
              { etykieta: "Najbliższy tydzień", wartosc: zl(tydzien) },
              { etykieta: "W sezonie", wartosc: zl(m.budzet.podgrzewanie), pod: `${m.sezonStat.dniPodgrzewania} dni grzania` },
            ]} />
            {w.protokol ? <WierszDanych etyk="Protokół sprawności" wart={pg.protokol != null ? `pomiary ${fmtNrMurawy(pg.protokol)}` : "jeszcze nie ma"} kolor={pg.protokol == null ? K.akcent : undefined} /> : null}
            {pg.dniWylWOkresie ? <WierszDanych etyk="Dni bez grzania w okresie obowiązkowym" wart={pg.dniWylWOkresie} kolor={K.czerwony} /> : null}
          </>
        ) : (
          <Text style={[st.maly, { marginTop: 6 }]}>Stadion nie ma podgrzewania. {w.podgrzewanie === "A" ? "Na tym szczeblu to wymóg licencyjny — ogłoś przetarg w zakładce Zaplecze (budowa trwa ok. 2–3 miesięcy, najlepiej latem)." : "Zimą mecze przy mrozie i śniegu mogą zostać przełożone przez sędziego. Podgrzewanie można zbudować w zakładce Zaplecze, ale to wydatek liczony w milionach."}</Text>
        )}
      </Sekcja>
      <Sekcja tytul="Ochrona przed mrozem i śniegiem" ikona="❄️">
        <WierszDanych pierwszy etyk="Plandeki na płytę" wart={m.plandeki ? (m.plandekaNa ? "rozłożone" : "w magazynie") : "brak"} />
        <WierszDanych etyk="Lampy doświetlające" wart={m.lampy > 0 ? `${m.lampy} wózki` : "brak"} />
        <WierszDanych etyk="Sprzęt do śniegu" wart={m.sprzet.odsniezarka != null ? SPRZET.odsniezarka.nazwa : "łopaty i ochotnicy"} />
        <Text style={[st.maly, { fontSize: 11.5, marginTop: 6 }]}>Przed meczem w mróz greenkeeper rozkłada plandeki na noc i odśnieża płytę. Bez podgrzewania zamarznięta, twarda płyta to decyzja sędziego: gramy albo przekładamy.</Text>
      </Sekcja>
    </>
  );
}

function Licencja({ s }: { s: StanGry }) {
  const m = zapewnijMurawe(s); const k = s.kluby[s.mojKlub]; const w = wymogiSzczebla(k.poziom);
  const kr = kryteriaMurawy(m, k.poziom, m.pamiec.ostatniNr);
  const uefa = k.poziom <= 1 ? inspekcjaUefa(m, k.poziom) : null;
  return (
    <>
      <Sekcja tytul="Kryteria murawy" ikona="📋">
        {kr.map((p, i) => (
          <View key={p.nazwa} style={{ paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
            <Text style={[st.tekst, { fontWeight: "800", color: p.ok ? K.tekst : K.czerwony }]}>{p.ok ? "✅" : "❌"} {p.nazwa}{p.kat !== "—" ? <Text style={{ color: K.szary, fontWeight: "400" }}> · kryterium {p.kat}</Text> : null}</Text>
            <Text style={[st.maly, { fontSize: 11.5 }]}>{p.opis}</Text>
          </View>
        ))}
      </Sekcja>
      <Sekcja tytul="Wymogi szczebla" ikona="⚖️">
        <WierszDanych pierwszy etyk="Wymiary" wart={w.wymiary} />
        <WierszDanych etyk="Nawierzchnia" wart={w.nawierzchnia} />
        <WierszDanych etyk="Kontrola" wart={w.kontrola} />
        <WierszDanych etyk="Ocena" wart={w.ocena} />
        <WierszDanych etyk="Kara za nieprzygotowane boisko" wart={`${zl(w.kara[0])} – ${zl(w.kara[1])}`} />
      </Sekcja>
      {uefa ? (
        <Sekcja tytul="Gotowość na puchary UEFA" ikona="🇪🇺">
          {uefa.ok ? <Text style={st.maly}>Płyta spełnia wymagania delegata UEFA.</Text> : uefa.zadania.map((z) => <Text key={z} style={[st.maly, { color: K.akcent }]}>• {z}</Text>)}
          <Text style={[st.maly, { fontSize: 11.5, marginTop: 4 }]}>Przed meczem europejskim delegat ogląda płytę dzień wcześniej; kluby często wymieniają darń w polach bramkowych albo całą murawę.</Text>
        </Sekcja>
      ) : null}
      <Sekcja tytul="Oceny po meczach" ikona="📝">
        {m.oceny.length === 0 ? <Text style={st.maly}>Jeszcze nikt nie oceniał boiska w tym sezonie.</Text> : m.oceny.slice(0, 15).map((o, i) => (
          <View key={`${o.nr}-${i}`} style={[st.wiersz, { paddingVertical: 5, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia, gap: 8 }]}>
            <Text style={{ color: o.ocena >= 5 ? K.akcent2 : o.ocena >= 4 ? K.tekst : o.ocena >= 3 ? K.akcent : K.czerwony, fontWeight: "900", width: 34, fontSize: 15 }}>{String(o.ocena).replace(".", ",")}</Text>
            <View style={{ flex: 1 }}>
              <Text style={st.tekst}>{fmtNrMurawy(o.nr)}{o.rywal ? ` · ${o.rywal}` : ""} <Text style={{ color: K.szary }}>({o.kto === "uefa" ? "UEFA" : o.kto === "delegat" ? "sędzia i delegat" : o.kto === "zpn" ? "ZPN" : "sędzia"})</Text></Text>
              {o.uwagi ? <Text style={[st.maly, { fontSize: 11.5 }]}>{o.uwagi}</Text> : null}
            </View>
          </View>
        ))}
        <WierszDanych etyk="Mecze / przełożone w sezonie" wart={`${m.sezonStat.mecze} / ${m.sezonStat.odwolane}`} />
        {m.sezonStat.kary ? <WierszDanych etyk="Kary w sezonie" wart={zl(m.sezonStat.kary)} kolor={K.czerwony} /> : null}
      </Sekcja>
      {m.nagrody.length ? (
        <Sekcja tytul="Wyróżnienia" ikona="🏆">
          {m.nagrody.map((n) => <Text key={`${n.sezon}-${n.nazwa}`} style={st.tekst}>Sezon {n.sezon}/{String((n.sezon + 1) % 100).padStart(2, "0")}: {n.nazwa} ({n.miejsce}. miejsce)</Text>)}
        </Sekcja>
      ) : null}
    </>
  );
}

const PROJEKTY_LISTA: RodzajProjektu[] = ["podgrzewanie", "hybryda", "naturalna", "sztuczna", "drenaz", "nawadnianie", "lampy", "plandeki", "przebudowaWymiarow", "boiskoTreningoweSztuczne"];
function Zaplecze({ s, odsw }: { s: StanGry; odsw: () => void }) {
  const m = zapewnijMurawe(s); const k = s.kluby[s.mojKlub];
  const [kand, setKand] = useState(false);
  const [ochrona, setOchrona] = useState(true);
  const akcja = (f: () => string | null, ok?: string) => { const b = f(); if (b) komunikat(b); else if (ok) komunikat(ok); odsw(); };
  const g = m.greenkeeper;
  const UM: [keyof NonNullable<typeof g>["um"], string][] = [["agronomia", "Agronomia"], ["koszenie", "Koszenie i wzory"], ["maszyny", "Maszyny"], ["organizacja", "Organizacja"], ["zima", "Zima"]];
  return (
    <>
      <Sekcja tytul="Greenkeeper" ikona="🧑‍🌾">
        {g ? (
          <>
            <Text style={[st.tekst, { fontWeight: "800" }]}>{imieINazwisko(g)}, {g.wiek} l. <Text style={{ color: K.szary, fontWeight: "400" }}>· {g.etat === "etat" ? "etat" : g.etat === "pol" ? "pół etatu" : "społecznie"}{g.pensja ? ` · ${zl(g.pensja)}/mies.` : ""}</Text></Text>
            <Text style={[st.maly, { fontSize: 11.5 }]}>{g.opis} · {odm(g.lata, "rok", "lata", "lat")} doświadczenia</Text>
            <View style={{ gap: 6, marginTop: 6 }}>{UM.map(([kl, e]) => <View key={kl} style={[st.wiersz, { gap: 8 }]}><Text style={{ color: K.szary, fontSize: 12.5, width: 118 }}>{e}</Text><Pasek wart={g.um[kl]} max={20} /><Text style={{ color: K.tekst, fontSize: 12, width: 24, textAlign: "right" }}>{g.um[kl]}</Text></View>)}</View>
          </>
        ) : <Text style={st.maly}>Klub nie ma greenkeepera — trawę kosi gospodarz obiektu, prezes albo gmina, „jak jest czas”.</Text>}
        {m.ludzie.length ? <Text style={[st.maly, { marginTop: 8 }]}>Ekipa: {m.ludzie.map((p) => `${imieINazwisko(p)} (${p.rola})`).join(", ")}</Text> : null}
        <View style={{ marginTop: 8 }}><Pressable onPress={() => setKand((x) => !x)} style={[st.przyciskDrugi, { marginHorizontal: 0 }]}><Text style={st.przyciskDrugiTekst}>{kand ? "Schowaj kandydatów" : "Szukaj greenkeepera"}</Text></Pressable></View>
        {kand ? kandydaciGreenkeepera(s).map((c) => (
          <View key={c.id} style={{ paddingVertical: 7, borderTopWidth: 1, borderTopColor: K.linia }}>
            <View style={[st.wiersz, { justifyContent: "space-between" }]}>
              <View style={{ flex: 1 }}>
                <Text style={[st.tekst, { fontWeight: "800" }]}>{imieINazwisko(c)}, {c.wiek} l. · {c.pensja ? `${zl(c.pensja)}/mies.` : "społecznie"}</Text>
                <Text style={[st.maly, { fontSize: 11.5 }]}>agronomia {c.um.agronomia} · koszenie {c.um.koszenie} · maszyny {c.um.maszyny} · zima {c.um.zima} — {c.opis}</Text>
              </View>
              <Maly tekst="Zatrudnij" onPress={() => { akcja(() => zatrudnijGreenkeepera(s, c)); setKand(false); }} />
            </View>
          </View>
        )) : null}
      </Sekcja>
      <Sekcja tytul="Sprzęt" ikona="🚜">
        {KOLEJNOSC_SPRZETU.map((kl, i) => {
          const ma = m.sprzet[kl]; const c = cenaSprzetu(s, kl);
          return (
            <View key={kl} style={{ paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
              <View style={[st.wiersz, { justifyContent: "space-between" }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[st.tekst, { fontWeight: "800" }]}>{SPRZET[kl].nazwa}</Text>
                  <Text style={[st.maly, { fontSize: 11.5 }]}>{ma != null ? `w garażu · stan ${Math.round(ma * 100)}%` : `${zl(c)} · ${SPRZET[kl].opis}`}</Text>
                </View>
                {ma == null || ma <= 0.5 ? <><Maly tekst="Kup" onPress={() => akcja(() => kupSprzet(s, kl))} /><Maly tekst="Używany" onPress={() => akcja(() => kupSprzet(s, kl, true))} /></> : null}
              </View>
            </View>
          );
        })}
      </Sekcja>
      <Sekcja tytul="Projekty i przetargi" ikona="🏗">
        {m.projekty.map((p) => (
          <View key={p.id} style={{ paddingVertical: 6 }}>
            <Text style={[st.tekst, { fontWeight: "800" }]}>{p.nazwa} — {p.firma}</Text>
            <View style={[st.wiersz, { gap: 8, marginTop: 4 }]}><Pasek wart={p.dniMinelo} max={p.dniRazem} kolor={K.akcent} /><Text style={{ color: K.szary, fontSize: 12 }}>{p.dniMinelo}/{p.dniRazem} dni</Text></View>
            <Text style={[st.maly, { fontSize: 11.5 }]}>{zl(p.koszt)} · zapłacono {zl(p.zaplacono)}</Text>
          </View>
        ))}
        {m.przetarg ? (
          <View style={{ marginTop: 6 }}>
            <Text style={[st.tekst, { fontWeight: "800" }]}>Przetarg: {m.przetarg.nazwa}</Text>
            <Text style={[st.maly, { fontSize: 11.5 }]}>Oferty ważne do {fmtNrMurawy(m.przetarg.waznyDo)}. Zaliczka 30% przy podpisaniu.</Text>
            {m.przetarg.oferty.map((o, i) => (
              <View key={o.firma} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }]}>
                <View style={{ flex: 1 }}>
                  <Text style={st.tekst}>{o.firma}</Text>
                  <Text style={[st.maly, { fontSize: 11.5 }]}>{zl(o.koszt)} · {o.dni} dni · gwarancja {o.gwarancja} l. · jakość {Math.round(o.jakosc * 100)}%</Text>
                </View>
                <Maly tekst="Wybierz" onPress={() => akcja(() => wybierzOferteMurawy(s, i))} />
              </View>
            ))}
          </View>
        ) : (
          PROJEKTY_LISTA.map((r, i) => (
            <View key={r} style={{ paddingVertical: 6, borderTopWidth: i || m.projekty.length ? 1 : 0, borderTopColor: K.linia }}>
              <View style={[st.wiersz, { justifyContent: "space-between" }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[st.tekst, { fontWeight: "800" }]}>{PROJEKTY[r].nazwa}</Text>
                  <Text style={[st.maly, { fontSize: 11.5 }]}>{PROJEKTY[r].opis}{PROJEKTY[r].lato ? " · najlepiej latem" : ""}</Text>
                </View>
                <Maly tekst="Przetarg" onPress={() => akcja(() => oglosPrzetargMurawy(s, r, r === "hybryda" ? "wszywana" : r === "podgrzewanie" ? "gaz" : undefined))} />
              </View>
            </View>
          ))
        )}
      </Sekcja>
      <Sekcja tytul="Imprezy na stadionie" ikona="🎤">
        {m.imprezy.filter((x) => !x.rozliczona).map((x) => <Text key={x.nr} style={st.tekst}>{fmtNrMurawy(x.nr)}: {x.nazwa}{x.ochrona ? " (z podłogą ochronną)" : ""} — przychód {zl(x.przychod)}</Text>)}
        <Text style={[st.maly, { marginTop: 4 }]}>Koncert to duży przychód, ale scena i tysiące ludzi na płycie zabijają trawę. Podłoga ochronna kosztuje, a i tak po imprezie potrzebna jest regeneracja.</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
          <Chip tekst={ochrona ? "Podłoga ochronna ✓" : "Bez podłogi"} akt={ochrona} onPress={() => setOchrona((x) => !x)} />
          {k.poziom <= 3 ? <Chip tekst="🎸 Koncert za 3 tygodnie" onPress={() => akcja(() => zaplanujImpreze(s, "koncert", ochrona), "Koncert w kalendarzu.")} /> : null}
          <Chip tekst="🎪 Festyn za 3 tygodnie" onPress={() => akcja(() => zaplanujImpreze(s, "festyn", ochrona), "Festyn w kalendarzu.")} />
        </View>
      </Sekcja>
    </>
  );
}

function Historia({ s, szer }: { s: StanGry; szer: number }) {
  const m = zapewnijMurawe(s);
  return (
    <>
      <Sekcja tytul="Murawa w czasie" ikona="📈"><WykresHistorii st={m} szer={szer} /></Sekcja>
      <Sekcja tytul="Dziennik zabiegów" ikona="📖">
        {m.zabiegi.length === 0 ? <Text style={st.maly}>Brak wpisów.</Text> : m.zabiegi.slice(0, 30).map((z, i) => (
          <View key={`${z.nr}-${i}`} style={{ paddingVertical: 5, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
            <Text style={st.tekst}>{fmtNrMurawy(z.nr)} — {ZABIEGI[z.rodzaj]?.ikona} {ZABIEGI[z.rodzaj]?.nazwa ?? z.rodzaj}{z.koszt ? <Text style={{ color: K.szary }}> · {zl(z.koszt)}</Text> : null}</Text>
            {z.opis ? <Text style={[st.maly, { fontSize: 11.5 }]}>{z.opis}</Text> : null}
          </View>
        ))}
      </Sekcja>
    </>
  );
}

export function Murawa({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [zakl, setZakl] = useState<Zakl>("stan");
  const [, setT] = useState(0);
  const [szer, setSzer] = useState(340);
  useEffect(() => { zarejestrujStanMurawy(s); }, [s]);
  const klub = s.kluby[s.mojKlub];
  if (!klub) return null;
  const m = zapewnijMurawe(s);
  const odsw = () => { odswiez(); setT((x) => x + 1); };
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={st.karta} onLayout={(e) => setSzer(Math.max(260, Math.round(e.nativeEvent.layout.width - 28)))}>
        <Text style={st.naglowek}>🌱 Murawa — {klub.stadion ?? klub.nazwa}</Text>
        <Text style={st.maly}>{m.greenkeeper ? `Greenkeeper: ${imieINazwisko(m.greenkeeper)}` : "Bez greenkeepera"} · {NAWIERZCHNIE[m.nawierzchnia].nazwa}{m.podgrzewanie.jest ? " z podgrzewaniem" : ""} · {m.wymiary.dl} × {m.wymiary.sz} m</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, gap: 6, marginTop: 10 }}>
        {ZAKLADKI.map(([v, e]) => <Chip key={v} tekst={e} akt={zakl === v} onPress={() => setZakl(v)} />)}
      </ScrollView>
      {zakl === "stan" ? <Stan s={s} szer={szer} /> : null}
      {zakl === "koszenie" ? <Koszenie s={s} szer={szer} odsw={odsw} /> : null}
      {zakl === "pielegnacja" ? <Pielegnacja s={s} odsw={odsw} /> : null}
      {zakl === "zima" ? <Zima s={s} odsw={odsw} /> : null}
      {zakl === "licencja" ? <Licencja s={s} /> : null}
      {zakl === "zaplecze" ? <Zaplecze s={s} odsw={odsw} /> : null}
      {zakl === "historia" ? <Historia s={s} szer={szer} /> : null}
    </ScrollView>
  );
}

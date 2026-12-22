// 2.1.22 — widoki relacji meczu (engine/relacjaMeczu): protokół zawodów (P47), analiza przerwy (P48), powtórka z zapisu
// zdarzeń z boiskiem 2D (P50), wyniki z innych boisk i tabela na żywo (P51). Te same komponenty w karierze menedżera
// i zawodnika — dane wyłącznie z silnika meczu.
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import type { MeczLive } from "../../engine/meczNaZywo";
import { analizaPrzerwy, inneBoiska, powtorkaDlaWyniku, protokolDlaWyniku, sytuacja, tabelaNaZywoKolejki, wazneMinuty, type DruzynaProtokolu } from "../../engine/relacjaMeczu";
import { KOL, ODST, TYP } from "../ds";

const nazwaZ = (s: StanGry, id?: string) => { const z = id ? s.zawodnicy[id] : undefined; return z ? (z.imie ? `${z.imie[0]}. ${z.nazwisko}` : z.nazwisko) : ""; };
const Et = ({ t }: { t: string }) => <Text style={[TYP.etykieta, { color: KOL.tekst3, marginTop: ODST.m }]}>{t}</Text>;
const Lin = ({ t, kol }: { t: string; kol?: string }) => <Text style={[TYP.maly, { color: kol ?? KOL.tekst2 }]}>{t}</Text>;

function KolumnaDruzyny({ d }: { d: DruzynaProtokolu }) {
  return (
    <View style={{ flex: 1, minWidth: 150, paddingRight: ODST.s }}>
      <Text style={[TYP.trescMocna, { color: KOL.tekst }]} numberOfLines={1}>{d.nazwa}</Text>
      <Lin t={`Ustawienie ${d.formacja}`} />
      <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: ODST.xs }]}>SKŁAD</Text>
      {d.sklad.map((o) => <Lin key={o.id} t={`${o.nr}. ${o.nazwisko}${o.br ? " (br)" : ""}${o.kapitan ? " (k)" : ""}`} kol={KOL.tekst} />)}
      <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: ODST.xs }]}>REZERWOWI</Text>
      {d.rezerwowi.map((o) => <Lin key={o.id} t={`${o.nr}. ${o.nazwisko}${o.br ? " (br)" : ""}`} />)}
      <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: ODST.xs }]}>OSOBY FUNKCYJNE</Text>
      {d.sztab.map((o, i) => <Lin key={i} t={`${o.funkcja}: ${o.nazwisko}`} />)}
    </View>
  );
}

/** P47: protokół zawodów po meczu (relacja w Meczach — menedżer i kariera zawodnika). */
export function ProtokolMeczu({ s, w }: { s: StanGry; w: { dom: string; gosc: string; gd: number; gg: number } }) {
  const [otw, setOtw] = useState(false);
  const p = protokolDlaWyniku(s, w); if (!p) return null;
  const nrZ = (d: DruzynaProtokolu, id: string) => [...d.sklad, ...d.rezerwowi].find((o) => o.id === id);
  const fakty = (d: DruzynaProtokolu) => [
    ...d.gole.map((g) => ({ min: g.min, t: `⚽ ${g.min}' — nr ${g.nr} ${nrZ(d, g.id)?.nazwisko ?? ""}${g.typ === "karny" ? " (rzut karny)" : g.typ === "samoboj" ? " (samobójcza)" : ""}` })),
    ...d.zmiany.map((z) => ({ min: z.min, t: `🔁 ${z.min}' — wchodzi nr ${nrZ(d, z.wchodzi)?.nr ?? "?"} ${nrZ(d, z.wchodzi)?.nazwisko ?? ""} za nr ${nrZ(d, z.schodzi)?.nr ?? "?"} ${nrZ(d, z.schodzi)?.nazwisko ?? ""}${z.powod ? ` (${z.powod})` : ""}` })),
    ...d.kary.map((k) => ({ min: k.min, t: `${k.kartka === "zolta" ? "🟨" : "🟥"} ${k.min}' — nr ${k.nr} ${nrZ(d, k.id)?.nazwisko ?? ""}: ${k.powod}` })),
    ...d.kontuzje.map((k) => ({ min: k.min, t: `🚑 ${k.min}' — nr ${k.nr} ${nrZ(d, k.id)?.nazwisko ?? ""}: ${k.opis}` })),
  ].sort((a, b) => a.min - b.min);
  return (
    <View style={{ marginTop: ODST.m, borderTopWidth: 1, borderTopColor: KOL.linia, paddingTop: ODST.s }}>
      <Pressable onPress={() => setOtw(!otw)} accessibilityRole="button">
        <Text style={[TYP.etykieta, { color: KOL.akcent }]}>{otw ? "▾" : "▸"} Protokół zawodów (sprawozdanie sędziego)</Text>
      </Pressable>
      {otw && (
        <View>
          <Lin t={`${p.rozgrywki} · kolejka ${p.kolejka + 1} · ${p.obiekt}${p.widzowie != null ? ` · widzów: ${p.widzowie.toLocaleString("pl-PL")}` : ""}`} />
          <Lin t={`Wynik: ${p.wynik} · doliczony czas: ${p.doliczony[0]}' i ${p.doliczony[1]}'`} kol={KOL.tekst} />
          <Et t="Sędziowie" />
          <Lin t={`Sędzia: ${p.sedziowie.glowny}`} />
          {p.sedziowie.asystenci.length > 0 && <Lin t={`Asystenci: ${p.sedziowie.asystenci.join(", ")}`} />}
          {p.sedziowie.techniczny && <Lin t={`Sędzia techniczny: ${p.sedziowie.techniczny}`} />}
          {p.sedziowie.var && <Lin t={`VAR: ${p.sedziowie.var}${p.sedziowie.avar ? ` · AVAR: ${p.sedziowie.avar}` : ""}`} />}
          {p.delegat && <Lin t={`Delegat meczowy: ${p.delegat}`} />}
          <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: ODST.s }}><KolumnaDruzyny d={p.dom} /><KolumnaDruzyny d={p.gosc} /></View>
          <Et t="Fakty meczowe" />
          {[...fakty(p.dom).map((x) => ({ ...x, k: p.dom.nazwa })), ...fakty(p.gosc).map((x) => ({ ...x, k: p.gosc.nazwa }))].sort((a, b) => a.min - b.min).map((x, i) => <Lin key={i} t={`${x.t} (${x.k})`} />)}
          {p.uwagi.length > 0 && <><Et t="Uwagi" />{p.uwagi.map((u, i) => <Lin key={i} t={u} />)}</>}
          <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: ODST.s }]}>Fakty potwierdzone po meczu przez kierowników obu drużyn; podpisy: kapitan i kierownik drużyny.</Text>
        </View>
      )}
    </View>
  );
}

const Z_IKONA: Record<string, string> = { strzal: "🎯", gol: "⚽", obrona: "🧤", slupek: "🥅", rozny: "⛳", wolny: "🦶", karny: "⚪", faul: "⚠", aut: "↩", spalony: "🚩" };
/** P50: powtórka meczu z zapisu zdarzeń — oś czasu (minuty z akcjami wyróżnione) i sytuacja na boisku 2D. */
export function PowtorkaMeczu({ s, w }: { s: StanGry; w: { dom: string; gosc: string; gd: number; gg: number } }) {
  const p = powtorkaDlaWyniku(s, w);
  const [i, setI] = useState<number | null>(null);
  if (!p) return null;
  const waz = new Set(wazneMinuty(p));
  const syt = i != null ? sytuacja(p, i) : null;
  const D = new Set(s.kluby[p.dom]?.zawodnicy ?? []);
  const SZ = 300, WY = Math.round(SZ * 68 / 105);
  return (
    <View style={{ marginTop: ODST.m, borderTopWidth: 1, borderTopColor: KOL.linia, paddingTop: ODST.s }}>
      <Text style={[TYP.etykieta, { color: KOL.tekst3 }]}>Powtórka meczu — wybierz minutę</Text>
      <ScrollView horizontal style={{ marginTop: ODST.xs }}>
        {p.minuty.map((m, j) => (
          <Pressable key={j} onPress={() => setI(j)} accessibilityRole="button" accessibilityLabel={`minuta ${m[0]}`}
            style={{ paddingHorizontal: 5, paddingVertical: 3, marginRight: 2, borderRadius: 4, backgroundColor: i === j ? KOL.akcent : waz.has(j) ? KOL.pow3 : KOL.pow1 }}>
            <Text style={[TYP.mikro, { color: i === j ? KOL.naAkcencie : KOL.tekst2 }]}>{m[0]}'</Text>
          </Pressable>))}
      </ScrollView>
      {syt && (
        <View style={{ marginTop: ODST.s }}>
          <Lin t={`${syt.min}' (${syt.polowa === 1 ? "1. połowa" : syt.polowa === 2 ? "2. połowa" : "dogrywka"}) · wynik ${syt.wynik}${syt.zdarzenia.length ? ` · ${syt.zdarzenia.map((z) => Z_IKONA[z] ?? z).join(" ")}` : ""}`} kol={KOL.tekst} />
          <View style={{ width: SZ, height: WY, backgroundColor: KOL.murawa, borderWidth: 2, borderColor: KOL.kredaLinii, marginTop: ODST.xs, position: "relative", overflow: "hidden" }}>
            <View style={{ position: "absolute", left: SZ / 2 - 1, top: 0, bottom: 0, width: 2, backgroundColor: KOL.kredaLinii }} />
            <View style={{ position: "absolute", left: 0, top: WY * (1 - 40.32 / 68) / 2, width: SZ * 16.5 / 105, height: WY * 40.32 / 68, borderWidth: 2, borderLeftWidth: 0, borderColor: KOL.kredaLinii }} />
            <View style={{ position: "absolute", right: 0, top: WY * (1 - 40.32 / 68) / 2, width: SZ * 16.5 / 105, height: WY * 40.32 / 68, borderWidth: 2, borderRightWidth: 0, borderColor: KOL.kredaLinii }} />
            {syt.punkty.map((q, k) => (
              <View key={k} style={{ position: "absolute", left: (q.x / 100) * SZ - 5, top: (q.y / 100) * WY - 5, width: 10, height: 10, borderRadius: 5,
                backgroundColor: q.kto ? (D.has(q.kto) ? "#ffffff" : KOL.kartkaCzerwona) : KOL.zloto, opacity: 0.35 + 0.65 * ((k + 1) / syt.punkty.length) }} />))}
          </View>
          <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: ODST.xs }]}>Tor piłki w tej minucie (jaśniej — później). Biały — {s.kluby[p.dom]?.nazwa}, czerwony — {s.kluby[p.gosc]?.nazwa}.</Text>
          {syt.punkty.filter((q, k) => q.kto && q.kto !== syt.punkty[k - 1]?.kto).slice(-8).map((q, k) => <Lin key={k} t={`${nazwaZ(s, q.kto)}${q.zd ? ` ${Z_IKONA[q.zd] ?? ""}` : ""}`} />)}
        </View>
      )}
    </View>
  );
}

/** P48: analiza przerwy — co działa, co nie, strefy strat, xG na tle stylu, rekomendacja asystenta / uwagi trenera AI. */
export function AnalizaPrzerwyKarta({ s, m, zastosuj }: { s: StanGry; m: MeczLive; zastosuj?: (r: ReturnType<typeof analizaPrzerwy>["rekomendacja"]) => void }) {
  const a = analizaPrzerwy(s, m);
  const sum = a.straty[0] + a.straty[1] + a.straty[2];
  return (
    <View style={{ marginVertical: ODST.s, padding: ODST.s, borderWidth: 1, borderColor: KOL.linia, borderRadius: 8, backgroundColor: KOL.pow1 }}>
      <Text style={[TYP.etykieta, { color: KOL.tekst3 }]}>Analiza 1. połowy</Text>
      <Lin t={`xG ${a.xg[0].toFixed(2)} – ${a.xg[1].toFixed(2)} · posiadanie ${a.posiadanie}%${a.celnosc != null ? ` · celność podań ${Math.round(a.celnosc * 100)}%` : ""} · akcje w polu karnym ${a.polePk[0]}–${a.polePk[1]}`} kol={KOL.tekst} />
      <Lin t={`Styl gry (${a.zrodloStylu}): ${a.styl}`} />
      {sum > 0 && <Lin t={`Straty piłki: własna tercja ${a.straty[0]}, środek ${a.straty[1]}, tercja rywala ${a.straty[2]}`} />}
      {a.dziala.map((x, i) => <Lin key={`d${i}`} t={`✅ ${x}`} kol={KOL.sukces} />)}
      {a.nieDziala.map((x, i) => <Lin key={`n${i}`} t={`⚠ ${x}`} kol={KOL.ostrzezenie} />)}
      {a.uwagiDoZawodnika ? (
        <>{a.uwagiDoZawodnika.map((x, i) => <Lin key={`u${i}`} t={`🗣 Trener: ${x}`} kol={KOL.tekst} />)}</>
      ) : (
        <View style={{ marginTop: ODST.xs }}>
          <Lin t={`📋 Asystent: ${a.rekomendacja.tekst}`} kol={KOL.tekst} />
          {zastosuj && (a.rekomendacja.nastawienie || a.rekomendacja.stylAtaku) && (
            <Pressable onPress={() => zastosuj(a.rekomendacja)} accessibilityRole="button" style={{ alignSelf: "flex-start", marginTop: ODST.xs, paddingHorizontal: ODST.s, paddingVertical: 4, borderRadius: 6, backgroundColor: KOL.akcent }}>
              <Text style={[TYP.mikro, { color: KOL.naAkcencie }]}>Zastosuj radę asystenta</Text>
            </Pressable>)}
        </View>
      )}
    </View>
  );
}

/** P51: wyniki z innych boisk (kolejka rozgrywana jednocześnie) i tabela na żywo. */
export function InneBoiskaLive({ s, m }: { s: StanGry; m: MeczLive }) {
  const inne = inneBoiska(s, m.min, m.polowa);
  if (!inne.length) return null;
  const tab = tabelaNaZywoKolejki(s, { dom: m.dom.klubId, gosc: m.gosc.klubId, gd: m.gd, gg: m.gg }, inne);
  const sk = (id: string) => s.kluby[id]?.skrot ?? s.kluby[id]?.nazwa ?? id;
  return (
    <View style={{ marginTop: ODST.s }}>
      <Text style={[TYP.etykieta, { color: KOL.tekst3 }]}>Wyniki z innych boisk</Text>
      {inne.map((x) => (
        <View key={`${x.dom}|${x.gosc}`} style={{ paddingVertical: 2 }}>
          <Lin t={`${sk(x.dom)} ${x.gd}:${x.gg} ${sk(x.gosc)}${x.koniec ? " (koniec)" : ""}`} kol={KOL.tekst} />
          {x.gole.length > 0 && <Text style={[TYP.mikro, { color: KOL.tekst3 }]}>{x.gole.map((g) => `${g.min}' ${nazwaZ(s, g.strzelec)}`).join(", ")}</Text>}
        </View>))}
      <Text style={[TYP.etykieta, { color: KOL.tekst3, marginTop: ODST.s }]}>Tabela na żywo</Text>
      {tab.map((w) => (
        <Text key={w.klubId} style={[TYP.maly, { color: w.klubId === s.mojKlub ? KOL.akcent : w.gra ? KOL.tekst : KOL.tekst3 }]}>
          {w.poz}. {s.kluby[w.klubId]?.nazwa} — {w.pkt} pkt ({w.bramki}){w.zmiana > 0 ? ` ▲${w.zmiana}` : w.zmiana < 0 ? ` ▼${-w.zmiana}` : ""}
        </Text>))}
    </View>
  );
}

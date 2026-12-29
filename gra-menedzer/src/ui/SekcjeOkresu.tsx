// Sekcje panelu okresu przygotowawczego (generator: engine/generatorOkresuPrzygotowawczego): terminy, plan obciążeń,
// oferty obozów i skład na obóz, sparingi (propozycje rywali, umawianie, odwołania), kadra (kadrowicze, juniorzy, powroty),
// testy, dzień medialny i prezentacja, plan najbliższych dni, rywale z ligi (AI) i dziennik okresu. Bez źródeł w UI.
import { useState } from "react";
import { Alert, Platform, Pressable, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import { akceptujPropozycjeSparingu, dataOkresu, nazwaDnia, odwolajSparing, rywaleSparingowi, zaplanujSparing, OBOZY_PRZYG } from "../engine/okres";
import { dataDniaOkresu, dziennikOkresu, genOkresu, odrzucPropozycje, planDniaOkresu, przelaczNaObozie, sprawdzTerminSparingu, ustawObciazenie, wybierzObozGen, zaplanujDzienMedialny, zaplanujPrezentacje, zaprosJuniora, domyslnySkladObozu, przelaczTurniejHalowy } from "../engine/generatorOkresuPrzygotowawczego/gra";
import { OBCIAZENIA, type Obciazenie } from "../engine/generatorOkresuPrzygotowawczego/szczeble";
import { planyAI } from "../engine/generatorOkresuPrzygotowawczego/ai";
import { promujJuniora } from "../engine/juniorzy";
import { fmtData } from "../engine/dzien";
import { zl } from "./format";

const sparingiSlowo = (n: number) => (n === 1 ? "sparing" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "sparingi" : "sparingów");
import { K, st } from "./styl";
import { M } from "./motyw";
import { HerbKlubuNazwa } from "./HerbKlubuNazwa";
import { KartaMeczu, kartaSparingu, type MeczKarty } from "./mecz/KartaMeczu";
import { komunikat } from "./okna";

// komunikaty w stylu gry (ui/okna) — bez systemowych okienek
const krotko = (d: Date) => `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`;
/** Rywale sparingowi z herbem klubu (polskie z gry, rezerwy, juniorzy, zagraniczni — oryginalny herb z ui/herbZNazwy.ts). */
const HERB_SPARINGU = new Set(["klub", "zagraniczny", "rezerwy", "juniorzy"]);
const IK: Record<string, string> = { klub: "⚽", zagraniczny: "🌍", orlik: "🏟", test: "🧪", rezerwy: "🅱️", juniorzy: "🌱" };

function Przycisk({ t, onPress, kolor, aktywny }: { t: string; onPress: () => void; kolor?: string; aktywny?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[st.przyciskMaly, { marginBottom: 0, maxWidth: "100%" /* Z8: wąski ekran (320 px) — tekst się zawija, przycisk nie wychodzi poza kartę */, borderColor: kolor ?? K.linia, backgroundColor: aktywny ? "rgba(90,160,255,0.16)" : undefined }]}>
      <Text style={[st.przyciskMalyTekst, kolor ? { color: kolor } : null]}>{t}</Text>
    </Pressable>
  );
}

/** `odczyt` (2.1.12, kariera zawodnika): ten sam widok bez decyzji klubowych — obóz, obciążenia, sparingi, kadra i media ustala
 *  klub (zawodnik U-17 z portfelem 0 zł nie wybiera obozu za 200 tys. zł). Jedna sekcja, dwie role. */
export function SekcjeOkresu({ s, odswiez, odczyt }: { s: StanGry; odswiez: () => void; odczyt?: boolean }) {
  const dec = !odczyt;
  const o = s.okres!; const g = genOkresu(s); const k = s.kluby[s.mojKlub];
  const [sklad, setSklad] = useState(false);
  const [kartaM, setKartaM] = useState<MeczKarty | null>(null); // karta sparingu (relacja / zapowiedź)
  const [dziennikCaly, setDziennikCaly] = useState(false);
  const [pokazAI, setPokazAI] = useState(false);
  const [ekstra, setEkstra] = useState(false);
  if (!g) return null;
  const razem = o.dniUrlopu + o.dniPrzygotowan;
  const dzisData = dataOkresu(s);
  const terminy = g.terminy.filter((t) => t.typ !== "urlop" && t.data >= `${dzisData.getFullYear()}-${String(dzisData.getMonth() + 1).padStart(2, "0")}-${String(dzisData.getDate()).padStart(2, "0")}`).slice(0, 6);
  const plan = Array.from({ length: Math.min(7, razem - o.dzien) }, (_, i) => o.dzien + i).filter((d) => d >= o.dniUrlopu || d === o.dzien).slice(0, 7);
  const opoznieni = Object.entries(g.opoznieni).filter(([id, d]) => d > o.dzien && s.zawodnicy[id]);
  const wolnyDzien = (od: number) => { for (let d = Math.max(od, o.dzien + 1, o.dniUrlopu); d < razem - 1; d++) if (!sprawdzTerminSparingu(s, d)) return d; return -1; };
  const testy = g.testy ? Object.entries(g.testy).filter(([id]) => s.zawodnicy[id]).sort((a, b) => b[1].yoyo - a[1].yoyo) : [];
  const skladObozu = new Set(g.skladObozu ?? (g.oboz?.dni ? domyslnySkladObozu(s) : []));
  const dz = dziennikOkresu(s);
  const extraRywale = rywaleSparingowi(s).filter((r) => r.typ === "orlik" || r.typ === "test");
  const hal = g.halowy; const jaId = s.karieraZawodnika?.zawodnikId;
  return (
    <View>
      {hal ? (<>
        {/* P103: turniej halowy w przerwie zimowej (niższe ligi) — mecze poza oficjalnymi statystykami */}
        <Text style={[st.naglowek, { marginTop: 12 }]}>🏟 Turniej halowy</Text>
        <Text style={[st.maly, { color: K.tekst }]}>{fmtData(dataDniaOkresu(o, hal.dzien))} · {hal.miejsce} · rywale: {hal.rywale.map((x) => x.nazwa).join(", ")}</Text>
        {hal.tabela ? hal.tabela.map((w, i) => <Text key={w.nazwa} style={[st.maly, { color: w.nazwa === k.nazwa ? M.akcent : K.tekst }]}>{i + 1}. {w.nazwa} — {w.pkt} pkt, {w.bz}:{w.bs}</Text>)
          : <Text style={st.maly}>{hal.rezygnacja ? "Klub wycofał zgłoszenie." : "Format i regulamin — organizatora. Mecze poza oficjalnymi statystykami."}</Text>}
        {jaId ? <Text style={[st.maly, { marginTop: 2 }]}>{hal.sklad.includes(jaId) ? "Jesteś w składzie na turniej (ustala trener)." : "Nie ma Cię w składzie na turniej (ustala trener)."}</Text> : null}
        {dec && !hal.mecze ? <View style={{ flexDirection: "row", marginTop: 6 }}><Przycisk t={hal.rezygnacja ? "Zgłoś drużynę" : "Wycofaj zgłoszenie"} onPress={() => { const e = przelaczTurniejHalowy(s); if (e) komunikat(e, "Turniej halowy"); odswiez(); }} /></View> : null}
      </>) : null}
      {terminy.length > 0 && (<>
        <Text style={[st.naglowek, { marginTop: 12 }]}>📅 Najważniejsze terminy</Text>
        {terminy.map((t, i) => <Text key={i} style={st.maly}>• {t.data.slice(8, 10)}.{t.data.slice(5, 7)} — {t.tekst}</Text>)}
      </>)}

      <Text style={[st.naglowek, { marginTop: 12 }]}>📈 Plan obciążeń</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {dec && (Object.keys(OBCIAZENIA) as Obciazenie[]).map((x) => <Przycisk key={x} t={OBCIAZENIA[x].nazwa} aktywny={g.obciazenie === x} kolor={g.obciazenie === x ? K.niebieski : undefined} onPress={() => { ustawObciazenie(s, x); odswiez(); }} />)}
      </View>
      <Text style={[st.maly, { marginTop: 4 }]}>{odczyt ? `${OBCIAZENIA[g.obciazenie].nazwa} (ustala trener). ` : ""}{OBCIAZENIA[g.obciazenie].opis}{g.zmeczenie > 0 ? ` Zmęczenie drużyny: ${g.zmeczenie.toFixed(1).replace(".", ",")}${g.zmeczenie > 8.5 ? " — wysoko!" : ""}.` : ""}</Text>

      <Text style={[st.naglowek, { marginTop: 12 }]}>⛺ Obóz / zgrupowanie</Text>
      {o.oboz || g.oboz ? (
        <View>
          <Text style={st.tekst}>{g.oboz?.nazwa ?? OBOZY_PRZYG.find((x) => x.id === o.oboz?.id)?.nazwa}</Text>
          {g.oboz?.dni ? <Text style={st.maly}>{fmtData(dataDniaOkresu(o, g.oboz.od))} – {fmtData(dataDniaOkresu(o, g.oboz.od + g.oboz.dni - 1))} · {g.oboz.baza} · {g.oboz.transport} · koszt klubu {zl(g.oboz.kosztKlubu)}</Text> : null}
          {g.oboz?.dni && dec ? (<>
            <Pressable onPress={() => setSklad(!sklad)} style={{ marginTop: 6 }}><Text style={[st.maly, { color: K.niebieski, fontWeight: "800" }]}>🧳 Skład na obóz: {skladObozu.size} {sklad ? "▲" : "▼"}</Text></Pressable>
            {sklad && [...k.zawodnicy, ...(k.testowani ?? []), ...g.juniorzy].filter((id, i, a) => a.indexOf(id) === i && s.zawodnicy[id]).map((id) => { const z = s.zawodnicy[id]; const jedzie = skladObozu.has(id);
              return (<Pressable key={id} onPress={() => { const b = przelaczNaObozie(s, id); odswiez(); if (b) komunikat(b); }} style={[st.wiersz, { paddingVertical: 3 }]}>
                <Text style={{ width: 22 }}>{jedzie ? "✅" : "⬜"}</Text>
                <Text style={[st.maly, { flex: 1 }]}>{z.imie} {z.nazwisko} · {z.poz} · {z.wiek} l.{z.kontuzja > 0 ? " · uraz" : ""}{(k.testowani ?? []).includes(id) ? " · na testach" : ""}{g.juniorzy.includes(id) ? " · junior" : ""}{(g.opoznieni[id] ?? 0) > o.dzien ? " · dłuższy urlop" : ""}</Text>
              </Pressable>); })}
          </>) : null}
        </View>
      ) : odczyt ? <Text style={st.maly}>Obóz wybiera klub (zarząd i trener) — decyzja jeszcze nie zapadła.</Text> : g.oferty.map((of) => (
        <View key={of.id} style={[st.wiersz, { paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia, gap: 8, alignItems: "flex-start" }]}>
          <View style={{ flex: 1 }}>
            <Text style={[st.tekst, { fontSize: 13.5 }]}>{of.zagr ? "✈️ " : of.dni ? "🚌 " : "🏠 "}{of.nazwa} {of.dni ? <Text style={st.maly}>({of.dni} dni od {krotko(dataDniaOkresu(o, Math.max(of.od, o.dzien + 1)))})</Text> : null}</Text>
            <Text style={st.maly}>{of.opis}{of.sparingiNaMiejscu ? ` Sparingi na miejscu: ${of.sparingiNaMiejscu}.` : ""}</Text>
          </View>
          <Pressable style={st.przyciskMaly} onPress={() => { const b = wybierzObozGen(s, of.id); odswiez(); if (b) komunikat(b); }}>
            <Text style={st.przyciskMalyTekst}>{of.kosztKlubu ? zl(of.kosztKlubu) : "0 zł"}</Text>
          </Pressable>
        </View>
      ))}

      <Text style={[st.naglowek, { marginTop: 12 }]}>🤝 Sparingi ({o.sparingi.filter((x) => !x.odwolany).length})</Text>
      {o.sparingi.map((sp, i) => (
        <Pressable key={i} onPress={() => setKartaM(kartaSparingu(s, sp, krotko(dataOkresu(s, sp.dzien))))} style={({ pressed }) => [st.wiersz, { paddingVertical: 3, gap: 6, minHeight: 30, opacity: pressed ? 0.6 : 1 }]}>
          {HERB_SPARINGU.has(sp.typ) ? <HerbKlubuNazwa s={s} nazwa={sp.rywal} rozmiar={16} brak="zagranica" /> : null}
          <Text style={[st.maly, { flex: 1, textDecorationLine: sp.odwolany ? "line-through" : "none" }]}>{IK[sp.typ] ?? "⚽"} {nazwaDnia(dataOkresu(s, sp.dzien)).slice(0, 3)} {krotko(dataOkresu(s, sp.dzien))}: {sp.rywal}{sp.wynik ? ` — ${sp.wynik}` : ""}{sp.format ? ` · ${sp.format}` : ""}{sp.miejsce ? ` · ${sp.miejsce}` : ""}{sp.transmisja ? " · 📹" : ""}{sp.odwolany ? ` (${sp.odwolany})` : ""}</Text>
          {dec && !sp.wynik && !sp.odwolany && sp.dzien > o.dzien && <Pressable onPress={() => { const b = odwolajSparing(s, sp.dzien); odswiez(); if (b) komunikat(b); }}><Text style={[st.maly, { color: K.czerwony }]}>✕</Text></Pressable>}
        </Pressable>
      ))}
      <KartaMeczu s={s} mecz={kartaM} onClose={() => setKartaM(null)} />
      {dec && g.propozycje.length > 0 && <Text style={[st.maly, { marginTop: 6, fontWeight: "800", color: K.tekst }]}>Propozycje terminów:</Text>}
      {(dec ? g.propozycje.slice(0, 8) : []).map((p) => (
        <View key={p.id} style={{ paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            {HERB_SPARINGU.has(p.typ) ? <HerbKlubuNazwa s={s} nazwa={p.rywal} rozmiar={20} brak="zagranica" /> : null}
            <Text style={[st.tekst, { fontSize: 13.5, flex: 1 }]}>{IK[p.typ] ?? "⚽"} {p.rywal}{p.kraj ? ` (${p.kraj})` : ""} <Text style={st.maly}>— {nazwaDnia(dataOkresu(s, p.dzien)).slice(0, 3)} {krotko(dataOkresu(s, p.dzien))}</Text></Text>
          </View>
          <Text style={st.maly}>{p.od === "rywal" ? "📨 Zaproszenie od rywala · " : ""}{p.opis} · {p.miejsce} · {p.format}{p.dwaSklady ? " · gramy dwoma składami" : ""}</Text>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
            <Przycisk t="✔ Umów" kolor={K.zielony} onPress={() => { const b = akceptujPropozycjeSparingu(s, p.id); odswiez(); if (b) komunikat(b); }} />
            <Przycisk t="✕" kolor={K.czerwony} onPress={() => { odrzucPropozycje(s, p.id); odswiez(); }} />
          </View>
        </View>
      ))}
      {dec && extraRywale.length > 0 && (<>
        <Pressable onPress={() => setEkstra(!ekstra)} style={{ marginTop: 6 }}><Text style={[st.maly, { color: K.niebieski, fontWeight: "800" }]}>＋ Mecz z ekipą spoza lig / mecz testowy {ekstra ? "▲" : "▼"}</Text></Pressable>
        {ekstra && extraRywale.map((r, i) => (
          <Pressable key={i} style={[st.wiersz, { paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia }]} onPress={() => { const d = wolnyDzien(o.dzien + 1); if (d < 0) { komunikat("Brak wolnego terminu."); return; } const b = zaplanujSparing(s, r.nazwa, r.typ, d, { uSiebie: true }); odswiez(); komunikat(b ?? `Umówione na ${fmtData(dataOkresu(s, d))}.`); }}>
            <Text style={{ width: 24 }}>{IK[r.typ]}</Text>
            <View style={{ flex: 1 }}><Text style={[st.tekst, { fontSize: 13.5 }]}>{r.nazwa}</Text><Text style={st.maly}>{r.opis}</Text></View>
          </Pressable>
        ))}
      </>)}

      {(opoznieni.length > 0 || g.juniorzy.length > 0 || g.powroty.length > 0) && <Text style={[st.naglowek, { marginTop: 12 }]}>👥 Kadra na okres przygotowawczy</Text>}
      {opoznieni.map(([id, d]) => <Text key={id} style={st.maly}>🇵🇱 {s.zawodnicy[id].imie} {s.zawodnicy[id].nazwisko} — dołączy {krotko(dataDniaOkresu(o, d))}</Text>)}
      {g.powroty.filter((id) => s.zawodnicy[id]).map((id) => <Text key={id} style={st.maly}>↩ {s.zawodnicy[id].imie} {s.zawodnicy[id].nazwisko} — wrócił z wypożyczenia</Text>)}
      {g.juniorzy.filter((id) => s.zawodnicy[id]).map((id) => { const z = s.zawodnicy[id]; const wKadrze = k.zawodnicy.includes(id);
        return (<View key={id} style={[st.wiersz, { paddingVertical: 3, gap: 6 }]}>
          <Text style={[st.maly, { flex: 1 }]}>🌱 {z.imie} {z.nazwisko} ({z.wiek} l., {z.poz}, OVR {Math.floor(z.umiej)}) — {wKadrze ? "w pierwszym zespole" : "trenuje z pierwszym zespołem"}</Text>
          {dec && !wKadrze && <Przycisk t="⬆ Do kadry" kolor={K.zielony} onPress={() => { const b = promujJuniora(s, id); odswiez(); if (b) komunikat(b); }} />}
          {dec && !wKadrze && <Przycisk t="✕" onPress={() => { zaprosJuniora(s, id); odswiez(); }} />}
        </View>); })}

      {testy.length > 0 && (<>
        <Text style={[st.naglowek, { marginTop: 12 }]}>🧪 Testy na starcie</Text>
        {[...testy.slice(0, 3), ...testy.slice(-2)].filter((x, i, a) => a.indexOf(x) === i).map(([id, t]) => (
          <Text key={id} style={st.maly}>{s.zawodnicy[id].nazwisko}: Yo-Yo {t.yoyo} m · beep {t.beep} · VO₂max ~{String(t.vo2).replace(".", ",")} · tłuszcz {String(t.tluszcz).replace(".", ",")}% · 30 m {String(t.sprint30).replace(".", ",")} s · skok {t.cmj} cm — {t.ocena}{t.orzeczenie !== "zdolny" ? ` (${t.orzeczenie})` : ""}</Text>
        ))}
      </>)}

      <Text style={[st.naglowek, { marginTop: 12 }]}>📸 Media i kibice</Text>
      <Text style={st.maly}>Dzień medialny: {g.dzienMedialny != null ? fmtData(dataDniaOkresu(o, g.dzienMedialny)) : "nie zaplanowano"} · Prezentacja drużyny: {g.prezentacja != null ? fmtData(dataDniaOkresu(o, g.prezentacja)) : "nie zaplanowano"}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
        {dec && (g.dzienMedialny == null || g.dzienMedialny > o.dzien) && <Przycisk t="📸 Dzień medialny — najbliższy termin" onPress={() => { const b = zaplanujDzienMedialny(s, Math.max(o.dzien + 1, o.dniUrlopu)); odswiez(); if (b) komunikat(b); }} />}
        {dec && (g.prezentacja == null || g.prezentacja > o.dzien) && <Przycisk t="🎽 Prezentacja — tydzień przed startem" onPress={() => { const b = zaplanujPrezentacje(s, Math.max(o.dzien + 1, o.dniUrlopu, razem - 7)); odswiez(); if (b) komunikat(b); }} />}
      </View>

      {plan.length > 0 && (<>
        <Text style={[st.naglowek, { marginTop: 12 }]}>🗓 Najbliższe dni</Text>
        {plan.map((d) => { const p = planDniaOkresu(s, d); return <Text key={d} style={st.maly}>{nazwaDnia(dataOkresu(s, d)).slice(0, 3)} {krotko(dataOkresu(s, d))}{p.naObozie ? " ⛺" : ""} — {p.typ === "urlop" ? "urlop" : `${p.faza}: ${p.tresc}`}</Text>; })}
      </>)}

      <Pressable onPress={() => setPokazAI(!pokazAI)} style={{ marginTop: 12 }}><Text style={[st.naglowek, { marginTop: 0 }]}>📰 Rywale z ligi {pokazAI ? "▲" : "▼"}</Text></Pressable>
      {pokazAI && (() => { const pl = planyAI(s, o.rodzaj); return (s.ligi[k.poziom - 1]?.kluby ?? []).filter((id) => pl[id]).map((id) => { const p = pl[id];
        return <Text key={id} style={st.maly}>• {s.kluby[id]?.nazwa}: {p.oboz ? `obóz ${p.oboz.miasto}${p.oboz.kraj !== "Polska" ? ` (${p.oboz.kraj})` : ""}, ` : "bez obozu, "}{p.sparingi.length} {sparingiSlowo(p.sparingi.length)}{p.sparingi.length ? ` (ostatni: ${p.sparingi[p.sparingi.length - 1].zagr ?? s.kluby[p.sparingi[p.sparingi.length - 1].dom === id ? p.sparingi[p.sparingi.length - 1].gosc : p.sparingi[p.sparingi.length - 1].dom]?.nazwa})` : ""}</Text>; }); })()}

      {dz.length > 0 && (<>
        <Text style={[st.naglowek, { marginTop: 12 }]}>📓 Dziennik okresu</Text>
        {(dziennikCaly ? dz : dz.slice(0, 8)).map((w, i) => <Text key={i} style={[st.maly, { marginTop: 2 }]}>{w.data.slice(8, 10)}.{w.data.slice(5, 7)} {w.ikona} {w.tekst}</Text>)}
        {dz.length > 8 && <Pressable onPress={() => setDziennikCaly(!dziennikCaly)}><Text style={[st.maly, { color: M.akcent, marginTop: 4 }]}>{dziennikCaly ? "Zwiń" : `Pokaż cały dziennik (${dz.length})`}</Text></Pressable>}
      </>)}
    </View>
  );
}

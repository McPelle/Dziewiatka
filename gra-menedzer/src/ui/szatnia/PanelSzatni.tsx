// Szatnia (łatka 2.0.1) — wspólny panel obu trybów: profil zawodnika u menedżera i zakładka „Szatnia” w karierze zawodnika.
// Dane wyłącznie z selektora engine/szatnia (widokSzatni): decyzja o składzie i minuty, nastrój (morale, pewność siebie, presja),
// opaska kapitana, stałe fragmenty, kartki i pauzy, relacje w szatni, pozycje i przekwalifikowanie, cieszynki, kamizelka GPS.
// Akcje (rozmowa z trenerem, gesty, wybór cieszynki) dokłada ekran trybu — panel tylko pokazuje.
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { widokSzatni, KAMIZELKA_GPS, type WidokSzatni } from "../../engine/szatnia";
import { Sekcja, SiatkaKafli, WierszDanych } from "../komponenty";
import { K, st } from "../styl";
import { rywalizacjaOPozycje } from "../../engine/szatnia/relacjaTrenera";
import { ryzykoUrazuZawodnika } from "../../engine/generatorTreningu/obciazenia"; // P53
import { BlokMentoringu } from "./BlokMentoringu"; // P59
import { BlokKryzysu } from "./BlokKryzysu"; // P66
import { BlokRehabilitacji } from "./BlokRehabilitacji"; // P56
import { PrzebiegUrazu } from "./PrzebiegUrazu"; // G2-D
import { regeneracjaZawodnika } from "../../engine/smaczki/dieta"; // P64 // P110: relacja z trenerem i rywalizacja (obie kariery)

const PL = (x: number, m = 1) => x.toFixed(m).replace(".", ",");
const kolor = (v: number, odwrotnie = false) => { const x = odwrotnie ? 100 - v : v; return x >= 65 ? "#3fd47f" : x >= 40 ? "#ffce47" : "#ff6470"; };
const STATUS: Record<string, string> = { XI: "pierwszy skład", lawka: "ławka rezerwowych", pozaKadra: "poza kadrą meczową", kontuzja: "uraz", zawieszenie: "pauza za kartki", niedostepny: "niedostępny" };

/** Panel szatni dla jednego zawodnika. `bez` — sekcje pominięte (gdy ekran ma własne). `styl` — styl sekcji (np. marginHorizontal 0 w profilu). */
export function PanelSzatni({ s, zid, bez = [], styl, dodatki }: { s: StanGry; zid: string; bez?: (keyof WidokSzatni)[]; styl?: object; dodatki?: Partial<Record<"nastroj" | "relacje" | "cieszynki" | "pozycje", ReactNode>> }) {
  const w = widokSzatni(s, zid);
  const pomin = new Set(bez);
  return (
    <>
      {/* P59: mentoring — para, cechy młodego vs mentora, charakter; w karierze zawodnika prośba o mentora / zostań mentorem */}
      <PrzebiegUrazu s={s} zid={zid} styl={styl} /* G2-D: przebieg urazu i okno ryzyka nawrotu */ />
      <BlokRehabilitacji s={s} zid={zid} styl={styl} />
      <BlokKryzysu s={s} zid={zid} styl={styl} />
      <BlokMentoringu s={s} zid={zid} styl={styl} />
      {/* P53: obciążenie i ryzyko urazu (ACWR, wellness) z zaleceniem sztabu — dokładność wg monitoringu klubu */}
      {(() => { const z0 = s.zawodnicy[zid]; const r = z0 ? ryzykoUrazuZawodnika(s, z0) : null; if (!r) return null; const kol = r.strefa.kod === "ryzyko" ? K.czerwony : r.strefa.kod === "uwaga" ? "#ffce47" : r.strefa.kod === "nisko" ? K.niebieski : K.zielony; return (
        <Sekcja tytul="Obciążenie i ryzyko urazu" ikona="📈" styl={styl}>
          <Text style={[st.tekst, { fontWeight: "800", color: kol }]}>{r.monitoring >= 1 ? `ACWR ${r.acwr.toFixed(2).replace(".", ",")} — ${r.strefa.opis} · wellness ${r.wellness}/100` : `Ocena trenera: ${r.strefa.opis}`}</Text>
          <Text style={[st.maly, { marginTop: 3, color: K.tekst }]}>Zalecenie sztabu: {r.zalecenie}.</Text>
          {(() => { const g = regeneracjaZawodnika(s, zid); return g ? <Text style={[st.maly, { marginTop: 3 }]}>Regeneracja między meczami: dieta {g.plan.toLowerCase()} (nawyki {g.jakosc}/100), sen ok. {g.sen.toFixed(1).replace(".", ",")} h (potrzeba {g.potrzeba.toFixed(1).replace(".", ",")} h){g.dlugSnu >= 3 ? `, dług snu ${g.dlugSnu.toFixed(1).replace(".", ",")} h` : ""} → kondycja {g.kondycjaDzien >= 0 ? "+" : "−"}{Math.abs(g.kondycjaDzien).toFixed(2).replace(".", ",")} dziennie.{g.decyduje ? " Plan zmienisz w zakładce Życie (dieta i sen)." : ""}</Text> : null; })()}
        </Sekcja>); })()}
      {/* P110: relacja z trenerem i rywalizacja o pozycję (wyrównana rywalizacja — rozstrzyga zaufanie) */}
      {(() => { const r = rywalizacjaOPozycje(s, zid); return (
        <Sekcja tytul="Relacja z trenerem i rywalizacja" ikona="🤝" styl={styl}>
          <Text style={[st.tekst, { fontWeight: "800" }]}>Relacja z trenerem: {r.zaufanie}/100 — {r.opis}</Text>
          {r.doPrzodu ? <Text style={[st.maly, { marginTop: 3, color: K.tekst }]}>{r.doPrzodu}</Text> : <Text style={[st.maly, { marginTop: 3, color: K.tekst }]}>{r.ty ? "Jesteś pierwszym wyborem na swojej pozycji." : "Pierwszy wybór na swojej pozycji."}</Text>}
          {r.lista.slice(0, 6).map((x) => (
            <View key={x.id} style={{ flexDirection: "row", gap: 8, paddingVertical: 3 }}>
              <Text style={[st.maly, { width: 24, color: x.ja ? K.akcent : K.szary, fontWeight: "800" }]}>{x.miejsce}.</Text>
              <Text style={[st.maly, { flex: 1, color: x.ja ? K.akcent : K.tekst, fontWeight: x.ja ? "800" : "400" }]} numberOfLines={1}>{x.ja && r.ty ? "Ty" : x.nazwa}</Text>
              <Text style={[st.maly, { width: 70, textAlign: "right" }]}>{x.ja ? "—" : `${x.roznicaOceny > 0 ? "+" : ""}${x.roznicaOceny.toFixed(1).replace(".", ",")}%`}</Text>
              <Text style={[st.maly, { width: 64, textAlign: "right" }]}>🤝 {x.zaufanie}</Text>
            </View>
          ))}
          <Text style={[st.maly, { fontSize: 11, marginTop: 4 }]}>Ocena na mecz: umiejętności, forma, kondycja. Przy wyrównanej rywalizacji trener stawia na tego, komu bardziej ufa; dotrzymane obietnice zaufanie budują, złamane i ultimatum — niszczą.</Text>
        </Sekcja>); })()}
      {w.decyzja && !pomin.has("decyzja") ? (
        <Sekcja tytul="Skład i minuty" ikona="📋" styl={styl}>
          <Text style={[st.tekst, { fontWeight: "800" }]}>{STATUS[w.decyzja.status] ?? w.decyzja.status}{w.decyzja.pozycja && w.decyzja.status === "XI" ? ` · ${w.decyzja.pozycja.toLowerCase()}` : ""}</Text>
          <SiatkaKafli kolumny={3} styl={{ marginTop: 6 }} kafle={[
            { etykieta: "Minuty", wartosc: w.decyzja.minuty.minuty },
            { etykieta: "Udział", wartosc: `${w.decyzja.minuty.udzial}%`, kolor: kolor(w.decyzja.minuty.udzial) },
            { etykieta: "Rola", wartosc: w.decyzja.minuty.rola },
          ]} />
          {w.decyzja.powody.map((p, i) => <Text key={i} style={[st.maly, { color: K.tekst, marginTop: 3 }]}>• {p}</Text>)}
          {w.decyzja.obietnica ? <Text style={[st.maly, { color: K.akcent, marginTop: 4 }]}>🤞 {w.decyzja.obietnica}</Text> : null}
        </Sekcja>
      ) : null}
      {!pomin.has("nastroj") ? (
        <Sekcja tytul="Nastrój, pewność siebie i presja" ikona="🧠" styl={styl}>
          <SiatkaKafli kolumny={3} kafle={[
            { etykieta: "Morale", wartosc: w.nastroj.morale, kolor: kolor(w.nastroj.morale) },
            { etykieta: "Pewność siebie", wartosc: w.nastroj.pewnosc, kolor: kolor(w.nastroj.pewnosc), pod: w.nastroj.opisPewnosci },
            { etykieta: "Presja", wartosc: w.nastroj.presja, kolor: kolor(w.nastroj.presja, true), pod: w.nastroj.opisPresji },
          ]} />
          {w.nastroj.czynnikiPewnosci.length ? <Text style={[st.maly, { marginTop: 6 }]}>Pewność: {w.nastroj.czynnikiPewnosci.join(", ")}.</Text> : null}
          {w.nastroj.czynnikiPresji.length ? <Text style={[st.maly, { marginTop: 2 }]}>Presja: {w.nastroj.czynnikiPresji.join(", ")}.</Text> : null}
          {dodatki?.nastroj}
        </Sekcja>
      ) : null}
      {!pomin.has("kapitan") || !pomin.has("sfg") ? (
        <Sekcja tytul="Opaska i stałe fragmenty" ikona="©" styl={styl}>
          {!pomin.has("kapitan") ? (<>
            <WierszDanych pierwszy etyk="Opaska" wart={w.kapitan.nazwa ?? "bez opaski"} kolor={w.kapitan.rola === 0 ? K.akcent : undefined} />
            <WierszDanych etyk="Hierarchia" wart={w.kapitan.hierarchia.map((h) => h.nazwisko).join(" · ") || "—"} />
            <WierszDanych etyk="Ranking kapitański" wart={w.kapitan.miejsceWRankingu ? `${w.kapitan.miejsceWRankingu}. w drużynie` : "—"} />
            {w.kapitan.wybory ? <WierszDanych etyk={`Głosowanie ${w.kapitan.wybory.sezon}/${String((w.kapitan.wybory.sezon + 1) % 100).padStart(2, "0")}`} wart={`${w.kapitan.glosy ?? 0} gł. · wygrał ${w.kapitan.hierarchia[0]?.nazwisko ?? "—"}`} /> : null}
            {w.kapitan.powody.length ? <Text style={[st.maly, { marginTop: 4 }]}>W oczach szatni: {w.kapitan.powody.slice(0, 4).join(", ")}.</Text> : null}
          </>) : null}
          {!pomin.has("sfg") ? w.sfg.map((r) => (
            <WierszDanych key={r.rodzaj} etyk={r.nazwa} kolor={r.wykonawca ? K.akcent : undefined}
              wart={r.wykonawca ? `wykonawca${r.ustalone ? " (ustalone z trenerem)" : ""}` : `${r.miejsce ? `${r.miejsce}. w rankingu` : "—"}${r.obecny ? ` · wykonuje ${r.obecny}` : ""}`} />
          )) : null}
        </Sekcja>
      ) : null}
      {w.kartki && !pomin.has("kartki") ? (
        <Sekcja tytul="Kartki i pauzy" ikona="🟨" styl={styl}>
          <SiatkaKafli kolumny={3} kafle={[
            { etykieta: "Żółte (liga)", wartosc: w.kartki.zolte, kolor: w.kartki.zagrozony ? "#ff9f43" : undefined },
            { etykieta: "Czerwone", wartosc: w.kartki.czerwone, kolor: w.kartki.czerwone ? "#ff6470" : undefined },
            { etykieta: "Pauza", wartosc: w.kartki.pauza ? `${w.kartki.pauza} m.` : "—", kolor: w.kartki.pauza ? "#ff6470" : undefined },
          ]} />
          {w.kartki.wpisy.map((x, i) => <Text key={i} style={[st.maly, { color: K.tekst, marginTop: 4 }]}>• {x}</Text>)}
          <Text style={[st.maly, { fontSize: 11.5, marginTop: 6 }]}>{w.kartki.regula}</Text>
        </Sekcja>
      ) : null}
      {!pomin.has("relacje") ? (
        <Sekcja tytul="Relacje w szatni" ikona="🤝" styl={styl} prawy={<Text style={{ color: kolor(w.relacje.akceptacja), fontWeight: "900", fontSize: 13 }}>{w.relacje.akceptacja}/100</Text>}>
          <Text style={[st.maly, { color: K.tekst }]}>{w.relacje.opis}</Text>
          {w.relacje.przyjaciele.map((r) => <Text key={r.id} style={[st.maly, { marginTop: 4 }]}><Text style={{ color: "#3fd47f", fontWeight: "800" }}>＋ {r.nazwisko}</Text> — {r.opis} ({r.powod})</Text>)}
          {w.relacje.napiecia.map((r) => <Text key={r.id} style={[st.maly, { marginTop: 4 }]}><Text style={{ color: "#ff9f43", fontWeight: "800" }}>− {r.nazwisko}</Text> — {r.opis} ({r.powod})</Text>)}
          {dodatki?.relacje}
        </Sekcja>
      ) : null}
      {!pomin.has("pozycje") ? (
        <Sekcja tytul="Pozycje" ikona="🔄" styl={styl}>
          <WierszDanych pierwszy etyk="Gra na" wart={w.pozycje.znane.join(", ")} />
          {w.pozycje.nauka ? <WierszDanych etyk="Przekwalifikowanie" wart={`${w.pozycje.nauka.pozycja}: ${w.pozycje.nauka.postep}% (+${PL(w.pozycje.nauka.tempo)}%/tydz.)`} kolor={K.akcent} /> : null}
          {dodatki?.pozycje}
        </Sekcja>
      ) : null}
      {!pomin.has("cieszynki") ? (
        <Sekcja tytul="Cieszynki" ikona="🎉" styl={styl}>
          {dodatki?.cieszynki ?? w.cieszynki.map((c) => (
            <Text key={c.id} style={[st.maly, { marginTop: 3, color: c.odblokowana ? K.tekst : K.szary }]}>{c.wybrana ? "★" : c.odblokowana ? "○" : "🔒"} {c.nazwa}{c.firmowa ? " (firmowa)" : ""} — {c.odblokowana ? c.opis : c.warunek}</Text>
          ))}
        </Sekcja>
      ) : null}
      {!pomin.has("gps") ? (
        <Sekcja tytul={w.gps.kamizelka ? "Kamizelka GPS" : "Monitoring obciążeń"} ikona="📡" styl={styl}>
          <WierszDanych pierwszy etyk="Monitoring klubu" wart={w.gps.monitoring} />
          {w.gps.dzien?.dystansKm != null ? <SiatkaKafli kolumny={4} styl={{ marginTop: 6 }} kafle={[
            { etykieta: "Dystans", wartosc: `${PL(w.gps.dzien.dystansKm)} km` }, { etykieta: "Sprinty", wartosc: w.gps.dzien.sprinty ?? 0 },
            { etykieta: "Szybki bieg", wartosc: `${w.gps.dzien.hsrM ?? 0} m` }, { etykieta: "Maks.", wartosc: `${PL(w.gps.dzien.vmax ?? 0)}` },
          ]} /> : null}
          {w.gps.wpisy.filter((x) => !x.startsWith("📡")).map((x, i) => <Text key={i} style={[st.maly, { color: K.tekst, marginTop: 4 }]}>{x}</Text>)}
          {w.gps.kamizelka ? <Text style={[st.maly, { fontSize: 11.5, marginTop: 6 }]}>{KAMIZELKA_GPS.wyglad}</Text> : null}
        </Sekcja>
      ) : null}
    </>
  );
}

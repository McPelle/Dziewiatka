// Smaczki (łatka 2.0.6) — wspólny panel „Życie” obu trybów (część A: engine/smaczki, część B: engine/smaczkiB — jedna zakładka): zakładka w karierze zawodnika (postać gracza) i sekcja w profilu
// zawodnika menedżera (kadra klubu). Dane wyłącznie z engine/smaczki (sekcjeOsoby, decyzjeOsoby, wybierzDecyzje, ustawienia).
// Kariera zawodnika: gracz podejmuje decyzje osobiste i klubowe swojej postaci. Kariera menedżera: menedżer decyduje
// w sprawach klubu (np. plan rehabilitacji, dieta), sprawy osobiste rozstrzyga zawodnik (AI) — menedżer je widzi.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import {
  sekcjeOsoby, decyzjeOsoby, wybierzDecyzje, mozeWybrac, osobaOdczyt, ustawDieteOsoby, ustawSrodekOsoby, decydujeGracz, decydujeGraczKlub,
  opisSkutkow, PLANY_DIETY, NAZWA_SRODKA, type PlanDiety, type SrodekDojazdu, type SekcjaS,
} from "../../engine/smaczki";
import { PustyStan, Sekcja, WierszDanych, Zakladki } from "../komponenty";
import { komunikat } from "../okna";
import { CZCIONKA, K, st } from "../styl";
import { PanelZycia as PanelZyciaPilkarza } from "../smaczkiB/PanelZycia"; // 2.0.6 B: obozy, kursy, podatki, kadra ZPN, rytuały, szatnia…
import { ZmianaFryzury } from "../zawodnik/ZmianaFryzury"; // 2.1.10: „Zmień fryzurę” (kariera zawodnika)
import { PanelHaliPlazy } from "../futsalPlaza/PanelHaliPlazy"; // 2.0.6 B: futsal i piłka plażowa

type Props = { s: StanGry; zid: string; odswiez?: () => void; styl?: object };
type ZakZ = "sprawy" | "codziennosc" | "zdrowie" | "bliscy" | "portfel" | "lokalnie";
const ZAK: [ZakZ, string][] = [["sprawy", "Sprawy"], ["codziennosc", "Codzienność"], ["zdrowie", "Zdrowie"], ["bliscy", "Bliscy"], ["portfel", "Portfel"], ["lokalnie", "Okolica"]];
const KODY: Record<ZakZ, string[]> = { sprawy: [], codziennosc: ["szkola", "dieta", "praca", "dojazdy"], zdrowie: ["zdrowie"], bliscy: ["bliscy", "prywatne"], portfel: ["pieniadze"], lokalnie: ["media", "lokalnie"] };

function Chip({ t, on, na }: { t: string; on: boolean; na: () => void }) {
  return <Pressable onPress={na} accessibilityRole="button" accessibilityState={{ selected: on }} style={[st.chip, on && st.chipAktywny]}><Text style={[{ color: K.tekst, fontWeight: "700", fontSize: 13, fontFamily: CZCIONKA }, on && st.chipTekstAktywny]}>{t}</Text></Pressable>;
}
function Tabela({ x, styl }: { x: SekcjaS; styl?: object }) {
  return (
    <Sekcja tytul={x.tytul} ikona={x.ikona} styl={styl}>
      {x.wiersze.map(([e, w], i) => <WierszDanych key={e} pierwszy={i === 0} etyk={e} wart={w} />)}
    </Sekcja>
  );
}

/** Decyzje czekające na wybór + ostatnie rozstrzygnięcia + dziennik osoby. */
function Sprawy({ s, zid, odswiez, styl }: Props) {
  const o = osobaOdczyt(s, zid);
  const dec = decyzjeOsoby(s, zid);
  const wybierz = (id: string, kod: string) => { const b = wybierzDecyzje(s, zid, id, kod); if (b) komunikat(b); odswiez?.(); };
  if (!o) return <PustyStan ikona="🗓" tytul="Jeszcze nic się nie wydarzyło" podpowiedz="Pierwsze sprawy pojawią się po kolejnym dniu gry." />;
  return (
    <>
      <Sekcja tytul="Do decyzji" ikona="❓" styl={styl}>
        {dec.length ? dec.map((d) => {
          const moze = mozeWybrac(s, zid, d);
          return (
            <View key={d.id} style={{ marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: K.linia }}>
              <Text style={[st.tekst, { fontWeight: "800" }]}>{d.tytul}</Text>
              <Text style={[st.maly, { marginTop: 3 }]}>{d.opis}</Text>
              {d.opcje.map((op) => {
                const sk = opisSkutkow(op.skutki);
                return moze ? (
                  <Pressable key={op.kod} onPress={() => wybierz(d.id, op.kod)} accessibilityRole="button" style={[st.przyciskMaly, { marginTop: 6 }]}>
                    <Text style={st.przyciskMalyTekst}>{op.tekst}</Text>
                    {sk ? <Text style={[st.maly, { textAlign: "center", marginTop: 2 }]}>{sk}</Text> : null}
                  </Pressable>
                ) : <Text key={op.kod} style={[st.maly, { marginTop: 3 }]}>• {op.tekst}{sk ? ` (${sk})` : ""}</Text>;
              })}
              {!moze ? <Text style={[st.maly, { marginTop: 4, fontStyle: "italic" }]}>{d.kto === "osoba" ? "To sprawa osobista — zdecyduje sam zawodnik." : "Decyzja klubu."}</Text> : <Text style={[st.maly, { marginTop: 4 }]}>Bez wyboru do terminu zdecyduje zawodnik według swojego charakteru.</Text>}
            </View>
          );
        }) : <Text style={st.maly}>Nic nie czeka na decyzję.</Text>}
      </Sekcja>
      {o.historiaDecyzji.length ? (
        <Sekcja tytul="Ostatnie decyzje" ikona="✅" styl={styl}>
          {o.historiaDecyzji.slice(0, 8).map((h, i) => <WierszDanych key={i} pierwszy={i === 0} etyk={h.tytul} wart={`${h.wybor}${h.auto ? " (sam zawodnik)" : ""}`} />)}
        </Sekcja>
      ) : null}
      <Sekcja tytul="Z życia" ikona="📓" styl={styl}>
        {o.log.length ? o.log.slice(0, 25).map((w, i) => <Text key={i} style={[st.maly, { marginTop: 4, color: w.waga >= 3 ? K.tekst : K.szary }]}>{w.data} {w.ikona} {w.tekst}</Text>) : <Text style={st.maly}>Na razie spokojnie.</Text>}
      </Sekcja>
    </>
  );
}

/** Ustawienia: plan żywienia, sen, suplementy (sprawa klubu) i dojazd (sprawa osobista). */
function Ustawienia({ s, zid, odswiez, styl }: Props) {
  const o = osobaOdczyt(s, zid); if (!o) return null;
  const klub = decydujeGraczKlub(s, zid), osob = decydujeGracz(s, zid);
  const zmien = (b: string | null) => { if (b) komunikat(b); odswiez?.(); };
  if (!klub && !osob) return null;
  return (
    <Sekcja tytul="Ustawienia" ikona="⚙️" styl={styl}>
      {klub ? (
        <>
          <Text style={[st.maly, { marginBottom: 4 }]}>Plan żywienia: {PLANY_DIETY[o.dieta.plan].opis}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {(Object.keys(PLANY_DIETY) as PlanDiety[]).map((p) => <Chip key={p} t={PLANY_DIETY[p].nazwa} on={o.dieta.plan === p} na={() => zmien(ustawDieteOsoby(s, zid, { plan: p }))} />)}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center" }}>
            <Chip t="− 30 min snu" on={false} na={() => zmien(ustawDieteOsoby(s, zid, { sen: o.dieta.sen - 0.5 }))} />
            <Text style={[st.tekst, { marginRight: 8, marginBottom: 8 }]}>{String(o.dieta.sen).replace(".", ",")} h</Text>
            <Chip t="+ 30 min snu" on={false} na={() => zmien(ustawDieteOsoby(s, zid, { sen: o.dieta.sen + 0.5 }))} />
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {(["brak", "certyfikowane", "niepewne"] as const).map((x) => <Chip key={x} t={x === "brak" ? "Bez suplementów" : x === "certyfikowane" ? "Suplementy z certyfikatem" : "Tanie odżywki z sieci"} on={o.dieta.suple === x} na={() => zmien(ustawDieteOsoby(s, zid, { suple: x }))} />)}
          </View>
        </>
      ) : null}
      {osob ? (
        <>
          <Text style={[st.maly, { marginTop: 6, marginBottom: 4 }]}>Dojazd na treningi</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {(["auto", "pociag", "podwozka", "rower", "pieszo"] as SrodekDojazdu[]).map((x) => <Chip key={x} t={NAZWA_SRODKA[x]} on={o.dojazd.srodek === x} na={() => zmien(ustawSrodekOsoby(s, zid, x))} />)}
          </View>
        </>
      ) : null}
    </Sekcja>
  );
}

function Portfel({ s, zid, styl }: Props) {
  const o = osobaOdczyt(s, zid); if (!o) return null;
  const zl = (v: number) => `${Math.round(v).toLocaleString("pl-PL")} zł`;
  return (
    <Sekcja tytul="Miesiące" ikona="📒" styl={styl}>
      {o.portfel.mies.slice(0, 6).map((m) => {
        const p = Object.entries(m.przychody), w = Object.entries(m.wydatki);
        return (
          <View key={m.m} style={{ marginTop: 6 }}>
            <Text style={[st.tekst, { fontWeight: "800" }]}>{m.m.slice(5)}.{m.m.slice(0, 4)}</Text>
            {p.map(([k, v]) => <Text key={`p${k}`} style={[st.maly, { color: "#3fd47f" }]}>+ {k}: {zl(v)}</Text>)}
            {w.map(([k, v]) => <Text key={`w${k}`} style={st.maly}>− {k}: {zl(v)}</Text>)}
          </View>
        );
      })}
    </Sekcja>
  );
}

/** Część A „Życia”: szkoła, dieta i sen, zdrowie, bliscy, portfel, okolica. */
function ZyciePozaBoiskiem({ s, zid, odswiez, styl }: Props) {
  const [zak, setZak] = useState<ZakZ>("sprawy");
  const sekcje = sekcjeOsoby(s, zid);
  if (!sekcje.length) return <PustyStan ikona="🗓" tytul="Życie poza boiskiem" podpowiedz="Dane pojawią się po pierwszym dniu gry." maly />;
  return (
    <View style={{ marginTop: 14 }}>
      <Zakladki opcje={ZAK} wartosc={zak} na={setZak} />
      {zak === "sprawy" ? <Sprawy s={s} zid={zid} odswiez={odswiez} styl={styl} /> : null}
      {zak === "codziennosc" ? <Ustawienia s={s} zid={zid} odswiez={odswiez} styl={styl} /> : null}
      {sekcje.filter((x) => KODY[zak].includes(x.kod)).map((x) => <Tabela key={x.kod} x={x} styl={styl} />)}
      {zak === "portfel" ? <Portfel s={s} zid={zid} styl={styl} /> : null}
    </View>
  );
}

type ZakZycia = "poza" | "pilka";
const ZAK_ZYCIA: [ZakZycia, string][] = [["poza", "Poza boiskiem"], ["pilka", "Wokół piłki"]];
/** Panel „Życie” — JEDEN w karierze zawodnika (zakładka „Życie”) i w profilu zawodnika menedżera: część A (poza boiskiem)
 *  i część B (wokół piłki: obozy, trener personalny, kursy, podatki, kadra ZPN, szatnia, rytuały, po 35). */
export function ZycieZawodnika({ s, zid, odswiez, styl }: Props) {
  const [zak, setZak] = useState<ZakZycia>("poza");
  return (
    <View style={{ marginTop: 14 }}>
      <Zakladki opcje={ZAK_ZYCIA} wartosc={zak} na={setZak} />
      {zak === "poza" && (s as StanGry & { karieraZawodnika?: { zawodnikId?: string } }).karieraZawodnika?.zawodnikId === zid ? <ZmianaFryzury s={s} zid={zid} odswiez={odswiez} /> : null}
      {zak === "poza" ? <ZyciePozaBoiskiem s={s} zid={zid} odswiez={odswiez} styl={styl} /> : <PanelZyciaPilkarza s={s} zid={zid} odswiez={odswiez} styl={styl} />}
    </View>
  );
}

type ZakProfilu = "zycie" | "hala";
/** Profil zawodnika u menedżera: „Życie” (A+B) oraz osobno „Hala i plaża” — jak zakładki w karierze zawodnika. */
export function ZycieIHala({ s, zid, odswiez, styl }: Props) {
  const [zak, setZak] = useState<ZakProfilu>("zycie");
  return (
    <View style={{ marginTop: 14 }}>
      <Zakladki opcje={[["zycie", "Życie"], ["hala", "Hala i plaża"]]} wartosc={zak} na={setZak} />
      {zak === "zycie" ? <ZycieZawodnika s={s} zid={zid} odswiez={odswiez} styl={styl} /> : <PanelHaliPlazy s={s} zid={zid} odswiez={odswiez} styl={styl} />}
    </View>
  );
}

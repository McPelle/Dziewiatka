// Zakładka „Szatnia” kariery zawodnika (łatka 2.0.1): rozmowa z trenerem (minuty, pozycja, rola — trener AI decyduje tym samym
// modelem, którym asystent doradza menedżerowi), gesty wobec kolegów, wybór cieszynki, a pod spodem wspólny panel szatni
// (ui/szatnia/PanelSzatni — ten sam co w profilu zawodnika u menedżera). Logika wyłącznie w engine/szatnia.
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import {
  ocenProsbe, rozpatrzProsbe, propozycjePozycji, dniDoRozmowy, nazwaProsby, gestWobecKolegi, GESTY, wybierzCieszynke, cieszynkiZawodnika,
  relacja, nazwaRelacji, NAZWA_TONU, NAZWA_ROLI_PROSBY, type ProsbaZawodnika, type TonProsby, type RolaProsby, type WynikProsby, type RodzajGestu,
} from "../../engine/szatnia";
import { kzStan, mojZawodnik } from "../../engine/karieraZawodnika";
import { ETYKIETA_POZ } from "../../data/pozycje";
import { imieINazwisko } from "../../engine/odmiana";
import { Sekcja } from "../komponenty";
import { PanelSzatni } from "../szatnia/PanelSzatni";
import { RozmowaWidok } from "../szatnia/RozmowaWidok";
import { rozmowaZSelekcjonerem, sprawaSelekcjonera } from "../../engine/rozgrywkiKadry/rozmowaSelekcjonera"; // 2.1.22 (P106)
import type { LiniaRozmowy } from "../../engine/generatorRozmow/szatnia";
import { Rozmowa3DScena } from "../szatnia/Rozmowa3DScena"; // 1.15: rozmowa z trenerem w 3D (wspólna z menedżerem)
import { KartaSztabu } from "../sztab/KartaSztabu"; // 1.15: sztab szkoleniowy klubu (wspólna karta)
import { komunikat } from "../okna";
import { K, st, CZCIONKA } from "../styl";
import { KolumnyUkladu } from "../ds/uklad";

type Temat = "minuty" | "pozycja" | "rola" | "transfer" | "kontrakt";
const DEC_KOLOR: Record<string, string> = { zgoda: "#3fd47f", obietnica: "#ffce47", odmowa: "#ff6470" };
const DEC_NAZWA: Record<string, string> = { zgoda: "ZGODA", obietnica: "OBIETNICA", odmowa: "ODMOWA" };

function Chip({ t, on, na }: { t: string; on: boolean; na: () => void }) {
  return <Pressable onPress={na} accessibilityRole="button" accessibilityState={{ selected: on }} style={[st.chip, on && st.chipAktywny]}><Text style={[{ color: K.tekst, fontWeight: "700", fontSize: 13, fontFamily: CZCIONKA }, on && st.chipTekstAktywny]}>{t}</Text></Pressable>;
}
const opisSzansy = (p: number) => (p >= 0.75 ? "trener raczej się zgodzi" : p >= 0.5 ? "szanse wyrównane, lekko na tak" : p >= 0.3 ? "trudna rozmowa" : "trener raczej odmówi");

/** 2.1.22 (P106): rozmowa z selekcjonerem po pominięciu w powołaniach (raz na zgrupowanie). */
function RozmowaSelekcjonera({ s, zid, odswiez }: { s: StanGry; zid: string; odswiez: () => void }) {
  const [w, setW] = useState<{ linie: LiniaRozmowy[]; selekcjoner: string } | null>(null);
  const sp = useMemo(() => (w ? null : sprawaSelekcjonera(s, zid)), [s, zid, s.sezon, s.kolejka, w]); // ocena sztabu przelicza całą pulę — raz na kolejkę
  if (!w && !sp) return null;
  return (
    <Sekcja tytul="Rozmowa z selekcjonerem" ikona="📋">
      {w ? <RozmowaWidok linie={w.linie} kto={{ zawodnik: "Ty", rozmowca: w.selekcjoner }} /> : (
        <Pressable onPress={() => { const r = rozmowaZSelekcjonerem(s, zid); if (typeof r === "string") komunikat(r); else { setW(r); odswiez(); } }} accessibilityRole="button" style={[st.przycisk, { marginHorizontal: 0 }]}>
          <Text style={st.przyciskTekst}>Zapytaj, dlaczego nie ma Cię w kadrze ({sp!.zg.kat === "A" ? "Polska" : sp!.zg.kat.replace("U", "U-")})</Text>
        </Pressable>
      )}
    </Sekcja>
  );
}

export function SzatniaZawodnika({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const z = mojZawodnik(s); const kz = kzStan(s);
  const seniorzy = kz.druzyna === "seniorzy";
  const [temat, setTemat] = useState<Temat>("minuty");
  const pozycje = propozycjePozycji(z);
  const [poz, setPoz] = useState(pozycje[0]);
  const [rola, setRola] = useState<RolaProsby>("karne");
  const [ton, setTon] = useState<TonProsby>("spokojnie");
  const [wynik, setWynik] = useState<{ p: string; w: WynikProsby } | null>(null);
  const [kolega, setKolega] = useState<string | null>(null);
  const [gest, setGest] = useState<RodzajGestu>("rozmowa");
  const prosba: ProsbaZawodnika = temat === "minuty" || temat === "transfer" || temat === "kontrakt" ? { temat } : temat === "pozycja" ? { temat, poz: poz ?? pozycje[0] } : { temat, rola };
  const ocena = seniorzy && (temat !== "pozycja" || poz) ? ocenProsbe(s, z.id, prosba, ton) : null;
  const dni = dniDoRozmowy(s, z.id);
  const rozmawiaj = () => {
    const w = rozpatrzProsbe(s, z.id, prosba, ton);
    if (typeof w === "string") { komunikat(w); return; }
    setWynik({ p: nazwaProsby(prosba), w }); odswiez();
  };
  const koledzy = s.kluby[s.mojKlub].zawodnicy.filter((id) => id !== z.id && s.zawodnicy[id]).map((id) => ({ id, w: relacja(s, z.id, id) })).sort((a, b) => b.w - a.w).slice(0, 10);
  const historia = s.szatnia?.rozmowy[z.id] ?? [];
  return (
    <KolumnyUkladu maks={2}>
      <Sekcja tytul={`Rozmowa z trenerem${s.trener ? ` · ${s.trener}` : ""}`} ikona="💬">
        {!seniorzy ? <Text style={st.maly}>Rozmowy o minutach, pozycji i roli prowadzisz z trenerem pierwszego zespołu — po powołaniu do seniorów. W akademii o składzie decyduje ranking trenera akademii.</Text> : (<>
          <Text style={[st.naglowek, { marginBottom: 6 }]}>O czym chcesz porozmawiać?</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            <Chip t="Więcej minut" on={temat === "minuty"} na={() => setTemat("minuty")} />
            <Chip t="Zmiana pozycji" on={temat === "pozycja"} na={() => setTemat("pozycja")} />
            <Chip t="Rola w drużynie" on={temat === "rola"} na={() => setTemat("rola")} />
            <Chip t="Nowy kontrakt" on={temat === "kontrakt"} na={() => setTemat("kontrakt")} />
            <Chip t="Zgoda na transfer" on={temat === "transfer"} na={() => setTemat("transfer")} />
          </View>
          {temat === "pozycja" ? <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{pozycje.map((p) => <Chip key={p} t={ETYKIETA_POZ[p]} on={poz === p} na={() => setPoz(p)} />)}</View> : null}
          {temat === "rola" ? <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{(Object.keys(NAZWA_ROLI_PROSBY) as RolaProsby[]).map((r) => <Chip key={r} t={NAZWA_ROLI_PROSBY[r]} on={rola === r} na={() => setRola(r)} />)}</View> : null}
          <Text style={[st.naglowek, { marginTop: 6, marginBottom: 6 }]}>Jak?</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{(Object.keys(NAZWA_TONU) as TonProsby[]).map((t) => <Chip key={t} t={NAZWA_TONU[t]} on={ton === t} na={() => setTon(t)} />)}</View>
          {ocena ? (
            <View style={{ marginTop: 4 }}>
              {ocena.blokada ? <Text style={[st.maly, { color: "#ff9f43" }]}>⚠ {ocena.blokada}</Text> : <Text style={[st.maly, { color: K.tekst }]}>Przeczucie: {opisSzansy(ocena.szansa)}.</Text>}
              {ocena.argumenty.map((a, i) => <Text key={i} style={[st.maly, { marginTop: 2 }]}>{a}</Text>)}
            </View>
          ) : null}
          <Pressable onPress={rozmawiaj} disabled={!!ocena?.blokada || dni > 0} accessibilityRole="button" style={[st.przycisk, { marginHorizontal: 0, marginTop: 10, opacity: ocena?.blokada || dni > 0 ? 0.5 : 1 }]}>
            <Text style={st.przyciskTekst}>{dni > 0 ? `Następna rozmowa za ${dni} ${dni === 1 ? "dzień" : "dni"}` : "Poproś o rozmowę"}</Text>
          </Pressable>
          {wynik ? (
            <View style={[st.karta, { marginHorizontal: 0, marginTop: 10, borderColor: DEC_KOLOR[wynik.w.decyzja] }]}>
              <Text style={{ color: DEC_KOLOR[wynik.w.decyzja], fontWeight: "900", letterSpacing: 1, fontFamily: CZCIONKA }}>{DEC_NAZWA[wynik.w.decyzja]} · {wynik.p}</Text>
              {wynik.w.rozmowa?.length ? <Rozmowa3DScena s={s} zid={z.id} linie={wynik.w.rozmowa} decyzja={wynik.w.decyzja} trenerNazwa={s.trener} /> : null}
              {wynik.w.rozmowa?.length ? <RozmowaWidok linie={wynik.w.rozmowa} kto={{ zawodnik: "Ty", trener: s.trener || "Trener" }} /> : <Text style={[st.tekst, { marginTop: 4, fontStyle: "italic" }]}>„{wynik.w.odpowiedz}”</Text>}
              {wynik.w.skutki.map((x, i) => <Text key={i} style={[st.maly, { color: K.tekst, marginTop: 3 }]}>• {x}</Text>)}
            </View>
          ) : null}
          {historia.length ? <Text style={[st.naglowek, { marginTop: 12, marginBottom: 4 }]}>Ostatnie rozmowy</Text> : null}
          {historia.slice(0, 5).map((h, i) => <Text key={i} style={[st.maly, { marginTop: 2 }]}><Text style={{ color: DEC_KOLOR[h.decyzja], fontWeight: "800" }}>{DEC_NAZWA[h.decyzja].toLowerCase()}</Text> · {h.temat} — „{h.tekst}”</Text>)}
        </>)}
      </Sekcja>
      <RozmowaSelekcjonera s={s} zid={z.id} odswiez={odswiez} />
      {z.klubId ? <KartaSztabu s={s} klubId={z.klubId} junior={z.id} /> : null}
      <PanelSzatni s={s} zid={z.id} dodatki={{
        relacje: koledzy.length ? (
          <View style={{ marginTop: 10 }}>
            <Text style={[st.naglowek, { marginBottom: 6 }]}>Zrób coś dla atmosfery</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{koledzy.map((k) => <Chip key={k.id} t={`${s.zawodnicy[k.id].nazwisko} (${nazwaRelacji(k.w)})`} on={kolega === k.id} na={() => setKolega(k.id)} />)}</View>
            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{(Object.keys(GESTY) as RodzajGestu[]).map((g) => <Chip key={g} t={GESTY[g].nazwa} on={gest === g} na={() => setGest(g)} />)}</View>
            <Pressable disabled={!kolega} onPress={() => { if (!kolega) return; const r = gestWobecKolegi(s, z.id, kolega, gest); komunikat(r.tekst); if (r.ok) odswiez(); }} accessibilityRole="button" style={[st.przyciskMaly, { alignItems: "center", opacity: kolega ? 1 : 0.5 }]}>
              <Text style={st.przyciskMalyTekst}>{kolega ? `${GESTY[gest].nazwa}: ${imieINazwisko(s.zawodnicy[kolega])}` : "Wybierz kolegę"}</Text>
            </Pressable>
          </View>
        ) : null,
        cieszynki: (
          <View>
            {cieszynkiZawodnika(s, z.id).map((c) => (
              <Pressable key={c.id} disabled={!c.odblokowana} onPress={() => { const e = wybierzCieszynke(s, z.id, c.id); if (e) komunikat(e); else odswiez(); }} accessibilityRole="button" accessibilityState={{ selected: c.wybrana, disabled: !c.odblokowana }}
                style={({ pressed }) => ({ flexDirection: "row", gap: 8, alignItems: "center", paddingVertical: 7, minHeight: 44, opacity: pressed ? 0.7 : 1 })}>
                <Text style={{ fontSize: 16, width: 22, textAlign: "center", color: c.wybrana ? K.akcent : K.szary }}>{c.wybrana ? "★" : c.odblokowana ? "○" : "🔒"}</Text>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[st.tekst, { fontSize: 14, color: c.odblokowana ? K.tekst : K.szary, fontWeight: c.wybrana ? "800" : "600" }]}>{c.nazwa}{c.firmowa ? " · firmowa" : ""}</Text>
                  <Text style={[st.maly, { fontSize: 11.5 }]}>{c.odblokowana ? c.opis : `Do odblokowania: ${c.warunek}`}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        ),
      }} />
    </KolumnyUkladu>
  );
}

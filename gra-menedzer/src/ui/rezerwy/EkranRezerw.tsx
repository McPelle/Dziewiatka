// Ekran „Rezerwy” (Skład → Rezerwy) w systemie wizualnym src/ui/ds:
//  • trener pierwszego zespołu: kto z kadry schodzi do rezerw na najbliższy mecz (plan / asystent), status przepisów
//    każdego zawodnika (rocznik, minuty w półroczu, 2/3 meczów, 48 h), stałe przesunięcia w obie strony, powołania z rezerw
//    w górę, tabela i ostatnie mecze rezerw, zasady;
//  • trener rezerw (sekcja klubu): klub macierzysty, budżet sekcji, brak własnych sponsorów i sklepu, oferta pierwszego zespołu,
//    powołania z wyższej drużyny.
// Logika: engine/rezerwyKlubu (+ engine/rezerwy.ts). Bez źródeł w tekstach.
import { useState } from "react";
import { Platform, Alert, Pressable, Text, View } from "react-native";
import type { Klub, StanGry, Zawodnik } from "../../engine/types";
import {
  cofnijZRezerw, graczTrenerRezerw, kadryNizszych, kandydaciDoRezerw, kierujDoRezerw, klubMatki, opisZasadRezerw, planRezerw, POLITYKA_KLUBU,
  przesunDoPierwszej, przesunNaStaleDoRezerw, przyjmijPropozycje, przepisyRezerw, rezerwyGracza, trybRezerw, ustawTrybRezerw, wyzszeZespoly, awansRezerwMozliwy,
  type WierszKandydata,
} from "../../engine/rezerwyKlubu";
import { blokadaPowolania, odeslijDoZespolu, powolajZZespolu, statusPrzepisow, wiekWRokuKonca, zespolyKlubu } from "../../engine/rezerwy";
import { tabelaLigi } from "../../engine/swiat";
import { przejmijKlub } from "../../engine/sezon";
import { planGracza } from "../../engine/generatorFinansow";
import { imieINazwisko } from "../../engine/odmiana";
import { Karta, Przycisk, Odznaka, KafelStat, KOL, ODST, TYP, TytulSekcji, ZnakWyniku, rodzajWyniku, PlakietkaPoz, OcenaOVR, Zakladki } from "../ds";
import { Herb } from "../Herb";
import { nazwaLigi } from "../../data/nazwyLigOficjalne";
import { zl } from "../format";
import { odm } from "../../engine/losuj";

const komunikat = (t: string) => (Platform.OS === "web" ? window.alert(t) : Alert.alert("", t));
const skrotNazwiska = (z: Zawodnik) => `${z.imie ? `${z.imie[0]}. ` : ""}${z.nazwisko}`;

/** Czy pokazać zakładkę „Rezerwy” (klub ma więcej niż jeden zespół w grze). */
export function maZespolyRezerw(s: StanGry): boolean {
  const k = s.kluby[s.mojKlub];
  return !!k && zespolyKlubu(s, k.id).length > 1;
}

function opisStatusu(w: WierszKandydata | { status: ReturnType<typeof statusPrzepisow> }): { tekst: string; kolor: string } {
  const st = w.status;
  if (st.limitMinut) { const p = (st.minuty ?? 0) / st.limitMinut; return { tekst: `${st.minuty ?? 0}/${st.limitMinut} min w półroczu`, kolor: p >= 1 ? KOL.blad : p >= 0.7 ? KOL.ostrzezenie : KOL.tekst3 }; }
  if (st.limitMeczow) { const p = (st.mecze ?? 0) / st.limitMeczow; return { tekst: `${st.mecze ?? 0}/${st.limitMeczow} meczów (2/3)`, kolor: p >= 1 ? KOL.blad : p >= 0.7 ? KOL.ostrzezenie : KOL.tekst3 }; }
  return { tekst: st.bezLimitu ? "bez limitu (wiek)" : "bez limitu", kolor: KOL.sukces };
}

function WierszZawodnika({ z, prawa, pod, podKolor, odznaka }: { z: Zawodnik; prawa?: React.ReactNode; pod?: string; podKolor?: string; odznaka?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: ODST.s, paddingVertical: ODST.s, borderTopWidth: 1, borderTopColor: KOL.linia }}>
      <PlakietkaPoz poz={z.poz} maly />
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text style={[TYP.trescMocna, { color: KOL.tekst, flexShrink: 1 }]} numberOfLines={1}>{skrotNazwiska(z)}</Text>
          {odznaka}
        </View>
        {pod ? <Text style={[TYP.mikro, { color: podKolor ?? KOL.tekst3, marginTop: 1 }]} numberOfLines={2}>{pod}</Text> : null}
      </View>
      <OcenaOVR v={z.umiej} rozmiar={30} />
      {prawa}
    </View>
  );
}

function KartaZespolu({ s, k, podpis }: { s: StanGry; k: Klub; podpis: string }) {
  const liga = s.ligi[k.poziom - 1];
  const tab = liga ? tabelaLigi(s, liga) : [];
  const i = tab.findIndex((w) => w.klubId === k.id);
  const w = tab[i];
  const mecze = (s.rezerwyKlubu?.mecze ?? []).filter((m) => m.zespol === k.id && m.sezon === s.sezon).slice(-5);
  const nast = liga?.terminarz[s.kolejka]?.find(([a, b]) => a === k.id || b === k.id);
  const rywal = nast ? s.kluby[nast[0] === k.id ? nast[1] : nast[0]] : undefined;
  return (
    <Karta wariant="wyrozniona">
      <View style={{ flexDirection: "row", alignItems: "center", gap: ODST.m }}>
        <Herb klub={k} rozmiar={44} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[TYP.etykieta, { color: KOL.akcent }]} numberOfLines={1}>{podpis}</Text>
          <Text style={[TYP.h2, { color: KOL.tekst }]} numberOfLines={1}>{k.nazwa}</Text>
          <Text style={[TYP.maly, { color: KOL.tekst3 }]} numberOfLines={1}>{nazwaLigi(liga?.nazwa)}</Text>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: ODST.s, marginTop: ODST.m }}>
        <KafelStat etykieta="Miejsce" wartosc={w ? `${i + 1}/${tab.length}` : "–"} pod={w ? `${w.pkt} pkt` : undefined} />
        <KafelStat etykieta="Bilans" wartosc={w ? `${w.w}-${w.r}-${w.p}` : "–"} pod={w ? `bramki ${w.bz}:${w.bs}` : undefined} />
        <KafelStat etykieta="Kadra" wartosc={k.zawodnicy.length} pod={`śr. ${Math.round(k.zawodnicy.reduce((a, id) => a + (s.zawodnicy[id]?.wiek ?? 0), 0) / Math.max(1, k.zawodnicy.length))} lat`} />
      </View>
      {mecze.length ? (
        <View style={{ flexDirection: "row", gap: 6, marginTop: ODST.m, flexWrap: "wrap" }}>
          {mecze.map((m, j) => <ZnakWyniku key={j} tekst={`${m.my}:${m.oni}`} rodzaj={rodzajWyniku(m.my, m.oni)} szer={52} />)}
        </View>
      ) : null}
      {rywal ? <Text style={[TYP.maly, { color: KOL.tekst2, marginTop: ODST.s }]}>Najbliższy mecz: {nast![0] === k.id ? "u siebie" : "na wyjeździe"} z {rywal.nazwa}</Text> : null}
    </Karta>
  );
}

function OstatnieMecze({ s, k }: { s: StanGry; k: Klub }) {
  const mecze = (s.rezerwyKlubu?.mecze ?? []).filter((m) => m.zespol === k.id).slice(-8).reverse();
  if (!mecze.length) return null;
  return (
    <Karta>
      <TytulSekcji tytul="Ostatnie mecze rezerw" licznik={mecze.length} wKarcie />
      {mecze.map((m, i) => (
        <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: ODST.s, paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: KOL.linia }}>
          <ZnakWyniku tekst={`${m.my}:${m.oni}`} rodzaj={rodzajWyniku(m.my, m.oni)} szer={48} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[TYP.trescMocna, { color: KOL.tekst }]} numberOfLines={1}>{m.dom ? "dom" : "wyjazd"} · {m.rywal}</Text>
            <Text style={[TYP.mikro, { color: KOL.tekst3 }]} numberOfLines={2}>
              {m.kolejka + 1}. kolejka{m.zGory.length ? ` · z pierwszego zespołu: ${m.zGory.map((id) => s.zawodnicy[id] ? skrotNazwiska(s.zawodnicy[id]) : "?").join(", ")}` : " · sami zawodnicy rezerw"}
            </Text>
          </View>
        </View>
      ))}
    </Karta>
  );
}

function TabelaRezerw({ s, k }: { s: StanGry; k: Klub }) {
  const liga = s.ligi[k.poziom - 1]; if (!liga) return null;
  const tab = tabelaLigi(s, liga); const i = tab.findIndex((w) => w.klubId === k.id);
  const od = Math.max(0, Math.min(tab.length - 7, i - 3));
  return (
    <Karta>
      <TytulSekcji tytul={`Tabela · ${nazwaLigi(liga.nazwa)}`} wKarcie />
      {tab.slice(od, od + 7).map((w, j) => {
        const kl = s.kluby[w.klubId]; const my = w.klubId === k.id;
        return (
          <View key={w.klubId} style={{ flexDirection: "row", alignItems: "center", gap: ODST.s, paddingVertical: 5, paddingHorizontal: 6, borderRadius: 8, backgroundColor: my ? "rgba(255,206,71,0.12)" : "transparent" }}>
            <Text style={[TYP.trescMocna, { color: KOL.tekst3, width: 22, textAlign: "right" }]}>{od + j + 1}.</Text>
            {kl ? <Herb klub={kl} rozmiar={18} /> : null}
            <Text style={[my ? TYP.trescMocna : TYP.tresc, { color: KOL.tekst, flex: 1 }]} numberOfLines={1}>{kl?.nazwa}</Text>
            <Text style={[TYP.maly, { color: KOL.tekst3, width: 34, textAlign: "right" }]}>{w.m}</Text>
            <Text style={[TYP.trescMocna, { color: KOL.tekst, width: 30, textAlign: "right" }]}>{w.pkt}</Text>
          </View>
        );
      })}
    </Karta>
  );
}

function Zasady({ s }: { s: StanGry }) {
  const [otw, setOtw] = useState(false);
  const P = przepisyRezerw(s);
  return (
    <Karta wariant="plaska" onPress={() => setOtw(!otw)} dostepnosc="Zasady gry w rezerwach">
      <View style={{ flexDirection: "row", alignItems: "center", gap: ODST.s }}>
        <Text style={[TYP.h3, { color: KOL.tekst, flex: 1 }]}>⚖️ Zasady gry w drużynach klubu</Text>
        <Text style={[TYP.h3, { color: KOL.akcent }]}>{otw ? "−" : "+"}</Text>
      </View>
      {otw ? opisZasadRezerw(s).map((t, i) => <Text key={i} style={[TYP.maly, { color: KOL.tekst2, marginTop: 6 }]}>• {t}</Text>)
        : <Text style={[TYP.maly, { color: KOL.tekst3, marginTop: 4 }]}>48 godzin, {P.centralny.minutyPolrocze} minut w półroczu, 2/3 meczów, zasada klubu — dotknij, by rozwinąć.</Text>}
    </Karta>
  );
}

/** Trener pierwszego zespołu: plan zejść do rezerw, przesunięcia, powołania w górę. */
function PanelPierwszego({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const rez = rezerwyGracza(s)!;
  const [widok, setWidok] = useState<"mecz" | "kadra" | "liga">("mecz");
  const tryb = trybRezerw(s);
  const kand = kandydaciDoRezerw(s);
  const plan = planRezerw(s);
  const P = przepisyRezerw(s);
  const starsiWPlanie = plan.filter((id) => s.zawodnicy[id] && wiekWRokuKonca(s, s.zawodnicy[id]) > P.centralny.wiekBezLimitu).length;
  const kadry = kadryNizszych(s);
  const powolani = s.powolaniKlubowi ?? [];
  return (
    <>
      <KartaZespolu s={s} k={rez} podpis="Drużyna rezerw Twojego klubu" />
      <Zakladki opcje={[["mecz", "Najbliższy mecz"], ["kadra", "Kadry"], ["liga", "Liga rezerw"]]} wartosc={widok} na={setWidok} />
      {widok === "mecz" && <>
        <Karta>
          <TytulSekcji tytul="Kto decyduje o zejściach do rezerw" wKarcie />
          <View style={{ flexDirection: "row", gap: ODST.s, marginTop: ODST.s }}>
            <Przycisk tekst="Asystent" maly pelny={false} wariant={tryb === "asystent" ? "glowny" : "drugi"} onPress={() => { ustawTrybRezerw(s, "asystent"); odswiez(); }} styl={{ flex: 1 }} />
            <Przycisk tekst="Ja decyduję" maly pelny={false} wariant={tryb === "reczny" ? "glowny" : "drugi"} onPress={() => { ustawTrybRezerw(s, "reczny"); odswiez(); }} styl={{ flex: 1 }} />
          </View>
          <Text style={[TYP.maly, { color: KOL.tekst3, marginTop: ODST.s }]}>
            {tryb === "asystent" ? "Asystent kieruje do rezerw młodych bez minut i zawodników po ławce, w granicach przepisów i zasady klubu." : "Twój plan obowiązuje w kolejnych kolejkach, dopóki go nie zmienisz. Kto zagra ponad 45 minut w pierwszym zespole, w tej kolejce w rezerwach nie wystąpi."}
          </Text>
          <View style={{ flexDirection: "row", gap: ODST.s, marginTop: ODST.s, flexWrap: "wrap", alignItems: "center" }}>
            <Odznaka tekst={`w planie ${plan.length}/${POLITYKA_KLUBU.maksZPierwszej}`} kolor={plan.length >= POLITYKA_KLUBU.maksZPierwszej ? KOL.ostrzezenie : KOL.info} />
            <Odznaka tekst={`starsi ${starsiWPlanie}/${rez.poziom - s.kluby[s.mojKlub].poziom <= 1 ? POLITYKA_KLUBU.maksStarszychNaJedenPoziom : POLITYKA_KLUBU.maksStarszych}`} kolor={KOL.tekst3} />
            <Przycisk tekst="Propozycja asystenta" maly pelny={false} wariant="drugi" ikona="🤖" onPress={() => { const n = przyjmijPropozycje(s); odswiez(); komunikat(n ? `Asystent proponuje ${n} zawodników — plan zapisany.` : "Asystent nikogo nie proponuje: wszyscy grają albo blokują ich przepisy."); }} />
          </View>
        </Karta>
        <Karta>
          <TytulSekcji tytul="Kadra pierwszego zespołu → rezerwy" licznik={kand.length} wKarcie />
          {kand.map((w) => {
            const o = opisStatusu(w);
            return (
              <WierszZawodnika key={w.z.id} z={w.z}
                odznaka={<Odznaka tekst={`${w.status.wiek} l.`} kolor={w.mlody ? KOL.sukces : KOL.tekst3} />}
                pod={w.blokada && !w.wPlanie ? w.blokada : `${o.tekst} · ${odm(w.z.mecze, "mecz", "mecze", "meczów")} w sezonie`} podKolor={w.blokada && !w.wPlanie ? KOL.blad : o.kolor}
                prawa={w.wPlanie
                  ? <Przycisk tekst="Cofnij" maly pelny={false} wariant="niebezpieczny" onPress={() => { cofnijZRezerw(s, w.z.id); odswiez(); }} />
                  : <Przycisk tekst="Do rezerw" maly pelny={false} wariant="drugi" wylaczony={!!w.blokada} onPress={() => { const b = kierujDoRezerw(s, w.z.id); odswiez(); if (b) komunikat(b); }} />} />
            );
          })}
        </Karta>
      </>}
      {widok === "kadra" && <>
        {kadry.map(({ zespol, zawodnicy }) => (
          <Karta key={zespol.id}>
            <TytulSekcji tytul={`Kadra ${zespol.nazwa}`} licznik={zawodnicy.length} wKarcie />
            <Text style={[TYP.mikro, { color: KOL.tekst3, marginBottom: 4 }]}>„Na mecz” — powołanie na najbliższy mecz pierwszego zespołu (w górę bez ograniczeń). „Na stałe” — przesunięcie do kadry pierwszego zespołu (limit kadry, lista zgłoszeń; w Ekstraklasie lista A tylko w oknie).</Text>
            {zawodnicy.slice(0, 30).map((z) => {
              const jest = powolani.includes(z.id);
              const blok = jest ? null : blokadaPowolania(s, z, s.mojKlub, powolani);
              return (
                <WierszZawodnika key={z.id} z={z} odznaka={<Odznaka tekst={`${z.wiek} l.`} kolor={z.wiek <= 21 ? KOL.sukces : KOL.tekst3} />}
                  pod={blok ?? `${odm(z.mecze, "mecz", "mecze", "meczów")} w rezerwach${jest ? " · powołany na mecz" : ""}`} podKolor={blok ? KOL.blad : KOL.tekst3}
                  prawa={<View style={{ gap: 4 }}>
                    {jest ? <Przycisk tekst="Odeślij" maly pelny={false} wariant="niebezpieczny" onPress={() => { odeslijDoZespolu(s, z.id); odswiez(); }} />
                      : <Przycisk tekst="Na mecz" maly pelny={false} wariant="drugi" wylaczony={!!blok} onPress={() => { const b = powolajZZespolu(s, z.id); odswiez(); if (b) komunikat(b); }} />}
                    <Przycisk tekst="Na stałe" maly pelny={false} wariant="tekst" onPress={() => { const b = przesunDoPierwszej(s, z.id); odswiez(); komunikat(b ?? `${imieINazwisko(z)} w kadrze pierwszego zespołu.`); }} />
                  </View>} />
              );
            })}
          </Karta>
        ))}
        <Karta>
          <TytulSekcji tytul="Z pierwszego zespołu na stałe do rezerw" wKarcie />
          <Text style={[TYP.mikro, { color: KOL.tekst3, marginBottom: 4 }]}>Zwalnia miejsce w kadrze i na liście zgłoszeń. Zawodnik trenuje i gra z rezerwami; w każdej chwili możesz go przywrócić.</Text>
          {kand.filter((w) => !w.wXI).slice(0, 12).map((w) => (
            <WierszZawodnika key={w.z.id} z={w.z} pod={`${w.z.wiek} l. · ${odm(w.z.mecze, "mecz", "mecze", "meczów")} w sezonie`}
              prawa={<Przycisk tekst="Do rezerw na stałe" maly pelny={false} wariant="drugi" onPress={() => { const b = przesunNaStaleDoRezerw(s, w.z.id); odswiez(); komunikat(b ?? `${imieINazwisko(w.z)} przesunięty do ${rez.nazwa}.`); }} />} />
          ))}
        </Karta>
        {(s.rezerwyKlubu?.ruchy ?? []).length ? (
          <Karta wariant="plaska">
            <TytulSekcji tytul="Przesunięcia" wKarcie />
            {(s.rezerwyKlubu!.ruchy ?? []).slice(-8).reverse().map((r, i) => <Text key={i} style={[TYP.mikro, { color: KOL.tekst2, marginTop: 3 }]}>{r.sezon}/{String((r.sezon + 1) % 100).padStart(2, "0")}, {r.kolejka + 1}. kol.: {s.zawodnicy[r.zId] ? imieINazwisko(s.zawodnicy[r.zId]) : "?"} — {r.z} → {r.do}</Text>)}
          </Karta>
        ) : null}
      </>}
      {widok === "liga" && <>
        <TabelaRezerw s={s} k={rez} />
        <OstatnieMecze s={s} k={rez} />
      </>}
      <Zasady s={s} />
    </>
  );
}

/** Trener rezerw: sekcja klubu macierzystego. */
function PanelSekcji({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const k = s.kluby[s.mojKlub]; const m = klubMatki(s, k)!;
  const plan = planGracza(s);
  const st = s.rezerwyKlubu;
  const oferta = st?.ofertaPierwszej === s.sezon;
  const wyzsze = wyzszeZespoly(s);
  const powolani = s.powolaniKlubowi ?? [];
  return (
    <>
      <KartaZespolu s={s} k={m} podpis="Klub macierzysty — pierwszy zespół" />
      <Karta>
        <TytulSekcji tytul="Sekcja rezerw" wKarcie />
        <View style={{ flexDirection: "row", gap: ODST.s, marginTop: ODST.s }}>
          <KafelStat etykieta="Budżet sekcji" wartosc={zl(plan.doplata)} pod={`od ${m.nazwa}`} />
          <KafelStat etykieta="Cel" wartosc={s.cel} pod={awansRezerwMozliwy(s, k) ? "awans dozwolony" : "bez prawa awansu"} />
        </View>
        {[
          `Rezerwy to część ${m.nazwa}: pensje, wyjazdy i sprzęt opłaca klub macierzysty z przydziału na sezon.`,
          "Własnych sponsorów, reklam, dotacji gminy ani sklepu kibica rezerwy nie mają — umowy podpisuje klub-matka, gadżety sprzedaje jego sklep.",
          awansRezerwMozliwy(s, k) ? "Awans jest możliwy, ale nigdy do ligi pierwszego zespołu ani wyżej." : "Awans do ligi pierwszego zespołu jest niemożliwy — zarząd ocenia rozwój młodych i miejsce w górnej połowie tabeli.",
        ].map((t, i) => <Text key={i} style={[TYP.maly, { color: KOL.tekst2, marginTop: 6 }]}>• {t}</Text>)}
      </Karta>
      {oferta ? (
        <Karta wariant="wyrozniona">
          <Text style={[TYP.h3, { color: KOL.tekst }]}>📞 Prezes {m.nazwa} proponuje Ci pierwszy zespół</Text>
          <Text style={[TYP.maly, { color: KOL.tekst2, marginTop: 4 }]}>Po udanym sezonie w rezerwach zarząd chce, żebyś poprowadził drużynę w {nazwaLigi(s.ligi[m.poziom - 1]?.nazwa)}.</Text>
          <View style={{ flexDirection: "row", gap: ODST.s, marginTop: ODST.m }}>
            <Przycisk tekst="Przyjmuję" pelny={false} styl={{ flex: 1 }} onPress={() => { przejmijKlub(s, m.id); if (s.rezerwyKlubu) s.rezerwyKlubu.ofertaPierwszej = undefined; odswiez(); }} />
            <Przycisk tekst="Zostaję w rezerwach" wariant="drugi" pelny={false} styl={{ flex: 1 }} onPress={() => { if (s.rezerwyKlubu) s.rezerwyKlubu.ofertaPierwszej = undefined; odswiez(); }} />
          </View>
        </Karta>
      ) : null}
      {wyzsze.map((w) => (
        <Karta key={w.id}>
          <TytulSekcji tytul={`Powołania z ${w.nazwa}`} licznik={`${powolani.length}/${POLITYKA_KLUBU.maksZPierwszej}`} wKarcie />
          <Text style={[TYP.mikro, { color: KOL.tekst3, marginBottom: 4 }]}>Zawodnicy pierwszego zespołu, których trener odda na mecz rezerw — w granicach przepisów i zasady klubu.</Text>
          {w.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.kontuzja === 0 && z.zawieszenie === 0).sort((a, b) => a.mecze - b.mecze).slice(0, 18).map((z) => {
            const jest = powolani.includes(z.id);
            const blok = jest ? null : blokadaPowolania(s, z, s.mojKlub, powolani);
            const o = opisStatusu({ status: statusPrzepisow(s, z, w) });
            return (
              <WierszZawodnika key={z.id} z={z} odznaka={<Odznaka tekst={`${z.wiek} l.`} kolor={z.wiek <= 21 ? KOL.sukces : KOL.tekst3} />}
                pod={blok ?? `${o.tekst} · ${odm(z.mecze, "mecz", "mecze", "meczów")} w sezonie`} podKolor={blok ? KOL.blad : o.kolor}
                prawa={jest ? <Przycisk tekst="Odeślij" maly pelny={false} wariant="niebezpieczny" onPress={() => { odeslijDoZespolu(s, z.id); odswiez(); }} />
                  : <Przycisk tekst="Powołaj" maly pelny={false} wariant="drugi" wylaczony={!!blok} onPress={() => { const b = powolajZZespolu(s, z.id); odswiez(); if (b) komunikat(b); }} />} />
            );
          })}
        </Karta>
      ))}
      <TabelaRezerw s={s} k={k} />
      <Zasady s={s} />
    </>
  );
}

export function EkranRezerw({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  if (graczTrenerRezerw(s)) return <PanelSekcji s={s} odswiez={odswiez} />;
  if (rezerwyGracza(s)) return <PanelPierwszego s={s} odswiez={odswiez} />;
  return (
    <Karta wariant="plaska">
      <Text style={[TYP.h3, { color: KOL.tekst }]}>Klub nie ma drużyny rezerw w rozgrywkach</Text>
      <Text style={[TYP.maly, { color: KOL.tekst3, marginTop: 4 }]}>Rezerwy zgłasza się do najniższej klasy (lub wyżej za zgodą związku), zawsze niżej niż pierwszy zespół.</Text>
    </Karta>
  );
}

/** Zastępuje Sponsorów i Sklep kibica, gdy gracz prowadzi rezerwy (sekcja klubu). */
export function InfoSekcjiRezerw({ s, rodzaj }: { s: StanGry; rodzaj: "sponsorzy" | "sklep" }) {
  const m = klubMatki(s, s.kluby[s.mojKlub]);
  if (!m) return null;
  return (
    <Karta wariant="wyrozniona">
      <View style={{ flexDirection: "row", alignItems: "center", gap: ODST.m }}>
        <Herb klub={m} rozmiar={40} />
        <Text style={[TYP.h3, { color: KOL.tekst, flex: 1 }]}>{rodzaj === "sponsorzy" ? `Sponsorzy ${m.nazwa}` : `Sklep ${m.nazwa}`}</Text>
      </View>
      <Text style={[TYP.maly, { color: KOL.tekst2, marginTop: ODST.s }]}>
        {rodzaj === "sponsorzy"
          ? `Drużyna rezerw nie podpisuje własnych umów. Sponsorzy, reklamy na stroju i bandach oraz pieniądze z gminy trafiają do ${m.nazwa}, a rezerwy dostają z tego przydział na sezon.`
          : `Rezerwy nie prowadzą własnego sklepu — szaliki, koszulki i gadżety z herbem sprzedaje ${m.nazwa}. Rezerwy grają w barwach i z herbem pierwszego zespołu.`}
      </Text>
    </Karta>
  );
}

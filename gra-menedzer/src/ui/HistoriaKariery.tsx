// Profil zawodnika: „Historia kariery” (etapy klubowe z wypożyczeniami i rezerwami, rozwijane sezony, sumy bez
// podwójnego liczenia) i „Kariera reprezentacyjna” (flagi, mecze/gole, debiut, turnieje). Reguły spójności i sumy:
// engine/generatorKarier/sciezka.ts; prawdziwe sezony: engine/generatorKarier/realne.ts. Herby: HerbKlubuNazwa (jedyny
// komponent herbu po nazwie). Bez źródeł w treści (zasada gry).
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry, WpisKariery, Zawodnik } from "../engine/types";
import { juniorzyWSezonie } from "../engine/sezonZawodnika";
import { sumyKariery, tenSamKlub } from "../engine/generatorKarier/sciezka";
import { klubyJuniorskie, sezonyEtapu } from "../engine/generatorKarier/realne";
import { HerbKlubuNazwa } from "./HerbKlubuNazwa";
import { FlagaKraju } from "./reprezentacje/FlagaKraju";
import { K, st } from "./styl";
import { odczytFP } from "../engine/futsalPlaza/stan";
import { statystykiKadry } from "../engine/futsalPlaza/kadry";
import type { UdzialFP } from "../engine/futsalPlaza/typy";

const odmM = (n: number) => (n === 1 ? "mecz" : "mecz.");
const lata = (w: { od?: number | null; do?: number | null }, teraz = "teraz") =>
  w.do === null || w.do === undefined ? `${w.od ?? "?"}–${teraz}` : w.od === w.do || w.od == null ? `${w.do}` : `${w.od}–${w.do}`;
const sezonTxt = (r: number) => `${r}/${String((r + 1) % 100).padStart(2, "0")}`;
const LIGA: Record<string, string> = { E: "Ekstraklasa", "1L": "I liga", "2L": "II liga", "3L": "III liga" };

function Statystyki({ m, g, ck, br, nieznane, czesc, mocno }: { m: number; g: number; ck?: number; br: boolean; nieznane?: boolean; czesc?: boolean; mocno?: boolean }) {
  const kolor = mocno ? K.tekst : K.szary;
  if (nieznane) return <Text style={[st.tekst, { fontSize: 13, color: K.szary }]}>– mecz.{br ? " · – cz.k." : ""}</Text>;
  return (
    <Text style={[st.tekst, { fontSize: 13, color: kolor, fontWeight: mocno ? "700" : "400" }]}>
      {m}{czesc ? "+" : ""} {odmM(m)}{br ? ` · ${ck ?? "–"} cz.k.` : ` · ${g}${czesc ? "+" : ""} gol.`}
    </Text>
  );
}

function Miniatura({ s, klub }: { s: StanGry; klub: string }) {
  // 2.1.22: w historii kariery tylko herb (bez koszulki przy każdym klubie) — jeden wiersz dla wszystkich profili
  // (obie kariery, podgląd klubu, skauting, transfery); klub bez herbu → neutralny zastępnik z HerbKlubuNazwa
  return <View style={{ width: 26, marginRight: 8, alignItems: "center" }}><HerbKlubuNazwa s={s} nazwa={klub} rozmiar={22} /></View>;
}

function Sezony({ z, w, obecny, sezonGry }: { z: Zawodnik; w: WpisKariery; obecny: boolean; sezonGry?: number }) {
  const br = z.poz === "BR";
  const real = sezonyEtapu(z, w) ?? [];
  const gra = w.sez ?? [];
  const wiersze: { r: number; opis: string; m: number; g: number; ck?: number; rm?: number }[] = [
    ...real.map(([r, liga, m, g, ck, rm]) => ({ r, opis: LIGA[liga] ?? liga, m, g, ck: ck !== null && ck >= 0 ? ck : undefined, rm })),
    ...gra.filter((x) => !real.some((y) => y[0] === x[0])).map(([r, m, g, ck]) => ({ r, opis: "", m, g, ck })),
  ].sort((a, b) => a.r - b.r);
  if (obecny && (z.mecze || z.gole || z.meczeRezerwy)) wiersze.push({ r: -1, opis: "bieżący sezon", m: z.mecze, g: z.gole, ck: br ? z.czysteKonta : undefined, rm: z.meczeRezerwy || undefined }); // 2.1.25 (G23): rezerwy jak w sezonach zakończonych
  // liga juniorów bieżącego sezonu osobnym wierszem (jak w kalendarzu kariery zawodnika)
  if (obecny && sezonGry != null) { const j = juniorzyWSezonie(z, sezonGry); if (j.mecze) wiersze.push({ r: -1, opis: `bieżący sezon · liga juniorów ${j.kat ?? ""}`.trim(), m: j.mecze, g: j.gole }); }
  if (!wiersze.length) return <Text style={[st.maly, { marginLeft: 52, marginBottom: 4 }]}>Brak rozbicia na sezony.</Text>;
  return (
    <View style={{ marginLeft: 52, marginBottom: 4 }}>
      {wiersze.map((x, i) => (
        <View key={i} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 1 }]}>
          <Text style={st.maly}>{x.r < 0 ? x.opis : `${sezonTxt(x.r)}${x.opis ? ` · ${x.opis}` : ""}`}{x.rm ? ` · rezerwy ${x.rm} m.` : ""}</Text>
          <Text style={st.maly}>{x.m} {odmM(x.m)}{br ? ` · ${x.ck ?? "–"} cz.k.` : ` · ${x.g} gol.`}</Text>
        </View>
      ))}
    </View>
  );
}

function WierszEtapu({ s, z, w, wcieta, obecny }: { s: StanGry; z: Zawodnik; w: WpisKariery; i?: number; wcieta?: boolean; obecny: boolean }) {
  const [otw, setOtw] = useState(false);
  const br = z.poz === "BR";
  const m = w.mecze + (obecny ? z.mecze : 0), g = w.gole + (obecny ? z.gole : 0);
  const ck = br && (w.ck !== undefined || obecny) ? (w.ck ?? 0) + (obecny ? z.czysteKonta ?? 0 : 0) : undefined;
  const meta: string[] = [lata(w)];
  if (w.wypozyczenie) meta.push(w.z ? `wypożyczenie z ${w.z}` : "wypożyczenie");
  if (w.rez?.mecze) meta.push(`rezerwy: ${w.rez.mecze} ${odmM(w.rez.mecze)}${!br && w.rez.gole ? `, ${w.rez.gole} gol.` : ""}`);
  // PK126: junior ma licznik seniorski 0 — mecze ligi juniorów widoczne od razu, nie dopiero po rozwinięciu
  const jb = obecny ? juniorzyWSezonie(z, s.sezon) : null;
  if (jb?.mecze) meta.push(`liga juniorów${jb.kat ? ` ${jb.kat}` : ""}: ${jb.mecze} ${odmM(jb.mecze)}${!br && jb.gole ? `, ${jb.gole} gol.` : ""}`);
  return (
    <View style={{ borderTopWidth: wcieta ? 0 : 1, borderTopColor: K.linia }}>
      <Pressable onPress={() => setOtw(!otw)} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 4, paddingLeft: wcieta ? 18 : 0 }]}>
        {wcieta ? <Text style={[st.maly, { width: 14, marginLeft: -14 }]}>↳</Text> : null}
        <Miniatura s={s} klub={w.klub} />
        <View style={{ flex: 1, marginRight: 8 }}>
          <Text style={[st.tekst, { fontSize: wcieta ? 13 : 14, fontWeight: obecny ? "700" : "400", color: obecny ? K.tekst : K.szary }]} numberOfLines={1}>
            {obecny ? "▸ " : ""}{w.klub}
          </Text>
          <Text style={st.maly} numberOfLines={2}>{meta.join(" · ")}</Text>
        </View>
        <Statystyki m={m} g={g} ck={ck} br={br} nieznane={w.bezStat && !obecny} czesc={w.czesciowe} mocno={obecny} />
      </Pressable>
      {otw ? <Sezony z={z} w={w} obecny={obecny} sezonGry={s.sezon} /> : null}
    </View>
  );
}

/** Historia kariery klubowej: etapy własne chronologicznie, pod każdym jego wypożyczenia; sumy raz. */
export function HistoriaKariery({ s, z }: { s: StanGry; z: Zawodnik }) {
  const k = z.kariera ?? [];
  const br = z.poz === "BR";
  const suma = sumyKariery(k, { mecze: z.mecze, gole: z.gole, czysteKonta: z.czysteKonta });
  const jun = klubyJuniorskie(z);
  // wypożyczenia przypięte do etapu właściciela (zagnieżdżone albo bezpośrednio po nim)
  const przypiete = new Set<WpisKariery>();
  const pod = new Map<WpisKariery, WpisKariery[]>();
  const wlasne = k.filter((w) => !w.wypozyczenie);
  for (const x of k.filter((w) => w.wypozyczenie)) {
    const wl = wlasne.find((w) => x.z && tenSamKlub(w.klub, x.z) && x.od >= w.od && (w.do === null || x.od <= w.do))
      ?? [...wlasne].reverse().find((w) => x.z && tenSamKlub(w.klub, x.z) && w.od <= x.od);
    if (wl) { pod.set(wl, [...(pod.get(wl) ?? []), x]); przypiete.add(x); }
  }
  let nr = 0;
  return (
    <>
      <Text style={[st.naglowek, { marginTop: 16 }]}>Historia kariery</Text>
      {jun.length ? <Text style={[st.maly, { marginBottom: 4 }]}>Juniorzy: {jun.map((j) => `${j[0]}${j[1] ? ` (${j[1] === j[2] || !j[2] ? j[1] : `${j[1]}–${j[2]}`})` : ""}`).join(", ")}</Text> : null}
      {k.filter((w) => !przypiete.has(w)).map((w) => (
        <View key={`${w.klub}|${w.od}|${nr}`}>
          <WierszEtapu s={s} z={z} w={w} i={nr++} obecny={w.do === null && suma.indeksBiezacego === k.indexOf(w)} />
          {(pod.get(w) ?? []).map((x) => <WierszEtapu key={`${x.klub}|${x.od}`} s={s} z={z} w={x} i={nr++} wcieta obecny={x.do === null && suma.indeksBiezacego === k.indexOf(x)} />)}
        </View>
      ))}
      {k.length > 1 && (
        <View style={{ paddingVertical: 6, borderTopWidth: 2, borderTopColor: K.linia, marginTop: 2 }}>
          <View style={[st.wiersz, { justifyContent: "space-between" }]}>
            <Text style={[st.tekst, { fontWeight: "800" }]}>Łącznie w lidze</Text>
            <Text style={[st.tekst, { fontWeight: "800" }]}>{suma.mecze}{suma.nieznane ? "+" : ""} mecz.{br ? ` · ${suma.czysteKonta} cz.k.` : ` · ${suma.gole} gol.`}</Text>
          </View>
          {suma.rezMecze ? <Text style={st.maly}>Osobno w rezerwach: {suma.rezMecze} {odmM(suma.rezMecze)}{!br ? `, ${suma.rezGole} gol.` : ""}</Text> : null}
          {suma.nieznane ? <Text style={st.maly}>Dla części etapów brak pełnych liczb meczów.</Text> : null}
        </View>
      )}
      {k.length === 0 && <Text style={st.maly}>Bez wcześniejszych klubów seniorskich.</Text>}
      <HalaIPlaza s={s} z={z} />
    </>
  );
}

/** 2.1.20: futsal i piłka plażowa w historii kariery — te same wiersze statystyk co piłka 11-osobowa (sezony drużyn hali i plaży, sumy,
 *  reprezentacje futsalu i plaży). Dane: stan hali i plaży (odczyt bez zapisu), ta sama osoba w obu karierach. */
function HalaIPlaza({ s, z }: { s: StanGry; z: Zawodnik }) {
  const o = odczytFP(s)?.osoby?.[z.id]; if (!o) return null;
  const br = z.poz === "BR";
  const wpisy: UdzialFP[] = [...Object.values(o.udzial ?? {}).filter(Boolean) as UdzialFP[], ...(o.historia ?? [])].filter((u) => u.mecze > 0 || !u.do).sort((a, b) => b.sezon - a.sezon || b.od - a.od);
  const kadry = statystykiKadry(o).filter((x) => x.powolania > 0);
  const nagrody = o.nagrody ?? []; // 2.1.23 (c): korony i nagrody sezonu w hali i na plaży (z tych samych statystyk)
  if (!wpisy.length && !kadry.length && !nagrody.length) return null;
  const suma = (d: string) => wpisy.filter((u) => u.dysc === d).reduce((a, u) => ({ m: a.m + u.mecze, g: a.g + u.gole }), { m: 0, g: 0 });
  return (
    <>
      <Text style={[st.naglowek, { marginTop: 16 }]}>Futsal i piłka plażowa</Text>
      {wpisy.map((u, i) => (
        <View key={`${u.dysc}|${u.druzyna}|${u.sezon}|${i}`} style={[st.wiersz, { justifyContent: "space-between", gap: 8, paddingVertical: 4, borderTopWidth: 1, borderTopColor: K.linia }]}>
          <Text style={[st.tekst, { fontSize: 13.5, flex: 1 }]} numberOfLines={1}>{u.dysc === "futsal" ? "🏟" : "🏖"} {u.druzyna} <Text style={st.maly}>{u.dysc === "futsal" ? sezonTxt(u.sezon) : u.sezon} · {u.ligaNazwa}{!u.do ? " · teraz" : ""}</Text></Text>
          <Text style={[st.tekst, { fontSize: 13, color: K.szary }]}>{u.mecze} {odmM(u.mecze)}{br ? "" : ` · ${u.gole} gol.`}{u.zolte ? ` · ${u.zolte} ż.k.` : ""}{u.czerwone ? ` · ${u.czerwone} cz.` : ""}</Text>
        </View>
      ))}
      {(["futsal", "plaza"] as const).filter((d) => wpisy.filter((u) => u.dysc === d).length > 1).map((d) => { const x = suma(d); return (
        <View key={d} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 6, borderTopWidth: 2, borderTopColor: K.linia }]}>
          <Text style={[st.tekst, { fontWeight: "800" }]}>Łącznie — {d === "futsal" ? "futsal" : "piłka plażowa"}</Text>
          <Text style={[st.tekst, { fontWeight: "800" }]}>{x.m} mecz.{br ? "" : ` · ${x.g} gol.`}</Text>
        </View>); })}
      {nagrody.slice(0, 10).map((n, i) => (
        <View key={`n${i}`} style={[st.wiersz, { justifyContent: "space-between", gap: 8, paddingVertical: 4, borderTopWidth: 1, borderTopColor: K.linia }]}>
          <Text style={[st.tekst, { fontSize: 13.5, flex: 1 }]} numberOfLines={1}>🏅 {n.nazwa} <Text style={st.maly}>{n.liga} {n.sezon}</Text></Text>
          {n.wart ? <Text style={[st.tekst, { fontSize: 13, color: K.szary }]}>{n.wart}</Text> : null}
        </View>
      ))}
      {kadry.map((k) => (
        <View key={k.kadra} style={[st.wiersz, { justifyContent: "space-between", gap: 8, paddingVertical: 4, borderTopWidth: 1, borderTopColor: K.linia }]}>
          <FlagaKraju kraj="Polska" wys={14} />
          <Text style={[st.tekst, { fontSize: 13.5, flex: 1 }]} numberOfLines={1}>{k.kadra}{k.debiut ? <Text style={st.maly}> · debiut {k.debiut}</Text> : null}</Text>
          <Text style={[st.tekst, { fontSize: 13 }]}>{k.powolania} pow. · {k.mecze} {odmM(k.mecze)}{!br ? ` · ${k.gole} gol.` : ""}</Text>
        </View>
      ))}
    </>
  );
}

/** Kraj drużyny narodowej („Polska U-21” → „Polska”). */
const krajDruzyny = (d: string) => d.replace(/\s+(U-?\d{2}|olimpijska|B)$/i, "").trim();

/** Kariera reprezentacyjna: wszystkie szczeble (A, U-21 … U-15), dorobek z gry doliczony do tych samych wpisów. */
export function KarieraReprezentacyjna({ z }: { z: Zawodnik }) {
  const kd = z.kadry ?? [];
  if (!kd.length) return null;
  const br = z.poz === "BR";
  const ranga = (d: string) => { const m = d.match(/U-?(\d{2})/); return m ? 100 - Number(m[1]) : d.endsWith("olimpijska") ? 50 : 0; };
  const lista = [...kd].sort((a, b) => ranga(a.druzyna) - ranga(b.druzyna) || (a.od ?? 0) - (b.od ?? 0));
  return (
    <>
      <Text style={[st.naglowek, { marginTop: 16 }]}>Kariera reprezentacyjna</Text>
      {lista.map((k, i) => (
        <View key={i} style={{ paddingVertical: 4, borderTopWidth: 1, borderTopColor: K.linia }}>
          <View style={[st.wiersz, { justifyContent: "space-between", gap: 8 }]}>
            <FlagaKraju kraj={krajDruzyny(k.druzyna)} wys={14} />
            <Text style={[st.tekst, { fontSize: 13.5, flex: 1 }]} numberOfLines={1}>{k.druzyna} <Text style={st.maly}>{lata(k)}</Text></Text>
            <Text style={[st.tekst, { fontSize: 13 }]}>{k.mecze} {odmM(k.mecze)}{!br ? ` · ${k.gole} gol.` : ""}</Text>
          </View>
          {k.debiut ? <Text style={[st.maly, { marginLeft: 29 }]}>Debiut: {k.debiut.replace(/ vs (.+)$/, " — rywal: $1")}</Text> : null}
          {k.turnieje?.length ? <Text style={[st.maly, { marginLeft: 29 }]}>Turnieje: {k.turnieje.join(", ")}</Text> : null}
        </View>
      ))}
    </>
  );
}

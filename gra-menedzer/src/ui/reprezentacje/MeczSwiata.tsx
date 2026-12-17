// Karta meczu świata reprezentacji (rozwijana w terminarzu / tabelach ekranu „Świat reprezentacji”): korzysta z istniejących
// generatorów gry, bez własnych kopii — naszywki rozgrywek (generatorNaszywek), stroje kontrastujące z prawdziwych kompletów
// (reprezentacjeZagraniczne + strojeReprezentacji), obsada sędziowska z listy UEFA (generatorSedziow; kadry A w rozgrywkach UEFA)
// albo z list sędziów międzynarodowych wszystkich konfederacji (generatorSwiataReprezentacji/sedziowie), stadion gospodarza
// (na terenie neutralnym — stadion kraju-gospodarza turnieju) w 3D (Stadion3DWidok), pogoda (generatorPogody w Polsce,
// model klimatu pogodaSwiata za granicą), światło dzienne (wzór NOAA) i „Obejrzyj” — mecz na żywo w 3D (MeczSwiata3D).
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import type { Klub, StanGry } from "../../engine/types";
import { nazwaKraju, nazwaRz, type Edycja, type MeczS } from "../../engine/generatorSwiataReprezentacji";
import { wczytajReprezentacjeZ, type KatZ, type ReprezentacjaPelnaZ, type ReprezentacjaZ } from "../../engine/reprezentacjeZagraniczne";
import { naszywkaMeczu, reprZEdycji } from "../../engine/generatorNaszywek";
import { obsadaUefa, opisObsadyUefa, sedziowieUefaWczytani, wczytajSedziowUefa } from "../../engine/generatorSedziow";
import { lokalizacja, nrDaty, warunkiMeczu, ziarnoPogody } from "../../engine/generatorPogody";
import { obsadaFifa, opisObsadyFifa } from "../../engine/generatorSwiataReprezentacji/sedziowie";
import { opisPogodySwiata, pogodaSwiata } from "../../engine/generatorSwiataReprezentacji/pogodaSwiata";
import { MeczSwiata3D } from "./MeczSwiata3D";
import type { MeczZewn } from "../MeczNaZywo";
import { dnaOsoby } from "../../engine/dna";
import { naszywkiProjektu } from "../naszywkiObraz";
import { Stadion3DWidok } from "../leniwe/trojwymiar";
import { StrojSvg } from "../StrojSvg";
import { K, st } from "../styl";
import { strojeMeczuZ } from "./strojeReprezentacji";
import { LogoEdycji, logoSwiata } from "./NaszywkiMeczuR";

const KAT: Record<string, KatZ | undefined> = { A: "A", U23: "U21", U21: "U21", U20: "U20", U19: "U19", U17: "U17" };
/** Opis meczu dla naszywek (generatorNaszywek: „reprezentacja”) — rodzaj z edycji świata (każde rozgrywki inna odznaka), kraj
 *  drużyny (gwiazdki mistrza świata, odznaka mistrza / obrońcy LN), kategoria i data meczu. */
export function opisNaszywekSwiata(e: Edycja, m: MeczS, kraj: string) {
  const r = reprZEdycji(e, m.f);
  return { rodzaj: "reprezentacja" as const, repr: r.repr, skrot: r.skrot, konf: r.konf, nazwa: `${e.nazwa} — ${m.f}`, kraj, kat: e.kat === "U23" ? "U21" : e.kat, rok: e.rok };
}
/** Wschód i zachód słońca (UTC) — uproszczony algorytm NOAA; null w dzień/noc polarną. */
function slonce(dIso: string, lat: number, lon: number): [string, string] | null {
  const d = new Date(`${dIso}T12:00:00Z`); const n = Math.floor((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5);
  const g = (2 * Math.PI / 365) * (n - 1);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dek = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const la = (lat * Math.PI) / 180;
  const cosH = Math.cos((90.833 * Math.PI) / 180) / (Math.cos(la) * Math.cos(dek)) - Math.tan(la) * Math.tan(dek);
  if (cosH < -1 || cosH > 1) return null;
  const h = (Math.acos(cosH) * 180) / Math.PI;
  const fmt = (min: number) => { const m = ((Math.round(min) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
  return [fmt(720 - 4 * (lon + h) - eqt), fmt(720 - 4 * (lon - h) - eqt)];
}
/** Mecz wieczorny przy sztucznym świetle: zachód słońca (czas słoneczny miejsca ≈ UTC + dł./15) przed typową godziną 20:45. */
const wieczor = (sw: [string, string] | null, lon?: number) => { if (!sw || lon == null) return false; const [h, mi] = sw[1].split(":").map(Number); const lok = (h * 60 + mi + (lon / 15) * 60 + 1440) % 1440; return lok < 20 * 60 + 45; };
function klubStadionu(r: ReprezentacjaPelnaZ, kat: KatZ, s: { nazwa: string; miasto?: string; pojemnosc?: number }): Klub {
  return { id: `swiat-stadion:${r.kod}:${kat}`, nazwa: r.kraj, skrot: r.kod, miasto: s.miasto ?? r.kraj, poziom: 1, renoma: 0.8, kasa: 0, zawodnicy: [], prawdziwy: true,
    stadion: s.nazwa, pojemnosc: s.pojemnosc ?? 10000, adres: "", murawa: "naturalna", obiekty: { gastronomia: 2, parking: 2, sklep: 1 } } as unknown as Klub;
}

export function MeczSwiata({ s, e, m, dzis }: { s: StanGry; e: Edycja; m: MeczS; dzis: string }) {
  const kat = KAT[e.kat];
  const [dane, setDane] = useState<{ a: ReprezentacjaPelnaZ | null; b: ReprezentacjaPelnaZ | null; g: ReprezentacjaPelnaZ | null } | undefined>(undefined);
  const [ogladam, setOgladam] = useState(false);
  const gospT = m.n ? e.gosp?.[(m.d.charCodeAt(9) + m.a.charCodeAt(0)) % Math.max(1, e.gosp.length)] : undefined; // kraj-gospodarz turnieju (teren neutralny)
  const [sedziowie, setSedziowie] = useState(sedziowieUefaWczytani());
  const uefa = /UEFA/.test(e.konf) && !/CONMEBOL/.test(e.konf);
  useEffect(() => { let ok = true; Promise.all([wczytajReprezentacjeZ(nazwaRz(m.a), dzis), wczytajReprezentacjeZ(nazwaRz(m.b), dzis), gospT ? wczytajReprezentacjeZ(nazwaRz(gospT), dzis) : Promise.resolve(null)]).then(([a, b, g]) => ok && setDane({ a, b, g }), () => ok && setDane({ a: null, b: null, g: null })); return () => { ok = false; }; }, [m.a, m.b]);
  useEffect(() => { if (uefa && !sedziowie) wczytajSedziowUefa().then(() => setSedziowie(true), () => undefined); }, [uefa]);
  // naszywki OSOBNO dla każdej drużyny: ta sama odznaka rozgrywek, ale gwiazdki / odznaka mistrza świata / obrońcy LN — swoje
  const naszywki = useMemo(() => {
    const d = new Date(`${m.d}T12:00:00`);
    const dla = (kraj: string) => { try { return naszywkiProjektu(naszywkaMeczu(s, opisNaszywekSwiata(e, m, kraj), s.mojKlub, { data: d })); } catch { return undefined; } };
    return { [m.a]: dla(m.a), [m.b]: dla(m.b) } as Record<string, ReturnType<typeof dla>>;
  }, [e.id, m.f, m.a, m.b, m.d]); // eslint-disable-line react-hooks/exhaustive-deps
  const stroje = useMemo(() => (dane && kat ? strojeMeczuZ({ r: dane.a as unknown as ReprezentacjaZ | null, kraj: nazwaRz(m.a) }, { r: dane.b as unknown as ReprezentacjaZ | null, kraj: nazwaRz(m.b) }, kat) : null), [dane, kat]);
  const obsada = uefa && sedziowie && e.kat === "A" ? obsadaUefa({ rozgrywki: "LM", etap: m.f === "finał" ? "FINAŁ" : m.ko || m.dw ? "1/8 finału" : "Faza ligowa", krajDom: nazwaRz(m.a), krajGosc: nazwaRz(m.b), klucz: `swiat:${e.id}:${m.d}:${m.a}:${m.b}`, tylkoRealni: true /* P5/pkt 57: bez generowanych nazwisk */ }) : undefined;
  const obsadaF = !(uefa && e.kat === "A") ? obsadaFifa({ konf: e.konf, a: m.a, b: m.b, klucz: `swiat:${e.id}:${m.d}:${m.a}:${m.b}`, var: e.kat === "A" && !/^el\./.test(e.skrot) && e.def !== "tow" }) : undefined;
  // stadion: gospodarza meczu; na terenie neutralnym — jeden ze stadionów kraju-gospodarza turnieju (kadra A — największe areny)
  const stGosp = gospT && dane?.g ? (dane.g.kategorie.A?.stadiony ?? []) : [];
  const stadion = !m.n && kat ? dane?.a?.kategorie[kat]?.stadiony?.[0] : stGosp.length ? stGosp[(m.d.charCodeAt(8) + m.d.charCodeAt(9) + m.b.charCodeAt(1)) % stGosp.length] : undefined;
  const krajMiejsca = m.n ? gospT : m.a;
  const wPolsce = krajMiejsca === "POL";
  const pogodaPl = useMemoPogoda(s, wPolsce && dane ? stadion?.miasto ?? "Warszawa" : null, m.d);
  const pogoda = pogodaPl ?? (stadion?.lat != null && krajMiejsca ? `${stadion.miasto ?? nazwaKraju(krajMiejsca)}, wieczór: ${opisPogodySwiata(pogodaSwiata({ lat: stadion.lat, data: m.d, kraj: krajMiejsca, miasto: stadion.miasto, stadion: stadion.nazwa, klucz: `${e.id}:${m.d}:${m.a}:${m.b}` }))}` : null);
  if (dane === undefined) return <ActivityIndicator style={{ margin: 8 }} />;
  const sw = stadion?.lat != null && stadion.lon != null ? slonce(m.d, stadion.lat, stadion.lon) : null;
  // „Obejrzyj” w 3D: data i miejsce meczu (słońce), pogoda z modelu klimatu / generatora pogody, obsada z kraju neutralnego, komplet sędziów UEFA/FIFA
  const zewn: MeczZewn = (() => {
    const [y, mm, dd] = m.d.split("-").map(Number);
    const pw = stadion?.lat != null && krajMiejsca ? pogodaSwiata({ lat: stadion.lat, data: m.d, kraj: krajMiejsca, miasto: stadion.miasto, stadion: stadion.nazwa, klucz: `${e.id}:${m.d}:${m.a}:${m.b}` }) : null;
    const opis = `${pogoda ?? ""} ${pw?.opis ?? ""}`.toLowerCase();
    const kat3d = pw?.opad === "śnieg" || /śnieg|śnież/.test(opis) ? "snieg" : pw && pw.opad !== "brak" || /deszcz|ulew|mżawk|burz/.test(opis) ? "deszcz" : /mgł/.test(opis) ? "mgla" : "slonce";
    const zUefa = (o: { imie: string; nazwisko: string; dna: number; kraj: string }) => ({ imie: o.imie, nazwisko: o.nazwisko, dna: o.dna, kraj: o.kraj });
    const zFifa = (o: { id: string; n: string; kraj: string }) => { const [imie, ...r] = o.n.split(" "); return { imie, nazwisko: r.join(" ") || imie, dna: dnaOsoby("sedzia", `fifa:${o.id}`), kraj: o.kraj }; };
    const sedziowie = obsada ? { glowny: zUefa(obsada.glowny), asystenci: [zUefa(obsada.asystenci[0]), zUefa(obsada.asystenci[1])] as [ReturnType<typeof zUefa>, ReturnType<typeof zUefa>], czwarty: zUefa(obsada.czwarty) }
      : obsadaF ? { glowny: zFifa(obsadaF.glowny), asystenci: [zFifa(obsadaF.asystenci[0]), zFifa(obsadaF.asystenci[1])] as [ReturnType<typeof zFifa>, ReturnType<typeof zFifa>], czwarty: zFifa(obsadaF.czwarty) } : undefined;
    return { data: new Date(y, (mm || 1) - 1, dd || 1, 20, 45), lat: stadion?.lat, lon: stadion?.lon, temp: pw?.temp, sedziowie, kitSedziow: uefa ? "uefa" : "fifa",
      ust: { pogoda: kat3d, noc: wieczor(sw, stadion?.lon), wieczor: false, godz: "20:45", derby: false, pusto: false, ...(stadion?.pojemnosc ? { widzowie: Math.round(stadion.pojemnosc * (m.n ? 0.8 : 0.9)) } : {}) } };
  })();
  return (
    <View style={{ marginTop: 6, padding: 8, borderRadius: 8, backgroundColor: K.karta2 }}>
      <View style={[st.wiersz, { gap: 8 }]}><LogoEdycji o={logoSwiata(s, e)} wys={46} /><Text style={[st.maly, { fontWeight: "800", flex: 1 }]}>{e.nazwa}</Text></View>
      <Text style={st.maly}>
        {m.n && stadion ? `Teren neutralny: ${stadion.nazwa}${stadion.miasto ? `, ${stadion.miasto}` : ""} (${nazwaKraju(gospT!)})` : m.n ? `Teren neutralny${e.gosp?.length ? ` — gospodarz turnieju: ${e.gosp.map(nazwaKraju).join(", ")}` : ""}` : stadion ? `${stadion.nazwa}${stadion.miasto ? `, ${stadion.miasto}` : ""}${stadion.pojemnosc ? ` (${stadion.pojemnosc.toLocaleString("pl-PL")} miejsc)` : ""}` : `Mecz u siebie: ${nazwaKraju(m.a)} (stadion nieprzypisany)`}
      </Text>
      {sw ? <Text style={st.maly}>Światło dzienne w dniu meczu: wschód {sw[0]}, zachód {sw[1]} (czas UTC)</Text> : null}
      {pogoda ? <Text style={st.maly}>Pogoda: {pogoda}</Text> : null}
      {stroje ? (
        <View style={[st.wiersz, { justifyContent: "center", gap: 12, marginTop: 6 }]}>
          {([[m.a, stroje.dom], [m.b, stroje.gosc]] as const).map(([k, kit]) => (
            <View key={k} style={{ alignItems: "center" }}>
              <StrojSvg kit={kit} szer={56} naszywki={naszywki[k]} podglad360={{ tytul: `${nazwaKraju(k)} — ${kit.nazwa}` }} />
              <Text style={st.maly}>{nazwaKraju(k)}: {kit.nazwa}</Text>
            </View>
          ))}
        </View>
      ) : <Text style={[st.maly, { color: K.szary }]}>Stroje: brak kompletów jednej z drużyn w danych kadr.</Text>}
      {stroje?.uwagi?.map((u, i) => <Text key={i} style={[st.maly, { color: K.szary }]}>{u}</Text>)}
      {obsada ? <Text style={[st.maly, { marginTop: 4 }]}>Sędziowie (z kraju neutralnego — {obsada.kraj}): {opisObsadyUefa(obsada)}</Text>
        : obsadaF ? <Text style={[st.maly, { marginTop: 4 }]}>Sędziowie (z kraju neutralnego — {obsadaF.kraj}): {opisObsadyFifa(obsadaF)}</Text>
        : <Text style={[st.maly, { color: K.szary, marginTop: 4 }]}>{uefa ? "Sędziowie: wczytywanie obsady…" : "Sędziowie: obsada wyznaczana przez konfederację tuż przed meczem."}</Text>}
      {kat && dane.a?.kategorie[kat] && dane.b?.kategorie[kat] ? (
        <Pressable onPress={() => setOgladam(true)} style={[st.przyciskMaly, { marginTop: 6, alignSelf: "flex-start" }]}><Text style={st.przyciskMalyTekst}>▶ Obejrzyj</Text></Pressable>
      ) : null}
      {ogladam && kat ? <MeczSwiata3D s={s} e={e} m={m} kat={kat} dzis={dzis} stadion={stadion} zewn={zewn} onZamknij={() => setOgladam(false)} /> : null}
      {stadion && dane.a && kat ? (
        <View style={{ height: 200, borderRadius: 8, overflow: "hidden", marginTop: 6 }}>
          <Stadion3DWidok s={null} swiat={s} klub={klubStadionu((m.n ? dane.g : null) ?? dane.a, kat, stadion)} wysokosc={200} noc={wieczor(sw, stadion.lon)} />
        </View>
      ) : null}
    </View>
  );
}
/** Pogoda meczu w Polsce z generatora pogody (deterministyczna: miasto, dzień, ziarno świata). */
function useMemoPogoda(s: StanGry, miasto: string | null, d: string): string | null {
  return useMemo(() => {
    if (!miasto) return null;
    try {
      const [y, mm, dd] = d.split("-").map(Number);
      const w = warunkiMeczu({ ziarno: ziarnoPogody(s), lok: lokalizacja(miasto), nr: nrDaty(new Date(y, mm - 1, dd)), godz: "20:45", klubId: "pzpn-narodowy", poziom: 1 });
      return `${miasto}, 20:45: ${w.opis} (${Math.round(w.temp)}°C), murawa: ${w.boisko.nazwa}${w.decyzja.tekst ? ` — ${w.decyzja.tekst}` : ""}`;
    } catch { return null; }
  }, [miasto, d]);
}

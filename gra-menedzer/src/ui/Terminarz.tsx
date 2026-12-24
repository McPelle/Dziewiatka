import React, { useEffect, useRef } from "react";
import { ScrollView } from "react-native";
import { mojaLiga } from "../engine/sezon";
import type { StanGry } from "../engine/types";
import { K, st } from "./styl";
import { M } from "./motyw";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { ostatniMecz, Relacja } from "./mecz/Relacja";
import { KartaMeczu, type MeczKarty } from "./mecz/KartaMeczu";
import { TerminarzLigi } from "./mecz/TerminarzLigi";
import { PanelPrzelozen } from "./mecz/PanelPrzelozen"; // P95
import { ListaTwoichMeczow, pozycjeTerminarza } from "./mecz/ListaTwoichMeczow";

/** Relacja z ostatniego meczu + terminarz sezonu. */
import { dataKolejki, kalendarzSzczebla } from "../engine/kalendarz";
import { NaglowekZakladki, rodzajWyniku } from "./ds/ekrany";
import { KolumnyUkladu } from "./ds/uklad";
import { sezonTxt } from "./format";


export function Terminarz({ s }: { s: StanGry }) {
  const liga = mojaLiga(s);
  const ostatni = ostatniMecz(s);
  const [karta, setKarta] = React.useState<MeczKarty | null>(null); // karta meczu: relacja / zapowiedź
  const przew = useRef<any>(null); const yKarty = useRef(0); const yBiez = useRef<number | null>(null);
  useEffect(() => { const t = setTimeout(() => { if (yBiez.current != null && s.kolejka > 3) przew.current?.scrollTo({ y: Math.max(0, yKarty.current + yBiez.current - 160), animated: false }); }, 250); return () => clearTimeout(t); }, [s.kolejka]);
  const poz = s.kluby[s.mojKlub]?.poziom ?? 1; const kal = kalendarzSzczebla(liga.nazwa, poz);
  // mechanizm pogody (engine/pogoda): temperatura meczu — rozegrany / prognoza (≤ 10 dni) / norma klimatyczna (dalej)
  const pozycje = React.useMemo(() => pozycjeTerminarza(s, { terminarz: liga.terminarz, wyniki: liga.wyniki, nazwaLigi: liga.nazwa, biezaca: s.kolejka, fifa: true }), [s.sezon, s.kolejka, s.licznikDni, s.mojKlub, liga.wyniki.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // bilans sezonu z perspektywy klubu (belka ekranu)
  const bil = { w: 0, r: 0, p: 0, bz: 0, bs: 0, m: 0 };
  liga.wyniki.forEach((kol) => { const w = kol?.find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub); if (!w || w.anulowany) return;
    const moje = w.dom === s.mojKlub ? w.gd : w.gg, ich = w.dom === s.mojKlub ? w.gg : w.gd; bil.m++; bil.bz += moje; bil.bs += ich;
    const r = rodzajWyniku(moje, ich); if (r === "W") bil.w++; else if (r === "R") bil.r++; else bil.p++; });

  return (
    <ScrollView ref={przew} style={st.ekran} contentContainerStyle={{ paddingBottom: 30 }}>
      {/* belka ekranu (ds/ekrany): bilans W–R–P, bramki, postęp sezonu */}
      <NaglowekZakladki ikona="📅" nadtytul={`Terminarz · ${nazwaLigi(liga.nazwa)}`} tytul={`Sezon ${sezonTxt(s.sezon)}`}
        podtytul={s.kolejka < liga.terminarz.length ? `Następna: ${s.kolejka + 1}. kolejka · ${dataKolejki(s.sezon, liga.terminarz.length, s.kolejka, kal).tekst}` : "Sezon ligowy zakończony"}
        statystyki={[
          { e: "Mecze", v: `${bil.m}/${liga.terminarz.length}` },
          { e: "W–R–P", v: `${bil.w}–${bil.r}–${bil.p}`, kolor: bil.w > bil.p ? K.zielony : bil.p > bil.w ? K.czerwony : K.tekst },
          { e: "Bramki", v: `${bil.bz}:${bil.bs}` },
          { e: "Zdobyte pkt", v: bil.w * 3 + bil.r, kolor: M.akcent },
        ]} />
      <KolumnyUkladu maks={2}>
      {s.relacjaPuchar && s.relacjaPuchar.sezon === s.sezon && (s.licznikDni ?? 0) - s.relacjaPuchar.licznik <= 4 && <Relacja s={s} w={s.relacjaPuchar.w} tytul={`${/^Zaległy/.test(s.relacjaPuchar.nazwa) ? "📋" : "🏆"} ${s.relacjaPuchar.nazwa}`} />}
      {ostatni && <Relacja s={s} w={ostatni} />}
      {/* „Twoje mecze” — ta sama lista co w zakładce Mecze kariery zawodnika (mecz/ListaTwoichMeczow) */}
      <ListaTwoichMeczow pozycje={pozycje.map((p) => ({ ...p, onPress: p.pauza ? undefined : () => setKarta({ dom: p.dom!.id, gosc: p.gosc!.id, wynik: liga.wyniki[p.r]?.find((w) => w.dom === s.mojKlub || w.gosc === s.mojKlub) ?? null, liga, kolejka: p.r, rozgrywki: nazwaLigi(liga.nazwa), data: dataKolejki(s.sezon, liga.terminarz.length, p.r, kal).tekst }) }))}
        naKarte={(y) => { yKarty.current = y; }} naBiezacy={(y) => { yBiez.current = y; }} podpis="Dotknij meczu: rozegrany — relacja, przyszły — zapowiedź." />
      <TerminarzLigi s={s} otworz={setKarta} />
      <PanelPrzelozen s={s} />
      </KolumnyUkladu>
      <KartaMeczu s={s} mecz={karta} onClose={() => setKarta(null)} />
    </ScrollView>
  );
}

export { ostatniMecz, Relacja } from "./mecz/Relacja";

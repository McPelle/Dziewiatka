// Sesja 6 (2.1.20) — podstawowy ekran taktyki hali i plaży: ten sam komponent wyboru co w piłce 11-osobowej (WyborOpcji),
// inne dane (engine/futsalPlaza/taktykaFP). Asystent AUTO albo wybór ręczny — wybór czyta symulacja ligi hali i plaży.
import { Text } from "react-native";
import type { StanGry } from "../../engine/types";
import { autoTaktykaFP, efektTaktykiFP, najblizszyRywalFP, OPIS_SYSTEMU, przepisyTaktykiFP, SYSTEMY_FP, taktykaFP, ustawTaktykeFP, type DyscFP, type LotnyFP, type NastawienieFP, type PressingFP } from "../../engine/futsalPlaza/taktykaFP";
import { PROTOKOL } from "../../engine/futsalPlaza/przepisyMeczu";
import { Sekcja } from "../komponenty";
import { st } from "../styl";
import { Wybor, type Opcja } from "./WyborOpcji";

const NAST: Opcja<NastawienieFP>[] = [["obronne", "Obronne"], ["zrownowazone", "Zrównoważone"], ["ofensywne", "Ofensywne"]];
const PRESS: Opcja<PressingFP>[] = [["niski", "Niski"], ["sredni", "Średni"], ["wysoki", "Wysoki"]];
const LOTNY: Opcja<LotnyFP>[] = [["nie", "Nie"], ["auto", "Gdy przegrywamy pod koniec"], ["czesto", "Często"]];

export function TaktykaHaliPlazy({ s, d, druzyna, odswiez, styl }: { s: StanGry; d: DyscFP; druzyna: string; odswiez: () => void; styl?: object }) {
  const zap = taktykaFP(s, d, druzyna); const nr = najblizszyRywalFP(s, d, druzyna);
  // AUTO: pokazujemy to, co asystent wybierze na najbliższy mecz (te same liczby, które czyta symulacja ligi)
  const t = zap.auto ? { ...zap, ...autoTaktykaFP(d, nr?.roznica ?? 0) } : zap;
  const ust = (z: Parameters<typeof ustawTaktykeFP>[3]) => { ustawTaktykeFP(s, d, druzyna, z); odswiez(); };
  const blok = t.auto ? `Ustawia asystent: przed każdym meczem dobiera nastawienie i pressing do siły rywala${nr ? ` (najbliższy: ${nr.rywal}, ${nr.roznica >= 0 ? "+" : "−"}${Math.abs(Math.round(nr.roznica))} pkt siły)` : ""}.` : undefined;
  return (
    <Sekcja tytul={`Taktyka drużyny · ${druzyna}`} ikona="📋" styl={styl}>
      <Wybor tytul="Kto decyduje przed meczem?" wartosc={t.auto ? "auto" : "recznie"} opcje={[["recznie", "Ręcznie"], ["auto", "Asystent (AUTO)"]]} na={(v) => ust(v === "auto" ? { auto: true } : { ...t, auto: false })} />
      <Wybor tytul="System" wartosc={t.system} opcje={SYSTEMY_FP[d]} na={(v) => ust({ system: v })} blokada={blok} opis={OPIS_SYSTEMU[t.system]} />
      <Wybor tytul="Nastawienie" wartosc={t.nastawienie} opcje={NAST} na={(v) => ust({ nastawienie: v })} blokada={blok && "Ustawia asystent."} opis="Obronne przeciw silniejszym, ofensywne przeciw słabszym." />
      {d === "futsal" ? <Wybor tytul="Pressing" wartosc={t.pressing} opcje={PRESS} na={(v) => ust({ pressing: v })} blokada={blok && "Ustawia asystent."} opis="Wysoki odbiera piłkę pod bramką rywala, ale męczy — zmiany lotne pomagają." /> : null}
      {d === "futsal" ? <Wybor tytul="Lotny bramkarz (gra 5 na 4)" wartosc={t.lotny} opcje={LOTNY} na={(v) => ust({ lotny: v })} blokada={blok && "Ustawia asystent."} opis="Bramkarz wychodzi w pole jako piąty — w 5 na 4 drużyny częściej tracą gola (6,5% akcji), niż strzelają (4,2%) — FIFA, MŚ 2024." /> : null}
      {!t.auto ? (() => { const e = efektTaktykiFP(t, d, nr?.roznica ?? 0); return <Text style={[st.maly, { marginTop: 8 }]}>Wobec wyboru asystenta{nr ? ` na najbliższy mecz (rywal: ${nr.rywal})` : ""}: {e === 0 ? "bez różnicy" : `${e > 0 ? "+" : ""}${String(e).replace("-", "−").replace(".", ",")} pkt siły w meczu`} (model gry).</Text>; })() : null}
      <Text style={[st.maly, { marginTop: 8 }]}>{przepisyTaktykiFP(d, PROTOKOL[d])}</Text>
    </Sekcja>
  );
}

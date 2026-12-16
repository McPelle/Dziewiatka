// Rozmowa zawodnika z trenerem w 3D (łatka 1.15) — wspólna dla kariery zawodnika (Szatnia: prośba o minuty, pozycję,
// rolę…) i kariery menedżera (prośba zawodnika w profilu). Scena three/Rozmowa3D (gabinet / pokój klubowy / kanciapa wg
// szczebla) z żywymi postaciami: linie z generatora rozmów czyta głos gry kolejno (trener / zawodnik), a sygnał mowy porusza
// usta, wzrok i gesty mówiącego; mimika zawodnika z decyzji (zgoda / obietnica / odmowa). Bez WebGL (aplikacja Android/iOS,
// wyłączone 3D) — nic nie rysuje: rozmowa zostaje tekstem (RozmowaWidok).
import { useEffect, useRef, useState } from "react";
import { Platform, View } from "react-native";
import type { StanGry } from "../../engine/types";
import type { LiniaRozmowy } from "../../engine/generatorRozmow";
import { dnaTreneraKlubu } from "../../engine/generatorAkcji/trenerAI";
import { grafika3D } from "../leniwe/grafika";
import { Rozmowa3DLeniwa } from "../leniwe/trojwymiar";
import { mow, zamilknij } from "../three/glos";

const MINA: Record<string, string> = { zgoda: "radosc", obietnica: "skupienie", odmowa: "porazka" };

export function Rozmowa3DScena({ s, zid, linie, decyzja, trenerNazwa }: { s: StanGry; zid: string; linie: LiniaRozmowy[]; decyzja?: string; trenerNazwa?: string }) {
  const z = s.zawodnicy[zid];
  const klub = z?.klubId ? s.kluby[z.klubId] : undefined;
  const [mowi, setMowi] = useState<"trener" | "zawodnik" | null>(null);
  const klucz = linie.map((l) => l.tekst).join("|");
  const bieg = useRef(0);
  useEffect(() => {
    const nr = ++bieg.current;
    const mowione = linie.filter((l) => l.kto === "trener" || l.kto === "zawodnik");
    let i = 0, t: ReturnType<typeof setTimeout> | undefined;
    const dalej = () => {
      if (nr !== bieg.current) return;
      const l = mowione[i++]; if (!l) { setMowi(null); return; }
      const kto = l.kto as "trener" | "zawodnik";
      setMowi(kto);
      mow(l.tekst, kto, kto === "zawodnik" && z ? { kto: `${z.imie} ${z.nazwisko}`, dna: z.dna, wiek: z.wiek } : { kto: trenerNazwa });
      // tempo czytania tekstu (także przy wyłączonym głosie — usta i tak mówią w tempie tekstu)
      t = setTimeout(dalej, Math.min(9000, 900 + l.tekst.length * 55));
    };
    dalej();
    return () => { bieg.current++; if (t) clearTimeout(t); zamilknij(); };
  }, [klucz]);
  if (Platform.OS !== "web" || !grafika3D() || !z || !klub) return null;
  const emocja = decyzja === "zgoda" ? 0.6 : decyzja === "odmowa" ? -0.5 : 0;
  return (
    <View style={{ marginTop: 8, marginBottom: 6 }}>
      <Rozmowa3DLeniwa klub={klub} z={z} emocja={emocja} mowi={mowi} trofea={0} trenerDna={dnaTreneraKlubu(s, klub.id)} mina={decyzja ? MINA[decyzja] : undefined} />
    </View>
  );
}

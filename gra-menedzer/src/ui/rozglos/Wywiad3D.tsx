// Wywiad po meczu w 3D (łatka 1.15) — wspólny dla kariery zawodnika (zakładka Media) i profilu zawodnika u menedżera.
// Ta sama scena co konferencja trenera (three/Konferencja3D, scenografia wg szczebla, żywe postacie: usta w rytm głosu,
// kontakt wzrokowy, gesty), tylko przy stole siedzi zawodnik w stroju klubu, a pytanie zadaje reporter redakcji z wywiadu.
// Głos: pytanie czyta „dziennikarz”, odpowiedź — „zawodnik” (ui/three/glos → sygnalMowy → usta postaci). Gdy 3D niedostępne
// (aplikacja Android/iOS bez WebGL, wyłączone 3D) — nic nie rysuje; wywiad działa tekstem w panelu.
import { useEffect, useMemo } from "react";
import { Platform, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import type { WywiadR } from "../../engine/rozglos/typy";
import { dziennikarzeKlubu } from "../../engine/generatorRozmow/konferencja";
import { grafika3D } from "../leniwe/grafika";
import { Konferencja3DLeniwa } from "../leniwe/trojwymiar";
import { glosWlaczony, mow } from "../three/glos";
import { CZCIONKA } from "../styl";

export function Wywiad3D({ s, zid, wywiad, odpowiedz }: { s: StanGry; zid: string; wywiad: Pick<WywiadR, "id" | "pytanie" | "reporter" | "redakcja" | "rez">; /** tekst wybranej odpowiedzi (zawodnik mówi) */ odpowiedz?: string }) {
  const z = s.zawodnicy[zid];
  const klub = z?.klubId ? s.kluby[z.klubId] : undefined;
  const pula = useMemo(() => { try { return dziennikarzeKlubu(s).map((d) => ({ klucz: d.klucz, imie: d.imie, nazwisko: d.nazwisko, dna: d.dna, plec: d.plec })); } catch { return []; } }, [s.mojKlub, s.sezon]);
  useEffect(() => { if (glosWlaczony()) mow(wywiad.pytanie, "dziennikarz", { przerwij: true, kto: wywiad.reporter }); }, [wywiad.id]);
  useEffect(() => { if (odpowiedz && z) mow(odpowiedz, "zawodnik", { przerwij: true, kto: `${z.imie} ${z.nazwisko}`, dna: z.dna, wiek: z.wiek }); }, [odpowiedz]);
  if (Platform.OS !== "web" || !grafika3D() || !z || !klub) return null;
  const nr = [...wywiad.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  return (
    <View style={{ marginBottom: 10 }}>
      <Konferencja3DLeniwa klub={klub} sponsorzy={[]} typ="po" nastroj={wywiad.rez === "W" ? 1 : wywiad.rez === "P" ? -1 : 0} nrPytania={nr} nrOdpowiedzi={odpowiedz ? nr + 1 : 0}
        poziom={klub.poziom} dziennikarze={pula} pytajacy={wywiad.reporter} zawodnik={z} />
      <View style={{ position: "absolute", left: 8, bottom: 8, backgroundColor: "rgba(0,0,0,0.65)", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 }}>
        <Text style={{ color: "#fff", fontSize: 10.5, fontWeight: "800", fontFamily: CZCIONKA }}>🎤 {wywiad.redakcja}</Text>
      </View>
    </View>
  );
}

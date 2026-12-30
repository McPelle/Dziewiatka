// Historia osób świata gry → wspólny generator starzenia (2.0.0). Jeden mechanizm dla kariery menedżera i kariery zawodnika:
// stres trenera gracza (zwolnienia, serie porażek), ślady urazów zawodników (złamany nos, blizny) i wygląd z edytora.
// Stan trwały leży w StanGry (trenerStres, Zawodnik.slady, Zawodnik.wyglad); rejestry DNA w generatorStarzenia/historia.ts
// i engine/wygladOsoby.ts zasilają portrety i modele 3D, które znają tylko DNA.
import type { StanGry, Zawodnik } from "./types";
import { sladPoUrazie, ustawHistorieOsoby } from "./generatorStarzenia/historia";
import { zarejestrujWygladySwiata } from "./wygladOsoby";
import { maskaPoUrazie } from "./generatorUbioru/maska";
import { zarejestrujOsobySprzetu } from "./generatorKorkow"; // 2.1.14

export function dodajStresTrenera(s: StanGry, ile: number): void {
  s.trenerStres = Math.min(1, Math.round(((s.trenerStres ?? 0) + ile) * 1000) / 1000);
  ustawHistorieOsoby(s.trenerDna, { stres: s.trenerStres });
}

/** Uraz zawodnika: deterministycznie (DNA + dzień) czasem zostawia trwały ślad na twarzy. */
export function sladUrazu(s: StanGry, z: Zawodnik, typ: string, dzien: number): void {
  if (z.dna == null) return;
  const nowy = sladPoUrazie(z.dna, typ, dzien, s.sezon, z.slady);
  if (!nowy) return;
  z.slady = { ...(z.slady ?? {}), ...nowy };
  if (nowy.nos != null) z.maskaDo = maskaPoUrazie(dzien); // 2.2.0: złamany nos — powrót na boisko w masce ochronnej
  ustawHistorieOsoby(z.dna, { slady: z.slady });
}

/** Po wczytaniu gry / starcie kariery: rejestry wyglądu i historii z zapisu (koszt: jedno przejście po zawodnikach). */
export function zarejestrujHistorieSwiata(s: StanGry): void {
  zarejestrujWygladySwiata(s);
  zarejestrujOsobySprzetu(s as never); // 2.1.14: DNA → osoba (marka umowy na buty na portrecie: logo opaski na włosy)
  if (s.trenerStres) ustawHistorieOsoby(s.trenerDna, { stres: s.trenerStres });
  for (const z of Object.values(s.zawodnicy ?? {})) if (z?.slady && z.dna != null) ustawHistorieOsoby(z.dna, { slady: z.slady });
}

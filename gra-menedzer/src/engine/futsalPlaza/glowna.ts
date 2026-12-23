// H37 (sesja 3) — kariera dwutorowa i stałe przejście do futsalu (albo na plażę), ten sam kod w 4 karierach.
// Źródło: uchwała Zarządu PZPN nr VII/104 z 30.07.2024 (łączenie gry w piłkę nożną i futsal): art. 2 — klubem macierzystym jest klub, w którym
// zawodnik jest uprawniony; łączenie dyscyplin dopiero po uprawnieniu w klubie macierzystym; art. 5 — w klubie drugiej dyscypliny bez kontraktu
// zawodowego. Zawodnik bez klubu piłki 11-osobowej, który wybiera futsal jako dyscyplinę główną, jest uprawniony w klubie futsalu (ten klub
// staje się klubem macierzystym) — zgoda innego klubu nie jest potrzebna, kontrakt zawodowy w futsalu jest możliwy (zakaz z art. 5 dotyczy
// klubu drugiej dyscypliny). Podpisanie umowy z klubem 11-osobowym przywraca układ „piłka — dyscyplina główna”.
// MODEL GRY (README): decyzja AI (wolny zawodnik ≥ 27 lat z oceną halową ≥ 60 — szansa), wynagrodzenie zawodowe w futsalu = 3 × zwrot
// kosztów; zawodnik z kontraktem w piłce 11-osobowej nie może przejść, dopóki go nie rozwiąże (najpierw wolny zawodnik).
import type { StanGry, Zawodnik } from "../types";
import { dzienB, logB, osobaB, pelne, decydujeGracz } from "../smaczkiB/stan";
import { losFP, osobaFP } from "./stan";
import { NAZWA_DYSC } from "./zgoda";
import type { Dyscyplina, OsobaFP } from "./typy";

export const GLOWNA = { mnoznikKontraktu: 3, aiWiekMin: 27, aiOcenaMin: 60, aiSzansa: 0.25 };
export const glowna = (o: OsobaFP | undefined): Dyscyplina | undefined => (o as (OsobaFP & { glowna?: { dysc: Dyscyplina } }) | undefined)?.glowna?.dysc;

/** Zawodnik (gracz lub AI) wybiera dyscyplinę główną: futsal albo piłka plażowa. */
export function przejdzDoDyscypliny(s: StanGry, zid: string, dysc: Dyscyplina): string {
  const z = s.zawodnicy[zid]; if (!z) return "Brak zawodnika.";
  if (z.klubId && s.kluby[z.klubId]) return "Masz klub piłki 11-osobowej — najpierw rozwiąż umowę (przejście na stałe tylko jako wolny zawodnik).";
  const o = osobaFP(s, zid) as OsobaFP & { glowna?: { dysc: Dyscyplina; od: number } };
  if (o.glowna?.dysc === dysc) return `${NAZWA_DYSC[dysc]} jest już Twoją dyscypliną główną.`;
  o.glowna = { dysc, od: dzienB(s) };
  const u = o.udzial[dysc]; if (u) u.zwrot = Math.round(u.zwrot * GLOWNA.mnoznikKontraktu);
  logB(s, osobaB(s, zid), 31, dysc === "futsal" ? "🏟" : "🏖", `${pelne(z)} wybiera ${dysc === "futsal" ? "futsal" : "piłkę plażową"} jako dyscyplinę główną — klub ${u ? `„${u.druzyna}” staje się klubem macierzystym` : "futsalowy stanie się klubem macierzystym"}${u ? `, kontrakt ${u.zwrot} zł za mecz` : ""}.`, 3);
  return `${NAZWA_DYSC[dysc]} — dyscyplina główna. Grasz bez zgody klubu piłki 11-osobowej.`;
}
/** Dzień: AI-wolny zawodnik może przejść do futsalu; podpisanie umowy w piłce 11-osobowej kończy „dyscyplinę główną”. */
export function glownaDnia(s: StanGry, z: Zawodnik, o: OsobaFP, ocenaHalowa: number): void {
  const x = o as OsobaFP & { glowna?: { dysc: Dyscyplina; od: number } };
  if (x.glowna && z.klubId && s.kluby[z.klubId]) {
    logB(s, osobaB(s, z.id), 31, "⚽", `${pelne(z)} wraca do piłki 11-osobowej jako dyscypliny głównej — ${x.glowna.dysc === "futsal" ? "futsal" : "plaża"} znów tylko za zgodą klubu macierzystego.`, 2);
    const u = o.udzial[x.glowna.dysc]; if (u) u.zwrot = Math.round(u.zwrot / GLOWNA.mnoznikKontraktu); delete x.glowna; return;
  }
  if (x.glowna || z.klubId || decydujeGracz(s, z.id) || z.wiek < GLOWNA.aiWiekMin || ocenaHalowa < GLOWNA.aiOcenaMin || !o.udzial.futsal) return;
  if (losFP(s, "glownaFP", z.id, Math.floor(dzienB(s) / 30)).szansa(GLOWNA.aiSzansa / 6)) przejdzDoDyscypliny(s, z.id, "futsal");
}

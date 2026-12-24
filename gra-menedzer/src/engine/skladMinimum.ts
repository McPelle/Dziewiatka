// B2 (IFAB Przepisy Gry, Przepis 3): drużyna rozpoczyna mecz w co najwyżej 11, a w co najmniej 7 zawodników — jeden z nich
// w bramce. Dopełnienie składu Twojego zespołu przy braku ludzi (przygotujKolejke, ostatnia kontrola pzpnPrzedKolejka).
import { dostepny, przydzielSloty } from "./mecz";
import { powodNieuprawnienia } from "./extranet";
import { blokadaPowolania } from "./przepisyKadrowe/przyjeciaAkademii";
import { blokadaZgloszenia } from "./kadryLimity";
import { powolajZZespolu, zespolyKlubu } from "./rezerwy";
import { imieINazwisko } from "./odmiana";
import { wiadomoscP } from "./poprawkiGracza/stan";
import type { StanGry, Zawodnik } from "./types";

/** Junior z akademii powołany tylko na najbliższy mecz (przegląd kodu 2.1.22: bez trwałej promocji). Zwraca true, gdy powołany. */
function powolajJunioraNaMecz(s: StanGry, z: Zawodnik): boolean {
  if (blokadaZgloszenia(s, s.mojKlub, z) || blokadaPowolania(s, z.id)) return false;
  const lista = s.powolaniKlubowi ?? []; if (!lista.includes(z.id)) s.powolaniKlubowi = [...lista, z.id];
  return true;
}
/** IFAB Przepis 3 (B2): mecz nie może się rozpocząć, gdy drużyna ma mniej niż 7 zawodników. */
export const MIN_ZAWODNIKOW_NA_MECZ = 7;
/** Skład Twojego zespołu z mniej niż 11 zawodnikami (kontuzje, kartki, nieobecności): asystent dopełnia jedenastkę —
 *  najpierw dostępni z kadry pierwszego zespołu, potem juniorzy z akademii (16+, powołanie na mecz), na końcu
 *  zawodnicy innych zespołów klubu (rezerwy, PZPN IX/140 §4 — powołanie na mecz). Bez bramkarza pierwszeństwo ma bramkarz.
 *  Gdy w składzie i tak nie ma bramkarza, zawodnik z pola zostaje wyznaczony do bramki (koszulka bramkarza, Przepis 3).
 *  Ten sam kod dla kariery menedżera i zawodnika (AUTO i skład ręczny), meczu symulowanego i na żywo. */
export function dopelnijSklad(s: StanGry): void {
  const t = s.taktyka; const mk = s.kluby[s.mojKlub]; if (!mk || t.sklad.length >= 11) return;
  const przed = t.sklad.length; const dodani: string[] = [];
  const brak = () => 11 - t.sklad.length;
  const maBR = () => t.sklad.some((id) => s.zawodnicy[id]?.poz === "BR");
  const wolny = (z: Zawodnik | undefined): z is Zawodnik => !!z && !t.sklad.includes(z.id);
  const uprawniony = (z: Zawodnik) => dostepny(s, z) && !powodNieuprawnienia(s, z); // kontuzje, kartki, nieobecności, Extranet
  // bez bramkarza — bramkarz przodem; z bramkarzem — drugi bramkarz dopiero na końcu (w polu); dalej najlepsi
  const bierz = (lista: Zawodnik[], dodaj: (z: Zawodnik) => boolean) => {
    const pula = [...lista];
    while (brak() > 0 && pula.length) {
      const br = maBR() ? -1 : 1;
      pula.sort((a, b) => br * ((b.poz === "BR" ? 1 : 0) - (a.poz === "BR" ? 1 : 0)) || b.umiej - a.umiej);
      const z = pula.shift()!;
      if (dodaj(z)) { t.sklad.push(z.id); dodani.push(z.id); }
    }
  };
  // 1) pierwszy zespół (także odpoczywający z rotacji — przy braku ludzi nikt nie odpoczywa)
  bierz(mk.zawodnicy.map((id) => s.zawodnicy[id]).filter(wolny).filter(uprawniony), () => true);
  // 2) akademia: juniorzy 16+ powołani na ten mecz (jak powołanie z rezerw — s.powolaniKlubowi, wracają po meczu), bez promocji,
  //    umowy i pensji; blokady jak przy promocji (kadryLimity, przyjęcie do akademii). MODEL: wychowanek z własnej
  //    akademii (16+) jest już zarejestrowany w klubie, więc gra od razu — bez osobnej karty (brak dokładnego źródła PZPN co do wieku)
  if (brak() > 0) bierz((mk.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter(wolny).filter((z) => z.wiek >= 16 && uprawniony(z)), (z) => powolajJunioraNaMecz(s, z));
  // 3) inne zespoły klubu (rezerwy): nie ci, którzy grają w swoim zespole; przepisy powołań (powolajZZespolu)
  if (brak() > 0) {
    const zajeci = new Set(zespolyKlubu(s, s.mojKlub).filter((k) => k.id !== s.mojKlub).flatMap((k) => s.ostatnieSklady?.[k.id] ?? []));
    const kand = zespolyKlubu(s, s.mojKlub).filter((k) => k.id !== s.mojKlub).flatMap((k) => k.zawodnicy).map((id) => s.zawodnicy[id])
      .filter(wolny).filter((z) => !zajeci.has(z.id) && uprawniony(z));
    bierz(kand, (z) => !powolajZZespolu(s, z.id));
  }
  if (!dodani.length) return;
  // sloty formacji od nowa (pierwszy slot — bramka): przy braku bramkarza do bramki trafia zawodnik z pola
  if (t.sklad.length === 11) {
    const przydz = przydzielSloty(s, t.sklad, t.formacja, false);
    if (przydz.every((r) => r.id)) { t.sklad = przydz.map((r) => r.id!); t.reczneSloty = true; } else t.reczneSloty = false;
  } else t.reczneSloty = false;
  const opis = dodani.map((id) => imieINazwisko(s.zawodnicy[id])).join(", ");
  wiadomoscP(s, `🧑‍🏫 Asystent: dostępnych tylko ${przed} zawodników — skład dopełniony do ${t.sklad.length}: ${opis}.`);
}

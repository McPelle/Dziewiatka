// EW1 (2.4.0): zawodnik klubu gracza na tle menu — kapitan w prawdziwym stroju domowym: herb, sponsorzy, naszywki ligi i opaska we wzorze klubu. Zdjęcie robi istniejący silnik obrazów (obraz3d: ta sama
// postać i te same nadruki co w meczu), raz; potem to zwykła grafika zapisana w telefonie. Plik ładowany leniwie, dopiero gdy zapis kariery jest wczytany — menu rysuje się bez niego.
import type { StanGry, Zawodnik } from "../../engine/types";
import { napisNaKoszulce } from "../../engine/napisKoszulki";
import { uriHerbu } from "../Herb";
import { strojMeczu } from "../naszywkiObraz";
import { obrazPostaciSprawdzony, obrazPostaciZPamieci } from "../obraz3d/obrazPostaci";
import type { OpcjePostaci3D } from "../obraz3d/typy";
import { kity, kompletRoli } from "../strojeDane";
import { opcjeKompletu } from "../stroj360/Stroj360";

/** Kto stoi w menu: kapitan, bez niego „dziesiątka”, potem pierwszy z pola; w karierze zawodnika — on sam. */
export function bohaterMenu(s: StanGry): Zawodnik | null {
  const kz = s.karieraZawodnika?.zawodnikId ? s.zawodnicy[s.karieraZawodnika.zawodnikId] : null; if (kz) return kz;
  const kadra = (s.kluby[s.mojKlub]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const pole = kadra.filter((z) => z.poz !== "BR"); return kadra.find((z) => z.id === s.kapitan) ?? pole.find((z) => z.numer === 10) ?? pole[0] ?? kadra[0] ?? null;
}

export function opcjeZawodnikaMenu(s: StanGry, szer: number, wys: number, poza?: OpcjePostaci3D["poza"]): OpcjePostaci3D | null {
  const z = bohaterMenu(s), klub = s.kluby[z?.klubId ?? s.mojKlub] ?? s.kluby[s.mojKlub]; if (!z || !klub) return null;
  const br = z.poz === "BR", k = kity(klub), kit = br ? k.bramkarz[0] : kompletRoli(k, "dom"), sm = strojMeczu(s, null, klub.id, { kit, bezEdycji: true }), kapitan = z.id === s.kapitan;
  const nap = sm.nadruki.nazwiska ? napisNaKoszulce(z, { poziom: klub.poziom, zawszeNapis: true }) : undefined;
  let opaski; try { opaski = kapitan ? sm.opaski(true) : undefined; } catch { opaski = undefined; }
  const komplet = { etykieta: "Domowy", kit, bramkarz: br, numer: z.numer || (br ? 1 : 10), nazwisko: nap, opaski };
  return { stroj: opcjeKompletu({ komplety: [komplet], herb: uriHerbu(klub), sponsorzy: sm.reklamy.naKoszulce, naszywki: sm.projekt, zawodnik: z, poziom: klub.poziom } as Parameters<typeof opcjeKompletu>[0], komplet as Parameters<typeof opcjeKompletu>[1]), zawodnik: z, poziom: klub.poziom, szer, wys, ujecie: "menu", poza };
}
export const zdjecieMenuZPamieci = (o: OpcjePostaci3D): string | null => obrazPostaciZPamieci(o);
export const zdjecieMenu = (o: OpcjePostaci3D, czeka: () => boolean): Promise<string | null> => obrazPostaciSprawdzony(o, { pilne: true, czeka });

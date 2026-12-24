// 2.1.24 [postac] (sesja 5): ubiór z generatora ubioru w NOWEJ scenie meczu (MeczGrany3D, właściciel: sesja 4) — przez haki
// sesji 4 (mecz3d/haki.ts), bez edycji sceny. Zasada gracza: podłączamy gotowe — ta sama ścieżka co stara scena (three/Mecz3D:
// pogodaUbioruMeczu → warunkiUbioru → ubiorZawodnika → opcjeModeluUbioru przed budową, warstwyPoUtworzeniu po budowie): długi
// rękaw, termo, lajkry, skarpety i getry (opuszczone, ochraniacze z opaską/taśmą), buty i korki z umowy i murawy, czapka,
// spodnie i ochraniacze bramkarza, ubiór wg pogody, organizatora (UEFA: skarpety w kolorze getrów) i nawyków osoby.
// Koszt: obliczenia na postać przy tworzeniu (bez pracy co klatkę); warunki i organizator raz na mecz (pamięć WeakMap po meczu).
// Hala i plaża: strój dyscypliny ze sceny wygrywa (plaża boso, podeszwa halowa) — scena scala opcje po haku.
// Hak nie woła rnd() silnika (generator ubioru jest deterministyczny z id osoby i klucza meczu); błąd nie zatrzymuje meczu.
import { zarejestrujHakOpcjiPostaci, zarejestrujHakPostaci, type KontekstPostaci, type OpcjePostaci } from "./haki";
import { ubiorZawodnika, type Ubior, type WarunkiUbioru } from "../../engine/generatorUbioru";
import { organizatorUbioru, warunkiUbioru, strojUbioru, opcjeModeluUbioru, warstwyPoUtworzeniu } from "../ubior3d";
import { pogodaUbioruMeczu } from "../three/pogodaSwiatlo/plan";
import { producentKlubu } from "../../engine/generatorReklamStroju/sponsorzyKlubu";
import { rozgrywkiMeczu } from "../../engine/generatorNaszywek/rozgrywki";

type Mecz = KontekstPostaci["m"];
interface PamiecMeczu { warunki?: WarunkiUbioru; producent: [string | undefined, string | undefined]; ubiory: Map<string, Ubior> }
const pamiec = new WeakMap<object, PamiecMeczu>();

const klubyMeczu = (m: Mecz): [string, string] => [m.dom.klubId, m.gosc.klubId];

function pamiecMeczu(k: KontekstPostaci): PamiecMeczu {
  let p = pamiec.get(k.m);
  if (!p) {
    const [d, g] = klubyMeczu(k.m);
    p = { producent: [producentKlubu(k.s, k.s.kluby[d]), producentKlubu(k.s, k.s.kluby[g])], ubiory: new Map() };
    pamiec.set(k.m, p);
  }
  return p;
}

/** Warunki ubioru meczu (raz na mecz): pogoda z planu pogody stadionu gospodarza (jak stara scena), organizator z rozgrywek meczu. */
function warunkiMeczu(k: KontekstPostaci, p: PamiecMeczu): WarunkiUbioru {
  if (p.warunki) return p.warunki;
  const [d, g] = klubyMeczu(k.m), kd = k.s.kluby[d];
  const opad = k.pogoda === "deszcz" ? "deszcz" : k.pogoda === "snieg" ? "snieg" : null;
  let pog: ReturnType<typeof pogodaUbioruMeczu> | undefined;
  try { if (kd && k.data) pog = pogodaUbioruMeczu(k.s, kd, k.data, k.godz, k.pogoda as never); } catch { pog = undefined; }
  let roz: Parameters<typeof organizatorUbioru>[0];
  try { roz = rozgrywkiMeczu(k.s, k.m as never, d); } catch { roz = undefined; } // te same rozgrywki co naszywki meczu (strojMeczu → naszywkaMeczu)
  const mies = (k.data ?? new Date()).getMonth() + 1, zimno = k.pogoda === "snieg" || [11, 12, 1, 2, 3].includes(mies), chlodno = [10, 4].includes(mies) || k.pogoda === "deszcz";
  p.warunki = warunkiUbioru(pog, organizatorUbioru(roz), `${d}-${g}`, { temp: zimno ? 2 : chlodno ? 8 : 16, opad });
  return p.warunki;
}

/** Ubiór zawodnika w tym meczu (ten sam obiekt dla opcji przed budową i warstw po budowie). */
export function ubiorPostaciMeczu(k: KontekstPostaci): Ubior | undefined {
  const p = pamiecMeczu(k);
  const juz = p.ubiory.get(k.id); if (juz) return juz;
  const z = k.zawodnik ?? k.s.zawodnicy[k.id];
  const ub = ubiorZawodnika({ id: k.id, wiek: z?.wiek, dna: z?.dna, wzrost: z?.wzrost, imie: z?.imie, nazwisko: z?.nazwisko, numer: z?.numer, kraj: z?.kraj },
    warunkiMeczu(k, p), strojUbioru({ baza: k.kit.baza, dodatek: k.kit.dodatek, wzor: k.kit.wzor, spodenki: k.kit.spodenki, getry: k.kit.getry }, p.producent[k.sd]),
    k.bramkarz ? "bramkarz" : "pole");
  p.ubiory.set(k.id, ub);
  return ub;
}

/** Opcje modelu z ubioru — przed stworzPostac (długi rękaw, termo, lajkry, skarpety, buty, korki). Plaża boso — bez butów i getrów
 *  (scena i tak nadpisuje strojem dyscypliny); nazwisko na koszulce wg zasad rozgrywek (opcjeModeluUbioru: nadruki). */
export function opcjePostaciMeczu(k: KontekstPostaci): OpcjePostaci | undefined {
  const ub = ubiorPostaciMeczu(k); if (!ub) return undefined;
  const o = opcjeModeluUbioru(ub) as OpcjePostaci & { nazwisko?: string };
  // rozgrywki bez nazwisk na koszulkach (ub.nadruki.nazwiska = false): pusty napis — scena bierze kartotekę tylko przy braku wartości (??)
  if (ub.nadruki && !ub.nadruki.nazwiska) o.nazwisko = ""; else delete o.nazwisko;
  return o;
}

let zarejestrowane = false;
/** Rejestracja haków (raz). Wołane przy imporcie modułu. */
export function zarejestrujUbiorPostaci(): void {
  if (zarejestrowane) return; zarejestrowane = true;
  zarejestrujHakOpcjiPostaci((k) => opcjePostaciMeczu(k));
  zarejestrujHakPostaci((p, k) => { const ub = ubiorPostaciMeczu(k); if (ub) warstwyPoUtworzeniu(p.rig, ub); });
}
zarejestrujUbiorPostaci();

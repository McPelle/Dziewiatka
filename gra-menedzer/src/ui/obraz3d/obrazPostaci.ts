// Obrazy 3D — strój na zawodniku jako zwykła grafika (bez three.js w tym pliku: scena w leniwym kawałku postac.ts).
// Pierwsze wejście: placeholder (rysunek stroju), w bezczynności jeden render na wspólnym rendererze offscreen, obraz do RAM
// i IndexedDB. Każde następne (także po ponownym uruchomieniu gry) — gotowy obraz bez WebGL. Klucz: wersja renderera +
// odcisk kodu nadruków (agent strojów) + strój, naszywki, rozgrywki, reklamy, wygląd osoby (DNA, wizerunek) + rozmiar w px.
import type * as Postac from "./postac";
import { Czekajacy, KolejkaBezczynnosci, haszKlucza } from "./kolejka";
import { obrazSprawdzony, obrazWidoczny, PamiecObrazow, zapomnijSprawdzenie } from "./pamiec";
import type { OpcjePostaci3D } from "./typy";
import { wizerunekPoDna } from "../wizerunek/rejestr";
import { zarejestrujDiag } from "./diag";
import { odciskZnany, ustalOdcisk } from "./wersja";

export const WERSJA_OBRAZU_POSTACI = 4; // 4: układ przodu (ukladPiersi); 3: ubiór z generatora (nawyk z DNA + pogoda), kołnierz przy szyi, luźne ręce; 2: nogi z kompletu meczowego (buty, getry, taśma), kodowanie poza rendererem
const pamiec = new PamiecObrazow("postacie", { ramKB: 10 * 1024, idbWpisy: 160 });
const kolejka = new KolejkaBezczynnosci("postać");
let modul: Promise<typeof Postac> | null = null;
const zaladuj = () => (modul ??= import("./postac").catch((e) => { modul = null; throw e; }));
const wToku = new Map<string, Promise<string | null>>(), czekajacy = new Czekajacy(); let pominiete = 0;
const czasy: Record<string, number>[] = [];
zarejestrujDiag("postacie", () => ({ kolejka: kolejka.dlugosc, pominiete, czasy: czasy.slice(-8) }));


/** Klucz obrazu (tylko to, co widać). */
export function kluczPostaci(o: OpcjePostaci3D): string {
  const z = o.zawodnik;
  const os = z ? [z.id, z.dna, z.wiek, z.wzrost, z.waga, z.kraj, JSON.stringify(z.twarz ?? ""), wizerunekPoDna(z.dna)?.klucz ?? ""] : null;
  return `p${WERSJA_OBRAZU_POSTACI}-${odciskZnany()}-` + haszKlucza(JSON.stringify([o.stroj, os, o.poziom ?? 0, o.osoba ?? "", o.pogoda ?? "lato", o.kat ?? null, o.szer, o.wys, ...(o.ujecie ? [o.ujecie, o.poza ?? ""] : [])]));
}

let odrzucone = 0;
zarejestrujDiag("postacieOdrzucone", () => ({ odrzucone }));

/** Gotowy, sprawdzony obraz z RAM (synchronicznie). */
export function obrazPostaciZPamieci(o: OpcjePostaci3D): string | null {
  if (!odciskZnany()) return null;
  const u = pamiec.zRam(kluczPostaci(o));
  return u && obrazSprawdzony(u) ? u : null;
}

/** Gotowy obraz o znanym kluczu (np. zapamiętany przy poprzednim uruchomieniu gry), bez liczenia nowego; null — już go nie ma. */
export async function obrazPostaciPoKluczu(k: string): Promise<string | null> { const u = await pamiec.czytaj(k); return u && (await obrazWidoczny(u)) ? u : null; }

/** Usuwa obraz z pamięci (RAM + IndexedDB) — następne obrazPostaci wyrenderuje go od nowa. */
export function odrzucObrazPostaci(o: OpcjePostaci3D, u?: string | null) {
  odrzucone++; if (u) zapomnijSprawdzenie(u);
  pamiec.usun(kluczPostaci(o));
}

/** Obraz postaci sprawdzony (dekoduje się, nie jest pusty): zły obraz z pamięci → usunięty i wyrenderowany jeszcze raz;
 *  druga porażka → null (UI pokazuje rysunek 2D stroju zamiast pustego miejsca). */
export async function obrazPostaciSprawdzony(o: OpcjePostaci3D, opc: ZlecenieObrazu = {}): Promise<string | null> {
  for (let proba = 0; proba < 2; proba++) {
    const u = await obrazPostaci(o, opc);
    if (!u) return null;
    if (await obrazWidoczny(u)) return u;
    odrzucObrazPostaci(o, u);
  }
  return null;
}

/** `pilne` — ktoś na obraz patrzy; `czeka` — czy jeszcze na niego czeka (ekran otwarty): gdy nie czeka już nikt, praca z kolejki nie rusza (2.3.0). */
export interface ZlecenieObrazu { pilne?: boolean; czeka?: () => boolean }
/** Obraz postaci w stroju (adres blob:) albo null (brak WebGL / błąd / ekran zamknięty — UI zostaje przy rysunku). */
export function obrazPostaci(o: OpcjePostaci3D, opc: ZlecenieObrazu = {}): Promise<string | null> {
  const k0 = kluczPostaci(o); czekajacy.dodaj(k0, opc.czeka);
  const w = wToku.get(k0); if (w) return w;
  const pr = (async () => {
    if (odciskZnany()) { const z = await pamiec.czytaj(k0); if (z) return z; }
    return kolejka.dodaj(async () => {
      if (!czekajacy.potrzebny(k0)) { pominiete++; return null; }
      const m = await zaladuj(); ustalOdcisk(m.odciskProjektu());
      const k = kluczPostaci(o); // po wczytaniu kawałka odcisk mógł się zmienić (nowe nadruki)
      const z = await pamiec.czytaj(k); if (z) return z;
      // pusta klatka / utracony kontekst: jedna ponowna próba na świeżym kontekście (renderer budowany od nowa)
      const wynik = (await m.renderujPostac(o)) ?? (await m.renderujPostac(o));
      if (!wynik) return null;
      czasy.push(wynik.czasy); if (czasy.length > 20) czasy.shift();
      return pamiec.zapisz(k, wynik.blob);
    }, { pilne: opc.pilne });
  })().catch(() => null).finally(() => { wToku.delete(k0); czekajacy.koniec(k0); });
  wToku.set(k0, pr);
  return pr;
}

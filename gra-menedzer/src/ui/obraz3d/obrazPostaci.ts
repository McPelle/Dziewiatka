// Obrazy 3D — strój na zawodniku jako zwykła grafika (bez three.js w tym pliku: scena w leniwym kawałku postac.ts).
// Pierwsze wejście: placeholder (rysunek stroju), w bezczynności jeden render na wspólnym rendererze offscreen, obraz do RAM
// i IndexedDB. Każde następne (także po ponownym uruchomieniu gry) — gotowy obraz bez WebGL. Klucz: wersja renderera +
// odcisk kodu nadruków (agent strojów) + strój, naszywki, rozgrywki, reklamy, wygląd osoby (DNA, wizerunek) + rozmiar w px.
import type * as Postac from "./postac";
import { KolejkaBezczynnosci, haszKlucza } from "./kolejka";
import { PamiecObrazow } from "./pamiec";
import type { OpcjePostaci3D } from "./typy";
import { wizerunekPoDna } from "../wizerunek/rejestr";
import { zarejestrujDiag } from "./diag";

export const WERSJA_OBRAZU_POSTACI = 1;
const pamiec = new PamiecObrazow("postacie", { ramKB: 10 * 1024, idbWpisy: 160 });
const kolejka = new KolejkaBezczynnosci();
let modul: Promise<typeof Postac> | null = null;
const zaladuj = () => (modul ??= import("./postac").catch((e) => { modul = null; throw e; }));
const wToku = new Map<string, Promise<string | null>>();
const czasy: Record<string, number>[] = [];
zarejestrujDiag("postacie", () => ({ kolejka: kolejka.dlugosc, czasy: czasy.slice(-8) }));

// odcisk kodu nadruków: znany po wczytaniu kawałka 3D; do tego czasu ostatni zapamiętany (klucze z IndexedDB trafiają od razu)
const LS = "dz_obraz3d_odcisk";
let odcisk = (() => { try { return localStorage.getItem(LS) ?? ""; } catch { return ""; } })();
function ustalOdcisk(m: typeof Postac) { const o = m.odciskProjektu(); if (o !== odcisk) { odcisk = o; try { localStorage.setItem(LS, o); } catch { /* */ } } }

/** Klucz obrazu (tylko to, co widać). */
export function kluczPostaci(o: OpcjePostaci3D): string {
  const z = o.zawodnik;
  const os = z ? [z.id, z.dna, z.wiek, z.wzrost, z.waga, z.kraj, JSON.stringify(z.twarz ?? ""), wizerunekPoDna(z.dna)?.klucz ?? ""] : null;
  return `p${WERSJA_OBRAZU_POSTACI}-${odcisk}-` + haszKlucza(JSON.stringify([o.stroj, os, o.poziom ?? 0, o.osoba ?? "", o.pogoda ?? "lato", o.kat ?? null, o.szer, o.wys]));
}

/** Gotowy obraz z RAM (synchronicznie). */
export function obrazPostaciZPamieci(o: OpcjePostaci3D): string | null { return odcisk ? pamiec.zRam(kluczPostaci(o)) : null; }

/** Obraz postaci w stroju (adres blob:) albo null (brak WebGL / błąd — UI zostaje przy rysunku). `pilne` — ktoś na niego patrzy. */
export function obrazPostaci(o: OpcjePostaci3D, opc: { pilne?: boolean } = {}): Promise<string | null> {
  const k0 = kluczPostaci(o);
  const w = wToku.get(k0); if (w) return w;
  const pr = (async () => {
    if (odcisk) { const z = await pamiec.czytaj(k0); if (z) return z; }
    return kolejka.dodaj(async () => {
      const m = await zaladuj(); ustalOdcisk(m);
      const k = kluczPostaci(o); // po wczytaniu kawałka odcisk mógł się zmienić (nowe nadruki)
      const z = await pamiec.czytaj(k); if (z) return z;
      const wynik = await m.renderujPostac(o);
      if (!wynik) return null;
      czasy.push(wynik.czasy); if (czasy.length > 20) czasy.shift();
      return pamiec.zapisz(k, wynik.blob);
    }, { pilne: opc.pilne });
  })().catch(() => null).finally(() => wToku.delete(k0));
  wToku.set(k0, pr);
  return pr;
}

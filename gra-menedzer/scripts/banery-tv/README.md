# Banery TV (`scripts/banery-tv/`)

Bandy reklamowe i tablica wyników widoczne w transmisji meczu 3D — wg szczebla, obiektu i rozgrywek.

* Logika: `src/engine/reklamyStadionu/bandyTV.ts` — `planBandTV(s, klub, mecz)`: rodzaj (LED / drukowane / banery na barierce),
  rotacja LED (≤ 8 plansz), treść wyłącznie z aktywnych umów klubu (`planReklamStadionu` + `umowyKlubu`), brak sponsora →
  plansze klubu (karnety, sklep kibica, akademia / nabór) i ligi, niżej „Tu może być Twoja reklama”; klasa A ≤ 6, B ≤ 3,
  C ≤ 1 baner (tylko sponsor). Stadion „czysty” (UEFA od fazy ligowej, PP od 1/4, Superpuchar, kadry): plansze rozgrywek
  w barwach oprawy (`oprawaRozgrywek`) i apele fair play, zero reklam klubu. Bez nazw sponsorów tytularnych i nadawców.
* Plansze (nie-marki) kodowane w napisie `¤P|tło|akcent|TEKST|podpis|rodzaj` → rysuje `src/ui/three/zasoby/planszeBand.ts`
  (hak w `zasoby/reklamy.ts`: `rysujTabliceWLocie`).
* 3D: `src/ui/three/bandyScalone.ts` — wszystkie segmenty band jako jedna siatka (1 wywołanie rysowania), drukowane ze wspólnego
  atlasu canvas; LED — wspólny przewijany pas. `sponsorzyStadionu3d.ts`: `planBand`, `sponsorzyBand`, `ledBand`.
* Tablica wyników: `realizmMeczu/szczebel.ts` (telebim: Ekstraklasa ≥ 10 tys., 1. Liga ≥ 15 tys., obiekt z telebimem).

```bash
npx tsx scripts/banery-tv/tester.ts [--pokaz]          # logika: wszystkie szczeble, umowy gracza, czyste stadiony, tablice
node scripts/banery-tv/zrzuty.mjs <wyjście> [--lekka] [--tylko=ekstraklasa,LM]   # zrzuty z kamery TV (DPR 1) + wywołania rysowania
```
Zrzuty przez kolejkę: `bash $S/bin/kolejka.sh ciezka 'node scripts/banery-tv/zrzuty.mjs …'`.

// Silnik gry dla App.tsx i menu — ładowany WYŁĄCZNIE leniwie: zaladujSilnik() w ui/zapisMenu.ts (import()).
// Do 2.1.22 te moduły App.tsx i MenuGlowne importowały statycznie, więc cały silnik (sezon, świat, mecz, migracje zapisu…)
// uruchamiał się przed pierwszym obrazem menu (ok. 0,7 s przy procesorze ×6). Teraz menu rysuje się bez niego, a silnik
// wczytuje się zaraz po pokazaniu menu (w tle), po kliknięciu „Kontynuuj” albo od razu przy wznowieniu kariery.
// Kolejność importów = dawna kolejność w App.tsx (MenuGlowne → sezon, klimat, zapis, kariera zawodnika, pomiar,
// społeczność, nagłówek kariery). Okna menu z silnikiem (NowaGra, WczytajGre, Wyzwania) — osobne kawałki po silniku (App.tsx).
// ZASADA: nie importuj tego pliku statycznie (tylko `import type`) — inaczej silnik wraca do paczki startowej.
import { mojaLiga } from "../engine/sezon";
import { klimat, zastosujKlimat } from "./ds/klimat";
import * as zapis from "./zapis";
import { czyKarieraZawodnika } from "../engine/karieraZawodnika/wspolne";
import { podlaczPomiar } from "./pomiarWydajnosci";
import "../engine/hakiSilnika"; // 2.1.23: komplet modułów z hakami przed pierwszym dniem (każda droga startu)
import "../engine/generatorSpolecznosci"; // rejestruje hak „po meczu” (wpisy kibiców w sieci) w zywySwiat.hakiPoMeczu
import { NaglowekKariery, GoraPaska, DolPaska } from "./ds/naglowekKariery"; // nagłówek kariery — ten sam w karierze zawodnika

export { mojaLiga, klimat, zastosujKlimat, zapis, czyKarieraZawodnika, podlaczPomiar, NaglowekKariery, GoraPaska, DolPaska };

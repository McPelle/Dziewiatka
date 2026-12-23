# KONTROLA PRZED WYSŁANIEM — etap 7 (wspólny potok meczu, obchód 360°, frekwencja), sesja 3

1. **Gra B:** hala_lancuch_obrazu ↔ N4 01:38 / 01:52 (kwitnące światła i LED przy jasnym boisku — parametry bloom obrazu TV z Mecz3D).
2. **Było → jest:** podgląd bez łańcucha obrazu → EffectComposer + UnrealBloom (TV) + OutputPass (hala_lancuch_obrazu.jpg); kamera podglądu poza
   budynkiem → kamera TV w hali; lekka grafika: materiały nieupraszczane (błąd — wywołanie w komentarzu) → upraszczane; niebo blade/niezgodne
   z mapowaniem tonów → tonemapping + sRGB w shaderze (arena_pelna_vs_lekka.jpg, po lewej pełna, po prawej lekka); tłum lekkiej tylko w pierwszych
   rzędach → rozłożony po trybunach; zapełnienie losowe → frekwencja H35 (futsal).
3. **Werdykt:** łańcuch obrazu — tak samo jak mecz 11-os. (te same przebiegi i parametry); ludzie — gorzej (kibic3d, sesja 5); reszta jak w etapie 6.
4. **Obchód 360°:** obchod360_hala.jpg (8 kierunków z wnętrza, Kołobrzeg — dach łukowy z drewna klejonego), obchod360_arena.jpg (8 kierunków z
   zewnątrz, park): prześwity / migotanie / przenikanie = 0 w sprawdzonych ujęciach.
5. **Wydajność:** jak etap 6 (wywołania ~180–220); łańcuch obrazu tylko w pełnej grafice (WebGL2, MSAA 4×).
6. **Mechanika:** `stadionFP.tablica` — zegar 20:00 (futsal, 2 × 20 min, Przepis 7) i 12:00 (plaża, 3 × 12 min, Przepis 7).

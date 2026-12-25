// 2.1.26 (usterki 26.12): JEDEN styl napisu „Dotknij, aby pominąć” w scenie meczu 3D — przedmecz (przedmecz/belka.ts) i plansza
// powtórki (MeczGrany3D). Mały, półprzezroczysty, z cieniem, bez tła; w PRAWYM DOLNYM rogu nad bezpieczną strefą iPhone'a
// (env(safe-area-inset-*): poziomo ≈ 59 pt z boku wyspy i 21 pt paska domowego) — nie wchodzi na trybuny i tłum u góry kadru
// ani na belkę z herbami (dolna krawędź belki 7% nad dołem kadru — napis niżej, więc nie zachodzi na nią na żadnej szerokości ekranu).
// Lekki plik bez three.js i Reacta.

export const NAPIS_POMINIECIA = "Dotknij, aby pominąć";

/** Styl CSS napisu (warstwa DOM nad płótnem); `dol` — odstęp od dołu ponad bezpieczną strefą. */
export const stylNapisuPominiecia = (dol = "8px"): Record<string, string> => ({
  position: "absolute", right: "calc(env(safe-area-inset-right, 0px) + 14px)", bottom: `calc(env(safe-area-inset-bottom, 0px) + ${dol})`,
  color: "rgba(244,247,251,.72)", font: "600 10px system-ui, sans-serif", letterSpacing: ".5px", textShadow: "0 1px 2px rgba(0,0,0,.85)",
  pointerEvents: "none", whiteSpace: "nowrap",
});

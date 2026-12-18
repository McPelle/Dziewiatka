// Wspólny wybór pliku w przeglądarce (łatka 2.1.9) — JEDEN pomocnik dla skanera twarzy (ui/skaner/detektor),
// zdjęć/herbów (ui/zdjecie) i własnego herbu (ui/herbWlasny/PanelHerbuWlasnego).
// Dlaczego tak: iOS Safari (i aplikacja dodana do ekranu głównego) gubi zdarzenie `change` na <input type=file>,
// który NIE jest podpięty do dokumentu (element bywa zebrany, zanim wróci z aparatu/galerii) — zdjęcie nie wracało do gry.
// Dlatego input jest dołączony do document.body (ukryty: fixed, przezroczysty, 1 px — nie display:none, bo wtedy
// część przeglądarek nie otwiera okna), referencja trzymana do końca, obsługa change + cancel + zabezpieczenie przez
// powrót fokusu okna (gdy przeglądarka nie zgłasza `cancel`), a po zakończeniu element jest usuwany.
// UWAGA: wołać SYNCHRONICZNIE w geście użytkownika (onPress → przed pierwszym await), inaczej Safari zablokuje okno.

export interface OpcjeWyboruPliku {
  /** atrybut accept (domyślnie image/*) */ accept?: string;
  /** "user" — przedni aparat (selfie), "environment" — tylny */ capture?: "user" | "environment";
}

/** Aktywne inputy (referencja do końca wyboru — przeciw zbieraniu elementu). */
const aktywne = new Set<HTMLInputElement>();

/** Otwiera systemowy wybór pliku. null — anulowano (albo brak dokumentu). */
export function wybierzPlikWeb(opcje: OpcjeWyboruPliku = {}): Promise<File | null> {
  if (typeof document === "undefined") return Promise.resolve(null);
  return new Promise((ok) => {
    const i = document.createElement("input");
    i.type = "file"; i.accept = opcje.accept ?? "image/*";
    if (opcje.capture) i.setAttribute("capture", opcje.capture);
    i.setAttribute("aria-hidden", "true"); i.tabIndex = -1;
    i.dataset.wyborPliku = "1";
    Object.assign(i.style, { position: "fixed", left: "0", top: "0", width: "1px", height: "1px", opacity: "0", pointerEvents: "none", zIndex: "-1" });
    document.body.appendChild(i); aktywne.add(i);
    let zrobione = false; let zegar: ReturnType<typeof setTimeout> | null = null;
    const sprzataj = () => {
      if (zegar) clearTimeout(zegar);
      window.removeEventListener("focus", naFokus); document.removeEventListener("visibilitychange", naWidok);
      aktywne.delete(i); i.remove();
    };
    const koniec = (f: File | null) => { if (zrobione) return; zrobione = true; sprzataj(); ok(f); };
    i.addEventListener("change", () => koniec(i.files?.[0] ?? null));
    i.addEventListener("input", () => { if (i.files?.length) koniec(i.files[0]); });
    i.addEventListener("cancel", () => koniec(null));
    // Zabezpieczenie: okno wróciło bez pliku. iOS potrafi oddać fokus PRZED zdarzeniem change (zdjęcie jeszcze
    // się przetwarza, HEIC→JPEG), więc czekamy długo i sprawdzamy, czy plik nie doszedł w międzyczasie.
    const naFokus = () => {
      if (zegar) clearTimeout(zegar);
      zegar = setTimeout(() => { if (i.files?.length) koniec(i.files[0]); else koniec(null); }, 2500);
    };
    const naWidok = () => { if (document.visibilityState === "visible") naFokus(); };
    // fokus podpinamy po chwili — samo otwarcie okna wyboru potrafi wywołać focus/blur
    setTimeout(() => { if (!zrobione) { window.addEventListener("focus", naFokus); document.addEventListener("visibilitychange", naWidok); } }, 300);
    try { i.click(); } catch { koniec(null); }
  });
}

/** Do testów/parytetu: ile wyborów jest w toku. */
export function wyboryWToku(): number { return aktywne.size; }

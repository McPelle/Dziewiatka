// 2.1.24 (tunel i szpaler): belka meczu z herbami i nazwami drużyn na dole kadru (PLAN_MECZ3D pkt 3) i podpowiedź „Dotknij,
// aby pominąć” (pkt 7) — warstwa DOM nad płótnem sceny (scena meczu działa w przeglądarce / PWA), własny styl gry: granat,
// akcent w barwach gospodarzy, polskie napisy. Herb z obrazka klubu; bez obrazka — krążek z inicjałami.

import { NAPIS_POMINIECIA, stylNapisuPominiecia } from "../napisPominiecia";

export interface DaneBelki { nazwy: [string, string]; herby: [string | undefined, string | undefined]; barwy: [string, string]; podpis: string }

const herbEl = (uri: string | undefined, nazwa: string, barwa: string) => {
  if (uri) { const i = document.createElement("img"); i.src = uri; i.alt = ""; Object.assign(i.style, { width: "38px", height: "38px", objectFit: "contain" }); return i; }
  const d = document.createElement("div"); d.textContent = nazwa.split(/\s+/).map((x) => x[0] ?? "").join("").slice(0, 3).toUpperCase();
  Object.assign(d.style, { width: "36px", height: "36px", borderRadius: "18px", background: barwa, color: "#fff", font: "800 13px system-ui, sans-serif", display: "flex", alignItems: "center", justifyContent: "center" });
  return d;
};

/** Montaż warstwy w `host`; zwraca sterowanie: widoczność belki (wsuwanie), podpowiedź, zdjęcie warstwy. */
export function warstwaPrzedmeczu(host: HTMLElement, b: DaneBelki) {
  const w = document.createElement("div"); w.setAttribute("data-testid", "przedmecz"); Object.assign(w.style, { position: "absolute", inset: "0", pointerEvents: "none", overflow: "hidden" });
  const belka = document.createElement("div"); belka.setAttribute("data-testid", "belka-przedmeczu");
  Object.assign(belka.style, { position: "absolute", left: "50%", bottom: "7%", transform: "translate(-50%, 140%)", transition: "transform .55s cubic-bezier(.2,.8,.2,1), opacity .4s",
    opacity: "0", display: "flex", flexDirection: "column", background: "linear-gradient(180deg, rgba(14,26,44,.96), rgba(8,16,30,.96))", borderRadius: "6px", boxShadow: "0 6px 24px rgba(0,0,0,.45)", minWidth: "min(78%, 620px, calc(100% - 360px))" }); // 2.1.26: wolne prawe dolne rogi na napis pominięcia (z bezpieczną strefą)
  const strona = (i: 0 | 1) => { const s = document.createElement("div"); Object.assign(s.style, { flex: "1", display: "flex", alignItems: "center", gap: "10px", padding: "8px 14px", flexDirection: i ? "row-reverse" : "row", borderBottom: `3px solid ${b.barwy[i]}` });
    const n = document.createElement("div"); n.textContent = b.nazwy[i].toUpperCase(); Object.assign(n.style, { color: "#f4f6fa", font: "800 15px system-ui, sans-serif", letterSpacing: ".5px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", textAlign: i ? "right" : "left" });
    s.append(herbEl(b.herby[i], b.nazwy[i], b.barwy[i]), n); return s; };
  const srodek = document.createElement("div"); Object.assign(srodek.style, { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "4px 12px", background: "rgba(255,255,255,.06)" });
  const vs = document.createElement("div"); vs.textContent = "–"; Object.assign(vs.style, { color: "#cfd8e3", font: "800 16px system-ui, sans-serif" });
  srodek.append(vs);
  // 2.1.26 (usterki 26.12, pkt 1): napis rozgrywek NA belce — górny pasek planszy z tłem (wcześniej wisiał nad belką bez tła,
  // na nogach zawodników); belka = kolumna: pasek rozgrywek nad wierszem herbów i nazw
  const wiersz = document.createElement("div"); Object.assign(wiersz.style, { display: "flex", alignItems: "stretch" });
  wiersz.append(strona(0), srodek, strona(1));
  const pod = document.createElement("div"); pod.setAttribute("data-testid", "belka-rozgrywki"); pod.textContent = b.podpis;
  Object.assign(pod.style, { textAlign: "center", color: "#dfe6ee", font: "700 10px system-ui, sans-serif", letterSpacing: "1.2px", padding: "4px 12px 3px", background: "rgba(255,255,255,.07)", borderRadius: "6px 6px 0 0", borderBottom: "1px solid rgba(255,255,255,.08)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" });
  belka.append(pod, wiersz);
  // 2.1.26 (usterki 26.12): napis pominięcia nie w prawym górnym rogu (wchodził na tłum) — wspólny styl sceny meczu (napisPominiecia)
  const pomin = document.createElement("div"); pomin.setAttribute("data-testid", "pomin-przedmecz"); pomin.textContent = NAPIS_POMINIECIA; Object.assign(pomin.style, stylNapisuPominiecia());
  const zaslona = document.createElement("div"); Object.assign(zaslona.style, { position: "absolute", inset: "0", background: "#000", opacity: "0" });
  w.append(zaslona, belka, pomin); host.appendChild(w);
  let wid = false;
  return {
    // 2.1.26 (usterki 26.12, pkt 1): podpowiedź pominięcia schowana, gdy plansza jest na ekranie (nie wchodzi na planszę meczu);
    // dotknięcie dalej pomija przedmecz (pointerdown na window w index.ts)
    belka: (on: boolean) => { if (on === wid) return; wid = on; belka.style.transform = on ? "translate(-50%, 0)" : "translate(-50%, 140%)"; belka.style.opacity = on ? "1" : "0";
      pomin.style.transition = "opacity .3s"; pomin.style.opacity = on ? "0" : "1"; },
    /** przyciemnienie kadru 0..1 (cięcie na koniec sekwencji) */ zaciemnij: (k: number) => { zaslona.style.opacity = String(Math.max(0, Math.min(1, k))); },
    zdejmij: () => { w.remove(); },
  };
}

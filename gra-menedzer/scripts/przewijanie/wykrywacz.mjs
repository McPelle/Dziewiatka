// AUDYT PRZEWIJANIA — wykrywacz uruchamiany W STRONIE (page.evaluate). Bez zależności, czysty DOM.
// Dla bieżącego ekranu (najwyższa warstwa: ostatnie okno Modal albo #root):
//  1. granica dołu: górna krawędź dolnego paska zakładek (gdy brak okna) albo dół okna minus strefa paska „home” iPhone'a;
//  2. liście treści (tekst, obrazy, pola) w warstwie — te pod granicą muszą mieć przewijalnego przodka (overflow auto/scroll
//     ze scrollHeight > clientHeight); brak → „nieprzewijalny” (treść wyższa niż widok bez przewijania, np. ScrollView bez flex:1
//     rozpychany przez treść i ucięty przez overflow:hidden rodzica);
//  3. ostatni element (najniższy i ostatni w DOM) przewijany WYŁĄCZNIE przez przewijalnych przodków (jak palec — bez scrollIntoView,
//     które przewija też kontenery overflow:hidden) → musi stanąć nad granicą i być trafiany przez elementFromPoint
//     (nie zasłania go pasek, nie ucina go rodzic) → inaczej „ucięty pod paskiem” (za mały paddingBottom);
//  4. poziome rzędy: przyciski/chipy wystające poza prawą krawędź bez przewijalnego poziomo przodka → „ucięty rząd”.
// Zwraca też punkt i znacznik ostatniego elementu do symulacji gestu (dotyk, kółko) po stronie Node.
export function wykryj(opc) {
  const { strefaDomu = 0, tolerancja = 2 } = opc || {};
  const W = innerWidth, H = innerHeight;
  const vis = (e) => { const c = getComputedStyle(e); return c.display !== "none" && c.visibility !== "hidden" && +c.opacity > 0.05; };
  const widoczny = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) if (!vis(x)) return false; return true; };
  const przewY = (e) => { const c = getComputedStyle(e); return (c.overflowY === "auto" || c.overflowY === "scroll") && e.scrollHeight > e.clientHeight + 1; };
  const przewX = (e) => { const c = getComputedStyle(e); return (c.overflowX === "auto" || c.overflowX === "scroll") && e.scrollWidth > e.clientWidth + 1; };
  const opis = (e) => (e.textContent || e.getAttribute("aria-label") || e.tagName).replace(/\s+/g, " ").trim().slice(0, 60);
  // ——— warstwa: ostatnie widoczne okno (RN Modal → aria-modal) albo #root ———
  const okna = [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => widoczny(e) && e.getBoundingClientRect().height > 50);
  const warstwa = okna[okna.length - 1] || document.getElementById("root");
  // ——— granica dołu ———
  let granica = H - strefaDomu, pasek = null;
  if (!okna.length) {
    const wiecej = [...document.querySelectorAll("#root div")].filter((e) => e.childElementCount === 0 && e.textContent === "Więcej" && e.getBoundingClientRect().top > H * 0.75);
    if (wiecej.length) { let x = wiecej[wiecej.length - 1]; while (x && x.getBoundingClientRect().width < W * 0.9) x = x.parentElement; if (x) { pasek = x; granica = Math.min(granica, x.getBoundingClientRect().top); } }
  }
  // ——— reset przewinięć w warstwie (pomiar od góry) ———
  const przewijane = [...warstwa.querySelectorAll("div")].filter(przewY);
  for (const s of przewijane) s.scrollTop = 0;
  // ——— liście treści ———
  const lisc = (e) => {
    if (pasek && pasek.contains(e)) return false;
    if (e.tagName === "IMG" || e.tagName === "INPUT" || e.tagName === "TEXTAREA" || e.tagName === "CANVAS") return true;
    if (e.childElementCount) return false; return (e.textContent || "").trim().length > 0;
  };
  const liscie = [];
  for (const e of warstwa.querySelectorAll("div,span,img,input,textarea,canvas")) {
    if (!lisc(e)) continue; const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.right <= 0 || r.left >= W) continue;
    if (!widoczny(e)) continue;
    const c = getComputedStyle(e); if (c.position === "fixed") continue;
    liscie.push({ e, r });
  }
  const przodkowieY = (e) => { const a = []; for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) if (przewY(x)) a.push(x); return a; };
  // przodek z position:absolute/fixed i overflow hidden poza przewijaniem — ozdoby (tła, znaki wodne, sceny) pomijamy
  // (pointer-events dziedziczy się w CSS, a RN „box-none” daje dzieciom auto — wystarczy styl samego liścia)
  const ozdoba = (e) => { if (getComputedStyle(e).pointerEvents === "none") return true; for (let x = e; x && x !== warstwa; x = x.parentElement) if (x.getAttribute("aria-hidden") === "true") return true; return false; };
  const problemy = [];
  // 2. pod granicą bez przewijalnego przodka
  const bezPrzew = liscie.filter((o) => o.r.top >= granica - 4 && !ozdoba(o.e) && !przodkowieY(o.e).length);
  if (bezPrzew.length) problemy.push({ rodzaj: "nieprzewijalny", ile: bezPrzew.length, przyklady: bezPrzew.slice(-3).map((o) => opis(o.e)), najnizej: Math.round(Math.max(...bezPrzew.map((o) => o.r.bottom))), granica: Math.round(granica) });
  // 3. ostatni element — najniższy (po przewinięciu do końca) i ostatni w DOM
  const kandydaci = liscie.filter((o) => !ozdoba(o.e));
  let ostatni = null, ostatniWynik = null;
  const sprawdz = (o) => {
    const anc = przodkowieY(o.e);
    for (const a of anc) { // od najgłębszego: przewiń tak, by element był w polu widzenia przodka i nad granicą
      const r = o.e.getBoundingClientRect(), ra = a.getBoundingClientRect();
      const dol = Math.min(ra.bottom, granica); if (r.bottom > dol) a.scrollTop += Math.ceil(r.bottom - dol + 4);
    }
    const r = o.e.getBoundingClientRect();
    const cx = Math.min(W - 2, Math.max(1, r.left + Math.min(r.width / 2, 40))), cy = Math.max(1, Math.min(H - 1, r.top + r.height / 2));
    const traf = document.elementFromPoint(cx, cy);
    const trafiony = !!traf && (traf === o.e || o.e.contains(traf) || (traf.contains(o.e) && traf.getBoundingClientRect().height < r.height * 3 + 30));
    const ok = r.bottom <= granica + tolerancja && trafiony;
    const wynik = { ok, opis: opis(o.e), dol: Math.round(r.bottom), granica: Math.round(granica), trafiony, przodkow: anc.length, zaslania: !trafiony && traf ? opis(traf).slice(0, 40) : null };
    for (const a of anc) a.scrollTop = 0;
    return wynik;
  };
  if (kandydaci.length) {
    // najniższy w treści: pozycja + przewinięcie przodków do końca
    const glebokosc = (o) => { let d = o.r.bottom; for (const a of przodkowieY(o.e)) d += a.scrollHeight - a.clientHeight; return d; };
    const posort = [...kandydaci].sort((a, b) => glebokosc(b) - glebokosc(a));
    const wybrane = [posort[0], kandydaci[kandydaci.length - 1]].filter((x, i, t) => x && t.indexOf(x) === i);
    for (const o of wybrane) {
      const w = sprawdz(o);
      if (!ostatni) { ostatni = o; ostatniWynik = w; }
      if (!w.ok && !bezPrzew.includes(o)) problemy.push({ rodzaj: "ucięty pod paskiem", ...w });
    }
  }
  // 4. poziome rzędy — przyciski/chipy poza prawą krawędzią bez przewijania w poziomie
  const ucieteRzedy = new Map();
  for (const e of warstwa.querySelectorAll('[tabindex="0"],[role="button"],[role="tab"]')) {
    const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue;
    if (r.right <= W + 2 || r.left >= W) continue; // całkiem poza ekranem = inna strona przewijania poziomego / pager
    if (!widoczny(e) || ozdoba(e)) continue;
    let ok = false; for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) if (przewX(x)) { ok = true; break; }
    if (ok) continue;
    const rodzic = e.parentElement; if (!ucieteRzedy.has(rodzic)) ucieteRzedy.set(rodzic, []); ucieteRzedy.get(rodzic).push(opis(e));
  }
  for (const [, el] of ucieteRzedy) problemy.push({ rodzaj: "ucięty rząd", ile: el.length, przyklady: el.slice(0, 3) });
  // 5. pułapki palca: duży element z touch-action none / pan-x wewnątrz przewijanej w pionie treści — palec, który na nim
  //    wyląduje, nie przewinie ekranu (na iPhonie mapa/scena zasłaniająca pół ekranu = „nie da się przewinąć”)
  for (const e of warstwa.querySelectorAll("div,canvas")) {
    const ta = getComputedStyle(e).touchAction; if (!(ta === "none" || ta === "pan-x" || ta === "pinch-zoom")) continue;
    if (e.parentElement && getComputedStyle(e.parentElement).touchAction === ta) continue; // tylko najwyższy element pułapki
    const anc = przodkowieY(e); if (!anc.length) continue;
    const r = e.getBoundingClientRect(), ra = anc[0].getBoundingClientRect();
    const widoczna = Math.min(ra.bottom, granica) - Math.max(ra.top, 0);
    if (r.width < W * 0.6 || r.height < widoczna * 0.45 || !widoczny(e)) continue;
    problemy.push({ rodzaj: "pułapka dotyku", przyklady: [`${e.tagName} ${Math.round(r.width)}×${Math.round(r.height)} touch-action:${ta}`, opis(e).slice(0, 40)] });
  }
  // znacznik ostatniego elementu i punkt gestu (środek widocznej części najbardziej zewnętrznego przewijanego przodka)
  document.querySelectorAll("[data-prz-ostatni]").forEach((e) => e.removeAttribute("data-prz-ostatni"));
  document.querySelectorAll("[data-prz-przodek]").forEach((e) => e.removeAttribute("data-prz-przodek"));
  let gest = null;
  if (ostatni) {
    const anc = przodkowieY(ostatni.e);
    if (anc.length) {
      ostatni.e.setAttribute("data-prz-ostatni", "1");
      for (const a of anc) a.setAttribute("data-prz-przodek", "1");
      const zew = anc[anc.length - 1]; zew.setAttribute("data-prz-ostatni", "kontener");
      const ra = zew.getBoundingClientRect(); const g = Math.max(ra.top, 0), d = Math.min(ra.bottom, granica);
      gest = { x: Math.round(ra.left + ra.width / 2), y: Math.round(g + (d - g) * 0.55), lewo: Math.round(ra.left + Math.min(14, ra.width * 0.04)), gora: Math.round(g + (d - g) * 0.35), dol: Math.round(g + (d - g) * 0.8), zakres: Math.round(d - g), max: zew.scrollHeight - zew.clientHeight };
    }
  }
  const naglowek = [...warstwa.querySelectorAll("div")].filter((e) => e.childElementCount === 0 && (e.textContent || "").trim().length > 2 && e.getBoundingClientRect().top >= 0).slice(0, 4).map((e) => e.textContent.trim().slice(0, 30));
  return { okno: okna.length > 0, granica: Math.round(granica), liscie: liscie.length, przewijanych: przewijane.length, problemy, ostatni: ostatniWynik, gest, naglowek };
}

/** Rzędy podzakładek do przejścia: role="tab" i rzędy ≥ 2 przycisków o krótkich napisach (chipy) w górnej części ekranu. */
export function znajdzPodzakladki(opc) {
  const { zakaz } = opc; const ZAKAZ = new RegExp(zakaz, "i");
  const okna = [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 50);
  const warstwa = okna[okna.length - 1] || document.getElementById("root");
  const H = innerHeight, W = innerWidth;
  const pasekTop = (() => { const w = [...document.querySelectorAll("#root div")].filter((e) => e.childElementCount === 0 && e.textContent === "Więcej" && e.getBoundingClientRect().top > H * 0.75); return w.length && !okna.length ? w[w.length - 1].getBoundingClientRect().top - 20 : H; })();
  const rzedy = new Map();
  for (const e of warstwa.querySelectorAll('[tabindex="0"],[role="tab"]')) {
    const r = e.getBoundingClientRect(); if (r.width < 20 || r.height < 20 || r.top < 0 || r.top > Math.min(H * (okna.length ? 0.85 : 0.6), pasekTop)) continue;
    const t = (e.textContent || "").replace(/\s+/g, " ").trim(); if (!t || t.length > 26 || ZAKAZ.test(t)) continue;
    if (e.querySelector('[tabindex="0"]')) continue;
    const rodzic = e.parentElement; if (!rodzic) continue;
    if (!rzedy.has(rodzic)) rzedy.set(rodzic, []); rzedy.get(rodzic).push({ t, top: Math.round(r.top), left: r.left, rola: e.getAttribute("role") });
  }
  const wynik = [];
  for (const [, el] of rzedy) {
    if (el.length < 2) continue;
    const top0 = el[0].top; if (!el.every((x) => Math.abs(x.top - top0) < 170)) continue; // jeden rząd (także zawinięty na 2–3 linie)
    if (el.some((x) => x.left > W * 3)) continue;
    wynik.push(el.map((x) => x.t));
  }
  return wynik.slice(0, 3);
}

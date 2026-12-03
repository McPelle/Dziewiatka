// Automatyczne kontrole ekranu — funkcja wykonywana W STRONIE (page.evaluate), bez zależności.
// Zwraca listę usterek: { typ, opis, tekst?, rect? }. Typy:
//   obciety      — tekst ucięty (ellipsis / line-clamp / overflow), czyli scrollWidth/scrollHeight > widoczny rozmiar
//   poza_ekranem — element z tekstem lub przycisk wystaje poza szerokość ekranu (poza poziomymi przewijakami)
//   nachodzace   — dwa przyciski (klikalne) nachodzą na siebie
//   pusty_obraz  — <img> niezaładowany / zerowy / całkiem przezroczysty / jednolity; pusty portret (svg bez treści)
//   biale_tlo    — obraz (herb/logo) z nieprzezroczystym białym tłem w rogach
//   poziomy_scroll — cała strona przewija się w poziomie
export const KONTROLE = (opcje) => {
  const W = window.innerWidth, H = window.innerHeight;
  const wynik = [];
  const widoczny = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    if (r.bottom <= 0 || r.top >= H) return false;
    let e = el;
    while (e && e !== document.body) {
      const cs = getComputedStyle(e);
      if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity < 0.05) return false;
      e = e.parentElement;
    }
    return true;
  };
  // tylko najwyższa warstwa: jeśli jest otwarte okno (Modal), sprawdzamy tylko je
  const okna = [...document.querySelectorAll('[aria-modal="true"], [role="dialog"]')].filter(widoczny);
  const korzen = okna.length ? okna[okna.length - 1] : document.body;
  const naWierzchu = (el) => {
    const r = el.getBoundingClientRect();
    const x = Math.min(W - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(H - 1, Math.max(0, r.top + r.height / 2));
    const t = document.elementFromPoint(x, y);
    return !!t && (el.contains(t) || t.contains(el));
  };
  const tekstEl = (el) => (el.innerText || "").replace(/\s+/g, " ").trim().slice(0, 80);
  const przewijaPoziomo = (el) => {
    let e = el.parentElement;
    while (e && e !== document.body) {
      const cs = getComputedStyle(e);
      if ((cs.overflowX === "auto" || cs.overflowX === "scroll") && e.scrollWidth > e.clientWidth + 1) return true;
      e = e.parentElement;
    }
    return false;
  };
  const przewijak = (el) => { let e = el.parentElement; while (e && e !== document.body) { const cs = getComputedStyle(e); if (cs.overflowY === "auto" || cs.overflowY === "scroll" || cs.position === "fixed" || cs.position === "sticky") return e; e = e.parentElement; } return document.body; };
  const prost = (r) => ({ x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });

  // 1. ucięty tekst
  const teksty = [...korzen.querySelectorAll('div[dir="auto"], span[dir="auto"]')];
  const juz = new Set();
  for (const el of teksty) {
    if (!widoczny(el)) continue;
    const cs = getComputedStyle(el);
    const t = tekstEl(el); if (!t || juz.has(t)) continue;
    const clamp = cs.webkitLineClamp && cs.webkitLineClamp !== "none";
    const ellipsis = cs.textOverflow === "ellipsis";
    const ukryty = cs.overflow === "hidden" || cs.overflowX === "hidden" || cs.overflowY === "hidden";
    if (!(clamp || ellipsis || ukryty)) continue;
    const poziom = el.scrollWidth > el.clientWidth + 2, pion = el.scrollHeight > el.clientHeight + 3;
    if ((ellipsis && poziom) || (clamp && pion) || (ukryty && !clamp && !ellipsis && (poziom || pion) && el.clientWidth > 0)) {
      juz.add(t);
      wynik.push({ typ: "obciety", opis: `ucięty tekst (${clamp ? "line-clamp " + cs.webkitLineClamp : ellipsis ? "wielokropek" : "overflow"})`, tekst: t, rect: prost(el.getBoundingClientRect()) });
    }
  }

  // 1b. nieczytelny tekst: kolor napisu prawie taki jak jednolite tło najbliższego przodka (bez gradientu/obrazu)
  const rgb = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const v = m[1].split(",").map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const juzK = new Set();
  for (const el of teksty) {
    if (!widoczny(el) || !(el.innerText || "").trim()) continue;
    if (el.querySelector('div[dir="auto"]')) continue; // tylko liście
    const cs = getComputedStyle(el); const kt = rgb(cs.color); if (!kt || kt.a < 0.5) continue;
    let e = el, tlo = null;
    while (e && e !== document.body) { const c = getComputedStyle(e); if (c.backgroundImage && c.backgroundImage !== "none") break; const b = rgb(c.backgroundColor); if (b && b.a > 0.85) { tlo = b; break; } if (b && b.a > 0.05) break; e = e.parentElement; }
    if (!tlo) continue;
    const l1 = lum(kt), l2 = lum(tlo); const kr = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const t = tekstEl(el);
    if (kr < 1.8 && !juzK.has(t)) { juzK.add(t); wynik.push({ typ: "kontrast", opis: `nieczytelny tekst (kontrast ${kr.toFixed(2)}:1, ${cs.color} na ${getComputedStyle(e).backgroundColor})`, tekst: t, rect: prost(el.getBoundingClientRect()) }); }
  }

  // 2. poza ekranem (poziomo)
  const klikalne = [...korzen.querySelectorAll('[role="button"], [tabindex="0"], button, a[href], input, [role="link"]')].filter(widoczny);
  const kandydaci = [...teksty, ...klikalne];
  const juzP = new Set();
  for (const el of kandydaci) {
    if (!widoczny(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.right <= W + 2 && r.left >= -2) continue;
    if (przewijaPoziomo(el)) continue;
    // elementy w poziomym przejściu animacji (translateX) i dekoracje bez tekstu pomijamy
    const t = tekstEl(el); if (!t || juzP.has(t)) continue;
    juzP.add(t);
    wynik.push({ typ: "poza_ekranem", opis: `wystaje poza ekran (${Math.round(r.left)}…${Math.round(r.right)} przy szer. ${W})`, tekst: t, rect: prost(r) });
  }
  if (document.documentElement.scrollWidth > W + 2) wynik.push({ typ: "poziomy_scroll", opis: `strona szersza niż ekran (${document.documentElement.scrollWidth} > ${W})` });

  // 3. nachodzące przyciski
  const przyc = klikalne.filter((el) => { const r = el.getBoundingClientRect(); return r.top < H && r.bottom > 0 && r.width < W * 0.98 && r.height < H * 0.6; });
  const pary = new Set();
  for (let i = 0; i < przyc.length; i++) {
    for (let j = i + 1; j < przyc.length; j++) {
      const a = przyc[i], b = przyc[j];
      if (a.contains(b) || b.contains(a)) continue;
      // różne przewijane warstwy (lista przewinięta pod przyklejonym nagłówkiem) to nie usterka
      if (przewijak(a) !== przewijak(b)) continue;
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const ix = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), iy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (ix <= 3 || iy <= 3) continue;
      const pole = ix * iy, mn = Math.min(ra.width * ra.height, rb.width * rb.height);
      if (pole / mn < 0.25) continue;
      if (!naWierzchu(a) && !naWierzchu(b)) continue;
      const k = tekstEl(a) + "|" + tekstEl(b); if (pary.has(k)) continue; pary.add(k);
      wynik.push({ typ: "nachodzace", opis: `przyciski nachodzą na siebie (${Math.round((pole / mn) * 100)}% mniejszego)`, tekst: `„${tekstEl(a) || a.getAttribute("aria-label") || "?"}” × „${tekstEl(b) || b.getAttribute("aria-label") || "?"}”`, rect: prost(ra) });
    }
  }

  // 4–5. obrazy: puste / białe tło (herby i loga)
  const cv = document.createElement("canvas"); const cx = cv.getContext("2d", { willReadFrequently: true });
  const juzO = new Set();
  for (const img of korzen.querySelectorAll("img")) {
    const r = img.getBoundingClientRect();
    // RN-web <Image> = div z background-image + ukryty <img> (opacity 0) — oceniamy rozmiar rodzica
    const box = r.width < 2 && img.parentElement ? img.parentElement.getBoundingClientRect() : r;
    if (box.width < 8 || box.height < 8 || box.bottom <= 0 || box.top >= H) continue;
    let ok = true; let e = img.parentElement;
    while (e && e !== document.body) { const cs = getComputedStyle(e); if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity < 0.05) { ok = false; break; } e = e.parentElement; }
    if (!ok) continue;
    const src = img.currentSrc || img.src || "";
    const klucz = src.slice(0, 64) + src.length + "@" + Math.round(box.width);
    if (juzO.has(klucz)) continue; juzO.add(klucz);
    if (!img.complete || img.naturalWidth === 0) { wynik.push({ typ: "pusty_obraz", opis: "obraz się nie wczytał", tekst: src.slice(0, 60), rect: prost(box) }); continue; }
    try {
      const n = 32; cv.width = n; cv.height = n; cx.clearRect(0, 0, n, n); cx.drawImage(img, 0, 0, n, n);
      const d = cx.getImageData(0, 0, n, n).data;
      let alfa = 0, sr = [0, 0, 0], sr2 = 0, nn = 0;
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 20) { alfa++; sr[0] += d[i]; sr[1] += d[i + 1]; sr[2] += d[i + 2]; sr2 += d[i] * d[i] + d[i + 1] * d[i + 1] + d[i + 2] * d[i + 2]; nn++; } }
      if (alfa < n * n * 0.01) { wynik.push({ typ: "pusty_obraz", opis: "obraz całkiem przezroczysty", tekst: src.slice(0, 60), rect: prost(box) }); continue; }
      const m2 = (sr[0] ** 2 + sr[1] ** 2 + sr[2] ** 2) / (nn * nn); const war = sr2 / nn - m2;
      if (war < 6 && box.width >= 24) wynik.push({ typ: "pusty_obraz", opis: "obraz jednolity (jeden kolor)", tekst: src.slice(0, 60), rect: prost(box) });
      // białe tło: 3 z 4 rogów nieprzezroczyste i prawie białe
      const rog = (x, y) => { const i = (y * n + x) * 4; return d[i + 3] > 200 && d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235; };
      const rogi = [rog(0, 0), rog(n - 1, 0), rog(0, n - 1), rog(n - 1, n - 1)].filter(Boolean).length;
      const kwadrat = Math.abs(box.width - box.height) / Math.max(box.width, box.height) < 0.35;
      if (rogi >= 3 && kwadrat && box.width <= 200) wynik.push({ typ: "biale_tlo", opis: "obraz (herb/logo) z białym tłem w rogach", tekst: (img.alt || img.parentElement?.getAttribute("aria-label") || "") + " " + src.slice(0, 50), rect: prost(box) });
    } catch { /* obraz z innego źródła (taint) — pomijamy */ }
  }
  // portrety SVG (Twarz) bez treści
  for (const svg of korzen.querySelectorAll("svg")) {
    const r = svg.getBoundingClientRect();
    if (r.width < 30 || r.height < 30 || r.bottom <= 0 || r.top >= H) continue;
    if (!svg.querySelector("path, circle, ellipse, rect, polygon, polyline, line, image, text, use, g *")) wynik.push({ typ: "pusty_obraz", opis: "pusty rysunek SVG (portret/grafika bez treści)", rect: prost(r) });
  }
  // płótna 2D/WebGL o zerowym rozmiarze bufora
  for (const c of korzen.querySelectorAll("canvas")) {
    const r = c.getBoundingClientRect();
    if (r.width > 40 && r.height > 40 && r.bottom > 0 && r.top < H && (c.width === 0 || c.height === 0)) wynik.push({ typ: "pusty_obraz", opis: "płótno (canvas) bez bufora", rect: prost(r) });
  }
  return { usterki: wynik.slice(0, opcje?.max ?? 60), okno: okna.length > 0, szer: W, wys: H };
};

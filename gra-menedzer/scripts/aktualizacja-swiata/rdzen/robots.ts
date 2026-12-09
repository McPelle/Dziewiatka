// Parser robots.txt (RFC 9309): grupy user-agent, Allow/Disallow z najdłuższym dopasowaniem, wzorce `*` i `$`, Crawl-delay.
// Grupa „*” obowiązuje nas zawsze (nasz User-Agent jest ogólny i nie ma własnej grupy). Kilka linii `User-agent` pod rząd
// tworzy JEDNĄ grupę — dlatego np. worldfootball.net („User-agent: *” + „User-agent: Amazonbot” + „Disallow: /”) zabrania
// wszystkiego także nam.

export interface Reguly { allow: string[]; disallow: string[]; crawlDelay?: number }

export function parsujRobots(tekst: string, naszAgent: string): Reguly {
  const grupy: { agenci: string[]; allow: string[]; disallow: string[]; delay?: number }[] = [];
  let biez: (typeof grupy)[number] | null = null;
  let poprzedniaAgent = false;
  for (const surowa of tekst.split(/\r?\n/)) {
    const linia = surowa.replace(/#.*$/, "").trim();
    if (!linia) continue;
    const m = linia.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const pole = m[1].toLowerCase(), wartosc = m[2].trim();
    if (pole === "user-agent") {
      if (!biez || !poprzedniaAgent) { biez = { agenci: [], allow: [], disallow: [] }; grupy.push(biez); }
      biez.agenci.push(wartosc.toLowerCase());
      poprzedniaAgent = true;
      continue;
    }
    poprzedniaAgent = false;
    if (!biez) continue;
    if (pole === "allow" && wartosc) biez.allow.push(wartosc);
    else if (pole === "disallow" && wartosc) biez.disallow.push(wartosc);
    else if (pole === "crawl-delay") { const d = Number(wartosc); if (Number.isFinite(d)) biez.delay = d; }
  }
  const nazwa = naszAgent.toLowerCase().split("/")[0];
  const wlasne = grupy.filter((g) => g.agenci.some((a) => a !== "*" && nazwa.includes(a)));
  const wybrane = wlasne.length ? wlasne : grupy.filter((g) => g.agenci.includes("*"));
  const out: Reguly = { allow: [], disallow: [] };
  for (const g of wybrane) { out.allow.push(...g.allow); out.disallow.push(...g.disallow); if (g.delay != null) out.crawlDelay = Math.max(out.crawlDelay ?? 0, g.delay); }
  return out;
}

function wzorzec(w: string): RegExp {
  const kotwica = w.endsWith("$");
  const rdzen = (kotwica ? w.slice(0, -1) : w).split("*").map((c) => c.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*");
  return new RegExp("^" + rdzen + (kotwica ? "$" : ""));
}

/** Czy ścieżka (z zapytaniem) jest dozwolona — najdłuższa pasująca reguła wygrywa, przy remisie Allow. */
export function dozwolone(r: Reguly, sciezka: string): boolean {
  let najlepsza = -1, wynik = true;
  for (const a of r.allow) if (wzorzec(a).test(sciezka) && a.length >= najlepsza) { najlepsza = a.length; wynik = true; }
  for (const d of r.disallow) if (wzorzec(d).test(sciezka) && d.length > najlepsza) { najlepsza = d.length; wynik = false; }
  return wynik;
}

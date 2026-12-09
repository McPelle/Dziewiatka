// Prosty parser argumentów: polecenie, --flaga, --klucz wartość, --klucz=wartość, listy po przecinku.
export function argumenty(argv: string[]) {
  const polecenie = argv[0] && !argv[0].startsWith("--") ? argv[0] : "";
  const reszta = polecenie ? argv.slice(1) : argv;
  const wart = new Map<string, string | true>();
  const pozycyjne: string[] = [];
  for (let i = 0; i < reszta.length; i++) {
    const x = reszta[i];
    if (!x.startsWith("--")) { pozycyjne.push(x); continue; }
    const [k, v] = x.slice(2).split(/=(.*)/s);
    if (v !== undefined) wart.set(k, v);
    else if (reszta[i + 1] !== undefined && !reszta[i + 1].startsWith("--")) wart.set(k, reszta[++i]);
    else wart.set(k, true);
  }
  // flagi bez wartości, po których przez pomyłkę stoi argument pozycyjny
  for (const f of ["zastosuj", "na-sucho", "bez-sieci", "jedno-zrodlo", "bez-kadr", "bez-sztabow", "wszystkie", "pelne-testy", "sila", "bez-pakietow"]) {
    const v = wart.get(f);
    if (typeof v === "string") { pozycyjne.push(v); wart.set(f, true); }
  }
  return {
    polecenie,
    pozycyjne,
    flaga: (k: string) => wart.has(k),
    wartosc: (k: string) => { const v = wart.get(k); return typeof v === "string" ? v : undefined; },
    lista: (k: string) => { const v = wart.get(k); return typeof v === "string" ? v.split(",").map((s) => s.trim()).filter(Boolean) : undefined; },
  };
}
export type Argumenty = ReturnType<typeof argumenty>;

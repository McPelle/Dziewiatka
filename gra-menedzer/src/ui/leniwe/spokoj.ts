// Punkt 35 (start na iPhonie): „spokój” po pokazaniu menu — tło 3D menu (three.js, scena stadionu, otoczenie OSM, kompilacja
// shaderów: ok. 2 s pracy wątku na telefonie) startuje dopiero, gdy dane gry są wczytane i wątek jest bezczynny. Wcześniej
// ruszało 0,4 s po menu i przez ok. 2 s blokowało dotyk „Nowa kariera” / „Kontynuuj” (pomiar: scripts/paczka-p7/start.cjs).
// Do tego czasu menu pokazuje ostatni kadr stadionu (TloMenuZKadru) — wygląda tak samo. Na natywnym bez DOM: zwykły setTimeout.
export function poBezczynnosci(minMs = 0, limitMs = 2500): Promise<void> {
  return new Promise((ok) => {
    const ric = typeof window !== "undefined" ? (window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback : undefined;
    setTimeout(() => (ric ? ric(() => ok(), { timeout: limitMs }) : ok()), minMs);
  });
}

/** Czeka na dane gry (te same obietnice co App — nic nie wczytuje się dwa razy), potem na bezczynność wątku. */
export function poSpokoju(wczytajDane: () => Promise<unknown>, minMs = 600): Promise<void> {
  return wczytajDane().catch(() => undefined).then(() => poBezczynnosci(minMs));
}

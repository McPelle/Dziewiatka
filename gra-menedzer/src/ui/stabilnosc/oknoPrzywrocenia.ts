// 2.1.22 (sesja 2): po nieoczekiwanym restarcie strony (iOS ubija kartę — pamięć, WebGL) gra wraca nie tylko na zakładkę
// (wznowienie.ts), ale i do OTWARTEGO OKNA: podgląd klubu albo profil zawodnika. Okna zgłaszają się przy otwarciu i zamknięciu;
// App po wznowieniu kariery pokazuje to samo okno. sessionStorage (przeładowanie tej samej karty) + localStorage z limitem
// 10 minut (PWA na iPhonie po ubiciu startuje w nowej sesji). Bez react-native — testowalne w Node.
export type OknoGry = { typ: "klub" | "zawodnik"; id: string; t: number };
const KLUCZ = "dz_okno", WAZNE_MS = 10 * 60 * 1000;
const magazyny = (): Storage[] => { const out: Storage[] = []; try { if (typeof window !== "undefined") { if (window.sessionStorage) out.push(window.sessionStorage); if (window.localStorage) out.push(window.localStorage); } } catch { /* prywatny tryb */ } return out; };
const stos: OknoGry[] = [];
function zapisz() { const w = stos[stos.length - 1]; for (const m of magazyny()) { try { if (w) m.setItem(KLUCZ, JSON.stringify(w)); else m.removeItem(KLUCZ); } catch { /* */ } } }
/** Okno się otworzyło — zwraca funkcję zamknięcia (wołać przy zamknięciu / odmontowaniu). */
export function oknoOtwarte(typ: OknoGry["typ"], id: string): () => void {
  const w: OknoGry = { typ, id, t: Date.now() }; stos.push(w); zapisz();
  return () => { const i = stos.lastIndexOf(w); if (i >= 0) stos.splice(i, 1); zapisz(); };
}
/** Raz po starcie strony: okno do przywrócenia (i zapomnienie go — przywracamy tylko raz). */
export function oknoDoPrzywrocenia(teraz = Date.now()): OknoGry | null {
  let w: OknoGry | null = null;
  for (const m of magazyny()) { try { const v = JSON.parse(m.getItem(KLUCZ) ?? "null"); if (v && (v.typ === "klub" || v.typ === "zawodnik") && typeof v.id === "string" && teraz - (v.t ?? 0) < WAZNE_MS) { w = v; break; } } catch { /* */ } }
  for (const m of magazyny()) { try { m.removeItem(KLUCZ); } catch { /* */ } }
  return w;
}
/** Świadome wyjście z kariery — nic nie przywracamy. */
export function zapomnijOkna() { stos.length = 0; zapisz(); }

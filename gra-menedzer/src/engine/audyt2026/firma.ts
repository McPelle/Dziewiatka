// Audyt 2026 r5 — nazwa firmy (sponsora, wykonawcy) w zdaniu z rzeczownikiem „firma” w odpowiednim przypadku:
// „od firmy Tartak Nowak”, „z firmą Bud-Mat”, ale „od Firmy Remontowej”, „z Firmą Brukarską” (nazwa już zaczyna się od „Firma”).
// Moduł liść — bez importów.
type Przyp = "mian" | "dop" | "narz" | "miejsc";
const SLOWO: Record<Przyp, string> = { mian: "Firma", dop: "firmy", narz: "firmą", miejsc: "firmie" };
const FIRMA: Record<Przyp, string> = { mian: "Firma", dop: "Firmy", narz: "Firmą", miejsc: "Firmie" };
// przymiotnik po „Firma” (Remontowa, Brukarska, Budowlana…) — żeńska odmiana przymiotnika
const PRZYM: Record<Przyp, (w: string) => string> = {
  mian: (w) => w,
  dop: (w) => w.replace(/([kg])a$/, "$1iej").replace(/a$/, "ej"),
  narz: (w) => w.replace(/a$/, "ą"),
  miejsc: (w) => w.replace(/([kg])a$/, "$1iej").replace(/a$/, "ej"),
};
/** „firmy X” / „Firmy Remontowej” itd. — gotowy fragment do wstawienia po przyimku. */
export function zFirma(nazwa: string, p: Przyp): string {
  const m = /^Firma\s+(\S+)(.*)$/.exec(nazwa);
  if (!m) return `${SLOWO[p]} ${nazwa}`;
  const przym = /^[A-ZŁŚŻĆŹ][a-ząęółśżźćń]+a$/.test(m[1]) && /(ska|cka|dzka|owa|na|ia|wa)$/.test(m[1]) ? PRZYM[p](m[1]) : m[1];
  return `${FIRMA[p]} ${przym}${m[2]}`;
}

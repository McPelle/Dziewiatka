// Ekran Sponsorzy — pełny moduł w src/ui/sponsorzy/EkranSponsorow.tsx (oferty, negocjacje, umowy, sprawy, obsługa,
// raporty ekwiwalentu, przepisy, historia). Ten plik zostaje jako stały punkt importu (Wiecej, WidokKlubu).
import type { StanGry } from "../engine/types";
import { EkranSponsorow } from "./sponsorzy/EkranSponsorow";

export function Sponsorzy({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  return <EkranSponsorow s={s} odswiez={odswiez} />;
}

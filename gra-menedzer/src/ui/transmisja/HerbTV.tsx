// Herb klubu na grafice transmisji (belki, plansze, karty) — JEDYNE miejsce rysowania herbu w oprawie TV.
// Zasada (decyzja gracza 22.12.2026, sesja 7): herb ZAWSZE sam, bez tła — żadnych kółek, bloków, ramek ani poświaty w barwach
// klubu pod herbem; stoi wprost na tle planszy, tak jak na belce wyniku. Pilnuje tego tester parytetu (sekcja 204).
import { Herb } from "../Herb";
import type { Klub } from "../../engine/types";

export function HerbTV({ klub, rozmiar }: { klub: Klub; rozmiar: number }) {
  return <Herb klub={klub} rozmiar={rozmiar} bezPoswiaty />;
}

// P10: kontekst „treść arkusza” (ds/arkusz → ArkuszEkranu). Karty sekcji (komponenty → Sekcja, ds/arkusz → KartaArkusza) czytają go
// i w arkuszu nie dokładają własnych marginesów bocznych — arkusz ma już padding (koniec „karty w karcie” z przesuniętą krawędzią).
// Osobny mały plik bez zależności — importują go i komponenty.tsx, i ds/arkusz.tsx (bez cyklu importów).
import { createContext, useContext } from "react";

const WArkuszu = createContext(false);
export const DostawcaArkusza = WArkuszu.Provider;
export const useWArkuszu = (): boolean => useContext(WArkuszu);

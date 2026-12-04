// Zdarzenia klubowe — katalog (kilkaset sytuacji z życia klubu) + silnik dzienny. Szczegóły: ../README.md.
import { zarejestrujZdarzenia } from "./silnik";
import { ZD_WLADZE } from "./wladze";

zarejestrujZdarzenia([...ZD_WLADZE]);

export { zdarzeniaDnia, katalogZdarzen, defZdarzenia, terminyZdarzen, doKroniki, przytnijKronike, pasuje, budujXZ, CD_DOMYSLNY, type ApiStudia, type WpisKalendarzaZycia } from "./silnik";
export { NAZWA_KAT, type DefZd, type KatZd, type XZ } from "./typy";

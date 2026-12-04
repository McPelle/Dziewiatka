// Zdarzenia klubowe — katalog (kilkaset sytuacji z życia klubu) + silnik dzienny. Szczegóły: ../README.md.
import { ZD_KIBICE } from "./kibice";
import { ZD_NIZSZE } from "./nizsze";
import { ZD_ROK } from "./rok";
import { zarejestrujZdarzenia } from "./silnik";
import { ZD_SPOLECZNOSC } from "./spolecznosc";
import { ZD_SPONSORZY_MEDIA } from "./sponsorzyMedia";
import { ZD_SZATNIA } from "./szatnia";
import { ZD_WIECEJ } from "./wiecej";
import { ZD_WLADZE } from "./wladze";

zarejestrujZdarzenia([...ZD_WLADZE, ...ZD_KIBICE, ...ZD_SPOLECZNOSC, ...ZD_SPONSORZY_MEDIA, ...ZD_SZATNIA, ...ZD_NIZSZE, ...ZD_ROK, ...ZD_WIECEJ]);

export { zdarzeniaDnia, katalogZdarzen, defZdarzenia, terminyZdarzen, doKroniki, przytnijKronike, pasuje, budujXZ, CD_DOMYSLNY, type ApiStudia, type WpisKalendarzaZycia } from "./silnik";
export { NAZWA_KAT, type DefZd, type KatZd, type XZ } from "./typy";
export { urodzinyZawodnika } from "./szatnia";

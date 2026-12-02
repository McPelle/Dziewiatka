import { dateKolejki, kalendarzSzczebla } from "../src/engine/kalendarz";
const k = kalendarzSzczebla("PKO BP Ekstraklasa", 1);
console.log(Array.from({length:34},(_,i)=>dateKolejki(2026,34,i,k).toLocaleDateString("pl")).join(" | "));
import { oknoFifa } from "../src/engine/realia5";
console.log(Array.from({length:34},(_,r)=>oknoFifa(r,34,2026)).map((x,i)=>x?`${i}:${x}`:"").filter(Boolean));

import { nowaGra } from "../src/engine/swiat";
import { rozpocznijKariere, zagrajKolejke, nowySezon } from "../src/engine/sezon";
import { kwalifikacjaEuropejska } from "../src/engine/europa";
const s = nowaGra("Test");
rozpocznijKariere(s, s.ligi[0].kluby[0]);
for (let i = 0; i < 2; i++) { while (!s.koniecSezonu && !s.zwolniony) zagrajKolejke(s); if (s.zwolniony) break; nowySezon(s); }
console.log(s.wiadomosci.filter(w => /Młodzieżowiec|Europ|Ligi Mistrz|Konferencji/.test(w.tekst)).map(w => w.tekst).slice(0, 8));
const kasy = s.ligi[0].kluby.map(id => s.kluby[id].kasa); console.log("kasy ESA", Math.min(...kasy)|0, Math.max(...kasy)|0);
for (const [m, pp, ms] of [[1,false,undefined],[2,false,undefined],[3,false,5],[4,false,5],[5,false,5],[3,false,2],[4,false,2],[5,false,2],[6,false,2],[3,false,3],[4,false,3],[5,false,3]] as const) console.log(m, ms, kwalifikacjaEuropejska(1, m, pp, ms));
console.log("wolni", s.wolni.length, "zaw", Object.keys(s.zawodnicy).length, "kluby", Object.keys(s.kluby).length, "KB", (JSON.stringify(s).length/1024)|0);
import { nowaEuropa } from "../src/engine/europa";
for (const r of ["LM","LE","LK"] as const) console.log(r, nowaEuropa(s, r).harmonogram.join(","));
console.log("europa", JSON.stringify(s.europa?.sciezka?.map(x=>x.nazwa+" "+x.wynik)));

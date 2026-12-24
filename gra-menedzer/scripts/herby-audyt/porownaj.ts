import "../testy-gry/srodowisko";
import "../herby-brakujace/png";
import {SCIEZKI} from "../../src/data/sciezki";
import {kluczHerbu} from "../../src/ui/herbKlucz";
import {HERB_PO_NAZWIE} from "../../src/data/herbyNazwy";
import {HERBY_DODATKOWE} from "../../src/data/herbyZagraniczne";
import {HERBY} from "../../src/data/herby";
import {existsSync, readFileSync,writeFileSync} from "node:fs";
const lista=new Set(readFileSync(process.argv[2],"utf8").trim().split(/\r?\n/).slice(1).map(l=>l.split(";")[0]));
const map=new Map<string,Set<string>>();
for(const sc of SCIEZKI)for(const l of sc.ligi)for(const k of l.kluby){
 const kl=kluczHerbu(k);
 const uri=kl && (HERBY[kl] as unknown as {uri?:string})?.uri;
 const zest=map.get(k.nazwa)??new Set<string>();
 zest.add(kl && uri && existsSync(uri)?kl:"");map.set(k.nazwa,zest);
}
const brak=[...map].filter(([n,s])=>s.has("")).map(([n])=>n);
const nazwy=Object.keys({...HERB_PO_NAZWIE,...HERBY_DODATKOWE});
const norm=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l").replace(/\b(ks|lks|uks|lzs|mks|gks|glks|kp|ts|ap|sk|fc|kks|gts|mlks)\b/g,"").replace(/[^a-z0-9]/g,"");
const kand=brak.map(n=>[n,nazwy.filter(m=>norm(n)===norm(m))]).filter(([,h])=>h.length);
const wyn={sciezki:SCIEZKI.length,liczba:map.size,brak,inne:brak.filter(n=>!lista.has(n)),rozpoznane:[...lista].filter(n=>!brak.includes(n)).map(n=>[n,[...(map.get(n)??[])]]),kand};
writeFileSync(process.argv[3],JSON.stringify(wyn,null,2));console.log(JSON.stringify({...wyn,brak:brak.length,inne:wyn.inne.slice(0,10),rozpoznane:wyn.rozpoznane.slice(0,10),kand:kand.slice(0,12)}));

import { nowaGra } from "../../src/engine/swiat";
const s = nowaGra("T"); for (const l of s.ligi.slice(0, 9)) console.log(l.poziom, l.nazwa, "|", l.kluby.slice(0, 6).map((id) => `${s.kluby[id].nazwa}=${s.kluby[id].skrot}`).join(", "));
console.log(s.sciezka, s.sezon, s.kolejka);

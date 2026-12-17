// Punkt 35 (start na iPhonie): tysiące modułów obrazów (herby, logotypy) w paczce startowej — każdy jako osobna funkcja Metro
//   __d(function(g,r,i,a,m,e,d){"use strict";m.exports={uri:"./assets/…png",width:243,height:266,toString(){return this.uri}}},2078,[]);
// Przy starcie silnik JS kompiluje i wykonuje KAŻDĄ z ok. 8000 takich funkcji (ok. 240 ms na iPhonie przy CPU 4× wolniejszym, 1,6 MB
// kodu). Zamieniamy je na jedną tablicę i JEDNĄ wspólną funkcję fabryki (kompilowaną raz) — moduły mają te same numery, te same
// eksporty ({uri, width, height, toString}) i nadal są wykonywane dopiero przy pierwszym require. Wzorzec ścisły: moduł o innym
// kształcie zostaje bez zmian. Tylko web (paczka strony) — aplikacja natywna ładuje obrazy przez Metro po swojemu.
const WZOR = /__d\(function\((\w+),(\w+),(\w+),(\w+),(\w+),(\w+),(\w+)\)\{"use strict";\5\.exports=\{uri:("(?:[^"\\]|\\.)*"),width:(\d+(?:\.\d+)?),height:(\d+(?:\.\d+)?),toString\(\)\{return this\.uri\}\}\},(\d+),\[\]\);/g;

/** Zwraca { js, ile } — js z modułami obrazów zebranymi w jedną definicję (w miejscu pierwszego z nich). */
export function kompaktujAssety(js) {
  const wpisy = []; let pierwszy = -1;
  const bez = js.replace(WZOR, (m, g, r, i, a, mm, e, d, uri, w, h, id, off) => { if (pierwszy < 0) pierwszy = off; wpisy.push(`[${id},${uri},${w},${h}]`); return ""; });
  if (wpisy.length < 50) return { js, ile: 0 };
  // pierwszy wpis stoi w miejscu pierwszego modułu: kolejność __d nie ma znaczenia (rejestracja), ale nic nie wołane wcześniej
  const blok = `(function(L){var f=function(x){return function(g,r,i,a,m){m.exports={uri:x[1],width:x[2],height:x[3],toString(){return this.uri}}}};for(var j=0;j<L.length;j++)__d(f(L[j]),L[j][0],[])})([${wpisy.join(",")}]);`;
  return { js: bez.slice(0, pierwszy) + blok + bez.slice(pierwszy), ile: wpisy.length };
}

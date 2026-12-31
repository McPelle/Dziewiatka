// Pojemność trybun 3D a dane: liczy PRAWDZIWE miejsca w scenie (punkty miejsc z zbudujTrybuny — co 0,55 m w każdym rzędzie,
// boki + narożniki) dla klubów z pucharów UEFA (pojemność z danych) i polskich klubów (pojemnoscKlubu), tymi samymi
// funkcjami co stadion3d.ts (ksztaltStadionu → ksztaltOgolny, ksztaltZDachami, zbudujTrybuny). Cel: 3D = dane ±10%.
//   npx tsx scripts/stadiony-dane/pojemnosc3d.ts [--min 5000] [--lista] [--klub "Real Madryt"]
import "../testy-gry/srodowisko";
import * as THREE from "three";
import { SCIEZKI } from "../../src/data/sciezki";
import { pojemnoscKlubu } from "../../src/data/pojemnosci";
import { klubyEuropejskie } from "../../src/data/kluby-europejskie";
import { ksztaltStadionu } from "../../src/data/ksztaltyStadionow";
import { ksztaltOgolny, ksztaltZDachami } from "../../src/ui/three/ksztaltTrybun";
import { zbudujTrybuny } from "../../src/ui/three/trybuny3d";
import type { Klub } from "../../src/engine/types";

(globalThis as any).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => undefined, set: () => true }) }) };
import {ksztaltRealny} from '../../src/ui/three/ksztaltTrybun';
import assert from 'node:assert/strict';
import { rozlozWidownie } from "../../src/ui/three/rozlozWidownie";
for(const nazwa of ["Lech Poznań","Lechia Gdańsk","Arka Gdynia","Legia Warszawa"]) {
 const klub = {nazwa,poziom: 2, pojemnosc:pojemnoscKlubu(nazwa)!,obiekty:{}} as Klub;
 const ks = ksztaltZDachami(ksztaltRealny(klub)??ksztaltOgolny(klub,"#aaa","#fff"),klub);
 for(const lekka of [true,false]){
 const tr=zbudujTrybuny(ks,klub.pojemnosc,new THREE.MeshBasicMaterial(),{lekka,snieg:false,kol1:"#333",kol2:"#aaa",y0:1.2},7);
 const z=tr.miejsca, n=z.reduce((a,m)=>a+(m.dolne.length+m.gorne.length)/3,0);
 const limit=lekka?9000:22000; /* zachowanie przy limicie mniejszym niż widownia (dawne limity profili); dziś profile mieszczą komplet */
 assert(n>0);
 function plan(ile:number){
   let seed=7;
   return rozlozWidownie(z,ile,limit,105,68,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
 }
 for(const ile of [0,Math.floor(n*.1),Math.round(n*.8),n]){
   const w=plan(ile);
   const stare=plan(Math.min(ile,limit));
   if(ile<=limit) assert.deepEqual(w,stare);
   const licz=(p:typeof w)=>p.reduce((a,m)=>a+m.dol.length+m.gor.length,0);
   assert.equal(licz(w),Math.min(ile,limit));
   for(const [j,m] of w.entries()) for(const [ls,k] of [[m.dol,z[j].dolne],[m.gor,z[j].gorne]] as const) {
     assert.equal(new Set(ls).size,ls.length);
     assert(ls.every(i=>i>=0 && i<k.length/3));
   }
   if(ile===n || ile===Math.round(n*.8)){
    if(nazwa==="Lech Poznań" && ile===Math.round(n*.8)) { const x=z.findIndex(v=>v.klucz==="X"); assert(x>=0); assert(w[x].gor.length+w[x].dol.length>0); }
    const str=(p:typeof w)=>p.map((m,i)=>z[i].klucz+"="+(m.dol.length+m.gor.length)).join(" ");
    console.log(nazwa,limit,n,ile,str(stare),"→",str(w));
    if(ile===n) z.forEach((v,j)=>{if((v.dolne.length+v.gorne.length)/3>n*.05)assert(w[j].dol.length+w[j].gor.length>0)});
   }
 }
 // pas buforowy: od ostatniego gościa do pierwszego gospodarza za tą samą bramką co najmniej szerokość pasa (5,5 m, kosa 11 m); mecz zgody — bez pasa
 for(const bufor of [5.5,11]) for(const f of [.6,.8]){
   let seed=7; const gosc=Math.min(900,Math.round(n*.05)), w=rozlozWidownie(z,Math.round(n*f),limit,105,68,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),{mlyn:1500,goscie:gosc,bufor});
   const h:number[]=[]; w.forEach((m,j)=>{ if(z[j].klucz!=="W"&&z[j].klucz!=="E") return; for(const [l,k] of [[m.dol,z[j].dolne],[m.gor,z[j].gorne]] as const) for(const i of l) if(k[i*3]>0) h.push(k[i*3+2]+k[i*3+1]*.5); });
   h.sort((x,y)=>x-y); let luka=0; for(let i=1;i<h.length;i++) luka=Math.max(luka,h[i]-h[i-1]);
   assert(luka>=bufor-1, `${nazwa}: pas buforowy ${luka.toFixed(1)} m zamiast ${bufor}`); console.log(nazwa,limit,`frekwencja ${f*100}%, pas buforowy ${luka.toFixed(1)} m (${bufor})`);
 }
 tr.grupa.traverse(o=>{(o as THREE.Mesh).geometry?.dispose()});
 }
}

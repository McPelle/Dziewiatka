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
for(const nazwa of ['Lechia Gdańsk','Arka Gdynia','Czarni Połaniec','Legia Warszawa']) {
 const klub = {nazwa,poziom: 2, pojemnosc:pojemnoscKlubu(nazwa)!,obiekty:{}} as Klub;
 const ks = ksztaltZDachami(ksztaltRealny(klub)??ksztaltOgolny(klub,'#aaa','#fff'),klub);
 assert.equal(!!(ks as typeof ks & {bursztyn?: boolean}).bursztyn,nazwa==='Lechia Gdańsk');
 for(const lekka of [true,false]){
 const tr=zbudujTrybuny(ks,klub.pojemnosc,new THREE.MeshBasicMaterial(),{lekka,snieg:false,kol1:'#333',kol2:'#aaa',y0:1.2},7);
 const n=tr.miejsca.reduce((a,m)=>a+(m.dolne.length+m.gorne.length)/3,0);
 let szczyt=0, w=0;
 tr.grupa.traverse(o=>{const m=o as THREE.Mesh;if(!m.geometry)return;
 for(const a of Object.values(m.geometry.attributes)) for(const val of a.array)assert(Number.isFinite(val));
 if(m.name.startsWith('trybuna:')){m.geometry.computeBoundingBox();szczyt=Math.max(szczyt,m.geometry.boundingBox!.max.y);w+=m.geometry.attributes.position.count}
 m.geometry.dispose()});
 console.log(nazwa,lekka?'mobilny':'pełny',klub.pojemnosc,n,szczyt.toFixed(2),w);
 assert(n>0&&w>0);
 }
}

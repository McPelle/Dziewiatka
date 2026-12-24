import "../testy-gry/srodowisko";
import "../herby-brakujace/png";
import assert from "node:assert/strict";
import {podgrzejHerby3D, opisCelu} from "../../src/ui/three/herb3d";
async function test(){
 const k={nazwa:"Klub próbny",id:"test"};
 const herb=(w:string)=>({klub:{...k,herbWlasny:"data:image/png;base64,"+w}});
 const a=herb("AAAA"),b=herb("BBBB");
 assert.notEqual(opisCelu(a),opisCelu(b));
 assert.equal(opisCelu(a),opisCelu(herb("AAAA")));
 assert.notEqual(opisCelu({klub:{...k,zalozony:1920}}),opisCelu({klub:{...k,zalozony:1999}}));
 let proby=0;
 const oryginal=Object.getOwnPropertyDescriptor(globalThis,"document");
 try{
  Object.defineProperty(globalThis,"document",{configurable:true,value:{createElement(){proby++;return {getContext:()=>null}}}});
  await Promise.all([podgrzejHerby3D([a]),podgrzejHerby3D([a])]);
  assert.equal(proby,1);
  await podgrzejHerby3D([a]);assert.equal(proby,2);
 }finally{
  if(oryginal)Object.defineProperty(globalThis,"document",oryginal);
  else Reflect.deleteProperty(globalThis,"document");
 }
 console.log("OK · różne pliki tej samej długości, powtórzenie pliku, zmiana roku, wspólne ładowanie i ponowienie po błędzie");
}
test().catch(e=>{console.error(e);process.exitCode=1});

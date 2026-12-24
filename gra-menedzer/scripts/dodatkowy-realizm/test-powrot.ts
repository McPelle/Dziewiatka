import * as T from "three";
import assert from "node:assert/strict";
import {nowyOperator,krokOperatora,kadrTransmisji} from "../../src/ui/three/realizm3d/operatorTV";
const trasy = {
 obrona: [[0,18,4,0],[1,51,0,1.3],[2.5,12,8,2]],
 wybicie: [[0,25,-20,0],[1.2,50,0,4],[3.6,-25,-14,10]],
 zwrot: [[0,-24,0,0],[1,6,0,1],[2,-22,5,0.5]],
 skrzydlo: [[0,32,-32,0],[1.3,46,0,6],[2.5,32,-32,4]],
 poprzeczka: [[0,33,12,0],[0.8,52.4,0,2],[2,24,16,5]],
 kontra: [[0,-8,27,0],[1.4,29,6,3],[3.1,-19,-10,6]],
};
for(const [nazwa,trasa] of Object.entries(trasy)){
 let out=0,total=0,worst=0,edge=0;
 for(const aspect of [1.6,16/9,2.17])for(const fps of [24,34,60])for(const sign of [-1,1]){
 const op=nowyOperator(),cam=new T.PerspectiveCamera(20,aspect,.1,500),cel=new T.Vector3(),p=new T.Vector3(),dt=1/fps;
 const [start,odbicie,koniec]=trasa;
 for(let i=0;i<=Math.ceil((koniec[0]+1)*fps);i++){
 const t=i*dt,[a,b]=t<odbicie[0]?[start,odbicie]:[odbicie,koniec];
 const u=Math.min(1,(t-a[0])/(b[0]-a[0])),bx=sign*(a[1]+(b[1]-a[1])*u),bz=a[2]+(b[2]-a[2])*u,by=.11+4*b[3]*u*(1-u);
 krokOperatora(op,dt,bx,bz,{tv:true});assert(!op.ciecie);
 const k=kadrTransmisji(op.x,op.z,aspect,105,68,op.vx,op.vz,by);
 cam.position.lerp(p.set(k.x,k.y,k.z),i?1-Math.exp(-dt*2.2):1);
 cel.lerp(p.set(k.celX,0,k.celZ),i?1-Math.exp(-dt*12):1);
 if(!i || Math.abs(cam.fov-k.fov)>.02)cam.fov+=(k.fov-cam.fov)*(i?Math.min(1,dt*6):1);
 cam.lookAt(cel);cam.updateMatrixWorld();cam.updateProjectionMatrix();
 p.set(bx,by,bz).project(cam);
 const r=Math.max(Math.abs(p.x),Math.abs(p.y));assert(Number.isFinite(r));total++;if(r>1)out++;if(r>.91)edge++;worst=Math.max(worst,r);
 }}
 console.log(nazwa,total,out,edge,worst.toFixed(3));
 assert.equal(out,0); assert.equal(edge,0);
}
// Po wybiciu do autu ustawienie do rożnego nie może przenieść rozpędu kamery.
for(const fps of [24,34,60])for(const znak of [-1,1]){
 const op=nowyOperator();
 for(let i=0;i<fps;i++)krokOperatora(op,1/fps,znak*(12+24*i/fps),3+i/fps*8,{tv:true});
 krokOperatora(op,1/fps,-znak*52.5,34,{tv:true});
 assert(op.ciecie); assert.deepEqual([op.vx,op.vz,op.bvx,op.bvz],[0,0,0,0]);
 const po=kadrTransmisji(op.x,op.z,2.17,105,68,op.vx,op.vz,.11);
 assert(znak*po.celX<0);
 krokOperatora(op,1/fps,-znak*52.5,34,{tv:true});assert(!op.ciecie);
 for(const h of [.11,1.8,3])assert.equal(kadrTransmisji(op.x,op.z,2.17,105,68,0,0,h).fov,po.fov);
}
console.log("OK · 6 wznowień, 18 kontroli stałego zoomu");

import * as T from "three";
import assert from "node:assert/strict";
import {nowyOperator,krokOperatora,kadrTransmisji} from "../../src/ui/three/realizm3d/operatorTV";
for(const aspect of [1.6,16/9,2.17])for(const fps of [24,60]){
 let out=0,edge=0,total=0,goal=0,goalN=0,free=0,worst=0;
 for(const sign of [-1,1]) for(const [x,z,X,Z,h,czas] of [
 [0,0,52.5,0,1.3,1.6],[42,-34,47,5,6,1.8],[42,34,47,-5,6,1.8],
 [-8,-32,12,32,8,2.5],[-8,32,12,-32,8,2.5],[30,12,52.5,0,2,0.8],
 [15,-20,42,-5,0,4],[12,20,42,4,0,4]]){
 const op=nowyOperator(),cam=new T.PerspectiveCamera(20,aspect,.1,500),cel=new T.Vector3(),p=new T.Vector3(),dt=1/fps;
 for(let i=0;i<=Math.ceil(czas*fps);i++){
 const u=Math.min(1,i*dt/czas),bx=sign*(x+(X-x)*u),bz=z+(Z-z)*u,by=.11+4*h*u*(1-u);
 krokOperatora(op,dt,bx,bz,{tv:true});
 const k=kadrTransmisji(op.x,op.z,aspect,105,68,op.vx,op.vz,by);
 cam.position.lerp(p.set(k.x,k.y,k.z),i?1-Math.exp(-dt*2.2):1);
 cel.lerp(p.set(k.celX,0,k.celZ),i?1-Math.exp(-dt*12):1);
 cam.fov+=(k.fov-cam.fov)*(i?Math.min(1,dt*6):1);
 cam.lookAt(cel);cam.updateMatrixWorld();cam.updateProjectionMatrix();
 p.set(bx,by,bz).project(cam);
 const a=Math.max(Math.abs(p.x),Math.abs(p.y));assert(Number.isFinite(a));total++;if(a>1)out++;if(a>.91)edge++;worst=Math.max(worst,a);
 if(bx*sign>=37&&Math.abs(bz)<14){goalN++;p.set(52.5*sign,1,0).project(cam);if(Math.max(Math.abs(p.x),Math.abs(p.y))<1)goal++}
 p.set(bx-5*sign,1,bz*.7).project(cam);if(Math.max(Math.abs(p.x),Math.abs(p.y))<=1)free++;
 }}
 console.log(aspect.toFixed(2),fps,{total,out,edge,worst:worst.toFixed(2),goal,goalN,free});
 assert.equal(out,0); assert.equal(edge,0); assert.equal(free,total); assert(goal>=goalN*0.99);
}

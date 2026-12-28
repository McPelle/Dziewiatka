// Z dwóch plików GLB Dziewiątki robi jeden lekki pakiet: siatka LOD + szkielet 23 kości + wybrane klipy.
import fs from 'fs';
const rd=f=>{const b=fs.readFileSync(f),n=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+n));return{g,bin:b.subarray(28+n)}};
const T={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},N={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
const acc=(m,i)=>{const a=m.g.accessors[i],v=m.g.bufferViews[a.bufferView],C=T[a.componentType],c=N[a.type],s=C.BYTES_PER_ELEMENT,st=v.byteStride||s*c,o=(v.byteOffset||0)+(a.byteOffset||0),out=new Float32Array(a.count*c),dv=new DataView(m.bin.buffer,m.bin.byteOffset);
 const g={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType],k=a.normalized?{5120:127,5121:255,5122:32767,5123:65535}[a.componentType]:1;
 for(let i=0;i<a.count;i++)for(let j=0;j<c;j++)out[i*c+j]=dv[g](o+i*st+j*s,true)/k;return out};
const M=rd(process.argv[2]),S=rd(process.argv[3]),b64=t=>Buffer.from(t.buffer,t.byteOffset,t.byteLength).toString('base64');
const J=M.g.skins[0].joints,nm=i=>M.g.nodes[i].name,par={};M.g.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>par[c]=i));
const finger=/^(index|middle|ring|pinky|thumb)_/;const keep=J.filter(j=>!finger.test(nm(j))),order=[];
const vis=j=>{order.push(j);(M.g.nodes[j].children||[]).filter(c=>keep.includes(c)).forEach(vis)};vis(keep.find(j=>nm(j)==='Root'));
const idx=Object.fromEntries(order.map((j,i)=>[nm(j),i])),remap=J.map(j=>{let k=j;while(!(nm(k) in idx))k=par[k];return idx[nm(k)]});
const ibm=acc(M,M.g.skins[0].inverseBindMatrices),ib=new Float32Array(order.length*16);order.forEach((j,i)=>ib.set(ibm.subarray(J.indexOf(j)*16,J.indexOf(j)*16+16),i*16));
const bones=order.map(j=>{const n=M.g.nodes[j];return[nm(j),par[j]in par||keep.includes(par[j])?(idx[nm(par[j])]??-1):-1,n.translation||[0,0,0],n.rotation||[0,0,0,1]]});
const prims=[];for(const me of M.g.meshes)for(const p of me.primitives){const name=M.g.materials[p.material].name;const HD={Skora:0,Przedramie:1,Dlonie:2,Koszulka:4,Spodenki:5,Getry:6,Skarpety:7,Wlosy:9,Oczy:10};if(!(['SkoraLod','StrojLod'].includes(name)||name in HD)||prims.filter(q=>q.n===name).length)continue;
 const P=acc(M,p.attributes.POSITION),U=acc(M,p.attributes.TEXCOORD_0),Nn=acc(M,p.attributes.NORMAL),ji=acc(M,p.attributes.JOINTS_0),jw=acc(M,p.attributes.WEIGHTS_0),I=acc(M,p.indices),n=P.length/3,cz=p.attributes._CZESC!=null?acc(M,p.attributes._CZESC):new Float32Array(n);
 let mx=0;for(const v of P)mx=Math.max(mx,Math.abs(v));const JI=new Uint8Array(n*4),JW=new Uint8Array(n*4);for(let i=0;i<n;i++){let s=0;for(let k=0;k<4;k++){JI[i*4+k]=remap[ji[i*4+k]];JW[i*4+k]=Math.round(jw[i*4+k]*255);s+=JW[i*4+k]}JW[i*4]+=255-s}
 // położenie w pozie wiązania (do ustalenia części)
 const st={};for(let i=0;i<n;i++){let x=0,y=0,z=0;for(let k=0;k<4;k++){const w=jw[i*4+k];if(!w)continue;}const c=cz[i];(st[c]??=[0,1e9,-1e9]);st[c][0]++;st[c][1]=Math.min(st[c][1],P[i*3+1]);st[c][2]=Math.max(st[c][2],P[i*3+1])}
 console.log(name,n,I.length/3,'max',mx.toFixed(3),'czesci',JSON.stringify(Object.fromEntries(Object.entries(st).map(([k,v])=>[k,v.map(x=>+x.toFixed(2))]))));
 if(name in HD)cz.fill(HD[name]);prims.push({n:name,s:mx,P:b64(Int16Array.from(P,v=>Math.round(v/mx*32767))),N:b64(Int8Array.from(Nn,v=>Math.round(v*127))),U:b64(Uint16Array.from(U,v=>Math.round(Math.max(0,Math.min(1,v))*65535))),ji:b64(JI),jw:b64(JW),c:b64(Uint8Array.from(cz)),I:b64(Uint16Array.from(I))})}
const FPS=24,want={M:'trucht sprint biegTylem stoi strzal podanie glowka wslizg aut chod krokBocznyL krokBocznyP sprintLukL sprintLukP podanieGorne bramkarzGotowy paradaL paradaP paradaNiskaL paradaNiskaP paradaWysokaL paradaWysokaP radoscSkok radoscPiesc radoscKolana radoscSamolot przyjecieKlatka zwod zwrot hamowanie klaszcze lezy',S:'strzalPodbicie strzalWewnetrzna strzalWolej strzalPrzewrotka podanieKrotkie podanieDlugie przekladankaL przekladankaP zwodCialemL zwodCialemP barkWBarkL barkWBarkP upadekFaul wstawaniePlecy radoscSlizgKolana radoscNiebo radoscTaniec bramkarzWykop bramkarzWyrzut bramkarzChwytNiski bramkarzChwytKlatka bramkarzPiastkowanie prowadzenie sedziaGwizdek sedziaKartka'};
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qv=(q,v)=>{const[x,y,z,w]=q,tx=2*(y*v[2]-z*v[1]),ty=2*(z*v[0]-x*v[2]),tz=2*(x*v[1]-y*v[0]);return[v[0]+w*tx+y*tz-z*ty,v[1]+w*ty+z*tx-x*tz,v[2]+w*tz+x*ty-y*tx]};
const clips={},rep=[];for(const[k,m]of[['M',M],['S',S]])for(const name of want[k].split(' ')){const a=m.g.animations.find(x=>x.name===name);if(!a){console.log('BRAK',name);continue}
 let d=0;const tr={};for(const c of a.channels){const s=a.samplers[c.sampler],t=acc(m,s.input),v=acc(m,s.output);d=Math.max(d,t[t.length-1]);tr[m.g.nodes[c.target.node].name+'.'+c.target.path[0]]=[t,v]}
 const n=Math.max(2,Math.round(d*FPS)+1),Q=new Int16Array(n*order.length*4),R=new Float32Array(n*3),ft=[];
 for(let f=0;f<n;f++){const t=d*f/(n-1),sm=(key,c,def)=>{const x=tr[key];if(!x)return def;const[ts,v]=x;let i=0;while(i<ts.length-2&&ts[i+1]<t)i++;if(ts.length<2)return[...v.subarray(0,c)];const u=Math.max(0,Math.min(1,(t-ts[i])/((ts[i+1]-ts[i])||1)));let A=[...v.subarray(i*c,i*c+c)],B=[...v.subarray(i*c+c,i*c+2*c)];if(c===4&&A.reduce((s,q,z)=>s+q*B[z],0)<0)B=B.map(q=>-q);let o=A.map((q,z)=>q+(B[z]-q)*u);if(c===4){const l=Math.hypot(...o);o=o.map(q=>q/l)}return o};
  const W=[];bones.forEach((b,i)=>{const q=sm(b[0]+'.r',4,b[3]),p=(b[0]==='pelvis'||b[0]==='Root')?sm(b[0]+'.t',3,b[2]):b[2];q.forEach((v,z)=>Q[(f*order.length+i)*4+z]=Math.round(v*32767));const pa=b[1]>=0?W[b[1]]:{q:[0,0,0,1],p:[0,0,0]},r=qv(pa.q,p);W[i]={q:qm(pa.q,q),p:[pa.p[0]+r[0],pa.p[1]+r[1],pa.p[2]+r[2]]};if(b[0]==='pelvis'){R.set(W[i].p,f*3)}});
  ft.push([W[idx.foot_l].p,W[idx.foot_r].p,W[idx.pelvis].p,W[idx.hand_l].p,W[idx.hand_r].p])}
 // chwila kontaktu = największa prędkość stopy względem miednicy do przodu
 let best=[0,0,0];for(let f=1;f<n-1;f++)for(const s of[0,1]){const v=((ft[f+1][s][2]-ft[f+1][2][2])-(ft[f-1][s][2]-ft[f-1][2][2]));if(v>best[0])best=[v,f/(n-1)*d,s]}
 rep.push(name+` d${d.toFixed(2)} k${best[1].toFixed(2)}${'LP'[best[2]]} ruch(${[0,1,2].map(z=>(ft[n-1][2][z]-ft[0][2][z]).toFixed(2))})`);
 clips[name]={d:+d.toFixed(3),n,k:+best[1].toFixed(3),s:best[2],Q:b64(Q),R:b64(R)}}
console.log(rep.join('\n'));
const ob=i=>{const im=M.g.images[i],bv=M.g.bufferViews[im.bufferView];return 'data:image/webp;base64,'+M.bin.subarray(bv.byteOffset||0,(bv.byteOffset||0)+bv.byteLength).toString('base64')};const im=M.g.images[0],bv=M.g.bufferViews[im.bufferView];const tex='data:image/webp;base64,'+M.bin.subarray(bv.byteOffset||0,(bv.byteOffset||0)+bv.byteLength).toString('base64');
const out=JSON.stringify({fps:FPS,bones,ib:b64(ib),prims,clips,tex,oko:ob(1)});fs.writeFileSync(process.argv[4],out);console.log('kości',order.length,order.map(nm).join(' '),'bajtów',out.length);

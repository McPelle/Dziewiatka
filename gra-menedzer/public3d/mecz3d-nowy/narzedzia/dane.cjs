// Baza drużyn do gry: ligi, barwy, stroje, siła i składy z projektu Dziewiątka.
require('./tmp/dane.cjs');const fs=require('fs'),W=globalThis.WYNIK,A='/home/claude/zrodla/gra-menedzer/assets/';
const LV=[[/ekstraklasa/i,1],[/(^|\s)(1\. ?liga|i liga)/i,2],[/(^|\s)(2\. ?liga|ii liga)/i,3],[/(^|\s)(3\. ?liga|iii liga|iii_liga)/i,4],[/iv liga|4\. ?liga/i,5],[/(^|[^i])v liga|okręg|okreg|5\. ?liga/i,6],[/klasa a|a[- ]klasa|kl\. ?a/i,7],[/klasa b|b[- ]klasa|kl\. ?b/i,8],[/klasa c|c[- ]klasa/i,9]];
const KOD=p=>{for(const s of[...p].reverse()){const m=/^([A-Z]{2,5})_(IV|V|O|OKR|KO|A|B|C)(?:_|$)(.*)$/.exec(String(s));if(m)return m}return null};const LK={IV:5,V:6,O:6,OKR:6,KO:6,A:7,B:8,C:9},NK={IV:'IV liga',V:'V liga',O:'Klasa okręgowa',OKR:'Klasa okręgowa',KO:'Klasa okręgowa',A:'Klasa A',B:'Klasa B',C:'Klasa C'};
const lv=p=>{const m=KOD(p);if(m)return LK[m[2]];for(const s of[...p].reverse())for(const[r,n]of LV)if(r.test(String(s)))return n;return 0};
const REG={malopolska:'Małopolska',malopolskaPpn:'Małopolska',pomorskie:'Pomorskie',slaskie:'Śląskie',dolnoslaskie:'Dolnośląskie',lodzkie:'Łódzkie',lubelskie:'Lubelskie',lubuskie:'Lubuskie',mazowieckie:'Mazowieckie',opolskie:'Opolskie',podkarpackie:'Podkarpackie',podlaskie:'Podlaskie',swietokrzyskie:'Świętokrzyskie','warminsko-mazurskie':'Warmińsko-Mazurskie',wielkopolskie:'Wielkopolskie',zachodniopomorskie:'Zachodniopomorskie','kujawsko-pomorskie':'Kujawsko-Pomorskie'};
const kl=[],ix={},ligi=[],bad=[];const hex=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c.slice(1).toLowerCase():null;
const lum=h=>{const n=parseInt(h,16);return(.3*(n>>16)+.59*((n>>8)&255)+.11*(n&255))/255},far=(a,b)=>{const x=parseInt(a,16),y=parseInt(b,16);return Math.hypot((x>>16)-(y>>16),((x>>8)&255)-((y>>8)&255),(x&255)-(y&255))};
const WZ={jednolity:0,pasy:1,rekaw:2};
function add(n,sk,p,e){if(n in ix)return ix[n];const S=W.STROJE_KLUBOW[n]||[],b=e?[e.kolor,e.kolor2]:W.barwyKlubu(n),h=S[0]||{},a=S.find((s,i)=>i&&hex(s.baza)&&far(hex(s.baza),hex(h.baza)||hex(b[0]))>110)||{};
 const c1=hex(h.baza)||hex(b[0])||'c8102e',c2=hex(h.dodatek)||hex(b[1])||'ffffff',sp=hex(h.spodenki)||(lum(c1)>.8?c2:c1),ge=hex(h.getry)||c1;
 let g1=hex(a.baza);if(!g1){g1=far(c2,c1)>150?c2:(lum(c1)>.5?'1b2340':'ffffff')}const g2=hex(a.dodatek)||(far(c1,g1)>110?c1:lum(g1)>.5?'111111':'ffffff');
 const s=W.SILA_KLUBOW[n]?.[0],o=e?Math.round(58+e.sila*.33):s!=null?Math.round(75+(s>0?s*12:s*5.9)):[0,74,69,65,61,55,49,44,40,37][p]||45;
 const w=n.replace(/^(KS|MKS|LKS|GKS|LZS|UKS|KP|TS|SKS|ZKS|RKS|BKS|OKS|WKS|FC|AP|CWKS|GLKS|MLKS)\s/,'').split(/[\s-]+/).filter(x=>x.length>1);const kod=(w.length>1&&w[0].length<4?w[1]:w[0]||n).slice(0,3).toUpperCase();
 ix[n]=kl.length;kl.push([n,kod,c1,c2,WZ[h.wzor]||0,sp,ge,g1,g2,WZ[a.wzor]||0,hex(a.spodenki)||g1,hex(a.getry)||g1,Math.max(34,Math.min(92,o)),p]);return ix[n]}
const uz=new Set();for(const l of W.L){const p=lv(l.path)||lv([l.mod]);const nz=[...l.path].reverse().find(x=>isNaN(x)&&!/^(ligi|kluby|grupy|GRUPY)$/.test(x))||l.mod;if(!p){bad.push(l.mod+':'+l.path.slice(-2).join('/')+'='+l.kluby.length);continue}
 const key=l.kluby.map(k=>k.nazwa).sort().join('|');if(uz.has(key))continue;uz.add(key);ligi.push({n:(()=>{const m=KOD(l.path);return m?NK[m[2]]+(m[3]?' gr. '+m[3].replace(/_/g,' '):''):String(nz).replace(/_/g,' ')})(),p,w:p<4?'Polska':REG[l.mod]||'',k:l.kluby.map(k=>add(k.nazwa,k.skrot,p))})}
ligi.sort((a,b)=>a.p-b.p||a.w.localeCompare(b.w,'pl')||a.n.localeCompare(b.n,'pl',{numeric:true}));
const eu=W.EURO_WSZYSTKIE.map(e=>add(e.nazwa,'',0,e));
const reszta=Object.keys(W.SILA_KLUBOW).filter(n=>!(n in ix));
// składy: tylko kluby szczebla centralnego, nazwisko + pozycja + numer (bez dat urodzenia i pieniędzy)
const R=JSON.parse(fs.readFileSync(A+'rostery-pelne.json')),sk={};const PZ={BR:0,OBR:1,POM:2,NAP:3};let zl=0;
for(const n in R){if(!(n in ix)){zl++;continue}const g=[[],[],[],[]];for(const z of R[n]){const p=PZ[z[2]]??({B:0,O:1,P:2,N:3})[String(z[2])[0]];if(p==null)continue;g[p].push([z[1],p,z[4]||0,z[8]||0,z[9]||0])}g.forEach(a=>a.sort((x,y)=>y[3]-x[3]));if(!g[0].length)continue;
 const xi=[...g[0].slice(0,1),...g[1].slice(0,4),...g[2].slice(0,4),...g[3].slice(0,2)],r=[...g[2].slice(4),...g[3].slice(2),...g[1].slice(4)].sort((x,y)=>y[3]-x[3]);while(xi.length<11&&r.length)xi.push(r.shift());if(xi.length<11)continue;xi.sort((a,b)=>a[1]-b[1]);const b=[...g[0].slice(1,2),...r.slice(0,4)];sk[ix[n]]=[...xi,...b].map(z=>[z[0],z[1],z[2],z[4]])}
const stad={};{const nz={};for(const l of W.L)for(const k of l.kluby)if(k.stadion)nz[k.nazwa]=k.stadion;for(const e of W.EURO_WSZYSTKIE)nz[e.nazwa]=e.stadion;kl.forEach((k,i)=>{const e=W.EURO_WSZYSTKIE.find(e=>e.nazwa===k[0]),p=e?e.pojemnosc:W.pojemnoscKlubu(k[0]),q=W.KS[k[0]]||W.KO[k[0]];if(!p&&!nz[k[0]])return;const s=q?{trybuny:q.trybuny,narozniki:q.narozniki,bieznia:q.bieznia,dachTyp:q.dachTyp,krzeselka:q.krzeselka}:undefined;stad[i]=s?[p||0,nz[k[0]]||'',s]:[p||0,nz[k[0]]||'']})}
const out={stad:stad,ligi:[...ligi,{n:'Kluby europejskie',p:0,w:'Europa',k:eu}],kluby:kl,sklady:sk};
if(process.argv[2]==='reszta'){}
fs.writeFileSync('/home/claude/pilka/dane.json',JSON.stringify(out));
const c={};for(const l of ligi)(c[l.p]??=[0,0]),c[l.p][0]++,c[l.p][1]+=l.k.length;console.log('ligi',ligi.length,'kluby',kl.length,'poziomy',JSON.stringify(c),'reszta z siły',reszta.length,'składy',Object.keys(sk).length,'pominięte',zl,'bajty',fs.statSync('/home/claude/pilka/dane.json').size);
console.log('bez poziomu',bad.length,bad.slice(0,12).join(' ; '));console.log(ligi.slice(0,3).map(l=>l.n+':'+l.k.slice(0,4).map(i=>kl[i].slice(0,5).join(',')+' '+kl[i][12]).join(' / ')).join('\n'));console.log(JSON.stringify(sk[ix['Legia Warszawa']]||null)?.slice(0,300));const wo={};ligi.forEach(l=>wo[l.w]=(wo[l.w]||0)+l.k.length);console.log(JSON.stringify(wo));

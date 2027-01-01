// Wykrywacz kodu połkniętego przez komentarz: „kod // opis dalszy_kod();” — dalszy_kod wygląda na działający, a nigdy się nie wykona.
//   node scripts/straznik/polknietyKod.cjs $PWD     kod wyjścia 1, gdy znajdzie miejsce spoza listy ZNANE
// ZNANE: obejrzane i świadomie zostawione (plik + początek instrukcji, bez numeru linii, bo linie się przesuwają).
const ZNANE=[
 ["ui/mecz3d/MeczGrany3D.tsx","rez.wymus(\"zblizenie\""], ["ui/mecz2/ekrany/ui/mecz3d/MeczGrany3D.tsx","rez.wymus(\"zblizenie\""], // zastąpione nowszą cieszynką (drugi: kopia tego samego ekranu dla nowego meczu)
 ["ui/three/Stadion3DMenu.tsx","renderer.toneMapping ="], // zmieniłoby wygląd menu, a menu zostaje bez zmian
 ["ui/three/wyglad3d2110.ts","if (r > med * 1.35) continue;"], // do decyzji po zdjęciach rękawa
]; let nowe=0;
const ts=require(process.argv[2]+"/node_modules/typescript"),fs=require("fs"),path=require("path");const R=process.argv[2]+"/src",R2=process.argv[2]+"/scripts"; /* testy też: połknięta linia po cichu wyłącza sprawdzenie */
const wal=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?wal(path.join(d,e.name)):/\.tsx?$/.test(e.name)?[path.join(d,e.name)]:[]);
for(const f of [...wal(R),...wal(R2)]){ if(fs.statSync(f).size>1.5e6) continue; const t=fs.readFileSync(f,"utf8"); if(!t.includes("//")) continue; const L=t.split("\n");
 L.forEach((l,i)=>{ let m, re=/\/\/ /g; while((m=re.exec(l))){ if(/^\s*$/.test(l.slice(0,m.index))) break; const c=l.slice(m.index+3); if(/[;}]\s*$/.test(c)||/;\s*\}|\);\s/.test(c)){ // sprawdź końcówki: czy od jakiegoś słowa zaczyna się poprawna instrukcja
   const sl=[...c.matchAll(/(?:^|\s)(?=(?:else\b|if ?\(|for ?\(|const |let |return\b|[A-Za-z_$][\w$]*(?:\.[\w$]+|\[[^\]]*\])*(?: ?[-+*|&?]?= |\(|\+\+|--)))/g)]; for(const s of sl){ let k=c.slice(s.index).trim(); const k2=k.replace(/^else /,"").replace(/\}\s*$/,""); if(!/[;}]\s*$/.test(k)) continue;
     const ok=x=>ts.transpileModule("async function _(){"+x+"\n}",{reportDiagnostics:true,compilerOptions:{target:99}}).diagnostics.length===0; if((ok(k2)||ok(k))&&k.length>9){ const p=f.startsWith(R+"/")?f.slice(R.length+1):"scripts/"+f.slice(R2.length+1),zn=ZNANE.some(z=>z[0]===p&&k.startsWith(z[1])); if(!zn) nowe++; console.log((zn?"znane ":"BŁĄD  ")+p+":"+(i+1)+" ⟶ "+k.slice(0,170)); break; } } } break; } }); }
console.log(nowe?"\n"+nowe+" nowych miejsc z kodem połkniętym przez komentarz":"\n✓ brak nowego kodu połkniętego przez komentarz"); process.exitCode=nowe?1:0;

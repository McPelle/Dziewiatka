// P16 (pkt 61.2/4) — PORTY TSL POSTACI: skóra i twarz, strój (wzór pasy/rękawy, projekt kompletu, kołnierz), getry, mankiet cywila,
// skarpety, buty i dodatki tkanin. Moduł ładowany tylko z three/webgpu (portyTSL.ts) — w WebGL działa dawny GLSL bez zmian.
// Materiały oznacza moduł postaci: oznaczTSL(m, rodzaj, dane) (zgodnosc.ts) — dane to TE SAME obiekty uniformów co w GLSL, więc
// mimika, mruganie, wzrok, rumieniec, pot i zmiana stroju działają w obu trybach bez zmian w scenach.
// Morfy mimiki to zwykłe morphTargets, kości — skinning: materiały węzłowe robią to same.
// Funkcje twarzy (GLSL_TWARZ z twarzModelu.ts + GLSL_ZYWA + skoraJednolita) przełożone transpilerem three.js r170 (GLSL → TSL)
// i poprawione ręcznie (wczesne „return” w If → bloki If, atan(y,x) → atan2, uniformy z danych materiału).
// Uproszczenia względem GLSL (opis w $S/LUKI_P16.txt): kołnierz — krój okrągły i serek (bez guzików, sznurowania, pasków
// w ściągaczu, taśmy na karku); bez fałd i szwów tkaniny, falowania koszulki, bielizny pod strojem, wzorów butów i kropek skarpet.
import { WILGOC_SKORY } from "../skoraJednolita";
import { BOK_PLYTKI } from "../opaski3d";
import * as THREE from "three";
import {
  MeshStandardNodeMaterial, MeshPhysicalNodeMaterial, MeshLambertNodeMaterial, MeshBasicNodeMaterial, MeshPhongNodeMaterial,
  Fn, If, select, uniform, uniformArray, varying, float, int, vec2, vec3, vec4, mix, add, sub, mul, div, smoothstep, abs, length, clamp, pow,
  max, min, exp, step, sin, cos, dot, fract, degrees, radians, atan2, sign, floor, asin, acos, normalize, texture, attribute, frontFacing,
  positionGeometry, normalGeometry, positionLocal, normalLocal, positionView, dFdx, dFdy, cross, materialColor, materialRoughness, mod, fwidth, normalView, positionViewDirection, uv, normalMap,
  PhysicalLightingModel, BRDF_Lambert, BRDF_GGX, transformedNormalView, diffuseColor, specularColor, roughness as roughnessW,
} from "three/webgpu";
import { daneTSL } from "./zgodnosc";

type W = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const FnL: W = Fn; // przeciążenia Fn w typach r170 są zbyt wąskie dla funkcji z tablicą argumentów (sprawdzane w przeglądarce)
type U = Record<string, { value: unknown }>;
export type FabrykaPortu = (dane: unknown, oryginal: THREE.Material) => THREE.Material;

/** Uniform TSL czytający co klatkę wartość z obiektu uniformów GLSL (ten sam obiekt — sceny zmieniają go jak dotąd). */
const zU = (h: { value: unknown } | undefined, zapas: unknown = 0): W => uniform((h?.value ?? zapas) as never).onRenderUpdate(() => (h?.value ?? zapas) as never);

// ——— materiał węzłowy z „zwykłego” (te same pola co NodeLibrary.fromMaterial: kolor, mapy, szorstkość, przezroczystość…) ———
const KLASY: Record<string, new () => THREE.Material> = {
  MeshStandardMaterial: MeshStandardNodeMaterial as never, MeshPhysicalMaterial: MeshPhysicalNodeMaterial as never, MeshLambertMaterial: MeshLambertNodeMaterial as never,
  MeshBasicMaterial: MeshBasicNodeMaterial as never, MeshPhongMaterial: MeshPhongNodeMaterial as never,
};
const POMIN = new Set(["uuid", "id", "type", "version", "onBeforeCompile", "customProgramCacheKey", "_listeners", "onBuild", "onBeforeRender"]);
export function wezlowy(m: THREE.Material): THREE.Material & Record<string, W> {
  const K = KLASY[m.type] ?? (MeshStandardNodeMaterial as never as new () => THREE.Material);
  const n = new K() as THREE.Material & Record<string, W>;
  for (const k in m) { if (POMIN.has(k) || typeof (m as never as Record<string, unknown>)[k] === "function") continue; try { n[k] = (m as never as Record<string, unknown>)[k]; } catch { /* pole tylko do odczytu */ } }
  n.name = m.name; n.userData = m.userData; n.needsUpdate = true;
  if (m.userData.tkanina) tkaninaZOdlegloscia(n);
  return n;
}
/** 2.1.20 (E2, mora) — lustro GLSL z zasoby/tkaniny.ts: splot dzianiny (normalna, okluzja, szorstkość z mapy ORM) wygaszany,
 *  gdy na piksel przypada ≥ 1,5–3 teksela kafla 256 px — z daleka gładki materiał (średnia ORM), z bliska oczka. */
function tkaninaZOdlegloscia(n: THREE.Material & Record<string, W>): void {
  const nm = n.normalMap as THREE.Texture | null, orm = n.roughnessMap as THREE.Texture | null; if (!nm) return;
  const blisko: W = FnL(() => { const g: W = fwidth(uv().mul(vec2(nm.repeat.x, nm.repeat.y))).mul(256.0); return sub(1.0, smoothstep(1.5, 3.0, max(g.x, g.y))); });
  const ns = n.normalScale as THREE.Vector2, rodz = n.userData?.rodzajTkaniny as string | undefined;
  if (rodz === "koszulka" || rodz === "spodenki") { splotModelu(n, nm, orm, ns.x, rodz === "koszulka" ? 0.68 : 0.72); return; } // grafika 4K: przód stroju nie ma UV — splot w układzie modelu
  n.normalNode = FnL(() => normalize(mix(normalView, normalMap(texture(nm), vec2(ns.x, ns.y)), blisko())))();
  if (orm) {
    const ao = n.aoMapIntensity as number;
    n.aoNode = FnL(() => mix(float(1.0), texture(orm).r.sub(1.0).mul(ao).add(1.0), blisko()))();
    const prog = n.userData?.rodzajTkaniny === "koszulka" ? 0.68 : n.userData?.rodzajTkaniny === "spodenki" ? 0.72 : 0.0; // 2.1.20: matowy dżersej / poliester (lustro GLSL tkaniny.ts)
    n.roughnessNode = FnL(() => max(mix(texture(orm).level(9.0).g, texture(orm).g, blisko()), prog))();
  }
}
/** Lustro GLSL_SPLOT_4K (strojGladki4k.ts): splot koszulki i spodenek z rzutu przód/tył i boki modelu, kafel 3,3 cm. */
function splotModelu(n: THREE.Material & Record<string, W>, nm: THREE.Texture, orm: THREE.Texture | null, sila: number, prog: number): void {
  const p: W = positionGeometry.mul(30.0), bok: W = smoothstep(0.58, 0.8, abs(normalize(normalGeometry).x)), blisko: W = FnL(() => { const g: W = max(abs(dFdx(p)), abs(dFdy(p))).mul(256.0); return sub(1.0, smoothstep(2.0, 4.5, mix(max(g.x, g.y), max(g.z, g.y), bok))); });
  n.normalNode = FnL(() => { const N: W = normalView.toVar(), a: W = texture(nm, p.xy).xy.mul(2.0).sub(1.0).mul(sub(1.0, bok)), b: W = texture(nm, p.zy).xy.mul(2.0).sub(1.0).mul(bok), s: W = vec3(a.x, a.y.add(b.y), b.x).mul(sila).mul(blisko()).toVar();
    const q0: W = dFdx(positionView), q1: W = dFdy(positionView), A: W = cross(q1, N).toVar(), B: W = cross(N, q0).toVar(), s0: W = dFdx(positionGeometry).toVar(), s1: W = dFdy(positionGeometry).toVar(), os = (k: "x" | "y" | "z"): W => { const t: W = A.mul(s0[k]).add(B.mul(s1[k])); return t.div(max(length(t), 1e-10)).mul(s[k]); };
    return normalize(N.add(os("x")).add(os("y")).add(os("z"))); })();
  if (!orm) return; const ao = n.aoMapIntensity as number, o: W = mix(texture(orm, p.xy), texture(orm, p.zy), bok);
  n.aoNode = FnL(() => mix(float(1.0), o.r.sub(1.0).mul(ao).add(1.0), blisko()))(); n.roughnessNode = FnL(() => max(mix(texture(orm).level(9.0).g, o.g, blisko()), prog))();
}
const maSzorstkosc = (n: THREE.Material): boolean => "roughness" in n;

// ——— czyste pomocniki (funkcje WGSL wspólne dla wszystkich materiałów) ———
const h13t: W = FnL( ( [ p_immutable ]: W[] ) => {

	const p = vec3( p_immutable ).toVar();
	p.assign( fract( p.mul( 0.1031 ) ) );
	p.addAssign( dot( p, p.zyx.add( 31.32 ) ) );

	return fract( p.x.add( p.y ).mul( p.z ) );

} ).setLayout( {
	name: 'h13t',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec3' }
	]
} );

const szumT = FnL( ( [ p_immutable ]: W[] ) => {

	const p = vec3( p_immutable ).toVar();
	const i = vec3( floor( p ) ).toVar(), f = vec3( fract( p ) ).toVar();
	f.assign( f.mul( f ).mul( sub( 3.0, mul( 2.0, f ) ) ) );

	return mix( mix( mix( h13t( i ), h13t( i.add( vec3( 1, 0, 0 ) ) ), f.x ), mix( h13t( i.add( vec3( 0, 1, 0 ) ) ), h13t( i.add( vec3( 1, 1, 0 ) ) ), f.x ), f.y ), mix( mix( h13t( i.add( vec3( 0, 0, 1 ) ) ), h13t( i.add( vec3( 1, 0, 1 ) ) ), f.x ), mix( h13t( i.add( vec3( 0, 1, 1 ) ) ), h13t( i.add( vec3( 1, 1, 1 ) ) ), f.x ), f.y ), f.z );

} ).setLayout( {
	name: 'szumT',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec3' }
	]
} );

const zPieprz = FnL( ( [ m_immutable, q_immutable ]: W[] ) => {

	const q = vec2( q_immutable ).toVar();
	const m = vec4( m_immutable ).toVar();

	return select( m.w.greaterThan( 0.0 ), sub( 1.0, smoothstep( m.w.mul( 0.4 ), m.w, length( q.sub( m.xy ) ) ) ), 0.0 );

} ).setLayout( {
	name: 'zPieprz',
	type: 'float',
	inputs: [
		{ name: 'm', type: 'vec4' },
		{ name: 'q', type: 'vec2' }
	]
} );

const skoraJednolita = FnL( ( [ alb_immutable, jas_immutable ]: W[] ) => {

	const jas = float( jas_immutable ).toVar();
	const alb = vec3( alb_immutable ).toVar();

	return select( jas.lessThanEqual( 0.0 ), alb, max( mix( vec3( dot( alb, vec3( 0.3, 0.55, 0.15 ) ) ), alb, mix( 0.96, 0.8, smoothstep( 0.05, 0.22, jas ) ) ), 0.0 ).mul( mix( 1.03, 1.11, smoothstep( 0.05, 0.22, jas ) ) ) );

} ).setLayout( {
	name: 'skoraJednolita',
	type: 'vec3',
	inputs: [
		{ name: 'alb', type: 'vec3' },
		{ name: 'jas', type: 'float' }
	]
} );

// ——— TWARZ (twarzModelu.przygotujMaterial: skóra twarzy, szyi i ciała, czapka włosów) ———
/** 2.1.20 (E2, skóra wg N10): lustro GLSL twarzModelu — „wrap lighting” rozproszenia podpowierzchniowego (światło za granicą cienia,
 *  ciepły pas w strefie przejścia) tylko dla skóry 4K (uOczy3d); połysk jak w PhysicalLightingModel (twarde dotNL). */
class SkoraLM extends (PhysicalLightingModel as unknown as new () => { direct(a: unknown): void }) {
  constructor(private uO: W, private ao: W = float(1)) { super(); }
  direct({ lightDirection, lightColor, reflectedLight }: { lightDirection: W; lightColor: W; reflectedLight: W }): void {
    const nl: W = transformedNormalView.dot(lightDirection), irr: W = nl.clamp().mul(lightColor);
    const wr: W = nl.add(0.25).div(1.25).clamp(), tr: W = smoothstep(-0.4, 0.1, nl).mul(sub(1.0, smoothstep(0.1, 0.55, nl))); // sesja 5 (agent F): węższe owinięcie (0,4 → 0,25)
    const dW: W = lightColor.mul(vec3(0.93, 0.95, 0.96).mul(wr).add(vec3(0.08, 0.03, 0.015).mul(tr))).mul(mix(float(1.0), this.ao, 0.4)); // mikrocień wnęk (aoTwarzy)
    reflectedLight.directDiffuse.addAssign(select(this.uO.greaterThan(0.5), dW, irr).mul(BRDF_Lambert({ diffuseColor: diffuseColor.rgb })));
    reflectedLight.directSpecular.addAssign(irr.mul(BRDF_GGX({ lightDirection, f0: specularColor, f90: float(1.0), roughness: roughnessW } as never)));
  }
}
function twarz(dane: unknown, m: THREE.Material): THREE.Material {
  const n = wezlowy(m); const U = dane as U | undefined;
  if (!U?.uTwS) return n; // klon bez danych (np. czapka bez tekstury) — sam materiał
  const uWlosyT = zU(U.uWlosyT), uSiwT = zU(U.uSiwT), uZarT = zU(U.uZarT), uBrwiT = zU(U.uBrwiT), uOkoT = zU(U.uOkoT), uFrT = zU(U.uFrT), uOczy3d = zU(U.uOczy3d, 0); // 2.1.20: prawdziwe oczy postaci 4K
  const uSkoraP = zU(U.uSkoraP), uLinT = zU(U.uLinT), uTwS = zU(U.uTwS), uTwT = zU(U.uTwT);
  const tLiniaW = (U.tLiniaW?.value as THREE.Texture | undefined) ?? null, uLiniaW = zU(U.uLiniaW, 0), uKanalW = zU(U.uKanalW, new THREE.Vector4(1, 0, 0, 0)), uKartW = zU(U.uKartW, new THREE.Vector4(200, 201, 2, 3)); // sesja 5: maska linii włosów (postac4k/liniaWlosow4k)
  const uZOko = zU(U.uZOko, new THREE.Vector4(1, 1, 0, 0)), uZMim = zU(U.uZMim, new THREE.Vector4()), uZSkora = zU(U.uZSkora, new THREE.Vector4()), uZStarz = zU(U.uZStarz, new THREE.Vector4());
  const uZDet = zU(U.uZDet, new THREE.Vector4()), uZPiep0 = zU(U.uZPiep0, new THREE.Vector4()), uZPiep1 = zU(U.uZPiep1, new THREE.Vector4()), uZPiep2 = zU(U.uZPiep2, new THREE.Vector4()), uZPiep3 = zU(U.uZPiep3, new THREE.Vector4());
  const uZBlizna = zU(U.uZBlizna, new THREE.Vector4()), uZUsta = zU(U.uZUsta, new THREE.Vector4());
  const kraj = (U.uKrajT?.value as THREE.Vector2[] | undefined) ?? Array.from({ length: 9 }, () => new THREE.Vector2(9, 9));
  const uKrajT: W = uniformArray(kraj as never, "vec2");
  // pozycja i normalna spoczynkowa w układzie głowy portretu (przed morfami i kośćmi — jak vTw/vTwN w GLSL)
  const vTw: W = varying(positionGeometry.sub(uTwT).mul(uTwS)), vTwN: W = varying(normalGeometry);
  // sesja 5 (agent F): okluzja otoczenia twarzy 4K — lustro GLSL_AO_TWARZY (twarzModelu): światło pośrednie (aoNode) i ×0,4 bezpośrednie
  const aoTw: W = FnL(() => { const p = vec3(vTw); const ax = abs(p.x), prz = smoothstep(-0.02, 0.01, p.z);
    const g = (dx: W, sx: number, dy: W, sy: number) => exp(pow(dx.div(sx), 2.0).negate().sub(pow(dy.div(sy), 2.0)));
    const ocz = g(ax.sub(0.03), 0.018, p.y.sub(0.004), 0.007).mul(prz).add(g(ax.sub(0.015), 0.007, p.y, 0.009).mul(prz).mul(0.8));
    const nosB = g(ax.sub(0.017), 0.006, p.y.add(0.042), 0.01).mul(smoothstep(0.015, 0.035, p.z));
    const podN = g(ax, 0.013, p.y.add(0.056), 0.0055).mul(smoothstep(0.02, 0.04, p.z));
    const fal = g(ax.sub(0.028), 0.007, p.y.add(0.062), 0.013).mul(prz), kac = g(ax.sub(0.026), 0.005, p.y.add(0.072), 0.005).mul(prz);
    const podW = g(ax, 0.018, p.y.add(0.088), 0.005).mul(prz), polC = g(ax.sub(0.052), 0.018, p.y.add(0.058), 0.012).mul(smoothstep(-0.03, 0.0, p.z));
    const szyja = exp(pow(p.y.add(0.128).div(0.018), 2.0).negate()).mul(smoothstep(0.065, 0.03, ax)).mul(smoothstep(-0.06, -0.02, p.z));
    const glowa = mix(float(1.0), float(0.88), smoothstep(-0.2, -0.12, p.y));
    const a = glowa.mul(clamp(sub(1.0, ocz.mul(0.55).add(nosB.mul(0.45)).add(podN.mul(0.5)).add(fal.mul(0.35)).add(kac.mul(0.35)).add(podW.mul(0.4)).add(polC.mul(0.25)).add(szyja.mul(0.45))), 0.35, 1.0));
    return select(uOczy3d.greaterThan(0.5), a, float(1.0)); })();
  n.aoNode = aoTw;
  (n as unknown as { setupLightingModel: () => unknown }).setupLightingModel = () => new SkoraLM(uOczy3d, aoTw);
  const liniaT = FnL( ( [ az_immutable ]: W[] ) => {

  	const az = float( az_immutable ).toVar();
  	const a = float( degrees( az ) ).toVar();
  	const h = float().toVar();

  	If( a.lessThan( 25.0 ), () => {

  		h.assign( mix( 29.0, 28.0, a.div( 25.0 ) ) );

  	} ).ElseIf( a.lessThan( 45.0 ), () => {

  		h.assign( mix( 28.0, 23.0, a.sub( 25.0 ).div( 20.0 ) ) );

  	} ).ElseIf( a.lessThan( 58.0 ), () => {

  		h.assign( mix( 23.0, 12.0, a.sub( 45.0 ).div( 13.0 ) ) );

  	} ).ElseIf( a.lessThan( 66.0 ), () => {

  		h.assign( mix( 12.0, - 8.0, a.sub( 58.0 ).div( 8.0 ) ) );

  	} ).ElseIf( a.lessThan( 72.0 ), () => {

  		h.assign( mix( - 8.0, - 26.0, a.sub( 66.0 ).div( 6.0 ) ) );

  	} ).ElseIf( a.lessThan( 110.0 ), () => {

  		h.assign( mix( - 26.0, - 24.0, a.sub( 72.0 ).div( 38.0 ) ) );

  	} ).ElseIf( a.lessThan( 150.0 ), () => {

  		h.assign( mix( - 24.0, - 40.0, a.sub( 110.0 ).div( 40.0 ) ) );

  	} ).Else( () => {

  		h.assign( mix( - 40.0, - 46.0, a.sub( 150.0 ).div( 30.0 ) ) );

  	} );

  	const przod = float( sub( 1.0, smoothstep( 40.0, 75.0, a ) ) ).toVar();

  	return radians( h ).add( uLinT.x.mul( przod ) ).add( uLinT.y.mul( 0.26 ).mul( exp( pow( a.sub( 40.0 ).div( 16.0 ), 2.0 ).negate() ) ) ).add( uLinT.y.mul( 0.05 ).mul( przod ) );

  } );

  const zOtw = FnL( ( [ x_immutable ]: W[] ) => {

  	const x = float( x_immutable ).toVar();

  	return max( select( x.greaterThan( 0.0 ), uZOko.x, uZOko.y ), 0.0 );

  } );

  const zWzrok = FnL( ( [ x_immutable ]: W[] ) => {

  	const x = float( x_immutable ).toVar();

  	return vec2( uZOko.z.mul( sign( x ) ), uZOko.w );

  } );

  const zUsta = FnL( ( [ p_immutable, ax_immutable ]: W[] ) => {

  	const ax = float( ax_immutable ).toVar();
  	const p = vec3( p_immutable ).toVar();

  	return select( uZUsta.x.lessThanEqual( 0.02 ), 0.0, smoothstep( 0.0022, 0.001, abs( p.y.add( 0.0712 ) ).sub( select( p.y.lessThan( - 0.0712 ), 0.0006, 0.0 ) ) ).mul( smoothstep( 0.024, 0.016, ax ) ).mul( step( 0.008, p.z ) ).mul( smoothstep( 0.04, 0.3, uZUsta.x ) ) );

  } );

  const zDolna = FnL( () => {

  	return sub( 1.0, uZDet.w.mul( 0.45 ) );

  } );

  const zywaPodklad = FnL( ( [ alb_immutable, p_immutable, ax_immutable ]: W[] ) => {

  	const ax = float( ax_immutable ).toVar();
  	const p = vec3( p_immutable ).toVar();
  	const alb = vec3( alb_immutable ).toVar();
  	const tw = float( smoothstep( - 0.04, 0.0, p.z ) ).toVar();
  	const pol = float( exp( pow( length( vec2( ax.sub( 0.04 ), p.y.add( 0.03 ) ) ).div( 0.024 ), 2.0 ).negate() ).mul( tw ) ).toVar();
  	const nos = float( exp( pow( length( vec2( ax, p.y.add( 0.035 ) ) ).div( 0.014 ), 2.0 ).negate() ).mul( tw ) ).toVar();
  	const czol = float( smoothstep( - 0.01, 0.05, p.y ).mul( smoothstep( 0.065, 0.03, ax ) ).mul( tw ) ).toVar();
  	alb.mulAssign( mix( vec3( 1.0 ), vec3( 1.17, 0.86, 0.84 ), clamp( pol.add( nos.mul( 0.6 ) ).mul( uZDet.z.mul( 0.5 ).add( uZSkora.y ) ).add( czol.mul( uZSkora.y ).mul( 0.4 ) ), 0.0, 1.0 ) ) );
  	alb.assign( mix( alb, vec3( dot( alb, vec3( 0.3, 0.55, 0.15 ) ) ).mul( vec3( 0.97, 1.0, 1.03 ) ).mul( 1.05 ), uZSkora.w.mul( 0.5 ).mul( tw ) ) );

  	If( uZSkora.x.greaterThanEqual( 0.5 ), () => { // zbliżenie: zmarszczki, piegi, pieprzyki, blizna

  	const q = float( p.y.add( 0.004 ) ).toVar();
  	const czolo = float( smoothstep( 0.026, 0.046, q ).mul( smoothstep( 0.082, 0.056, q ) ).mul( smoothstep( 0.058, 0.02, ax ) ).mul( tw ) ).toVar();
  	const fz = float( q.add( szumT( p.mul( 60.0 ) ).mul( 0.004 ) ).mul( 6.2832 ).div( 0.0085 ) ).toVar();
  	const linieCz = float( pow( abs( sin( fz ) ), 3.0 ).mul( add( 0.6, mul( 0.4, szumT( p.mul( vec3( 90.0, 30.0, 90.0 ) ) ) ) ) ) ).toVar(), grzbiet = float( pow( abs( cos( fz ) ), 4.0 ) ).toVar();
  	const kurze = float( smoothstep( 0.016, 0.0, abs( length( vec2( ax.sub( 0.05 ), q ) ).sub( 0.009 ) ) ).mul( pow( abs( sin( atan2( q, ax.sub( 0.05 ) ).mul( 7.0 ).add( szumT( p.mul( 200.0 ) ) ) ) ), 4.0 ) ).mul( smoothstep( 0.044, 0.05, ax ) ).mul( tw ) ).toVar();
  	const b0 = vec2( 0.018, - 0.038 ).toVar(), b1 = vec2( 0.033, - 0.078 ).toVar();
  	const pa = vec2( vec2( ax, p.y ).sub( b0 ) ).toVar(), ba = vec2( b1.sub( b0 ) ).toVar();
  	const hh = float( clamp( dot( pa, ba ).div( dot( ba, ba ) ), 0.0, 1.0 ) ).toVar();
  	const bruzda = float( smoothstep( 0.0045, 0.0, length( pa.sub( ba.mul( hh ) ) ) ).mul( tw ) ).toVar();
  	const lwia = float( smoothstep( 0.0045, 0.0, abs( ax.sub( 0.0045 ).sub( mul( 0.0015, sin( p.y.mul( 300.0 ) ) ) ) ) ).mul( smoothstep( 0.006, 0.014, q ) ).mul( smoothstep( 0.038, 0.024, q ) ).mul( tw ) ).toVar();
  	const aCz = float( clamp( uZStarz.x.mul( 0.7 ).add( uZMim.x.mul( 0.8 ) ), 0.0, 1.1 ) ).toVar(), aKu = float( clamp( uZStarz.y.mul( 0.9 ).add( uZMim.z ), 0.0, 1.3 ) ).toVar();
  	const aBr = float( clamp( add( 0.12, uZStarz.z.mul( 0.85 ) ).add( uZMim.w.mul( 0.8 ) ), 0.0, 1.4 ) ).toVar(), aLw = float( clamp( uZStarz.w.mul( 0.8 ).add( uZMim.y ), 0.0, 1.3 ) ).toVar();
  	alb.mulAssign( sub( 1.0, czolo.mul( linieCz.mul( 0.075 ).sub( grzbiet.mul( 0.02 ) ) ).mul( aCz ).add( kurze.mul( 0.24 ).mul( aKu ) ).add( bruzda.mul( 0.22 ).mul( aBr ) ).add( lwia.mul( 0.2 ).mul( aLw ) ) ) );
  	const piegiR = float( smoothstep( 0.0, 0.05, p.z.add( 0.02 ) ).mul( exp( pow( length( vec2( ax.sub( 0.025 ), p.y.add( 0.025 ) ) ).div( 0.035 ), 2.0 ).negate() ).add( 0.3 ) ) ).toVar();
  	const pg = float( smoothstep( 0.55, 0.8, szumT( p.mul( 520.0 ).add( uZDet.y.mul( 50.0 ) ) ) ).mul( piegiR ).mul( uZDet.x ) ).toVar();
  	alb.mulAssign( mix( vec3( 1.0 ), vec3( 0.72, 0.58, 0.46 ), pg.mul( 0.7 ) ) );
  	alb.mulAssign( mix( vec3( 1.0 ), vec3( 0.4, 0.28, 0.22 ), zPieprz( uZPiep0, p.xy ).add( zPieprz( uZPiep1, p.xy ) ).add( zPieprz( uZPiep2, p.xy ) ).add( zPieprz( uZPiep3, p.xy ) ).mul( 0.85 ).mul( tw ) ) );

  	If( uZBlizna.w.greaterThan( 0.0 ), () => {

  		const qb = vec2( p.xy.sub( uZBlizna.xy ) ).toVar();
  		const a = float( uZBlizna.z ).toVar();
  		const r = vec2( cos( a ).mul( qb.x ).add( sin( a ).mul( qb.y ) ), sin( a ).negate().mul( qb.x ).add( cos( a ).mul( qb.y ) ) ).toVar();
  		const bl = float( smoothstep( 0.0011, 0.0003, abs( r.y ) ).mul( smoothstep( uZBlizna.w, uZBlizna.w.mul( 0.7 ), abs( r.x ) ) ).mul( tw ) ).toVar();
  		alb.assign( mix( alb, alb.mul( vec3( 1.25, 1.05, 1.02 ) ), bl.mul( 0.8 ) ) );

  	} );

  	} );

  	return alb;

  } );

  const zPolysk = FnL( ( [ r_immutable ]: W[] ) => {

  	const r = float( r_immutable ).toVar();
  	const p = vec3( vTw ).toVar();
  	const ax = float( abs( p.x ) ).toVar();

  	const wyn = float( r ).toVar();
  	If( uZSkora.z.greaterThan( 0.01 ).and( p.y.greaterThanEqual( - 0.13 ) ).and( p.y.lessThanEqual( 0.11 ) ).and( ax.lessThanEqual( 0.09 ) ).and( p.z.greaterThanEqual( - 0.03 ) ), () => {

  	const tw = float( smoothstep( - 0.03, 0.0, p.z ) ).toVar();
  	const strefa = float( smoothstep( - 0.005, 0.045, p.y ).mul( smoothstep( 0.065, 0.035, ax ) ).add( exp( pow( length( vec2( ax, p.y.add( 0.03 ) ) ).div( 0.012 ), 2.0 ).negate() ) ).add( 0.35 ).mul( tw ) ).toVar();
  	const kropl = float( select( uZSkora.x.greaterThan( 0.5 ), smoothstep( 0.55, 0.85, szumT( p.mul( 260.0 ) ) ), 0.5 ) ).toVar();

  	wyn.assign( mix( r, r.mul( 0.35 ), clamp( uZSkora.z.mul( strefa ).mul( add( 0.6, mul( 0.5, kropl ) ) ), 0.0, 0.85 ) ) );

  	} );
  	return wyn;

  } );

  // G50: menisk łzowy dolnej powieki — lustro GLSL twarzZywa.zMenisk
  const zMenisk = FnL( ( [ p_immutable ]: W[] ) => {
  	const p: W = vec3( p_immutable ), ax: W = abs( p.x ), q: W = vec3( ax, p.y, p.z ).sub( vec3( 0.0284, - 0.00315, 0.0064 ) );
  	return step( 0.5, uZSkora.x ).mul( smoothstep( 0.0124, 0.0111, length( q ) ) ).mul( smoothstep( - 0.0048, - 0.0066, p.y ) ).mul( smoothstep( 0.0115, 0.0065, abs( ax.sub( 0.0268 ) ) ) ).mul( step( 0.0, q.z ) );
  } );

  const twarzKolor = FnL( ( [ alb_immutable ]: W[] ) => {

  	const alb = vec3( alb_immutable ).toVar();
  	const p = vec3( vTw ).toVar();
  	const ax = float( abs( p.x ) ).toVar();

  	If( uSkoraP.r.greaterThan( 0.0 ), () => {

  		alb.assign( skoraJednolita( alb, dot( uSkoraP, vec3( 0.3, 0.55, 0.15 ) ) ) );

  	} );

  	If( p.y.greaterThanEqual( - 0.2 ).and( p.y.lessThanEqual( 0.2 ) ).and( ax.lessThanEqual( 0.13 ) ), () => { // twarz (reszta skóry bez zmian)

  	alb.assign( zywaPodklad( alb, p, ax ) );
  	If( uOczy3d.greaterThan( 0.5 ), () => { // 2.1.20 (E2): strefy barwne twarzy 4K — lustro GLSL (twarzModelu.twarzKolor)
  		const ex = ( a: W, b: W ): W => exp( pow( a.div( b ), 2.0 ).negate() );
  		const wNos = ex( ax, 0.014 ).mul( ex( p.y.add( 0.044 ), 0.012 ) ).mul( smoothstep( 0.02, 0.045, p.z ) );
  		const wPol = ex( ax.sub( 0.046 ), 0.017 ).mul( ex( p.y.add( 0.036 ), 0.016 ) ).mul( smoothstep( - 0.01, 0.015, p.z ) );
  		const wUch = ex( ax.sub( 0.08 ), 0.012 ).mul( ex( p.y.add( 0.011 ), 0.03 ) ).mul( ex( p.z.add( 0.08 ), 0.03 ) );
  		const wPod = ex( ax.sub( 0.03 ), 0.013 ).mul( ex( p.y.add( 0.017 ), 0.0055 ) ).mul( smoothstep( 0.0, 0.02, p.z ) );
  		const wCzo = ex( ax, 0.045 ).mul( ex( p.y.sub( 0.04 ), 0.022 ) ).mul( smoothstep( 0.0, 0.03, p.z ) );
  		alb.mulAssign( mix( vec3( 1.0 ), vec3( 1.05, 0.94, 0.97 ), clamp( wNos.mul( 0.7 ).add( wPol.mul( 0.45 ) ).add( wUch.mul( 0.6 ) ), 0.0, 1.0 ) ) );
  		alb.mulAssign( mix( vec3( 1.0 ), vec3( 0.9, 0.88, 0.93 ), wPod.mul( 0.55 ) ) );
  		alb.mulAssign( add( 1.0, wCzo.mul( 0.045 ) ) );
  		// usta wg N10 (lustro GLSL): mniej różu i nasycenia, miękka maska poza brzeg warg
  		const wUst = ex( ax, 0.029 ).mul( ex( p.y.add( 0.072 ), 0.012 ) ).mul( smoothstep( 0.0, 0.02, p.z ) );
  		const lUs = dot( alb, vec3( 0.3, 0.55, 0.15 ) );
  		alb.assign( mix( alb, mix( vec3( lUs ), alb, 0.72 ).mul( vec3( 0.96, 0.88, 0.83 ) ), wUst.mul( 0.8 ) ) );
  		const wLin = ex( ax, 0.022 ).mul( ex( p.y.add( 0.0712 ), 0.0012 ) ).mul( smoothstep( 0.0, 0.02, p.z ) ); // bryła ust (lustro GLSL)
  		const wPdW = ex( ax, 0.019 ).mul( ex( p.y.add( 0.0885 ), 0.0042 ) ).mul( smoothstep( - 0.01, 0.015, p.z ) );
  		alb.mulAssign( sub( 1.0, wLin.mul( 0.32 ) ).mul( sub( 1.0, wPdW.mul( 0.4 ) ) ) );
  		const wRef = ex( ax, 0.009 ).mul( ex( p.y.add( 0.0768 ), 0.0028 ) ).mul( smoothstep( 0.0, 0.02, p.z ) ); // refleks dolnej wargi (lustro GLSL)
  		alb.assign( mix( alb, alb.mul( 1.45 ).add( 0.06 ), wRef ) );
  		alb.assign( mix( alb, vec3( dot( alb, vec3( 0.3, 0.55, 0.15 ) ) ).mul( vec3( 1.25, 0.82, 0.8 ) ).mul( 1.1 ).add( 0.03 ), zMenisk( p ).mul( 0.7 ) ) ); // G50: wilgotny brzeg dolnej powieki (lustro GLSL)
  		// okluzja wnęk twarzy 4K — lustro GLSL
  		const wOcz = ex( ax.sub( 0.03 ), 0.017 ).mul( ex( p.y.sub( 0.0055 ), 0.005 ) ).mul( smoothstep( - 0.015, 0.01, p.z ) )
			.add( ex( ax.sub( 0.016 ), 0.007 ).mul( ex( p.y.sub( 0.001 ), 0.008 ) ).mul( smoothstep( - 0.01, 0.015, p.z ) ).mul( 0.8 ) );
  		const wNosB = ex( ax.sub( 0.0165 ), 0.0055 ).mul( ex( p.y.add( 0.037 ), 0.013 ) ).mul( smoothstep( 0.02, 0.04, p.z ) );
  		const wFal = ex( ax.sub( 0.029 ), 0.0075 ).mul( ex( p.y.add( 0.062 ), 0.012 ) ).mul( smoothstep( 0.0, 0.025, p.z ) );
  		const wPolC = ex( ax.sub( 0.052 ), 0.019 ).mul( ex( p.y.add( 0.058 ), 0.012 ) ).mul( smoothstep( - 0.02, 0.01, p.z ) );
			const wZuch = ex( ax.sub( 0.052 ), 0.022 ).mul( ex( p.y.add( 0.098 ), 0.012 ) ).mul( smoothstep( - 0.05, 0.0, p.z ) ), wSzczyt = ex( ax.sub( 0.047 ), 0.013 ).mul( ex( p.y.add( 0.024 ), 0.008 ) ).mul( smoothstep( 0.0, 0.02, p.z ) );
  		alb.mulAssign( max( 0.45, sub( 1.0, wOcz.mul( 0.5 ).add( wNosB.mul( 0.4 ) ).add( wFal.mul( 0.26 ) ).add( wPolC.mul( 0.34 ) ).add( wZuch.mul( 0.22 ) ) ) ) ); alb.mulAssign( add( 1.0, wSzczyt.mul( 0.07 ) ) ); // POWRÓT 1 (5)
  	} );
  	const kW = vec3( mix( uWlosyT.mul( uWlosyT ), vec3( 0.3 ), uSiwT ) ).toVar();

  	If( uLinT.w.greaterThan( 0.5 ).and( uLinT.w.lessThan( 1.5 ) ).and( uSkoraP.r.greaterThan( 0.0 ) ).and( uOczy3d.lessThan( 0.5 ) ), () => { // 2.1.20: nie dla 4K

  		const q0 = vec3( p.sub( vec3( 0.0, 0.012, - 0.072 ) ) ).toVar();
  		const r0 = float( length( q0 ) ).toVar();
  		const el0 = float( asin( clamp( q0.y.div( r0 ), - 1.0, 1.0 ) ) ).toVar(), a0 = float( degrees( abs( atan2( q0.x, q0.z ) ) ).div( 22.5 ) ).toVar();
  		const i0 = int( clamp( floor( a0 ), 0.0, 7.0 ) ).toVar();
  		const f0 = float( clamp( a0.sub( float( i0 ) ), 0.0, 1.0 ) ).toVar();
  		const k0 = vec2( mix( uKrajT.element( i0 ), uKrajT.element( i0.add( int( 1 ) ) ), f0 ) ).toVar();
  		const kPas = vec3( select( uLinT.w.greaterThan( 1.2 ), mix( uWlosyT.mul( uWlosyT ), vec3( 0.42, 0.41, 0.4 ), uSiwT.mul( 0.9 ) ).mul( 1.05 ).mul( add( 0.85, mul( 0.3, szumT( p.mul( 380.0 ) ) ) ) ), uSkoraP ) ).toVar();
  		alb.assign( mix( alb, kPas, smoothstep( k0.x.sub( select( uLinT.w.greaterThan( 1.2 ), 0.05, 0.09 ) ), k0.x.add( 0.01 ), el0 ) ) );

  	} );

  	If( uLinT.w.greaterThan( 0.5 ), () => {

  		const q = vec3( p.sub( vec3( 0.0, 0.012, - 0.072 ) ) ).toVar();
  		const r = float( length( q ) ).toVar();
  		const el = float( asin( clamp( q.y.div( r ), - 1.0, 1.0 ) ) ).toVar(), az = float( abs( atan2( q.x, q.z ) ) ).toVar();
  		const stara = (): void => { // dawna farba włosów (lustro GLSL)
  		const nW = float( szumT( p.mul( 150.0 ) ).mul( 0.6 ).add( szumT( p.mul( 420.0 ) ).mul( 0.4 ) ) ).toVar();
  		const pole = float( el.sub( liniaT( az ) ).add( nW.sub( 0.5 ).mul( mix( 0.035, 0.012, uOczy3d ) ) ).add( select( uLinT.w.greaterThan( 1.5 ), 0.08, 0.0 ) ) ).toVar();
  		const wl = float( smoothstep( - 0.012, 0.012, pole ) ).toVar();
  		If( uOczy3d.greaterThan( 0.5 ), () => { // 2.1.20 (E2): miękka linia włosów postaci 4K — lustro GLSL
  			const wlM = smoothstep( - 0.05, 0.016, pole ), wlos = smoothstep( 0.4, 0.62, szumT( p.mul( vec3( 900.0, 260.0, 900.0 ) ) ) );
  			wl.assign( smoothstep( - 0.06, 0.03, pole.add( wlos.sub( 0.5 ).mul( 0.012 ) ) ).mul( mix( add( 0.75, wlos.mul( 0.25 ) ), 1.0, smoothstep( - 0.004, 0.02, pole ) ) ) ); // POWRÓT 1 (pkt 12): lustro GLSL
  		} );
  		const uC = mix( vec3( 0.0753, - 0.0192, - 0.0801 ), vec3( 0.077, - 0.011, - 0.080 ), uOczy3d ), uR = mix( vec3( 0.017, 0.032, 0.024 ), vec3( 0.021, 0.042, 0.031 ), uOczy3d ); // 2.1.20: ucho głowy 4K
  		const uszy = float( smoothstep( 1.0, 1.35, length( vec3( ax, p.y, p.z ).sub( uC ).div( uR ) ) ) ).toVar();
  		const uszyM = float( sub( 1.0, sub( 1.0, smoothstep( 1.0, 1.2, length( vec3( ax, p.y, p.z ).sub( uC ).div( uR ) ) ) ).mul( smoothstep( 0.0725, 0.0755, ax ) ) ) ).toVar(); // 4K: tylko małżowina odstająca od czaszki (lustro GLSL)
  		wl.mulAssign( mix( uszy, uszyM, uOczy3d ) );

  		If( uLinT.z.greaterThan( 0.0 ), () => {

  			const d = float( acos( clamp( q.y.mul( 0.97 ).sub( q.z.mul( 0.24 ) ).div( r ), - 1.0, 1.0 ) ) ).toVar();
  			wl.mulAssign( smoothstep( uLinT.z.sub( 0.1 ), uLinT.z.add( 0.08 ), d.add( nW.sub( 0.5 ).mul( 0.12 ) ) ) );

  		} );

  		wl.mulAssign( smoothstep( - 0.11, - 0.085, p.y ) );
  		const bok = float( smoothstep( 50.0, 75.0, degrees( az ) ).mul( sub( 1.0, smoothstep( 0.05, 0.4, el ) ) ) ).toVar();
  		const gestW = float( mix( uFrT.z, uFrT.w.mul( mix( 0.55, 1.0, smoothstep( - 0.45, 0.15, el ) ) ), bok ) ).toVar();

  		If( uFrT.x.greaterThan( 2.5 ).and( uFrT.x.lessThan( 3.5 ) ), () => {

  			gestW.mulAssign( 0.28 );

  		} );

  		const krotkie = float( sub( 1.0, smoothstep( 0.3, 1.6, uFrT.y ) ) ).toVar();
  		const pokrycie = float( wl.mul( mix( 1.0, add( 0.6, mul( 0.4, szumT( p.mul( 450.0 ) ) ) ).mul( add( 0.55, mul( 0.4, gestW ) ) ), krotkie ) ).mul( mix( gestW, 1.0, 0.35 ) ) ).toVar();

  		If( uLinT.w.greaterThan( 1.5 ), () => {

  			pokrycie.assign( 1.0 );

  		} );
  		If( uLinT.w.greaterThan( 1.2 ).and( uLinT.w.lessThan( 1.5 ) ), () => { pokrycie.assign( max( max( pokrycie, wl ), smoothstep( 0.0, 0.012, pole ) ) ); } ); // lustro GLSL: skóra 4K pod kartami
  		If( uOczy3d.greaterThan( 0.5 ), () => { pokrycie.mulAssign( uszyM ); } ); // sesja 5 (24.12): czubek ucha 4K bez farby włosów (lustro GLSL)

  		const siw = float( clamp( uSiwT.mul( add( 1.0, bok.mul( 0.9 ) ) ), 0.0, 1.0 ) ).toVar();
  		const kG = vec3( mix( uWlosyT.mul( uWlosyT ), vec3( 0.42, 0.41, 0.4 ), siw.mul( 0.9 ) ) ).toVar();
  		kG.mulAssign( mul( 1.3, add( 0.75, mul( 0.45, szumT( p.mul( vec3( 380.0, 380.0, 120.0 ) ) ) ).mul( mix( 1.0, 0.6, krotkie ) ) ) ) );
  		kG.mulAssign( mix( 0.75, 1.0, smoothstep( 0.0, 0.08, pole ) ) );
  		If( uLinT.w.greaterThan( 1.2 ).and( uLinT.w.lessThan( 1.5 ) ), () => { kG.mulAssign( 0.62 ); } ); // 2.1.20: farba pod kartami 4K jak głąb kart (lustro GLSL)
  		// 2.1.20 (E2): cień linii włosów — lustro GLSL; POWRÓT 1: skóra głowy = ciemniejsza skóra + kolor nasad
  		If( uOczy3d.greaterThan( 0.5 ), () => { alb.assign( mix( alb, alb.mul( 0.7 ).add( kG.mul( 0.2 ) ), smoothstep( - 0.022, 0.01, pole ).mul( uszyM ) ) ); } );
  		alb.mulAssign( sub( 1.0, exp( pow( pole.add( 0.01 ).div( 0.014 ), 2.0 ).negate() ).mul( 0.22 ).mul( smoothstep( 1.0, 1.35, length( vec3( ax, p.y, p.z ).sub( uC ).div( uR ) ) ) ).mul( smoothstep( - 0.11, - 0.085, p.y ) ).mul( uOczy3d ) ) );
  		alb.assign( mix( alb, kG, pokrycie ) );
  		};
  		if ( tLiniaW ) { // sesja 5: maska linii włosów wypalona w Blenderze (lustro GLSL #ifdef LINIA_W; tylko skóra 4K w pełnej grafice)
  			If( uLiniaW.greaterThan( 0.5 ), () => {
  				const uCM = vec3( 0.077, - 0.011, - 0.080 ), uRM = vec3( 0.021, 0.042, 0.031 ); // małżowina 4K (lustro GLSL)
  				const uszyM = float( sub( 1.0, sub( 1.0, smoothstep( 1.0, 1.2, length( vec3( ax, p.y, p.z ).sub( uCM ).div( uRM ) ) ) ).mul( smoothstep( 0.0725, 0.0755, ax ) ) ) ).toVar();
  				const bok = smoothstep( 50.0, 75.0, degrees( az ) ).mul( sub( 1.0, smoothstep( 0.05, 0.4, el ) ) ), krotkie = sub( 1.0, smoothstep( 0.3, 1.6, uFrT.y ) );
  				const kG = vec3( mix( uWlosyT.mul( uWlosyT ), vec3( 0.42, 0.41, 0.4 ), clamp( uSiwT.mul( add( 1.0, bok.mul( 0.9 ) ) ), 0.0, 1.0 ).mul( 0.9 ) ) ).toVar();
  				kG.mulAssign( mul( 1.3, add( 0.75, mul( 0.45, szumT( p.mul( vec3( 380.0, 380.0, 120.0 ) ) ) ).mul( mix( 1.0, 0.6, krotkie ) ) ) ) ); // jeden szum zamiast pięciu
  				const azD = degrees( az ), przM = sub( 1.0, smoothstep( 28.0, 50.0, azD ) ); // tylko łuk czoła (lustro GLSL)
  				const elM = degrees( el.sub( uLinT.x.mul( przM ) ).sub( uLinT.y.mul( 0.26 ).mul( exp( pow( azD.sub( 40.0 ).div( 16.0 ), 2.0 ).negate() ) ) ).sub( uLinT.y.mul( 0.05 ).mul( przM ) ) ).toVar();
  				const uvW = vec2( az.mul( 0.31830989 ), elM.add( 56.0 ).div( 108.0 ) );
  				const aW = dot( texture( tLiniaW, uvW ), uKanalW ).toVar(), cW = dot( texture( tLiniaW, uvW ).bias( 2.5 ), uKanalW ); // kanał fryzury (lustro GLSL)
  				const kartW = smoothstep( uKartW.x, uKartW.y, elM ).mul( sub( 1.0, smoothstep( uKartW.z, uKartW.w, cos( el ).mul( sin( az ) ) ) ) );
  				const lysW = float( uszyM ).toVar();
  				If( uLinT.z.greaterThan( 0.0 ), () => { lysW.mulAssign( smoothstep( uLinT.z.sub( 0.1 ), uLinT.z.add( 0.08 ), acos( clamp( q.y.mul( 0.97 ).sub( q.z.mul( 0.24 ) ).div( r ), - 1.0, 1.0 ) ) ) ); } );
  				kG.assign( mix( kG, vec3( dot( kG, vec3( 0.3, 0.55, 0.15 ) ) ), 0.16 ) ); // brąz mniej pomarańczowy (lustro GLSL)
  				const kM = kG.mul( mix( uKartW.x.lessThan( 60.0 ).select( 0.8, 1.0 ), 0.46, kartW ) ).mul( add( 0.7, aW.mul( 0.3 ) ) ).toVar();
  				kM.assign( mix( kM, vec3( dot( kM, vec3( 0.3, 0.55, 0.15 ) ) ), sub( 1.0, kartW ).mul( 0.25 ) ) ); // krótkie boki mniej nasycone (lustro GLSL)
  				alb.assign( mix( alb, mix( alb, vec3( dot( alb, vec3( 0.3, 0.55, 0.15 ) ) ), 0.45 ).mul( 0.66 ).add( kM.mul( 0.1 ) ), cW.mul( lysW ) ) );
  				alb.assign( mix( alb, kM, aW.mul( lysW ) ) );
  			} ).Else( stara );
  		} else stara();

  	} );

  	const u = float( ax.sub( 0.0075 ).sub( uBrwiT.w ).div( 0.046 ) ).toVar();
  	const yb = float( add( 0.0156, mul( 0.0034, sin( clamp( u, 0.0, 1.2 ).mul( 2.5 ) ) ).mul( add( 1.0, uBrwiT.y.mul( 1.3 ) ) ) ).sub( u.mul( 0.0036 ) ).add( uBrwiT.z.mul( 0.011 ).mul( u.sub( 0.45 ) ).sub( smoothstep( 0.75, 1.15, u ).mul( 0.0030 ) ) ) ).toVar();
  	const gr = float( add( 0.0032, mul( 0.0026, uBrwiT.x ) ).mul( sub( 1.15, mul( 0.55, clamp( u, 0.0, 1.0 ) ) ) ) ).toVar();
  	const zasB = float( smoothstep( - 0.08, 0.06, u ).mul( smoothstep( 0.98, 0.78, u ) ).mul( smoothstep( - 0.03, - 0.005, p.z ) ).mul( smoothstep( 0.062, 0.05, ax ) ) ).toVar();
  	const br = float( smoothstep( gr.mul( 1.15 ), gr.mul( 0.2 ), abs( p.y.sub( yb ) ) ).mul( zasB ).mul( smoothstep( 0.2, 0.6, szumT( vec3( p.x.mul( 700.0 ).sub( p.y.mul( 300.0 ).mul( sign( p.x ) ) ), p.y.mul( 260.0 ), p.z.mul( 200.0 ) ) ).add( 0.3 ) ) ) ).toVar();
  	const brMiek = float( smoothstep( gr.mul( 2.4 ), gr.mul( 0.6 ), abs( p.y.sub( yb ) ) ).mul( zasB ) ).toVar();
  	alb.mulAssign( sub( 1.0, brMiek.mul( 0.1 ) ) );
  	alb.assign( mix( alb, mix( min( uWlosyT.mul( uWlosyT ).mul( 0.7 ), alb.mul( 0.42 ) ), vec3( 0.3 ), uSiwT.mul( 0.45 ) ), br.mul( 0.8 ) ) );
  	const qo = vec2( ax.sub( 0.0293 ), p.y.add( 0.0032 ) ).toVar();

  	If( uSkoraP.r.greaterThan( 0.0 ).and( p.z.greaterThan( - 0.03 ) ), () => { // tylko przód głowy (lustro GLSL)

  		const oczodol = float( smoothstep( 1.0, 0.7, length( vec2( qo.x.div( 0.0205 ), qo.y.add( 0.0016 ).div( 0.0098 ) ) ) ) ).toVar();
  		const nasada = float( smoothstep( 0.019, 0.012, ax ).mul( smoothstep( 0.006, 0.002, abs( p.y.add( 0.0045 ) ) ) ).mul( step( 0.0, p.z.add( 0.01 ) ) ) ).toVar();
  		const gladka = vec3( mix( max( alb, uSkoraP.mul( 1.2 ) ), uSkoraP.mul( 1.3 ), 0.55 ) ).toVar();
  		alb.assign( mix( alb, gladka, max( oczodol, nasada.mul( 0.8 ) ) ) );
  		const faldG = float( exp( pow( qo.x.div( 0.0135 ), 2.0 ).negate().sub( pow( qo.y.sub( 0.0085 ).div( 0.0022 ), 2.0 ) ) ) ).toVar();
  		const powieka = float( smoothstep( 0.0085, 0.005, qo.y ).mul( smoothstep( 0.002, 0.0045, qo.y ) ).mul( smoothstep( 0.017, 0.01, abs( qo.x ) ) ) ).toVar();
  		const kacik = float( exp( pow( qo.x.add( 0.0135 ).div( 0.0035 ), 2.0 ).negate().sub( pow( qo.y.div( 0.0035 ), 2.0 ) ) ) ).toVar();
  		const podOk = float( exp( pow( qo.x.div( 0.012 ), 2.0 ).negate().sub( pow( qo.y.add( 0.0078 ).div( 0.0022 ), 2.0 ) ) ) ).toVar();
  		alb.mulAssign( sub( 1.0, faldG.mul( 0.22 ) ).sub( powieka.mul( 0.1 ) ).sub( kacik.mul( 0.18 ) ).sub( podOk.mul( 0.07 ) ) );

  	} );

  	const hG = float( max( 1e-5, sub( 0.0055, mul( 0.0009, clamp( qo.x.div( 0.013 ), 0.0, 1.0 ) ) ).mul( zOtw( p.x ) ) ) ).toVar(), hD = float( max( 1e-5, mul( 0.0039, min( 1.0, zOtw( p.x ).mul( 1.6 ) ) ).mul( zDolna() ) ) ).toVar();
  	const dE = float( length( vec2( qo.x.div( 0.013 ), qo.y.div( select( qo.y.greaterThan( 0.0 ), hG, hD ) ) ) ) ).toVar();
  	const bial = float( smoothstep( 1.0, 0.8, dE ).mul( step( 0.0, p.z.add( 0.01 ) ) ) ).toVar();
  	const qt = vec2( qo.sub( vec2( 0.0, 0.0006 ) ).sub( zWzrok( p.x ) ) ).toVar();
  	const tecz = float( smoothstep( 0.0056, 0.0048, length( qt ) ) ).toVar();
  	const zr = float( smoothstep( 0.0021, 0.0015, length( qt ) ) ).toVar();
  	const oko = vec3( mix( mix( vec3( 0.42, 0.40, 0.38 ), vec3( 0.6, 0.58, 0.55 ), uZSkora.x ), uOkoT.mul( uOkoT ).mul( 0.75 ), tecz ) ).toVar();
  	oko.assign( mix( oko, vec3( 0.02 ), zr ) );
  	oko.mulAssign( sub( 1.0, smoothstep( - 0.0015, hG, qo.y ).mul( mix( 0.5, 0.32, uZSkora.x ) ) ) );
  	oko.mulAssign( sub( 1.0, smoothstep( 0.75, 1.0, abs( qo.x ).div( 0.013 ) ).mul( 0.25 ) ) );
  	const brzeg = float( sub( 1.0, smoothstep( 0.0, 0.22, abs( dE.sub( 1.0 ) ) ) ) ).toVar();
  	const rzesy = float( brzeg.mul( smoothstep( - 0.0015, 0.001, qo.y ) ).mul( step( 0.0, p.z.add( 0.01 ) ) ) ).toVar();
  	const dolna = float( brzeg.mul( smoothstep( 0.001, - 0.0015, qo.y ) ).mul( step( 0.0, p.z.add( 0.01 ) ) ) ).toVar();
  	alb.mulAssign( sub( 1.0, rzesy.mul( 0.55 ) ).sub( dolna.mul( 0.15 ) ) );
  	alb.assign( mix( alb, oko, bial.mul( sub( 1.0, uOczy3d ) ) ) );
  	const zs = float( uZarT.x ).toVar();
  	const gora = float( float( - 0.058 ).add( mul( 0.038, smoothstep( 0.03, 0.068, ax ) ).sub( p.y ) ) ).toVar();
  	const region = float( smoothstep( - 0.003, 0.012, min( min( gora, p.y.add( 0.135 ) ), p.z.add( 0.068 ) ) ) ).toVar();
  	const usta = float( length( vec2( ax.div( 0.028 ), p.y.add( 0.071 ).div( 0.0095 ) ) ) ).toVar();
  	region.mulAssign( smoothstep( 1.0, 1.3, usta ) );
  	const wasy = float( smoothstep( 0.034, 0.022, ax.add( szumT( p.mul( 300.0 ) ).sub( 0.5 ).mul( 0.006 ) ) ).mul( smoothstep( - 0.067, - 0.061, p.y ) ).mul( smoothstep( - 0.045, - 0.053, p.y ) ) ).toVar();
  	const brodka = float( smoothstep( 0.031, 0.016, ax.add( szumT( p.mul( 300.0 ) ).sub( 0.5 ).mul( 0.008 ) ) ).mul( smoothstep( - 0.072, - 0.085, p.y ) ).mul( step( - 0.14, p.y ) ) ).toVar();
  	const przodZ = float( smoothstep( - 0.075, - 0.06, p.z ) ).toVar();
  	wasy.mulAssign( przodZ );
  	brodka.mulAssign( przodZ );
  	const z = float( select( zs.lessThan( 0.5 ), 0.0, select( zs.lessThan( 3.5 ), region, select( zs.lessThan( 4.5 ), max( brodka, wasy ), select( zs.lessThan( 5.5 ), max( region.mul( 0.45 ), wasy ), wasy ) ) ) ) ).toVar();
  	const g = float( select( zs.lessThan( 1.5 ), 0.6, select( zs.lessThan( 2.5 ), 0.75, 0.9 ) ) ).toVar();
  	const szB = float( szumT( p.mul( 380.0 ) ) ).toVar();
  	const kropki = float( mix( 0.55, 1.0, szumT( p.mul( 420.0 ).add( 7.0 ) ) ).mul( mix( 0.7, 1.0, szumT( p.mul( 140.0 ) ) ) ) ).toVar();
  	const pokrZ = float( z.mul( mix( kropki.mul( g ), kropki, smoothstep( 0.75, 0.95, g ) ) ).mul( mix( 0.75, 0.95, smoothstep( 0.5, 0.9, g ) ) ) ).toVar();
  	alb.mulAssign( mix( vec3( 1.0 ), vec3( 0.9, 0.91, 0.93 ), region.mul( uZarT.z ).mul( 0.45 ) ) );
  	const kz = vec3( mix( alb.mul( vec3( 0.55, 0.56, 0.6 ) ), kW, smoothstep( 0.35, 0.9, g ) ).mul( add( 0.75, mul( 0.5, szB ) ) ) ).toVar();
  	kz.assign( max( kz, alb.mul( 0.12 ).add( kW.mul( 1.2 ) ) ) );
  	alb.assign( mix( alb, kz, pokrZ ) );
  	const wn = float( max( smoothstep( 1.25, 0.9, length( vec2( ax.div( 0.026 ), p.y.add( 0.071 ).div( 0.013 ) ) ) ).mul( smoothstep( 0.0, - 0.4, vTwN.z ) ).mul( step( - 0.04, p.z ) ), zUsta( p, ax ) ) ).toVar();

  	alb.assign( mix( alb, vec3( 0.09, 0.03, 0.03 ), wn.mul( 0.85 ) ) );

  	} );
  	return alb;

  } );

  const kolT: W = FnL(() => { const c: W = vec4(materialColor); return vec4(twarzKolor(c.rgb), c.a); })();
  const uSkM = zU(U.uSkMokro, 0); // 2.1.20 (pkt 31): mokra skóra w deszczu — lustro GLSL
  n.colorNode = FnL(() => vec4(kolT.rgb.mul(sub(1.0, uSkM.mul(0.08))), kolT.a))();
  // 2.1.20 (E2): rozpraszanie podpowierzchniowe — lustro GLSL (ciepła poświata krawędzi × albedo, postać 4K)
  n.emissiveNode = kolT.rgb.mul(vec3(0.42, 0.1, 0.1)).mul(pow(sub(1.0, clamp(dot(normalView, positionViewDirection), 0.0, 1.0)), 2.5)).mul(0.2).mul(uOczy3d);
  // 2.1.20 (E2): naturalny połysk strefy T — lustro GLSL (twarzModelu.ts strefaT)
  const strefaT = FnL(() => { const p = vec3(vTw); const ax = abs(p.x);
    return clamp(smoothstep(0.0, 0.04, p.y).mul(smoothstep(0.075, 0.05, p.y)).mul(smoothstep(0.06, 0.03, ax))
      .add(exp(pow(ax.div(0.008), 2.0).negate().sub(pow(p.y.add(0.02).div(0.022), 2.0))))
      .add(exp(pow(ax.sub(0.045).div(0.014), 2.0).negate().sub(pow(p.y.add(0.03).div(0.01), 2.0))).mul(0.7))
      .add(exp(pow(ax.div(0.015), 2.0).negate().sub(pow(p.y.add(0.0775).div(0.0045), 2.0))).mul(2.0)) // 2.1.20: połysk środka dolnej wargi
      .mul(smoothstep(-0.01, 0.02, p.z)), 0.0, 1.0); });
  if (maSzorstkosc(n)) n.roughnessNode = FnL(() => mix(zPolysk(materialRoughness).mul(sub(1.0, strefaT().mul(0.45).mul(uOczy3d))).mul(sub(1.0, uSkM.mul(0.45))), 0.12, zMenisk(vec3(vTw)).mul(uOczy3d)))(); // G50: + film łzowy brzegu powieki
  // 2.1.20 (pkt 44): pory (~1 mm) i ziarno skóry (~3 mm) 4K w zbliżeniu — lustro GLSL (normal_fragment_maps): zaburzenie normalnej
  // z szumu wysokości przez pochodne ekranowe, wygaszone poniżej piksela, bez warg
  n.normalNode = FnL(() => {
    const p = vec3(vTw); const ppP: W = p.mul(900.0), pgP: W = p.mul(vec3(300.0, 380.0, 300.0));
    const stP: W = add(0.55, strefaT().mul(0.45)).mul(sub(1.0, exp(pow(abs(p.x).div(0.03), 2.0).negate().sub(pow(p.y.add(0.075).div(0.014), 2.0)))));
    const hP: W = szumT(ppP).mul(0.6).add(szumT(ppP.mul(2.3).add(7.1)).mul(0.4)).mul(0.00012).mul(sub(1.0, smoothstep(0.35, 0.9, length(fwidth(ppP)))))
      .add(szumT(pgP.add(3.7)).mul(0.0003).mul(sub(1.0, smoothstep(0.6, 1.4, length(fwidth(pgP)))))).mul(stP).mul(uOczy3d).mul(step(0.5, uZSkora.x));
    const N: W = normalView, vSx: W = dFdx(positionView), vSy: W = dFdy(positionView);
    const R1: W = cross(vSy, N), R2: W = cross(N, vSx), fDet: W = dot(vSx, R1);
    return normalize(abs(fDet).mul(N).sub(sign(fDet).mul(R1.mul(dFdx(hP)).add(R2.mul(dFdy(hP))))));
  })();
  return n;
}

// ——— SKÓRA (skoraJednolita.doklejSkore: przedramiona, dłonie — ta sama funkcja skóry co twarz) ———
function skora(dane: unknown, m: THREE.Material): THREE.Material {
  const n = wezlowy(m); const d = dane as { jas?: { value: number }; mokro?: { value: number } } | undefined;
  if (!d?.jas) return n;
  const jas = zU(d.jas), uM = zU(d.mokro, 0); // 2.1.20 (pkt 31): mokra skóra — lustro GLSL doklejSkore
  n.colorNode = FnL(() => { const c: W = vec4(materialColor); return vec4(skoraJednolita(c.rgb, jas).mul(sub(1.0, uM.mul(0.08))), c.a); })();
  if (maSzorstkosc(n)) n.roughnessNode = FnL(() => materialRoughness.mul(sub(1.0, uM.mul(0.45))))();
  return n;
}

// ——— MANKIET CYWILA (pilkarzModel.mankietCywila: rękaw kurtki przy nadgarstku na siatce dłoni) ———
function mankiet(dane: unknown, m: THREE.Material): THREE.Material {
  const n = wezlowy(m); const d = dane as { uK?: { value: THREE.Color }; jas?: { value: number } } | undefined;
  if (!d?.uK) return n;
  const uK = zU(d.uK), jas = d.jas ? zU(d.jas) : float(0);
  const rekaw: W = varying(attribute("aRekaw", "float"));
  n.colorNode = FnL(() => { const c: W = vec4(materialColor); return vec4(mix(skoraJednolita(c.rgb, jas), uK, smoothstep(0.35, 0.65, rekaw)), c.a); })();
  return n;
}

/** 2.3.0: numer i nazwisko w tkaninie koszulki (nadrukKoszulki.NADRUK_GLSL) — plecy i numer z przodu. */
function nadrukTSL(N: { tex: THREE.Texture; tyl: THREE.Vector4; przod: THREE.Vector4; pas: THREE.Vector2; kolor: THREE.Color; obwodka: THREE.Color; waga: { value: number }; ramka: THREE.Vector4; kolorRamki: THREE.Color } | undefined, c: W, p: W, sila: W): void {
  if (!N) return; const maska = (u: W, v: W): W => texture(N.tex as never, vec2(u, v)).rg;
  const w0 = (q: W): W => step(abs(q.sub(0.5)), 0.5), uT: W = sub(0.5, p.x.sub(N.tyl.x).div(N.tyl.z)), vT: W = float(N.tyl.y).sub(p.y).div(N.tyl.w);
  let m: W = maska(uT, vT).mul(w0(uT)).mul(w0(vT)).mul(sub(1.0, smoothstep(-0.045, -0.02, p.z)));
  { const R: W = zU({ value: N.ramka }), q: W = abs(vec2(p.x.sub(N.tyl.x), p.y.sub(R.y.add(R.z).mul(0.5)))).sub(vec2(R.x, R.y.sub(R.z).mul(0.5))).add(R.w), o: W = length(max(q, 0.0)).add(min(max(q.x, q.y), 0.0)).sub(R.w); // jednolite pole na koszulce we wzory
    const f: W = step(0.001, R.x).mul(sub(1.0, smoothstep(-0.045, -0.02, p.z))).mul(sub(1.0, smoothstep(-0.6, 0.6, o.div(max(fwidth(o), 1e-5))))).toVar(); c.assign(mix(c, zU({ value: N.kolorRamki }), f.mul(zU(N.waga)).mul(sila))); m = vec2(m.x, m.y.mul(sub(1.0, f))); }
  if (N.przod.z > 0) { const v: W = float(N.przod.y).sub(p.y).div(N.przod.w); m = m.add(maska(add(0.5, p.x.sub(N.przod.x).div(N.przod.z)), v).mul(smoothstep(0.02, 0.045, p.z)).mul(step(N.pas.x, v)).mul(step(v, N.pas.y))); }
  const w: W = zU(N.waga).mul(sila); c.assign(mix(mix(c, zU({ value: N.obwodka }), min(m.y.mul(w), 1.0)), zU({ value: N.kolor }), min(m.x.mul(w), 1.0)));
}
// ——— STRÓJ (pilkarzModel.materialStroju: pasy / inne rękawy, projekt kompletu z ekranu Stroje, kołnierz, wnętrze koszulki) ———
function stroj(dane: unknown, m: THREE.Material): THREE.Material {
  const n = wezlowy(m); const d = dane as (U & { projekt?: { tex: THREE.Texture; gotowe: { value: number } }; nadruk?: Parameters<typeof nadrukTSL>[0]; rzut?: [number, number, number] }) | undefined;
  if (!d?.uWzor) return n;
  const uKol3d = zU(d.uKol3d), uDod = zU(d.uDod), uSk = zU(d.uSk), uWzor = zU(d.uWzor), uKol = zU(d.uKol), uKolC = zU(d.uKolC), uKolP = zU(d.uKolP), uKolQ = zU(d.uKolQ), uKolC3 = zU(d.uKolC3);
  const p: W = varying(positionGeometry), nG: W = varying(normalGeometry);
  const proj = d.projekt ? { tex: d.projekt.tex, uProj: zU(d.projekt.gotowe), r: d.rzut ?? [0, 0, 1] } : null;
  n.colorNode = FnL(() => {
    const c0: W = vec4(materialColor); const c: W = vec3(c0.rgb).toVar();
    const ax: W = abs(p.x);
    const wzorZUniform = () => {
      If(uWzor.greaterThan(0.5).and(uWzor.lessThan(1.5)).and(fract(p.x.add(0.5).mul(7.5)).greaterThan(0.5)).and(ax.lessThan(0.2)).or(uWzor.greaterThan(1.5).and(uWzor.lessThan(2.5)).and(ax.greaterThan(p.y.sub(1.43).mul(-0.32).add(0.21))).and(p.y.greaterThan(1.352))), () => { c.assign(uDod); });
    };
    if (proj) {
      If(proj.uProj.greaterThan(0.5), () => { // projekt kompletu (przód/tył z jednej tekstury, jak stroj3d)
        const [x0, y1, s] = proj.r;
        const przod: W = smoothstep(-0.3, 0.3, normalize(nG).z.mul(1.4).add(p.z.sub(0.02).mul(3.0)));
        const xW: W = select(p.y.lessThan(1.362).and(abs(p.x).lessThan(0.24)), clamp(p.x, -0.187, 0.187), p.x); // bok luźnej koszulki pod pachą poza pasem rękawa i wstawek (jak GLSL)
        const uP: W = clamp(vec2(xW.sub(x0).div(s), float(y1).sub(p.y).div(s)), 0.002, 0.998);
        const uT: W = clamp(vec2(xW.negate().sub(x0).div(s), float(y1).sub(p.y).div(s)), 0.002, 0.998);
        const cP: W = texture(proj.tex as never, vec2(uP.x.mul(0.5), sub(1.0, uP.y.mul(0.5)))).rgb, cT: W = texture(proj.tex as never, vec2(add(0.5, uT.x.mul(0.5)), sub(1.0, uT.y.mul(0.5)))).rgb;
        c.assign(mix(cT, cP, przod));
      }).Else(wzorZUniform);
    } else wzorZUniform();
    nadrukTSL(d.nadruk, c, p, select(frontFacing, 1.0, 0.0));
    // kołnierz przy szyi (uproszczony kolnierz3d.ts: krój okrągły i rodzina serków; ściągacz w prążek, szew pod ściągaczem, lamówka)
    If(uKol3d.lessThan(0.5).and(p.y.greaterThan(1.47)).and(ax.lessThan(0.2)), () => { // 2.1.20 (1a): przy kołnierzu 3D ciała 4K bez malowanego dekoltu
      const kat: W = atan2(p.x, p.z.sub(0.02)), ak: W = abs(kat);
      const az: W = select(p.z.greaterThan(0.02), 0.071, 0.068);
      const e: W = length(vec2(p.x.div(0.074), p.z.sub(0.02).div(az)));
      const yEdge: W = add(1.586, mul(0.036, smoothstep(0.0, 1.5, ak))).sub(mul(0.010, smoothstep(1.8, 3.1, ak)));
      const dist: W = max(e.sub(1.0).mul(0.072), yEdge.sub(p.y)).toVar();
      const w: W = uKolP.x, gl: W = uKolP.y;
      const serek: W = uKol.greaterThan(0.5).and(uKol.lessThan(1.5)).or(uKol.greaterThan(4.5).and(uKol.lessThan(5.5))).or(uKol.greaterThan(7.5).and(uKol.lessThan(9.5)));
      If(serek.and(p.z.greaterThanEqual(0.03)).and(ax.lessThan(0.075)), () => { dist.assign(min(dist, float(1.586).sub(gl.mul(sub(1.0, ax.div(0.075)))).sub(p.y).mul(0.8))); });
      const rib: W = select(uKolQ.z.greaterThan(0.5), 0.985, add(0.93, mul(0.07, step(0.5, fract(kat.mul(38.0))))));
      const f: W = clamp(dist.div(max(w, 0.001)), 0.0, 1.0);
      const cK: W = vec3(uKolC).toVar();
      If(uKolQ.y.greaterThan(0.5), () => { cK.assign(mix(uKolC3, cK, smoothstep(0.1, 0.14, f))); }); // lamówka przy krawędzi
      cK.mulAssign(rib.mul(mix(0.8, 1.0, smoothstep(0.0, 0.0025, dist))));
      c.assign(mix(c, cK, sub(1.0, smoothstep(w.sub(0.0012), w, dist))));
      c.mulAssign(sub(1.0, mul(0.28, smoothstep(w.sub(0.0004), w.add(0.0004), dist).sub(smoothstep(w.add(0.0012), w.add(0.0024), dist)))));
      c.assign(mix(c, uSk, sub(1.0, smoothstep(-0.0008, 0.0008, dist)))); // otwór — skóra postaci
    });
    // wnętrze koszulki (tylne ściany) ciemne
    return vec4(select(frontFacing, c, select(p.y.greaterThan(1.555).and(abs(p.x).lessThan(0.1)), uKolC, c).mul(select(abs(p.x).lessThan(0.3), mix(0.7, 0.3, smoothstep(0.996, 1.012, p.y)), 0.3))), c0.a);
  })();
  return n;
}

// ——— GETRY (pilkarzModel.materialGetrow: opuszczony getr — nad progiem skóra albo długie lajkry) ———
// P20: getry kompletu meczowego (ubior3d.getryWMaterial, userData.getryU — te same obiekty uniformów): wałek zrolowanego getra,
// ochraniacz nad wałkiem (płytka, nadruk, rękaw), pasek ochraniacza oraz OPASKI na ochraniacze (gumka z lamówką, nadruk marki
// z tekstury teksturaNapisuMarki, patka na rzep z tyłu łydki) i TAŚMA (równe poziome zwoje) — ten sam rysunek co OPASKA_GLSL.
// Bez wypychania siatki i bump-mapy z pochodnych (WebGPU: płaskie cieniowanie wypukłości; kolor, nadruk i rzep — 1:1).
const PI_T = 3.14159265, TAU_T = 6.2831853, PRZEJSCIE_T = 0.022; // PRZEJSCIE_T = opaski3d.PRZEJSCIE_PLYTKI
const wrapT = (a: W): W => mod(a.add(PI_T), TAU_T).sub(PI_T);
const lum3 = (K: W): W => dot(K, vec3(0.299, 0.587, 0.114));
/** opMaska z OPASKA_GLSL (P.z < 0,5 — brak opaski). */
const opMaskaT = (P: W, y: W, e: W): W => select(P.z.lessThan(0.5), float(0), smoothstep(P.x.sub(e.mul(0.5)), P.x.add(e.mul(0.5)), y).mul(sub(1.0, smoothstep(P.y.sub(e.mul(0.5)), P.y.add(e.mul(0.5)), y))));
/** opLogo z OPASKA_GLSL: logo powtarzane równo na łuku poza patką rzepu (nieparzysta liczba — jedno na środku przodu). */
const opLogoT = (tex: W, a: W, v: W, r: W, hB: W, tabC: W, tabL: number, skL: W | number = 0.74): W => {
  const lh: W = hB.mul(skL), lw: W = lh.mul(4.0);
  const L: W = r.mul(TAU_T).sub(tabL + 0.02);
  const n: W = max(1.0, floor(L.div(lw.mul(1.25)).sub(1.0).mul(0.5)).mul(2.0).add(1.0)), sp: W = L.div(n);
  const s: W = mod(a.sub(tabC), TAU_T).mul(r).sub(0.5 * tabL + 0.02);
  const k: W = floor(s.div(sp)), du: W = s.sub(k.add(0.5).mul(sp)).div(lw).add(0.5), dv: W = v.sub(0.5).mul(hB).div(lh).add(0.5);
  const w: W = step(0.0, s).mul(step(s, L)).mul(step(0.0001, du)).mul(step(du, 0.9999)).mul(step(0.0001, dv)).mul(step(dv, 0.9999));
  return tex(clamp(vec2(du, dv), 0.001, 0.999)).a.mul(w);
};
/** opKolor z OPASKA_GLSL: opaska (P.z = 1: gumka, lamówka, nadruk, rzep i patka) albo taśma (P.z = 2: równe zwoje, cięcie końca). */
const opKolorT = (tex: W, P: W, K: W, zw: W, y: W, a: W, base: W, logo: W, r: W, e: W): W => {
  const cien: W = sub(1.0, smoothstep(0.0, 0.006, P.x.sub(y))).mul(step(y, P.x)).add(sub(1.0, smoothstep(0.0, 0.004, y.sub(P.y))).mul(step(P.y, y)).mul(0.6));
  const m: W = opMaskaT(P, y, e);
  const b: W = base.mul(sub(1.0, cien.mul(cien).mul(0.45).mul(sub(1.0, m)))); // P20b: cień pod odstającą opaską
  const hB: W = max(P.y.sub(P.x), 0.001), v: W = clamp(y.sub(P.x).div(hB), 0.0, 1.0);
  const lum: W = lum3(K), jasna: W = lum.greaterThan(0.6), drob: W = sub(1.0, smoothstep(0.0003, 0.0012, e));
  const ciemna: W = select(lum.lessThan(0.15), vec3(0.025), vec3(0.0));
  // ——— opaska (2.1.14: rodzaj 3 — bez rzepu i patki, mniejszy nadruk: frotki i bandaże na rękach) ———
  const bezRz: W = step(2.5, P.z);
  let c: W = K.mul(select(jasna, 0.9, 1.0));
  c = c.mul(add(0.93, smoothstep(0.5, 0.0, abs(v.sub(0.5))).mul(0.1)));
  c = c.mul(sub(1.0, drob.mul(0.05).mul(add(0.5, sin(y.sub(P.x).mul(4200.0)).mul(0.5)))));
  const lam: W = sub(1.0, smoothstep(sub(0.0016, e), add(0.0016, e), min(y.sub(P.x), P.y.sub(y))));
  c = mix(c, K.mul(select(jasna, 0.7, 0.78)).add(ciemna), lam);
  const tabL = 0.04, tabC: W = P.w.mul(0.08).add(PI_T), d: W = wrapT(a.sub(tabC)).mul(r);
  const druk: W = select(lum.greaterThan(0.55), vec3(0.07), vec3(0.96));
  c = mix(c, druk, opLogoT(tex, a, v, r, hB, tabC, tabL, select(bezRz.greaterThan(0.5), float(0.4), float(0.74))).mul(sub(1.0, lam)).mul(step(0.5, logo)).mul(sub(1.0, step(1.5, P.z).mul(step(P.z, 2.5))))); // marka tylko na opasce
  const rz: W = step(0.5 * tabL, d).mul(sub(1.0, step(0.5 * tabL + 0.02, d))).mul(step(0.14, v)).mul(sub(1.0, step(0.86, v))).mul(sub(1.0, bezRz));
  const fz: W = fract(sin(dot(floor(vec2(a.mul(r), y).mul(1600.0)), vec2(12.9898, 78.233))).mul(43758.5453));
  const rzB: W = rz.mul(sub(1.0, smoothstep(0.0007, e.add(0.0007), min(min(d.sub(0.5 * tabL), sub(0.5 * tabL + 0.02, d)), min(v.sub(0.14), sub(0.86, v)).mul(hB)))));
  c = mix(c, K.mul(select(jasna, 0.58, 0.62)).mul(add(0.8, fz.mul(0.35))).add(select(lum.lessThan(0.15), vec3(0.035), vec3(0.0))), rz);
  c = c.mul(sub(1.0, rzB.mul(0.3)));
  const q: W = vec2(d, v.sub(0.5).mul(hB)), hb: W = vec2(0.5 * tabL, hB.mul(0.5).sub(0.0008));
  const qq: W = abs(q).sub(hb).add(0.004); const sdf: W = length(max(qq, 0.0)).add(min(max(qq.x, qq.y), 0.0)).sub(0.004);
  const pk: W = sub(1.0, smoothstep(e.negate(), e, sdf)).mul(sub(1.0, bezRz));
  const cienP: W = sub(1.0, smoothstep(0.0, 0.0028, sdf)).mul(step(0.0, sdf)).mul(step(0.0, d)).mul(sub(1.0, bezRz));
  c = c.mul(sub(1.0, cienP.mul(0.6)));
  let pc: W = K.mul(select(jasna, 0.86, 0.95)).mul(add(0.95, smoothstep(0.5, 0.0, abs(v.sub(0.5))).mul(0.07)));
  const nic: W = sub(1.0, smoothstep(0.00025, e.add(0.00025), abs(sdf.add(0.0026)))).mul(step(0.5, fract(abs(q.x).add(abs(q.y)).mul(520.0))));
  pc = mix(pc, select(lum.greaterThan(0.55), K.mul(0.45), min(K.mul(1.8).add(0.25), vec3(1.0))), nic);
  pc = pc.mul(sub(1.0, sub(1.0, smoothstep(0.0, 0.0012, abs(sdf))).mul(0.4)));
  const cOp: W = mix(c, pc, pk);
  // ——— taśma ———
  const hz: W = hB.div(max(zw, 1.0)), sT: W = y.sub(P.x).div(hz), f: W = fract(sT), dz: W = f.mul(hz);
  let t: W = K.mul(select(lum.greaterThan(0.6), 0.88, 1.0)).mul(add(0.95, smoothstep(0.0, 1.0, f).mul(0.06)));
  const kr: W = sub(1.0, smoothstep(0.0005, e.add(0.0005), dz)).mul(step(0.5, sT));
  const pod: W = sub(1.0, smoothstep(0.0005, e.add(0.0005), hz.sub(dz))).mul(step(sT, zw.sub(0.5)));
  t = t.mul(sub(1.0, max(kr, pod.mul(0.5)).mul(0.24)));
  const mk: W = step(5.0, P.w); // miękka taśma na ręce (OPASKA_GLSL)
  t = t.mul(sub(1.0, mk.mul(pow(sub(1.0, smoothstep(0.0, 0.007, hz.sub(dz))), 1.6).mul(0.15).mul(step(sT, zw.sub(0.5))).add(drob.mul(0.035).mul(sin(y.sub(P.x).mul(5200.0)).mul(0.5).add(0.5))))));
  t = t.mul(add(1.0, smoothstep(0.0005, 0.0014, dz).mul(sub(1.0, smoothstep(0.0014, 0.003, dz))).mul(step(0.5, sT)).mul(0.06)));
  const dE: W = wrapT(a.sub(P.w)).mul(r), ost: W = step(zw.sub(1.0), sT);
  const kon: W = ost.mul(sub(1.0, smoothstep(0.00035, e.add(0.00035), abs(dE))));
  t = t.mul(sub(1.0, kon.mul(0.45)).sub(ost.mul(step(0.0, dE)).mul(sub(1.0, smoothstep(0.0, 0.0025, dE))).mul(0.15)));
  return select(P.z.lessThan(0.5), base, mix(b, select(P.z.lessThan(1.5).or(P.z.greaterThan(2.5)), cOp, t), m));
};
/** opBarwa z OPASKA_GLSL: połysk krawędzi w barwie opaski, na szarej i czarnej biały. */
const opBarwaT = (K: W): W => { const mx: W = max(K.r, max(K.g, K.b)), mn: W = min(K.r, min(K.g, K.b)), nas: W = mx.sub(mn).div(max(mx, 0.01)); return mix(vec3(1.0), K.div(max(mx, 0.01)).mul(0.75), smoothstep(0.15, 0.6, nas)); };
const opBlaskT = (P: W, K: W, zw: W, y: W, e: W): W => {
  const m: W = opMaskaT(P, y, e), ciem: W = sub(1.0, smoothstep(0.12, 0.55, lum3(K)));
  const brzeg: W = sub(1.0, smoothstep(0.0, 0.0018, min(y.sub(P.x), P.y.sub(y))));
  const hz: W = P.y.sub(P.x).div(max(zw, 1.0)), dz: W = fract(y.sub(P.x).div(hz)).mul(hz);
  return m.mul(ciem).mul(select(P.w.greaterThanEqual(5.0).and(P.z.greaterThan(1.5)).and(P.z.lessThan(2.5)), float(0), float(1))).mul(select(P.z.lessThan(1.5).or(P.z.greaterThan(2.5)), brzeg.mul(0.05), sub(1.0, smoothstep(0.0006, 0.002, dz)).mul(0.04).add(brzeg.mul(0.05)).add(0.012)));
};

// 2.1.20 (sesja 5): kolor materiału zawsze jako vec4(materialColor) — typ znany od razu. Surowy materialColor w select/If
// (c0.rgb, c0.a w gałęzi) dawał w GLSLNodeBuilder.getTypeFromLength null → port getrów nie budował się w WebGPU.
function getry(dane: unknown, m: THREE.Material): THREE.Material {
  const n = wezlowy(m); const d = dane as U | undefined;
  if (!d?.uProg) return n;
  const uSk = zU(d.uSk), uProg = zU(d.uProg), uLajG = zU(d.uLajG, new THREE.Vector4(0, 0, 0, 9)), uPod = zU(d.uPod, 0);
  const y: W = varying(positionGeometry.y);
  const G = m.userData.getryU as U | undefined; // P20: komplet meczowy (opaski, taśma, wałek, ochraniacz)
  const kit = G ? (() => {
    const g = (k: string, z?: unknown): W => zU(G[k], z);
    // nadruk marki: każda próbka to własny węzeł tekstury śledzący bieżącą teksturę marki (zmiana kompletu = nowa tekstura)
    const tex = (uvN: W): W => texture(G.uOpLogo.value as never, uvN).onRenderUpdate(() => G.uOpLogo.value as never);
    return { uWal: g("uWal"), uWalK: g("uWalK"), uNag: g("uNag"), uNagK: g("uNagK"), uOpN: g("uOpN"), uOpK: g("uOpK"), uOpNK: g("uOpNK"), uOpKK: g("uOpKK"), uOpZ: g("uOpZ"),
      uOpM: g("uOpM"), uNagP: g("uNagP"), uNagA: g("uNagA"), uPasK: g("uPasK"), tex };
  })() : null;
  const nG: W = varying(normalGeometry);
  n.colorNode = FnL(() => {
    const c0: W = vec4(materialColor);
    const nad: W = select(y.greaterThan(uLajG.w), uLajG.rgb.mul(add(0.94, mul(0.06, smoothstep(uProg, uProg.add(0.012), y)))), select(uPod.greaterThan(0.5), vec3(-1.0), uSk)); // 2.1.20: −1 = skóra spod getra (postać 4K)
    let c: W = select(y.greaterThan(uProg), nad, c0.rgb);
    if (kit) {
      const K = kit; const nz: W = nG.z, nx: W = nG.x, opA: W = atan2(nx, nz), e: W = max(fwidth(y), 0.00025);
      const hNag: W = smoothstep(K.uNag.x, K.uNag.x.add(0.014), y).mul(sub(1.0, smoothstep(K.uNag.y.sub(0.012), K.uNag.y, y))).mul(smoothstep(0.2, 0.62, nz));
      c = c.mul(add(1.0, hNag.mul(0.05)).sub(hNag.mul(0.12).mul(sub(1.0, smoothstep(0.0, 0.25, hNag)))));
      c = select(y.greaterThan(K.uWal.x).and(y.lessThan(K.uWal.y)), K.uWalK, c);
      // ochraniacz nad zrolowanym getrem (płytka z przodu goleni, nadruk, rękaw kompresyjny, pasek z opaską)
      const rekaw: W = K.uNagP.y.greaterThan(0.5);
      const wOch: W = y.greaterThan(K.uNag.z).and(y.lessThan(K.uNag.w.add(select(rekaw, 0.012, 0.0))));
      let cO: W = select(rekaw, K.uPasK.mul(add(0.92, sin(y.mul(1400.0)).mul(0.08))), c);
      const oGora: W = K.uNag.w.sub(sub(1.0, smoothstep(0.35, 0.9, nz)).mul(0.016)), oPrzod: W = smoothstep(0.16, 0.26, nz);
      const nad2: W = K.uNagP.z;
      let oC: W = K.uNagK.mul(add(0.88, smoothstep(K.uNag.z, oGora, y).mul(0.18)));
      oC = select(nad2.greaterThan(0.5).and(nad2.lessThan(1.5)).and(fract(y.mul(55.0)).lessThan(0.3)), K.uNagA, oC);
      oC = select(nad2.greaterThan(1.5).and(nad2.lessThan(2.5)).and(abs(nx).lessThan(0.12)), K.uNagA, oC);
      oC = select(nad2.greaterThan(2.5).and(nad2.lessThan(3.5)).and(abs(nx).lessThan(0.09)).and(y.greaterThan(oGora.sub(0.045))).and(y.lessThan(oGora.sub(0.014))), K.uNagA, oC);
      oC = select(nad2.greaterThan(3.5).and(nad2.lessThan(4.5)).and(y.greaterThan(oGora.sub(0.04))).and(y.lessThan(oGora.sub(0.012))), select(y.greaterThan(oGora.sub(0.026)), vec3(0.92), vec3(0.72, 0.03, 0.09)), oC);
      oC = select(nad2.greaterThan(4.5).and(step(0.55, fract(y.mul(70.0))).mul(step(0.5, fract(nx.mul(7.0)))).greaterThan(0.5)), K.uNagA, oC);
      oC = select(rekaw, mix(K.uPasK.mul(1.12), oC, 0.25), oC);
      const oObrys: W = max(step(oGora.sub(0.0028), y), sub(1.0, smoothstep(0.26, 0.34, nz)));
      cO = select(y.lessThan(oGora).and(oPrzod.greaterThan(0.0)), mix(cO, oC.mul(sub(1.0, oObrys.mul(0.5))), oPrzod), cO);
      const Pp: W = vec4(K.uNagP.x.sub(0.009), K.uNagP.x.add(0.009), select(K.uNagP.w.greaterThan(0.5), 1.0, 2.0), 0.0);
      cO = select(K.uNagP.x.lessThan(1.0), opKolorT(K.tex, Pp, K.uPasK, float(1.0), y, opA, cO, K.uNagP.w, K.uOpM.z, e), cO);
      c = select(wOch, cO, c);
      // opaski / taśma na getrze (pod kolanem i nad kostką)
      c = opKolorT(K.tex, K.uOpN, K.uOpNK, K.uOpZ.x, y, opA, opKolorT(K.tex, K.uOpK, K.uOpKK, K.uOpZ.y, y, opA, c, K.uOpM.y, K.uOpM.w, e), K.uOpM.x, K.uOpM.z, e);
    }
    return vec4(c, select(uPod.greaterThan(0.5).and(c.x.lessThan(-0.5)), 0.0, c0.a));
  })();
  if (d.uPod) n.alphaTest = 0.5; // 2.1.20: odsłonięta skóra pod opuszczonym getrem (postać 4K) — fragmenty getra odrzucane
  if (kit && G) { // P20b: wypukłość płytki ochraniacza (gładka siatka PN) i ściśnięcie getra pod pierścieniem opaski — jak GLSL_WYPUKLOSC
    const uNagG = zU(G.uNagG, 0), Gk = kit;
    n.positionNode = FnL(() => {
      const yG: W = positionGeometry.y, nz: W = normalGeometry.z;
      const A: W = smoothstep(Gk.uNag.x, Gk.uNag.x.add(PRZEJSCIE_T), yG).mul(sub(1.0, smoothstep(Gk.uNag.y.sub(PRZEJSCIE_T), Gk.uNag.y, yG)));
      const F: W = smoothstep(BOK_PLYTKI[0], BOK_PLYTKI[1], nz).mul(add(0.7, smoothstep(0.5, 0.95, nz).mul(0.3)));
      const sc = (P: W): W => select(P.z.lessThan(0.5), float(0), smoothstep(P.x.sub(0.002), P.x.add(0.001), yG).mul(sub(1.0, smoothstep(P.y.sub(0.001), P.y.add(0.002), yG))).mul(-0.0012));
      const d: W = uNagG.mul(A).mul(F).add(sc(Gk.uOpN)).add(sc(Gk.uOpK));
      return positionLocal.add(normalLocal.mul(d));
    })();
  }
  if (kit) n.emissiveNode = FnL(() => { const e: W = max(fwidth(y), 0.00025); return opBarwaT(kit.uOpNK).mul(opBlaskT(kit.uOpN, kit.uOpNK, kit.uOpZ.x, y, e)).add(opBarwaT(kit.uOpKK).mul(opBlaskT(kit.uOpK, kit.uOpKK, kit.uOpZ.y, y, e))); })();
  if (maSzorstkosc(n)) n.roughnessNode = FnL(() => {
    let r: W = select(y.greaterThan(uProg), select(y.greaterThan(uLajG.w), 0.42, float(0.75)), materialRoughness);
    if (kit) { // P20: tkana gumka opaski półmatowa, taśma (winyl) z połyskiem
      const e: W = max(fwidth(y), 0.00025), mN: W = opMaskaT(kit.uOpN, y, e), mK: W = opMaskaT(kit.uOpK, y, e);
      const gum: W = select(kit.uOpN.z.lessThan(1.5), mN, 0.0).add(select(kit.uOpK.z.lessThan(1.5), mK, 0.0));
      const tas: W = select(kit.uOpN.z.greaterThan(1.5), mN, 0.0).add(select(kit.uOpK.z.greaterThan(1.5), mK, 0.0));
      r = mix(mix(r, 0.62, gum), 0.5, tas);
    }
    return r;
  })();
  return n;
}

// ——— P20b: OPASKA / TAŚMA jako pierścień (ubior3d.materialOpasek, opaski3d.geometriaOpasek): atrybut aOp = (y w pasie, kąt,
// pas 0/1 + promień, okluzja); kolor, nadruk marki (tylko opaska), rzep i zwoje — ten sam opKolorT co na getrze ———
function opaska(dane: unknown, m: THREE.Material): THREE.Material {
  const n = wezlowy(m); const G = dane as U | undefined;
  if (!G?.uOpN) return n;
  const g = (k: string, z?: unknown): W => zU(G[k], z);
  const uOpN = g("uOpN"), uOpK = g("uOpK"), uOpNK = g("uOpNK"), uOpKK = g("uOpKK"), uOpZ = g("uOpZ"), uOpM = g("uOpM");
  const tex = (uvN: W): W => texture(G.uOpLogo.value as never, uvN).onRenderUpdate(() => G.uOpLogo.value as never);
  const a4: W = varying(attribute("aOp", "vec4"));
  const pas = (): W[] => { const kol: W = a4.z.lessThan(1.0); const P: W = select(kol, uOpN, uOpK);
    return [P, select(kol, uOpNK, uOpKK), select(kol, uOpZ.x, uOpZ.y), select(kol, uOpM.x, uOpM.y).mul(sub(1.0, step(1.5, P.z).mul(step(P.z, 2.5)))), clamp(a4.x, P.x.add(0.0003), P.y.sub(0.0003))]; };
  n.colorNode = FnL(() => { const [P, K, zw, logo, y] = pas(); const e: W = max(fwidth(y), 0.00025);
    return vec4(opKolorT(tex, P, K, zw, y, a4.y, K, logo, fract(a4.z), e).mul(a4.w), 1.0); })();
  n.emissiveNode = FnL(() => { const [P, K, zw, , y] = pas(); return opBarwaT(K).mul(opBlaskT(P, K, zw, y, max(fwidth(y), 0.00025))); })();
  if (maSzorstkosc(n)) n.roughnessNode = FnL(() => { const [P] = pas(); return select(P.z.lessThan(1.5).or(P.z.greaterThan(2.5)), float(0.62), select(P.w.greaterThanEqual(5.0), float(0.95), float(0.5))); })();
  return n;
}

// ——— SKARPETY (skarpety3d: frotte o ton ciemniejsze; bez kropek antypoślizgowych; P20: taśma — równe poziome zwoje jak w GLSL) ———
function skarpety(dane: unknown, m: THREE.Material): THREE.Material {
  const n = wezlowy(m); const d = dane as U | undefined;
  const uT = zU(d?.uTasma, 0); const y: W = varying(positionGeometry.y);
  // 2.1.14: logo marki butów (umowa osobista) po bokach kostki — ten sam rachunek co GLSL skarpety3d (bok z normalnej modelu)
  const uLon = zU(d?.uSkLogoOn, 0), px: W = varying(positionGeometry.x), nG: W = varying(normalGeometry);
  const logoT = (uvN: W): W => texture((d?.uSkLogo?.value ?? null) as never, uvN).onRenderUpdate(() => d?.uSkLogo?.value as never);
  n.colorNode = FnL(() => {
    const c: W = vec4(materialColor);
    const s: W = y.sub(0.113).div(0.015), dz: W = fract(s).mul(0.015);
    const kr: W = sub(1.0, smoothstep(0.0005, 0.0011, dz)).mul(step(1.0, s));
    const t: W = sub(1.0, kr.mul(0.38)).mul(add(0.96, fract(s).mul(0.05)));
    let rgb: W = c.rgb.mul(select(uT.greaterThan(0.5), t, float(0.9)));
    if (d?.uSkLogo) {
      const nn: W = normalize(nG), bok: W = nn.x.mul(sign(px)), aL: W = atan2(nn.z, abs(bok));
      const hL = 0.015, wL = hL * 4.0;
      const lu: W = vec2(aL.negate().mul(0.042).mul(sign(bok)).mul(sign(px)).div(wL).add(0.5), y.sub(0.163).div(hL).add(0.5));
      const w: W = step(0.0001, lu.x).mul(step(lu.x, 0.9999)).mul(step(0.0001, lu.y)).mul(step(lu.y, 0.9999)).mul(step(0.35, abs(bok))).mul(step(0.5, uLon)).mul(step(uT, 0.5));
      const al: W = smoothstep(0.35, 0.65, logoT(clamp(lu, 0.001, 0.999)).a).mul(w).mul(smoothstep(0.35, 0.5, abs(bok)));
      rgb = mix(rgb, select(dot(rgb, vec3(0.3, 0.59, 0.11)).greaterThan(0.5), vec3(0.08), vec3(0.96)), al);
    }
    return vec4(rgb, c.a);
  })();
  return n;
}

// ——— 2.2.0: RĘKAWICE (bielizna3d.materialRekawic): lustro GLSL — wzór po osi palców, piąstka, szwy, lateks, znak marki; grubość pianki z atrybutu ———
function rekawice(dane: unknown, m: THREE.Material): THREE.Material {
  const n = wezlowy(m), d = dane as U | undefined; if (!d) return n; const v4 = (k: string): THREE.Vector4 => d[k].value as THREE.Vector4, br = (d.uRkB.value as number) > 0.5, K = d.uRkK.value as number, Wz = v4("uRkW"), det = Wz.w > 0.5, mk = (d.uRkMk.value as THREE.Vector2).x, ln = (d.uRkLN.value as number) > 0.5;
  const a1: W = attribute("aRek", "vec4"), a2: W = attribute("aRek2", "vec4"), R: W = varying(a1), Q: W = varying(a2), px: W = varying(positionGeometry), kol = (k: string): W => zU(d[k]);
  n.positionNode = FnL(() => positionLocal.add(normalLocal.mul(br ? a1.w.mul(smoothstep(0.236, 0.272, a1.y)).mul(K > 2.5 && K < 3.5 ? a1.z.mul(0.2).add(1.0) : 1.0) : smoothstep(0.232, 0.25, a1.y).mul(0.0016))))();
  const A = (x: W): W => { const f: W = fwidth(x).mul(0.8).add(1e-6); return smoothstep(f.negate(), f, x); }, P = (x: W): W => mix(A(sin(x)), 0.5, smoothstep(1.2, 2.6, fwidth(x)));
  const hex = (p: W): W => { const s: W = vec2(1.0, 1.7320508), h1: W = floor(p.div(s)).add(0.5), h2: W = floor(p.sub(vec2(0.5, 1.0)).div(s)).add(0.5), q1: W = p.sub(h1.mul(s)), q2: W = p.sub(h2.add(0.5).mul(s)), a: W = abs(select(dot(q1, q1).lessThan(dot(q2, q2)), q1, q2)); return sub(0.5, max(dot(a, s.mul(0.5)), a.x)); };
  n.colorNode = FnL(() => {
    const u: W = R.x, v: W = R.y, fw: W = R.z, ur: W = Q.y, cz: W = Q.z, h: W = Q.w, sx: W = select(px.x.greaterThan(0.0), 1.0, -1.0), c0: W = vec4(materialColor), c: W = vec3(c0.rgb).toVar();
    if (br) {
      const pal: W = smoothstep(0.45, 0.6, fw), d0: W = K > 1.5 && K < 2.5 ? pal.mul(-0.0028) : K > 2.5 && K < 3.5 ? pal.mul(0.0042) : K > 3.5 ? mix(-0.0024, 0.004, sub(1.0, smoothstep(0.026, 0.028, cz))).mul(pal) : float(0.0), g: W = A(h.sub(d0)), wn: W = sub(1.0, g);
      if (det) { const w = Wz.x; let mm: W = w < 0.5 ? A(sub(0.0085, abs(u))) : w < 1.5 ? P(u.add(v).mul(440.0)) : w < 2.5 ? P(v.add(abs(u).mul(0.9)).mul(440.0)) : w < 3.5 ? sub(1.0, A(hex(vec2(u, v).mul(105.0)).sub(0.075))) : w < 4.5 ? A(abs(u).sub(0.0185)) : w < 5.5 ? smoothstep(0.02, 0.12, v.sub(0.25))
          : w < 6.5 ? A(sin(u.mul(330.0).add(sin(v.mul(210.0)).mul(1.8))).add(sin(v.mul(290.0).add(sin(u.mul(190.0).add(1.0)).mul(2.0)))).sub(0.55)) : pal.mul(P(v.mul(520.0)));
        if (ln) mm = mm.mul(smoothstep(0.0185, 0.0192, length(vec2(u, v.sub(0.278))))); c.assign(mix(c, kol("uRkA"), mm.mul(g).mul(0.94))); c.assign(mix(c, kol("uRkKC"), A(sub(0.016, cz)).mul(g)));
        const pp: W = vec2(u, v.sub(0.312)), ps = Wz.y, st: W = A(sub(0.0155, abs(pp.y))).mul(A(sub(0.036, abs(u)))).mul(g);
        if (ps > 0.5) { const f1: W = fract(pp.mul(165.0)).sub(0.5), q: W = ps < 1.5 ? P(pp.y.mul(1250.0)) : ps < 2.5 ? A(sub(0.3, length(f1))) : ps < 3.5 ? float(1.0) : ps < 4.5 ? A(sub(1.0, length(vec2(fract(pp.x.div(0.0185)).sub(0.5).mul(2.5), pp.y.div(0.0125))))) : A(sub(0.4, abs(fract(pp.x.mul(95.0)).sub(0.5))).sub(abs(fract(pp.y.mul(95.0)).sub(0.5))));
          c.assign(mix(c, kol("uRkKS"), q.mul(st).mul(0.95))); const ob: W = max(abs(pp.y).sub(0.0155), abs(u).sub(0.036)); c.mulAssign(sub(1.0, g.mul(0.3).mul(sub(1.0, smoothstep(0.0003, 0.0011, abs(ob)))))); }
        if (Wz.z > 0.5) c.assign(mix(c, kol("uRkKS"), pal.mul(A(sub(0.0021, abs(ur)))).mul(g).mul(A(cz.sub(0.012))).mul(0.9)));
        c.assign(mix(c, kol("uRkKS"), sub(1.0, smoothstep(0.0003, 0.0007, abs(h.sub(d0).sub(0.0021)))).mul(P(v.mul(2300.0))).mul(g).mul(0.85))); }
      c.assign(mix(c, kol("uRkD").mul(P(u.mul(2100.0)).mul(P(v.mul(2100.0))).mul(0.05).add(0.95)), wn)); if (K > 0.5 && K < 1.5) c.assign(mix(c, kol("uRkA").mul(0.92), pal.mul(A(sub(0.0024, abs(h))))));
      c.mulAssign(sub(1.0, sub(1.0, smoothstep(0.0, 0.0013, abs(h.sub(d0)))).mul(0.5))); c.mulAssign(sub(1.0, smoothstep(0.55, 1.0, Q.x).mul(g).mul(0.2)));
      c.mulAssign(sub(1.0, sub(1.0, smoothstep(0.0, 0.0011, abs(abs(u).sub(0.0275)))).mul(g).mul(sub(1.0, pal)).mul(A(sub(0.295, v))).mul(0.22))); c.mulAssign(smoothstep(mk - 0.004, mk + 0.014, v).mul(0.38).add(0.62));
    } else { c.mulAssign(P(u.mul(3200.0)).mul(P(v.mul(2400.0))).mul(0.05).add(0.95)); const kr: W = A(sub(0.3, length(fract(vec2(u, v).mul(240.0)).sub(0.5)))); c.assign(mix(c, kol("uRkD").mul(kr.mul(0.25).add(0.85)), sub(1.0, A(h.add(0.002))).mul(A(v.sub(0.24))))); c.mulAssign(smoothstep(0.23, 0.243, v).mul(0.3).add(0.7)); }
    if (ln) { const q: W = vec2(sx.mul(u).div(0.031).add(0.5), v.sub(0.2625).div(0.031)), w: W = step(0.0, q.x).mul(step(q.x, 1.0)).mul(step(0.0, q.y)).mul(step(q.y, 1.0)).mul(A(h.sub(0.003))); c.assign(mix(c, kol("uRkLK"), texture(d.uRkL.value as never, vec2(q.x, sub(1.0, q.y))).onRenderUpdate(() => d.uRkL.value as never).a.mul(w))); }
    const t: W = dot(vec3(abs(px.x), px.y, px.z).sub(vec3(0.417, 1.278, 0.088)), vec3(0.587, -0.567, 0.578)); // pod mankietem nie rysujemy (jak discard w GLSL)
    return vec4(c, step(br ? mk - 0.0085 : 0.226, t).mul(c0.a));
  })(); n.alphaTest = 0.5; return n;
}

// ——— 2.1.14: OPASKA NA WŁOSY (twarz3d.materialOpaskiGlowy): faktura frotte z mapy + logo marki butów na środku czoła ———
function opaskaGlowy(dane: unknown, m: THREE.Material): THREE.Material {
  const n = wezlowy(m); const d = dane as U | undefined;
  if (!d?.uLogoG) return n;
  const uOn = zU(d.uLogoGOn, 0), uW = zU(d.uLogoGW, 0.06), uvG: W = varying(attribute("uv", "vec2"));
  const logoT = (uvN: W): W => texture(d.uLogoG.value as never, uvN).onRenderUpdate(() => d.uLogoG.value as never);
  const baza: W = n.colorNode ?? null;
  n.colorNode = FnL(() => {
    const c: W = baza ?? materialColor;
    const lu: W = vec2(uvG.x.sub(0.5).div(uW).add(0.5), uvG.y.sub(0.5).div(0.62).add(0.5));
    const w: W = step(0.0001, lu.x).mul(step(lu.x, 0.9999)).mul(step(0.0001, lu.y)).mul(step(lu.y, 0.9999)).mul(step(0.5, uOn));
    const al: W = logoT(clamp(lu, 0.001, 0.999)).a, e: W = max(fwidth(al), 0.02);
    const k: W = smoothstep(sub(0.5, e), add(0.5, e), al).mul(w);
    return vec4(mix(c.rgb, select(dot(c.rgb, vec3(0.299, 0.587, 0.114)).greaterThan(0.45), vec3(0.07), vec3(0.96)), k), c.a);
  })();
  return n;
}

// ——— BUTY (korki3d.materialButa: cholewka w kolorze, podeszwa i rant z atrybutu aBut) ———
function buty(dane: unknown, m: THREE.Material): THREE.Material {
  const n = wezlowy(m); const d = dane as U | undefined;
  if (!d?.uPodeszwa) return n;
  const uPod = zU(d.uPodeszwa), uAk = zU(d.uAkcent);
  const b: W = varying(attribute("aBut", "vec3"));
  n.colorNode = FnL(() => {
    const c0: W = vec4(materialColor); const t: W = b.x, h: W = b.y;
    const pieta: W = sub(1.0, smoothstep(0.12, 0.17, t)).mul(sub(1.0, smoothstep(0.5, 0.56, h))).mul(step(0.02, h));
    const c: W = mix(c0.rgb, uAk, pieta.mul(0.9));
    return vec4(mix(c, uPod, sub(1.0, smoothstep(0.075, 0.1, h))), c0.a);
  })();
  return n;
}

// ——— 2.1.20 (sesja 5, E2): OCZY POSTACI 4K (twarzModelu.oczyPostaci4k) — tęczówka z DNA z tekstury kodowanej (R jasność zrębu,
// B = 1 − promień, A maska ze źrenicą), białko cieplejsze, cień powieki i kącików z położenia w spoczynku. Lustro GLSL 1:1.
// ——— STRÓJ LOD 1/2 (pilkarzModel.wzorStrojuLod): wzór koszulki na piksel na scalonej siatce — lustro GLSL ———
function strojLod(dane: unknown, m: THREE.Material): THREE.Material {
  const n = wezlowy(m); const d = dane as (U & { projekt?: { tex: THREE.Texture; gotowe: { value: number } }; nadruk?: Parameters<typeof nadrukTSL>[0]; rzut?: [number, number, number] }) | undefined;
  if (!d?.uWzor) return n;
  const uWzor = zU(d.uWzor), uDod = zU(d.uDod), uKosz = zU(d.uKosz), uKolL = zU(d.uKolL), uLamL = zU(d.uLamL), uLamS = zU(d.uLamS), p: W = varying(positionGeometry), wzL: W = varying(attribute("aWzorL", "float"));
  const proj = d.projekt ? { tex: d.projekt.tex, uProj: zU(d.projekt.gotowe), r: d.rzut ?? [0, 0, 1] } : null;
  n.colorNode = FnL(() => {
    const c: W = vec3(1.0).toVar(); // kolor wierzchołka mnoży wynik (korpus koszulki — biały)
    If(wzL.greaterThan(0.5), () => { // −1 — spodenki (numer na nogawce: tylko WebGL)
      const ax: W = abs(p.x); c.assign(uKosz);
      If(uWzor.greaterThan(0.5).and(uWzor.lessThan(1.5)).and(fract(p.x.add(0.5).mul(7.5)).greaterThan(0.5)).and(ax.lessThan(0.2)).or(uWzor.greaterThan(1.5).and(uWzor.lessThan(2.5)).and(ax.greaterThan(p.y.sub(1.43).mul(-0.32).add(0.21))).and(p.y.greaterThan(1.352))), () => { c.assign(uDod); });
      if (proj) If(proj.uProj.greaterThan(0.5), () => {
        const [x0, y1, s0] = proj.r; const przod: W = smoothstep(-0.12, 0.12, p.z.sub(0.02).mul(3.0));
        const xW: W = select(p.y.lessThan(1.362).and(ax.lessThan(0.24)), clamp(p.x, -0.187, 0.187), p.x);
        const uP: W = clamp(vec2(xW.sub(x0).div(s0), float(y1).sub(p.y).div(s0)), 0.002, 0.998), uT: W = clamp(vec2(xW.negate().sub(x0).div(s0), float(y1).sub(p.y).div(s0)), 0.002, 0.998);
        c.assign(mix(texture(proj.tex as never, vec2(add(0.5, uT.x.mul(0.5)), sub(1.0, uT.y.mul(0.5)))).rgb, texture(proj.tex as never, vec2(uP.x.mul(0.5), sub(1.0, uP.y.mul(0.5)))).rgb, przod));
      });
      nadrukTSL(d.nadruk, c, p, float(1.0));
      If(wzL.lessThan(1.17), () => { c.assign(uKolL); }).ElseIf(ax.greaterThan(0.236).and(dot(vec3(ax, p.y, p.z).sub(vec3(0.236, 1.511, 0.024)), vec3(0.653, -0.757, -0.011)).greaterThan(uLamS)), () => { c.assign(uLamL); });
    });
    if (m.userData.uSdProg) { const cz: W = varying(attribute("_czesc", "float")); return select(abs(cz.sub(6.0)).lessThan(0.2).and(p.y.greaterThan(zU(m.userData.uSdProg))), vec4(zU(m.userData.uSdSk), 1.0), vec4(c.mul(materialColor.rgb), materialColor.a)); } // opuszczony getr (strojDaleki3d); fałdy z daleka tylko w WebGL
    return vec4(c.mul(materialColor.rgb), materialColor.a);
  })();
  return n;
}

/** G50 (sesja 5): obrót gałki 4K za wzrokiem — lustro GLSL twarzMeczu/galkiOczne (tam w układzie wiązania); tu macierz w układzie
 *  siatki po skinningu (positionNode działa po morfach i skinningu), wybór lewa / prawa z pozycji spoczynkowej. */
function galkaTSL(n: THREE.Material & Record<string, W>, d: U | undefined): void {
  if (!d?.uGalkaSL || !d.uGalkaSP) return;
  const uL: W = zU(d.uGalkaSL), uP: W = zU(d.uGalkaSP);
  n.positionNode = FnL(() => { const p4: W = vec4(positionLocal, 1.0); return mix(uP.mul(p4).xyz, uL.mul(p4).xyz, step(0.0, positionGeometry.x)); })();
}
function rogowka4k(dane: unknown, m: THREE.Material): THREE.Material { const n = wezlowy(m); galkaTSL(n, dane as U | undefined); return n; }
function oczy4k(dane: unknown, m: THREE.Material): THREE.Material {
  const n = wezlowy(m); const d = dane as U | undefined; const mapa = (m as THREE.MeshStandardMaterial).map;
  galkaTSL(n, d);
  if (!d?.uTecz || !mapa) return n;
  const uT = zU(d.uTecz), uS = zU(d.uSrodek, 0.4), uvO: W = varying(attribute("uv", "vec2"));
  n.colorNode = FnL(() => {
    const tO: W = texture(mapa, uvO);
    const rT: W = sub(1.0, pow(tO.b, 0.4545)), gT: W = tO.r;
    const srodek: W = mix(uT, vec3(0.42, 0.27, 0.1), uS);
    let tecz: W = mix(srodek, uT, smoothstep(0.3, 0.62, rT)).mul(add(0.25, gT.mul(1.45)));
    tecz = tecz.mul(sub(1.0, smoothstep(0.88, 1.0, rT).mul(0.4))).mul(smoothstep(0.0, 0.025, rT));
    const bial: W = mix(tO.rgb.mul(vec3(0.93, 0.88, 0.84)), vec3(0.3, 0.27, 0.25), clamp(tO.a.mul(300.0), 0.0, 1.0));
    const p0: W = positionGeometry, dyO: W = p0.y.sub(1.7691), dxO: W = abs(abs(p0.x).sub(0.0329));
    const okl: W = sub(1.0, smoothstep(-0.0025, 0.0025, dyO).mul(0.42)).mul(sub(1.0, smoothstep(-0.003, -0.0058, dyO).mul(0.15))).mul(sub(1.0, smoothstep(0.006, 0.0135, dxO).mul(0.32)));
    return vec4(mix(bial, tecz, tO.a).mul(okl).mul(materialColor.rgb), 1.0);
  })();
  // 2.1.20 (E2): wilgotny refleks oka w układzie kamery (lustro GLSL twarzModelu: emissivemap_fragment), wygaszony pod powieką górną
  n.emissiveNode = FnL(() => {
    const nO: W = normalize(normalView);
    const c: W = pow(max(dot(nO, normalize(vec3(-0.14, 0.0, 0.99))), 0.0), 260.0).mul(1.6).add(pow(max(dot(nO, normalize(vec3(0.2, 0.3, 0.93))), 0.0), 40.0).mul(0.045));
    return vec3(c).mul(sub(1.0, smoothstep(0.004, 0.007, positionGeometry.y.sub(1.7691))));
  })();
  return n;
}

/** 2.1.20 (sesja 5, pkt 31) — lustro GLSL z zasoby/tkaniny.ts: stan stroju w meczu (smugi trawy, błoto, kurz, przemoczenie, pot
 *  koszulki) na wyniku KAŻDEGO portu tkaniny (kolor i szorstkość portu są bazą). Te same obiekty uniformów (ustawStanStroju). */
/** 2.2.0 — lustro GLSL_PLAMA (zasoby/tkaniny): trawa, błoto, piasek, krew w miejscu kontaktu; strój i ciało. */
function plamyTSL(c: W, pz: W, nz: W, bt: THREE.Texture, P: THREE.Vector4[], R: THREE.Vector4[]): void {
  const ax: W = smoothstep(0.35, 0.85, abs(normalize(nz).x)), bq: W = vec2(mix(pz.x, pz.z, ax), pz.y), b1: W = texture(bt, bq.mul(vec2(5.1, 2.6)).add(0.21)).rgb, b2: W = texture(bt, bq.mul(vec2(17.0, 6.0))).rgb, fr = (v: W): W => v.sub(floor(v));
  for (let i = 0; i < P.length; i++) { const Pi: W = uniform(P[i]), Ri: W = uniform(R[i]), jest: W = step(Ri.x, 2.5).mul(Ri.y), szum: W = b1.r.sub(0.5).mul(0.9).add(b2.g.sub(0.5).mul(0.45));
    const dd: W = length(pz.sub(Pi.xyz).div(vec3(Pi.w, Pi.w.mul(1.55), Pi.w))), mm: W = smoothstep(1.0, 0.3, dd.add(szum)).mul(jest), jad: W = smoothstep(0.6, 0.1, dd.add(szum.mul(1.3))).mul(jest);
    const tr: W = c.mul(vec3(0.3, 0.44, 0.13)).add(vec3(0.016, 0.034, 0.004)), bl: W = c.mul(vec3(0.22, 0.18, 0.13)).add(vec3(0.085, 0.056, 0.032).mul(b2.b.mul(0.6).add(0.7))), pi: W = c.mul(0.3).add(vec3(0.46, 0.35, 0.21).mul(b2.b.mul(0.35).add(0.75)));
    c.assign(mix(c, select(Ri.x.lessThan(0.5), mix(tr, tr.mul(0.62), jad.mul(0.7)), select(Ri.x.lessThan(1.5), bl, pi)), mm.mul(select(Ri.x.lessThan(0.5), 0.82, 0.92))));
    // krew: strużka na skórze (R.w = 1) i krople w materiale (R.w = 2) — lustro GLSL_PLAMA
    const q: W = vec2(pz.x.sub(Pi.x), Pi.y.sub(pz.y)).div(Pi.w), kr: W = step(2.5, Ri.x).mul(step(abs(pz.z.sub(Pi.z)), 0.06)).mul(Ri.y), s: W = Ri.z.mul(6.283), st: W = select(Ri.z.greaterThan(0.5), 1.0, -1.0), dr: W = texture(bt, bq.mul(vec2(61.0, 37.0)).add(Ri.z)).g;
    const L: W = fr(Ri.z.mul(7.3)).mul(16.0).add(14.0), t: W = q.y.div(L).clamp(0.0, 1.0), cx: W = sin(q.y.mul(0.42).add(s)).sub(sin(s)).mul(0.6).add(st.mul(t).mul(1.3)), hw: W = mix(0.95, 0.42, t).mul(dr.mul(1.35).add(0.3)).mul(sin(q.y.mul(0.9).add(s.mul(3.0))).mul(0.4).add(0.75)).add(smoothstep(0.88, 0.97, t).mul(0.35));
    const k1: W = max(smoothstep(hw, hw.mul(0.55), abs(q.x.sub(cx))).mul(smoothstep(-0.5, 0.0, q.y)).mul(smoothstep(L.add(0.5), L.sub(0.2), q.y)), smoothstep(1.3, 0.6, length(vec2(q.x.mul(0.55).add(q.y.mul(0.5).mul(st)), q.y.mul(1.5).sub(q.x.mul(0.35).mul(st)))).add(dr.sub(0.5).mul(1.5))).mul(step(Ri.w, 1.1)));
    const r1: W = smoothstep(1.0, 0.1, length(q.sub(vec2(st.mul(3.4), L.mul(0.35))).div(vec2(4.2, 1.9)))).mul(smoothstep(0.3, 0.75, dr)).mul(0.75), skora: W = kr.mul(step(Ri.w, 1.5));
    c.assign(mix(c, c.mul(vec3(0.85, 0.3, 0.26)).add(vec3(0.04, 0.0, 0.0)), r1.mul(skora))); c.assign(mix(c, mix(vec3(0.085, 0.004, 0.004), vec3(0.27, 0.008, 0.006), smoothstep(0.45, 0.95, k1)), smoothstep(0.05, 0.5, k1).mul(0.93).mul(skora)));
    let k2: W = float(0.0); for (let j = 0; j < 6; j++) { const h1: W = fr(sin(s.mul(7.7).add(j * 12.99)).mul(437.58)), h2: W = fr(sin(s.mul(3.1).add(j * 78.23)).mul(915.71)), h3: W = fr(sin(s.mul(5.3).add(j * 39.35)).mul(271.13)), d: W = q.sub(vec2(h1.sub(0.5).mul(1.7), h2.mul(2.4).sub(0.6))).mul(vec2(1.0, 0.8)), r: W = h3.mul(h3).mul(0.17).add(0.07);
      k2 = max(k2, smoothstep(r.mul(1.5), r.mul(0.45), length(d).add(dr.sub(0.5).mul(r).mul(0.7))).mul(h1.mul(0.35).add(0.65))); }
    const r2: W = smoothstep(1.0, 0.0, length(q.sub(vec2(st.mul(0.3), 0.3)).div(vec2(0.8, 0.34)))).mul(smoothstep(0.35, 0.8, dr.mul(0.6).add(b2.r.mul(0.4)))).mul(0.5);
    c.assign(mix(c, c.mul(vec3(0.5, 0.07, 0.06)).add(vec3(0.075, 0.004, 0.003)), max(k2, r2).mul(0.88).mul(kr).mul(step(1.5, Ri.w)))); }
}
/** 2.2.0 — brud i krew na skórze i rękawicach (brudCiala3d) na wyniku portu. */
function cialoTSL(n: THREE.Material & Record<string, W>, st: { plamy: { value: THREE.Vector4[] }; plamyR: { value: THREE.Vector4[] }; brudTex: THREE.Texture; wlosy: { value: number } }, wlosy: boolean): THREE.Material {
  if (wlosy) { const mw: W = max(zU(st.wlosy).mul(0.9), zU(WILGOC_SKORY)), b0: W = n.colorNode ?? materialColor; n.colorNode = FnL(() => { const c: W = vec4(b0); return vec4(pow(max(c.rgb, 0.0), vec3(mw.mul(0.25).add(1.0))).mul(sub(1.0, mw.mul(0.4))), c.a); })(); if (maSzorstkosc(n)) n.roughnessNode = float(n.roughnessNode ?? materialRoughness).mul(sub(1.0, mw.mul(0.4))); return n; }
  const pz: W = varying(positionGeometry), nz: W = varying(normalGeometry), baza: W = n.colorNode ?? materialColor;
  n.colorNode = FnL(() => { const c0: W = vec4(baza), c: W = vec3(c0.rgb).toVar(); plamyTSL(c, pz, nz, st.brudTex, st.plamy.value, st.plamyR.value); return vec4(c, c0.a); })(); return n;
}
type StanTk = { plamy?: { value: THREE.Vector4[] }; plamyR?: { value: THREE.Vector4[] }; brud: { value: number }; bloto: { value: number }; mokro: { value: number }; pot?: { value: number }; piasek?: { value: number }; brudTex?: THREE.Texture };
function stanTkaniny(n: THREE.Material & Record<string, W>, st: StanTk): THREE.Material {
  const bt = st.brudTex; if (!bt) return n;
  const uB = zU(st.brud), uBl = zU(st.bloto), uM = zU(st.mokro), uP = zU(st.pot), uPi = zU(st.piasek, 0), kosz = n.userData?.rodzajTkaniny === "koszulka";
  const pz: W = varying(positionGeometry), nz: W = varying(normalGeometry);
  const maski = FnL(() => { // x: trawa, y: błoto, z: pot, w: nisko
    const ax: W = smoothstep(0.35, 0.85, abs(normalize(nz).x));
    const bm: W = texture(bt, vec2(mix(pz.x, pz.z, ax), pz.y).mul(1.7)).rgb;
    const nisko: W = smoothstep(1.45, 0.35, pz.y);
    const pr: W = sub(1.0, uB.mul(nisko.mul(0.65).add(0.35)));
    const trawa: W = smoothstep(pr, pr.add(0.08), bm.r).mul(uB);
    const prog: W = sub(1.0, uBl.mul(nisko.mul(0.9).add(0.3)));
    const bl: W = smoothstep(prog.sub(0.05), prog.add(0.25), bm.g).mul(min(1.0, uBl.mul(1.5)));
    let pot: W = float(0);
    if (kosz) {
      const most: W = exp(pow(pz.x.div(smoothstep(1.22, 1.52, pz.y).mul(0.085).add(0.038)), 2.0).negate().sub(pow(pz.y.sub(1.42).div(0.15), 2.0))).mul(smoothstep(0.0, 0.06, pz.z));
      const kreg: W = exp(pow(pz.x.div(0.05), 2.0).negate().sub(pow(pz.y.sub(1.3).div(0.18), 2.0))).mul(smoothstep(0.0, -0.06, pz.z));
      const pacha: W = exp(pow(abs(pz.x).sub(0.17).div(0.04), 2.0).negate().sub(pow(pz.y.sub(1.38).div(0.06), 2.0))).mul(ax);
      const szum: W = texture(bt, pz.xy.mul(5.3).add(0.37)).b;
      const lopat: W = exp(pow(abs(pz.x).sub(0.09).div(0.07), 2.0).negate().sub(pow(pz.y.sub(1.36).div(0.12), 2.0))).mul(smoothstep(0.0, -0.05, pz.z)).mul(0.8), brz: W = exp(pow(pz.x.div(0.09), 2.0).negate().sub(pow(pz.y.sub(1.14).div(0.09), 2.0))).mul(0.55), kolp: W = smoothstep(1.5, 1.6, pz.y).mul(0.75);
      const mP: W = max(max(most, kreg), max(lopat, max(brz, kolp))).add(min(most.add(kreg), 1.0).mul(0.35)).add(pacha.mul(0.9)).mul(bm.b.mul(0.4).add(0.6).add(szum.mul(0.35)));
      pot = smoothstep(sub(0.8, uP), sub(1.75, uP), mP).mul(min(1.0, uP.mul(2.0))).mul(sub(1.0, uM));
    }
    return vec4(trawa, bl, pot, bm.b.mul(nisko));
  });
  const baza: W = n.colorNode ?? materialColor;
  n.colorNode = FnL(() => {
    const c0: W = vec4(baza); const c: W = vec3(c0.rgb).toVar(); const mk: W = maski();
    c.assign(mix(c, c.mul(vec3(0.32, 0.45, 0.16)).add(vec3(0.02, 0.035, 0.008)), mk.x.mul(0.75).mul(sub(1.0, uPi))));
    c.assign(mix(c, mix(c.mul(vec3(0.3, 0.24, 0.17)).add(vec3(0.07, 0.05, 0.03).mul(0.85)), c.mul(0.25).add(vec3(0.46, 0.35, 0.21).mul(0.92)), uPi), mk.y.mul(mix(0.85, 0.7, uPi)))); // 2.2.0: piasek plaży
    // GLSL: (0,7 + 0,6·bm.b) — średnio 0,85
    c.mulAssign(sub(1.0, uB.mul(0.18).mul(mk.w)));
    if (st.plamy && st.plamyR) plamyTSL(c, pz, nz, bt, st.plamy.value, st.plamyR.value); // 2.2.0: plamy w miejscu kontaktu (zabrudzenia3d)
    c.assign(mix(c, pow(c, vec3(1.25)).mul(0.78), uM));
    if (kosz) { const pL: W = dot(c, vec3(0.3, 0.55, 0.15));
      c.assign(mix(c, pow(c, vec3(1.3)).mul(0.66).mul(mix(vec3(1.0), vec3(1.0, 0.9, 0.8), smoothstep(0.45, 0.85, pL))), mk.z.mul(0.8))); }
    return vec4(c, c0.a);
  })();
  if (maSzorstkosc(n)) {
    const bazaR: W = n.roughnessNode ?? materialRoughness;
    n.roughnessNode = FnL(() => { const mk: W = maski(); const r: W = float(bazaR).mul(mix(1.0, 0.78, uM)).mul(add(1.0, mk.z.mul(0.12)));
      return mix(r, mix(0.9, 0.35, uM), mk.y); })();
  }
  return n;
}

/** Rejestruje porty postaci w rejestrze portów TSL (portyTSL.ts). Dane z oznaczTSL (WeakMap), klon bez danych — sam materiał. */
export function zarejestrujPortyPostaci(PORTY: Map<string, FabrykaPortu>) {
  const zs = (n: THREE.Material, m: THREE.Material): THREE.Material => { const st = m.userData?.tkanina as StanTk | undefined; const bc = m.userData?.brudCiala as { plamy: never; plamyR: never; wlosy: { value: number }; brudTex: THREE.Texture } | undefined; const bs = m.userData?.brudStroju as { plamy: never; plamyR: never } | undefined; if (bc) return cialoTSL(n as never, bs ? { ...bc, ...bs } : bc, /wlos/i.test(m.name)); return st?.brud ? stanTkaniny(n as never, st) : n; };
  const z = (f: FabrykaPortu): FabrykaPortu => (_d, m) => zs(f(daneTSL(m), m), m);
  PORTY.set("twarz", z(twarz)); PORTY.set("skora", z(skora)); PORTY.set("mankiet", z(mankiet)); PORTY.set("stroj", z(stroj));
  PORTY.set("getry", z(getry)); PORTY.set("skarpety", z(skarpety)); PORTY.set("rekawice", z(rekawice)); PORTY.set("buty", z(buty)); PORTY.set("opaska", z(opaska)); PORTY.set("opaskaGlowy", z(opaskaGlowy)); PORTY.set("oczy4k", z(oczy4k)); PORTY.set("rogowka4k", z(rogowka4k)); /* G50 */ PORTY.set("strojLod", z(strojLod)); // 2.1.14; 2.1.20 oczy 4K
  PORTY.set("tkanina", (_d, m) => zs(wezlowy(m), m)); // fałdy, szwy, nadruki tkaniny, bielizna, akcesoria — w WebGPU bez tych dodatków
}

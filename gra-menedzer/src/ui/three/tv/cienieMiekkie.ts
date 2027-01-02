// Cienie sceny meczu (grafika 4K, etap 1):
//  • miękka krawędź zależna od odległości rzucającego — przy butach ostro, dach trybuny z szerokim półcieniem (jak w słońcu);
//  • druga, gęsta mapa cienia wokół bohatera kadru (2–5 mm na teksel w zbliżeniu): nos, podbródek, rękaw i ręka rzucają cień na ciało;
//  • nocą mapa każdego jupitera skupiona na akcji (stożek światła bez zmian) — cztery wyraźne, miękkie cienie zawodnika.
// Zmiana w ShaderChunk three.js (jedna na aplikację, tylko mapy PCF). Zwykły promień cienia (< 1000) działa jak dotąd, w tekselach;
// 1000 + k — półcień: k tekseli na jednostkę głębi mapy; 2000 + k — to samo i znacznik mapy bliskiej (światło bez własnego oświetlenia).
import * as THREE from "three";

const PROBKI = 12;
/** o tyle głębi mapy dalekiej [ułamek zakresu] odsunięte jest porównanie tam, gdzie działa mapa bliska: 3 m z 580 m (mecz3d/cienSlonca) */
const DALEKO_3M = 0.0052;

const GLSL_PCF = /* glsl */ `
			vec2 txC = vec2( 1.0 ) / shadowMapSize; float katC = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ), prC = shadowRadius;
			if ( shadowRadius >= 1000.0 ) { // szukanie rzucających: średnia odległość → szerokość półcienia
				float sC = 0.0, nC = 0.0;
				for ( int i = 0; i < 8; i ++ ) { float a = katC + float( i ) * 2.39996323; float d = unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy + vec2( cos( a ), sin( a ) ) * sqrt( ( float( i ) + 0.5 ) / 8.0 ) * 12.0 * txC ) ); if ( d < shadowCoord.z ) { sC += d; nC += 1.0; } }
				prC = nC < 0.5 ? - 1.0 : clamp( ( shadowCoord.z - sC / nC ) * ( shadowRadius - ( shadowRadius >= 2000.0 ? 2000.0 : 1000.0 ) ), 1.3, 13.0 );
			}
			if ( prC > 0.0 ) { shadow = 0.0;
				for ( int i = 0; i < ${PROBKI}; i ++ ) { float a = katC + float( i ) * 2.39996323; shadow += texture2DCompare( shadowMap, shadowCoord.xy + vec2( cos( a ), sin( a ) ) * sqrt( ( float( i ) + 0.5 ) / ${PROBKI}.0 ) * prC * txC, shadowCoord.z ); }
				shadow /= ${PROBKI}.0; }
`;

let wlaczone = false;
/** Podmiana fragmentów shadera — przed kompilacją materiałów sceny (import modułu). Gdy three zmieni fragment, zostają cienie standardowe. */
export function wlaczMiekkieCienie(): boolean {
  if (wlaczone) return true;
  const C = THREE.ShaderChunk as unknown as Record<string, string>, a = C.shadowmap_pars_fragment, b = C.lights_fragment_begin;
  const i = a.indexOf("#if defined( SHADOWMAP_TYPE_PCF )"), j = a.indexOf("#elif defined( SHADOWMAP_TYPE_PCF_SOFT )");
  const petla = "directionalLight = directionalLights[ i ];", cien = "getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )";
  const swiatlo = "RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );", k = b.indexOf(petla), l = b.indexOf(swiatlo, k);
  if (i < 0 || j < 0 || k < 0 || l < 0 || !b.includes(cien)) { console.warn("[cienie] inna wersja three — cienie standardowe"); return false; }
  C.shadowmap_pars_fragment = a.slice(0, i) + "#if defined( SHADOWMAP_TYPE_PCF )" + GLSL_PCF + a.slice(j);
  // słońce = światło 0 (mapa daleka: stadion i wszyscy), światło 1 z promieniem ≥ 2000 = mapa bliska wokół bohatera: razem dają jeden cień
  C.lights_fragment_begin = b.slice(0, k) + b.slice(k, l).replace(cien, /* glsl */ `cienKierunkowy
		#if ( UNROLLED_LOOP_INDEX == 0 ) && ( NUM_DIR_LIGHT_SHADOWS == 2 )
			( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ], vDirectionalShadowCoord[ 0 ], directionalShadowMap[ 1 ], directionalLightShadows[ 1 ], vDirectionalShadowCoord[ 1 ] )
		#else
			( directionalShadowMap[ i ], directionalLightShadow, vDirectionalShadowCoord[ i ] )
		#endif
		`) + /* glsl */ `
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX == 1 ) && ( NUM_DIR_LIGHT_SHADOWS == 2 )
		if ( directionalLightShadow.shadowRadius < 2000.0 )
		#endif
		` + b.slice(l);
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(/#endif\s*$/, /* glsl */ `
	#if NUM_DIR_LIGHT_SHADOWS > 0
	float cienKierunkowy( sampler2D m, DirectionalLightShadow s, vec4 p ) { return getShadow( m, s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, p ); }
	float cienKierunkowy( sampler2D m, DirectionalLightShadow s, vec4 p, sampler2D mb, DirectionalLightShadow sb, vec4 pb ) {
		if ( sb.shadowRadius < 2000.0 ) return getShadow( m, s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, p );
		vec3 o = abs( pb.xyz / pb.w * 2.0 - 1.0 ); float w = 1.0 - smoothstep( 0.86, 0.98, max( o.x, max( o.y, o.z ) ) ); // w mapie bliskiej: daleka tylko od rzeczy ponad 3 m wyżej (dach, trybuna)
		float c = getShadow( m, s.shadowMapSize, s.shadowIntensity, s.shadowBias - w * ${DALEKO_3M}, s.shadowRadius, p );
		if ( w > 0.0 ) c = min( c, mix( 1.0, getShadow( mb, sb.shadowMapSize, s.shadowIntensity, sb.shadowBias, sb.shadowRadius, pb ), w ) );
		return c; }
	#endif
#endif`);
  wlaczone = true; return true;
}

/** JL1: „Słaby” i „Średni” mają jedną mapę cienia na całe boisko (1024 na ok. 60 m, 6 cm na teksel). Na murawie wystarcza, ale na twarzy to trzy–cztery teksele: brudne plamy na policzku i brodzie, twardy brzeg pod nosem i na szyi (uwaga gracza).
 *  Osoba nie rzuca więc przez tak rzadką mapę cienia na samą siebie — liczą się rzeczy dalej niż 1 m w stronę słońca (trybuna, dach, drugi zawodnik). Cień nosa, brody i oczodołów daje skóra (twarzSkora4k.twZaslona, mapa zacienienia), a cień
 *  na murawie zostaje bez zmian. Mapy gęste (portret, hala, 4K z mapą bliską) — bez zmian. Dodatki bez szkieletu (włosy) dostają to przez `OSOBA`. */
{
  const C = THREE.ShaderChunk as unknown as Record<string, string>, k = "vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;";
  if (C.shadowmap_vertex.includes(k)) C.shadowmap_vertex = C.shadowmap_vertex.replace(k, k + /* glsl */ `
			#if ( NUM_DIR_LIGHT_SHADOWS == 1 ) && ( defined( USE_SKINNING ) || defined( OSOBA ) )
			{ mat4 mC = directionalShadowMatrix[ i ]; float teC = 1.0 / max( 1e-6, length( vec3( mC[ 0 ].x, mC[ 1 ].x, mC[ 2 ].x ) ) * directionalLightShadows[ i ].shadowMapSize.x );
			  vDirectionalShadowCoord[ i ].z -= smoothstep( 0.012, 0.035, teC ) * length( vec3( mC[ 0 ].z, mC[ 1 ].z, mC[ 2 ].z ) ); }
			#endif`);
}

const _p = new THREE.Vector3(), _u = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
/** Tangens połowy kąta tarczy słońca × 2 (lekko większy półcień — obraz jak przez obiektyw). MODEL. */
const TARCZA = 0.009;
/** mapa daleka: dach trybuny 25–30 m nad murawą — krawędź cienia na murawie rozmyta na ok. 1 m, nie „kreska” przez boisko. MODEL. */
const TARCZA_DALEKO = 0.012;

export interface CienieSceny {
  /** co klatkę, po ustawieniu kamery: punkt akcji (cel kamery) i jego odległość od kamery */ klatka: (kam: THREE.PerspectiveCamera, cel: ArrayLike<number>) => void;
  /** promień mapy bliskiej [m] (narzędzia) */ promien: () => number; zwolnij: () => void;
}

/**
 * `slonce` — światło kierunkowe z mapą daleką (null — noc), `jupitery` — reflektory z cieniem nocą, `statyczne` — duże części stadionu
 * pomijane w mapie bliskiej (trybuny, dach, kibice), `bok` — bok mapy bliskiej.
 */
export function cienieSceny(scena: THREE.Scene, o: { slonce: THREE.DirectionalLight | null; jupitery: THREE.SpotLight[]; statyczne: THREE.Object3D[]; bok: number }): CienieSceny {
  wlaczMiekkieCienie();
  let R = 20; const C = new THREE.Vector3(); let bl: THREE.DirectionalLight | null = null; const ukryte: THREE.Object3D[] = [];
  if (o.slonce) {
    bl = new THREE.DirectionalLight(0x000000, 0); bl.name = "cienBliski"; bl.castShadow = true; bl.shadow.mapSize.set(o.bok, o.bok); bl.shadow.radius = 2000; bl.shadow.normalBias = 0.006; bl.shadow.bias = -0.0002;
    const k = bl.shadow.camera as THREE.OrthographicCamera; k.near = 1; k.far = 90; scena.add(bl, bl.target);
    const um = bl.shadow.updateMatrices.bind(bl.shadow); // duże siatki stadionu poza mapą bliską; lista rysowania sceny jest już wtedy gotowa, więc obraz ich nie traci
    bl.shadow.updateMatrices = (l: THREE.Light) => { um(l); for (const x of o.statyczne) if (x.visible) { x.visible = false; ukryte.push(x); } };
    const po = scena.onAfterRender; scena.onAfterRender = (...a) => { for (const x of ukryte.splice(0)) x.visible = true; po.apply(scena, a); };
  }
  for (const sp of o.jupitery) { // mapa jupitera patrzy na akcję, nie wzdłuż osi stożka
    const s = sp.shadow, k = s.camera as THREE.PerspectiveCamera; const mac = s as unknown as { _frustum: THREE.Frustum }, pm = new THREE.Matrix4();
    s.updateMatrices = (l: THREE.Light) => {
      _p.setFromMatrixPosition(l.matrixWorld); const d = _p.distanceTo(C), r = Math.max(R, 2.2); k.position.copy(_p); k.lookAt(C); k.fov = THREE.MathUtils.radToDeg(2 * Math.atan(r / d)); k.aspect = 1; k.near = Math.max(1, d - r - 6); k.far = d + r * 1.6 + 6; k.updateProjectionMatrix(); k.updateMatrixWorld();
      pm.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse); mac._frustum.setFromProjectionMatrix(pm); s.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(pm);
      s.radius = Math.min(9, Math.max(1.3, (0.05 + r * 0.0012) / ((2 * r) / s.mapSize.x))); s.normalBias = 0.004 + (r / s.mapSize.x) * 1.6; // głowica świateł jest duża: miękki brzeg ok. 5–10 cm
    };
  }
  return {
    promien: () => R,
    klatka: (kam, cel) => {
      const d = Math.hypot(kam.position.x - cel[0], kam.position.y - cel[1], kam.position.z - cel[2]), pol = d * Math.tan((kam.fov * Math.PI) / 360) * Math.max(1, kam.aspect), blisko = d < 16;
      const r = blisko ? Math.min(7, Math.max(1.7, pol * 1.5 + 0.8)) : Math.min(o.slonce ? 24 : 46, Math.max(12, pol * 1.15)); R = Math.abs(r - R) / R > 0.12 ? r : R; // próg: bez pełzania krawędzi przy drobnym zoomie
      C.set(cel[0], blisko ? Math.max(0.9, cel[1] - 0.2) : 0.9, cel[2]);
      const s = o.slonce; if (!s || !bl) return;
      _z.copy(s.position).sub(s.target.position).normalize(); _x.crossVectors(_u.set(0, 1, 0), _z).normalize(); _y.crossVectors(_z, _x);
      const k = bl.shadow.camera as THREE.OrthographicCamera; if (k.right !== R) { k.left = -R; k.right = R; k.top = R; k.bottom = -R; k.updateProjectionMatrix(); }
      const t = (2 * R) / bl.shadow.mapSize.x, u = C.dot(_x), v = C.dot(_y); _p.copy(C).addScaledVector(_x, Math.round(u / t) * t - u).addScaledVector(_y, Math.round(v / t) * t - v); // przyciąganie do teksela
      bl.target.position.copy(_p); bl.position.copy(_p).addScaledVector(_z, 45); bl.target.updateMatrixWorld(); bl.updateMatrixWorld();
      bl.shadow.radius = 2000 + (89 * TARCZA) / t; bl.shadow.normalBias = 0.003 + t * 0.9;
      const kd = s.shadow.camera as THREE.OrthographicCamera, td = (kd.right - kd.left) / s.shadow.mapSize.x; s.shadow.radius = Math.min(1999, 1000 + ((kd.far - kd.near) * TARCZA_DALEKO) / td); s.shadow.normalBias = 0.02 + td * 0.6;
    },
    zwolnij: () => { if (bl) { scena.remove(bl, bl.target); bl.shadow.dispose(); bl.dispose(); } },
  };
}

var Fizyka = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // ../../pilka/tmp/fiz.ts
  var fiz_exports = {};
  __export(fiz_exports, {
    BOISKO: () => BOISKO,
    BRAMKA: () => BRAMKA,
    LINIE: () => LINIE,
    R: () => R,
    RUCH: () => RUCH,
    cd: () => cd,
    celuj: () => celuj,
    cl: () => cl,
    kolizje: () => kolizje,
    kopia: () => kopia,
    krokCiala: () => krokCiala,
    krokPilki: () => krokPilki,
    nawierzchnia: () => nawierzchnia,
    nowaPilka: () => nowaPilka,
    noweCialo: () => noweCialo,
    obrocKu: () => obrocKu,
    predkosc: () => predkosc,
    profilZAtrybutow: () => profilZAtrybutow,
    symuluj: () => symuluj,
    wyskok: () => wyskok
  });

  // src/engine/przepisyIfab/wymiary.ts
  var PRZEPIS_1 = {
    /** długość linii bocznej: mecze międzynarodowe 100–110 m (ogólnie 90–120 m) */
    dlugosc: { min: 90, max: 120, miedzynarodowe: [100, 110] },
    /** długość linii bramkowej: mecze międzynarodowe 64–75 m (ogólnie 45–90 m) */
    szerokosc: { min: 45, max: 90, miedzynarodowe: [64, 75] },
    /** linie tej samej szerokości, nie szersze niż 12 cm */
    szerLiniiMax: 0.12,
    /** pole bramkowe: 5,5 m od wewnętrznej strony słupków i w głąb boiska */
    poleBramkowe: { odSlupka: 5.5, glebokosc: 5.5 },
    /** pole karne: 16,5 m od wewnętrznej strony słupków i w głąb boiska */
    poleKarne: { odSlupka: 16.5, glebokosc: 16.5 },
    /** punkt karny 11 m od środka linii między słupkami; łuk i koło środkowe r = 9,15 m; łuk rożny r = 1 m */
    punktKarny: 11,
    kolo: 9.15,
    lukRozny: 1,
    /** bramka: 7,32 m między wewnętrznymi krawędziami słupków, 2,44 m od podłoża do spodu poprzeczki; słupki i poprzeczka tej samej
     *  szerokości i grubości, nie większej niż 12 cm */
    bramka: { szer: 7.32, wys: 2.44, slupekMax: 0.12 },
    /** chorągiewki narożne: wysokość co najmniej 1,5 m */
    choragiewkaMin: 1.5,
    /** wymiary pola gry sprzed rozszerzonej szerokości: pole bramkowe i karne mierzone od słupków → szerokość pól */
    get szerPolaKarnego() {
      return this.bramka.szer + 2 * this.poleKarne.odSlupka;
    },
    get szerPolaBramkowego() {
      return this.bramka.szer + 2 * this.poleBramkowe.odSlupka;
    }
  };
  var PRZEPIS_2 = { obwod: { min: 0.68, max: 0.7 }, masa: { min: 0.41, max: 0.45 }, cisnienieAtm: { min: 0.6, max: 1.1 } };

  // src/ui/mecz3d/rdzen/stale.ts
  var BOISKO = { dl: 105, sz: 68 };
  var BRAMKA = {
    szer: PRZEPIS_1.bramka.szer,
    wys: PRZEPIS_1.bramka.wys,
    slupek: PRZEPIS_1.bramka.slupekMax,
    glebokosc: 2
    /* MODEL: głębokość siatki (siatkaBramki: glebGora/glebDol domyślnie 2 m) */
  };
  var LINIE = { karne: PRZEPIS_1.poleKarne.glebokosc, bramkowe: PRZEPIS_1.poleBramkowe.glebokosc, punktKarny: PRZEPIS_1.punktKarny, kolo: PRZEPIS_1.kolo };
  var PILKA = { obwod: (PRZEPIS_2.obwod.min + PRZEPIS_2.obwod.max) / 2, masa: (PRZEPIS_2.masa.min + PRZEPIS_2.masa.max) / 2, get r() {
    return this.obwod / (2 * Math.PI);
  } };
  var DOMYSLNE = { boisko: { ...BOISKO }, bramka: { ...BRAMKA }, linie: { ...LINIE }, pilka: { obwod: PILKA.obwod, masa: PILKA.masa } };
  var sluchacze = [];
  function zmianaBoiska(f) {
    sluchacze.push(f);
    f();
  }
  var POWIETRZE = { rho: 1.225 };
  var G = 9.80665;
  var AERO = { cdSzybka: 0.27, cdWolna: 0.47, vKryzys: 11, szerKryzys: 2.5, clNachylenie: 1.05, clMax: 0.35 };
  function nawierzchnia(w) {
    let e = w.sztuczna ? 0.66 : 0.62, mu = 0.45, crr = w.sztuczna ? 0.068 : 0.078;
    if (w.mokro) {
      e -= 0.05;
      mu = 0.3;
      crr *= 0.72;
    }
    if (w.snieg) {
      e -= 0.1;
      mu = 0.6;
      crr *= 2.2;
    } else if (w.mroz) {
      e += 0.06;
      mu = 0.35;
      crr *= 0.85;
    }
    const z = Math.max(0, Math.min(1, w.zuzycie ?? 0));
    e -= 0.04 * z;
    crr *= 1 + 0.35 * z;
    return { e: Math.max(0.5, Math.min(0.72, e)), mu, crr };
  }
  var RUCH = { vMin: 7.2, vMax: 9.7, aMin: 3.4, aMax: 5.6, hamMax: 7.5, trucht: 2.2, bieg: 4.2, promien: 0.38 };

  // src/ui/mecz3d/rdzen/pilka.ts
  var R = PILKA.r;
  var K_AERO = 0;
  var XB = 0;
  var ZB = 0;
  var RS = 0;
  zmianaBoiska(() => {
    R = PILKA.r;
    const A = Math.PI * R * R;
    K_AERO = 0.5 * POWIETRZE.rho * A / PILKA.masa;
    XB = BOISKO.dl / 2;
    ZB = BRAMKA.szer / 2;
    RS = BRAMKA.slupek / 2;
  });
  var WYG_ROT = 0.04;
  var E_SLUPKA = 0.55;
  var nowaPilka = (x = 0, z = 0) => ({ p: [x, R, z], v: [0, 0, 0], w: [0, 0, 0], ziemia: true });
  var kopia = (s) => ({ p: [...s.p], v: [...s.v], w: [...s.w], ziemia: s.ziemia });
  var predkosc = (s) => Math.hypot(s.v[0], s.v[1], s.v[2]);
  function cd(v) {
    const t = Math.max(0, Math.min(1, (v - (AERO.vKryzys - AERO.szerKryzys)) / (2 * AERO.szerKryzys)));
    const s = t * t * (3 - 2 * t);
    return AERO.cdWolna + (AERO.cdSzybka - AERO.cdWolna) * s;
  }
  var cl = (S) => Math.min(AERO.clMax, AERO.clNachylenie * S);
  function krokPilki(s, dt, w) {
    const [vx, vy, vz] = s.v;
    let ax = 0, ay = 0, az = 0;
    const wx = w.wiatr?.[0] ?? 0, wz = w.wiatr?.[1] ?? 0;
    const nad = s.p[1] > R + 2e-3 || vy > 0.05;
    if (nad) {
      ay -= G;
      const rx = vx - wx, ry = vy, rz = vz - wz, vr = Math.sqrt(rx * rx + ry * ry + rz * rz);
      if (vr > 0.05) {
        const k = K_AERO * cd(vr) * vr;
        ax -= k * rx;
        ay -= k * ry;
        az -= k * rz;
        const [ox, oy, oz] = s.w;
        const cx = oy * rz - oz * ry, cy = oz * rx - ox * rz, cz = ox * ry - oy * rx;
        const cn = Math.sqrt(cx * cx + cy * cy + cz * cz), om = Math.sqrt(ox * ox + oy * oy + oz * oz);
        if (cn > 1e-6 && om > 0.1) {
          const kl2 = K_AERO * cl(R * om / vr) * vr * vr / cn;
          ax += kl2 * cx;
          ay += kl2 * cy;
          az += kl2 * cz;
        }
      }
      const d = 1 - WYG_ROT * dt;
      s.w[0] *= d;
      s.w[1] *= d;
      s.w[2] *= d;
      s.ziemia = false;
    } else {
      const vh = Math.hypot(vx, vz);
      if (vh > 1e-4) {
        const dec = Math.min(vh / dt, w.naw.crr * G + K_AERO * cd(vh) * vh * vh);
        ax -= vx / vh * dec;
        az -= vz / vh * dec;
      }
      s.ziemia = true;
    }
    s.v[0] += ax * dt;
    s.v[1] += ay * dt;
    s.v[2] += az * dt;
    s.p[0] += s.v[0] * dt;
    s.p[1] += s.v[1] * dt;
    s.p[2] += s.v[2] * dt;
    let kontakt = null;
    if (s.p[1] < R) {
      s.p[1] = R;
      if (s.v[1] < -0.6) {
        koziol(s, w.naw);
        kontakt = "murawa";
      } else {
        s.v[1] = 0;
        toczenie(s);
      }
    } else if (s.ziemia) toczenie(s);
    if (w.bramki !== false) kontakt = bramki(s, dt) ?? kontakt;
    return kontakt;
  }
  function toczenie(s) {
    s.w[0] = s.v[2] / R;
    s.w[1] *= 0.97;
    s.w[2] = -s.v[0] / R;
  }
  function koziol(s, n) {
    const vn = -s.v[1];
    s.v[1] = vn * n.e;
    const ux = s.v[0] + s.w[2] * R, uz = s.v[2] - s.w[0] * R, u = Math.hypot(ux, uz);
    if (u > 1e-4) {
      const dv = Math.min(n.mu * (1 + n.e) * vn, 0.4 * u);
      s.v[0] -= ux / u * dv;
      s.v[2] -= uz / u * dv;
      const k = 1.5 * dv / R;
      s.w[2] -= ux / u * k;
      s.w[0] += uz / u * k;
    }
  }
  function bramki(s, dt) {
    const ax = Math.abs(s.p[0]);
    if (ax < XB - 1 || ax > XB + BRAMKA.glebokosc + 1.4) return null;
    const sx = Math.sign(s.p[0]) || 1, cxS = sx * (XB + RS);
    let k = null;
    for (const sz of [-1, 1]) {
      if (s.p[1] > BRAMKA.wys + BRAMKA.slupek + R) break;
      const dx = s.p[0] - cxS, dz = s.p[2] - sz * (ZB + RS), d = Math.hypot(dx, dz);
      if (d < RS + R && d > 1e-6) {
        odbij(s, dx / d, 0, dz / d, RS + R - d);
        k = "slupek";
      }
    }
    if (Math.abs(s.p[2]) < ZB + RS) {
      const dx = s.p[0] - cxS, dy = s.p[1] - (BRAMKA.wys + RS), d = Math.hypot(dx, dy);
      if (d < RS + R && d > 1e-6) {
        odbij(s, dx / d, dy / d, 0, RS + R - d);
        k = "poprzeczka";
      }
    }
    return siatka(s, sx, ax - XB, dt) ?? k;
  }
  var SIATKA = { om: 16, zeta: 0.9, maks: 1.15, tarcie: 3, brzeg: 0.9 };
  function siatka(s, sx, glab, dt) {
    const D = BRAMKA.glebokosc, H = BRAMKA.wys, az = Math.abs(s.p[2]), y = s.p[1];
    if (s.wBramce !== sx && glab > 0 && glab - sx * s.v[0] * dt <= 0 && az < ZB && y < H) s.wBramce = sx;
    if (s.wBramce === sx && glab < -R) s.wBramce = 0;
    if (glab < -R || glab > D + R + SIATKA.maks || az > ZB + R + SIATKA.maks || y > H + R + SIATKA.maks) return null;
    const sz = Math.sign(s.p[2]) || 1;
    let k = null;
    const sciana = (os, n, pen, brzeg) => {
      if (pen <= 0) return;
      const e = Math.max(0, 1 - Math.max(0, brzeg) / SIATKA.brzeg), sztyw = 1 + 8 * e * e;
      const kk = SIATKA.om * SIATKA.om * sztyw, c = 2 * SIATKA.zeta * SIATKA.om * Math.sqrt(sztyw);
      const vn = s.v[os] * n, vn2 = (vn - dt * kk * pen) / (1 + dt * c + dt * dt * kk);
      s.v[os] += (vn2 - vn) * n;
      const t = 1 / (1 + SIATKA.tarcie * dt);
      for (let i = 0; i < 3; i++) if (i !== os) s.v[i] *= t;
      if (pen > SIATKA.maks) {
        s.p[os] -= n * (pen - SIATKA.maks);
        if (s.v[os] * n > 0) s.v[os] = 0;
      }
      k = "siatka";
    };
    const wZasiegu = (a, lo, hi) => a > lo && a < hi;
    if (s.wBramce === sx) {
      sciana(0, sx, glab - (D - R), Math.min(ZB - az, H - y, y));
      sciana(2, sz, az - (ZB - R), Math.min(glab, D - glab, H - y, y));
      sciana(1, 1, y - (H - R), Math.min(glab, D - glab, ZB - az));
    } else {
      const kand = [];
      if (wZasiegu(glab, 0, D) && y < H + R) kand.push([2, -sz, ZB + R - az, Math.min(glab, D - glab, H - y, y)]);
      if (wZasiegu(glab, 0, D) && az < ZB + R) kand.push([1, -1, H + R - y, Math.min(glab, D - glab, ZB - az)]);
      if (az < ZB + R && y < H + R && glab > D - SIATKA.maks) kand.push([0, -sx, D + R - glab, Math.min(ZB - az, H - y, y)]);
      let naj = null;
      for (const c of kand) if (c[2] > 0 && (!naj || c[2] < naj[2])) naj = c;
      if (naj) sciana(naj[0], naj[1], naj[2], naj[3]);
    }
    return k;
  }
  function odbij(s, nx, ny, nz, wnik) {
    s.p[0] += nx * wnik;
    s.p[1] += ny * wnik;
    s.p[2] += nz * wnik;
    const vn = s.v[0] * nx + s.v[1] * ny + s.v[2] * nz;
    if (vn < 0) {
      const j = (1 + E_SLUPKA) * vn;
      s.v[0] -= j * nx;
      s.v[1] -= j * ny;
      s.v[2] -= j * nz;
      s.w[0] *= 0.5;
      s.w[1] *= 0.5;
      s.w[2] *= 0.5;
    }
  }
  function symuluj(s0, T, w, dt = 1 / 120) {
    const s = kopia(s0);
    const n = Math.max(1, Math.round(T / dt));
    const h = T / n;
    for (let i = 0; i < n; i++) krokPilki(s, h, w);
    return s;
  }
  function rotacjaStartowa(kier, krec, rot) {
    const [dx, dz] = kier;
    return [dz * rot, krec, -dx * rot];
  }
  function celuj(c, w) {
    const dx = c.cel[0] - c.start[0], dz = c.cel[2] - c.start[2], d = Math.max(0.05, Math.hypot(dx, dz));
    const kier = [dx / d, dz / d];
    const wl = { ...w, bramki: false };
    const wrot = rotacjaStartowa(kier, c.krec ?? 0, c.rotacja ?? 0);
    let T = c.T ?? (c.v ? d / c.v * 1.12 : c.ziemia ? Math.max(0.5, d / (6 + d * 0.18)) : Math.max(0.7, Math.sqrt(d) * 0.42));
    let wynik = { v: [0, 0, 0], w: wrot, T, blad: 1e9 };
    for (let zew = 0; zew < (c.v ? 4 : 1); zew++) {
      let v = c.ziemia ? [dx / T * 1.25, 0, dz / T * 1.25] : [dx / T, (c.cel[1] - c.start[1]) / T + 0.5 * G * T, dz / T];
      let blad = 1e9;
      for (let it = 0; it < 7; it++) {
        const s = symuluj({ p: [...c.start], v: [...v], w: [...wrot], ziemia: !!c.ziemia }, T, wl);
        const ex = c.cel[0] - s.p[0], ey = c.ziemia ? 0 : c.cel[1] - s.p[1], ez = c.cel[2] - s.p[2];
        blad = Math.hypot(ex, ey, ez);
        if (blad < 0.03) break;
        const k = c.ziemia && Math.hypot(s.v[0], s.v[2]) < 0.05 ? 1.6 : 1;
        v = [v[0] + ex / T * k, v[1] + ey / T, v[2] + ez / T * k];
      }
      wynik = { v, w: wrot, T, blad };
      if (!c.v) break;
      const sp = Math.hypot(v[0], v[1], v[2]);
      if (Math.abs(sp - c.v) < 0.25) break;
      T *= sp / c.v;
    }
    return wynik;
  }

  // src/ui/mecz3d/rdzen/ciala.ts
  var kl = (x, a, b) => x < a ? a : x > b ? b : x;
  var lin = (a, b, t) => a + (b - a) * kl(t, 0, 1);
  function noweCialo(id, sd, bramkarz, pr, p) {
    const t = (a) => (a - 30) / 65;
    const masaK = kl((pr.masa - 75) / 25, -0.6, 0.6);
    return {
      id,
      sd,
      bramkarz,
      p: [p[0], p[1]],
      v: [0, 0],
      h: [sd === 0 ? 1 : -1, 0],
      masa: pr.masa,
      vMax: lin(RUCH.vMin, RUCH.vMax, t(pr.szyb)) * (bramkarz ? 0.92 : 1),
      aMax: lin(RUCH.aMin, RUCH.aMax, t(pr.przysp)) * (1 - 0.18 * masaK),
      aBok: lin(3.2, 6.2, t(pr.zwin)) * (1 - 0.12 * masaK),
      krzepa: kl(0.55 * t(pr.sila) + 0.3 * t(pr.rown) + 0.25 * masaK + 0.1, 0.05, 1.2),
      cel: [p[0], p[1]],
      celV: 0,
      zmecz: 0,
      y: 0,
      vy: 0,
      dystans: 0,
      vSzczyt: 0,
      dystWys: 0,
      sprinty: 0,
      wSprincie: false,
      blok: 0
    };
  }
  function krokCiala(c, dt) {
    if (c.blok > 0) {
      c.blok -= dt;
      c.v[0] *= 1 - 3 * dt;
      c.v[1] *= 1 - 3 * dt;
    }
    const sila = 1 - 0.25 * c.zmecz;
    const vMax = c.vMax * sila, aMax = c.aMax * (1 - 0.7 * c.zmecz);
    const dx = c.cel[0] - c.p[0], dz = c.cel[1] - c.p[1], d = Math.sqrt(dx * dx + dz * dz);
    let vc = 0;
    if (d > 0.05 && c.blok <= 0) vc = Math.min(c.celV, vMax, Math.sqrt(2 * RUCH.hamMax * 0.7 * d));
    const tx = d > 1e-4 ? dx / d * vc : 0, tz = d > 1e-4 ? dz / d * vc : 0;
    let ax = (tx - c.v[0]) / dt, az = (tz - c.v[1]) / dt;
    const sp = Math.sqrt(c.v[0] * c.v[0] + c.v[1] * c.v[1]);
    if (sp > 0.3) {
      const ux = c.v[0] / sp, uz = c.v[1] / sp;
      let al = ax * ux + az * uz, ab = -ax * uz + az * ux;
      al = kl(al, -RUCH.hamMax * sila, aMax * (1 - 0.45 * (sp / vMax)));
      const lb = c.aBok * (1 + 1.2 * (1 - sp / vMax));
      ab = kl(ab, -lb, lb);
      ax = al * ux - ab * uz;
      az = al * uz + ab * ux;
    } else {
      const a = Math.sqrt(ax * ax + az * az);
      if (a > aMax) {
        ax *= aMax / a;
        az *= aMax / a;
      }
    }
    c.v[0] += ax * dt;
    c.v[1] += az * dt;
    const s2 = Math.sqrt(c.v[0] * c.v[0] + c.v[1] * c.v[1]);
    if (s2 > vMax) {
      c.v[0] *= vMax / s2;
      c.v[1] *= vMax / s2;
    }
    c.p[0] += c.v[0] * dt;
    c.p[1] += c.v[1] * dt;
    c.dystans += s2 * dt;
    if (s2 > c.vSzczyt) c.vSzczyt = s2;
    if (s2 > 20 / 3.6) c.dystWys += s2 * dt;
    if (!c.wSprincie && s2 > 25 / 3.6) {
      c.wSprincie = true;
      c.sprinty++;
    } else if (c.wSprincie && s2 < 22 / 3.6) c.wSprincie = false;
    if (s2 > 0.4) {
      const k = kl(dt * (2 + s2 * 1.5), 0, 1);
      obrocKu(c, c.v[0] / s2, c.v[1] / s2, k);
    }
    if (c.y > 0 || c.vy > 0) {
      c.vy -= 9.81 * dt;
      c.y += c.vy * dt;
      if (c.y <= 0) {
        c.y = 0;
        c.vy = 0;
      }
    }
    c.zmecz = kl(c.zmecz + dt * (s2 > 6.5 ? 9e-4 : s2 > 5 ? 4e-4 : s2 > 2.5 ? 1e-4 : -2e-5), 0, 1);
  }
  function obrocKu(c, x, z, k) {
    const hx = c.h[0] + (x - c.h[0]) * k, hz = c.h[1] + (z - c.h[1]) * k, n = Math.sqrt(hx * hx + hz * hz);
    if (n > 1e-6) {
      c.h[0] = hx / n;
      c.h[1] = hz / n;
    }
  }
  function wyskok(c, skocz, vy) {
    if (c.y <= 0) {
      const vm = lin(2.6, 3.4, (skocz - 30) / 65);
      c.vy = vy === void 0 ? vm : Math.min(vy, vm);
    }
  }
  function kolizje(ciala, dt) {
    const R2 = RUCH.promien * 2, wynik = [];
    for (let i = 0; i < ciala.length; i++) {
      const a = ciala[i];
      for (let j = i + 1; j < ciala.length; j++) {
        const b = ciala[j];
        const dx = b.p[0] - a.p[0];
        if (dx > R2 || dx < -R2) continue;
        const dz = b.p[1] - a.p[1];
        if (dz > R2 || dz < -R2) continue;
        const d2 = dx * dx + dz * dz;
        if (d2 >= R2 * R2 || d2 < 1e-8) continue;
        const d = Math.sqrt(d2), nx = dx / d, nz = dz / d;
        const wa = 1 / (a.masa * (0.6 + 0.8 * a.krzepa)), wb = 1 / (b.masa * (0.6 + 0.8 * b.krzepa)), ws = wa + wb;
        const wnik = R2 - d;
        a.p[0] -= nx * wnik * (wa / ws);
        a.p[1] -= nz * wnik * (wa / ws);
        b.p[0] += nx * wnik * (wb / ws);
        b.p[1] += nz * wnik * (wb / ws);
        const vn = (b.v[0] - a.v[0]) * nx + (b.v[1] - a.v[1]) * nz;
        if (vn < 0) {
          const j2 = -(1 + 0.15) * vn / ws;
          a.v[0] -= j2 * wa * nx;
          a.v[1] -= j2 * wa * nz;
          b.v[0] += j2 * wb * nx;
          b.v[1] += j2 * wb * nz;
          if (-vn > 1 && a.sd !== b.sd) wynik.push({ a: a.id, b: b.id, dv: -vn, wygral: wa < wb ? a.id : b.id });
        }
      }
    }
    void dt;
    return wynik;
  }
  function profilZAtrybutow(u, b, a) {
    const g = (k) => u(k) ?? 45;
    return { masa: b?.waga ?? 75, wzrost: b?.wzrost ?? 181, szyb: g("szyb"), przysp: g("przysp"), zwin: g("zwin"), sila: g("sila"), rown: g("rown"), wytrz: g("wytrz"), skocz: g("skocz"), czy: a?.czy, fiz: a?.fiz };
  }
  return __toCommonJS(fiz_exports);
})();

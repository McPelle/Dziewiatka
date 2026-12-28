/* mecz.js — logika meczu (bez grafiki).
   Fizyka piłki (opór, Magnus, kozioł, słupki, siatka) i ciał (masa, przyspieszenie, zderzenia): fizyka.js z projektu Dziewiątka.
   Układ: x wzdłuż boiska (±52,5), z w poprzek (±34, + = bliżej kamery), y w górę. */
(function (G) {
'use strict';
const F = G.Fizyka, LX = 52.5, LZ = 34, GZ = 3.66, GY = 2.44, R = 0.11;
const H = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, t) => a + (b - a) * t, sg = v => v < 0 ? -1 : 1;
// [wzdłuż −1..1, w poprzek −1..1 (− = lewa), linia 0 BR 1 OBR 2 POM 3 NAP, pozycja]
const FORM = {
  '4-3-3': [[-.97, 0, 0, 'BR'], [-.56, -.74, 1, 'LO'], [-.7, -.25, 1, 'ŚO'], [-.7, .25, 1, 'ŚO'], [-.56, .74, 1, 'PO'], [-.2, -.38, 2, 'ŚP'], [-.36, 0, 2, 'DP'], [-.2, .38, 2, 'ŚP'], [.28, -.74, 3, 'LS'], [.38, 0, 3, 'NAP'], [.28, .74, 3, 'PS']],
  '4-4-2': [[-.97, 0, 0, 'BR'], [-.56, -.74, 1, 'LO'], [-.7, -.25, 1, 'ŚO'], [-.7, .25, 1, 'ŚO'], [-.56, .74, 1, 'PO'], [-.1, -.76, 2, 'LP'], [-.3, -.22, 2, 'ŚP'], [-.3, .22, 2, 'ŚP'], [-.1, .76, 2, 'PP'], [.36, -.2, 3, 'NAP'], [.3, .22, 3, 'NAP']],
  '4-2-3-1': [[-.97, 0, 0, 'BR'], [-.56, -.74, 1, 'LO'], [-.7, -.25, 1, 'ŚO'], [-.7, .25, 1, 'ŚO'], [-.56, .74, 1, 'PO'], [-.36, -.25, 2, 'DP'], [-.36, .25, 2, 'DP'], [.1, 0, 2, 'OP'], [.18, -.74, 2, 'LP'], [.18, .74, 2, 'PP'], [.4, 0, 3, 'NAP']],
  '3-5-2': [[-.97, 0, 0, 'BR'], [-.7, -.42, 1, 'ŚO'], [-.74, 0, 1, 'ŚO'], [-.7, .42, 1, 'ŚO'], [-.2, -.82, 2, 'LW'], [-.38, 0, 2, 'DP'], [-.16, -.3, 2, 'ŚP'], [-.16, .3, 2, 'ŚP'], [-.2, .82, 2, 'PW'], [.36, -.2, 3, 'NAP'], [.32, .2, 3, 'NAP']]
};
const KL0 = { strzal: [.93, .51], podanie: [.73, .41], podanieGorne: [.93, .51], strzalWewnetrzna: [.93, .47], strzalPodbicie: [1.1, .47], strzalWolej: [.9, .41], podanieKrotkie: [.83, .37], podanieDlugie: [.87, .5], glowka: [1.2, .5], aut: [1, .6], wslizg: [1.2, .33], bramkarzWykop: [.87, .5], bramkarzWyrzut: [.8, .4], upadekFaul: [1.2, .8], przyjecieKlatka: [.67, .3] };

class Mecz {
  constructor(o) {
    this.o = o; let s = (o.ziarno || 7) >>> 0;
    this.rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    this.gs = () => (this.rnd() + this.rnd() + this.rnd() - 1.5) * 1.2;
    this.naw = F.nawierzchnia({ mokro: o.pogoda === 'deszcz', snieg: o.pogoda === 'snieg', zuzycie: o.szczebel > 5 ? .8 : .1 });
    this.W = { naw: this.naw, bramki: true, wiatr: [0, 0] };
    this.KL = o.klipy || {}; this.czl = o.gracz ?? 0; this.trud = [0, .36, .7, 1][o.poziom ?? 1]; this.czasPol = (o.minuty || 3) * 60; this.kZm = Math.min(9, 2700 / this.czasPol * .55);
    this.ev = []; this.T = 0; this.zegar = 0; this.pol = 1; this.dol = 0; this.nrKop = 0; this.spalK = []; this.pos = 0; this.go = [null, null]; this.dr = [null, null]; this.spal = [0, 0];
    this.tr = Array.from({ length: 36 }, () => [0, 0, 0]); this.trn = 0; this.D = [0, 1].map(t => this.druzyna(t, t ? o.gosc : o.dom)); this.wsz = [...this.D[0].P, ...this.D[1].P];
    if (o.zaw) this.tylko = this.D[o.zaw.t].P[o.zaw.slot]; this.b = F.nowaPilka(0, 0); this.kick0 = this.rnd() < .5 ? 0 : 1; this.srodek(this.kick0);
  }
  druzyna(t, k) {
    const D = { k, t, dir: t ? -1 : 1, form: FORM[k.form] ? k.form : ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2'][Math.floor(this.rnd() * 4)], gole: 0, strz: [], P: [], st: { strz: 0, cel: 0, pos: 0, rozne: 0, faule: 0, zk: 0, cz: 0, spal: 0, pod: 0, podC: 0, odb: 0, xg: 0 } };
    for (let i = 0; i < 11; i++) {
      const sl = FORM[D.form][i], r = this.rnd, ro = sl[2], sk = sl[3], zz = this.o.zaw && this.o.zaw.t === t && this.o.zaw.slot === i ? this.o.zaw : null, o = k.ovr + (k.linie ? k.linie[ro] : 0) + r() * 7 - 3.5, q = a => cl(Math.round(o + a + r() * 10 - 5), 22, 97), sz = /^[LP][SPOW]$/.test(sk) ? 6 : 0;
      const at = { szyb: q([-8, 0, 1, 6][ro] + sz), przysp: q([-4, 0, 2, 6][ro] + sz), zwin: q([2, -3, 4, 5][ro]), sila: q([2, 7, 0, 1][ro]), rown: q(0), wytrz: q(ro === 2 ? 8 : 0), skocz: q(sk === 'ŚO' ? 9 : ro === 3 ? 4 : 0), strz: q([-40, -16, -2, 8][ro]), pod: q([-12, -3, 6, 0][ro]), drb: q([-30, -8, 4, 7][ro]), obr: q([-30, 8, 1, -18][ro]), bram: ro ? 15 : q(4) };
      if (k.sklad && k.sklad[i] && k.sklad[i][4]) Object.assign(at, k.sklad[i][4]); if (zz && zz.at) Object.assign(at, zz.at); const z = zz && !k.zew ? [zz.nazw, ro, zz.nr, 182] : k.sklad && k.sklad[i], wz = z && z[3] || Math.round(175 + r() * 13 + (ro ? sk === 'ŚO' ? 5 : 0 : 8));
      const c = F.noweCialo(t + '-' + i, t, !ro, F.profilZAtrybutow(n => at[n], { waga: wz - 104 + r() * 6, wzrost: wz }), [0, 0]);
      D.P.push({ id: t * 11 + i, t, i, slot: [sl[0], sl[1]], ro, poz: sk, gk: !ro, c, at, zid: z && z[5], nazw: z ? z[0] : '', nr: z && z[2] || (i ? [1, 3, 4, 5, 2, 8, 6, 10, 11, 9, 7][i] : 1), wz, wyg: r(), act: null, cd: 0, stun: 0, tt: 0, dec: r() * .5, kart: 0, out: false, run: null, dive: null, sl: null, skil: 0, prz: null, prob: -1, pt: 0, press: false, gole: 0, s: { pod: 0, podC: 0, str: 0, odb: 0, as: 0, ob: 0, fau: 0, cel: 0 } });
    }
    return D;
  }
  get ctrl() { return this.tylko || this._c; } set ctrl(v) { this._c = v; }
  /** ocena zawodnika 4–10 z tego, co zrobił w meczu */
  ocena(p) { const s = p.s, D = this.D[p.t], r = D.gole - this.D[1 - p.t].gole; return cl(6.1 + p.gole * 1.15 + s.as * .8 + s.podC * .025 - (s.pod - s.podC) * .03 + s.odb * .14 + s.str * .06 + s.ob * .3 - s.fau * .15 - p.kart * .4 + cl(r, -3, 3) * .16, 3.5, 10); }
  naz(p) { return p.nazw || (p.nr + ' ' + p.poz); }
  e(r, o) { this.ev.push(Object.assign({ r }, o)); }
  kl(n) { const k = this.KL[n]; return k ? [k.d, k.k] : KL0[n] || [1, .5]; }
  zyw(t) { return this.D[t].P.filter(p => !p.out); }
  odl(p, x, z) { return H(p.c.p[0] - x, p.c.p[1] - z); }
  najbl(x, z, t, bez) { let b = null, d = 1e9; for (const p of this.D[t].P) { if (p.out || p === bez) continue; const q = this.odl(p, x, z); if (q < d) { d = q; b = p; } } return { p: b, d }; }
  zagraj(p, klip, tempo, wyprz, fn, lock) { const [d, k] = this.kl(klip); p.act = { k: klip, t: Math.max(0, k - wyprz * tempo), tempo, kon: k, dl: d, fn, lock: !!lock, w: 0 }; }

  /* ---------- wznowienia ---------- */
  rozstaw(fn) { const b = this.b.p; for (const p of this.wsz) { if (p.out) continue; const q = fn(p, this.D[p.t]); p.c.p = [q[0], q[1]]; p.c.v = [0, 0]; p.c.cel = [q[0], q[1]]; p.c.celV = 0; p.act = p.dive = p.sl = p.run = null; p.stun = p.skil = p.c.y = p.c.vy = p.c.blok = 0; p.cd = 0; const a = b[0] - q[0], c = b[2] - q[1], n = H(a, c) || 1; p.c.h = [a / n, c / n]; } }
  srodek(t) {
    this.b = F.nowaPilka(0, 0); this.owner = this.trzyma = this.recv = null; this.spalK = []; this.pos = t; const kto = this.zyw(t).slice(-1)[0];
    this.rozstaw((p, D) => { if (p === kto) return [-.55 * D.dir, .05]; let x = cl(p.slot[0] * .55 - .12, -.97, -.04) * LX, z = p.slot[1] * LZ * .82; if (p.t !== t && H(x, z) < 9.6) x = -9.8; return [x * D.dir, z * D.dir]; });
    this.wzn = { typ: 'srodek', t, kto, cz: 0, x: 0, z: 0 }; this.last = kto; this.stan = 'wzn'; this.stT = 0; this.ctrl = this.czl < 0 ? null : t === this.czl ? kto : this.najbl(0, 0, this.czl, this.D[this.czl].P[0]).p; this.e('ciecie');
  }
  przerwa(typ, t, x, z, czas) { this.stan = 'martwa'; this.stT = 0; this.nast = { typ, t, x, z, czas }; this.buf = null; }
  ustawWzn() {
    if (!this.seria) this.zmianySI();
    const n = this.nast, t = n.t, D = this.D[t], d = D.dir, zy = this.zyw(t), gol = LX * d; let { x, z } = n; this.b = F.nowaPilka(x, z); this.owner = this.trzyma = this.recv = null; this.spalK = []; this.pos = t; let kto;
    const pole = zy.filter(p => !p.gk), blisko = pole.slice().sort((a, b) => H(a.slot[0] * LX * d - x, a.slot[1] * LZ * d - z) - H(b.slot[0] * LX * d - x, b.slot[1] * LZ * d - z));
    if (n.typ === 'bramka') kto = zy.find(p => p.gk) || pole[0];
    else if (n.typ === 'aut') kto = blisko[0];
    else if (n.typ === 'rog') kto = pole.filter(p => p.ro > 1).sort((a, b) => b.at.pod - a.at.pod)[0] || pole[0];
    else kto = pole.slice().sort((a, b) => (b.at.strz + b.at.pod * .5) - (a.at.strz + a.at.pod * .5))[this.seria ? this.seria.kto[t] % pole.length : 0];
    const dg = H(gol - x, z), mur = [], prz = this.zyw(1 - t).filter(p => !p.gk); if (n.typ === 'wolny' && dg < 33) mur.push(...prz.slice().sort((a, b) => b.wz - a.wz).slice(0, dg < 25 ? 4 : 3));
    const wPolu = [[9, -5], [7, 3.5], [11, 6], [6, -1.5], [13, -1], [17, 4], [19, -7]]; let ia = 0, ib = 0;
    this.rozstaw((p, Q) => {
      const q = Q.dir;
      if (p === kto) { if (n.typ === 'aut') return [x, z + .25 * sg(z)]; const a = n.typ === 'bramka' ? [d, 0] : [gol - x, (n.typ === 'rog' ? 0 : 0) - z], m = H(a[0], a[1]) || 1, L = n.typ === 'karny' ? 1.9 : 1.1; return [x - a[0] / m * L, z - a[1] / m * L]; }
      if (p.gk) return p.t === t ? [-q * (LX - (n.typ === 'bramka' ? 5 : 14)), 0] : [gol - d * (n.typ === 'karny' ? .15 : 1), n.typ === 'karny' ? 0 : cl(z * .09, -2.6, 2.6)];
      const im = mur.indexOf(p); if (im >= 0) { const m = dg, ux = (gol - x) / m, uz = -z / m, s = (im - (mur.length - 1) / 2) * .62; return [x + ux * 9.15 - uz * s, z + uz * 9.15 + ux * s]; }
      if (n.typ === 'karny') { const k = p.t === t ? ia++ : ib++; return [gol - d * (17.6 + (k % 3) * 2.2), (k - 4.5) * 3.3 + (p.t === t ? .8 : -.8)]; }
      if ((n.typ === 'rog' || n.typ === 'wolny' && dg < 34) && p.slot[0] > (p.t === t ? -.6 : -2)) { const k = p.t === t ? ia++ : ib++; if (k < wPolu.length) { const w = wPolu[k]; return [gol - d * (w[0] - (p.t === t ? 0 : 1.1)), w[1] * (n.typ === 'rog' ? 1 : 1) + (p.t === t ? 0 : .5)]; } }
      let [a, b] = this.ust(p, p.t === t); if (n.typ === 'bramka' && p.t !== t && a * d < -LX + 18) a = -d * (LX - 19);
      const min = n.typ === 'aut' ? 3 : 9.2, r = H(a - x, b - z); if (p.t !== t && r < min) { a = x + (a - x || .1) / (r || 1) * min; b = z + (b - z || .1) / (r || 1) * min; } return [cl(a, -LX + 1, LX - 1), cl(b, -LZ + 1, LZ - 1)];
    });
    if (n.typ === 'aut') this.trzyma = kto; this.wzn = { typ: n.typ, t, kto, cz: 0, x, z, dg, cel: null }; this.stan = 'wzn'; this.stT = 0; this.last = kto;
    if (this.czl >= 0) this.ctrl = t === this.czl ? kto : this.najbl(x, z, this.czl, this.D[this.czl].P[0]).p; this.e('ciecie', { typ: n.typ });
  }

  /* ---------- przewidywanie lotu piłki ---------- */
  tor() {
    this._torT = this.T; const s = F.kopia(this.b), W = { naw: this.naw, bramki: false }; this.tr[0] = [s.p[0], s.p[1], s.p[2]];
    for (let i = 1; i < 36; i++) { for (let k = 0; k < 5; k++) F.krokPilki(s, .02, W); this.tr[i] = [s.p[0], s.p[1], s.p[2]]; }
  }
  przechwyt(p) {
    const c = p.c, vm = c.vMax * .9, wys = p.gk ? 2.3 : 1.1;
    for (let i = 0; i < 36; i++) { const q = this.tr[i]; if (q[1] > wys) continue; const d = H(q[0] - c.p[0] - c.v[0] * .25, q[2] - c.p[1] - c.v[1] * .25); if (d - .45 <= vm * Math.max(0, i * .1 - .16)) return { t: i * .1, x: q[0], z: q[2], y: q[1] }; }
    const q = this.tr[35]; return { t: 3.5 + H(q[0] - c.p[0], q[2] - c.p[1]) / vm, x: q[0], z: q[2], y: q[1] };
  }

  /* ---------- krok ---------- */
  krok(dt, I) {
    this.T += dt; this.stT += dt; this.I = I || { x: 0, z: 0, sprint: false, odbior: false, zd: [] };
    const gra = this.stan === 'gra';
    if (gra && !this.seria) { this.zegar += dt * 2700 / this.czasPol; if (this.pos >= 0) this.D[this.pos].st.pos += dt; this.czasKonca(); }
    if (this.stan === 'martwa' && this.stT > this.nast.czas) this.ustawWzn();
    if (++this.trn % 5 === 0 || this.nrKop !== this._nk) { this._nk = this.nrKop; this.tor(); }
    if (this.trn % 6 === 0) this.przydzial();
    for (const p of this.wsz) { if (p.out) continue; p.cd -= dt; p.stun -= dt; p.skil -= dt; p.dec -= dt; if (p.run && (p.run.t -= dt) < 0) p.run = null; }
    if (this.czl >= 0) this.wejscie(dt);
    for (const p of this.wsz) {
      if (p.out) continue; const c = p.c;
      if (this.stan === 'gol' || this.stan === 'koniec') this.aiRadosc(p); else if (p.sl) this.krokWslizgu(p, dt); else if (p.dive) this.krokParady(p, dt); else if (p.act && p.act.lock) c.celV = 0; else if (!(p === this.ctrl && this.reczny)) this.ai(p, dt);
      if (p.stun > 0) c.celV = Math.min(c.celV, 1.6); if (p.act && p.act.fn) c.celV *= .62;
      const z0 = c.zmecz; if (!p.sl && !p.dive) F.krokCiala(c, dt); if (c.zmecz > z0) c.zmecz = Math.min(1, z0 + (c.zmecz - z0) * this.kZm); c.p[0] = cl(c.p[0], -LX - 4, LX + 4); c.p[1] = cl(c.p[1], -LZ - 3, LZ + 3);
      const a = p.act; if (a) { a.t += dt * a.tempo; if (a.fn && a.t >= a.kon) { const f = a.fn; a.fn = null; f(); } if (a.t >= a.dl && p.act === a) p.act = null; }
    }
    if (this.stan !== 'wzn') F.kolizje(this.wsz.filter(p => !p.out && !p.sl).map(p => p.c), dt);
    this.pilka(dt); if (this.stan === 'gra') { if (!this.seria) this.odbiory(); this.zasady(); if (this.seria && this.stan === 'gra' && (this.trzyma || this.T - this.czasKopa > 3)) this.seriaWynik(false); }
    if (this.stan === 'wzn') this.krokWzn(dt);
    if (this.stan === 'gol' && this.stT > 14) this.poGolu();
  }
  czasKonca() {
    const kon = this.pol * 2700; if (!this.dolSet && this.zegar > kon - 60) { this.dolSet = true; this.dol = 1 + Math.floor(this.rnd() * 3); this.e('doliczony', { m: this.dol }); }
    if (this.zegar > kon + this.dol * 60) { const o = this.owner, b = this.b.p[0]; if (o && b * this.D[o.t].dir > 30 && this.zegar < kon + this.dol * 60 + 60) return; if (this.trzyma || !o || o) { if (this.pol === 2 && this.o.puchar && this.D[0].gole === this.D[1].gole) return this.seriaStart(this.rnd() < .5 ? 0 : 1); this.stan = this.pol === 1 ? 'przerwa' : 'koniec'; this.stT = 0; this.e(this.stan); } }
  }
  /* seria rzutów karnych: na zmianę, na jedną bramkę; do rozstrzygnięcia */
  seriaStart(t) { this.seria = { w: [[], []], t, kto: [0, 0], zw: -1 }; this.e('seriaStart'); this.seriaNast(1.8); }
  seriaNast(c) { const s = this.seria; this.D[s.t].dir = 1; this.D[1 - s.t].dir = -1; this.owner = this.trzyma = this.recv = null; this.przerwa('karny', s.t, LX - 11, 0, c); }
  seriaWynik(ok) { const s = this.seria; if (this.stan !== 'gra') return; s.w[s.t].push(ok); s.kto[s.t]++; const g = s.w.map(a => a.filter(Boolean).length), n = s.w.map(a => a.length), z = n.map(k => Math.max(0, 5 - k)); this.e('seria', { ok, t: s.t, p: this.wzn.kto }); if (n[0] >= 5 && n[1] >= 5 ? n[0] === n[1] && g[0] !== g[1] : g[0] > g[1] + z[1] || g[1] > g[0] + z[0]) { s.zw = g[0] > g[1] ? 0 : 1; this.stan = 'koniec'; this.stT = 0; this.e('koniec'); return; } s.t = 1 - s.t; this.seriaNast(1.9); }
  /* zmiana: najlepszy rezerwowy z tej samej linii (albo pierwszy wolny); do 5 na drużynę */
  zmianaZaw(p) { const D = this.D[p.t], l = D.k.sklad ? D.k.sklad.slice(11) : []; D.zm = D.zm || 0; D.byli = D.byli || []; if (D.zm >= 5 || p.out || p === this.tylko) return null; const w = l.filter(z => !D.byli.includes(z)), z = w.find(z => z[1] === p.ro) || w.find(z => z[1] > 0 === p.ro > 0) || null; const st = this.naz(p); D.zm++; if (z) D.byli.push(z); (this.zLog = this.zLog || []).push({ strona: p.t, schodzi: p.zid, wchodzi: z && z[5], min: Math.min(this.pol * 45, Math.floor(this.zegar / 60) + 1) }); (this.zeszli = this.zeszli || []).push({ id: p.zid, ocena: this.ocena(p) }); p.zid = z && z[5]; if (z && z[4]) Object.assign(p.at, z[4]); p.nazw = z ? z[0] : ''; p.nr = z && z[2] || 11 + D.zm; p.c.zmecz = 0; p.kart = 0; p.gole = 0; p.s = { pod: 0, podC: 0, str: 0, odb: 0, as: 0, ob: 0, fau: 0, cel: 0 }; this.e('zmianaZaw', { p, st }); return p; }
  zmianySI() { for (const D of this.D) { if (D.t === this.czl && !this.tylko || this.zegar < 3500 || (D.zm || 0) >= 3 || this.rnd() > .3) continue; const p = D.P.filter(p => !p.out && !p.gk && p !== this.tylko).sort((a, b) => b.c.zmecz - a.c.zmecz)[0]; if (p && p.c.zmecz > .3) this.zmianaZaw(p); } }
  drugaPolowa() { this.pol = 2; this.zegar = 2700; this.dolSet = false; this.dol = 0; for (const D of this.D) D.dir *= -1; this.srodek(1 - this.kick0); }
  poGolu() { this.srodek(1 - this.golT); }

  /* ---------- szyk ---------- */
  przydzial() {
    const o = this.owner; if (o) this.pos = o.t; else if (this.trzyma) this.pos = this.trzyma.t; else if (this.last) this.pos = this.last.t;
    for (const t of [0, 1]) {
      const d = this.D[t].dir, xs = this.zyw(1 - t).map(p => p.c.p[0] * d).sort((a, b) => b - a); this.spal[t] = Math.max(xs[1] ?? 0, this.b.p[0] * d, 0);
      const pole = this.zyw(t).filter(p => !p.gk && p.stun <= 0 && !(p.act && p.act.lock)); if (!o) { for (const p of pole) p.prz = this.przechwyt(p); pole.sort((a, b) => a.prz.t - (a === this.recv ? .6 : 0) - b.prz.t + (b === this.recv ? .6 : 0)); }
      else if (o.t !== t) { const gx = -LX * d; pole.sort((a, b) => this.kosztKrycia(a, o, gx) - this.kosztKrycia(b, o, gx)); }
      this.go[t] = pole[0] || null; this.dr[t] = pole[1] || null;
      if (o && o.t === t && this.rnd() < .16 && this.b.p[0] * d > -22) { const k = pole.filter(p => p !== o && p.ro > 1 && !p.run && p.c.p[0] * d < this.spal[t] - .3 && p.c.p[0] * d > this.b.p[0] * d - 12); if (k.length) { const p = k[Math.floor(this.rnd() * k.length)]; p.run = { x: cl(p.c.p[0] + d * (15 + this.rnd() * 8), -LX + 5, LX - 5), z: cl(p.c.p[1] * .75 + this.gs() * 4, -LZ + 3, LZ - 3), t: 2.2 }; } }
    }
  }
  kosztKrycia(p, o, gx) { const d = this.odl(p, o.c.p[0] + o.c.v[0] * .4, o.c.p[1] + o.c.v[1] * .4), zaP = (Math.abs(gx - p.c.p[0]) > Math.abs(gx - o.c.p[0]) + 1) ? 5 : 0; return d + zaP - (p.t === this.czl && p === this.ctrl ? 1.5 : 0); }
  ust(p, ma) {
    const D = this.D[p.t], d = D.dir, bx = this.b.p[0] * d / LX, bz = this.b.p[2] / LZ * d, [sx, sz] = p.slot; let x, z;
    if (ma) { x = sx * .6 + bx * .54 + .12; z = sz * .93 + bz * .12; } else { x = sx * .5 + bx * .5 - .12; z = sz * .58 + bz * .38; }
    if (p.ro === 1) x = Math.max(x, -.81); x = cl(x, -.88, .9) * LX; if (ma) x = Math.min(x, this.spal[p.t] - .7); return [x * d, cl(z, -.95, .95) * LZ * d];
  }
  idz(p, x, z, v) { const c = p.c; c.cel = [x, z]; const d = H(x - c.p[0], z - c.p[1]); c.celV = v || (d > 14 ? 8.2 : d > 7 ? 6 : d > 2.5 ? 3.9 : d > .8 ? 1.7 : 0); if (d < .8 || c.celV < .3) this.patrz(p, .12); }
  patrz(p, k) { const b = this.b.p, x = b[0] - p.c.p[0], z = b[2] - p.c.p[1], n = H(x, z); if (n > .3) F.obrocKu(p.c, x / n, z / n, k); }

  /* ---------- SI bez piłki ---------- */
  ai(p, dt) {
    if (p.gk) return this.aiBramkarz(p, dt); if (this.seria && this.stan === 'gra') { p.c.celV = 0; return; }
    const o = this.owner, c = p.c, d = this.D[p.t].dir, ma = this.pos === p.t, b = this.b.p; p.press = false;
    if (this.stan === 'wzn' && this.wzn.kto === p) { c.celV = 0; if (!p.act) this.patrz(p, .2); return; }
    if (this.stan === 'wzn' || this.stan === 'martwa') { if (this.stan === 'wzn' && /rog|wolny|karny/.test(this.wzn.typ)) { c.celV = 0; this.patrz(p, .1); return; } const [x, z] = this.ust(p, ma); return this.idz(p, x, z); }
    if (o === p) return this.aiPilka(p);
    if (!o && !this.trzyma && this.go[p.t] === p && p.prz) return this.idz(p, p.prz.x, p.prz.z, 9.9);
    if (this.recv === p && p.prz) return this.idz(p, p.prz.x, p.prz.z, 9.9);
    if (p.run && ma) return this.idz(p, p.run.x, p.run.z, 9.9);
    if (!ma && o && !o.gk) {
      const gx = -LX * d, ux = gx - o.c.p[0], uz = -o.c.p[1], n = H(ux, uz) || 1, od = this.odl(p, o.c.p[0], o.c.p[1]), gracz = p.t === this.czl, blCtrl = gracz && !this.tylko && this.ctrl && this.odl(this.ctrl, b[0], b[2]) < 9 && n > 24;
      if (this.go[p.t] === p && !(blCtrl && p !== this.ctrl)) {
        const tr = gracz ? .6 : this.trud; p.pt = od < 2.6 ? p.pt + dt : 0; const st = od > 5 ? 1.8 : p.pt > .75 - .6 * tr ? .15 : 1.25, le = cl(od * .1, 0, .7); p.press = st < 1;
        return this.idz(p, o.c.p[0] + o.c.v[0] * le + ux / n * st, o.c.p[1] + o.c.v[1] * le + uz / n * st, od > 4 ? 9.9 : H(o.c.v[0], o.c.v[1]) + 1.6 + tr);
      }
      if (this.dr[p.t] === p) return this.idz(p, o.c.p[0] + ux / n * 5.5 + c.v[0] * .1, o.c.p[1] + uz / n * 5.5, od > 9 ? 8.5 : 0);
    }
    let [x, z] = this.ust(p, ma);
    if (!ma && p.ro < 3) { let m = null, md = 9.5; for (const q of this.D[1 - p.t].P) { if (q.out || q.gk || q === o) continue; const r = H(q.c.p[0] - x, q.c.p[1] - z); if (r < md) { md = r; m = q; } } if (m) { const ux = -LX * d - m.c.p[0], uz = -m.c.p[1], n = H(ux, uz) || 1, w = p.ro === 1 ? .72 : .5; x = lp(x, m.c.p[0] + m.c.v[0] * .3 + ux / n * 1.5, w); z = lp(z, m.c.p[1] + m.c.v[1] * .3 + uz / n * 1.5, w); } }
    else if (ma && o) { const r = H(o.c.p[0] - x, o.c.p[1] - z); if (r < 7) { z += sg(z - o.c.p[1] || 1) * (7 - r); } const q = this.najbl(x, z, 1 - p.t); if (q.d < 3) { x += (x - q.p.c.p[0]) * .5; z += (z - q.p.c.p[1]) * .8; } }
    this.idz(p, cl(x, -LX + 1, LX - 1), cl(z, -LZ + 1, LZ - 1));
  }

  /* ---------- SI z piłką ---------- */
  ryzyko(ax, az, bx, bz, t, v) { const dx = bx - ax, dz = bz - az, L = H(dx, dz) || 1; let r = 0; for (const q of this.D[1 - t].P) { if (q.out) continue; const px = q.c.p[0] + q.c.v[0] * .3 - ax, pz = q.c.p[1] + q.c.v[1] * .3 - az, s = cl((px * dx + pz * dz) / (L * L), 0, 1), od = H(px - dx * s, pz - dz * s), cz = L * s / v; r = Math.max(r, cl(1.15 - (od - .5) / Math.max(.6, cz * 6.2), 0, 1)); } return r; }
  wart(x, z) { const a = cl((x + LX) / 105, 0, 1); return .1 + .9 * (.5 * a + .5 * a * a * a) * (1 - .3 * a * Math.abs(z) / LZ); }
  aiPilka(p) {
    if (p.act && p.act.fn) return; const c = p.c, D = this.D[p.t], d = D.dir, ax = c.p[0] * d, z = c.p[1], dg = H(LX - ax, z), pr = this.najbl(c.p[0], c.p[1], 1 - p.t), tr = p.t === this.czl ? .6 : this.trud;
    if (p.dec <= 0) {
      p.dec = lp(.52, .24, tr) * (.7 + this.rnd() * .6); const kat = Math.atan2(2 * GZ * (LX - ax), (LX - ax) ** 2 + z * z - GZ * GZ);
      if (dg < 28 && kat > .15 && ax < LX - 1) { const blok = this.ryzyko(c.p[0], z, LX * d, 0, p.t, 24), s = (kat * 1.5 - dg * .003) * (dg > 20 ? .55 : 1.25) * (1.25 - blok * .6) + (dg < 12 ? .3 : 0); if (this.rnd() < s) return this.strzal(p, this.rnd() < .28 && dg > 12 && dg < 24 ? 'tech' : 'zwykly', [0, (this.rnd() < .5 ? -1 : 1) * (.55 + this.rnd() * .45)], cl(.35 + dg * .017 + this.gs() * .1, .3, .84)); }
      let best = null, bv = -9; const tu = this.wart(ax, z);
      for (const m of D.P) {
        if (m.out || m === p) continue; const mx = m.c.p[0] + m.c.v[0] * .5, mz = m.c.p[1] + m.c.v[1] * .5, L = H(mx - c.p[0], mz - z); if (L < 5 || L > 46) continue; if (m.gk && pr.d > 3) continue; if (m.c.p[0] * d > this.spal[p.t] + .2 && m.c.p[0] * d > 0) continue;
        const wol = this.najbl(mx, mz, 1 - p.t).d, r1 = this.ryzyko(c.p[0], z, mx, mz, p.t, 14), g = (L > 17 || Math.abs(z) > 18 && ax > LX - 24) && r1 > .5, r = g ? .3 + L * .007 : r1; let v = (this.wart(mx * d, mz) - tu) * 1.5 + cl(wol, 0, 7) * .035 - r * .75 - L * .004 + this.gs() * lp(.16, .05, tr); if (m.gk) v -= .3; if (m === this.tylko) v += .13; if (mx * d < ax - 3) v -= .09;
        if (v > bv) { bv = v; best = { m, typ: g ? 'gora' : 'dol' }; }
        if (m.ro > 1 && (m.run || m.c.v[0] * d > 3) && m.c.p[0] * d > ax - 4) { const tx = cl(m.c.p[0] + d * 11, -LX + 4, LX - 4), tz = m.c.p[1] * .9, r2 = this.ryzyko(c.p[0], z, tx, tz, p.t, 15), v2 = (this.wart(tx * d, tz) - tu) * 1.8 - r2 * .7 + .05 + this.gs() * .08; if (v2 > bv) { bv = v2; best = { m, typ: 'prost' }; } }
      }
      const cis = pr.d < 2.6 ? .3 : pr.d < 4.5 ? .1 : 0;
      if (best && bv > .27 - cis - tr * .04 + (ax < -25 ? -.08 : 0)) return this.podanie(p, best.typ, [d, 0], .4, best.m);
      if (ax < -LX + 20 && pr.d < 2.4 && this.rnd() < .6) return this.wybicie(p);
      if (pr.d < 2.6 && this.rnd() < .12 + tr * .22) this.zwod(p, this.rnd() < .5 ? -1 : 1);
    }
    let bx = 0, bz = 0, bs = -1e9; const gx = LX - ax, gz = -z * (ax > 25 ? 1 : .35), gn = H(gx, gz) || 1;
    for (let i = -4; i <= 4; i++) { const a = i * .42, ux = Math.cos(a) * gx / gn - Math.sin(a) * gz / gn, uz = Math.sin(a) * gx / gn + Math.cos(a) * gz / gn, px = ax + ux * 5, pz = z + uz * 5; let s = ux * 1.6 - Math.abs(i) * .06; if (Math.abs(pz) > LZ - 1.5) s -= 3; if (px > LX - 1.5) s -= 2; for (const q of this.D[1 - p.t].P) { if (q.out) continue; const r = H(q.c.p[0] * d - px, q.c.p[1] - pz); if (r < 5.5) s -= (5.5 - r) * .42; } if (s > bs) { bs = s; bx = ux; bz = uz; } }
    this.idz(p, c.p[0] + bx * d * 8, z + bz * 8, pr.d > 5 && bs > 1 ? 9.9 : 5.6 + tr);
  }

  /* ---------- zagrania ---------- */
  wybor(p, dir, pow, typ) {
    const b = this.b.p, d = this.D[p.t].dir, chce = 9 + pow * 30; let best = null, bs = 1e9; const wrz = typ === 'gora' && Math.abs(b[2]) > 13 && b[0] * d > LX - 28, rog = this.stan === 'wzn' && this.wzn.typ === 'rog';
    for (const m of this.D[p.t].P) { if (m.out || m === p) continue; const x = m.c.p[0] + m.c.v[0] * .4 - b[0], z = m.c.p[1] + m.c.v[1] * .4 - b[2], L = H(x, z); if (L < 3) continue; const a = Math.acos(cl((x * dir[0] + z * dir[1]) / L, -1, 1)); let s = a * 15 + Math.abs(L - chce) * .2 + (a > 1.15 ? 30 : 0) + (m.gk ? 12 : 0) + this.ryzyko(b[0], b[2], m.c.p[0], m.c.p[1], p.t, 15) * 4; if (typ[0] === 'p') s -= m.c.p[0] * d * .16; if (wrz && m.c.p[0] * d > LX - 17 && Math.abs(m.c.p[1]) < 14) s -= rog ? 60 - Math.abs(L - chce) * .5 - (a > 1.15 ? 30 : 0) : 40; if (s < bs) { bs = s; best = m; } } return best;
  }
  ma(p) { return this.owner === p || this.trzyma === p || this.stan === 'wzn' && this.wzn.kto === p || this.odl(p, this.b.p[0], this.b.p[2]) < 1.5 && this.b.p[1] < 1.3; }
  wypusc(p, r, ziemia, o) {
    const b = this.b; b.v = [r.v[0], r.v[1], r.v[2]]; b.w = ziemia ? [r.v[2] / R, r.w[1], -r.v[0] / R] : [...r.w]; b.ziemia = !!ziemia; if (b.p[1] < R) b.p[1] = R; if (this.stan === 'wzn' && this.wzn.typ === 'aut') b.p[2] = sg(b.p[2]) * (LZ - .12); const rog = this.stan === 'wzn' && /rog|aut|bramka/.test(this.wzn.typ);
    if (this.stan === 'wzn') this.stan = 'gra'; this.owner = this.trzyma = null; this.last = p; this.nrKop++; p.cd = .38; this.czasKopa = this.T; this.strzalW = null;
    const d = this.D[p.t].dir; this.spalK = rog ? [] : this.D[p.t].P.filter(m => m !== p && !m.out && m.c.p[0] * d > Math.max(this.spal[p.t], b.p[0] * d) + .12 && m.c.p[0] * d > 0); this.e('kop', Object.assign({ p, v: F.predkosc(b) }, o)); this.tor();
  }
  blad(v, kat, pion) { const a = this.gs() * kat, c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[2] * s, v[1] + this.gs() * pion, v[0] * s + v[2] * c]; }
  podanie(p, typ, dir, pow, m, zPierwszej) {
    m = m || this.wybor(p, dir, pow, typ); const D = this.D[p.t], d = D.dir, aut = this.stan === 'wzn' && this.wzn.typ === 'aut', br = p.gk && this.trzyma === p, gora = typ === 'gora' || typ === 'prostG';
    const klip = aut ? 'aut' : br ? 'bramkarzWyrzut' : gora ? 'podanieGorne' : zPierwszej ? 'podanieKrotkie' : 'podanie';
    if (typ[0] === 'p' && m) { let rx = d * .85 + dir[0] * .55, rz = dir[1] * .55 - m.c.p[1] * .008; const n = H(rx, rz) || 1, L = 6 + pow * 13; m.run = { x: cl(m.c.p[0] + rx / n * L + m.c.v[0] * .4, -LX + 3, LX - 3), z: cl(m.c.p[1] + rz / n * L + m.c.v[1] * .4, -LZ + 2, LZ - 2), t: 3 }; m._cel = [m.run.x, m.run.z]; }
    this.zagraj(p, klip, zPierwszej ? 1.5 : 1.35, aut || br ? .34 : zPierwszej ? .06 : .13, () => {
      if (!this.ma(p)) return; const b = this.b.p, st = [b[0], Math.max(R, b[1]), b[2]]; let tx, tz, y = R;
      if (!m) { const L = 11 + pow * 26; tx = b[0] + dir[0] * L; tz = b[2] + dir[1] * L; } else if (typ[0] === 'p') { [tx, tz] = m._cel; } else { const L = H(m.c.p[0] - b[0], m.c.p[1] - b[2]), t = gora ? Math.sqrt(L) * .4 : L / (9.5 + L * .27); tx = m.c.p[0] + m.c.v[0] * t * .85; tz = m.c.p[1] + m.c.v[1] * t * .85; if (this.stan === 'wzn' && /rog|wolny/.test(this.wzn.typ) || gora && Math.abs(b[2]) > 13 && m.c.p[0] * d > LX - 18) y = 2.05; }
      tx = cl(tx, -LX + .5, LX - .5); tz = cl(tz, -LZ + .5, LZ - .5); let L = H(tx - b[0], tz - b[2]); const pres = this.najbl(p.c.p[0], p.c.p[1], 1 - p.t).d < 1.6 ? 1.5 : 1, kat = (.006 + (100 - p.at.pod) * .0007) * pres * (p.t === this.czl ? .55 : 1.1 - this.trud * .5) * (zPierwszej ? 1.5 : 1); let r;
      if (aut || br) { const mx = br ? 38 : 21; if (L > mx) { tx = b[0] + (tx - b[0]) * mx / L; tz = b[2] + (tz - b[2]) * mx / L; L = mx; } r = F.celuj({ start: st, cel: [tx, .5, tz], T: Math.max(.5, L * .058) }, this.W); this.wypusc(p, r, false, { rodz: 'rzut' }); }
      else if (gora) { r = F.celuj({ start: st, cel: [tx, y === R ? .3 : y, tz], T: Math.max(.85, Math.sqrt(L) * (y > 1 ? .33 : .41)), rotacja: -22, krec: y > 1 ? (b[2] * d > 0 ? 1 : -1) * 26 * (this.wzn && this.wzn.typ === 'rog' ? -1 : 1) : 0 }, this.W); r.v = this.blad(r.v, kat * 1.3, .35); this.wypusc(p, r, false, { rodz: 'gora' }); }
      else { let t = Math.max(.32, L / (9.8 + L * .27 + pow * 2.5)); if (typ === 'prost' && m) t = Math.max(t, H(tx - m.c.p[0], tz - m.c.p[1]) / (m.c.vMax * .92) * .86); r = F.celuj({ start: [b[0], R, b[2]], cel: [tx, R, tz], T: t, ziemia: true }, this.W); r.v = this.blad(r.v, kat, 0); r.v[1] = 0; this.b.p[1] = R; this.wypusc(p, r, true, { rodz: 'dol' }); }
      D.st.pod++; p.s.pod++; this.podKto = p.t; this.podal = p; this.podT = this.T; this.recv = m || null; if (p.t === this.czl && m && !m.gk) this.ctrl = m; if (m) { m.prz = this.przechwyt(m); }
    });
    if (br) this.trzT = 0;
  }
  strzal(p, typ, dir, pow, zPierwszej) {
    const D = this.D[p.t], d = D.dir, karny = this.stan === 'wzn' && this.wzn.typ === 'karny', klip = typ === 'tech' ? 'strzalWewnetrzna' : typ === 'podc' ? 'podanieGorne' : zPierwszej && this.b.p[1] > .4 ? 'strzalWolej' : pow > .7 ? 'strzalPodbicie' : 'strzal';
    this.zagraj(p, klip, 1.25, zPierwszej ? .07 : karny ? .3 : .13 + pow * .1, () => {
      if (!this.ma(p)) return; const b = this.b.p, gx = LX * d, dg = H(gx - b[0], b[2]), br = this.D[1 - p.t].P[0]; let az;
      if (dir && Math.abs(dir[1]) > .2) az = sg(dir[1]) * (GZ - .45) * cl(Math.abs(dir[1]) * 1.2, .45, 1); else az = (br.c.p[1] - b[2] * .1 > 0 ? -1 : 1) * (GZ - .7);
      let ay = .3 + pow * pow * 1.95, v = 15.5 + 18.5 * pow, kr = 0, ro = 4; if (typ === 'tech') { v = 15 + 9 * pow; ay = .8 + pow * 1.3; kr = (az * d > 0 ? 1 : -1) * 52; } else if (typ === 'podc') { ay = 1.5; }
      if (karny) { v = 19 + 10 * pow; ay = .3 + pow * 1.5; }
      const spd = H(p.c.v[0], p.c.v[1]), pres = this.najbl(p.c.p[0], p.c.p[1], 1 - p.t).d < 1.5 && !karny ? 1.35 : 1, moc = pow > .88 ? 1.9 : 1, um = (.011 + (100 - p.at.strz) * .00062) * (p.t === this.czl ? 2 + this.trud * .8 : 3 - this.trud * .8);
      const r = typ === 'podc' ? F.celuj({ start: [b[0], Math.max(R, b[1]), b[2]], cel: [gx, ay, az * .6], T: Math.max(.95, dg * .062), rotacja: -30 }, this.W) : F.celuj({ start: [b[0], Math.max(R, b[1]), b[2]], cel: [gx, ay, az], v, krec: kr, rotacja: ro }, this.W);
      r.v = this.blad(r.v, um * pres * moc * (1 + spd * .045) * (typ === 'tech' ? .75 : 1) * (karny ? .7 : 1), (.55 + (100 - p.at.strz) * .026) * (p.t === this.czl ? .8 : 1.1) * moc * pres * Math.min(1, 16 / dg + .3)); if (pow > .9 && !karny) r.v[1] += 1.1 * this.rnd();
      this.wypusc(p, r, false, { rodz: 'strzal' }); this.strzalW = p; D.st.strz++; p.s.str++; const kat = Math.atan2(2 * GZ * Math.abs(gx - b[0]), (gx - b[0]) ** 2 + b[2] ** 2 - GZ * GZ); D.st.xg += karny ? .76 : cl(kat * .75 - dg * .009, .02, .7); this.recv = null; this.vStrz = F.predkosc(this.b) * 3.6; this.e('strzal', { p, dg });
    });
  }
  wybicie(p, dir) { const d = this.D[p.t].dir; this.zagraj(p, p.gk ? 'bramkarzWykop' : 'podanieDlugie', 1.4, p.gk ? .3 : .12, () => { if (!this.ma(p)) return; const b = this.b.p, L = p.gk ? 52 : 38, u = dir && H(dir[0], dir[1]) > .3 ? dir : [d, b[2] > 0 ? .25 : -.25], n = H(u[0], u[1]); const r = F.celuj({ start: [b[0], Math.max(R, b[1]), b[2]], cel: [cl(b[0] + u[0] / n * L, -LX + 4, LX - 4), .3, cl(b[2] + u[1] / n * L, -LZ + 3, LZ - 3)], T: L * .058, rotacja: -25 }, this.W); r.v = this.blad(r.v, .05, .6); this.wypusc(p, r, false, { rodz: 'gora' }); this.recv = null; }); }
  glowka(p, dir, strz) {
    const d = this.D[p.t].dir, b = this.b.p; this.zagraj(p, 'glowka', 1.3, .02, null); p.act.t = Math.max(0, p.act.kon - .06); let v;
    if (strz) { const gx = LX * d - b[0], az = (dir && Math.abs(dir[1]) > .2 ? sg(dir[1]) : this.rnd() < .5 ? -1 : 1) * 2.6, gz = az - b[2], n = H(gx, gz) || 1, s = 13.5 + this.rnd() * 3; v = this.blad([gx / n * s, (.9 - b[1]) * s / n + .5 * 9.8 * n / s, gz / n * s], .04 + (100 - p.at.strz) * .001, .7); this.D[p.t].st.strz++; this.D[p.t].st.xg += .12; }
    else { const u = dir && H(dir[0], dir[1]) > .3 ? dir : [d, this.gs() * .6], n = H(u[0], u[1]) || 1, s = 10 + this.rnd() * 3; v = [u[0] / n * s, 3.4 + this.rnd(), u[1] / n * s]; }
    this.wypusc(p, { v, w: [0, 0, 0] }, false, { rodz: 'glowa' }); if (strz) { this.strzalW = p; this.vStrz = H(...v) * 3.6; this.e('strzal', { p, dg: 9, gl: true }); } this.recv = null;
  }
  zwod(p, s) { if (p.skil > 0 || p.act) return; const L = s < 0; p.skil = .75; p.act = { k: H(p.c.v[0], p.c.v[1]) > 3.5 ? (L ? 'zwodCialemL' : 'zwodCialemP') : (L ? 'przekladankaL' : 'przekladankaP'), t: .1, tempo: 1.5, kon: 9, dl: .85, fn: null, w: 0 }; const c = p.c, x = -c.h[1] * s, z = c.h[0] * s; c.v[0] += x * 2.1; c.v[1] += z * 2.1; p.tt = 0; this.e('zwod', { p }); }

  /* ---------- odbiór, wślizg, faul ---------- */
  odbiory() {
    const o = this.owner; if (!o || o.gk || this.trzyma) return; const b = this.b.p;
    for (const p of this.D[1 - o.t].P) {
      if (p.out || p.gk || p.stun > 0 || p.cd > 0 || p.act && p.act.lock || p.sl) continue; const d = this.odl(p, b[0], b[2]), ja = p === this.ctrl && this.czl === p.t; if (d > (ja ? 1 : .86)) continue; if (!(ja ? (this.I.odbior || d < .5) : p.press)) continue;
      const x = p.c.p[0] - o.c.p[0], z = p.c.p[1] - o.c.p[1], n = H(x, z) || 1, przod = (x * o.c.h[0] + z * o.c.h[1]) / n, dal = H(b[0] - o.c.p[0], b[2] - o.c.p[1]); p.cd = .5;
      const s = .33 + (p.at.obr - o.at.drb) * .006 + przod * .15 + (dal > .85 ? .17 : 0) - (o.skil > 0 ? .34 : 0) + (ja ? .24 : p.t === this.czl ? .05 : -.1 + this.trud * .17);
      if (this.rnd() < cl(s, .06, .86)) { this.b.v = [p.c.h[0] * 3 + o.c.v[0] * .2 + this.gs(), 0, p.c.h[1] * 3 + o.c.v[1] * .2 + this.gs()]; this.owner = null; this.last = p; this.nrKop++; this.recv = p; o.stun = .34; o.cd = .5; p.cd = .05; this.D[p.t].st.odb++; p.s.odb++; this.e('odbior', { p, o }); return; }
      if (przod < -.3 && this.rnd() < .2) return this.faul(p, o, false); p.stun = .3;
    }
  }
  wslizg(p) { if (p.act && p.act.lock || p.stun > 0 || p.sl) return; const c = p.c, b = this.b.p, x = b[0] + this.b.v[0] * .22 - c.p[0], z = b[2] + this.b.v[2] * .22 - c.p[1], n = H(x, z) || 1; c.h = n < 7 ? [x / n, z / n] : c.h; p.sl = { t: 0, v: Math.max(H(c.v[0], c.v[1]) + .8, 6), traf: false }; p.act = { k: 'wslizg', t: .12, tempo: 1.05, kon: 9, dl: 1.18, fn: null, lock: true, w: 0 }; this.e('wslizg', { p }); }
  krokWslizgu(p, dt) {
    const s = p.sl, c = p.c, b = this.b.p; s.t += dt; const v = s.v * cl(1 - (s.t - .3) / .55, 0, 1); c.v = [c.h[0] * v, c.h[1] * v]; c.p[0] += c.v[0] * dt; c.p[1] += c.v[1] * dt;
    if (s.t > .06 && s.t < .72 && !s.traf && this.stan === 'gra') {
      const fx = c.p[0] + c.h[0] * .75, fz = c.p[1] + c.h[1] * .75, o = this.owner;
      if (H(b[0] - fx, b[2] - fz) < .78 && b[1] < .7 && !this.trzyma) { s.traf = true; this.b.v = [c.h[0] * (5 + this.rnd() * 3) + this.gs(), .5 + this.rnd(), c.h[1] * (5 + this.rnd() * 3) + this.gs()]; this.b.ziemia = false; const kto = o; this.owner = null; this.last = p; this.nrKop++; this.recv = null; if (kto && kto.t !== p.t) { kto.stun = .5; this.D[p.t].st.odb++; p.s.odb++; } this.e('odbior', { p, o: kto, sl: true }); }
      else if (o && o.t !== p.t && this.odl(o, c.p[0] + c.h[0] * .5, c.p[1] + c.h[1] * .5) < .62) { s.traf = true; const tyl = (c.h[0] * o.c.h[0] + c.h[1] * o.c.h[1]) > .35; if (this.rnd() < (tyl ? .95 : .7)) this.faul(p, o, true, tyl); }
    }
    if (s.t > 1.12) { p.sl = null; p.stun = .3; }
  }
  faul(p, o, sl, tyl) {
    const D = this.D[p.t], x = o.c.p[0], z = o.c.p[1], wPolu = x * D.dir < -(LX - 16.5) && Math.abs(z) < 20.16; D.st.faule++; p.s.fau++; o.act = { k: 'upadekFaul', t: .15, tempo: 1.1, kon: 9, dl: 1.2, fn: null, lock: true, w: 0 }; this.owner = null; let kartka = 0; const sam = H(LX * -D.dir - x, z) < 28 && this.zyw(p.t).filter(q => !q.gk && q !== p && q.c.p[0] * D.dir < x * D.dir - 1).length === 0;
    if (sam && this.rnd() < .6) kartka = 2; else if (sl && this.rnd() < (tyl ? .5 : .26) || this.rnd() < .07) kartka = 1; if (kartka === 1 && ++p.kart > 1) kartka = 2; if (kartka === 1) D.st.zk++; if (kartka === 2) { D.st.cz++; if (this.zyw(p.t).length > 7) p.wylot = true; }
    if (kartka) (this.kLog = this.kLog || []).push({ strona: p.t, id: p.zid, min: Math.min(this.pol * 45, Math.floor(this.zegar / 60) + 1), typ: kartka === 2 ? 'czerwona' : 'zolta' }); this.e('faul', { p, o, kartka, karny: wPolu }); this.przerwa(wPolu ? 'karny' : 'wolny', o.t, wPolu ? -D.dir * (LX - 11) : cl(x, -LX + 1, LX - 1), wPolu ? 0 : cl(z, -LZ + .5, LZ - .5), kartka ? 2.6 : 1.7); if (p.wylot) { setTimeout(() => 0); p.out = true; if (this.ctrl === p) this.ctrl = null; }
  }

  /* ---------- piłka ---------- */
  pilka(dt) {
    const b = this.b, h = this.trzyma; if (h) { const c = h.c, a = h.act, aut = this.stan === 'wzn'; b.p = aut ? [c.p[0] - c.h[0] * .12, 2.02, c.p[1] - c.h[1] * .12] : [c.p[0] + c.h[0] * .34, a && a.fn ? .9 : 1.15, c.p[1] + c.h[1] * .34]; b.v = [0, 0, 0]; b.w = [0, 0, 0]; if (!aut) this.krokTrzyma(h, dt); return; }
    if (this.stan === 'wzn') return; const o = this.owner; if (o && this.stan === 'gra') this.drybling(o, dt);
    const v0 = b.v[1]; for (let i = 0; i < 2; i++) { const k = F.krokPilki(b, dt / 2, this.W); if (k === 'slupek' || k === 'poprzeczka') { this.e('slupek', { k }); this.nrKop++; } else if (k === 'siatka') { if (!this._siat || this.T - this._siat > .5) this.e('siatka', { p: [...b.p], v: F.predkosc(b) }); this._siat = this.T; } else if (k === 'murawa' && v0 < -1.6) this.e('koziol', { v: -v0 }); }
    if (!this.owner && this.stan === 'gra') this.kontakty();
  }
  drybling(o, dt) {
    const c = o.c, b = this.b, s = H(c.v[0], c.v[1]); o.tt -= dt; let dx = c.h[0], dz = c.h[1]; if (s > .6) { dx = c.v[0] / s; dz = c.v[1] / s; } const tx = c.cel[0] - c.p[0], tz = c.cel[1] - c.p[1], td = H(tx, tz); let ux = dx, uz = dz; if (td > .3 && c.celV > .4) { ux = tx / td; uz = tz / td; }
    const rd = H(b.p[0] - c.p[0], b.p[2] - c.p[1]); if (rd > 2.7 || b.p[1] > 1.1) { this.owner = null; this.recv = o; return; }
    if (o.act && o.act.fn) { b.v = [c.v[0] + (c.p[0] + dx * .45 - b.p[0]) * 10, 0, c.v[1] + (c.p[1] + dz * .45 - b.p[2]) * 10]; return; }
    if (s < .6 && c.celV < .5) { const x = c.p[0] + c.h[0] * .43 - b.p[0], z = c.p[1] + c.h[1] * .43 - b.p[2]; b.v = [x * 6, Math.min(0, b.v[1]), z * 6]; b.w = [b.v[2] / R, 0, -b.v[0] / R]; return; }
    const skret = ux * dx + uz * dz; if (o.tt <= 0 && rd < 1.45 || skret < .8 && o.tt < .3 && rd < 1.3) {
      const tau = s > 6.4 ? .43 : s > 3 ? .33 : .22, sp = Math.max(Math.min(s, c.celV + 1.5), Math.min(c.celV, s + c.aMax * tau * .6)), w = skret < .3 ? .75 : .55, px = c.p[0] + (dx * s * (1 - w) + ux * sp * w) * tau, pz = c.p[1] + (dz * s * (1 - w) + uz * sp * w) * tau, le = .4 + .07 * sp;
      let vx = (px + ux * le - b.p[0]) / tau * 1.05, vz = (pz + uz * le - b.p[2]) / tau * 1.05; const vm = H(vx, vz), mx = sp * 1.45 + 3; if (vm > mx) { vx *= mx / vm; vz *= mx / vm; } b.v = [vx, 0, vz]; b.w = [vz / R, 0, -vx / R]; b.ziemia = true; if (b.p[1] < .3) b.p[1] = R; o.tt = tau; this.last = o; if (s > 2) this.e('dotk', { v: s });
    }
  }
  kontakty() {
    const b = this.b, v = F.predkosc(b), h = b.p[1], kol = this.last; let naj = null, nd = 9;
    for (const p of this.wsz) {
      if (p.out || p.cd > 0 || p.stun > 0) continue; const c = p.c, d = H(b.p[0] - c.p[0], b.p[2] - c.p[1]); if (p.gk && this.rekaBr(p, d)) return; if (p.act && p.act.lock || d > 1.2) continue;
      const swoj = !kol || p.t === kol.t, cel = p === this.recv, rv = H(b.v[0] - c.v[0], b.v[2] - c.v[1]), zas = cel ? .98 : swoj ? .75 : .8, st = this.strzalW && this.strzalW.t === p.t; if (st && v > 9) continue;
      if (h < .7 && d < zas) { if (!swoj && this.T - this.czasKopa < 2.5) { if (p.prob === this.nrKop) continue; p.prob = this.nrKop; const sz = 1.12 - rv * .03 + (p.at.obr - 60) * .005 - (d > .5 ? .22 : 0) + (p.t === this.czl ? .04 : this.trud * .08 - .06); if (this.rnd() > cl(sz, .1, .97)) { if (d < .42 && rv > 9) { this.odbicie(p); return; } continue; } } if (d < nd) { nd = d; naj = p; } }
      else if (h < 1.5 && h >= .7 && d < .62) { if (!swoj && rv > 16 || st) { this.odbicie(p); return; } if (p.prob === this.nrKop) continue; p.prob = this.nrKop; if (this.spalony(p)) return; p.act = { k: 'przyjecieKlatka', t: .12, tempo: 1.4, kon: 9, dl: .6, fn: null, w: 0 }; b.v = [c.v[0] * .9 + c.h[0] * .9, .3, c.v[1] * .9 + c.h[1] * .9]; b.w = [0, 0, 0]; this.last = p; this.recv = p; this.nrKop++; if (p.t === this.czl) this.ctrl = p; this.e('przyjecie', { p }); return; }
      else if (h >= 1.5 && h < 2.72 && d < .85 && p.prob !== this.nrKop) {
        p.prob = this.nrKop; const D = this.D[p.t], dg = H(LX * D.dir - b.p[0], b.p[2]), ja = p === this.ctrl && this.czl === p.t, bf = ja && this.buf && this.buf.do > this.T; if (this.rnd() > .62 + (p.at.skocz - 60) * .008 + (p.wz - 180) * .012 - (h > 2.4 ? .2 : 0)) continue; if (this.spalony(p)) return;
        if (bf) { const q = this.buf; this.buf = null; this.glowka(p, q.dir, q.b === 'strzal'); } else if (dg < 14 && (!ja || true)) this.glowka(p, ja ? [this.I.x, this.I.z] : null, true); else this.glowka(p, ja ? [this.I.x, this.I.z] : null, false); return;
      }
    }
    if (naj) this.przejmij(naj);
  }
  odbicie(p) { const b = this.b, n = [b.p[0] - p.c.p[0], b.p[2] - p.c.p[1]], m = H(n[0], n[1]) || 1, vn = (b.v[0] * n[0] + b.v[2] * n[1]) / m; if (vn < 0) { b.v[0] -= 1.35 * vn * n[0] / m; b.v[2] -= 1.35 * vn * n[1] / m; } b.v = [b.v[0] * .45 + this.gs() * 2, Math.abs(b.v[1]) * .4 + this.rnd() * 2.5, b.v[2] * .45 + this.gs() * 2]; b.ziemia = false; this.last = p; this.nrKop++; this.recv = null; this.strzalW = null; this.e('blok', { p }); }
  spalony(p) { if (!this.spalK.includes(p)) return false; this.spalK = []; this.D[p.t].st.spal++; this.e('spalony', { p }); this.przerwa('wolny', 1 - p.t, cl(p.c.p[0], -LX + 2, LX - 2), p.c.p[1], 1.6); return true; }
  przejmij(p) {
    if (this.spalony(p)) return; const b = this.b, c = p.c, kol = this.last; if (kol && kol.t === p.t && kol !== p && this.podKto === p.t) { this.D[p.t].st.podC++; kol.s.podC++; } this.podKto = -1; const zm = this.pos !== p.t; this.owner = p; this.last = p; this.spalK = []; this.recv = null; this.strzalW = null; p.run = null; p.tt = .05; p.dec = zm ? .35 : .32 + this.rnd() * .55; if (this.najbl(c.p[0], c.p[1], 1 - p.t).d < 2.5) p.dec *= .55; const rs = .16 - (p.at.drb - 50) * .0018; b.v = [c.v[0] + (b.v[0] - c.v[0]) * rs, 0, c.v[1] + (b.v[2] - c.v[1]) * rs]; this.nrKop++; this.pos = p.t; this.e('przyjecie', { p, zm });
    if (p.t === this.czl && !p.gk) { this.ctrl = p; if (p === this.ctrl) { const q = this.buf; this.buf = null; if (q && q.do > this.T) this.wykonaj(p, q, true); } } if (p.gk) this.chwyt(p, true);
  }
  zasady() {
    const [x, y, z] = this.b.p, s = sg(x); if (this.trzyma) return;
    if (Math.abs(x) > LX + R) {
      const br = this.D[0].dir === -s ? 0 : 1; if (this.seria) return this.seriaWynik(Math.abs(z) < GZ && y < GY && x > 0); if (Math.abs(z) < GZ && y < GY) return this.gol(1 - br); const kol = this.last ? this.last.t : 0;
      if (kol === br) { this.D[1 - br].st.rozne++; this.e('rog', { t: 1 - br }); this.przerwa('rog', 1 - br, s * (LX - .3), sg(z) * (LZ - .3), 1.3); } else { this.e(this.strzalW ? 'pudlo' : 'odbramki', { p: this.strzalW, bl: Math.abs(z) < GZ + 2.2 && y < 4 }); this.przerwa('bramka', br, s * (LX - 5.5), sg(z) * 5, 1.4); } this.owner = null; return;
    }
    if (this.seria && Math.abs(z) > LZ + R) return this.seriaWynik(false); if (Math.abs(z) > LZ + R) { const t = this.last ? 1 - this.last.t : 0; this.owner = null; this.e('aut', { t }); this.przerwa('aut', t, cl(x, -LX + 1, LX - 1), sg(z) * LZ, .9); }
  }
  gol(t) { const D = this.D[t], l = this.last, sam = l && l.t !== t && !this.strzalW, kto = this.strzalW && this.strzalW.t === t ? this.strzalW : l && l.t === t ? l : null; D.gole++; D.st.cel++; const kar = this.wzn && this.wzn.typ === 'karny' && this.T - this.czasKopa < 3; const m = Math.min(this.pol * 45, Math.floor(this.zegar / 60) + 1); D.strz.push({ n: kto ? this.naz(kto) : this.naz(l), m, sam: !kto, id: kto ? kto.zid : l && l.zid, kar }); this._as = m; const as = kto && this.podal && this.podal !== kto && this.podal.t === t && this.T - this.podT < 13 ? this.podal : null; if (as) { as.s.as++; D.strz[D.strz.length - 1].as = as.zid; } if (kto) kto.s.cel++; if (kto) kto.gole++; this.golT = t; this.golP = kto || D.P[10]; this.owner = null; this.stan = 'gol'; this.stT = 0; this.e('gol', { t, p: kto || l, sam: !kto, m, v: this.vStrz, as }); }
  aiRadosc(p) {
    const c = p.c; if (this.stan === 'koniec') { c.celV = 0; if (!p.act && this.D[p.t].gole > this.D[1 - p.t].gole && this.rnd() < .01) p.act = { k: this.rnd() < .5 ? 'klaszcze' : 'radoscPiesc', t: 0, tempo: 1, kon: 9, dl: 1, fn: null, w: 0 }; return; }
    const g = this.golP; if (p.t === this.golT) { if (p.gk) { c.celV = 0; return; } const cx = LX * this.D[p.t].dir * .9, cz = sg(g.c.p[1] || 1) * (LZ - 5); if (p === g) { if (this.stT < 2.1) this.idz(p, cx, cz, 7.4); else { c.celV = 0; if (!p._rad || p._rad !== this.zegar) { p._rad = this.zegar; p.act = { k: ['radoscSlizgKolana', 'radoscSkok', 'radoscNiebo', 'radoscPiesc', 'radoscTaniec'][Math.floor(this.rnd() * 5)], t: 0, tempo: 1, kon: 9, dl: 3, fn: null, lock: true, w: 0 }; p.act.dl = this.kl(p.act.k)[0]; } } } else { const a = p.i * 1.1; if (p.ro > 1 || p.i % 2) this.idz(p, g.c.p[0] + Math.cos(a) * 1.6, g.c.p[1] + Math.sin(a) * 1.6, this.odl(p, g.c.p[0], g.c.p[1]) > 3 ? 6.8 : 0); else c.celV = 0; } } else { c.celV = this.stT > 2 ? 1.2 : 0; const [x, z] = [p.slot[0] * .5 * LX * this.D[p.t].dir, p.slot[1] * LZ * .8]; c.cel = [x, z]; }
  }

  /* ---------- bramkarz ---------- */
  chwyt(p, noga) { this.trzyma = p; this.trzT = this.stan === 'gra' ? 0 : 0; this.owner = null; this.last = p; this.recv = null; this.strzalW = null; this.nrKop++; this.spalK = []; this.pos = p.t; if (this.czl === p.t) this.ctrl = p; if (!noga) this.e('chwyt', { p }); this.trz0 = this.T; }
  krokTrzyma(p, dt) { this.trzT += dt; if (p.act && p.act.fn) return; const c = p.c; if (p.dive || p.act && p.act.lock) return; c.cel = [cl(c.p[0], -LX + 3, LX - 3), cl(c.p[1], -14, 14)]; c.celV = 1.6; F.obrocKu(c, this.D[p.t].dir, 0, .08); const ja = p.t === this.czl && p === this.ctrl; if (this.trzT > (ja ? 5 : 1.5)) { const m = this.zyw(p.t).filter(q => !q.gk && this.odl(q, c.p[0], c.p[1]) < 34).map(q => ({ q, w: this.najbl(q.c.p[0], q.c.p[1], 1 - p.t).d })).sort((a, b) => b.w - a.w)[0]; if (m && m.w > 5 && this.rnd() < .75) this.podanie(p, 'dol', [this.D[p.t].dir, 0], .4, m.q); else this.wybicie(p); } }
  aiBramkarz(p, dt) {
    const c = p.c, D = this.D[p.t], d = D.dir, gx = -LX * d, b = this.b, bp = b.p; if (this.trzyma === p) return; if (this.stan === 'wzn' && this.wzn.kto === p) { c.celV = 0; this.patrz(p, .2); return; } if (this.stan !== 'gra') { c.celV = 0; this.patrz(p, .15); return; }
    const v = F.predkosc(b), zbl = -b.v[0] * d > 6; if (!this.owner && zbl && v > 8 && this.last !== p) {
      const lin = gx + d * Math.max(.35, (c.p[0] - gx) * d + .2); let hit = null; for (let i = 1; i < 26; i++) { const a = this.tr[i - 1], q = this.tr[i]; if ((q[0] - lin) * d <= 0) { const u = (a[0] - lin) / (a[0] - q[0] || 1e-6); hit = { t: (i - 1 + u) * .1 - (this.T - (this._torT || this.T)), y: lp(a[1], q[1], u), z: lp(a[2], q[2], u) }; break; } }
      if (hit && Math.abs(hit.z) < GZ + .9 && hit.y < GY + .6) {
        if (p.rNr !== this.nrKop) { p.rNr = this.nrKop; const karny = this.T - this.czasKopa < .1 && H(bp[0] - gx, bp[2]) < 12.5; p.rT = this.T + lp(.37, .2, cl((p.at.bram - 35) / 60, 0, 1)) + this.gs() * .075 + (p.t === this.czl ? 0 : (.7 - this.trud) * .1); if (karny && p.t === this.czl) { const iz = this.I.z; p.zgad = Math.abs(iz) > .3 ? sg(iz) : 0; if (p.zgad) p.rT -= .2; } else { p.zgad = 0; if (karny) p.rT -= .13 * this.rnd() + this.trud * .05; } }
        if (this.T >= p.rT) { if (p.zgad && sg(hit.z) !== p.zgad && Math.abs(hit.z) > .5) hit.z = p.zgad * 2.4; const dz = hit.z - c.p[1], tt = Math.max(.08, hit.t - .02); if (Math.abs(dz) > .55 && tt < .3 + Math.abs(dz) * .2) { const vm = lp(2.7, 4.5, cl((p.at.bram - 30) / 65, 0, 1)), tz = cl((Math.abs(dz) - .85) / tt, 0, vm), s = sg(dz), L = s * -d > 0; const n = hit.y < .75 ? 'paradaNiska' : hit.y > 1.65 ? 'paradaWysoka' : 'parada'; p.dive = { t: 0, s, v: tz, y: hit.y, h: [d, 0] }; p.act = { k: n + (L ? 'L' : 'P'), t: .06, tempo: cl(.5 / tt, .9, 1.9), kon: 9, dl: 1, fn: null, lock: true, w: 0 }; c.h = [d, 0]; this.e('parada', { p }); return; } this.idz(p, cl(gx + d * .6, -LX, LX), hit.z, 2.3); F.obrocKu(c, d, 0, .3); return; }
        c.celV = 0; return;
      }
    }
    const wPolu = Math.abs(bp[0] - gx) < 17 && Math.abs(bp[2]) < 20; if (!this.owner && wPolu && this.last && b.p[1] < 2.6) { const ja = this.przechwyt(p), r = this.zyw(1 - p.t).reduce((m, q) => Math.min(m, this.przechwyt(q).t), 9); if (ja.t < r - .05 && Math.abs(ja.x - gx) < 16) return this.idz(p, ja.x, ja.z, 9.9); }
    const o = this.owner; if (o && o.t !== p.t) { const od = H(o.c.p[0] - gx, o.c.p[1]); if (od < 17 && this.zyw(p.t).filter(q => !q.gk && Math.abs(q.c.p[0] - gx) < od && this.odl(q, o.c.p[0], o.c.p[1]) < 5).length === 0) { this.idz(p, lp(o.c.p[0], gx, .42), o.c.p[1] * .58, 6.5); if (this.odl(p, bp[0], bp[2]) < 1.05 && this.rnd() < .12) { this.owner = null; this.chwyt(p); o.stun = .4; } return; } }
    const L = H(bp[0] - gx, bp[2]) || 1, wy = this.pos === p.t ? cl(L * .2, 1, 16) : cl(L * .09, .7, 5); this.idz(p, gx + (bp[0] - gx) / L * wy, cl(bp[2] / L * wy, -GZ + .3, GZ - .3), 0); if (H(c.v[0], c.v[1]) < 3.2) this.patrz(p, .25);
  }
  krokParady(p, dt) { const q = p.dive, c = p.c; q.t += dt; const v = q.t < .26 ? q.v * (.25 + q.t * 2.9) : q.t < .55 ? q.v : q.v * cl(1 - (q.t - .55) / .3, 0, 1); c.v = [0, q.s * v]; c.p[1] += c.v[1] * dt; if (!p.act) { p.dive = null; p.stun = this.trzyma === p ? 0 : .35; } }
  rekaBr(p, d) {
    const b = this.b, c = p.c, h = b.p[1]; if (d > 2.6 || h > 2.95) return false; const wp = Math.abs(b.p[0]) > LX - 16.6 && Math.abs(b.p[2]) < 20.2 && sg(b.p[0]) === -this.D[p.t].dir; if (!wp) return false; const q = p.dive; let ax = c.p[0], az = c.p[1], ay = 1, bx = ax + c.h[0] * .3, bz = az + c.h[1] * .3, by = h > 1.2 ? Math.min(h, 2.35) : Math.max(h, .3);
    if (q) { const e = cl(q.t / .34, 0, 1) * (1.28 + (p.wz - 180) * .012); ay = lp(1, .45 + q.y * .3, cl(q.t / .4, 0, 1)); bz = az + q.s * e; bx = ax + c.h[0] * .25; by = lp(1.2, cl(q.y, .15, 2.35), cl(q.t / .3, 0, 1)); }
    const ux = bx - ax, uy = by - ay, uz = bz - az, k = cl(((b.p[0] - ax) * ux + (h - ay) * uy + (b.p[2] - az) * uz) / (ux * ux + uy * uy + uz * uz || 1), 0, 1.02), od = H(b.p[0] - ax - ux * k, h - ay - uy * k, b.p[2] - az - uz * k); if (od > (q ? .36 : .52)) return false; const v = F.predkosc(b), strz = !!this.strzalW && this.strzalW.t !== p.t; if (this.last && this.last.t === p.t && v < 14 && this.owner === null && this.last !== p && !strz) { if (d < .9 && h < .6) { this.przejmij(p); return true; } return false; }
    if (p.prob === this.nrKop) return false; p.prob = this.nrKop; if (strz) { this.D[1 - p.t].st.cel++; p.s.ob++; if (this.strzalW) this.strzalW.s.cel++; }
    if (q && k > .8 && strz && this.rnd() < cl(.2 + (v - 20) * .022, .1, .6)) { b.v = [b.v[0] * .82, b.v[1] + this.gs() * 1.5, b.v[2] + this.gs() * 2.5]; this.e('obrona', { p }); return false; }
    if (this.rnd() < cl(1.2 - v / 30 + (p.at.bram - 60) * .006 - (q ? .28 : 0), .04, .97)) { if (!q) p.act = { k: h < .7 ? 'bramkarzChwytNiski' : 'bramkarzChwytKlatka', t: .3, tempo: 1.2, kon: 9, dl: .85, fn: null, w: 0 }; this.chwyt(p); this.e('obrona', { p, chw: true, strz }); return true; }
    const D = this.D[p.t], sl = .16 + this.rnd() * .22; b.v = [D.dir * Math.abs(b.v[0]) * sl, 1.2 + this.rnd() * 3.2, (q ? q.s : sg(b.p[2] - c.p[1])) * (4 + this.rnd() * 5)]; b.ziemia = false; this.last = p; this.nrKop++; this.recv = null; this.strzalW = null; this.e('obrona', { p, strz }); return true;
  }

  /* ---------- gracz ---------- */
  kier(p) { const I = this.I, m = H(I.x, I.z); return m > .2 ? [I.x / m, I.z / m] : [p.c.h[0], p.c.h[1]]; }
  wykonaj(p, q, zP) { const g = this.stan === 'wzn' && this.wzn.typ === 'rog' && q.b !== 'prost' ? 'gora' : q.g, dir = q.dir; if (this.stan === 'wzn' && this.wzn.typ === 'rog' && q.b === 'strzal') q.b = 'podanie'; if (q.b === 'podanie') this.podanie(p, g === 'gora' ? 'gora' : 'dol', dir, q.moc, null, zP); else if (q.b === 'prost') this.podanie(p, g === 'gora' ? 'prostG' : 'prost', dir, q.moc, null, zP); else if (q.b === 'strzal') { const d = this.D[p.t].dir; if (p.gk || p.c.p[0] * d < -18 && dir[0] * d > -.5) this.wybicie(p, dir); else this.strzal(p, g === 'dol' ? 'tech' : g === 'gora' ? 'podc' : 'zwykly', [this.I.x, this.I.z], g === 'prawo' ? Math.max(.86, q.moc) : q.moc, zP); } }
  wejscie(dt) {
    const I = this.I, t = this.czl; let c = this.ctrl; if (this.tylko && this.tylko.out) return; if (this.seria && this.stan !== 'wzn') { this.reczny = false; return; } if (!c || c.out) c = this.ctrl = this.najbl(this.b.p[0], this.b.p[2], t, this.D[t].P[0]).p; const m = H(I.x, I.z), o = this.owner, atak = this.pos === t; this.reczny = false;
    if (this.stan === 'wzn' && this.wzn.kto === c && m > .2) F.obrocKu(c.c, I.x / m, I.z / m, .14);
    if (this.stan === 'gra' && !c.gk) {
      if (o && o.t !== t || !o) { // w obronie: automatyczna zmiana, gdy jesteś daleko od akcji
        const b = this.b.p, nb = this.najbl(b[0], b[2], t, this.D[t].P[0]); if (!this.tylko && !(this.recv && this.recv.t === t) && this.T - (this.zmT || 0) > 1.1 && nb.p && nb.p !== c && this.odl(c, b[0], b[2]) > Math.max(9, nb.d * 2.1) && !c.sl) { c = this.ctrl = nb.p; this.zmT = this.T; }
      }
      const free = !(c.act && c.act.lock) && !c.sl && c.stun <= 0; if (free) {
        const leci = !o && this.recv === c && c.prz;
        if (o && o.t !== t && I.odbior && !o.gk) { this.reczny = true; const od = this.odl(c, o.c.p[0], o.c.p[1]), le = cl(od * .1, 0, .7), gx = -LX * this.D[t].dir, ux = gx - o.c.p[0], uz = -o.c.p[1], n = H(ux, uz) || 1, st = od > 3 ? .7 : .1; c.c.cel = [o.c.p[0] + o.c.v[0] * le + ux / n * st + I.x * .4, o.c.p[1] + o.c.v[1] * le + uz / n * st + I.z * .4]; c.c.celV = I.sprint || od > 3 ? 9.9 : 6.4; }
        else if (leci && m < .45) { this.reczny = false; }
        else if (!o && this.go[t] === c && m < .15) { this.reczny = false; }
        else { this.reczny = true; if (m > .12) { let x = I.x / m, z = I.z / m; if (leci) { const px = c.prz.x - c.c.p[0], pz = c.prz.z - c.c.p[1], n = H(px, pz) || 1; if (px * x + pz * z > 0) { x = x * .35 + px / n * .65; z = z * .35 + pz / n * .65; } } if (o === c) { const px = this.b.p[0] - c.c.p[0], pz = this.b.p[2] - c.c.p[1], r = H(px, pz), w = cl((r - .75) / .7, 0, .9) * (x * px + z * pz < .8 * r ? 1 : 0); if (w > 0) { x = x * (1 - w) + px / r * w; z = z * (1 - w) + pz / r * w; } } c.c.cel = [c.c.p[0] + x * 14, c.c.p[1] + z * 14]; c.c.celV = (I.sprint ? c.c.vMax * (o === c ? .95 : 1) : o === c ? 5.3 : 6) * cl(m * 1.15, .3, 1); } else { c.c.celV = 0; c.c.cel = [c.c.p[0], c.c.p[1]]; if (o !== c) this.patrz(c, .12); } }
      }
    }
    for (const q of I.zd || []) {
      const p = this.ctrl; if (q.b === 'zmiana') { this.zmien(); continue; } if (q.b === 'zwod') { if (this.owner === p) this.zwod(p, q.g === 'lewo' ? -1 : 1); continue; } if (q.b === 'wslizg') { if (this.stan === 'gra' && !atak && p && !p.gk) this.wslizg(p); continue; }
      if (!p) continue; q.dir = this.kier(p); const moze = this.owner === p || this.trzyma === p && (this.stan === 'wzn' || !p.dive && this.T - this.trz0 > .5) || this.stan === 'wzn' && this.wzn.kto === p; if (moze) { if (!(p.act && p.act.fn)) this.wykonaj(p, q, false); } else if (this.tylko && this.stan === 'gra' && o && o.t === t && o !== p && q.b !== 'strzal' && !(o.act && o.act.fn)) { const x = p.c.p[0] - o.c.p[0], y = p.c.p[1] - o.c.p[1], n = H(x, y) || 1; this.podanie(o, q.b === 'prost' ? 'prost' : n > 24 ? 'gora' : 'dol', [x / n, y / n], .3, p); this.e('wola', { p }); } else if (this.stan === 'gra' && atak) this.buf = Object.assign(q, { do: this.T + 1.1 });
    }
  }
  zmien() { if (this.tylko) return; const t = this.czl, b = this.b.p, o = this.owner; if (this.pos === t && o && o.t === t) return; const gx = -LX * this.D[t].dir, l = this.zyw(t).filter(p => !p.gk && p !== this.ctrl).sort((x, y) => this.odl(x, b[0], b[2]) + (Math.abs(x.c.p[0] - gx) > Math.abs(b[0] - gx) ? 5 : 0) - this.odl(y, b[0], b[2]) - (Math.abs(y.c.p[0] - gx) > Math.abs(b[0] - gx) ? 5 : 0)); if (l[0]) { this.ctrl = l[0]; this.zmT = this.T; this.e('zmiana'); } }
  krokWzn(dt) {
    const w = this.wzn, p = w.kto; w.cz += dt; if (p.act && p.act.fn) return; const ja = w.t === this.czl && p === this.ctrl, D = this.D[w.t], d = D.dir; if (w.cz < (ja ? 12 : w.typ === 'karny' ? 2.2 : 1.25)) return; w.cz = 0; const wolny = f => this.zyw(w.t).filter(m => m !== p && !m.gk && f(m)).map(m => ({ m, w: this.najbl(m.c.p[0], m.c.p[1], 1 - w.t).d - this.odl(m, w.x, w.z) * .12 })).sort((a, b) => b.w - a.w)[0];
    if (w.typ === 'srodek') { const m = wolny(m => this.odl(m, 0, 0) < 30); this.podanie(p, 'dol', [-d, 0], .3, m && m.m); } else if (w.typ === 'aut') { const m = wolny(m => this.odl(m, w.x, w.z) < 22); this.podanie(p, 'dol', [d, 0], .3, m && m.m); }
    else if (w.typ === 'rog') { const m = this.zyw(w.t).filter(m => m !== p && !m.gk && m.c.p[0] * d > LX - 15).sort((a, b) => b.at.skocz + b.wz * .5 + this.gs() * 14 - a.at.skocz - a.wz * .5)[0]; this.podanie(p, 'gora', [0, -sg(w.z)], .5, m); }
    else if (w.typ === 'bramka') { const m = wolny(m => m.ro === 1); if (m && m.w > 6 && this.rnd() < .6) this.podanie(p, 'dol', [d, 0], .4, m.m); else this.wybicie(p); }
    else if (w.typ === 'karny') this.strzal(p, 'zwykly', [0, (this.rnd() < .5 ? -1 : 1) * (.6 + this.rnd() * .4)], .35 + this.rnd() * .4);
    else if (w.dg < 29 && Math.abs(w.z) < 19) this.strzal(p, 'tech', [0, sg(-w.z || 1) * .9], .62 + this.rnd() * .2); else if (w.dg < 40) { const m = this.zyw(w.t).filter(m => m !== p && !m.gk && m.c.p[0] * d > LX - 20).sort((a, b) => b.at.skocz - a.at.skocz + this.gs() * 12)[0]; this.podanie(p, m ? 'gora' : 'dol', [d, 0], .5, m); } else { const m = wolny(m => this.odl(m, w.x, w.z) < 28); this.podanie(p, 'dol', [d, 0], .4, m && m.m); }
  }
}
G.Mecz = Mecz; G.MeczF = { FORM, LX, LZ, GZ, GY };
})(typeof window !== 'undefined' ? window : globalThis);

// Program Certyfikacji PZPN dla Szkółek Piłkarskich (U6–U13) w akademii klubu: drużyny dziecięce z wirtualnych roczników
// (generatorTalentow), licencje trenerów (lista2Reszta — licencje akademii), poziom osiągalny, wniosek, wizyty
// monitorujące, ocena roczna i dotacja (kwota na drużynę × liczba drużyn, wkład własny min. 10%).
import { KATEGORIE } from "../generatorTalentow/kategorie";
import { poziomAkad, zostaloWRoczniku } from "../generatorTalentow/roczniki";
import type { Klub, StanGry } from "../types";
import { GWIAZDKI_CERT, KOLEJNOSC_CERT, KWOTA_NA_DRUZYNE, NAZWA_CERT } from "./realia";
import type { PoziomCertyfikatu, StanAkademii } from "./typy";
import { legendaAkademii } from "./stan";

export interface DruzynaDziecieca { kat: string; kod: string; u: string; dzieci: number; druzyny: number; format: string }

/** Drużyny dziecięce (kategorie G–D: skrzat, żak, orlik, młodzik) — z liczności wirtualnych roczników. */
export function druzynyDzieciece(k: Klub): DruzynaDziecieca[] {
  const out: DruzynaDziecieca[] = [];
  const grupy: [string, string, number[]][] = [["Skrzaty", "G", [6, 7]], ["Żaki", "F", [8, 9]], ["Orliki", "E", [10, 11]], ["Młodziki", "D", [12, 13]]];
  const a = poziomAkad(k);
  const maly = k.poziom >= 7; // małe kluby łączą roczniki
  for (const [nazwa, kod, uu] of grupy) {
    const def = KATEGORIE.find((x) => x.kod.startsWith(kod) || (kod === "G" && x.kod === "G"))!;
    const naBoisku = kod === "G" ? 5 : kod === "F" ? 5 : kod === "E" ? 7 : 9;
    if (maly) {
      // klub klasy A/B: najwyżej jedna drużyna na kategorię, często brak skrzatów i żaków
      const dzieci = Math.round(uu.reduce((s, u) => s + zostaloWRoczniku(k, u), 0) * (kod === "G" ? 0.45 : kod === "F" ? 0.6 : 0.7) * (0.6 + a * 0.1));
      const druzyny = dzieci >= naBoisku + 3 ? 1 : 0;
      out.push({ kat: nazwa, kod, u: `U-${uu[0]}/U-${uu[1]}`, dzieci, druzyny, format: def.format });
      continue;
    }
    for (const u of uu) {
      const dzieci = zostaloWRoczniku(k, u);
      const naDruzyne = naBoisku * 1.7;
      const druzyny = Math.max(dzieci >= naBoisku ? 1 : 0, Math.min(k.poziom <= 2 ? 3 : 2, Math.floor(dzieci / naDruzyne)));
      out.push({ kat: nazwa, kod: `${kod}${u % 2 === 0 ? 2 : 1}`, u: `U-${u}`, dzieci, druzyny, format: def.format });
    }
  }
  return out;
}

export interface OcenaCert { osiagalny: PoziomCertyfikatu; druzyny: number; kategorie: number; braki: string[]; spelnione: string[] }

/** Jaki poziom certyfikatu akademia spełnia dziś (i czego brakuje do następnego). */
export function ocenaCertyfikatu(s: StanGry, st: StanAkademii): OcenaCert {
  const k = s.kluby[st.klubId];
  const dr = druzynyDzieciece(k);
  const druzyny = dr.reduce((a, x) => a + x.druzyny, 0);
  const kategorie = new Set(dr.filter((x) => x.druzyny > 0).map((x) => x.kod[0])).size;
  const a = poziomAkad(k);
  const lic = licencjeTrenerowDzieci(s, k);
  const koord = !!legendaAkademii(st) || k.poziom <= 3 || a >= 4;
  const spelnione: string[] = [], braki: string[] = [];
  const war = (ok: boolean, t: string) => (ok ? spelnione : braki).push(t);
  let osiagalny: PoziomCertyfikatu = "brak";
  if (druzyny >= 1) osiagalny = "zielony";
  if (druzyny >= 3 && a >= 2 && lic.c) osiagalny = "brazowy";
  if (druzyny >= 5 && kategorie >= 3 && a >= 3 && lic.c && lic.b) osiagalny = "srebrny";
  if (druzyny >= 8 && kategorie >= 4 && a >= 4 && lic.c && lic.b && koord) osiagalny = "zloty";
  const nast = KOLEJNOSC_CERT[Math.min(KOLEJNOSC_CERT.length - 1, KOLEJNOSC_CERT.indexOf(osiagalny) + 1)];
  war(druzyny >= (nast === "zloty" ? 8 : nast === "srebrny" ? 5 : nast === "brazowy" ? 3 : 1), `drużyny dziecięce: ${druzyny}`);
  if (nast === "srebrny" || nast === "zloty") war(kategorie >= (nast === "zloty" ? 4 : 3), `kategorie wiekowe (skrzat–młodzik): ${kategorie}`);
  war(lic.c, "trenerzy skrzatów i żaków z licencją UEFA C");
  if (nast === "srebrny" || nast === "zloty") war(lic.b, "trenerzy orlików i młodzików z licencją UEFA B");
  war(a >= (nast === "zloty" ? 4 : nast === "srebrny" ? 3 : 2), `zaplecze akademii (poziom ${a}/5)`);
  if (nast === "zloty") war(koord, "koordynator szkolenia dzieci");
  return { osiagalny, druzyny, kategorie, braki, spelnione };
}

/** Licencje trenerów grup dziecięcych: z akademii lista2Reszta (role U13/U10), a gdy jej nie ma — z poziomu akademii. */
function licencjeTrenerowDzieci(s: StanGry, k: Klub): { c: boolean; b: boolean } {
  const tr = s.lista2Reszta?.akademia?.klubId === k.id ? s.lista2Reszta.akademia.trenerzy : undefined;
  const RANGA: Record<string, number> = { "Grassroots C": 1, "UEFA C": 2, "UEFA B": 3, "UEFA Youth B": 3, "UEFA A": 4, "UEFA Elite Youth A": 5, "UEFA PRO": 6 };
  if (tr?.length) {
    const mlodsi = tr.filter((t) => t.rola === "U10" || t.rola === "U13");
    if (mlodsi.length) return { c: mlodsi.every((t) => (RANGA[t.licencja] ?? 0) >= 2), b: mlodsi.some((t) => t.rola === "U13" && (RANGA[t.licencja] ?? 0) >= 3) || poziomAkad(k) >= 4 };
  }
  const a = poziomAkad(k);
  return { c: a >= 2 || k.poziom <= 6, b: a >= 3 || k.poziom <= 3 };
}

/** Roczna dotacja z Programu Certyfikacji (zł): kwota na drużynę × drużyny (wkład własny 10% — po stronie klubu). */
export function dotacjaCertyfikatu(s: StanGry, st: StanAkademii): { kwota: number; wklad: number; druzyny: number } {
  const k = s.kluby[st.klubId];
  const druzyny = druzynyDzieciece(k).reduce((a, x) => a + x.druzyny, 0);
  const kwota = Math.round((KWOTA_NA_DRUZYNE[st.cert.poziom] * druzyny) / 100) * 100;
  return { kwota, wklad: Math.round(kwota / 9 / 10) * 10, druzyny };
}

/** Gracz składa wniosek o wyższy (lub ten sam) poziom — rozpatrzenie przy ocenie rocznej (start sezonu). */
export function zlozWniosekCertyfikatu(s: StanGry, st: StanAkademii, poziom: PoziomCertyfikatu): string | null {
  const oc = ocenaCertyfikatu(s, st);
  if (KOLEJNOSC_CERT.indexOf(poziom) > KOLEJNOSC_CERT.indexOf(oc.osiagalny)) return `Akademia nie spełnia jeszcze kryteriów poziomu „${NAZWA_CERT[poziom]}”. Brakuje: ${oc.braki.join("; ")}.`;
  if (poziom === st.cert.poziom) return "Akademia ma już ten poziom certyfikatu.";
  st.cert.wniosek = poziom;
  return null;
}

/** Ocena roczna (wołana raz na sezon): wniosek, utrzymanie albo obniżenie poziomu po wizytach monitorujących. */
export function ocenaRocznaCertyfikatu(s: StanGry, st: StanAkademii): string[] {
  const out: string[] = [];
  const oc = ocenaCertyfikatu(s, st);
  const iOs = KOLEJNOSC_CERT.indexOf(oc.osiagalny), iTeraz = KOLEJNOSC_CERT.indexOf(st.cert.poziom);
  const ocena = Math.max(1, Math.min(5, 2.6 + (iOs - iTeraz) * 0.8 + st.cert.wizyty * 0.15 + (poziomAkad(s.kluby[st.klubId]) - 3) * 0.3));
  st.cert.ocena = Math.round(ocena * 10) / 10;
  if (st.cert.wniosek && KOLEJNOSC_CERT.indexOf(st.cert.wniosek) <= iOs) {
    const stary = st.cert.poziom; st.cert.poziom = st.cert.wniosek; st.cert.od = s.sezon;
    out.push(`PZPN przyznał akademii certyfikat „${NAZWA_CERT[st.cert.poziom]}”${GWIAZDKI_CERT[st.cert.poziom] > GWIAZDKI_CERT[stary] ? ` — ${"★".repeat(GWIAZDKI_CERT[st.cert.poziom])} na tabliczce przy wejściu do szatni` : ""}. Dotacja na drużyny dziecięce rośnie.`);
  } else if (iTeraz > iOs) {
    st.cert.poziom = oc.osiagalny; st.cert.od = s.sezon;
    out.push(`Ocena roczna Programu Certyfikacji: akademia nie spełnia już kryteriów dotychczasowego poziomu — certyfikat obniżony do „${NAZWA_CERT[oc.osiagalny]}”. Braki: ${oc.braki.slice(0, 3).join("; ") || "dokumentacja i obsada trenerska"}.`);
  } else if (st.cert.poziom !== "brak") {
    out.push(`Ocena roczna Programu Certyfikacji: ${st.cert.ocena.toFixed(1).replace(".", ",")}/5 — certyfikat „${NAZWA_CERT[st.cert.poziom]}” utrzymany na kolejny sezon.`);
  }
  st.cert.wniosek = undefined; st.cert.wizyty = 0;
  return out;
}

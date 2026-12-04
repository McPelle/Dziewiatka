// Murawa → generator pogody i boisk: stan boiska w dniu meczu klubu gracza liczony z JEGO murawy (drenaż, sprzęt do
// odśnieżania, nawadnianie, podgrzewanie włączone albo wyłączone, plandeki, ubytki darni, zmarznięcie), a nie z profilu
// „wg szczebla”. Rejestracja w generatorPogody/boisko.ts (zarejestrujKorekteBoiska) — przy imporcie modułu gry.
import { zarejestrujKorekteBoiska, type ProfilBoiska, type StanBoiska } from "../generatorPogody/boisko";
import { stanGryMurawy, stanMurawyKlubu } from "./hak";
import { bramkoweMapy, jakoscMurawy, sredniaMapy } from "./model";
import type { StanMurawy } from "./typy";

/** Profil boiska z murawy klubu. */
export function korektaProfiluMurawy(st: StanMurawy, pr: ProfilBoiska): Partial<ProfilBoiska> {
  const grzeje = st.podgrzewanie.jest && st.podgrzewanie.tryb !== "wyl";
  return {
    nawierzchnia: st.nawierzchnia === "sztuczna" ? "sztuczna" : grzeje ? "podgrzewana" : "naturalna",
    drenaz: st.podloze.drenaz,
    sprzet: st.sprzet.odsniezarka != null ? "ciezki" : st.sprzet.traktorek != null || st.greenkeeper ? "podstawowy" : pr.sprzet,
    zraszanie: st.podloze.nawadnianie !== "brak",
  };
}

/** Stan boiska po uwzględnieniu murawy: plandeki, łysiny, nierówności, świetna płyta. */
export function korektaStanuMurawy(st: StanMurawy, poziom: number, b: StanBoiska): StanBoiska {
  const x = { ...b };
  if (st.plandekaNa && (b.kod === "zmrozona" || b.kod === "zasniezona" || b.kod === "oblodzona")) {
    return { ...x, kod: "twarda", nazwa: "płyta spod plandek", opis: "płyta przykryta na noc plandekami — grunt nie przemarzł, śnieg zsunięty z plandekami", grywalnosc: Math.max(b.grywalnosc, 0.82), snieg: 0, kontuzje: Math.min(b.kontuzje, 1.08), gole: Math.max(b.gole, 0.96) };
  }
  if (st.nawierzchnia === "sztuczna") return x;
  const j = jakoscMurawy(st, poziom), pokr = sredniaMapy(st.mapa) * st.gestosc, br = bramkoweMapy(st.mapa);
  if (b.mokro && br < 0.5 && (b.kod === "miekka" || b.kod === "mokra" || b.kod === "ciezka")) {
    return { ...x, kod: "blotnista", nazwa: "błoto w polach karnych", opis: "łyse pola bramkowe zamieniły się w błoto — piłka staje w bramkach", grywalnosc: Math.min(b.grywalnosc, 0.66), kontuzje: Math.max(b.kontuzje, 1.12), gole: Math.min(b.gole, 0.9), atut: Math.max(b.atut, 1.05), zmeczenie: Math.max(b.zmeczenie, 4) };
  }
  if (j < 45 && (b.kod === "dobra" || b.kod === "idealna")) {
    return { ...x, kod: "twarda", nazwa: "nierówna, dziurawa płyta", opis: `dziurawa, nierówna płyta (${Math.round(pokr * 100)}% trawy) — piłka skacze na kępach`, grywalnosc: Math.min(b.grywalnosc, 0.88), kontuzje: Math.max(b.kontuzje, 1.12), gole: Math.min(b.gole, 0.95), atut: Math.max(b.atut, 1.04) };
  }
  if (j >= 88 && b.kod === "dobra") return { ...x, kod: "idealna", nazwa: "murawa idealna", opis: "równa jak stół, gęsta, świeżo skoszona murawa", gole: Math.max(b.gole, 1.02), kontuzje: Math.min(b.kontuzje, 0.94) };
  return x;
}

// rejestracja w generatorze boisk: tylko klub gracza z pełnym stanem murawy (reszta — profil wg szczebla jak dotąd)
zarejestrujKorekteBoiska({
  profil: (klubId, pr) => { const st = stanMurawyKlubu(stanGryMurawy(), klubId); return st ? korektaProfiluMurawy(st, pr) : null; },
  stan: (pr, poziom, b) => { const st = pr.klubId ? stanMurawyKlubu(stanGryMurawy(), pr.klubId) : undefined; return st ? korektaStanuMurawy(st, poziom, b) : b; },
});

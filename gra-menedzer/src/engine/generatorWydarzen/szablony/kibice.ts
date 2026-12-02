// Kibice: protest i transparent po serii porażek (bez przypisywania do realnych grup), gest wsparcia po dobrej serii.
import { kasa, kibice, moraleDruzyny, skutki, zarzad } from "../efekty";
import { kibiceKto, prezes, transparent, zl, kwota } from "../teksty";
import type { Szablon } from "../typy";

export const protestKibicow: Szablon = {
  id: "protestKibicow", kategoria: "kibice", ikona: "🪧", cooldownDni: 50, ciezar: 16,
  waga: (c) => (c.okres || c.frac < 0.12 ? 0 : (c.seria <= -3 ? 2 : c.seria <= -2 ? 0.8 : 0.08) * (c.kibice < 40 ? 1.8 : c.kibice > 70 ? 0.4 : 1) * (c.rozczarowanie >= 3 ? 1.4 : 1)),
  obsada: (c, r) => ({ hasło: transparent(c.k, r), kto: kibiceKto(r), gdzie: r.wybierz(["na płocie za bramką", "na balustradzie trybuny głównej", "na ogrodzeniu bazy treningowej", "przy wejściu do budynku klubowego"]) }),
  etapy: {
    start: (c, l, r) => ({
      tekst: `🪧 ${String(l.dane.kto)[0].toUpperCase() + String(l.dane.kto).slice(1)} wywiesili transparent ${l.dane.gdzie}: „${l.dane.hasło}”. ${r.szansa(0.5) ? "Przez pierwsze 15 minut ostatniego meczu trybuny milczały." : "Po meczu grupa kibiców czekała na piłkarzy przy wyjściu z szatni — obyło się bez incydentów, ale rozmowa była ostra."}${skutki(moraleDruzyny(c.s, -2), zarzad(c.s, -2))}`,
      decyzja: {
        tytul: "Kibice protestują — jak reagujesz?", etap: "reakcja",
        tekst: `Stowarzyszenie kibiców prosi o spotkanie z Tobą i ${prezes(c.k, c.szczebel, "n")}.`,
        opcje: [
          { id: "spotkanie", etykieta: "Spotkanie z kibicami twarzą w twarz", opis: "Ryzykowne, ale uczciwe." },
          { id: "oswiadczenie", etykieta: "Oświadczenie klubu na stronie" },
          { id: "bilety", etykieta: "Obniżka cen biletów na najbliższe mecze", opis: "Gest wobec trybun kosztem wpływów." },
          { id: "nic", etykieta: "Ignoruj — „wyniki przyjdą”" },
        ], domyslna: "nic", terminDni: 4,
      },
    }),
    reakcja: (c, l, r, o) => {
      if (o === "spotkanie") return r.szansa(0.45 + c.kibice / 250) ? { tekst: "🗣 Spotkanie z kibicami było burzliwe, ale skończyło się uściskiem dłoni — „dajemy wam czas do końca rundy”." + skutki(kibice(c.s, 6), moraleDruzyny(c.s, 2)), koniec: true } : { tekst: "🗣 Spotkanie z kibicami nic nie dało — padło dużo gorzkich słów, część wyszła przed końcem." + skutki(kibice(c.s, -3)), koniec: true };
      if (o === "oswiadczenie") return { tekst: "📝 Klub wydał oświadczenie: „Rozumiemy frustrację, pracujemy nad poprawą”. Reakcje w sieci — chłodne." + skutki(kibice(c.s, 1)), koniec: true };
      if (o === "bilety") { const stara = c.s.cenaBiletu ?? 1; c.s.cenaBiletu = Math.max(0.7, stara - 0.15); return { tekst: `🎟 Bilety tańsze o ok. 15% — „żeby każdy mógł przyjść wspierać drużynę”.${skutki(kibice(c.s, 5), zarzad(c.s, -1))}`, koniec: true }; }
      return r.szansa(0.5) ? { tekst: `🪧 Protest się rozlewa: na kolejnym meczu kibice dopingowali tylko herb, nie piłkarzy — „${transparent(c.k, r)}”.` + skutki(kibice(c.s, -5), zarzad(c.s, -3), moraleDruzyny(c.s, -3)), koniec: true } : { tekst: "🪧 Protest przycichł — trybuny czekają na wyniki.", koniec: true };
    },
  },
};

export const gestKibicow: Szablon = {
  id: "gestKibicow", kategoria: "kibice", ikona: "💚", cooldownDni: 70, ciezar: 3,
  waga: (c) => (c.okres ? 0 : c.seria >= 3 || c.kibice > 75 ? 0.6 : 0.05),
  obsada: (c, r) => ({ co: r.wybierz(["zorganizowali wyjazd autokarem na mecz wyjazdowy", "przygotowali oprawę z podziękowaniami dla drużyny", "ufundowali nowe siatki do bramek i piłki dla juniorów", "zorganizowali zbiórkę na nową ławkę rezerwowych", "przywieźli na trening ciasto i kawę „za ostatnie mecze”"]) }),
  etapy: {
    start: (c, l, r) => {
      const k = /zbiórkę|ufundowali/.test(String(l.dane.co)) ? kwota(c.szczebel === "amatorski" ? r.int(600, 1500) : c.szczebel === "polzawodowy" ? r.int(2000, 5000) : r.int(8000, 20000)) : 0;
      return { tekst: `💚 Kibice ${l.dane.co}.${k ? ` Wartość: ${zl(k)}.` : ""} Szatnia doceniła.${skutki(moraleDruzyny(c.s, 3), k ? kasa(c.s, k) : "")}`, koniec: true };
    },
  },
};

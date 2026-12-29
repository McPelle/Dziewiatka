// Kontrola ochraniaczy przed meczem — smaczki z życia, BEZ kar w meczu (IFAB Prawo 4.1/4.2/4.6: sędzia sprawdza sprzęt,
// ochraniacze obowiązkowe i zakryte getrami; zawodnik bez wymaganego sprzętu poprawia go przed wejściem na boisko).
// PZPN unifikacja: ochraniacze obowiązkowe także u dzieci (Skrzat … Junior). Deterministycznie z klucza meczu i osób.
import { nogiZawodnika, type NogiZawodnika } from "./getry";

const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export interface UwagaOchraniaczy { kto: "sedzia" | "kierownik" | "trener"; zawodnikId?: string; tekst: string; kod: "wystaje" | "brak" | "dzieci" | "zsuniete" | "rozmiar" | "stare" }

/** Uwagi przy kontroli sprzętu. `druzyna` — zawodnicy meczowi z nogami (albo bez — liczone z DNA), `poziom` 1–10, `wiek` kadry. */
export function kontrolaOchraniaczy(druzyna: { id: string; nazwisko?: string; dna?: number; wiek?: number; bramkarz?: boolean; nogi?: NogiZawodnika }[], o: { poziom?: number; klucz: string; temp?: number; /** G21 (2.1.27): numer meczu — kolejny wariant zdania w kolejnym meczu (bez losowania) */ wariant?: number }): UwagaOchraniaczy[] {
  const out: UwagaOchraniaczy[] = []; const p = o.poziom ?? 5;
  const lista = druzyna.map((z) => ({ ...z, nogi: z.nogi ?? nogiZawodnika({ id: z.id, dna: z.dna, wiek: z.wiek }, { temp: o.temp ?? 14, poziom: p }, "#808080", !!z.bramkarz) }));
  const nz = (z: { nazwisko?: string }) => z.nazwisko ?? "zawodnik";
  const dzieci = lista.length > 0 && lista.filter((z) => (z.wiek ?? 25) <= 12).length > lista.length / 2;
  const x = (c: string) => h32(`${o.klucz}|och|${c}`);
  if (dzieci) out.push({ kto: "sedzia", kod: "dzieci", tekst: "Przed meczem sędzia (u najmłodszych często trener prowadzący) sprawdza każdemu dziecku ochraniacze i zawiązane sznurówki — bez ochraniaczy nikt nie wejdzie na boisko." });
  // zrolowany getr — sędzia sprawdza, czy ochraniacz jest zakryty (2.1.11: zawsze jest — płytka pod wałkiem, nic nie wystaje)
  const wyst = lista.filter((z) => z.nogi.getry.wariant === "zrolowane");
  if (wyst.length && x("wyst") % 3 === 0) {
    const z = wyst[x("wystKto") % wyst.length];
    out.push({ kto: "sedzia", kod: "wystaje", zawodnikId: z.id, tekst: dzieci
      ? `${nz(z)} ma getry zsunięte do kostek — sędzia prosi, żeby je podciągnąć na ochraniacze. Trener poprawia jeszcze w przerwie.`
      : [`Sędzia przy kontroli zagląda pod zrolowany getr: ${nz(z)} ma mały ochraniacz cały pod dzianiną — przepisy każą go zakryć, więc przepuszcza bez uwag.`,
        `${nz(z)} gra w zrolowanych getrach — sędzia sprawdza palcem: mały ochraniacz schowany pod dzianiną, wszystko zgodnie z przepisami.`,
        `Przy kontroli sprzętu sędzia podwija getr ${nz(z)}: ochraniacz jest, cały zakryty — można wychodzić.`][(o.wariant ?? 0) % 3] });
  }
  // brak ochraniaczy (zapomniał) — częściej w niższych ligach i u dzieci; zapasowa para z torby kierownika
  if (lista.length && x("brak") % (dzieci ? 8 : p >= 6 ? 14 : p >= 3 ? 30 : 60) === 0) {
    const z = lista[x("brakKto") % lista.length];
    out.push({ kto: dzieci ? "trener" : "kierownik", kod: "brak", zawodnikId: z.id, tekst: dzieci
      ? `${nz(z)} zostawił ochraniacze w samochodzie — tata biegnie na parking, a trener pożycza na razie zapasowe z siatki klubowej.`
      : p >= 6 ? `${nz(z)} zapomniał ochraniaczy. Sędzia nie dopuszcza bez nich — kierownik wyciąga z torby zapasową parę, o dwa rozmiary za dużą, i owija ją taśmą.`
      : `${nz(z)} nie ma ochraniaczy w torbie — kitman donosi zapasowe z magazynu, zanim sędzia zamknie kontrolę sprzętu.` });
  }
  // stary sprzęt w niższych ligach — smaczek
  const stare = lista.filter((z) => z.nogi.nagolenniki.klasa === "stary" && z.nogi.nagolenniki.sezony >= 6);
  if (stare.length && x("stare") % 4 === 0) { const z = stare[x("stareKto") % stare.length]; out.push({ kto: "kierownik", kod: "stare", zawodnikId: z.id, tekst: `${nz(z)} gra w tych samych ochraniaczach ${z.nogi.nagolenniki.sezony}. sezon — „szczęśliwe”, porysowane, z naklejonym numerem.` }); }
  // dziecko w za dużych ochraniaczach „na wyrost”
  const duze = lista.filter((z) => (z.wiek ?? 25) <= 12 && z.nogi.nagolenniki.wzrost < 140 && ["S", "M"].includes(z.nogi.nagolenniki.rozmiar));
  if (duze.length && x("duze") % 3 === 0) { const z = duze[x("duzeKto") % duze.length]; out.push({ kto: "trener", kod: "rozmiar", zawodnikId: z.id, tekst: `${nz(z)} ma ochraniacze „na wyrost”, sięgające prawie do kolan — trener mocuje je dodatkowo taśmą, żeby się nie obracały.` }); }
  return out;
}

// GENERATOR ROZMÓW — publiczne API.
// Każda rozmowa w grze (zawodnicy, sztab, prezes, agenci, dziennikarze) powstaje tu: osobowość z DNA i danych,
// pamięć relacji, fakty z bieżącego stanu gry, rekurencyjna gramatyka z odmianą, drzewo dialogowe ze skutkami,
// emocje sterujące mimiką 3D i intonacją głosu, strażnik unikalności.
export * from "./typy";
export { EMOCJE_INFO, infoEmocji } from "./emocje";
export { losZ, losGry, type Los } from "./los";
export { imieP, nazwiskoP, klubP, miastoMs, wMiescie, rozbierzKlub, zdrobnienie, ksywka, odmL } from "./odmiana";
export { osobowoscZawodnika, osobowoscOsoby, rozmowcaZawodnik, rozmowcaPracownik, rozmowcaPrezes, rozmowcaLekarz, rozmowcaKierownik, rozmowcaAgent, rozmowcaWirtualny } from "./osobowosc";
export { zbudujKontekst, type Kontekst } from "./kontekst";
export { zapewnijPamiecRozmow, pamiecOsoby, zapamietaj, dodajEcho, swiezeEcha, szatnia, zmienSzatnie, sympatia, kolNr, type StanRozmow, type Echo } from "./pamiec";
export { rozpocznijRozmowe, odpowiedzWRozmowie, przerwijRozmowe, tematyDostepne, kartaRozmowcy, ocenOdbior, WSZYSTKIE_TEMATY, type Sesja, type OpcjeRozmowy } from "./silnik";
export { charakterDla, SPOSOB_OPIS, MARZENIA, LEKI, type Charakter } from "./charakter";
export { PASJE, TEMATY_ROLI, pasjeOsoby, zdaniePasjiBio } from "./pasje";
// 2.0.1: strażnik unikalności pełnych tekstów (zapis gry) i rozmowy szatni (prośby, gesty, głosowanie na kapitana)
export { ileHaszy, hasze, dekodujHasze, unikalnie, tekstZnany, zapamietajTekst, haszTekstu, maPowtorzoneZdanie, zdania, LIMIT_HASZY, type WynikUnikalny } from "./unikat";
export { rozmowaOProsbe, scenkaGestu, scenkaWyborow, plecTrenera, profilTrenera, type LiniaRozmowy, type FaktyProsby, type RozmowaSzatni, type TematRozmowy, type DecyzjaRozmowy, type TonRozmowy } from "./szatnia";

// łatka 2.0.1 — rejestr systemów rozmów (wspólny strażnik dla całej gry) i przemowy trenera
export { tekstRozmowy, linieRozmowy, ramaKontekstu, SYSTEMY_ROZMOW, licznikSystemow, wyzerujLicznikSystemow, type SystemRozmowy, type OpisSystemu, type OpcjeTekstu } from "./rejestr";
export { przemowaTrenera, reakcjaSzatni, type DanePrzemowy, type RodzajPrzemowy, type TypPrzemowy } from "./przemowy";
// łatka 2.0.2 — rozmowy kontraktowe i transferowe (negocjacje, agent, testy, giełda plotek, Izba PZPN, prezentacja)
export { rozmowaKontraktowa, systemSceny, dyrektorKlubu, prezesKlubu, kwotaUcho, opisZawodnikaPrasa, sygnaturaIzby, type ScenaKontraktu, type DaneKontraktu } from "./kontrakty";
// łatka 2.0.3 — mecz z oczu zawodnika (ławka, koledzy, wywiad przy linii, media, fizjo)
export { podpowiedzTrenera, okrzykKolegi, wywiadPomeczowy, wywiadDlaMediow, rozmowaZFizjo, plecOsoby, type FaktyMeczu, type SytuacjaLawki, type SytuacjaKolegi, type LiniaWywiadu } from "./meczZawodnika";

// VIP rėmėjų sąrašas. Kol sąrašas tuščias – svetainėje rodoma „VIP RĖMĖJŲ VIETA LAISVA“ kortelė.
// Norėdami pridėti rėmėją, įrašykite jį čia, pvz.:
//   { id: "vip-1", platform: "TWITCH", login: "kanalo_vardas", displayName: "Kanalo Vardas" }
// Kai kanalas transliuoja (jį randa mūsų gyvų transliacijų sąraše) – rodoma LIVE, tikri žiūrovai, pavadinimas ir žaidimas.
// Kai netransliuoja – rodoma OFFLINE, bet rotacijoje (kas 10 s) lieka.
export type VipSponsor = {
  id: string;
  platform: "TWITCH" | "KICK" | "YOUTUBE";
  login: string; // tas pats vartotojo vardas, kuris rodomas mūsų katalogo kanalo kortelėje
  displayName: string;
  title?: string; // rodoma, kai kanalas offline
  game?: string; // rodoma, kai kanalas offline
};

export const VIP_SPONSORS: VipSponsor[] = [];

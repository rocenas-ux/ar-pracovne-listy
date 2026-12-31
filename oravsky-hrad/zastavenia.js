// Obsah zážitku. Texty schválil Rastislav 31. 12. 2026. Súradnice sú v metroch modelu [východ, sever, výška].
export const VERZIA = "skúšobná 2";
export const ZASTAVENIA = [
  { id: "citadela", nazov: "Citadela", bod: [-21, 77, 108], predmet: "Listina", rok: 1267 },
  { id: "korvin", nazov: "Korvínov palác", bod: [-6, 42, 74], predmet: "Mešec", rok: 1474 },
  { id: "studna", nazov: "Nádvorie so studňou", bod: [-20.24, 50.38, 68], predmet: "Vedro", rok: 1565, hotovo: true,
    rez: { subor: "rez_studna.glb", n: [0.92711, -0.37479], off: -37.7189 },
    pohlad: { ciel: [-20.5, 49, 64], sirka: 26, sklon: 56, bok: 128 },            // zhora na nádvorie, studňa v strede
    pohladRtg: { ciel: [-20.24, 50.38, 45], sirka: 105, sklon: 8, bok: 0 },   // rez čelom, celá studňa v zábere
    prilet: "Sme na nádvorí Stredného hradu. Pod strieškou je studňa. Hádajte, aká je hlboká!",
    rtg: "Letíme dolu… a stále dolu! Dnes má studňa 64 metrov. Zmestil by sa do nej dom s dvadsiatimi poschodiami. Kedysi bola ešte hlbšia, asi 90 metrov.",
    let: { od: [-20.24, 50.38, 58], po: [-20.24, 50.38, 5.8], hore: 62.6, dno: -1.4, metre: 64, sirka: 15, trvanie: 8 },
    token: { typ: "vedro", kde: [-20.24, 50.38, 6.3] },
    najdene: "Na dne čaká staré vedro. Vytiahnite ho!",
    otazka: "Prečo bola studňa na hrade taká dôležitá?",
    dobre: "Ľudia mali vodu, aj keď hrad obkľúčil nepriateľ", zle: "Chovali v nej ryby",
    pomocka: "Čo by ste robili, keby ste nemohli vyjsť z brány?" },
  { id: "kaplnka", nazov: "Kaplnka", bod: [-3, -5, 62], predmet: "Prsteň", rok: 1611 },
  { id: "fara", nazov: "Fara v Dolnom hrade", bod: [12, 18, 58], predmet: "Šindeľ", rok: 1800 },
];

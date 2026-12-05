// Hardcoded PoC data. Names and prices from the restaurant's public menu (March 2026).
window.DISHES = {
  burger: {
    name: 'Burger z frytkami – prawdziwy skan', price: 'test',
    desc: 'Zeskanowany telefonem (RealityScan) w restauracji 5.12.2026. Tak wyglądałoby każde danie z karty.',
    size: 'talerz ok. 27 cm (skala przyjęta, nie zmierzona)',
    credit: 'Skan: Marek, RealityScan. Talerz wycięty ze stołu i wyskalowany automatycznie (tools/crop-scan.mjs).',
  },
  golonka: {
    name: 'Golonka Ericha', price: '74,90 zł',
    desc: 'Pieczona w piecu, w bawarskim sosie karmelowo-piwnym, z zasmażaną kapustą.',
    size: 'deska 36 × 25 cm',
  },
  schabowy: {
    name: 'Proletariacki kotlet schabowy', price: '55,50 zł',
    desc: 'Duży, soczysty i chrupiący, podawany z domową mizerią.',
    size: 'talerz 27 cm + miseczka',
  },
  pierogi: {
    name: 'Pierogi ukraińskie', price: '44,90 zł',
    desc: 'Ręcznie lepione, z wiejskim twarogiem i ziemniakami, okraszone duszoną cebulą.',
    size: 'talerz 27 cm',
    v: 2,
    credit: 'Model 3D wygenerowany (TRELLIS) ze zdjęcia „Pierogi ruskie ze skwarkami” – Aw58, CC BY 4.0, Wikimedia Commons',
  },
  kaczka: {
    name: 'Kaczka po polsku a’la Czerwony Wieprz', price: '89,50 zł',
    desc: 'Pół kaczki berberyjskiej z sosem z polskich wiśni, pieczonym jabłkiem i duszonymi buraczkami.',
    size: 'talerz 30 cm',
    credit: 'Model poglądowy (pieczony kurczak): „Roast chicken” – daidaiaoko, CC BY 4.0, Sketchfab (przez Objaverse)',
  },
  creme: {
    name: 'Crème brûlée', price: '32,50 zł',
    desc: 'Wg starofrancuskiej receptury, na wiejskich jajkach i tartej wanilii, zapiekany pod palonym karmelem.',
    size: 'kokilka 12 cm',
    credit: 'Model: „Crème brûlée” – Loïc Norgeot, CC BY 4.0, Sketchfab (przez Objaverse)',
  },
  melba: {
    name: 'Lody Melba', price: '29,90 zł',
    desc: 'Lody waniliowe, brzoskwinie, bita śmietana, sos truskawkowy. Kultowy deser z kawiarni Hortex-u.',
    size: 'pucharek 11 cm, 23 cm wysokości',
    credit: 'Model poglądowy: „Ice Cream Sundae” – Discover, CC BY 4.0, Sketchfab (przez Objaverse)',
  },
  tort: {
    name: 'Tort bezowy „Gwiazda Fidela” – w całości', price: '245,00 zł',
    desc: 'Beza migdałowa z kremem waniliowym z nutą rumu Havana Club, na truskawkowej gwieździe. 8 porcji, tylko na wynos.',
    size: 'patera 30 cm',
    credit: 'Model poglądowy: „Fruit Cream Cake” – Francesco Coldesina, CC BY 4.0, Sketchfab (przez Objaverse)',
  },
};
window.SITE = 'https://starljos.github.io/ar-menu/';

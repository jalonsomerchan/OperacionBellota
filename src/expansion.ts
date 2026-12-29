// Cada bloque de seis letras ocupa 960 px. Las alturas se miden desde el suelo.
export const routes = [
  {
    name: "Pizarra y aguijones",
    ride: 2,
    army: "j.wjop wj.wwg Jowp.j swjjW. ojjwpi j.wJwg",
    path: "012210 123410 230012 343210 010123 401210",
    events: [6, 12, 8, 19],
    second: 27,
    supplies: "3 7 11 20 24 31|5 16 26|0 4 10 14 19 24 30",
  },
  {
    name: "El meandro del Melero",
    ride: 3,
    army: "wvjw.s wwfjvW jws.wv fvWwjf sj.vjw jvWjws",
    path: "123430 012340 043210 234321 012343 210012",
    events: [9, 17, 5, 24],
    second: 30,
    supplies: "2 6 13 19 25 32|4 14 23 30|0 6 11 16 22 28 33",
  },
  {
    name: "La colmena real",
    ride: 1,
    army: "jjw.wj gojWjw wjJwgw wjw.ji Jwgjww wjjW.j",
    path: "010234 321012 323210 012304 321210 123210",
    events: [12, 7, 21, 29],
    second: 25,
    supplies: "4 10 14 18 23 28 32|6 15 24|0 5 9 15 21 27 32",
  },
  {
    name: "Arcos de San Antón",
    ride: 0,
    army: "r.mrlr mmr.gp Mlrprm rRmr.l rcmrmp giRrml",
    path: "123321 003330 123321 003330 123321 010230",
    events: [7, 15, 12, 21],
    second: 29,
    supplies: "3 6 12 17 22 27 33|5 14 25|0 5 10 14 19 23 29 32",
  },
  {
    name: "Toque de queda",
    ride: 2,
    army: "mmha.r Msmamg rhmRma mm.aHr grmmha mRamri",
    path: "001230 100234 321001 201234 001210 321000",
    events: [11, 5, 17, 26],
    second: 24,
    supplies: "2 8 9 16 20 26 31|5 13 19 30|0 4 9 14 18 25 30",
  },
  {
    name: "Las doce del Mayorga",
    ride: 3,
    army: "rmrmrr rSmmr. vRmsmr rmrRmg r.smmr Rrrmim",
    path: "234340 034343 210234 343210 012343 432100",
    events: [8, 14, 24, 10],
    second: 28,
    supplies: "3 10 15 20 27 32|6 16 26|0 6 11 15 20 24 28 33",
  },
  {
    name: "Motín en Orellana",
    ride: 2,
    army: "t.ntft nttn.s Tnfntn s.tnTf tnnstN tnftnt",
    path: "120120 012012 301230 012120 123012 100120",
    events: [5, 16, 10, 23],
    second: 27,
    supplies: "3 9 11 17 23 29 33|5 12 20 27|0 4 8 13 19 25 30",
  },
  {
    name: "El cerro de Alcocer",
    ride: 1,
    army: "njtn.r nNjtbr tnntJj nrtnNr .ntjbv ntNntj",
    path: "012341 234321 001234 123432 101234 321010",
    events: [10, 8, 15, 27],
    second: 30,
    supplies: "4 10 13 18 24 28 32|4 15 22 30|0 6 12 16 21 26 31",
  },
  {
    name: "Apagón en La Serena",
    ride: 0,
    army: "tntfwj rmNtns jnTntf rtwmnt nTnwtj tmRtnn ntN.tn",
    path: "012340 032101 234321 002343 210123 434321 012100",
    events: [14, 8, 25, 33],
    second: 31,
    supplies: "4 7 12 16 20 26 29 35 38|5 13 22 30 36|0 5 10 15 19 24 28 33 37",
  },
].map((r) => ({
  ...r,
  army: r.army.replaceAll(" ", ""),
  path: r.path.replaceAll(" ", ""),
}));

export const regionalEnemies = [
  { name: "Avispa de patrulla", hp: 4, air: true },
  { name: "Jabalí minero", hp: 10, air: false },
  { name: "Gárgola de granito", hp: 6, air: true },
  { name: "Campanero zombi", hp: 7, air: false },
  { name: "Lucio boxeador", hp: 6, air: false },
  { name: "Cangrejo blindado", hp: 9, air: false },
];
export const newBoss = 24;
export const newEnemy = 27;
export function regionalRow(k: number) {
  return k < newEnemy
    ? (k - newBoss) * 3 + 2
    : Math.floor((k - newEnemy) / 2) * 3 + ((k - newEnemy) % 2);
}

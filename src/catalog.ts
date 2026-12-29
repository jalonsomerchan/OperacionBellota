import { itinerary } from "./itineraries";
import { originalSlots, perWorld } from "./progress";
import { routes, newEnemy } from "./expansion";
export const zones = [
  "Cáceres",
  "Mérida",
  "Monfragüe",
  "Valle del Jerte",
  "La Vera",
  "Trujillo",
  "Badajoz",
  "La dehesa",
  "Las Hurdes",
  "Plasencia",
  "La Siberia",
];
export const bosses = [
  "General Jamón",
  "César Mortadela",
  "Don Carroña",
  "El Picotazo",
  "Croac Supremo",
  "Abuelo Mayor",
  "Cigüeñator",
  "La Madre del Rebaño",
  "Reina Melosa",
  "Don Tic Tac",
  "Siluro Voltios",
];
export const vehicles = ["Tanque", "Tractor", "Moto", "Helicóptero"];
export const heroes = ["Paco Bellota", "María Cereza"];
export const carbine = {
  name: "Bellotera",
  interval: 8,
  damage: 3,
  speed: 7,
  pulseDelay: 150,
  pulseDamage: 16,
};
const rows = [
  [
    "Arco de la Estrella",
    "p.pis.pgPsp.igpsP.gpsipG.pis",
    "1230210432103240012034301202",
  ],
  [
    "Los adarves",
    "si.gsps.iPpsgSips.gipIsgspGp.s",
    "034301220143212340123003210432",
  ],
  [
    "Sobre la muralla",
    "gip.sgIpP.ssgipS.ggiPspGi.psPs",
    "243212104321234032104321024321",
  ],
  [
    "Puente del Guadiana",
    "l.pdl.llcsdL.lpdcg.lplCds.llcdp",
    "1001200123010012100210012300102",
  ],
  [
    "Templo de Diana",
    "dll.cdlgcldD.sllpgc.LddcgllCdll",
    "2341034123401023434101232104312",
  ],
  [
    "Ovación de ultratumba",
    "clldg.dcllCds.lcdgDlc.dccLsgcld",
    "0123432100343210432101234321012",
  ],
  [
    "Salto del Gitano",
    "v.ovsvbo.vvsOb.voSvb.ovvvBosv",
    "13430342101234321034321032432",
  ],
  [
    "Senda del alcornoque",
    "oob.vopoBovoggvoo.bvpoVogboovb",
    "012301200123012301203412300123",
  ],
  [
    "Vuelo sobre el Tajo",
    "svv.fsvvVsf.vvfsSvv.sfvvVsfvsvv",
    "0432103432101234034321012343043",
  ],
  [
    "Floración salvaje",
    "xx.oxvxxXoxxx.gxxoVxoxxbxxxOxx",
    "120123400123401232101234301212",
  ],
  [
    "Bancales en fuga",
    "oxxboxxv.xxBxooxgxXxvvxbooxxxv",
    "123412341234123421042104321012",
  ],
  [
    "Los Pilones",
    "fxxvfx.fXvxfxFvxxovfvxXxxffxvv",
    "432103414321034123404321034121",
  ],
  [
    "Garganta de Cuartos",
    "ff.sfxvfF.sfsvffoxvFfxsxvf.sfov",
    "2301432104340123432102343210043",
  ],
  [
    "Cuacos a la carrera",
    "apfahhf.paFhafaPafg.hahfAfphag",
    "102301201230120001234012302100",
  ],
  [
    "Puentes de piedra",
    "sffb.fgfsSffbvfsgfBffgfsFvffsg",
    "010043210012343210010043210012",
  ],
  [
    "Plaza Mayor",
    "aha.bahhaApgahbHah.apgahaBahha",
    "001230010012340001234001234001",
  ],
  [
    "Cuesta de la Sangre",
    "hapgapahA.higahHagaphaiGhahpgai",
    "1234123043211234012341230432101",
  ],
  [
    "El castillo del bastón",
    "iaahigAhhgaiIhaagHhiaagiahAghii",
    "0343210343210343210432104321043",
  ],
  [
    "Ribera del Guadiana",
    "sfsiv.sgvfsSvisfvgIfsvvsFgvssvi",
    "2012003412340102012343200101234",
  ],
  [
    "Asalto a la Alcazaba",
    "igsspgIsipggsSiigpsgPissigsGpii",
    "3432101234034343210123403432101",
  ],
  [
    "Puerta de Palmas",
    "bspsibSsibgipsBssvsigIsbspsvssi",
    "0102300102343010012340100123401",
  ],
  [
    "Montanera letal",
    "oobovpobOogobvBopovooVboobgovbo",
    "1201001201001230100343010012301",
  ],
  [
    "Granja cero",
    "bxopgiobBxxogioIboxxbgOipoxxbio",
    "2034101200343210123400102340012",
  ],
  [
    "Operación Bellota",
    "pildcoBfvxshGibovxCdioSbgfiOvpiboo",
    "0123432101230432101234342101234321",
  ],
  ...routes.map((r) => [r.name, r.army, r.path]),
];
const originals = rows.map(([name, army, path], i) => ({
  name,
  army,
  path,
  zone: Math.floor(i / 3),
  length: army.length * 160 + 540,
  ride: [
    2,
    0,
    3,
    1,
    2,
    0,
    3,
    1,
    3,
    1,
    2,
    3,
    3,
    1,
    0,
    2,
    0,
    1,
    3,
    0,
    2,
    1,
    2,
    0,
    ...routes.map((r) => r.ride),
  ][i],
  second: routes[i - 24]?.second,
}));
export const kinds = "pigsldcahobfvxwjrmtn";
export function enemyId(index: number) {
  return index < 14 ? index : newEnemy + index - 14;
}
// Índices de tramo para vehículo, emboscada, escondite y segundo rescate.
const events = [
  [8, 14, 6, 20],
  [6, 19, 10, 26],
  [10, 17, 5, 21],
  [5, 20, 14, 8],
  [9, 6, 19, 24],
  [12, 8, 21, 6],
  [6, 17, 13, 22],
  [11, 7, 23, 17],
  [8, 22, 16, 6],
  [7, 21, 12, 23],
  [9, 16, 22, 5],
  [12, 6, 18, 24],
  [6, 15, 20, 9],
  [10, 21, 7, 15],
  [8, 19, 14, 23],
  [12, 7, 17, 22],
  [5, 18, 10, 21],
  [9, 23, 13, 6],
  [8, 14, 22, 18],
  [11, 6, 16, 23],
  [7, 20, 14, 5],
  [10, 17, 8, 21],
  [6, 21, 12, 17],
  [8, 23, 6, 19],
  ...routes.map((r) => r.events),
];

// Tramos de cajas, botiquines y potenciadores. Cada línea sigue el orden del mapa.
const supplies = [
  "3 9 15 21 27|5 13 21|0 5 10 15 20 25",
  "4 8 17 18 23 28|4 12 20|0 4 9 16 22 26",
  "3 7 11 19 24|6 14 22|0 5 10 14 21 26",
  "2 8 15 22 27|4 12 21|0 6 11 15 21 26",
  "3 9 14 18 23 27|6 13 22|0 4 10 16 19 26",
  "4 10 11 17 24 28|5 14 20|0 6 10 15 20 25",
  "3 8 13 21 25|5 12 22|0 5 9 15 21 24",
  "4 9 16 20 23 29|4 13 21|0 6 11 14 20 26",
  "3 11 16 22 26|5 13 22|0 4 11 16 20 25",
  "2 9 14 21 25 28|4 11 21|0 5 10 15 19 24",
  "4 10 15 16 22 27|6 14 22|0 4 10 14 21 25",
  "3 8 14 19 24 28|5 13 20|0 5 11 15 21 25",
  "3 9 16 20 26|5 14 21|0 5 10 14 20 26",
  "2 7 13 18 24 27|5 12 22|0 6 11 16 21 25",
  "4 9 15 22 26|4 13 21|0 5 9 14 20 24",
  "3 8 13 19 25|5 14 22|0 4 9 16 20 25",
  "2 9 14 20 26 29|6 13 21|0 6 10 15 21 26",
  "3 7 15 17 23 27|5 12 20|0 4 11 16 20 25",
  "4 10 16 21 27|4 13 22|0 5 9 15 21 26",
  "3 8 12 18 24 29|5 14 21|0 6 10 16 20 25",
  "2 9 14 19 25 28|5 13 22|0 4 9 14 21 26",
  "3 7 12 17 22 26|6 12 21|0 5 10 15 20 25",
  "4 8 15 19 23 28|5 13 20|0 6 11 16 21 26",
  "3 9 15 21 27|5 13 21|0 5 10 15 20 25 30",
  ...routes.map((r) => r.supplies),
].map((line) => line.split("|").map((group) => group.split(" ").map(Number)));

export const levels = zones.flatMap((_, zone) =>
  Array.from({ length: perWorld }, (_, slot) => {
    const original = originalSlots.indexOf(slot);
    const source = zone * 3 + original;
    const n = slot - originalSlots.filter((j) => j < slot).length;
    const level =
      original >= 0
        ? {
            ...originals[source],
            background: source,
            weather: 0,
            guard: "",
            line: "",
            events: events[source],
            supplies: supplies[source],
          }
        : itinerary(zone, n);
    return {
      ...level,
      seed: original >= 0 ? source : 33 + 7 * zone + n,
      final: slot === perWorld - 1,
    };
  }),
);

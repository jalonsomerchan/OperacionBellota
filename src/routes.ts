/** Authored room-sized courses. Each ledge is shared by the collision and renderer.
 * The ground remains an escape route, but the operation's objectives require
 * climbing, returning and descending. This makes all missions playable without
 * needing a particular vehicle or temporary power-up. */
export type Ledge = { x: number; y: number; w: number };
export type RoutePoint = { x: number; y: number };
export type RouteStop = RoutePoint & {
  label: string;
  gate: number;
  section: number;
};
type Template = {
  name: string;
  ledges: readonly (readonly [number, number, number])[];
  stops: readonly (readonly [number, number])[];
};
const rooms = [
  {
    name: "Escalinata",
    ledges: [
      [32, 158, 105],
      [104, 104, 115],
      [217, 152, 95],
      [304, 178, 78],
    ],
    stops: [
      [160, 104],
      [264, 152],
      [385, 212],
    ],
  },
  {
    name: "Retorno",
    ledges: [
      [194, 158, 118],
      [115, 108, 115],
      [35, 152, 102],
      [296, 166, 96],
    ],
    stops: [
      [250, 158],
      [165, 108],
      [395, 212],
    ],
  },
  {
    name: "Puente",
    ledges: [
      [26, 166, 104],
      [108, 116, 112],
      [205, 116, 112],
      [298, 164, 92],
    ],
    stops: [
      [164, 116],
      [260, 116],
      [395, 212],
    ],
  },
  {
    name: "Atajo alto",
    ledges: [
      [75, 154, 124],
      [150, 98, 118],
      [262, 154, 103],
    ],
    stops: [
      [204, 98],
      [110, 154],
      [385, 212],
    ],
  },
  {
    name: "Foso",
    ledges: [
      [22, 154, 120],
      [103, 100, 95],
      [285, 155, 113],
      [232, 106, 100],
    ],
    stops: [
      [150, 100],
      [252, 212],
      [281, 106],
    ],
  },
  {
    name: "Bancales",
    ledges: [
      [28, 180, 90],
      [105, 150, 86],
      [179, 120, 105],
      [270, 92, 104],
    ],
    stops: [
      [218, 120],
      [320, 92],
      [390, 212],
    ],
  },
  {
    name: "Doble torre",
    ledges: [
      [24, 155, 110],
      [75, 100, 117],
      [230, 156, 107],
      [286, 100, 107],
    ],
    stops: [
      [130, 100],
      [194, 212],
      [340, 100],
    ],
  },
  {
    name: "Vuelta de cornisa",
    ledges: [
      [230, 165, 118],
      [155, 110, 110],
      [76, 154, 116],
      [305, 105, 82],
    ],
    stops: [
      [289, 165],
      [205, 110],
      [124, 154],
      [390, 212],
    ],
  },
  {
    name: "Acueducto",
    ledges: [
      [34, 164, 90],
      [105, 111, 118],
      [213, 111, 104],
      [296, 168, 91],
    ],
    stops: [
      [140, 111],
      [258, 111],
      [346, 168],
    ],
  },
  {
    name: "Mirador",
    ledges: [
      [72, 163, 148],
      [138, 107, 148],
      [260, 156, 98],
    ],
    stops: [
      [211, 107],
      [305, 156],
      [100, 212],
    ],
  },
  {
    name: "Galerías",
    ledges: [
      [24, 168, 120],
      [112, 122, 98],
      [196, 168, 119],
      [284, 121, 112],
    ],
    stops: [
      [155, 122],
      [257, 168],
      [341, 121],
    ],
  },
  {
    name: "Azoteas",
    ledges: [
      [25, 155, 106],
      [100, 99, 120],
      [212, 149, 97],
      [292, 105, 102],
    ],
    stops: [
      [156, 99],
      [263, 149],
      [344, 105],
      [399, 212],
    ],
  },
] as const satisfies readonly Template[];
// Local objectives are not additional button prompts: walking/jumping through
// their beacons activates them. Names reflect each region.
const jobs = [
  ["Vigila el adarve", "Rescata al vecino", "Abre el portón"],
  ["Revisa las ruinas", "Libera al guardia", "Cruza el arco"],
  ["Localiza el nido", "Reconoce la senda", "Alcanza el vado"],
  ["Recupera el capacho", "Revisa el bancal", "Cruza la garganta"],
  ["Revisa el mirador", "Rescata al vecino", "Abre el paso"],
  ["Inspecciona la torre", "Reúne al vigía", "Abre el portón"],
  ["Vigila el baluarte", "Rescata al vecino", "Asegura el puente"],
  ["Revisa el silo", "Localiza la patrulla", "Abre la cañada"],
  ["Reconoce la ladera", "Revisa la colmena", "Asegura el sendero"],
  ["Revisa el campanario", "Localiza al relojero", "Abre el arco"],
  ["Inspecciona la presa", "Reúne la patrulla", "Asegura el embarcadero"],
] as const;
const order = [
  [0, 5, 3, 7, 10, 1, 6, 9, 2, 11],
  [2, 6, 8, 4, 0, 10, 7, 1, 5, 9],
  [4, 9, 0, 6, 7, 5, 2, 11, 1, 3],
  [5, 4, 1, 9, 2, 11, 8, 3, 6, 7],
  [0, 8, 4, 7, 1, 5, 9, 2, 3, 10],
  [3, 0, 11, 1, 8, 7, 2, 9, 10, 6],
  [8, 2, 6, 10, 1, 11, 7, 4, 0, 3],
  [10, 1, 5, 4, 11, 7, 9, 6, 8, 0],
  [4, 5, 7, 0, 9, 1, 11, 10, 6, 2],
  [6, 11, 2, 3, 7, 8, 0, 5, 9, 1],
  [2, 4, 8, 10, 6, 5, 0, 7, 11, 9],
];
export function course(
  index: number,
  length: number,
  vehicleSectionEnd: number,
) {
  const zone = Math.floor(index / 10),
    slot = index % 10;
  // Three authored, differently arranged rooms per mission; exact placement
  // varies with the mission seed and its length. Keep the final arena clear.
  const key = order[zone][slot];
  const variants = [
    key,
    (key + 1 + zone) % rooms.length,
    (key + 2 + slot) % rooms.length,
  ];
  const stops: RouteStop[] = [],
    ledges: Ledge[] = [];
  const sections: { x: number; end: number; name: string }[] = [];
  const first = Math.max(510, Math.floor(length * 0.14));
  const last = length - 1180;
  variants.forEach((v, section) => {
    // Rooms do not overlap one another and leave the vehicle pickup/route
    // intact: flying vehicles may use their normal flight to activate beacons.
    let x = Math.round(first + ((last - first) * section) / 2);
    // small authored variation plus the actual vehicle end avoids placing
    // two identical profiles at identical coordinates across missions
    x += ((slot % 3) - 1) * 28 + zone * 5 + slot * 2;
    if (section === 1 && Math.abs(vehicleSectionEnd - x - 220) < 70) x -= 80;
    const template = rooms[v];
    const gate = x + 445;
    sections.push({ x: x - 10, end: gate + 12, name: template.name });
    const mirror = (zone + slot + section) % 3 === 0;
    for (const [left, y, w] of template.ledges)
      ledges.push({ x: x + (mirror ? 420 - left - w : left), y, w });
    for (const [n, [dx, y]] of template.stops.entries())
      stops.push({
        x: x + (mirror ? 420 - dx : dx),
        y,
        gate,
        section,
        label: jobs[zone][n % 3],
      });
  });
  return { ledges, stops, sections };
}

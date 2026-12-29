// Cada letra dirige seis tramos. El código numérico fija vehículo, panorama y clima.
// Tercer campo: guardián de la salida, según el catálogo de enemigos.
const chapters = [
  [
    "210 ABCDEF i Cuesta de la Compañía",
    "021 GJECIK g Los aljibes sin fondo",
    "302 DHBLFI s Asalto al campanario",
    "112 ELGKAB a Mercado de contrabando",
    "003 KICDJH i Las bóvedas del miedo",
    "221 AJFBEKL b Carrera por la muralla",
    "320 HLDGCIK s Operación Matacán",
  ],
  [
    "100 BGDAFC l La calzada maldita",
    "213 IKAJBE d Cuadrigas sin frenos",
    "012 DFCHGL c Arcos de los Milagros",
    "321 CEIJDH s El circo desde el aire",
    "103 LKFHGA l Las termas hirviendo",
    "020 GDBEICL c Foso de los gladiadores",
    "212 FHALJDK d El último mosaico",
  ],
  [
    "311 HECLJD v Nidos de la Portilla",
    "102 AIJBEF o Corcho a la fuga",
    "220 JGHLCD f Vado del Tiétar",
    "003 BKDEGA i El retén del monte",
    "312 LEHFIJC s Ráfagas de Peña Falcón",
    "121 IBDKFA j La senda de los ciervos",
    "220 CDHLKEG v Desfiladero de las alas",
  ],
  [
    "201 AFBKCD o La ruta del polen",
    "110 BDJGAI x Los capachos robados",
    "322 HECJLD s Pétalos en el vendaval",
    "013 GKADIF f La cooperativa rebelde",
    "202 CJLHEBA x Cosecha a contrarreloj",
    "121 DIBGKL j Las pozas de cristal",
    "320 EHKLDFC v La garganta de los Infiernos",
  ],
  [
    "220 AGIDFC f Tobogán de piedra",
    "103 KFBJAC o Secaderos en llamas",
    "010 DBAKIG i El convoy del pimentón",
    "312 ELHCGF s La niebla de Yuste",
    "121 CJEBLI f Huertas inundadas",
    "200 FAIDBKG j Kilómetro picante",
    "023 HKDCLEJ b El paso de los monjes",
  ],
  [
    "101 BAKGDF a El mercado del queso",
    "212 ICJFDH b Escaleras de Santiago",
    "000 AFKGIB i La estatua se mueve",
    "313 HLCEJD s Centinelas de San Martín",
    "120 DKBFIG o Callejón de las sartenes",
    "221 GEJCALB a El portón de Coria",
    "002 LHDKGCE b Cañones de la alcazaba",
  ],
  [
    "310 EHDJLC s Patrulla del Guadiana",
    "203 FAKIGB f El muelle del carnaval",
    "021 BGCDKA i La brecha del baluarte",
    "112 DILJHF b Las rampas de la Galera",
    "000 KAGBFE i Los tambores del fuerte",
    "323 JHCLDEI v Vuelo sobre los puentes",
    "210 ABFIKJG s La retirada de las máscaras",
  ],
  [
    "102 GBAKFD j Los comederos trampa",
    "211 AIKFBC b La estampida ibérica",
    "000 KBFGIA i Tras el silo",
    "323 JELHCF v El aeródromo de corcho",
    "110 ICADGK o Cañada sin pastor",
    "222 FAGBKDI j Fuga de la piara",
    "021 LKGIDBE b Búnker bajo la encina",
  ],
  [
    "210 CDBFJA j Laderas de pizarra",
    "101 BAGDHK w El humo del apicultor",
    "312 EJHCLI v Barrancos del Hurdano",
    "023 GKIBAF i La mina de miel",
    "220 DLFCEJ f Curvas del Alagón",
    "111 IAJBKGH j Los corrales de piedra",
    "302 HCEJLDF w El enjambre de la cumbre",
  ],
  [
    "011 BGIFKA m Plaza al amanecer",
    "312 HJDCEL r Las torres gemelas",
    "200 FADIBG a Mensajero del Jerte",
    "123 CKGJHF m El túnel de las horas",
    "020 LBDGKI c Asedio a la puerta del Sol",
    "211 AJEICDF b Carrera de autómatas",
    "322 EHLDJCK r Un minuto para medianoche",
  ],
  [
    "300 HLEJDC s Islotes a la deriva",
    "112 ADBKFI n El criadero blindado",
    "221 JFIDBG t El embarcadero pirata",
    "013 KGBHAC i La turbina atascada",
    "310 ECHLDJ v La ruta de las grullas",
    "102 BIFAGKL n La lonja sumergida",
    "223 DLJKEHC t La presa de alta tensión",
  ],
];
const terrain = [
  "001210",
  "012321",
  "123432",
  "343210",
  "024420",
  "000120",
  "210012",
  "234343",
  "102010",
  "302340",
  "010010",
  "432123",
];
// Los números seleccionan enemigos del mundo. Mayúsculas de la patrulla final indican élites.
const patrols = [
  "01.020",
  "201.30",
  "313.42",
  "4.2301",
  "31.343",
  "052.00",
  "12.405",
  "33.241",
  "5.1002",
  "432.31",
  "050.21",
  "3.4521",
];
const locals = [
  "pigshb",
  "ldcsgp",
  "ojfvsp",
  "xofsvj",
  "fgojsb",
  "ahbisg",
  "pisvfg",
  "pobjvg",
  "jwfsvi",
  "mrapcs",
  "tnfsvj",
];
const formations = [
  "rradrd",
  "rhahdr",
  "hhrdra",
  "drhrha",
  "ahdrhr",
  "drrard",
  "rhdrar",
  "hhdarr",
  "rahdrd",
  "hrahdr",
  "drardr",
  "hrhdar",
];
export function itinerary(zone: number, n: number) {
  const [code, route, guard, ...words] = chapters[zone][n].split(" ");
  const blocks = Array.from(route, (l) => l.charCodeAt(0) - 65);
  const path = blocks.map((b) => terrain[b]).join("");
  const army = blocks
    .map((b, i) =>
      patrols[b]
        .replace(/\d/g, (d) => locals[zone][+d])
        .replace(/^./, (c) => (i === 2 || i === 4 ? c.toUpperCase() : c)),
    )
    .join("");
  const line = blocks.map((b) => formations[b]).join("");
  const boxes = blocks.map((b, i) => 6 * i + 1 + (b % 4));
  const meds = blocks.flatMap((b, i) => (i % 2 === 1 ? [6 * i + (b % 3)] : []));
  const boosts = blocks.map((b, i) => (i === 0 ? 0 : 6 * i + 5 - (b % 3)));
  return {
    name: words.join(" "),
    army,
    path,
    zone,
    length: army.length * 160 + 540,
    ride: +code[0],
    background: zone * 3 + Number(code[1]),
    weather: +code[2],
    guard,
    line,
    second: path.length - 9 - (blocks[4] % 4),
    events: [
      5 + (blocks[1] % 9),
      10 + (blocks[2] % 9),
      3 + (blocks[3] % 8),
      19 + (blocks[5] % 6),
    ],
    supplies: [boxes, meds, boosts],
  };
}

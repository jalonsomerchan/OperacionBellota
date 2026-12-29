// Dibujo por capas en una cuadrícula de 48 unidades. Ejecutar con node art/shooters.mjs
import { chromium } from "playwright";
const path = (fill, d, stroke = "1b1329", w = 1.6) =>
  `<path fill="#${fill}" stroke="#${stroke}" stroke-width="${w}" d="${d}"/>`;
const ink = (d, c = "341932") => path(c, d, c, 0);
const gold = "ffbb2a",
  white = "fff4bf",
  red = "f53b21",
  green = "8bc938",
  steel = "829bb2";
const designs = [
  path("c38d68", "M8 36V9H14V14H19V9H25V14H30V9H35V36Z") +
    ink("M10 16H34V18H10M10 28H34V30H10M12 30H18V35H12", "895145") +
    ink("M10 10H13V14H10M20 10H24V14H20M31 10H34V14H31", white),
  path(red, "M10 23L4 29 6 14 12 6 23 3 31 6 29 12 17 11Z") +
    path(gold, "M9 34V19L14 12 21 9 30 12 35 18 37 22 33 23 33 36Z") +
    path("91aa89", "M16 19H34V33L28 37H16Z") +
    path(gold, "M11 18H36V21H20V34L12 31Z"),
  path(
    "efe3bd",
    "M4 35L10 24 6 22 14 17 10 14 20 12 19 7 30 11 35 18 33 29 26 37 13 36Z",
  ) +
    path(gold, "M26 22L37 21 42 25 40 31 36 27 26 28Z") +
    path("41466a", "M17 26L4 28 8 31 3 35 13 36 19 33Z"),
  path(green, "M22 18L22 7 15 3 8 5 13 10 20 9 20 18Z") +
    path(
      "d80846",
      "M8 26L10 19 16 15 23 16 30 14 36 19 37 29 32 36 21 39 12 35Z",
    ) +
    path("222039", "M7 20L3 13 10 15 15 10 29 10 36 16 35 19 13 20 6 25Z") +
    ink("M11 24H15V29H11M21 12H26V16H21", white),
  path(
    red,
    "M3 32L10 31 14 26 14 17 18 12 30 11 35 16 36 26 30 34 21 38 10 37Z",
  ) +
    path(green, "M14 16L20 10 15 7 18 3 25 8 26 11 34 10 30 16 25 14 22 18Z") +
    ink("M7 33L17 29 20 19 16 20 13 29", "ff9c40"),
  path("ed9635", "M6 17L11 12 30 11 37 16V31L32 36 13 37 6 32Z") +
    path("ffe972", "M6 17L12 12 29 11 37 16 32 20 14 21Z") +
    ink("M9 24H13V28H9M17 31H22V35H17M14 14H20V17H14", "a04b27"),
  path("ac33b4", "M8 17H34L32 35 12 37Z") +
    path(
      "24d6c6",
      "M7 19L6 12 1 7 10 7 15 12 14 3 21 6 23 13 30 3 33 9 28 15Z",
    ) +
    path(gold, "M6 15H36V20H6ZM9 33H34V38H9Z") +
    ink("M10 20L14 30 17 20 19 20 14 33 12 33 9 20", white),
  path("c76a32", "M10 19L11 30 18 37 25 39 34 31 35 19Z") +
    path("643344", "M6 20L9 12 18 9 16 5 21 4 24 9 32 11 37 19Z") +
    path(red, "M6 18H36V22H9L3 26 5 21 2 17Z") +
    ink("M12 24H15V31H12", "ffba64"),
  path(
    gold,
    "M6 34L8 27 7 24 11 19 11 15 16 12 17 9 26 8 32 12 33 17 36 21 35 27 38 32 33 37 11 37Z",
  ) +
    ink("M12 16H32V18H12M9 26H35V28H9M9 32H36V34H9", "b55a1c") +
    path("593341", "M15 37V32L19 29 23 32V37Z"),
  path(
    gold,
    "M3 34L9 28 11 17 17 12 17 7 25 7 25 12 32 17 34 28 39 34 37 37 6 37Z",
  ) +
    ink("M8 33H36V35H8M13 18H17V28H12", white) +
    path("6d4840", "M8 8V4H34V9Z"),
  path(
    "ff772c",
    "M10 22L5 14 2 17 4 24 2 32 11 29 17 35 27 38 35 32 37 22 33 16 26 13 20 8 13 9 16 16Z",
  ) +
    path("ffd768", "M23 33L32 28 39 27 37 31 39 34 31 37 23 37Z") +
    ink("M11 22H14V25H11M16 26H19V29H16M15 18H18V21H15", white),
];
const ammo = [
  "M7 17H17V10H30V17H40V36H7Z",
  "M2 21H30V14L47 24 30 34V27H2Z",
  "M5 33L12 18 29 10 43 12 35 25 25 26 26 31Z",
  "M6 24L15 10 31 9 41 22 34 35 16 38Z",
  "M4 14L18 21 32 11 42 17 40 29 27 36 12 32Z",
  "M5 31L24 8 43 21 42 36 5 37Z",
  "M5 13L20 17 33 6 34 19 44 29 28 32 17 42 14 30Z",
  "M3 23L14 10 31 11 44 24 31 37 14 36Z",
  "M4 24L16 7 34 8 43 25 31 40 13 39Z",
  "M6 19H19L29 8 42 16 42 32 29 40 19 29H6Z",
  "M3 19H16L11 9 20 10 26 19 34 11 45 24 34 37 27 29 20 38 11 38 16 29H3Z",
];
const group = (s, t) => `<g transform="${t}">${s}</g>`;
function pose(body, i, j) {
  const step = j === 1 ? 4 : 0;
  const boot = path("422c42", "M0 0H7V5L11 7V10H0Z") + ink("M1 7H8V8H1", gold);
  const legs =
    group(boot, `translate(${11 - step} 35)`) +
    group(boot, `translate(${24 + step} 35)`);
  const eyes =
    path(white, "M17 20L26 22 34 19 33 26 27 27 25 25 22 27 18 26Z") +
    ink("M22 22H25V26H22M30 21H33V25H30");
  const gun =
    i === 1
      ? path("df9d58", "M7 30H37V27L46 31 37 35V33H7Z")
      : path(steel, "M24 28H30V25H43V32H35L32 38H26Z") +
        ink("M31 26H42V28H31", white) +
        ink("M38 29H43V32H38");
  const star = path("fff76f", "M32 13L33 4 37 9 43 6 41 12 46 16 39 16 36 21Z");
  const arms = group(
    gun + path("ed9957", "M22 29L27 27 31 31 29 36 23 36 20 33Z"),
    j === 2
      ? "rotate(-27 25 32)"
      : j === 3
        ? "translate(-3 0) rotate(-6 26 32)"
        : "",
  );
  const top = group(
    body + eyes + arms,
    `rotate(${[0, 4, -5, -9, -12, 0][j]} 23 29) translate(0 ${[0, -2, 1, 0, -1, 0][j]})`,
  );
  const flash = path(
    "fff454",
    "M37 29L41 22 41 26 47 24 44 29 47 32 40 31Z",
    "ff6821",
  );
  return j === 5
    ? group(legs + top, "translate(0 26) scale(1 .43)") + star
    : legs + top + (j === 3 ? flash : j === 4 ? star : "");
}
const tiles = designs.flatMap((s, i) =>
  Array.from({ length: 6 }, (_, j) => pose(s, i, j)),
);
ammo.forEach((d, i) =>
  tiles.push(
    path("ff461a", d, "fff595", 4) +
      ink(i === 1 ? "M5 23H37V25H5" : "M17 16H29V22H17", white),
  ),
);
tiles.push(
  path(
    "ffffff",
    "M3 21L18 45 12 20 18 45M45 21L30 45 36 20 30 45",
    "fff6c1",
    1,
  ) +
    path(
      "ef5031",
      "M1 24L4 13 12 6 24 3 36 6 44 14 47 24 38 21 32 24 24 21 16 24 10 21Z",
    ) +
    ink("M10 21L13 11 22 4 18 12 16 24ZM32 24L30 12 26 4 35 11 38 21Z", white),
);
const svg = tiles
  .map(
    (s, i) =>
      `<svg x="${128 * (i % 8)}" y="${128 * Math.floor(i / 8)}" width="128" height="128" viewBox="0 0 48 48">${s}</svg>`,
  )
  .join("");
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1024, height: 1280 } });
await p.setContent(
  `<style>body{margin:0}</style><svg width="1024" height="1280" stroke-linejoin="round" shape-rendering="crispEdges">${svg}</svg>`,
);
await p.screenshot({ path: "public/shooters.png", omitBackground: true });
await b.close();

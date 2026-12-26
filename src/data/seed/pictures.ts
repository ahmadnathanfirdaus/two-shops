/** The shops do not exist, so there are no photos. These are drawn on a square of 160 with a pale background. */
export type Shape =
  | "bag" | "box" | "dripper" | "press" | "kettle" | "scale" | "grinder" | "mug" | "tumbler" | "packet" | "sack" | "bottle" | "pot" | "trowel" | "can"
  | "blades" | "pairs" | "bush" | "fern" | "tree" | "monstera" | "aloe" | "cactus" | "trail" | "flowers" | "sprigs";
export interface Drawing {
  shape: Shape;
  color: string;
  /** The label of a bag, the pot of a plant, the flowers of a bush. */
  second: string;
}

const path = (d: string, fill: string, more = ""): string => `<path d="${d}" fill="${fill}"${more}/>`;
const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0): string => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const circle = (x: number, y: number, r: number, fill: string): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const line = (d: string, color: string, width: number): string => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
/** The right half of something, darker, so it is not flat. */
const SHADE = "rgb(0 0 0/.14)";
const LIGHT = "rgb(255 255 255/.22)";

/** A leaf that begins at x, y and points up, turned by `angle`. One half is darker. */
const leaf = (x: number, y: number, length: number, width: number, angle: number, color: string): string => {
  const half = (side: 1 | -1) => `M0 0C${(side * width) / 2} ${-length * 0.25} ${(side * width) / 2} ${-length * 0.7} 0 ${-length}Z`;
  return `<g transform="translate(${x} ${y}) rotate(${angle})">${path(half(-1), color)}${path(half(1), color)}${path(half(1), SHADE)}</g>`;
};
const flowerPot = (color: string, top = 104): string =>
  path(`M52 ${top}h56l-6 ${144 - top}h-44Z`, color) + path(`M82 ${top}h26l-6 ${144 - top}H82Z`, SHADE) + rect(48, top - 6, 64, 11, color, 2) + rect(82, top - 6, 30, 11, SHADE, 2);
const fan = (angles: readonly number[], draw: (angle: number, i: number) => string): string => angles.map(draw).join("");

const DRAW: Readonly<Record<Shape, (color: string, second: string) => string>> = {
  bag: (c, b) => path("M48 34h64l4 108H44Z", c) + path("M84 34h28l4 108H84Z", SHADE) + rect(46, 26, 68, 13, c, 2) + rect(46, 26, 68, 13, SHADE, 2) + rect(56, 66, 48, 44, b, 1) + rect(64, 76, 32, 5, c) + rect(64, 86, 22, 4, c) + rect(64, 95, 27, 4, c),
  box: (c, b) => path("M34 62l46-18 46 18v58l-46 20-46-20Z", c) + path("M80 82l46-20v58l-46 20Z", SHADE) + path("M34 62l46-18 46 18-46 20Z", LIGHT) + path("M70 48l46 18v14l-10 4V70L60 52Z", b),
  dripper: (c, b) => path("M38 52h84l-28 52H66Z", c) + path("M82 52h40l-28 52H82Z", SHADE) + rect(46, 104, 68, 9, c, 4) + line("M122 60c18 0 18 30-10 30", c, 8) + [52, 64, 96, 108].map((x) => line(`M${x} 58L${(x + 80) / 2} 96`, b, 1.5)).join("") + path("M58 113h44l5 29H53Z", LIGHT) + path("M55 130h50l2 12H53Z", "#6b4226"),
  press: (c, b) => rect(50, 50, 60, 88, LIGHT, 4) + rect(50, 82, 60, 56, c, 4) + rect(46, 42, 68, 9, b, 3) + rect(77, 22, 6, 24, b) + circle(80, 20, 7, b) + rect(50, 78, 60, 5, b) + line("M112 58c24 0 24 58 0 58", b, 7) + rect(46, 136, 68, 6, b, 2),
  kettle: (c, b) => path("M50 72h60l12 66H38Z", c) + path("M84 72h26l12 66H84Z", SHADE) + rect(56, 62, 48, 11, c, 4) + circle(80, 57, 6, b) + line("M46 124C18 118 30 70 18 60", c, 7) + line("M108 78c40-14 40 48 12 46", b, 8),
  scale: (c, b) => rect(28, 84, 104, 36, c, 5) + rect(36, 74, 88, 10, "#c3cad1", 2) + rect(44, 95, 46, 15, "#12161a", 2) + rect(50, 100, 22, 5, b) + circle(106, 102, 6, b),
  grinder: (c, b) => rect(56, 58, 48, 82, c, 5) + rect(82, 58, 22, 82, SHADE, 5) + rect(56, 92, 48, 6, b) + path("M60 58l6-16h28l6 16Z", c) + line("M80 42V30h38", b, 5) + circle(120, 26, 8, b),
  mug: (c, b) => rect(42, 54, 64, 74, c, 7) + rect(82, 54, 24, 74, SHADE, 7) + line("M106 68c26-2 26 42 0 42", c, 9) + rect(42, 104, 64, 9, b),
  tumbler: (c, b) => path("M54 48h52l-7 94H61Z", c) + path("M84 48h22l-7 94H84Z", SHADE) + rect(50, 34, 60, 15, b, 4) + rect(92, 27, 11, 9, b, 2),
  packet: (c, b) => rect(46, 28, 68, 108, "#f4f0e6", 2) + rect(46, 28, 68, 18, c, 2) + rect(54, 56, 52, 50, b) + circle(80, 82, 17, c) + leaf(80, 68, 18, 9, 20, "#f4f0e6") + rect(54, 114, 38, 5, c) + rect(54, 123, 26, 4, "#b9b2a2"),
  sack: (c, b) => path("M42 40c10-6 66-6 76 0-4 26 8 74 2 100-12 6-68 6-80 0-6-26 6-74 2-100Z", c) + path("M86 36c16 0 26 1 32 4-4 26 8 74 2 100-6 3-20 4-34 4Z", SHADE) + rect(54, 66, 52, 48, b, 2) + leaf(80, 106, 34, 22, 0, c),
  bottle: (c, b) => path("M60 62c0-10 10-12 10-20h20c0 8 10 10 10 20v78H60Z", c) + rect(82, 62, 18, 78, SHADE) + rect(68, 28, 24, 15, "#2d3338", 3) + rect(60, 78, 40, 42, b) + leaf(80, 114, 30, 18, 0, c),
  pot: (c, b) => path("M46 58h68l-9 80H55Z", c) + path("M84 58h30l-9 80H84Z", SHADE) + rect(40, 44, 80, 18, c, 3) + rect(84, 44, 36, 18, SHADE, 3) + rect(46, 62, 68, 4, b),
  trowel: (c, b) => `<g transform="rotate(38 80 80)">${rect(74, 14, 12, 48, b, 6)}${rect(77, 60, 6, 18, c)}${path("M62 78h36c4 26-6 52-18 66-12-14-22-40-18-66Z", c)}${path("M80 78h18c4 26-6 52-18 66Z", SHADE)}</g>`,
  can: (c, b) => rect(58, 66, 58, 68, c, 3) + rect(92, 66, 24, 68, SHADE, 3) + line("M60 122L26 62", c, 8) + path("M12 60l22-12 5 9-22 12Z", b) + line("M64 66c2-38 48-38 48 0", c, 6) + line("M114 76c26-2 26 44 0 46", c, 6),
  blades: (c, p) => fan([-34, 30, -18, 16, -4, 6], (a, i) => leaf(80, 104, 62 + i * 5, 19, a, c)) + flowerPot(p),
  pairs: (c, p) => fan([-32, 28, -10, 12], (a, i) => `<g transform="translate(80 102) rotate(${a})">${line(`M0 0V${-52 - i * 6}`, c, 4)}${[16, 28, 40, 52].map((y) => leaf(0, -y, 19, 13, -52, c) + leaf(0, -y, 19, 13, 52, c)).join("")}</g>`) + flowerPot(p),
  bush: (c, p) => fan([-74, 72, -52, 50, -30, 28, -10, 9], (a, i) => leaf(80, 104, 44 + (i % 3) * 8, 26, a, c)) + flowerPot(p),
  fern: (c, p) => fan([-82, 80, -58, 56, -34, 32, -10, 12], (a) => `<g transform="translate(80 102) rotate(${a})">${line("M0 0Q6-30 0-62", c, 2)}${[10, 18, 26, 34, 42, 50, 57].map((y) => leaf(1, -y, 13 - y / 9, 6, -70, c) + leaf(1, -y, 13 - y / 9, 6, 70, c)).join("")}</g>`) + flowerPot(p),
  tree: (c, p) => line("M80 104V38", "#7a5a40", 4) + [[-62, 88], [58, 80], [-56, 70], [54, 62], [-44, 54], [40, 46], [0, 40]].map(([a, y]) => leaf(80, y, 34, 21, a, c)).join("") + flowerPot(p),
  monstera: (c, p) => fan([-48, 44, -14, 16], (a, i) => `<g transform="translate(80 104) rotate(${a}) translate(0 ${-26 - i * 9})">${line(`M0 0V${26 + i * 9}`, c, 3)}${path("M0 4C-26 0-28-30 0-46 28-30 26 0 0 4Z", c)}${path("M0 4C26 0 28-30 0-46Z", SHADE)}${path("M-25-14l13 1-12 5ZM-21-27l12 5-14 0ZM25-14l-13 1 12 5ZM21-27l-12 5 14 0Z", "#d6dce1")}</g>`) + flowerPot(p),
  aloe: (c, p) => fan([-66, 62, -42, 40, -20, 18, 0], (a, i) => leaf(80, 106, 46 + i * 5, 14, a, c)) + flowerPot(p),
  cactus: (c, p) => `<ellipse cx="80" cy="80" rx="34" ry="32" fill="${c}"/>` + [-24, -13, 0, 13, 24].map((x) => line(`M${80 + x} ${54 + Math.abs(x) / 3}Q${80 + x * 1.35} 80 ${80 + x} 106`, SHADE, 2.5) + [60, 72, 84, 96].map((y) => circle(80 + x * 1.15, y, 1.8, p)).join("")).join("") + flowerPot("#b5653a"),
  trail: (c, p) => ["M66 62C44 60 38 92 40 134", "M74 62C58 74 58 100 60 146", "M92 62c20 6 16 40 14 78", "M96 62c26-2 26 36 24 62"].map((d) => line(d, c, 2)).join("") + [[41, 84], [38, 102], [40, 122], [60, 96], [59, 116], [60, 136], [106, 92], [107, 112], [105, 132], [121, 84], [121, 104], [120, 122]].map(([x, y], i) => leaf(x, y, 17, 13, i % 2 ? 140 : -140, c)).join("") + fan([-60, 56, -20, 22], (a) => leaf(80, 52, 22, 16, a, c)) + path("M54 50h52l-6 34H60Z", p) + path("M82 50h24l-6 34H82Z", SHADE),
  flowers: (c, f) => [[50, 58], [66, 38], [82, 52], [98, 34], [112, 56]].map(([x, y]) => line(`M80 108Q${(x + 80) / 2} 90 ${x} ${y}`, c, 3) + [0, 60, 120, 180, 240, 300].map((a) => leaf(x, y, 13, 9, a, f)).join("") + circle(x, y, 4, "#e2b23c")).join("") + fan([-70, 66, -36, 34], (a) => leaf(80, 108, 36, 15, a, c)) + flowerPot("#54606b"),
  sprigs: (c, p) => fan([-30, 26, -14, 12, 0], (a, i) => `<g transform="translate(80 104) rotate(${a})">${line(`M0 0V${-58 - i * 4}`, c, 2.5)}${[14, 23, 32, 41, 50, 58].map((y) => leaf(0, -y, 15, 7, -48, c) + leaf(0, -y, 15, 7, 48, c)).join("")}</g>`) + flowerPot(p),
};

/** As an address, so it can stand wherever a photo would. */
export const drawPicture = ({ shape, color, second }: Drawing): string => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><path d="M0 0h160v160H0z" fill="#d6dce1"/><ellipse cx="80" cy="143" rx="52" ry="5" fill="rgb(0 0 0/.1)"/>${DRAW[shape](color, second)}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

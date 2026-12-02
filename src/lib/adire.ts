import type { Category } from "@/data/categories";

/**
 * Generates adire-style resist patterns (the indigo cloth of south-west Nigeria).
 * Every motif is one stroked path in a 100×100 cell; dots are zero-length round strokes.
 * Output is deterministic per seed, so an item always wears the same cloth.
 */

export type Random = () => number;

/** mulberry32 over an FNV-1a hash. Tiny, and identical on server and client. */
export function seededRandom(seed: string): Random {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619);
  let state = hash >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (value: number) => Math.round(value * 10) / 10;

/** A hand wobble, because cassava paste goes on with a feather and not a plotter. */
const wobble = (random: Random, value: number, amount = 0.9) =>
  round(value + (random() - 0.5) * 2 * amount);

const dot = (random: Random, x: number, y: number) =>
  `M${wobble(random, x)} ${wobble(random, y)}h.1`;

const line = (random: Random, x1: number, y1: number, x2: number, y2: number) =>
  `M${wobble(random, x1)} ${wobble(random, y1)}L${wobble(random, x2)} ${wobble(random, y2)}`;

const circle = (random: Random, r: number) => {
  const rx = wobble(random, r, 0.6);
  return `M${50 - rx} 50a${rx} ${r} 0 1 0 ${2 * rx} 0a${rx} ${r} 0 1 0 ${-2 * rx} 0`;
};

const range = (length: number) => Array.from({ length }, (_, index) => index);

const ring = (random: Random, total: number, radius: number) =>
  range(total)
    .map((i) => {
      const angle = (i / total) * Math.PI * 2;
      return dot(random, 50 + Math.cos(angle) * radius, 50 + Math.sin(angle) * radius);
    })
    .join("");

const MOTIFS = {
  rings: (r) => circle(r, 9) + circle(r, 20) + circle(r, 31) + ring(r, 16, 42),
  spiral: (r) => {
    const points = range(46).map((i) => {
      const angle = i * 0.42;
      const radius = 3 + i * 0.72;
      return `${wobble(r, 50 + Math.cos(angle) * radius, 0.4)} ${wobble(r, 50 + Math.sin(angle) * radius, 0.4)}`;
    });
    return `M${points.join("L")}${[12, 88].flatMap((x) => [12, 88].map((y) => dot(r, x, y))).join("")}`;
  },
  comb: (r) =>
    line(r, 12, 50, 88, 50) +
    range(9)
      .map((i) => line(r, 14 + i * 9, 16, 14 + i * 9, 42) + line(r, 14 + i * 9, 58, 14 + i * 9, 84))
      .join(""),
  leaf: (r) =>
    "M50 8C78 28 78 72 50 92C22 72 22 28 50 8M50 8V92" +
    range(5)
      .map((i) => {
        const y = 28 + i * 12;
        const reach = 15 - Math.abs(i - 2) * 2.5;
        return line(r, 50, y, 50 + reach, y - 7) + line(r, 50, y, 50 - reach, y - 7);
      })
      .join("") +
    [14, 86].flatMap((x) => [20, 50, 80].map((y) => dot(r, x, y))).join(""),
  check: (r) =>
    range(16)
      .map((i) => {
        const x = 15 + (i % 4) * 19;
        const y = 15 + Math.floor(i / 4) * 19;
        return (i + Math.floor(i / 4)) % 2
          ? dot(r, x + 6.5, y + 6.5)
          : `M${wobble(r, x)} ${wobble(r, y)}h13v13h-13z`;
      })
      .join(""),
  burst: (r) =>
    circle(r, 8) +
    range(12)
      .map((i) => {
        const angle = (i / 12) * Math.PI * 2;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        return line(r, 50 + cos * 15, 50 + sin * 15, 50 + cos * 35, 50 + sin * 35);
      })
      .join("") +
    ring(r, 12, 43),
  zigzag: (r) =>
    range(5)
      .map((row) => {
        const y = 16 + row * 17;
        return `M${range(7)
          .map((i) => `${8 + i * 14} ${wobble(r, y + (i % 2 ? 7 : -4))}`)
          .join("L")}`;
      })
      .join(""),
  diamond: (r) =>
    [40, 28, 16]
      .map((size) => {
        const s = wobble(r, size, 0.8);
        return `M50 ${50 - s}L${50 + s} 50L50 ${50 + s}L${50 - s} 50Z`;
      })
      .join("") +
    dot(r, 50, 50) +
    [14, 86].flatMap((x) => [14, 86].map((y) => dot(r, x, y))).join(""),
  seeds: (r) =>
    range(36)
      .map((i) =>
        dot(r, 12 + (i % 6) * 15 + (Math.floor(i / 6) % 2 ? 4 : 0), 12 + Math.floor(i / 6) * 15),
      )
      .join(""),
} satisfies Record<string, (random: Random) => string>;

type Motif = keyof typeof MOTIFS;

const CATEGORY_MOTIF: Record<Category, Motif> = {
  id: "check",
  phone: "diamond",
  laptop: "comb",
  accessory: "spiral",
  keys: "burst",
  bag: "zigzag",
  books: "comb",
  clothing: "leaf",
  jewellery: "rings",
  other: "seeds",
};

const FILLERS: Motif[] = ["seeds", "diamond", "zigzag", "check", "rings", "burst"];
const DYES = ["#17237a", "#1f2f9c", "#111a5c", "#24379f"];

export function adireCloth(seed: string, category: Category) {
  const random = seededRandom(seed);
  const main = CATEGORY_MOTIF[category];
  const others = FILLERS.filter((motif) => motif !== main);
  const filler = others[Math.floor(random() * others.length)];
  return {
    main: MOTIFS[main](random),
    filler: MOTIFS[filler](random),
    dye: DYES[Math.floor(random() * DYES.length)],
    /** Cell size on screen, so neighbouring cards do not look stamped from one roll. */
    cell: 58 + Math.round(random() * 16),
  };
}

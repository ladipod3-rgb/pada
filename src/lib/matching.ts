import type { Category } from "@/data/categories";
import { getPlace } from "@/data/places";
import { daysBetween } from "./dates";
import { distanceMetres } from "./geo";

export type Matchable = {
  type: "lost" | "found";
  category: Category;
  title: string;
  description: string;
  place: string;
  occurredOn: string;
};

export type Match = { score: number; reasons: string[] };

/** Below this a suggestion is noise. Category and timing without a shared word or place never qualify. */
export const MATCH_THRESHOLD = 55;

const WEIGHTS = { category: 30, words: 35, distance: 20, time: 15 } as const;

const STOP_WORDS = new Set(
  (
    "a an and are at be but by for from had has have i in is it its lost found me my near of on or " +
    "please the there this to was were when with very left saw someone item small big inside"
  ).split(" "),
);

const SYNONYMS: Record<string, string> = {
  airpod: "earbuds",
  atm: "card",
  bud: "earbuds",
  calc: "calculator",
  earbud: "earbuds",
  earphone: "earbuds",
  earpod: "earbuds",
  eyeglasses: "glasses",
  grey: "gray",
  handset: "phone",
  identity: "id",
  macbook: "laptop",
  navy: "blue",
  notebook: "book",
  purse: "wallet",
  rucksack: "backpack",
  smartphone: "phone",
  spectacle: "glasses",
  textbook: "book",
  wristwatch: "watch",
};

export function keywords(text: string): Set<string> {
  const result = new Set<string>();
  for (const word of text.toLowerCase().match(/[a-z0-9]+/g) ?? []) {
    if (word.length < 2 || STOP_WORDS.has(word)) continue;
    const singular = word.length > 3 ? word.replace(/(?<!s)s$/, "") : word;
    result.add(SYNONYMS[word] ?? SYNONYMS[singular] ?? singular);
  }
  return result;
}

/**
 * How likely a lost report and a found report are the same object, 0 to 100.
 * Deliberately explainable: points come with reasons a student can check.
 */
export function scoreMatch(a: Matchable, b: Matchable): Match | null {
  if (a.type === b.type) return null;
  const [lost, found] = a.type === "lost" ? [a, b] : [b, a];

  // Nobody finds something before it went missing. One day of slack for hazy memories.
  const gap = daysBetween(lost.occurredOn, found.occurredOn);
  if (gap < -1) return null;

  const reasons: string[] = [];
  let score = 0;

  if (lost.category === found.category) {
    score += WEIGHTS.category;
    reasons.push("Same kind of item");
  }

  const lostTitle = keywords(lost.title);
  const foundTitle = keywords(found.title);
  const lostWords = keywords(`${lost.title} ${lost.description}`);
  const foundWords = keywords(`${found.title} ${found.description}`);
  const shared = [...lostWords].filter((word) => foundWords.has(word));
  if (shared.length > 0) {
    // Measured against the shorter report, so a terse post is not punished.
    const overlap = shared.length / Math.max(4, Math.min(lostWords.size, foundWords.size));
    const titleBonus = [...lostTitle].some((word) => foundTitle.has(word)) ? 0.3 : 0;
    score += WEIGHTS.words * Math.min(1, overlap + titleBonus);
    reasons.push(`Both mention ${shared.slice(0, 3).join(", ")}`);
  }

  if (lost.place === found.place) {
    score += WEIGHTS.distance;
    reasons.push("Same place");
  } else {
    const from = getPlace(lost.place)?.at;
    const to = getPlace(found.place)?.at;
    if (from && to) {
      const metres = distanceMetres(from, to);
      score += WEIGHTS.distance * Math.max(0, 1 - metres / 800);
      if (metres < 400) reasons.push(`${Math.max(10, Math.round(metres / 10) * 10)} m apart`);
    }
  }

  const days = Math.max(0, gap);
  score += WEIGHTS.time * Math.max(0, 1 - days / 21);
  if (days === 0) reasons.push("Same day");
  else if (days <= 3) reasons.push(`${days} ${days === 1 ? "day" : "days"} apart`);

  return { score: Math.round(score), reasons };
}

export function rankMatches<T extends Matchable>(item: Matchable, candidates: T[], limit = 3) {
  return candidates
    .flatMap((candidate) => {
      const match = scoreMatch(item, candidate);
      return match && match.score >= MATCH_THRESHOLD ? [{ item: candidate, ...match }] : [];
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

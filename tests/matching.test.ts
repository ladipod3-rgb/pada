import { describe, expect, it } from "vitest";
import { keywords, MATCH_THRESHOLD, rankMatches, scoreMatch, type Matchable } from "@/lib/matching";

const lost: Matchable = {
  type: "lost",
  category: "accessory",
  title: "Oraimo earbuds, white case",
  description: "White case with a sticker on the lid",
  place: "booc",
  occurredOn: "2026-03-10",
};
const found: Matchable = {
  type: "found",
  category: "accessory",
  title: "White AirPods style earphones",
  description: "In their case, under a seat",
  place: "booa",
  occurredOn: "2026-03-11",
};

describe("keywords", () => {
  it("drops filler, folds plurals and maps brand words to one term", () => {
    expect(keywords("I lost my AirPods and the keys")).toEqual(new Set(["earbuds", "key"]));
  });
  it("does not mangle words ending in ss", () => {
    expect(keywords("glass")).toEqual(new Set(["glass"]));
  });
});

describe("scoreMatch", () => {
  it("links the same object described differently in neighbouring theatres", () => {
    const match = scoreMatch(lost, found);
    expect(match?.score).toBeGreaterThanOrEqual(MATCH_THRESHOLD);
    expect(match?.reasons).toContain("Same kind of item");
    expect(match?.reasons).toContain("1 day apart");
  });
  it("gives the same score whichever side asks", () => {
    expect(scoreMatch(lost, found)).toEqual(scoreMatch(found, lost));
  });
  it("never pairs two reports of the same type", () => {
    expect(scoreMatch(lost, { ...found, type: "lost" })).toBeNull();
  });
  it("rejects something found well before it was lost", () => {
    expect(scoreMatch(lost, { ...found, occurredOn: "2026-03-08" })).toBeNull();
    expect(scoreMatch(lost, { ...found, occurredOn: "2026-03-09" })).not.toBeNull();
  });
  it("is not convinced by category and date alone", () => {
    const unrelated = {
      ...found,
      title: "Laptop charger",
      description: "HP, blue tip",
      place: "pg-lt",
    };
    expect(scoreMatch(lost, unrelated)?.score).toBeLessThan(MATCH_THRESHOLD);
  });
});

describe("rankMatches", () => {
  it("puts the closest match first and drops the noise", () => {
    const better = {
      ...found,
      title: "Oraimo earbuds white case",
      place: "booc",
      occurredOn: "2026-03-10",
    };
    const noise = {
      ...found,
      category: "keys" as const,
      title: "Door key",
      description: "Blue tag",
    };
    expect(rankMatches(lost, [found, noise, better]).map((match) => match.item)).toEqual([
      better,
      found,
    ]);
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CATEGORY_KEYS } from "@/data/categories";
import { getPlace, PLACES, searchPlaces } from "@/data/places";
import { adireCloth } from "@/lib/adire";
import { addDays, campusDate, formatDay } from "@/lib/dates";
import { distanceMetres, isOnMap, MAP_BOUNDS, MAP_SIZE } from "@/lib/geo";
import { normalisePhone } from "@/lib/phone";
import { safePath } from "@/lib/safe-path";
import { itemSchema } from "@/lib/validation";

describe("places", () => {
  it("has unique slugs", () => {
    expect(new Set(PLACES.map((place) => place.slug)).size).toBe(PLACES.length);
  });
  it("finds places by what students call them", () => {
    expect(searchPlaces("hslt a").map((place) => place.slug)).toEqual(["hslt-a"]);
    expect(searchPlaces("AWO")[0].slug).toBe("awolowo-hall");
  });
  it("keeps every pin within a few kilometres of the Library", () => {
    const library = getPlace("library")!.at!;
    for (const { at, name } of PLACES) {
      if (at) expect(distanceMetres(at, library), name).toBeLessThan(3000);
    }
  });
  it("knows the main gate sits outside the drawn map", () => {
    expect(isOnMap(getPlace("main-gate")!.at!)).toBe(false);
  });
});

describe("campus map", () => {
  it("was built with the bounds and size the app projects with", () => {
    const script = readFileSync("scripts/build-map.mjs", "utf8");
    for (const [side, value] of Object.entries(MAP_BOUNDS))
      expect(script).toContain(`${side}: ${value}`);
    const svg = readFileSync("public/campus-map.svg", "utf8").slice(0, 200);
    expect(svg).toContain(`viewBox="0 0 ${MAP_SIZE.width} ${MAP_SIZE.height}"`);
  });
});

describe("normalisePhone", () => {
  it.each([
    "08031234567",
    "0803 123 4567",
    "+234 803 123 4567",
    "2348031234567",
    "+234 0803 123 4567",
  ])("accepts %s", (input) => expect(normalisePhone(input)).toBe("+2348031234567"));
  it.each(["", "12345", "0803123456", "080312345678", "+44 7700 900123"])("rejects %s", (input) =>
    expect(normalisePhone(input)).toBeNull(),
  );
});

describe("safePath", () => {
  it("keeps local paths and their query", () => {
    expect(safePath("/report?type=lost")).toBe("/report?type=lost");
  });
  it.each([
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "/.//evil.com",
    "javascript:alert(1)",
    null,
  ])("refuses %s", (input) => expect(safePath(input, "/home")).toBe("/home"));
});

describe("dates", () => {
  it("uses the calendar day in Lagos, not UTC", () => {
    expect(campusDate(new Date("2026-03-01T23:30:00Z"))).toBe("2026-03-02");
  });
  it("speaks like a person for recent days", () => {
    const now = new Date("2026-03-10T12:00:00Z");
    expect(formatDay("2026-03-10", now)).toBe("Today");
    expect(formatDay("2026-03-09", now)).toBe("Yesterday");
    expect(formatDay("2026-03-06", now)).toBe("4 days ago");
    expect(formatDay("2026-02-20", now)).toBe("20 Feb");
  });
});

describe("adireCloth", () => {
  it("is stable per item and differs between items", () => {
    expect(adireCloth("pd-aaaaa", "keys")).toEqual(adireCloth("pd-aaaaa", "keys"));
    expect(adireCloth("pd-aaaaa", "keys")).not.toEqual(adireCloth("pd-bbbbb", "keys"));
  });
  it("never emits a broken path", () => {
    for (const category of CATEGORY_KEYS) {
      const { main, filler } = adireCloth(category, category);
      expect(main + filler).not.toMatch(/NaN|undefined|Infinity/);
    }
  });
});

describe("itemSchema", () => {
  const base = {
    type: "lost",
    category: "keys",
    title: "Room key",
    description: "One key on a red lanyard",
    place: "moremi-hall",
    occurredOn: campusDate(),
  };
  it("needs an ownership question for found items only", () => {
    expect(itemSchema.safeParse(base).success).toBe(true);
    expect(itemSchema.safeParse({ ...base, type: "found" }).success).toBe(false);
    expect(
      itemSchema.safeParse({ ...base, type: "found", question: "What is on the tag?" }).success,
    ).toBe(true);
  });
  it("reports a missing question alongside other problems", () => {
    const result = itemSchema.safeParse({ ...base, type: "found", title: "" });
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(["title", "question"]);
  });
  it("rejects tomorrow and unknown places", () => {
    expect(itemSchema.safeParse({ ...base, occurredOn: addDays(campusDate(), 1) }).success).toBe(
      false,
    );
    expect(itemSchema.safeParse({ ...base, place: "unilag" }).success).toBe(false);
  });
});

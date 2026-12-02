const TIME_ZONE = "Africa/Lagos";
const DAY = 86_400_000;

const parse = (day: string) => Date.parse(`${day}T00:00:00Z`);

/** YYYY-MM-DD as it reads on a wall calendar in Ile-Ife, whatever the server's zone. */
export function campusDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);
}

export function daysBetween(a: string, b: string) {
  return Math.round((parse(b) - parse(a)) / DAY);
}

export function addDays(day: string, amount: number) {
  return new Date(parse(day) + amount * DAY).toISOString().slice(0, 10);
}

export function formatDay(day: string, now = new Date()) {
  const ago = daysBetween(day, campusDate(now));
  if (ago === 0) return "Today";
  if (ago === 1) return "Yesterday";
  if (ago > 1 && ago < 7) return `${ago} days ago`;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: ago > 300 ? "numeric" : undefined,
    timeZone: "UTC",
  }).format(parse(day));
}

export function formatFullDay(day: string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(parse(day));
}

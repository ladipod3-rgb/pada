import { distanceMetres, type LatLon } from "@/lib/geo";

export const PLACE_KINDS = {
  hall: {
    label: "Halls of residence",
    singular: "Hall of residence",
    advice:
      "Start at the porters' lodge. Anything picked up in a corridor, laundry line or common room usually lands there first.",
  },
  lecture: {
    label: "Lecture theatres",
    singular: "Lecture theatre",
    advice:
      "Check the row you sat in and the one behind it, then ask the class rep of whoever used the room after you.",
  },
  faculty: {
    label: "Faculties and departments",
    singular: "Faculty or department",
    advice: "Ask at the departmental or faculty office. Staff often hold on to ID cards and keys.",
  },
  hub: {
    label: "Around campus",
    singular: "Campus spot",
    advice: "Ask the attendants or vendors nearest to where you were. They see everything.",
  },
} as const;

export type PlaceKind = keyof typeof PLACE_KINDS;

export type Place = {
  slug: string;
  name: string;
  /** What students actually call it. Also feeds search. */
  aka: string[];
  kind: PlaceKind;
  about: string;
  /** null when we could not verify a position. The place still works everywhere but the map. */
  at: LatLon | null;
};

const at = (lat: number, lon: number): LatLon => ({ lat, lon });

/**
 * Coordinates come from OpenStreetMap footprints. Do not guess one: a wrong pin sends
 * someone across campus. Leave `at` null until it has been checked.
 */
export const PLACES: readonly Place[] = [
  // Halls of residence
  { slug: "awolowo-hall", name: "Awolowo Hall", aka: ["Awo", "Awo Hall"], kind: "hall", about: "Male undergraduate hall on the western side of campus, between Angola Hall and the Health Centre.", at: at(7.52058, 4.51472) },
  { slug: "angola-hall", name: "Angola Hall", aka: ["Angola", "Anglo-Moz"], kind: "hall", about: "Male undergraduate hall at the far west of campus, sharing the Anglo-Moz car park with Mozambique Hall.", at: at(7.5218, 4.51247) },
  { slug: "fajuyi-hall", name: "Adekunle Fajuyi Hall", aka: ["Fajuyi", "Faj"], kind: "hall", about: "Male undergraduate hall close to the Student Union Building and the Sports Centre.", at: at(7.51735, 4.51774) },
  { slug: "etf-hall", name: "ETF Hall", aka: ["ETF", "Education Trust Fund Hall"], kind: "hall", about: "Male undergraduate hall on the south-west edge of campus, with its own mosque.", at: at(7.51828, 4.51466) },
  { slug: "moremi-hall", name: "Moremi Hall", aka: ["Moremi"], kind: "hall", about: "Female undergraduate hall between Fajuyi Hall and the 1000 Seater, with a car park alongside.", at: at(7.51965, 4.5186) },
  { slug: "mozambique-hall", name: "Mozambique Hall", aka: ["Moz", "Anglo-Moz"], kind: "hall", about: "Female undergraduate hall in the north-west corner of campus, next to Angola Hall.", at: at(7.52286, 4.51413) },
  { slug: "akintola-hall", name: "Ladoke Akintola Hall", aka: ["Akintola"], kind: "hall", about: "Female undergraduate hall named after Samuel Ladoke Akintola.", at: null },
  { slug: "alumni-hall", name: "Alumni Hall", aka: ["Alumni"], kind: "hall", about: "Female undergraduate hall beside the Postgraduate Hall, near Architecture.", at: at(7.52161, 4.51718) },
  { slug: "pg-hall", name: "Murtala Muhammed Postgraduate Hall", aka: ["PG Hall", "Postgraduate Hall", "Murtala"], kind: "hall", about: "Mixed postgraduate hall in the north-west of campus, beside Alumni Hall.", at: at(7.52271, 4.51647) },

  // Lecture theatres
  { slug: "amphitheatre", name: "Oduduwa Amphitheatre", aka: ["Amphi", "Amphi Theatre"], kind: "lecture", about: "The open-air theatre attached to Oduduwa Hall, at the centre of campus.", at: at(7.51924, 4.52213) },
  { slug: "odlt", name: "Oduduwa Lecture Theatres 1 and 2", aka: ["ODLT", "ODLT 1", "ODLT 2"], kind: "lecture", about: "A pair of theatres tucked beneath the Amphitheatre.", at: at(7.51908, 4.52219) },
  { slug: "1000-seater", name: "1000 Seater Lecture Theatre", aka: ["1000 Seater", "One Thousand Seater"], kind: "lecture", about: "One of the biggest rooms on campus, between White House and Architecture.", at: at(7.52084, 4.51965) },
  { slug: "booa", name: "BOOA", aka: ["BOO A", "Biological Sciences LT A"], kind: "lecture", about: "First of the three Biological Sciences theatres, east of the Arts blocks.", at: at(7.51911, 4.52529) },
  { slug: "boob", name: "BOOB", aka: ["BOO B", "Biological Sciences LT B"], kind: "lecture", about: "Second of the three Biological Sciences theatres, right beside BOOA.", at: at(7.51909, 4.52545) },
  { slug: "booc", name: "BOOC", aka: ["BOO C", "Biological Sciences LT C"], kind: "lecture", about: "Third of the three Biological Sciences theatres, just south of BOOA.", at: at(7.51887, 4.52539) },
  { slug: "aud-1", name: "Auditorium I", aka: ["AUD 1", "AUD I"], kind: "lecture", about: "Faculty of Arts auditorium, between Arts Block 1 and the Humanities car park.", at: at(7.52, 4.52438) },
  { slug: "aud-2", name: "Auditorium II", aka: ["AUD 2", "AUD II"], kind: "lecture", about: "Faculty of Arts auditorium, on the side nearest Biological Sciences.", at: at(7.51943, 4.52427) },
  { slug: "hslt-a", name: "Health Sciences Lecture Theatre A", aka: ["HSLTA", "HSLT A"], kind: "lecture", about: "College of Health Sciences theatre, south of the main road.", at: at(7.51682, 4.52509) },
  { slug: "hslt-b", name: "Health Sciences Lecture Theatre B", aka: ["HSLTB", "HSLT B"], kind: "lecture", about: "One of the three Health Sciences theatres, next to theatre A.", at: at(7.51672, 4.52491) },
  { slug: "hslt-c", name: "Health Sciences Lecture Theatre C", aka: ["HSLTC", "HSLT C"], kind: "lecture", about: "Southernmost of the three Health Sciences theatres.", at: at(7.51652, 4.52501) },
  { slug: "ajose", name: "Ajose Lecture Theatre", aka: ["Ajose"], kind: "lecture", about: "Faculty of Agriculture theatre, in the north-east academic area.", at: at(7.52145, 4.5267) },
  { slug: "first-bank-lt", name: "First Bank Lecture Theatre", aka: ["First Bank LT"], kind: "lecture", about: "Theatre north of the Faculty of Education. Not to be confused with the bank branch.", at: at(7.52179, 4.5239) },
  { slug: "chemical-engineering-lt", name: "Chemical Engineering Lecture Theatre", aka: ["Chem Eng LT"], kind: "lecture", about: "Faculty of Technology theatre, beside the Chemical Engineering laboratory.", at: at(7.51938, 4.52868) },
  { slug: "pg-lt", name: "Postgraduate Lecture Theatre", aka: ["PG LT", "PGLT"], kind: "lecture", about: "Theatre at the Postgraduate College, on the eastern edge of campus.", at: at(7.51627, 4.53004) },
  { slug: "ican-lt", name: "ICAN Lecture Theatre", aka: ["ICAN LT", "ICAN"], kind: "lecture", about: "Lecture theatre known by the initials of the Institute of Chartered Accountants of Nigeria.", at: null },

  // Faculties and departments
  { slug: "arts", name: "Faculty of Arts", aka: ["Humanities", "Arts"], kind: "faculty", about: "The concrete blocks next to the Library, with both auditoriums inside the complex.", at: at(7.51974, 4.5241) },
  { slug: "education", name: "Faculty of Education", aka: ["Education"], kind: "faculty", about: "North of Hezekiah Oluwasanmi Library.", at: at(7.52074, 4.5236) },
  { slug: "social-sciences", name: "Faculty of Social Sciences", aka: ["Soc Sci", "Social Science"], kind: "faculty", about: "Beside Law, along the Social Science walkway.", at: at(7.5213, 4.52269) },
  { slug: "law", name: "Faculty of Law", aka: ["Law"], kind: "faculty", about: "Between Administration and Social Sciences.", at: at(7.52094, 4.52237) },
  { slug: "administration", name: "Faculty of Administration", aka: ["Admin"], kind: "faculty", about: "Directly north-west of the Library.", at: at(7.52053, 4.52231) },
  { slug: "white-house", name: "White House", aka: ["White House"], kind: "faculty", about: "West of the Library, close to Geology and the 1000 Seater.", at: at(7.51989, 4.52089) },
  { slug: "geology", name: "Department of Geology", aka: ["Geology"], kind: "faculty", about: "Just north of White House.", at: at(7.52063, 4.52122) },
  { slug: "technology", name: "Faculty of Technology", aka: ["Tech", "Engineering", "Fac of Tech"], kind: "faculty", about: "Long run of engineering buildings on the east side of campus.", at: at(7.51786, 4.52831) },
  { slug: "pharmacy", name: "Faculty of Pharmacy", aka: ["Pharmacy"], kind: "faculty", about: "South of the main road, between Health Sciences and the Museum.", at: at(7.51676, 4.52713) },
  { slug: "agriculture", name: "Faculty of Agriculture", aka: ["Agric"], kind: "faculty", about: "North-east academic area, home of the Ajose theatre.", at: at(7.52199, 4.52622) },
  { slug: "edm", name: "Faculty of Environmental Design and Management", aka: ["EDM", "Estate Management"], kind: "faculty", about: "At the northern tip of campus, beyond Agriculture.", at: at(7.52477, 4.52664) },
  { slug: "architecture", name: "Department of Architecture", aka: ["Archi"], kind: "faculty", about: "Between Moremi Hall, Alumni Hall and the 1000 Seater.", at: at(7.52123, 4.51848) },
  { slug: "central-science-lab", name: "Central Science Laboratory", aka: ["CSL", "Central Lab"], kind: "faculty", about: "Between Agriculture and Chemical Engineering.", at: at(7.52022, 4.52753) },

  // Around campus
  { slug: "library", name: "Hezekiah Oluwasanmi Library", aka: ["HOL", "Library"], kind: "hub", about: "The main university library, in the middle of the academic area.", at: at(7.51984, 4.52305) },
  { slug: "sub", name: "Student Union Building", aka: ["SUB"], kind: "hub", about: "Near the middle of campus, with its own car park and a bank next door.", at: at(7.51785, 4.52137) },
  { slug: "oduduwa-hall", name: "Oduduwa Hall", aka: ["Odua Hall"], kind: "hub", about: "The ceremonial hall used for matriculation and convocation.", at: at(7.5188, 4.52203) },
  { slug: "senate", name: "Senate Building", aka: ["Senate"], kind: "hub", about: "University administration, between Oduduwa Hall and Arts.", at: at(7.51865, 4.52349) },
  { slug: "health-centre", name: "OAU Health Centre", aka: ["Health Centre", "Clinic"], kind: "hub", about: "Campus clinic, between Awolowo Hall and Moremi Hall.", at: at(7.52027, 4.51636) },
  { slug: "sports-centre", name: "OAU Sports Centre", aka: ["Main Bowl", "Pitch"], kind: "hub", about: "Pitches, courts and the main bowl, south of the Student Union Building.", at: at(7.51525, 4.52095) },
  { slug: "new-buka", name: "New Buka", aka: ["Buka"], kind: "hub", about: "Food spot south of ETF Hall.", at: at(7.51691, 4.51391) },
  { slug: "banking-area", name: "Campus banking area", aka: ["Banks", "ATM", "First Bank", "Zenith", "GTBank", "UBA", "Access"], kind: "hub", about: "The row of bank branches and ATMs south of the main junction.", at: at(7.51439, 4.5233) },
  { slug: "museum", name: "Museum of Natural History", aka: ["Museum"], kind: "hub", about: "East of Pharmacy, towards the Postgraduate College.", at: at(7.51657, 4.52857) },
  { slug: "main-gate", name: "OAU Main Gate", aka: ["Campus Gate", "Gate"], kind: "hub", about: "The entrance from town, about two kilometres south of the academic area.", at: at(7.49761, 4.52262) },
  { slug: "shuttle", name: "Campus shuttle or bike", aka: ["Bus", "Cab", "Korope", "Okada", "Keke"], kind: "hub", about: "For anything left in a shuttle, cab or on a bike. Put the route in the details.", at: null },
  { slug: "off-campus", name: "Off campus in Ile-Ife", aka: ["Town", "Lodge"], kind: "hub", about: "Student areas outside the gate. Name the street or lodge in the details.", at: null },
];

const bySlug = new Map(PLACES.map((place) => [place.slug, place]));

export function getPlace(slug: string): Place | undefined {
  return bySlug.get(slug);
}

/** For slugs that came out of our own database. */
export function placeName(slug: string) {
  return bySlug.get(slug)?.name ?? "Somewhere on campus";
}

const normalise = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

export function searchPlaces(query: string): Place[] {
  const needle = normalise(query);
  if (!needle) return [];
  return PLACES.filter((place) =>
    [place.name, ...place.aka].some((name) => normalise(name).includes(needle)),
  );
}

export function nearbyPlaces(place: Place, limit = 4) {
  const origin = place.at;
  if (!origin) return [];
  return PLACES.flatMap((other) =>
    other.at && other.slug !== place.slug
      ? [{ place: other, metres: distanceMetres(origin, other.at) }]
      : [],
  )
    .sort((a, b) => a.metres - b.metres)
    .slice(0, limit);
}

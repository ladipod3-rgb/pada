import type { Category } from "../data/categories";
import { addDays, campusDate } from "../lib/dates";
import { hashPassword } from "../server/password";
import type { Db } from "./index";
import { claims, items, users } from "./schema";

/** Printed on the login page in demo mode only. Never created when DATABASE_URL is set. */
export const DEMO_LOGIN = { email: "demo@pada.example", password: "great-ife" } as const;

type Sample = {
  id: string;
  by: number;
  type: "lost" | "found";
  category: Category;
  title: string;
  description: string;
  place: string;
  placeDetail?: string;
  daysAgo: number;
  heldAt?: string;
  question?: string;
  returned?: boolean;
};

const PEOPLE = ["Demo Student", "Tobi A.", "Amaka O.", "Yusuf B.", "Ife D."];

const SAMPLES: Sample[] = [
  {
    id: "pd-7k2qx",
    by: 0,
    type: "lost",
    category: "accessory",
    title: "Casio scientific calculator",
    description:
      "Black Casio fx-991 with a strip of masking tape on the back. I had it during the MTH test and left in a hurry.",
    place: "1000-seater",
    placeDetail: "Left side, around the tenth row",
    daysAgo: 1,
  },
  {
    id: "pd-m4v8h",
    by: 1,
    type: "found",
    category: "accessory",
    title: "Scientific calculator, black Casio",
    description:
      "Picked up a black Casio calculator after the afternoon test. There is something stuck to the back cover.",
    place: "white-house",
    placeDetail: "On the steps",
    daysAgo: 1,
    heldAt: "With me in Fajuyi Hall",
    question: "What is stuck to the back, and what is written on it?",
  },
  {
    id: "pd-c9r3t",
    by: 2,
    type: "found",
    category: "id",
    title: "Student ID card",
    description:
      "Faculty of Pharmacy student ID. I have hidden the name, so tell me the matric number to claim it.",
    place: "library",
    placeDetail: "Reading room, first floor",
    daysAgo: 0,
    heldAt: "Handed to the library front desk",
    question: "What are the last four digits of the matric number?",
  },
  {
    id: "pd-w2n6j",
    by: 3,
    type: "lost",
    category: "keys",
    title: "Bunch of three keys on a red lanyard",
    description:
      "Two room keys and a small padlock key on a red lanyard. My roommates are locked out too, please help.",
    place: "awolowo-hall",
    placeDetail: "Between the hall and the Health Centre",
    daysAgo: 0,
  },
  {
    id: "pd-h5x9d",
    by: 0,
    type: "found",
    category: "accessory",
    title: "White earbuds in a charging case",
    description:
      "Found a pair of white wireless earbuds in their case, under a seat after the evening lecture.",
    place: "booa",
    placeDetail: "Third row from the back",
    daysAgo: 2,
    heldAt: "With me, I can meet at BOOC any weekday",
    question: "Which brand is it, and is there a mark on the case?",
  },
  {
    id: "pd-t8b4f",
    by: 4,
    type: "lost",
    category: "accessory",
    title: "Oraimo earbuds, white case",
    description:
      "White Oraimo earbuds. The charging case has a small sticker on the lid. Last used them during an evening lecture.",
    place: "booc",
    daysAgo: 3,
  },
  {
    id: "pd-q3z7m",
    by: 4,
    type: "lost",
    category: "bag",
    title: "Brown leather wallet",
    description:
      "Slim brown wallet with my ATM card and a passport photo inside. The cash does not matter, I need the cards.",
    place: "sub",
    placeDetail: "Near the food vendors",
    daysAgo: 2,
  },
  {
    id: "pd-y6g2k",
    by: 1,
    type: "found",
    category: "books",
    title: "Organic chemistry notebook",
    description: "Thick hardcover notebook full of CHM notes, neat handwriting, lots of green ink.",
    place: "hslt-a",
    daysAgo: 4,
    heldAt: "With the class rep",
    question: "What is written on the first page?",
  },
  {
    id: "pd-e4p8s",
    by: 2,
    type: "lost",
    category: "clothing",
    title: "White lab coat, size M",
    description:
      "White lab coat with initials stitched in blue on the pocket. I think I left it on a bench after the practical.",
    place: "central-science-lab",
    daysAgo: 5,
  },
  {
    id: "pd-j7d3v",
    by: 3,
    type: "found",
    category: "jewellery",
    title: "Silver wristwatch",
    description:
      "Silver watch with a metal strap, still ticking. It was beside the basketball court after the evening games.",
    place: "sports-centre",
    placeDetail: "By the basketball court",
    daysAgo: 3,
    heldAt: "With me in Awolowo Hall",
    question: "What colour is the face, and which brand is it?",
  },
  {
    id: "pd-n9f5w",
    by: 1,
    type: "lost",
    category: "phone",
    title: "Tecno phone with a cracked corner",
    description:
      "Dark blue Tecno phone, clear case, top left corner cracked. It may have slipped out of my pocket in the shuttle.",
    place: "shuttle",
    placeDetail: "Campus gate to SUB",
    daysAgo: 1,
  },
  {
    id: "pd-x2h6r",
    by: 4,
    type: "found",
    category: "keys",
    title: "Single key with a blue tag",
    description: "One door key with a blue plastic tag that has a room number on it.",
    place: "moremi-hall",
    placeDetail: "Car park side",
    daysAgo: 1,
    heldAt: "Left at the porters' lodge",
    question: "What is the room number on the tag?",
  },
  {
    id: "pd-b8k4y",
    by: 2,
    type: "found",
    category: "bag",
    title: "Black backpack",
    description:
      "Black backpack left behind after an event. There are books inside, and nothing has been taken out.",
    place: "amphitheatre",
    placeDetail: "Upper seats",
    daysAgo: 6,
    heldAt: "With the hall attendants",
    question: "Name two things inside the bag.",
  },
  {
    id: "pd-g5t9c",
    by: 3,
    type: "lost",
    category: "laptop",
    title: "HP laptop charger",
    description:
      "Black HP charger with the blue tip. The cable is tied with a rubber band. Left it plugged in by the window.",
    place: "ajose",
    daysAgo: 2,
  },
  {
    id: "pd-v3m7q",
    by: 0,
    type: "lost",
    category: "books",
    title: "Project file in a green folder",
    description:
      "Green folder holding printed chapters one to three of my final year project with my supervisor's corrections.",
    place: "technology",
    daysAgo: 8,
    returned: true,
  },
  {
    id: "pd-s6j2x",
    by: 1,
    type: "found",
    category: "id",
    title: "ATM card",
    description:
      "Debit card left in the machine. I have kept it safe and will only hand it over to the name on the card.",
    place: "banking-area",
    daysAgo: 9,
    heldAt: "Returned to the branch",
    question: "Which bank, and what name is on it?",
    returned: true,
  },
];

export async function seedDemo(db: Db) {
  const today = campusDate();
  const passwordHash = await hashPassword(DEMO_LOGIN.password);

  const people = await db
    .insert(users)
    .values(
      PEOPLE.map((name, index) => ({
        name,
        email: index === 0 ? DEMO_LOGIN.email : `sample${index}@pada.example`,
        // Unassigned-looking on purpose, so nobody real gets a call.
        phone: `+23480000000${String(index).padStart(2, "0")}`,
        // Only the demo account can be signed in to.
        passwordHash: index === 0 ? passwordHash : "disabled",
      })),
    )
    .returning({ id: users.id });

  await db.insert(items).values(
    SAMPLES.map(({ by, daysAgo, returned, ...sample }, index) => {
      const createdAt = new Date(Date.now() - daysAgo * 86_400_000 - index * 60_000);
      return {
        ...sample,
        userId: people[by].id,
        occurredOn: addDays(today, -daysAgo),
        createdAt,
        status: returned ? ("returned" as const) : ("open" as const),
        returnedAt: returned ? new Date() : null,
      };
    }),
  );

  await db.insert(claims).values([
    {
      itemId: "pd-h5x9d",
      userId: people[4].id,
      message: "They are Oraimo, and there is a small star sticker on the lid of the case.",
    },
    {
      itemId: "pd-h5x9d",
      userId: people[3].id,
      message: "I think they are mine. White, normal earbuds.",
    },
  ]);
}

# Padà

Lost and found for Obafemi Awolowo University, Ile-Ife. _Padà_ is Yoruba for "come back".

Students report what they lost or picked up, pinned to a real hall, lecture theatre or faculty. The app suggests matches, and phone numbers stay hidden until the finder accepts the owner's answer to a question.

## Run it

```bash
npm install
npm run dev
```

There is nothing else to set up. Without a `DATABASE_URL` the app starts in **demo mode**: an embedded Postgres (PGlite) filled with sample reports, and a "Use the demo account" button on the login page. Demo data lives in memory and resets on restart.

## Deploy to Vercel

1. Push this folder to GitHub and import it in Vercel (if it sits inside a bigger repo, set **Root Directory** to `pada`).
2. In the project, open **Storage**, create a **Neon Postgres** database and connect it. That sets `DATABASE_URL`.
3. Redeploy. `vercel-build` runs the migrations, then builds. The yellow demo banner disappears.

Do not share a deployment that is still in demo mode: each serverless instance has its own memory, so reports will vanish.

## How it fits together

```
src/
  app/(site)/        Pages with the header, footer and phone tab bar
  app/items/…/poster Printable A4 poster with a QR code and tear-off strips
  components/        CampusMap, Adire, ItemCard and form primitives
  data/places.ts     Every hall, theatre and faculty, with coordinates
  db/                Drizzle schema, connection, demo seed
  lib/               Pure logic: matching, geo, dates, validation, adire patterns
  server/            Sessions, queries, rate limits and server actions
drizzle/             SQL migrations
scripts/             Map compiler and migration runner
```

### Decisions worth knowing

- **The map is our own.** `scripts/build-map.mjs` compiles OpenStreetMap geometry into one 72 KB SVG. No tile server, no API key, and it is cached after the first visit. Run `npm run map:build` if campus changes.
- **Matching is explainable.** `lib/matching.ts` scores category, shared words, walking distance and dates, and returns the reasons it shows to students. No AI bill and no mystery.
- **The database enforces the handover.** A partial unique index allows one approved claim per item, whatever the UI does.
- **Private means not sent.** Phone numbers and "where is it now" never reach the browser until a claim is approved. `tests/claims.test.ts` covers this.
- **Photos live in Postgres.** They are shrunk in the browser first (which also strips GPS data), so a free database holds a few thousand. Move them to Vercel Blob when that gets tight; only `createItem`, `deleteItem` and `api/images` change.
- **Adire instead of grey boxes.** An item with no photo gets its own cloth pattern, generated from its code.

### Adding a place

Add a line to `src/data/places.ts`. Take coordinates from the building on openstreetmap.org, or use `at: null` if you are not sure. Ladoke Akintola Hall and the ICAN theatre still need a verified position.

## Commands

| Command               | What it does                                                      |
| --------------------- | ----------------------------------------------------------------- |
| `npm run dev`         | Development server                                                |
| `npm test`            | Unit tests, plus claim and search tests against embedded Postgres |
| `npm run lint`        | ESLint                                                            |
| `npm run build`       | Production build and type check                                   |
| `npm run db:generate` | Create a migration after editing `src/db/schema.ts`               |
| `npm run db:migrate`  | Apply migrations to `DATABASE_URL`                                |
| `npm run map:build`   | Rebuild the campus map from OpenStreetMap                         |

## Not built yet

- Email: no address verification, password reset or reply notifications. Replies show as a badge in the app.
- Moderation: no way to report or remove other people's posts except in the database.

Map data © OpenStreetMap contributors, available under the ODbL.
